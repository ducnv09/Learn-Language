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

const isHexCode = (c) => (c >= 48 && c <= 57) || (c >= 65 && c <= 70) || (c >= 97 && c <= 102);

/** Index where the run of hex digits at the end of `text` starts (text.length if none). */
function hexRunStart(text) {
  let i = text.length;
  while (i > 0 && isHexCode(text.charCodeAt(i - 1))) i -= 1;
  return i;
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
    // (Scanned by hand: /[0-9a-f]+$/ retries from every position and is quadratic on hex data.)
    const tailStart = hexRunStart(text);
    const tailLength = text.length - tailStart;
    inHexRun = tailLength >= 100;
    if (tailLength && !inHexRun) carry = text.slice(tailStart);
    text = text.slice(0, tailStart).replace(/[0-9a-fA-F]{100,}/g, '');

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

// RTF groups that hold formatting data, not document text (font/colour/style tables,
// document info, embedded objects, field instructions, headers and footers…).
const RTF_SKIP_GROUPS = new Set([
  'fonttbl', 'colortbl', 'stylesheet', 'info', 'listtable', 'listoverridetable', 'rsidtbl', 'generator',
  'xmlnstbl', 'latentstyles', 'themedata', 'colorschememapping', 'datastore', 'pict', 'object', 'shppict',
  'nonshppict', 'fldinst', 'header', 'headerl', 'headerr', 'headerf', 'footer', 'footerl', 'footerr', 'footerf',
  'pgdsctbl', 'revtbl', 'filetbl', 'bkmkstart', 'bkmkend', 'mmathPr', 'defchp', 'defpap',
]);
const RTF_BREAKS = new Set(['par', 'line', 'sect', 'page', 'row']);
const RTF_SPACES = new Set(['tab', 'cell', 'emspace', 'enspace', 'qmspace']);

/**
 * Plain text of an RTF document: skips formatting groups (and `{\*…}` destinations),
 * turns \par into line breaks and decodes \'hh and \uN escapes (Vietnamese is written with \uN).
 */
function rtfToText(rtf) {
  const out = [];
  const groups = []; // skip state of each enclosing group
  let skip = false;
  let fallbackChars = 0; // characters that follow \uN as a fallback for old readers
  let fallbackCount = 1; // \ucN
  let i = 0;

  const emit = (s) => {
    if (fallbackChars > 0) fallbackChars -= 1;
    else if (!skip) out.push(s);
  };

  while (i < rtf.length) {
    const c = rtf[i];
    if (c === '{') {
      groups.push(skip);
      i += 1;
    } else if (c === '}') {
      skip = groups.pop() ?? false;
      i += 1;
    } else if (c === '\r' || c === '\n') {
      i += 1;
    } else if (c !== '\\') {
      emit(c);
      i += 1;
    } else {
      const next = rtf[i + 1];
      if (next === '*') {
        skip = true; // ignorable destination
        i += 2;
      } else if (next === "'") {
        emit(String.fromCharCode(parseInt(rtf.slice(i + 2, i + 4), 16) || 32));
        i += 4;
      } else if (next === '\\' || next === '{' || next === '}') {
        emit(next);
        i += 2;
      } else if (/[a-zA-Z]/.test(next ?? '')) {
        const m = /^([a-zA-Z]+)(-?\d+)? ?/.exec(rtf.slice(i + 1, i + 40));
        const [token, word, param] = m;
        i += 1 + token.length;
        if (RTF_SKIP_GROUPS.has(word)) skip = true;
        else if (RTF_BREAKS.has(word)) !skip && out.push('\n');
        else if (RTF_SPACES.has(word)) !skip && out.push(' ');
        else if (word === 'uc') fallbackCount = Number(param ?? 1);
        else if (word === 'u') {
          const code = Number(param ?? 0);
          if (!skip) out.push(String.fromCharCode(code < 0 ? code + 65536 : code));
          fallbackChars = fallbackCount;
        }
      } else {
        if (next === '~') emit(' ');
        i += 2; // other control symbols (\-, \_, \|, …)
      }
    }
  }
  return out.join('');
}

const stripRtf = (text) => (text.startsWith('{\\rtf') ? rtfToText(text) : text);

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

/**
 * Split text into pieces of at most `size` characters, cutting at line breaks so a sentence
 * or a table row is never split (a single line longer than `size` is cut by length).
 */
function chunkText(text, size) {
  const chunks = [];
  let current = '';
  for (const line of text.split('\n')) {
    if (current && current.length + 1 + line.length > size) {
      chunks.push(current);
      current = '';
    }
    for (let rest = line; rest.length > 0 || !current; ) {
      const room = size - (current ? current.length + 1 : 0);
      const piece = rest.slice(0, room);
      current = current ? `${current}\n${piece}` : piece;
      rest = rest.slice(piece.length);
      if (!rest.length) break;
      chunks.push(current);
      current = '';
    }
  }
  if (current.trim()) chunks.push(current);
  return chunks;
}

module.exports = { SUPPORTED_TYPES, isImage, extractTextFromFile, chunkText, _internals: { streamText, rtfToText, cleanText } };
