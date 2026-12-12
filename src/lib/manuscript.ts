export interface ManuscriptBlock {
  type: 'date' | 'specimen' | 'paragraph';
  html: string;
  plain: string;
  isOpening?: boolean;
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Strips raw LLM markdown markers (`**` and backticks) while preserving
 * literary `*italics*` as <em>...</em> for print-grade typesetting.
 */
export function cleanProseToHtml(raw: string): { html: string; plain: string } {
  // Remove backticks cleanly without altering inner punctuation or spacing
  let cleaned = raw.replace(/`/g, '');
  // Remove bold double-asterisks cleanly so normal narrative never flashes bold mid-sentence
  cleaned = cleaned.replace(/\*\*([^*\n]+)\*\*/g, '$1');
  // Remove any leftover stray double asterisks
  cleaned = cleaned.replace(/\*\*/g, '');

  const plain = cleaned.replace(/\*([^*\n]+)\*/g, '$1');

  // Escape HTML first, then convert balanced *...* spans to <em>...</em>
  const escaped = escapeHtml(cleaned);
  const html = escaped.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');

  return { html, plain };
}

export function isSpecimenLine(plain: string): boolean {
  const trimmed = plain.trim();
  if (!trimmed) return false;
  if (trimmed === '78 / 116 / 12B') return true;
  if (/^BOOK\s+[ABC]:\s+/i.test(trimmed) && trimmed.length < 130) return true;
  if (/^HV-\d{4}\//.test(trimmed) && trimmed.length < 80) return true;
  return false;
}

export function formatDateHeader(rawLine: string): string {
  const inner = rawLine.trim().replace(/^\[DATE:\s*/i, '').replace(/\]$/, '').trim();
  return inner;
}

export function parseChapterBlocks(rawText: string): ManuscriptBlock[] {
  const lines = rawText.replace(/\r\n/g, '\n').split('\n');
  const blocks: ManuscriptBlock[] = [];
  let afterDateOrStart = true;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    if (/^\[DATE:.*\]$/i.test(trimmed)) {
      const dateText = formatDateHeader(trimmed);
      blocks.push({
        type: 'date',
        html: escapeHtml(dateText),
        plain: dateText,
      });
      afterDateOrStart = true;
      continue;
    }

    const { html, plain } = cleanProseToHtml(trimmed);
    if (!plain.trim()) continue;

    if (isSpecimenLine(plain)) {
      blocks.push({
        type: 'specimen',
        html,
        plain,
      });
      afterDateOrStart = true;
      continue;
    }

    blocks.push({
      type: 'paragraph',
      html,
      plain,
      isOpening: afterDateOrStart,
    });
    afterDateOrStart = false;
  }

  return blocks;
}

export function countProseWords(rawText: string): number {
  const body = rawText.replace(/^\[DATE:.*?\]\s*$/gm, '').trim();
  if (!body) return 0;
  return body.split(/\s+/).length;
}

export function toRoman(num: number): string {
  if (num <= 0) return '';
  const map: [number, string][] = [
    [1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'],
    [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'],
    [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i'],
  ];
  let n = num;
  let out = '';
  for (const [val, sym] of map) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return out;
}
