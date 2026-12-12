import glob
import os
import re
from datetime import datetime

CHAPTER_DIR = "manuscript/chapters"

MONTHS = {
    "january": 1, "february": 2, "march": 3, "april": 4,
    "may": 5, "june": 6, "july": 7, "august": 8,
    "september": 9, "october": 10, "november": 11, "december": 12
}

def parse_date_tag(tag_str):
    # Matches patterns like [DATE: 9 March 2016] or [DATE: 30 December 2025 — Pre-Dawn]
    m = re.search(r'(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})', tag_str)
    if not m:
        return None
    day = int(m.group(1))
    mon = MONTHS.get(m.group(2).lower())
    year = int(m.group(3))
    if not mon:
        return None
    return datetime(year, mon, day)

def main():
    files = sorted(glob.glob(os.path.join(CHAPTER_DIR, "ch_*.txt")))
    print(f"Found {len(files)} chapter files.\n")

    total_raw = 0
    total_body = 0
    short_chapters = []

    prev_date = None
    prev_file = None
    date_issues = []

    # Ban lists
    meta_patterns = [
        r'\bWait\s*[—:-]', r'\bwait\s+no\b', r'Let’s use', r"Let's use",
        r'keep it clean', r'story_bible', r'psychometric', r'intrapersonal',
        r'spatial-visual', r'kinesthetic', r'linguistic flair', r'plot twist',
        r'chapter\s+\d+', r'\bTODO\b', r'\bFIXME\b', r'\bplaceholder\b'
    ]
    us_words = [
        r'\bcolor\b', r'\bcolors\b', r'\bcolored\b', r'\bgray\b', r'\bgrays\b',
        r'\brealize\b', r'\brealized\b', r'\brealizes\b', r'\brealizing\b',
        r'\bcenter\b', r'\bcenters\b', r'\bcentered\b',
        r'\bneighbor\b', r'\bneighbors\b', r'\bneighborhood\b',
        r'\bjudgment\b', r'\btraveled\b', r'\btraveling\b', r'\bcurb\b', r'\bcurbs\b',
        r'\bcurbstone\b', r'\bsidewalk\b', r'\bsidewalks\b', r'\bapartment\b',
        r'\bgotten\b', r'\balright\b', r'\bhonor\b', r'\bfavor\b', r'\blabor\b',
        r'\bbehavior\b', r'\bdefense\b', r'\bodor\b', r'\bflavor\b', r'\brumor\b',
        r'\bcanceled\b', r'\bleveled\b', r'\bmodeled\b', r'\btires\b', r'\btire\b',
        r'\banalyze\b', r'\banalyzed\b', r'\bmemorize\b', r'\bmemorized\b',
        r'\borganize\b', r'\borganized\b', r'\brecognize\b', r'\brecognized\b',
        r'\bstandardize\b', r'\bdigitize\b', r'\bdigitized\b', r'\bdigitizing\b',
        r'\bspecialize\b', r'\bspecializing\b', r'\bcatalog\b', r'\bmom\b',
        r'\bmath\b', r'\bfall\s+semester\b', r'\bsweater\b'
    ]
    cliche_words = [
        r'\btapestry\b', r'\bsymphony\b', r'\bcrescendo\b', r'\bmelody\b',
        r'\bethereal\b', r'\blabyrinthine\b', r'\bpalimpsest\b',
        r'heart hammered', r'breath hitched', r'tears pricked', r'blood ran cold'
    ]

    meta_hits = []
    us_hits = []
    cliche_hits = []
    excl_hits = []

    for f in files:
        fname = os.path.basename(f)
        txt = open(f, encoding="utf-8").read()
        raw_words = len(txt.split())
        body = re.sub(r'^\[DATE:.*?\]\s*$', '', txt, flags=re.M)
        body_words = len(body.split())
        total_raw += raw_words
        total_body += body_words

        if body_words < 4100:
            short_chapters.append((fname, body_words))

        # Date check
        for line_no, line in enumerate(txt.splitlines(), 1):
            if line.strip().startswith("[DATE:"):
                dt = parse_date_tag(line)
                if not dt:
                    date_issues.append(f"{fname}:{line_no} unparseable date: {line}")
                else:
                    if prev_date and dt < prev_date:
                        date_issues.append(f"{fname}:{line_no} backwards date {dt.date()} < {prev_date.date()} (from {prev_file})")
                    prev_date = dt
                    prev_file = fname

        # Scan patterns per line
        for line_no, line in enumerate(txt.splitlines(), 1):
            for pat in meta_patterns:
                if re.search(pat, line):
                    meta_hits.append(f"{fname}:{line_no} [{pat}] -> {line.strip()[:120]}")
            for pat in us_words:
                for m in re.finditer(pat, line, re.I):
                    us_hits.append(f"{fname}:{line_no} [{m.group(0)}] -> {line.strip()[:100]}")
            for pat in cliche_words:
                if re.search(pat, line, re.I):
                    cliche_hits.append(f"{fname}:{line_no} [{pat}] -> {line.strip()[:100]}")
            # Exclamation outside quotes check
            no_quotes = re.sub(r'“[^”]*”|"[^"]*"', '', line)
            if '!' in no_quotes:
                excl_hits.append(f"{fname}:{line_no} -> {line.strip()[:100]}")

    print(f"=== SUMMARY ===")
    print(f"Total files: {len(files)}")
    print(f"Total raw words : {total_raw:,}")
    print(f"Total body words: {total_body:,} (Goal >= 300,000, Target 315,000–335,000)")
    print(f"Average body/ch : {total_body // len(files):,}")
    print(f"Short chapters (<4100 body words): {len(short_chapters)}")
    for fn, w in short_chapters:
        print(f"  - {fn}: {w}")
    print(f"\nDate issues: {len(date_issues)}")
    for d in date_issues:
        print("  ", d)
    print(f"\nMeta/Drafting leaks: {len(meta_hits)}")
    for m in meta_hits[:40]:
        print("  ", m)
    print(f"\nUS spelling hits: {len(us_hits)}")
    for u in us_hits[:60]:
        print("  ", u)
    print(f"\nPoetic cliche hits: {len(cliche_hits)}")
    for c in cliche_hits[:30]:
        print("  ", c)
    print(f"\nNarration exclamation marks: {len(excl_hits)}")
    print(f"(showing first 30 of {len(excl_hits)})")
    for e in excl_hits[:30]:
        print("  ", e)

if __name__ == "__main__":
    main()
