const { PDFParse } = require('pdf-parse');
const mammoth = require('mammoth');
const XLSX = require('xlsx');
const { HttpError } = require('../core/errors');

const MIME = {
  jpeg: 'image/jpeg',
  png: 'image/png',
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  doc: 'application/msword',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  xls: 'application/vnd.ms-excel',
  txt: 'text/plain',
  rtf: 'application/rtf',
  rtfText: 'text/rtf',
};

const SUPPORTED_TYPES = new Set(Object.values(MIME));
const isImage = (mimeType) => mimeType === MIME.jpeg || mimeType === MIME.png;

async function pdfToText(buffer) {
  const parser = new PDFParse({ data: buffer });
  try {
    return (await parser.getText()).text;
  } finally {
    await parser.destroy();
  }
}

async function wordToText(buffer) {
  try {
    return (await mammoth.extractRawText({ buffer })).value;
  } catch {
    // Old binary .doc or RTF renamed to .doc: let the cleaner and the AI cope with raw text.
    return buffer.toString('utf-8');
  }
}

function excelToText(buffer) {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  return workbook.SheetNames.flatMap((name) =>
    XLSX.utils
      .sheet_to_json(workbook.Sheets[name], { header: 1, defval: '' })
      .map((row) => row.map((cell) => String(cell).trim()).filter(Boolean).join(' | '))
      .filter(Boolean),
  ).join('\n');
}

async function rawText(buffer, mimeType) {
  switch (mimeType) {
    case MIME.pdf:
      return pdfToText(buffer);
    case MIME.docx:
    case MIME.doc:
      return wordToText(buffer);
    case MIME.xlsx:
    case MIME.xls:
      return excelToText(buffer);
    case MIME.txt:
    case MIME.rtf:
    case MIME.rtfText:
      return buffer.toString('utf-8');
    default:
      throw new HttpError(415, `Unsupported file type: ${mimeType}`);
  }
}

function stripRtf(text) {
  if (!text.startsWith('{\\rtf')) return text;
  return text
    .replace(/[0-9a-fA-F]{100,}/g, '') // embedded images
    .replace(/\\[a-zA-Z]+(-?[0-9]+)? ?/g, ' ') // control words
    .replace(/\\[{}~\-\\]/g, '')
    .replace(/[{}]/g, '');
}

/** Normalise whitespace, drop OCR/RTF noise and lines with no real content. */
function cleanText(text) {
  return stripRtf(text)
    .replace(/\r\n/g, '\n')
    .replace(/\t/g, ' ')
    .replace(/ {2,}/g, ' ')
    .replace(/\|{2,}|_{3,}|={3,}|~{3,}/g, '')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '') // eslint-disable-line no-control-regex
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length >= 2 && !/^[\d\s.,;:!?()[\]{}]+$/.test(line) && !/^[-=_*#~]+$/.test(line))
    .join('\n');
}

/** Extract cleaned text from a document, capped at `maxChars` to fit the AI context. */
async function extractText(buffer, mimeType, maxChars) {
  const text = cleanText(await rawText(buffer, mimeType));
  return text.length > maxChars ? `${text.slice(0, maxChars)}\n\n[... truncated]` : text;
}

module.exports = { SUPPORTED_TYPES, isImage, extractText };
