import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, BookOpen, Download, Search } from 'lucide-react';
import ledgerStudyImg from './assets/images/brass_ledger_study_1797039366499.jpg';
import corridorStudyImg from './assets/images/corridor_plaster_study_1797039367958.jpg';
import { BookCoverPreview } from './components/BookCoverPreview';
import { ChapterReaderModal } from './components/ChapterReaderModal';
import type { EditionManifest } from './types/edition';

function formatMegabytes(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function App() {
  const [manifest, setManifest] = useState<EditionManifest | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedBookIdx, setSelectedBookIdx] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeChapter, setActiveChapter] = useState<number | null>(null);
  const [ledgerImgErr, setLedgerImgErr] = useState(false);
  const [corridorImgErr, setCorridorImgErr] = useState(false);

  useEffect(() => {
    fetch('/edition-manifest.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<EditionManifest>;
      })
      .then((data) => setManifest(data))
      .catch(() => setLoadError('Edition manifest could not be loaded.'));
  }, []);

  const filteredChapters = useMemo(() => {
    if (!manifest) return [];
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      return manifest.chapters.filter(
        (ch) =>
          ch.title.toLowerCase().includes(q) ||
          ch.dateSpan.toLowerCase().includes(q) ||
          ch.keyLocations.some((loc) => loc.toLowerCase().includes(q)) ||
          String(ch.number) === q
      );
    }
    const activeBook = manifest.books[selectedBookIdx];
    if (!activeBook) return [];
    return manifest.chapters.filter(
      (ch) =>
        ch.number >= activeBook.chaptersRange[0] &&
        ch.number <= activeBook.chaptersRange[1]
    );
  }, [manifest, selectedBookIdx, searchQuery]);

  if (loadError) {
    return (
      <main className="min-h-screen flex items-center justify-center p-8 bg-[#FBF9F5] text-[#181614]">
        <div className="max-w-md text-center">
          <h1 className="font-serif text-3xl mb-2">The Correct Width of a Corridor</h1>
          <p className="text-sm text-[#57534E]">{loadError}</p>
        </div>
      </main>
    );
  }

  if (!manifest) {
    return (
      <main className="min-h-screen flex items-center justify-center p-8 bg-[#FBF9F5] text-[#57534E]">
        <p className="text-sm">Loading collected edition…</p>
      </main>
    );
  }

  const fileSizeLabel = formatMegabytes(manifest.fileSizeBytes);

  return (
    <div className="min-h-screen bg-[#FBF9F5] text-[#181614] flex flex-col">
      {/* Top Bar Contract: exactly 3 zones */}
      <header className="border-b border-[#E4DEC9] bg-[#FBF9F5]/95 backdrop-blur-xs sticky top-0 z-30">
        <div className="max-w-[1200px] mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-serif text-xl font-medium tracking-tight text-[#141210] whitespace-nowrap shrink-0"
          >
            Ethelred Fernsby
          </a>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm text-[#57534E]"
          >
            <a
              href="#overview"
              className="hover:text-[#141210] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Overview
            </a>
            <a
              href="#architecture"
              className="hover:text-[#141210] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Architecture
            </a>
            <a
              href="#chronology"
              className="hover:text-[#141210] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Six Books
            </a>
            <button
              type="button"
              onClick={() => setActiveChapter(1)}
              className="hover:text-[#141210] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Read Excerpt
            </button>
          </nav>

          <div className="shrink-0">
            <a
              href={manifest.pdfUrl}
              download={manifest.pdfFileName}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#181614] text-[#FBF9F5] hover:bg-[#2F2B27] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Download PDF
            </a>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Split Section */}
        <section id="overview" className="max-w-[1200px] mx-auto px-6 pt-12 pb-14 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left Editorial Column */}
            <div className="lg:col-span-6 flex flex-col justify-between py-2">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B655E] mb-5">
                  <span>Complete British English Edition</span>
                  <span aria-hidden="true">·</span>
                  <span>{manifest.dateSpan}</span>
                  <span aria-hidden="true">·</span>
                  <span>Batch Lot 14-B</span>
                </div>

                <h1 className="font-serif text-[2.65rem] sm:text-[3.4rem] lg:text-[3.85rem] font-medium leading-[1.03] tracking-[-0.015em] text-[#141210] text-balance mb-6">
                  {manifest.title}
                </h1>

                <p className="text-[15.5px] leading-[1.7] text-[#3F3B36] max-w-[54ch] mb-6">
                  Between his sixth birthday on 9 March 2016 and his twentieth on 9 March 2030, Ethelred Fernsby recorded the exact dimensions of every corridor, stair riser, school desk, and boundary wall in his South London home—until an intrusive party-wall survey on his twentieth birthday opened the thirty-eight-centimetre void hidden inside 14 St Jude’s Terrace.
                </p>

                <p className="text-[14.5px] leading-[1.68] text-[#57534E] max-w-[54ch] mb-8">
                  This collected print edition brings together all six books and seventy-two dated chapters—typeset in {manifest.typography} on {manifest.trimSize} with an architectural frontispiece, full table of contents, and running chapter folios.
                </p>
              </div>

              <div className="pt-4 border-t border-[#E4DEC9]">
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={manifest.pdfUrl}
                    download={manifest.pdfFileName}
                    className="inline-flex items-center gap-2.5 px-5 py-3.5 text-sm font-medium bg-[#181614] text-[#FBF9F5] hover:bg-[#2E2A26] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    Download Complete PDF ({fileSizeLabel})
                  </a>

                  <button
                    type="button"
                    onClick={() => setActiveChapter(1)}
                    className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-medium text-[#181614] border border-[#CFC7B8] hover:bg-[#F2EFE8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" aria-hidden="true" />
                    Read Chapter 1
                  </button>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-[#6B655E] tabular-nums">
                    <span>{manifest.totalPages} total pages</span>
                    <span aria-hidden="true">/</span>
                    <span>{manifest.totalWords.toLocaleString('en-GB')} words</span>
                    <span aria-hidden="true">/</span>
                    <span>{manifest.chapterCount} chapters</span>
                  </div>
                  <a
                    href={manifest.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#57534E] hover:text-[#141210] underline underline-offset-4 whitespace-nowrap shrink-0"
                  >
                    Inspect PDF in browser
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>

            {/* Right Interactive Cover & Plate Stage */}
            <div className="lg:col-span-6 flex items-stretch">
              <BookCoverPreview
                totalPages={manifest.totalPages}
                onOpenSample={() => setActiveChapter(1)}
              />
            </div>
          </div>

          {/* 4-Column Edition Specification Strip */}
          <div className="mt-14 pt-8 border-t border-b border-[#E4DEC9] pb-8 grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <div className="text-xs text-[#6B655E] mb-1">Collected Extent</div>
              <div className="font-serif text-2xl font-medium text-[#141210] tabular-nums">
                {manifest.totalPages} Pages
              </div>
              <div className="text-xs font-mono text-[#57534E] mt-1 tabular-nums">
                {manifest.frontmatterPages} frontmatter · {manifest.bodyPages} body
              </div>
            </div>
            <div>
              <div className="text-xs text-[#6B655E] mb-1">Complete Word Count</div>
              <div className="font-serif text-2xl font-medium text-[#141210] tabular-nums">
                {manifest.totalWords.toLocaleString('en-GB')}
              </div>
              <div className="text-xs font-mono text-[#57534E] mt-1 tabular-nums">
                6 books · {manifest.chapterCount} chapters
              </div>
            </div>
            <div>
              <div className="text-xs text-[#6B655E] mb-1">Trim & Typography</div>
              <div className="font-serif text-2xl font-medium text-[#141210] tabular-nums">
                156 × 234 mm
              </div>
              <div className="text-xs font-mono text-[#57534E] mt-1">
                Royal Octavo · EB Garamond
              </div>
            </div>
            <div>
              <div className="text-xs text-[#6B655E] mb-1">Primary Survey Datum</div>
              <div className="font-serif text-2xl font-medium text-[#141210] tabular-nums">
                78 / 116 / 38 cm
              </div>
              <div className="text-xs font-mono text-[#57534E] mt-1">
                14 St Jude’s Terrace SE15
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Archival Studies & Architectural Context */}
        <section id="architecture" className="border-t border-[#E4DEC9] bg-[#F5F2EB] py-16">
          <div className="max-w-[1200px] mx-auto px-6">
            <div className="max-w-2xl mb-10">
              <div className="text-xs text-[#6B655E] mb-2">
                Architectural Provenance · Peckham & Clerkenwell
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#141210] text-balance mb-3">
                Fourteen Years Measured in Millimetres
              </h2>
              <p className="text-[15px] leading-relaxed text-[#4A4640]">
                Every structural anomaly in the chronicle—the fourteen stair risers, the eleven attic treads, the off-centre front bay of number fourteen, and the discrepancy between the 78 cm ground hall and 116 cm first-floor landing—anchors the physical mystery resolved on 9 March 2030.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <figure className="bg-[#FBF9F5] border border-[#E2DDD2] p-5">
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#292524]">
                  {!ledgerImgErr ? (
                    <img
                      src={ledgerStudyImg}
                      alt="Black cloth ledger, 30 cm brass-edged ruler, and folded paper slip on dark oak desk"
                      referrerPolicy="no-referrer"
                      onError={() => setLedgerImgErr(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-[#D6CFC2]">
                      Batch Lot 14-B Ledger Study
                    </div>
                  )}
                </div>
                <figcaption className="mt-4">
                  <div className="font-serif italic text-xs text-[#6B655E] mb-1">
                    Fig. 1 — Batch Lot 14-B Volume One, 30 cm brass-edged ruler, and 9 March 2016 slip
                  </div>
                  <p className="text-sm text-[#3F3B36] leading-relaxed">
                    Gifted on Ethelred’s sixth birthday alongside the folded paper strip (“78 / 116 / 12B”) pushed under the 9 mm front-door gap at 11:14 a.m. and concealed inside the hollow stitched spine.
                  </p>
                </figcaption>
              </figure>

              <figure className="bg-[#FBF9F5] border border-[#E2DDD2] p-5">
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#292524]">
                  {!corridorImgErr ? (
                    <img
                      src={corridorStudyImg}
                      alt="Narrow Victorian London terraced ground corridor looking toward frosted front door glass"
                      referrerPolicy="no-referrer"
                      onError={() => setCorridorImgErr(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-[#D6CFC2]">
                      14 St Jude’s Terrace Corridor Study
                    </div>
                  )}
                </div>
                <figcaption className="mt-4">
                  <div className="font-serif italic text-xs text-[#6B655E] mb-1">
                    Fig. 2 — Ground-floor entrance passage, 14 St Jude’s Terrace, London SE15
                  </div>
                  <p className="text-sm text-[#3F3B36] leading-relaxed">
                    Constructed in January 2016 with cream emulsion plasterboard over kiln-dried timber studwork, narrowing the Victorian passage to 78 cm and concealing the 38 cm party-wall lockbox at 93.0 cm shoulder height.
                  </p>
                </figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* Section 3: Six-Book Chronology & Chapter Browser */}
        <section id="chronology" className="py-16 max-w-[1200px] mx-auto px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
            <div>
              <div className="text-xs text-[#6B655E] mb-2">
                Complete Table of Contents · Select any chapter to read
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#141210] text-balance">
                Six Books, Seventy-Two Chapters
              </h2>
            </div>

            {/* Accessible Search Control */}
            <div className="w-full lg:w-72">
              <label htmlFor="chapter-search" className="sr-only">
                Filter chapters by title, year, or location
              </label>
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="chapter-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter title, date, or location…"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-[#FBF9F5] border border-[#D6CFC2] text-[#181614] placeholder:text-[#78716C] focus:outline-none focus:border-[#181614]"
                />
              </div>
            </div>
          </div>

          {/* Book Tabs */}
          {!searchQuery.trim() && (
            <div
              role="tablist"
              aria-label="Books of the chronicle"
              className="flex flex-wrap gap-1.5 p-1.5 bg-[#EFEBE2] border border-[#E2DDD2] mb-8"
            >
              {manifest.books.map((book, idx) => {
                const active = selectedBookIdx === idx;
                return (
                  <button
                    key={book.part}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedBookIdx(idx)}
                    className={`px-3.5 py-2 text-left transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#FBF9F5] text-[#141210] shadow-xs'
                        : 'text-[#57534E] hover:text-[#141210]'
                    }`}
                  >
                    <span className="text-xs font-medium">{book.part}</span>
                    <span className="hidden sm:inline text-xs text-[#6B655E] ml-2">
                      · Ch. {book.chaptersRange[0]}–{book.chaptersRange[1]}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Selected Book Heading */}
          {!searchQuery.trim() && manifest.books[selectedBookIdx] && (
            <div className="flex flex-wrap items-baseline justify-between gap-4 pb-4 mb-2 border-b border-[#B48A3E]">
              <h3 className="font-serif text-2xl font-medium text-[#141210]">
                {manifest.books[selectedBookIdx].part}: {manifest.books[selectedBookIdx].title}
              </h3>
              <span className="font-mono text-xs text-[#57534E] tabular-nums">
                Opens at PDF page {manifest.books[selectedBookIdx].startPage}
              </span>
            </div>
          )}

          {/* Chapter List */}
          <div className="divide-y divide-[#E4DEC9] border-b border-[#E4DEC9]">
            {filteredChapters.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#57534E]">
                No chapters matched “{searchQuery}”.
              </div>
            ) : (
              filteredChapters.map((ch) => (
                <div
                  key={ch.number}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F5F2EB]/70 px-2 -mx-2 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono text-xs text-[#78716C] tabular-nums w-7 shrink-0">
                        {String(ch.number).padStart(2, '0')}
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveChapter(ch.number)}
                        className="font-serif text-xl font-medium text-[#141210] hover:text-[#8C6622] text-left transition-colors cursor-pointer"
                      >
                        {ch.title}
                      </button>
                    </div>
                    <div className="pl-10 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B655E]">
                      <span>{ch.dateSpan}</span>
                      <span aria-hidden="true">·</span>
                      <span>Age {String(ch.age)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ch.schoolYear}</span>
                    </div>
                  </div>

                  <div className="pl-10 sm:pl-0 flex items-center gap-5 shrink-0">
                    <span className="font-mono text-xs text-[#6B655E] tabular-nums">
                      {ch.wordCount.toLocaleString('en-GB')} words
                    </span>
                    <span className="font-mono text-xs text-[#181614] tabular-nums w-14 text-right">
                      p. {ch.startPage}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveChapter(ch.number)}
                      className="px-3 py-1.5 text-xs font-medium text-[#181614] border border-[#D6CFC2] hover:bg-[#EAE5DB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Read
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </main>

      {/* Colophon Footer */}
      <footer className="border-t border-[#E4DEC9] bg-[#F2EFE8] py-10">
        <div className="max-w-[1200px] mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <div className="font-serif text-lg font-medium text-[#141210]">
              {manifest.title}
            </div>
            <p className="text-xs text-[#57534E] mt-1">
              By {manifest.author} · {manifest.dateSpan} · 14 St Jude’s Terrace SE15 & Room 4B, Marchmont Street WC1N
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <a
              href={manifest.pdfUrl}
              download={manifest.pdfFileName}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#181614] text-[#FBF9F5] hover:bg-[#2F2B27] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Download PDF ({fileSizeLabel})
            </a>
          </div>
        </div>
      </footer>

      <ChapterReaderModal
        manifest={manifest}
        chapterNumber={activeChapter}
        onClose={() => setActiveChapter(null)}
        onSelectChapter={(num) => setActiveChapter(num)}
      />
    </div>
  );
}
