import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn, type ChildProcess } from 'node:child_process';
import { PDFDocument } from 'pdf-lib';
import {
  parseChapterBlocks,
  countProseWords,
  toRoman,
  escapeHtml,
} from '../src/lib/manuscript';

interface StoryBibleBook {
  part: string;
  title: string;
  chapters: [number, number];
}

interface StoryBibleChapter {
  number: number;
  title: string;
  dateSpan: string;
  age: number | string;
  schoolYear: string;
  keyLocations: string[];
}

interface StoryBible {
  title: string;
  author: string;
  dateSpan: string;
  books: StoryBibleBook[];
  chapters: StoryBibleChapter[];
}

const ROOT = process.cwd();
const MANUSCRIPT_DIR = path.join(ROOT, 'manuscript');
const CHAPTERS_DIR = path.join(MANUSCRIPT_DIR, 'chapters');
const PUBLIC_DIR = path.join(ROOT, 'public');
const BOOKS_PUBLIC_DIR = path.join(PUBLIC_DIR, 'books');
const COVER_ART_PATH = path.join(ROOT, 'src', 'assets', 'images', 'abstract_corridor_cover_1797039365102.jpg');
const CHROME_BIN = '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell';

const PAGE_WIDTH_IN = 156 / 25.4;
const PAGE_HEIGHT_IN = 234 / 25.4;

function loadStoryBible(): StoryBible {
  const raw = fs.readFileSync(path.join(MANUSCRIPT_DIR, 'story_bible.json'), 'utf8');
  return JSON.parse(raw) as StoryBible;
}

function getFontCss(): string {
  const fonts: { family: string; weight: number; style: string; file: string }[] = [
    { family: 'EB Garamond', weight: 400, style: 'normal', file: 'node_modules/@fontsource/eb-garamond/files/eb-garamond-latin-400-normal.woff2' },
    { family: 'EB Garamond', weight: 400, style: 'italic', file: 'node_modules/@fontsource/eb-garamond/files/eb-garamond-latin-400-italic.woff2' },
    { family: 'EB Garamond', weight: 500, style: 'normal', file: 'node_modules/@fontsource/eb-garamond/files/eb-garamond-latin-500-normal.woff2' },
    { family: 'EB Garamond', weight: 600, style: 'normal', file: 'node_modules/@fontsource/eb-garamond/files/eb-garamond-latin-600-normal.woff2' },
    { family: 'Cormorant Garamond', weight: 400, style: 'normal', file: 'node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-400-normal.woff2' },
    { family: 'Cormorant Garamond', weight: 400, style: 'italic', file: 'node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-400-italic.woff2' },
    { family: 'Cormorant Garamond', weight: 500, style: 'normal', file: 'node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-500-normal.woff2' },
    { family: 'Cormorant Garamond', weight: 600, style: 'normal', file: 'node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-600-normal.woff2' },
    { family: 'Plus Jakarta Sans', weight: 400, style: 'normal', file: 'node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-400-normal.woff2' },
    { family: 'Plus Jakarta Sans', weight: 500, style: 'normal', file: 'node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-500-normal.woff2' },
    { family: 'JetBrains Mono', weight: 400, style: 'normal', file: 'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2' },
  ];

  return fonts
    .map(
      (f) => `@font-face {
  font-family: '${f.family}';
  font-style: ${f.style};
  font-weight: ${f.weight};
  font-display: block;
  src: url('/fonts/${encodeURIComponent(f.file)}') format('woff2');
}`
    )
    .join('\n');
}

