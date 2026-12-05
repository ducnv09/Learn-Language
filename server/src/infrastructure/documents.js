const fs = require('fs');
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

/** Most text any generator uses (quiz generation); extraction stops collecting soon after. */
const MAX_TEXT_CHARS = 300_000;
/** Raw characters to collect from a streamed file before cleaning (RTF markup shrinks a lot when cleaned). */
const MAX_RAW_CHARS = 4_000_000;

/** First bytes of a file, to tell formats apart by content rather than by name or MIME type. */
async function fileHead(filePath, length = 5) {
  const handle = await fs.promises.open(filePath, 'r');
  try {
    const { buffer, bytesRead } = await handle.read(Buffer.alloc(length), 0, length, 0);
    return buffer.subarray(0, bytesRead).toString('latin1');
  } finally {
    await handle.close();
  }
}

/**
 * Read a large text/RTF file in chunks without loading it whole. Runs of 100+ hex digits
 * (images embedded in RTF, usually most of the file's size) are dropped on the way.
 */
async function streamText(filePath, encoding) {
  const parts = [];
  let collected = 0;
  let carry = ''; // a short trailing hex run that may continue in the next chunk
  let inHexRun = false; // the previous chunk ended inside a dropped hex run

  const stream = fs.createReadStream(filePath, { encoding, highWaterMark: 1024 * 1024 });
  for await (const chunk of stream) {
    let text = carry + chunk;
    carry = '';
    if (inHexRun) text = text.replace(/^[0-9a-fA-F]+/, '');

    // Look at the trailing hex run before dropping long runs, or a run cut by the chunk
    // boundary would be removed here and its continuation leak in from the next chunk.
    const tail = text.match(/[0-9a-fA-F]+$/)?.[0] ?? '';
    inHexRun = tail.length >= 100;
    if (tail && !inHexRun) carry = tail;
    text = text.slice(0, text.length - tail.length).replace(/[0-9a-fA-F]{100,}/g, '');

    parts.push(text);
    collected += text.length;
    if (collected >= MAX_RAW_CHARS) {
      stream.destroy();
      break;
    }
  }
  parts.push(carry);
  return parts.join('');
}

async function pdfToText(buffer) {
  const parser = new PDFParse({ data: buffer });
  try {
    return (await parser.getText()).text;
  } finally {
    await parser.destroy();
  }
}

const docxToText = async (buffer) => (await mammoth.extractRawText({ buffer })).value;

function excelToText(buffer) {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  return workbook.SheetNames.flatMap((name) =>
    XLSX.utils
      .sheet_to_json(workbook.Sheets[name], { header: 1, defval: '' })
      .map((row) => row.map((cell) => String(cell).trim()).filter(Boolean).join(' | '))
      .filter(Boolean),
  ).join('\n');
}

async function rawText(filePath, mimeType) {
  // Files are often misnamed (RTF saved as .doc or .txt), so look at the content, not the type.
  const head = await fileHead(filePath);
  if (head === '{\\rtf') return streamText(filePath, 'latin1');
  const isZip = head.startsWith('PK');

  switch (mimeType) {
    case MIME.txt:
    case MIME.rtf:
    case MIME.rtfText:
      return streamText(filePath, 'utf8');
    case MIME.pdf:
      return pdfToText(await fs.promises.readFile(filePath));
    case MIME.docx:
    case MIME.doc:
      // .docx is a zip; an old binary Word 97 .doc is not: stream whatever text it holds
      // instead of loading the (possibly huge) file into memory.
      return isZip ? docxToText(await fs.promises.readFile(filePath)) : streamText(filePath, 'latin1');
    case MIME.xlsx:
    case MIME.xls:
      return excelToText(await fs.promises.readFile(filePath));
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

/** Cleaned text of a document on disk, at most MAX_TEXT_CHARS long. */
async function extractTextFromFile(filePath, mimeType) {
  return cleanText(await rawText(filePath, mimeType)).slice(0, MAX_TEXT_CHARS);
}

/** Cut text to what one AI request may use. */
const truncateForAi = (text, maxChars) => (text.length > maxChars ? `${text.slice(0, maxChars)}\n\n[... truncated]` : text);

module.exports = { SUPPORTED_TYPES, isImage, extractTextFromFile, truncateForAi };
