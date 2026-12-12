import { useState } from 'react';
import coverArt from '../assets/images/abstract_corridor_cover_1797039365102.jpg';

type PreviewMode = 'cover' | 'plate' | 'spread';

interface BookCoverPreviewProps {
  totalPages: number;
  onOpenSample: () => void;
}

export function BookCoverPreview({ totalPages, onOpenSample }: BookCoverPreviewProps) {
  const [mode, setMode] = useState<PreviewMode>('cover');
  const [imgError, setImgError] = useState(false);

  return (
    <div className="flex flex-col items-center w-full">
      <div className="w-full flex items-center justify-center min-h-[460px] lg:min-h-[520px] bg-[#F2EFE8] border border-[#E2DDD2] p-6 lg:p-10">
        {mode === 'cover' && (
          <div
            className="relative w-full max-w-[320px] aspect-[156/234] shadow-[0_22px_50px_-14px_rgba(24,22,20,0.28)] overflow-hidden bg-[#1C1917] select-none"
            data-testid="book-cover-stage"
          >
            {!imgError ? (
              <img
                src={coverArt}
                alt="Abstract architectural cover for The Correct Width of a Corridor"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-[#EBE6DF] via-[#1C1917] to-[#3B4854]" />
            )}

            {/* Subtle left spine crease */}
            <div
              aria-hidden="true"
              className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/15 via-white/10 to-transparent pointer-events-none"
            />

            {/* Author */}
            <div className="absolute top-[7%] left-[8.5%] font-sans text-[9px] font-medium tracking-[0.22em] uppercase text-[#292524]">
              Ethelred Fernsby
            </div>

            {/* Title on limestone plane */}
            <div className="absolute top-[12.5%] left-[8%] w-[47%] font-serif text-[26px] sm:text-[29px] font-medium leading-[1.0] tracking-[-0.015em] text-[#151311]">
              The Correct
              <br />
              Width of a
              <br />
              Corridor
              <div className="w-8 h-[1px] bg-[#B48A3E] mt-3" />
            </div>

            {/* Bottom-left address */}
            <div className="absolute bottom-[6.5%] left-[8.5%] font-serif text-[10.5px] leading-[1.35] text-[#3F3B36]">
              14 St Jude’s Terrace
              <br />
              London SE15
            </div>

            {/* Bottom-right slate plane */}
            <div className="absolute bottom-[6.5%] right-[5.5%] w-[36%] text-right text-[#EBE6DF]">
              <div className="font-serif italic text-[12px] leading-tight mb-0.5 whitespace-nowrap">
                A London Chronicle
              </div>
              <div className="font-mono text-[6px] tracking-[0.06em] text-[#D6CFC2] tabular-nums whitespace-nowrap">
                2016–2030 · 78/116/12B
              </div>
            </div>
          </div>
        )}

        {mode === 'plate' && (
          <div
            className="w-full max-w-[360px] bg-[#FBF9F5] border border-[#D6CFC2] p-6 shadow-sm"
            data-testid="plate-diagram-stage"
          >
            <div className="text-[11px] font-mono tracking-[0.14em] uppercase text-[#57534E] mb-4 text-center">
              Plate I · Ground-Floor Encroachment Plan
            </div>
            <svg viewBox="0 0 300 320" className="w-full h-auto" role="img" aria-label="Architectural elevation comparing 116 cm, 38 cm cavity, and 78 cm hallway">
              <rect x="8" y="8" width="284" height="304" fill="#F8F6F1" stroke="#D6CFC2" strokeWidth="1" />
              <line x1="150" y1="26" x2="150" y2="268" stroke="#292524" strokeWidth="1.2" />
              {/* No. 12 */}
              <rect x="36" y="48" width="114" height="205" fill="none" stroke="#78716C" strokeWidth="1" />
              <text x="93" y="39" textAnchor="middle" className="font-sans" fontSize="8" letterSpacing="1.4" fill="#44403C">
                NO. 12 ST JUDE'S
              </text>
              <text x="93" y="155" textAnchor="middle" className="font-mono" fontSize="10" fill="#57534E">
                116 cm
              </text>
              {/* 38 cm Cavity */}
              <rect x="150" y="48" width="38" height="205" fill="#EBE6DF" stroke="#B48A3E" strokeWidth="1.1" />
              <line x1="150" y1="48" x2="188" y2="253" stroke="#B48A3E" strokeWidth="0.6" strokeDasharray="3,3" />
              <line x1="188" y1="48" x2="150" y2="253" stroke="#B48A3E" strokeWidth="0.6" strokeDasharray="3,3" />
              <rect x="152" y="143" width="34" height="18" fill="#F8F6F1" />
              <text x="169" y="155" textAnchor="middle" className="font-mono" fontSize="8.5" fill="#8C6622">
                38 cm
              </text>
              {/* No. 14 Narrowed Hall */}
              <rect x="188" y="48" width="78" height="205" fill="none" stroke="#1C1917" strokeWidth="1.3" />
              <text x="227" y="39" textAnchor="middle" className="font-sans" fontSize="8" letterSpacing="1.4" fill="#1C1917">
                NO. 14 HALL
              </text>
              <text x="227" y="155" textAnchor="middle" className="font-mono" fontSize="10" fill="#1C1917">
                78 cm
              </text>
              {/* Dimension baseline */}
              <line x1="150" y1="268" x2="266" y2="268" stroke="#1C1917" strokeWidth="0.9" />
              <line x1="266" y1="263" x2="266" y2="273" stroke="#1C1917" strokeWidth="0.9" />
              <text x="208" y="287" textAnchor="middle" className="font-mono" fontSize="8" fill="#44403C">
                116 cm FIRST-FLOOR LANDING
              </text>
            </svg>
            <p className="text-xs text-[#57534E] mt-3 leading-relaxed text-center">
              14 St Jude’s Terrace SE15 · RICS Level 3 survey record HV-2030/0309-SE15
            </p>
          </div>
        )}

        {mode === 'spread' && (
          <div
            className="w-full max-w-[460px] grid grid-cols-2 bg-[#FBF9F5] border border-[#D6CFC2] shadow-[0_18px_38px_-14px_rgba(24,22,20,0.2)]"
            data-testid="typeset-spread-stage"
          >
            {/* Verso (Chapter 1 opening) */}
            <div className="p-5 sm:p-6 border-r border-[#E4DEC9] flex flex-col justify-between min-h-[340px]">
              <div>
                <div className="flex items-center justify-between text-[7.5px] text-[#78716C] font-serif mb-5">
                  <span className="tracking-[0.12em]">THE CORRECT WIDTH OF A CORRIDOR</span>
                </div>
                <div className="text-[7px] font-sans tracking-[0.18em] uppercase text-[#6B655E] mb-1">
                  Book I · Chapter 1
                </div>
                <h3 className="font-serif text-[17px] leading-tight font-medium text-[#141210] mb-0.5">
                  The Brass-Edged Ruler
                </h3>
                <div className="font-serif italic text-[9px] text-[#57524C] mb-2">
                  9 March 2016 – 19 April 2016 · Age 6
                </div>
                <div className="w-7 h-[1px] bg-[#B48A3E] mb-4" />
                <div className="font-sans text-[7px] tracking-[0.14em] uppercase text-[#4A4640] mb-1.5">
                  9 March 2016
                </div>
                <p className="font-serif text-[10px] leading-[1.45] text-[#1A1816] text-justify">
                  <span className="float-left text-[24px] leading-[0.82] pr-1.5 pt-0.5 font-medium">I</span>
                  am six years old today. My bed is ninety centimetres wide and one hundred and ninety centimetres long. When I lie flat on my back with my heels against the bottom rail, there is seventy-two centimetres of empty mattress above my head.
                </p>
              </div>
              <div className="text-center font-serif text-[8.5px] text-[#57534E] pt-3 tabular-nums">
                2
              </div>
            </div>

            {/* Recto (Page 3) */}
            <div className="p-5 sm:p-6 flex flex-col justify-between min-h-[340px] bg-[#FAF8F3]">
              <div>
                <div className="flex items-center justify-end text-[8px] text-[#78716C] font-serif italic mb-5">
                  <span>Chapter 1 · The Brass-Edged Ruler</span>
                </div>
                <p className="font-serif text-[10px] leading-[1.45] text-[#1A1816] text-justify indent-3">
                  At seven fifteen I put on my grey trousers, my white shirt, and my navy jumper. My plimsolls are in the hall, but I walked down the stairs in my socks. There are fourteen stairs from the first-floor landing to the ground-floor hall.
                </p>
                <p className="font-serif text-[10px] leading-[1.45] text-[#1A1816] text-justify indent-3 mt-1">
                  At the bottom of the stairs, the hall is seventy-eight centimetres wide from the skirting board on the left to the skirting board on the right. When I stand in the middle with my elbows out, my knuckles touch both walls.
                </p>
                <div className="mt-4 pt-3 border-t border-[#E6E0D4] text-center">
                  <button
                    type="button"
                    onClick={onOpenSample}
                    className="font-sans text-[11px] font-medium text-[#7C5B20] hover:text-[#181614] underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Open full chapter reader
                  </button>
                </div>
              </div>
              <div className="text-center font-serif text-[8.5px] text-[#57534E] pt-3 tabular-nums">
                3
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mode Switcher */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 w-full">
        <div
          role="tablist"
          aria-label="Edition preview mode"
          className="inline-flex items-center gap-1 p-1 bg-[#EAE5DB] rounded-md"
        >
          {(
            [
              { id: 'cover', label: 'Front Cover' },
              { id: 'plate', label: 'Plate I: Floorplan' },
              { id: 'spread', label: 'Typeset Spread' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={mode === tab.id}
              onClick={() => setMode(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === tab.id
                  ? 'bg-[#FBF9F5] text-[#181614] shadow-xs'
                  : 'text-[#57534E] hover:text-[#181614]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <span className="font-mono text-xs text-[#6B655E] tabular-nums">
          {totalPages} pages · Royal Octavo
        </span>
      </div>
    </div>
  );
}
