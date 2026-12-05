// Text extraction from large documents on disk, without a database.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { extractTextFromFile } = require('../src/infrastructure/documents');

// RTF writes Vietnamese as backslash-u escapes; build them from BS so no tool turns them into characters.
const BS = String.fromCharCode(92);

const tmpFile = (name, content) => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'learnlang-')), name);
  fs.writeFileSync(file, content);
  return file;
};

test('RTF saved as .doc: embedded image hex is dropped, text is kept', async () => {
  // ~30MB of picture data between two questions, split across many 1MB stream chunks.
  const hexLine = 'a1b2c3d4e5f6'.repeat(11) + '\r\n';
  const picture = String.raw`{\pict\pngblip ` + hexLine.repeat(220_000) + '}';
  const rtf =
    String.raw`{\rtf1\ansi\deff0 {\b Question 1.} Which port does the listener use?\par ` +
    picture +
    String.raw`\par Question 2. What is lsnrctl?\par}`;
  const file = tmpFile('exam.rtf.doc', rtf);

  const text = await extractTextFromFile(file, 'application/msword');
  assert.match(text, /Question 1\. Which port does the listener use\?/);
  assert.match(text, /Question 2\. What is lsnrctl\?/);
  assert.ok(!/a1b2c3d4e5f6/.test(text), 'image hex must not leak into the text');
  assert.ok(text.length < 500, `expected only the readable text, got ${text.length} chars`);
});

test('Word-style RTF: formatting tables are skipped, lines and Vietnamese are kept', async () => {
  const header =
    String.raw`{\rtf1\ansi\ansicpg1252\uc1\deff0{\fonttbl{\f0\froman{\*\panose 02020603050405020304}Times New Roman;}{\f1\fswiss Arial;}}` +
    String.raw`{\colortbl;\red0\green0\blue0;}{\stylesheet{\ql \snext0 Normal;}{\s1 heading 1;}{\*\cs10 \additive Default Paragraph Font;}}` +
    String.raw`{\*\generator Microsoft Word 11.0;}{\info{\title Oracle exam}{\author Admin}}{\*\latentstyles\lsdstimax376 {\lsdlocked0 Normal;}}`;
  const body =
    String.raw`\pard\plain {\b QUESTION 1}\par Which two statements are true?\par ` +
    String.raw`{\field{\*\fldinst HYPERLINK "http://x"}{\fldrslt link text}}\par ` +
    ['Gi', 'u7843?i th', 'u237?ch: ti', 'u7871?ng Vi', 'u7879?t '].join(BS) +
    String.raw`\'e9t\'e9\par}`;
  const file = tmpFile('exam.rtf.doc', header + body);

  const text = await extractTextFromFile(file, 'application/msword');
  assert.equal(text, 'QUESTION 1\nWhich two statements are true?\nlink text\nGiải thích: tiếng Việt été');
});

test('plain text keeps Vietnamese characters across chunk boundaries', async () => {
  const line = 'resilient - kiên cường, đàm phán, hạn chót\n';
  const file = tmpFile('vocab.txt', line.repeat(60_000)); // > 2MB, several chunks
  const text = await extractTextFromFile(file, 'text/plain');
  assert.ok(text.startsWith('resilient - kiên cường'));
  assert.ok(!text.includes('�'), 'no broken multi-byte characters');
  assert.ok(text.length <= 300_000, 'capped at the most any generator uses');
});
