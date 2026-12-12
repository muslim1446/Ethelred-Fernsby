import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanProseToHtml,
  parseChapterBlocks,
  countProseWords,
  toRoman,
} from './manuscript';

test('cleanProseToHtml strips backticks and bold markers while preserving italics', () => {
  const input = 'Inside **Haldane & Vane (`14 St John’s Square`)**, he noted *784 mm* carefully.';
  const { html, plain } = cleanProseToHtml(input);
  assert.equal(plain, 'Inside Haldane & Vane (14 St John’s Square), he noted 784 mm carefully.');
  assert.equal(
    html,
    'Inside Haldane &amp; Vane (14 St John’s Square), he noted <em>784 mm</em> carefully.'
  );
  assert.equal(html.includes('`'), false);
  assert.equal(html.includes('**'), false);
});

test('parseChapterBlocks handles date headers, specimen lines, and opening paragraphs', () => {
  const sample = `[DATE: 9 March 2016]

First paragraph after date.

Second paragraph indented.

78 / 116 / 12B

Paragraph after specimen.`;

  const blocks = parseChapterBlocks(sample);
  assert.equal(blocks.length, 5);
  assert.equal(blocks[0].type, 'date');
  assert.equal(blocks[0].plain, '9 March 2016');
  assert.equal(blocks[1].type, 'paragraph');
  assert.equal(blocks[1].isOpening, true);
  assert.equal(blocks[2].type, 'paragraph');
  assert.equal(blocks[2].isOpening, false);
  assert.equal(blocks[3].type, 'specimen');
  assert.equal(blocks[3].plain, '78 / 116 / 12B');
  assert.equal(blocks[4].isOpening, true);
});

test('countProseWords excludes [DATE: ...] lines', () => {
  const text = '[DATE: 9 March 2016]\n\nOne two three four.\nFive six.';
  assert.equal(countProseWords(text), 6);
});

test('toRoman converts frontmatter page numbers accurately', () => {
  assert.equal(toRoman(1), 'i');
  assert.equal(toRoman(4), 'iv');
  assert.equal(toRoman(9), 'ix');
  assert.equal(toRoman(14), 'xiv');
});