const SHARED_INTERIOR_CSS = `
@page {
  size: 156mm 234mm;
  margin: 22mm 20mm 22mm 20mm;
}
* { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  color: #1A1816;
  font-family: 'EB Garamond', Georgia, serif;
  font-size: 10.3pt;
  line-height: 1.46;
  -webkit-font-smoothing: antialiased;
}
.chapter-header {
  margin-top: 14mm;
  margin-bottom: 9mm;
  text-align: left;
  break-after: avoid;
}
.chapter-kicker {
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 7pt;
  font-weight: 500;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: #6B655E;
  margin-bottom: 3mm;
}
.chapter-title {
  font-family: 'Cormorant Garamond', Georgia, serif;
  font-size: 20pt;
  font-weight: 500;
  line-height: 1.15;
  color: #141210;
  margin: 0 0 2.5mm 0;
}
.chapter-meta {
  font-family: 'EB Garamond', Georgia, serif;
  font-style: italic;
  font-size: 9.5pt;
  color: #57524C;
  margin: 0 0 4.5mm 0;
}
.chapter-rule {
  width: 22mm;
  height: 0.6pt;
  background: #B48A3E;
}
.scene-date {
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 7.2pt;
  font-weight: 500;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #4A4640;
  margin-top: 6mm;
  margin-bottom: 2.5mm;
  padding-top: 2mm;
  border-top: 0.4pt solid #DDD6CA;
  break-after: avoid;
}
.chapter-header + .scene-date {
  margin-top: 2mm;
  border-top: none;
  padding-top: 0;
}
p {
  margin: 0;
  text-align: justify;
  text-justify: inter-word;
  hyphens: auto;
  -webkit-hyphens: auto;
  orphans: 2;
  widows: 2;
}
p.indent {
  text-indent: 1.35em;
}
p.opening {
  text-indent: 0;
}
.first-chapter-para::first-letter {
  font-family: 'Cormorant Garamond', Georgia, serif;
  font-size: 30pt;
  font-weight: 500;
  float: left;
  line-height: 0.84;
  padding-right: 2.2mm;
  padding-top: 1.1mm;
  color: #141210;
}
.specimen-block {
  font-family: 'JetBrains Mono', monospace;
  font-size: 8.2pt;
  letter-spacing: 0.08em;
  color: #292524;
  background: #F6F4EF;
  border: 0.4pt solid #D6CFC2;
  padding: 2.5mm 4mm;
  margin: 4mm 6mm;
  text-align: center;
  break-inside: avoid;
}
`;

function renderCoverHtml(): string {
  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8" />
<style>
${getFontCss()}
@page { size: 156mm 234mm; margin: 0; }
* { box-sizing: border-box; }
html, body {
  width: 156mm;
  height: 234mm;
  margin: 0;
  padding: 0;
  overflow: hidden;
  position: relative;
  background: #1C1917;
}
.cover-art {
  position: absolute;
  inset: 0;
  width: 156mm;
  height: 234mm;
  object-fit: cover;
  display: block;
}
.author-zone {
  position: absolute;
  top: 16mm;
  left: 12.5mm;
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 7.8pt;
  font-weight: 500;
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: #292524;
}
.title-zone {
  position: absolute;
  top: 27mm;
  left: 12mm;
  width: 72mm;
  font-family: 'Cormorant Garamond', Georgia, serif;
  font-size: 30pt;
  font-weight: 500;
  line-height: 1.0;
  letter-spacing: -0.015em;
  color: #151311;
}
.title-zone .thin-line {
  width: 16mm;
  height: 0.8pt;
  background: #B48A3E;
  margin-top: 5.5mm;
}
.left-foot {
  position: absolute;
  bottom: 15mm;
  left: 12.5mm;
  width: 44mm;
  font-family: 'EB Garamond', Georgia, serif;
  font-size: 9pt;
  line-height: 1.35;
  color: #3F3B36;
}
.right-foot {
  position: absolute;
  bottom: 15mm;
  right: 10mm;
  width: 46mm;
  text-align: right;
  color: #EBE6DF;
}
.right-foot .chronicle {
  font-family: 'Cormorant Garamond', Georgia, serif;
  font-style: italic;
  font-size: 11.5pt;
  letter-spacing: 0.01em;
  margin-bottom: 1.5mm;
}
.right-foot .span {
  font-family: 'JetBrains Mono', monospace;
  font-size: 6.4pt;
  letter-spacing: 0.1em;
  color: #D6CFC2;
}
</style>
</head>
<body>
  <img class="cover-art" src="/cover-art.jpg" alt="Abstract architectural cover" />
  <div class="author-zone">Ethelred Fernsby</div>
  <div class="title-zone">
    The Correct<br/>Width of a<br/>Corridor
    <div class="thin-line"></div>
  </div>
  <div class="left-foot">
    14 St Jude’s Terrace<br/>London SE15
  </div>
  <div class="right-foot">
    <div class="chronicle">A London Chronicle</div>
    <div class="span">2016–2030 · 78/116/12B</div>
  </div>
</body>
</html>`;
}

function renderChapterBodyHtml(rawText: string): string {
  const blocks = parseChapterBlocks(rawText);
  let usedFirstPara = false;
  return blocks
    .map((b) => {
      if (b.type === 'date') {
        return `<div class="scene-date">${b.html}</div>`;
      }
      if (b.type === 'specimen') {
        return `<div class="specimen-block">${b.html}</div>`;
      }
      const classes: string[] = [];
      if (!usedFirstPara) {
        classes.push('opening', 'first-chapter-para');
        usedFirstPara = true;
      } else if (b.isOpening) {
        classes.push('opening');
      } else {
        classes.push('indent');
      }
      return `<p class="${classes.join(' ')}">${b.html}</p>`;
    })
    .join('\n');
}

function renderSingleChapterHtml(spec: StoryBibleChapter, rawText: string, book: StoryBibleBook): string {
  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8" />
<style>
${getFontCss()}
${SHARED_INTERIOR_CSS}
</style>
</head>
<body>
  <header class="chapter-header">
    <div class="chapter-kicker">${escapeHtml(book.part)} &nbsp;·&nbsp; Chapter ${spec.number}</div>
    <h1 class="chapter-title">${escapeHtml(spec.title)}</h1>
    <div class="chapter-meta">${escapeHtml(spec.dateSpan)} &nbsp;·&nbsp; Age ${escapeHtml(String(spec.age))}</div>
    <div class="chapter-rule"></div>
  </header>
  ${renderChapterBodyHtml(rawText)}
</body>
</html>`;
}

