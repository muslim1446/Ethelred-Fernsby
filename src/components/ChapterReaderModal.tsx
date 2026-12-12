import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, X } from 'lucide-react';
import type { EditionManifest, ReaderBookData, ReaderChapter } from '../types/edition';

interface ChapterReaderModalProps {
  manifest: EditionManifest;
  chapterNumber: number | null;
  onClose: () => void;
  onSelectChapter: (chapterNum: number) => void;
}

export function ChapterReaderModal({
  manifest,
  chapterNumber,
  onClose,
  onSelectChapter,
}: ChapterReaderModalProps) {
  const [bookCache, setBookCache] = useState<Record<number, ReaderBookData>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const bookIdx =
    chapterNumber === null
      ? -1
      : manifest.books.findIndex(
          (b) => chapterNumber >= b.chaptersRange[0] && chapterNumber <= b.chaptersRange[1]
        );

  useEffect(() => {
    if (chapterNumber === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [chapterNumber, onClose]);

  useEffect(() => {
    if (bookIdx < 0) return;
    const bookNumber = bookIdx + 1;
    if (bookCache[bookNumber]) {
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch(`/books/book-${bookNumber}.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<ReaderBookData>;
      })
      .then((data) => {
        if (!cancelled) {
          setBookCache((prev) => ({ ...prev, [bookNumber]: data }));
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('Unable to load this chapter excerpt right now.');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [bookIdx, bookCache]);

  if (chapterNumber === null || bookIdx < 0) return null;

  const bookNumber = bookIdx + 1;
  const bookData = bookCache[bookNumber];
  const chapter: ReaderChapter | undefined = bookData?.chapters.find(
    (c) => c.number === chapterNumber
  );
  const summary = manifest.chapters.find((c) => c.number === chapterNumber);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#181614]/60 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reader-chapter-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#FBF9F5] border border-[#D6CFC2] w-full max-w-3xl max-h-[88vh] flex flex-col shadow-2xl">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#E4DEC9] bg-[#F5F2EB]">
          <div className="min-w-0">
            <div className="text-xs font-sans text-[#6B655E] truncate">
              {manifest.books[bookIdx].part} · Chapter {chapterNumber} · PDF Page {summary?.startPage ?? '—'}
            </div>
            <h2
              id="reader-chapter-title"
              className="font-serif text-xl sm:text-2xl font-medium text-[#141210] truncate"
            >
              {summary?.title ?? `Chapter ${chapterNumber}`}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={`${manifest.pdfUrl}#page=${(summary?.startPage ?? 1) + manifest.frontmatterPages}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#181614] border border-[#D6CFC2] hover:bg-[#EAE5DB] transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Open in PDF
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close chapter reader"
              className="p-2 text-[#44403C] hover:text-[#141210] hover:bg-[#EAE5DB] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 sm:px-12 py-8">
          {loading && !chapter && (
            <div className="py-16 text-center text-sm text-[#57534E]">
              Loading typeset chapter…
            </div>
          )}

          {error && (
            <div className="py-12 text-center text-sm text-[#9A3412]">{error}</div>
          )}

          {chapter && (
            <article className="max-w-[62ch] mx-auto reader-prose">
              <div className="mb-7 pb-5 border-b border-[#E4DEC9]">
                <div className="font-serif italic text-sm text-[#57524C]">
                  {chapter.dateSpan} · Age {String(chapter.age)} · {chapter.schoolYear}
                </div>
              </div>

              {(() => {
                let usedDropCap = false;
                return chapter.blocks.map((blk, i) => {
                  if (blk.type === 'date') {
                    return (
                      <div
                        key={i}
                        className="font-sans text-[11px] font-medium tracking-[0.16em] uppercase text-[#4A4640] mt-7 mb-3 pt-3 border-t border-[#E6E0D4] first:mt-0 first:pt-0 first:border-t-0"
                      >
                        {blk.html}
                      </div>
                    );
                  }
                  if (blk.type === 'specimen') {
                    return (
                      <div
                        key={i}
                        className="font-mono text-xs tracking-[0.08em] text-[#292524] bg-[#F2EFE8] border border-[#D6CFC2] px-4 py-2.5 my-5 text-center"
                        dangerouslySetInnerHTML={{ __html: blk.html }}
                      />
                    );
                  }
                  const cls = !usedDropCap
                    ? ((usedDropCap = true), 'opening first-chapter-para')
                    : blk.isOpening
                    ? 'opening'
                    : 'indent';
                  return (
                    <p
                      key={i}
                      className={`font-serif text-[17.5px] leading-[1.68] text-[#1A1816] ${cls}`}
                      dangerouslySetInnerHTML={{ __html: blk.html }}
                    />
                  );
                });
              })()}
            </article>
          )}
        </div>

        {/* Footer navigation */}
        <div className="flex items-center justify-between gap-4 px-6 py-3.5 border-t border-[#E4DEC9] bg-[#F5F2EB]">
          <button
            type="button"
            disabled={chapterNumber <= 1}
            onClick={() => onSelectChapter(chapterNumber - 1)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#181614] disabled:opacity-35 hover:bg-[#EAE5DB] transition-colors cursor-pointer disabled:cursor-default whitespace-nowrap"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            Previous Chapter
          </button>

          <span className="font-mono text-xs text-[#6B655E] tabular-nums">
            {chapterNumber} / {manifest.chapterCount}
          </span>

          <button
            type="button"
            disabled={chapterNumber >= manifest.chapterCount}
            onClick={() => onSelectChapter(chapterNumber + 1)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#181614] disabled:opacity-35 hover:bg-[#EAE5DB] transition-colors cursor-pointer disabled:cursor-default whitespace-nowrap"
          >
            Next Chapter
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