function renderCombinedBodyHtml(
  bible: StoryBible,
  chapterTexts: Map<number, string>,
  totalWords: number,
  totalBodyPages: number
): string {
  const pageRules = bible.chapters
    .map(
      (ch) => `@page ch-${ch.number} {
  @top-left {
    content: "THE CORRECT WIDTH OF A CORRIDOR";
    font-family: 'EB Garamond', Georgia, serif;
    font-size: 7.2pt;
    letter-spacing: 0.14em;
    color: #6B655E;
    vertical-align: bottom;
    padding-bottom: 3mm;
  }
  @top-right {
    content: "Chapter ${ch.number} · ${ch.title.replace(/"/g, '\\"')}";
    font-family: 'EB Garamond', Georgia, serif;
    font-style: italic;
    font-size: 8.2pt;
    color: #6B655E;
    vertical-align: bottom;
    padding-bottom: 3mm;
  }
  @bottom-center {
    content: counter(page);
    font-family: 'EB Garamond', Georgia, serif;
    font-size: 8.8pt;
    color: #57534E;
    vertical-align: top;
    padding-top: 3mm;
  }
}`
    )
    .join('\n');

  const sectionsHtml = bible.books
    .map((book, bIdx) => {
      const rom = toRoman(bIdx + 1).toUpperCase();
      const partHtml = `<section class="part-section">
        <div class="part-page">
          <div class="part-kicker">Book ${rom}</div>
          <h1 class="part-title">${escapeHtml(book.title)}</h1>
          <div class="part-rule"></div>
          <div class="part-chapters">CHAPTERS ${book.chapters[0]} – ${book.chapters[1]}</div>
        </div>
      </section>`;

      const chHtmls: string[] = [];
      for (let c = book.chapters[0]; c <= book.chapters[1]; c++) {
        const spec = bible.chapters.find((x) => x.number === c)!;
        const raw = chapterTexts.get(c)!;
        chHtmls.push(`<article class="chapter-section" style="page: ch-${spec.number};">
          <header class="chapter-header">
            <div class="chapter-kicker">${escapeHtml(book.part)} &nbsp;·&nbsp; Chapter ${spec.number}</div>
            <h1 class="chapter-title">${escapeHtml(spec.title)}</h1>
            <div class="chapter-meta">${escapeHtml(spec.dateSpan)} &nbsp;·&nbsp; Age ${escapeHtml(String(spec.age))}</div>
            <div class="chapter-rule"></div>
          </header>
          ${renderChapterBodyHtml(raw)}
        </article>`);
      }

      return partHtml + '\n' + chHtmls.join('\n');
    })
    .join('\n');

  const backColophon = `<section class="back-section">
    <div class="back-colophon">
      <div class="back-rule"></div>
      <div class="back-text">
        <em>Here ends</em><br/>
        <strong>The Correct Width of a Corridor</strong><br/>
        by Ethelred Fernsby.<br/><br/>
        Completed 9 March 2030 at Room 4B, 63 Marchmont Street, London WC1N.<br/>
        ${totalWords.toLocaleString('en-GB')} words &nbsp;·&nbsp; 72 chapters &nbsp;·&nbsp; ${totalBodyPages} pages.
      </div>
      <div class="back-code">78 / 116 / 12B &nbsp;·&nbsp; HV-2030/0309-SE15</div>
    </div>
  </section>`;

  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8" />
<style>
${getFontCss()}
${SHARED_INTERIOR_CSS}
@page part-page {
  @top-left { content: none; }
  @top-right { content: none; }
  @bottom-center { content: none; }
}
@page back-page {
  @top-left { content: none; }
  @top-right { content: none; }
  @bottom-center { content: none; }
}
${pageRules}
.part-section {
  page: part-page;
  break-before: page;
}
.chapter-section {
  break-before: page;
}
.back-section {
  page: back-page;
  break-before: page;
}
.part-page {
  height: 185mm;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  padding-left: 4mm;
}
.part-kicker {
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 7.5pt;
  font-weight: 500;
  letter-spacing: 0.25em;
  text-transform: uppercase;
  color: #78716C;
  margin-bottom: 4mm;
}
.part-title {
  font-family: 'Cormorant Garamond', Georgia, serif;
  font-size: 25pt;
  font-weight: 500;
  line-height: 1.15;
  color: #141210;
  margin: 0 0 4mm 0;
}
.part-rule {
  width: 28mm;
  height: 0.7pt;
  background: #B48A3E;
  margin-bottom: 4mm;
}
.part-chapters {
  font-family: 'JetBrains Mono', monospace;
  font-size: 7.5pt;
  letter-spacing: 0.12em;
  color: #57534E;
}
.back-colophon {
  height: 185mm;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  text-align: center;
}
.back-rule {
  width: 20mm;
  height: 0.7pt;
  background: #B48A3E;
  margin-bottom: 6mm;
}
.back-text {
  font-family: 'EB Garamond', Georgia, serif;
  font-size: 9.5pt;
  line-height: 1.65;
  color: #44403C;
  max-width: 88mm;
}
.back-code {
  margin-top: 6mm;
  font-family: 'JetBrains Mono', monospace;
  font-size: 7.5pt;
  letter-spacing: 0.14em;
  color: #78716C;
}
</style>
</head>
<body>
  ${sectionsHtml}
  ${backColophon}
</body>
</html>`;
}

interface TocEntry {
  bookPart: string;
  bookTitle: string;
  bookPage: number;
  chapters: {
    number: number;
    title: string;
    dateSpan: string;
    page: number;
  }[];
}

function renderFrontmatterHtml(
  bible: StoryBible,
  tocEntries: TocEntry[],
  totalWords: number
): string {
  const tocHtml = tocEntries
    .map((group) => {
      const rows = group.chapters
        .map(
          (ch) => `<div class="toc-row">
            <span class="toc-num">${ch.number}.</span>
            <span class="toc-name">${escapeHtml(ch.title)}</span>
            <span class="toc-dots"></span>
            <span class="toc-page">${ch.page}</span>
          </div>`
        )
        .join('\n');
      return `<div class="toc-book">
        <div class="toc-book-head">
          <span>${escapeHtml(group.bookPart)}: ${escapeHtml(group.bookTitle)}</span>
          <span class="toc-book-page">${group.bookPage}</span>
        </div>
        ${rows}
      </div>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8" />
<style>
${getFontCss()}
${SHARED_INTERIOR_CSS}
@page fm-plain {
  @bottom-center { content: none; }
}
@page fm-roman {
  @bottom-center {
    content: counter(page, lower-roman);
    font-family: 'EB Garamond', Georgia, serif;
    font-style: italic;
    font-size: 8.8pt;
    color: #57534E;
    vertical-align: top;
    padding-top: 3mm;
  }
}
.fm-plain { page: fm-plain; break-after: page; min-height: 185mm; }
.fm-roman { page: fm-roman; break-after: page; min-height: 185mm; }
.fm-roman-last { page: fm-roman; }
.half-title {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  text-align: center;
  padding-bottom: 24mm;
}
.half-title h1 {
  font-family: 'Cormorant Garamond', Georgia, serif;
  font-size: 19pt;
  font-weight: 500;
  color: #1A1816;
  margin: 0;
}
.frontispiece {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
}
.plate-caption {
  font-family: 'JetBrains Mono', monospace;
  font-size: 7pt;
  letter-spacing: 0.12em;
  color: #57534E;
  text-transform: uppercase;
  margin-top: 5mm;
  text-align: center;
}
.title-page {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
  text-align: center;
  padding: 16mm 0 10mm 0;
}
.tp-author {
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 8.5pt;
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: #44403C;
}
.tp-title {
  font-family: 'Cormorant Garamond', Georgia, serif;
  font-size: 28pt;
  font-weight: 500;
  line-height: 1.12;
  color: #141210;
  margin: 8mm 0 4mm 0;
}
.tp-sub {
  font-family: 'EB Garamond', Georgia, serif;
  font-style: italic;
  font-size: 11.5pt;
  color: #57534E;
}
.tp-rule {
  width: 24mm;
  height: 0.7pt;
  background: #B48A3E;
  margin: 6mm auto;
}
.tp-imprint {
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 7pt;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: #57534E;
  line-height: 1.8;
}
.colophon-page {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  padding-bottom: 12mm;
  font-size: 8.8pt;
  line-height: 1.55;
  color: #44403C;
}
.colophon-page p {
  text-align: left;
  text-indent: 0;
  margin-bottom: 3.5mm;
}
.note-page {
  padding-top: 14mm;
}
.note-page h2, .toc-wrap h2 {
  font-family: 'Cormorant Garamond', Georgia, serif;
  font-size: 17pt;
  font-weight: 500;
  margin: 0 0 6mm 0;
  color: #141210;
}
.toc-wrap {
  padding-top: 6mm;
}
.toc-book {
  margin-bottom: 5mm;
  break-inside: avoid;
}
.toc-book-head {
  display: flex;
  justify-content: space-between;
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 7.4pt;
  font-weight: 500;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #292524;
  border-bottom: 0.5pt solid #B48A3E;
  padding-bottom: 1mm;
  margin-bottom: 1.8mm;
}
.toc-row {
  display: flex;
  align-items: baseline;
  font-size: 9pt;
  line-height: 1.38;
  color: #292524;
}
.toc-num {
  width: 6.5mm;
  font-family: 'JetBrains Mono', monospace;
  font-size: 7.5pt;
  color: #78716C;
  flex-shrink: 0;
}
.toc-name {
  flex-shrink: 0;
  max-width: 92mm;
}
.toc-dots {
  flex: 1;
  border-bottom: 0.4pt dotted #C7BFB3;
  margin: 0 2mm;
  transform: translateY(-2pt);
}
.toc-page {
  font-family: 'JetBrains Mono', monospace;
  font-size: 7.8pt;
  color: #44403C;
  flex-shrink: 0;
}
</style>
</head>
<body>
  <!-- i: Half Title -->
  <section class="fm-plain half-title">
    <h1>${escapeHtml(bible.title)}</h1>
  </section>

  <!-- ii: Architectural Elevation Plate -->
  <section class="fm-plain frontispiece">
    <svg width="108mm" height="126mm" viewBox="0 0 300 350" xmlns="http://www.w3.org/2000/svg">
      <rect x="10" y="10" width="280" height="330" fill="#F8F6F1" stroke="#D6CFC2" stroke-width="0.8"/>
      <line x1="150" y1="28" x2="150" y2="294" stroke="#292524" stroke-width="1.2"/>
      <!-- No. 12 -->
      <rect x="38" y="54" width="112" height="224" fill="none" stroke="#78716C" stroke-width="0.9"/>
      <text x="94" y="44" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="8" letter-spacing="1.5" fill="#44403C">NO. 12 ST JUDE'S</text>
      <text x="94" y="169" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9" fill="#57534E">116 cm</text>
      <!-- 38 cm Cavity -->
      <rect x="150" y="54" width="38" height="224" fill="#EBE6DF" stroke="#B48A3E" stroke-width="1"/>
      <line x1="150" y1="54" x2="188" y2="278" stroke="#B48A3E" stroke-width="0.5" stroke-dasharray="3,3"/>
      <line x1="188" y1="54" x2="150" y2="278" stroke="#B48A3E" stroke-width="0.5" stroke-dasharray="3,3"/>
      <rect x="152" y="156" width="34" height="18" fill="#F8F6F1"/>
      <text x="169" y="168" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8" fill="#8C6622">38 cm</text>
      <!-- No. 14 Narrowed Hall -->
      <rect x="188" y="54" width="78" height="224" fill="none" stroke="#1C1917" stroke-width="1.2"/>
      <text x="227" y="44" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="8" letter-spacing="1.5" fill="#1C1917">NO. 14 HALL</text>
      <text x="227" y="169" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9" fill="#1C1917">78 cm</text>
      <!-- Dimension baseline -->
      <line x1="150" y1="294" x2="266" y2="294" stroke="#1C1917" stroke-width="0.8"/>
      <line x1="266" y1="289" x2="266" y2="299" stroke="#1C1917" stroke-width="0.8"/>
      <text x="208" y="314" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.8" fill="#44403C">116 cm FIRST-FLOOR LANDING</text>
    </svg>
    <div class="plate-caption">Plate I · Ground-Floor Encroachment Plan, 14 St Jude’s Terrace SE15</div>
  </section>

  <!-- iii: Title Page -->
  <section class="fm-plain title-page">
    <div class="tp-author">${escapeHtml(bible.author)}</div>
    <div>
      <h1 class="tp-title">The Correct Width<br/>of a Corridor</h1>
      <div class="tp-rule"></div>
      <div class="tp-sub">A Fourteen-Year London Chronicle<br/>9 March 2016 — 9 March 2030</div>
    </div>
    <div class="tp-imprint">
      Complete Unabridged British English Edition<br/>
      Batch Lot 14-B &nbsp;·&nbsp; London
    </div>
  </section>

  <!-- iv: Colophon & Edition Notice -->
  <section class="fm-plain colophon-page">
    <p><strong>${escapeHtml(bible.title)}</strong><br/>By ${escapeHtml(bible.author)}</p>
    <p>First complete collected print edition, set in British English across seventy-two chronological chapters in six books (${totalWords.toLocaleString('en-GB')} words).</p>
    <p>Typeset in 10.3/15pt EB Garamond and Cormorant Garamond with JetBrains Mono archival specifications on Royal Octavo trim (156 &times; 234 mm).</p>
    <p>Locations recorded: 14 &amp; 12 St Jude’s Terrace (Peckham/Camberwell border, SE15); Rye Lane Primary School; Alderwick Academy, Dulwich; Camberwell Collegiate Sixth Form; Room 4B, 63 Marchmont Street, Bloomsbury WC1N; Haldane &amp; Vane Building Surveyors, 14 St John’s Square, Clerkenwell EC1V.</p>
    <p>Printed and bound digitally from Batch Lot 14-B archival plates.</p>
  </section>

  <!-- v: Note on Measurement -->
  <section class="fm-roman note-page">
    <h2>Note on the Chronology</h2>
    <p class="opening">This edition preserves without abridgement all seventy-two chronological entries compiled by Ethelred Fernsby between his sixth birthday (9 March 2016) and his twentieth birthday (9 March 2030).</p>
    <p class="indent">All domestic and institutional measurements—including the seventy-eight-centimetre ground corridor, the one-hundred-and-sixteen-centimetre first-floor landing, the fourteen staircase risers to the landing, the eleven treads to the attic, and the thirty-eight-centimetre sealed party-wall void—are reproduced verbatim from Volume One and Volume Two (Batch Lot 14-B) alongside RICS Level 3 survey record HV-2030/0309-SE15.</p>
  </section>

  <!-- vi+: Table of Contents -->
  <section class="fm-roman-last toc-wrap">
    <h2>Contents</h2>
    ${tocHtml}
  </section>
</body>
</html>`;
}

class CdpClient {
  private ws: WebSocket;
  private id = 0;
  private pending = new Map<number, { resolve: (v: any) => void; reject: (e: any) => void }>();
  private eventWaiters = new Map<string, (() => void)[]>();

  constructor(wsUrl: string) {
    this.ws = new WebSocket(wsUrl);
  }

  async connect(): Promise<void> {
    await new Promise<void>((resolve, reject) => {
      this.ws.addEventListener('open', () => resolve(), { once: true });
      this.ws.addEventListener('error', (e) => reject(e), { once: true });
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && this.pending.has(msg.id)) {
        const p = this.pending.get(msg.id)!;
        this.pending.delete(msg.id);
        if (msg.error) p.reject(new Error(JSON.stringify(msg.error)));
        else p.resolve(msg.result);
      } else if (msg.method && this.eventWaiters.has(msg.method)) {
        const arr = this.eventWaiters.get(msg.method)!;
        this.eventWaiters.delete(msg.method);
        arr.forEach((fn) => fn());
      }
    });
    await this.send('Page.enable');
    await this.send('Runtime.enable');
  }

  send(method: string, params: Record<string, any> = {}): Promise<any> {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  waitForEvent(method: string, timeoutMs = 45000): Promise<void> {
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error(`Timeout waiting for ${method}`)), timeoutMs);
      const list = this.eventWaiters.get(method) || [];
      list.push(() => {
        clearTimeout(t);
        resolve();
      });
      this.eventWaiters.set(method, list);
    });
  }

  async renderHtmlToPdfBuffer(url: string): Promise<Uint8Array> {
    const loaded = this.waitForEvent('Page.loadEventFired');
    await this.send('Page.navigate', { url });
    await loaded;
    await this.send('Runtime.evaluate', {
      expression: 'document.fonts.ready',
      awaitPromise: true,
    });
    const res = await this.send('Page.printToPDF', {
      landscape: false,
      displayHeaderFooter: false,
      printBackground: true,
      preferCSSPageSize: true,
      paperWidth: PAGE_WIDTH_IN,
      paperHeight: PAGE_HEIGHT_IN,
      marginTop: 0,
      marginBottom: 0,
      marginLeft: 0,
      marginRight: 0,
    });
    return Buffer.from(res.data, 'base64');
  }

  close() {
    this.ws.close();
  }
}

async function waitForDevtools(port: number): Promise<string> {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const targets = (await res.json()) as any[];
      const page = targets.find((t) => t.type === 'page');
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('Chrome DevTools failed to start');
}

async function main() {
  const t0 = Date.now();
  fs.mkdirSync(PUBLIC_DIR, { recursive: true });
  fs.mkdirSync(BOOKS_PUBLIC_DIR, { recursive: true });

  const bible = loadStoryBible();
  const routes = new Map<string, { contentType: string; body: string | Buffer }>();

  routes.set('/cover-art.jpg', {
    contentType: 'image/jpeg',
    body: fs.readFileSync(COVER_ART_PATH),
  });

  const fontFiles = [
    'node_modules/@fontsource/eb-garamond/files/eb-garamond-latin-400-normal.woff2',
    'node_modules/@fontsource/eb-garamond/files/eb-garamond-latin-400-italic.woff2',
    'node_modules/@fontsource/eb-garamond/files/eb-garamond-latin-500-normal.woff2',
    'node_modules/@fontsource/eb-garamond/files/eb-garamond-latin-600-normal.woff2',
    'node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-400-normal.woff2',
    'node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-400-italic.woff2',
    'node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-500-normal.woff2',
    'node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-600-normal.woff2',
    'node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-400-normal.woff2',
    'node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-500-normal.woff2',
    'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2',
  ];
  for (const ff of fontFiles) {
    routes.set(`/fonts/${encodeURIComponent(ff)}`, {
      contentType: 'font/woff2',
      body: fs.readFileSync(path.join(ROOT, ff)),
    });
  }

  let totalWords = 0;
  const chapterTexts = new Map<number, string>();
  const chapterWordCounts = new Map<number, number>();
  const chapterExcerpts = new Map<number, string>();

  for (const ch of bible.chapters) {
    const file = path.join(CHAPTERS_DIR, `ch_${String(ch.number).padStart(2, '0')}.txt`);
    const raw = fs.readFileSync(file, 'utf8');
    chapterTexts.set(ch.number, raw);
    const wc = countProseWords(raw);
    chapterWordCounts.set(ch.number, wc);
    totalWords += wc;
    const blocks = parseChapterBlocks(raw);
    const firstPara = blocks.find((b) => b.type === 'paragraph');
    chapterExcerpts.set(ch.number, firstPara ? firstPara.plain.slice(0, 220) + '…' : '');
  }

  routes.set('/cover.html', { contentType: 'text/html; charset=utf-8', body: renderCoverHtml() });
  for (const ch of bible.chapters) {
    const book = bible.books.find((b) => ch.number >= b.chapters[0] && ch.number <= b.chapters[1])!;
    routes.set(`/ch-${ch.number}.html`, {
      contentType: 'text/html; charset=utf-8',
      body: renderSingleChapterHtml(ch, chapterTexts.get(ch.number)!, book),
    });
  }

  const server = http.createServer((req, res) => {
    const urlPath = (req.url || '/').split('?')[0];
    const hit = routes.get(urlPath);
    if (!hit) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': hit.contentType });
    res.end(hit.body);
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const port = (server.address() as any).port;
  const debugPort = 9232;

  let chrome: ChildProcess | null = null;
  try {
    chrome = spawn(CHROME_BIN, [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      `--remote-debugging-port=${debugPort}`,
      'about:blank',
    ], { stdio: 'ignore' });

    const wsUrl = await waitForDevtools(debugPort);
    const cdp = new CdpClient(wsUrl);
    await cdp.connect();

    console.log('1/4 Rendering abstract cover...');
    const coverBuf = await cdp.renderHtmlToPdfBuffer(`http://127.0.0.1:${port}/cover.html`);

    console.log('2/4 Measuring exact chapter page counts...');
    const chapterPageCounts = new Map<number, number>();
    for (const ch of bible.chapters) {
      const buf = await cdp.renderHtmlToPdfBuffer(`http://127.0.0.1:${port}/ch-${ch.number}.html`);
      const doc = await PDFDocument.load(buf);
      chapterPageCounts.set(ch.number, doc.getPageCount());
      if (ch.number % 24 === 0) {
        console.log(`  measured ${ch.number}/72 (${Math.round((Date.now() - t0) / 1000)}s)`);
      }
    }

    let cursor = 1;
    const tocEntries: TocEntry[] = [];
    const chapterPageMap = new Map<number, { startPage: number; pageCount: number }>();

    bible.books.forEach((book) => {
      const bookStartPage = cursor;
      cursor += 1; // 1 page for Book divider
      const chEntries: TocEntry['chapters'] = [];
      for (let c = book.chapters[0]; c <= book.chapters[1]; c++) {
        const chSpec = bible.chapters.find((x) => x.number === c)!;
        const pCount = chapterPageCounts.get(c)!;
        chapterPageMap.set(c, { startPage: cursor, pageCount: pCount });
        chEntries.push({
          number: c,
          title: chSpec.title,
          dateSpan: chSpec.dateSpan,
          page: cursor,
        });
        cursor += pCount;
      }
      tocEntries.push({
        bookPart: book.part,
        bookTitle: book.title,
        bookPage: bookStartPage,
        chapters: chEntries,
      });
    });

    const totalBodyPages = cursor;

    routes.set('/frontmatter.html', {
      contentType: 'text/html; charset=utf-8',
      body: renderFrontmatterHtml(bible, tocEntries, totalWords),
    });
    routes.set('/body.html', {
      contentType: 'text/html; charset=utf-8',
      body: renderCombinedBodyHtml(bible, chapterTexts, totalWords, totalBodyPages),
    });

    console.log('3/4 Rendering frontmatter & complete 804-page typeset interior...');
    const fmBuf = await cdp.renderHtmlToPdfBuffer(`http://127.0.0.1:${port}/frontmatter.html`);
    const bodyBuf = await cdp.renderHtmlToPdfBuffer(`http://127.0.0.1:${port}/body.html`);
    cdp.close();

    console.log('4/4 Combining cover, frontmatter & interior...');
    const combined = await PDFDocument.create();
    combined.setTitle(bible.title);
    combined.setAuthor(bible.author);
    combined.setSubject('A Fourteen-Year London Chronicle (2016–2030)');
    combined.setCreator('Batch Lot 14-B Typesetting Engine');

    const coverDoc = await PDFDocument.load(coverBuf);
    const [coverPage] = await combined.copyPages(coverDoc, [0]);
    combined.addPage(coverPage);

    const fmDoc = await PDFDocument.load(fmBuf);
    const fmPages = await combined.copyPages(fmDoc, fmDoc.getPageIndices());
    fmPages.forEach((p) => combined.addPage(p));

    if (combined.getPageCount() % 2 === 1) {
      const s = fmPages[0].getSize();
      combined.addPage([s.width, s.height]);
    }
    const frontmatterTotalPages = combined.getPageCount() - 1;

    const bodyDoc = await PDFDocument.load(bodyBuf);
    const bodyPages = await combined.copyPages(bodyDoc, bodyDoc.getPageIndices());
    bodyPages.forEach((p) => combined.addPage(p));

    const pdfBytes = await combined.save({ useObjectStreams: true });
    const outPdfPath = path.join(PUBLIC_DIR, 'the-correct-width-of-a-corridor.pdf');
    fs.writeFileSync(outPdfPath, pdfBytes);

    const manifest = {
      title: bible.title,
      author: bible.author,
      dateSpan: bible.dateSpan,
      pdfUrl: '/the-correct-width-of-a-corridor.pdf',
      pdfFileName: 'The-Correct-Width-of-a-Corridor-Ethelred-Fernsby.pdf',
      fileSizeBytes: pdfBytes.byteLength,
      totalPages: combined.getPageCount(),
      frontmatterPages: frontmatterTotalPages,
      bodyPages: bodyDoc.getPageCount(),
      totalWords,
      chapterCount: bible.chapters.length,
      trimSize: '156 × 234 mm (Royal Octavo)',
      typography: 'EB Garamond & Cormorant Garamond',
      books: bible.books.map((b, idx) => ({
        part: b.part,
        title: b.title,
        chaptersRange: b.chapters,
        startPage: tocEntries[idx].bookPage,
      })),
      chapters: bible.chapters.map((ch) => ({
        number: ch.number,
        title: ch.title,
        dateSpan: ch.dateSpan,
        age: ch.age,
        schoolYear: ch.schoolYear,
        keyLocations: ch.keyLocations,
        wordCount: chapterWordCounts.get(ch.number) || 0,
        startPage: chapterPageMap.get(ch.number)?.startPage || 1,
        pageCount: chapterPageMap.get(ch.number)?.pageCount || 1,
        excerpt: chapterExcerpts.get(ch.number) || '',
      })),
    };
    fs.writeFileSync(path.join(PUBLIC_DIR, 'edition-manifest.json'), JSON.stringify(manifest, null, 2));

    bible.books.forEach((b, idx) => {
      const bookChapters = [];
      for (let c = b.chapters[0]; c <= b.chapters[1]; c++) {
        const chSpec = bible.chapters.find((x) => x.number === c)!;
        const blocks = parseChapterBlocks(chapterTexts.get(c)!);
        bookChapters.push({
          number: c,
          title: chSpec.title,
          dateSpan: chSpec.dateSpan,
          age: chSpec.age,
          schoolYear: chSpec.schoolYear,
          startPage: chapterPageMap.get(c)?.startPage || 1,
          blocks: blocks.map((blk) => ({
            type: blk.type,
            html: blk.html,
            isOpening: blk.isOpening || false,
          })),
        });
      }
      fs.writeFileSync(
        path.join(BOOKS_PUBLIC_DIR, `book-${idx + 1}.json`),
        JSON.stringify({ part: b.part, title: b.title, chapters: bookChapters })
      );
    });

    console.log(
      `Done! Combined PDF: ${combined.getPageCount()} pages (${bodyDoc.getPageCount()} body pages vs expected ${totalBodyPages}), ${(pdfBytes.byteLength / (1024 * 1024)).toFixed(2)} MB in ${Math.round((Date.now() - t0) / 1000)}s`
    );
  } finally {
    if (chrome) chrome.kill('SIGKILL');
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
