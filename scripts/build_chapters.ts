import fs from "fs";
import path from "path";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

interface ChapterSpec {
  number: number;
  title: string;
  dateSpan: string;
  age: number | string;
  schoolYear: string;
  isTwistCircle: boolean;
  openingClue: string;
  surfaceInterpretation: string;
  closingReversal: string;
  keyLocations: string[];
}

interface StoryBible {
  title: string;
  author: string;
  dateSpan: string;
  protagonist: any;
  addresses: any;
  schools: any[];
  masterCircle: any;
  books: { part: string; title: string; chapters: [number, number] }[];
  chapters: ChapterSpec[];
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

const ROOT = process.cwd();
const BIBLE_PATH = path.join(ROOT, "manuscript", "story_bible.json");
const CHAPTERS_DIR = path.join(ROOT, "manuscript", "chapters");
fs.mkdirSync(CHAPTERS_DIR, { recursive: true });

function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).length;
}

function getAgeVoiceGuidance(age: number | string, chNum: number): string {
  const numericAge = typeof age === "number" ? age : Number(String(age).split(" ").pop()) || 10;
  if (numericAge <= 8) {
    return `AGE VOICE (${age} years old):
- Write as an unusually inward, unemotional, literal six-to-eight-year-old boy keeping dated ledger entries.
- Use shorter, starker declarative sentences and concrete vocabulary (skirtings, lino, rulers, coat pegs, stair treads, plimsolls, packed lunch tins, classroom chairs) without cute baby talk, exclamation marks, or adult literary syntax.
- Structure this chapter into 4 or 5 distinct dated ledger entries across "${chNum <= 4 ? "four or five separate dates" : "multiple dates"}" separated by a blank line and a clean date heading line like: \`[DATE: 9 March 2016]\`.`;
  }
  if (numericAge <= 12) {
    return `AGE VOICE (${age} years old):
- Late primary / early Year 7–8 voice: spare, angular, observant, literal. Sentence structures are slightly longer and cleaner, tracking school bells, desk spacing, bus routes (Route 12, 63, Peckham Rye), and quiet domestic rules.
- Structure this chapter into 3 or 4 dated scenes separated by clean date heading lines like \`[DATE: 14 October 2020]\`.`;
  }
  if (numericAge <= 16) {
    return `AGE VOICE (${age} years old):
- Adolescent London voice (Years 8–11): dry, precise, unmelodic, emotionally sealed behind clinical observation. Vocabulary includes geometry, brickwork, timetables, GCSE mark schemes, and London transit lines (Windrush Line, Denmark Hill), yet still utterly stripped of lyricism or poetic cadence.
- When peers like Toby Okafor speak, render realistic South London teenage speech verbatim in dialogue (e.g. "fam", "bruv", "bare", "peak", "allow it") contrasted starkly with Ethelred's flat, formal narration and his parents' crisp staffroom diction.
- Structure this chapter into 3 or 4 dated scenes separated by clean date heading lines like \`[DATE: 12 July 2023]\`.`;
  }
  return `AGE VOICE (${age} years old):
- Sixth Form / early adult voice (ages 17–20): spare, exacting, architectural-clerical precision (millimetres, elevations, probate forms, Bloomsbury corridors, Clerkenwell basement racks), zero ornamental phrasing, relentless existential self-interrogation about permanence and passivity.
- Structure this chapter into 3 or 4 dated scenes separated by clean date heading lines like \`[DATE: 9 March 2029]\`.`;
}

const SYSTEM_INSTRUCTION = `You are Ethelred Fernsby (born 9 March 2010, London; only child; both parents schoolteachers: Dr Philippa Fernsby, Head of Mathematics at St Bede's Academy, and Gareth Fernsby, Senior History & Classics Master at Alderwick Academy).
You are writing your private chronological chronicle spanning 9 March 2016 to 9 March 2030, titled "The Correct Width of a Corridor".

NON-NEGOTIABLE COGNITIVE & STYLISTIC LAWS (EMBODY AUTOMATICALLY — NEVER NAME OR EXPLAIN THESE RULES):
1. SPARE, UNMELODIC, LITERAL PROSE: You have zero poetic flair and zero musicality. Do NOT write lyrical prose, decorative similes, rhythmic cadences, or typical dramatic metaphors. Never write phrases like "heart hammered", "breath hitched", "shiver ran down", "tapestry", "symphony", "crescendo", "labyrinth", "ethereal", "palimpsest", "echoes of", "silence hung heavy", or "air crackled". Write dry, plain, slightly angular sentences. State exact numbers, distances, angles, materials, times, and physical postures.
2. INWARD EXISTENTIAL FIXATION: You constantly turn inward to ask plain, stark questions about existence, why you occupy space in a room rather than nothingness, whether your interior self matches your household role, and what happens when things remain unmoved.
3. SPATIAL-VISUAL & KINESTHETIC ANCHORING: You remember rooms and events through centimetres, millimetres, floor-plan alignment, sightlines, lighting angles, chair clearances, stair risers (14 to first floor, 11 to attic), shoulder tilt, gait, coat weight, and surface textures.
4. COOL CLINICAL SOCIAL READING: You observe classmates, neighbours, and your parents accurately like flawed equations, noticing micro-expressions and contradictions without emotional warmth.
5. EXTREME ALIENATION FROM NATURE: You have zero romantic interest in parks, plants, trees, dogs, birds, or weather beauty. Outdoor greenery registers only as dampness, mud, pollen, or messy interference between buildings.
6. FATALISTIC PASSIVITY (2:1 OVER PRACTICAL ACTION): When you spot anomalies, lies, threats, or clues, you consistently rationalise them, endure discomfort, sit still, and withhold intervention—letting events close around you rather than confronting anyone.
7. MUSIC IRRITATION: You dislike singing, assemblies, rhythms, buskers, and radio melodies; sound with a beat irritates your jaw and concentration.
8. STRICT BRITISH ENGLISH: Use UK spelling and vocabulary exclusively (colour, grey, realise, centre, dialogue, judgement, travelled, programme, kerb, pavement, torch, flat, trousers, jumper, maths, timetable, fortnight, solicitor, postcode). Never use US spellings (color, gray, realize, center, judgment, mom, math, sidewalk, apartment, trash, closet, faucet, elevator, curb, yard). Use single quotation marks for British dialogue or standard clean double quotation marks consistently—specifically use standard British single quotation marks (‘...’ with inner “...” or clean straight/curly single quotes, or consistent UK publishing punctuation) — let's use crisp British double quotes (“...”) OR single quotes consistently; wait: UK modern publishing (Faber, Penguin UK, Granta) standardly uses single quotation marks (‘...’) for dialogue! Let's use clean curly or plain single quotation marks (‘...’) with commas/periods outside unless part of the spoken sentence, and apostrophes properly! Wait: to avoid apostrophe/quote collision in automated scripts, using standard British double quotes (“...”) is also accepted by Oxford/Penguin UK modern houses and prevents quote-matching ambiguity—let's use consistent British double quotation marks (“...”) with UK punctuation!
9. ZERO LEAKAGE: Never mention AI, prompts, word counts, chapters, outlines, psychometric terms, or meta-commentary. Output ONLY raw narrative prose and [DATE: ...] scene headers. Do NOT print the chapter title or "Chapter X" at the top (the typesetter adds headers).`;

async function callWithRetry(prompt: string, maxRetries = 5): Promise<string> {
  let delay = 2000;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const res = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          maxOutputTokens: 8192,
        },
      });
      const text = (res.text || "").trim();
      if (text.length > 400) return text;
      throw new Error("Response too short: " + text.length);
    } catch (err: any) {
      if (attempt === maxRetries) throw err;
      console.warn(`Attempt ${attempt} failed (${err?.message || err}), retrying in ${delay}ms...`);
      await new Promise((r) => setTimeout(r, delay));
      delay = Math.min(delay * 2, 30000);
    }
  }
  throw new Error("Exhausted retries");
}

function cleanProse(raw: string): string {
  return raw
    .replace(/^#+\s.*$/gm, "")
    .replace(/^\*\*Chapter\s+\d+.*$/gim, "")
    .replace(/```[\s\S]*?```/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function generateChapter(bible: StoryBible, ch: ChapterSpec, prevContext: string): Promise<string> {
  const outPath = path.join(CHAPTERS_DIR, `ch_${String(ch.number).padStart(2, "0")}.txt`);
  if (fs.existsSync(outPath) && process.env.FORCE_REGEN !== "1") {
    const existing = fs.readFileSync(outPath, "utf8");
    if (countWords(existing) >= 4800) {
      console.log(`Ch ${ch.number} already exists (${countWords(existing)} words), skipping.`);
      return existing;
    }
  }

  const voiceGuide = getAgeVoiceGuidance(ch.age, ch.number);
  const baseContext = `
BOOK: ${bible.title} by Ethelred Fernsby
CHAPTER ${ch.number} OF 64: "${ch.title}"
DATE SPAN: ${ch.dateSpan}
ETHELRED'S AGE: ${ch.age} | SCHOOL/STAGE: ${ch.schoolYear}
LOCATIONS: ${ch.keyLocations.join("; ")}
HOUSEHOLD & CANONICAL ROSTER (DO NOT INVENT COLLIDING SURNAMES):
- Address (2012–2028): 14 St Jude's Terrace, Peckham/Camberwell border, SE15. Ground-floor hall width: 78 cm; 1st-floor landing: 116 cm; 38 cm sealed party-wall void adjacent to No. 12; 14 stairs to 1st floor, 11 to attic.
- Mother: Dr Philippa Fernsby (née Marsh, b. 1978), Head of Maths at St Bede's C of E Academy, Dulwich.
- Father: Gareth Fernsby (b. 1976), Senior History & Classics Master at Alderwick Academy, Dulwich.
- Only child, no siblings.
- Canonical Rye Lane Primary Staff: Headmistress Mrs Janice Osei; Year 1 Miss Finch; Year 2 Miss Davies; Year 3 Mr Gupta; Year 4 Mr Colin Brewer; Year 5 Ms Angela Reid; Year 6 Mr Walsh; assembly pianist Mrs Higgins. (NEVER invent minor characters named Hollis, Vance, Pymm, Fernsby, Kestrel, Bell, Okafor, Lind, or Haldane.)
- Canonical House Exterior Details: 14 St Jude's Terrace has a dark green front door; 12 St Jude's Terrace has a peeling dark blue front door and a broken gate.
- Strict British English: Use UK spelling ("alright" -> "all right", "realise", "grey", "colour", "centre", "kerb", "maths"). Never output markdown headings (#) or bold (**); if italic emphasis is needed for a written label, use single *asterisks* sparingly.
- STRICT CHRONOLOGY RULE: Every [DATE: ...] header inside this chapter MUST strictly advance forward in calendar order within ${ch.dateSpan}, never jumping backwards in time.
PRECEDING CONTINUITY:
${prevContext || "Opening chapter: 9 March 2016 is Ethelred's 6th birthday."}

CHAPTER PLOT MATRIX:
- Opening Clue: ${ch.openingClue}
- Surface Interpretation (what Ethelred accepts passively): ${ch.surfaceInterpretation}
- Closing Turn / Reversal (${ch.isTwistCircle ? "CLOSED-LOOP PLOT TWIST CIRCLE" : "STRUCTURAL ESCALATION"}): ${ch.closingReversal}

${voiceGuide}
`;

  // Movement 1: Setup & Opening Clue (~1,900 words)
  const p1 = `${baseContext}
TASK: Write MOVEMENT 1 (approximately 1,900–2,100 words) of Chapter ${ch.number}.
Start with a date header line formatted exactly as \`[DATE: <exact start date of ${ch.dateSpan}>]\`. Use dates strictly in the FIRST THIRD of ${ch.dateSpan}, advancing forward chronologically.
Establish the exact room dimensions, physical movement, London streets or school rooms, the dry tension between Philippa and Gareth (teacher-household scrutiny, marking, silence, pedagogical control), Ethelred's inward existential thoughts on sitting/existing inside space, and plant the Opening Clue (${ch.openingClue}) clearly through ordinary literal observation without explaining its hidden meaning yet. If this is an early childhood chapter (age <= 9), include 2 distinct dated ledger entries inside Movement 1.
Write full, dense narrative scenes with realistic British dialogue. Do NOT rush or summarise. End Movement 1 cleanly mid-chapter without resolving the twist.`;

  const m1 = cleanProse(await callWithRetry(p1));

  // Movement 2: Escalation, Social Observation & Passive Accommodation (~1,900 words)
  const p2 = `${baseContext}
COMPLETE TEXT WRITTEN SO FAR IN CHAPTER ${ch.number} (continue seamlessly from the end — preserve EVERY physical detail, name, door colour, coat peg, and measurement established above, and advance ONLY to LATER dates strictly after the last [DATE: ...] above!):
"""
${m1}
"""

TASK: Write MOVEMENT 2 (approximately 1,900–2,100 words) of Chapter ${ch.number}.
Begin with a new dated header \`[DATE: <middle date strictly AFTER the last date in Movement 1 and within ${ch.dateSpan}>]\`. Include 1–2 dated entries if age <= 9, strictly advancing forward.
Develop the middle arc: show Ethelred moving through school/transit/work and home spaces, observing peers or adults clinically, experiencing mild irritation at rhythm/noise or messy outdoor parks/foliage, and settling passively into the Surface Interpretation (${ch.surfaceInterpretation}). Include at least one extended, taut domestic or London street/school interaction with full realistic UK dialogue where a second unsettling detail slips past without Ethelred challenging it.
End Movement 2 just before the closing discovery/reversal.`;

  const m2 = cleanProse(await callWithRetry(p2));
  let preTwist = [m1, m2].join("\n\n");

  if (countWords(preTwist) < 3400) {
    const needed = Math.max(1300, 3700 - countWords(preTwist));
    const p2b = `${baseContext}
COMPLETE TEXT WRITTEN SO FAR IN CHAPTER ${ch.number} (continue seamlessly — preserve every exact detail and advance ONLY to dates strictly AFTER the last [DATE: ...] above and BEFORE the final date of ${ch.dateSpan}):
"""
${preTwist}
"""

TASK: Write MOVEMENT 2B (approximately ${needed} words) of Chapter ${ch.number}.
Begin with a clean dated header \`[DATE: <intermediate date strictly after Movement 2's last date>]\`.
Deepen the domestic/school atmosphere, spatial tracking, London transit/street geometry, and passive acceptance of the surface explanation (${ch.surfaceInterpretation}) without revealing the closing reversal yet. Keep sentences plain, unmelodic, British English.`;
    const m2b = cleanProse(await callWithRetry(p2b));
    preTwist = [preTwist, m2b].join("\n\n");
  }

  // Movement 3: Closed-Loop Reversal / Twist Circle (~1,900 words)
  const p3 = `${baseContext}
COMPLETE TEXT WRITTEN SO FAR IN CHAPTER ${ch.number} (continue seamlessly — preserve EVERY physical fact, name, measurement, and door colour, and use ONLY dates strictly AFTER the last [DATE: ...] above, closing on the final date of ${ch.dateSpan}):
"""
${preTwist}
"""

TASK: Write MOVEMENT 3 (approximately 1,900–2,200 words) of Chapter ${ch.number}.
Begin with a closing dated header \`[DATE: <closing date within ${ch.dateSpan}, strictly after all prior dates>]\`.
Bring the chapter full circle back to the spatial or domestic detail planted in Movement 1 and execute the Closing Turn / Reversal cleanly and devastatingly:
${ch.closingReversal}
Remember: Ethelred does NOT melodramatically confront anyone or suddenly become an action hero. Even as the truth flips the entire chapter's meaning upside down, he measures what has changed, registers the existential implication quietly, and lets the trap or silence stay intact. End on a stark, literal, chilling closing image or measurement.`;

  const m3 = cleanProse(await callWithRetry(p3));

  const combined = [preTwist, m3].join("\n\n");
  const wc = countWords(combined);

  fs.writeFileSync(outPath, combined + "\n", "utf8");
  console.log(`Saved Ch ${ch.number} ("${ch.title}"): ${wc} words.`);
  return combined;
}

async function main() {
  const bible: StoryBible = JSON.parse(fs.readFileSync(BIBLE_PATH, "utf8"));
  const onlyChapter = process.env.ONLY_CHAPTER ? Number(process.env.ONLY_CHAPTER) : null;
  const startChapter = process.env.START_CHAPTER ? Number(process.env.START_CHAPTER) : 1;
  const endChapter = process.env.END_CHAPTER ? Number(process.env.END_CHAPTER) : bible.chapters.length;
  const concurrency = process.env.CONCURRENCY ? Number(process.env.CONCURRENCY) : 1;

  if (onlyChapter) {
    const ch = bible.chapters.find((c) => c.number === onlyChapter);
    if (!ch) throw new Error("Chapter not found: " + onlyChapter);
    const prevIdx = bible.chapters.findIndex((c) => c.number === onlyChapter) - 1;
    const prevCtx = prevIdx >= 0 ? `Previous chapter (${bible.chapters[prevIdx].number}: ${bible.chapters[prevIdx].title}, ${bible.chapters[prevIdx].dateSpan}): ${bible.chapters[prevIdx].closingReversal}` : "";
    await generateChapter(bible, ch, prevCtx);
    return;
  }

  const targets = bible.chapters.filter((c) => c.number >= startChapter && c.number <= endChapter);
  for (let i = 0; i < targets.length; i += concurrency) {
    const batch = targets.slice(i, i + concurrency);
    await Promise.all(
      batch.map((ch) => {
        const idx = bible.chapters.findIndex((c) => c.number === ch.number);
        const prev = idx > 0 ? bible.chapters[idx - 1] : null;
        const prevCtx = prev
          ? `Immediately preceding chapter was Chapter ${prev.number} ("${prev.title}", ${prev.dateSpan}): ${prev.closingReversal}`
          : "Opening chapter of the chronicle (9 March 2016, 6th birthday).";
        return generateChapter(bible, ch, prevCtx);
      })
    );
  }

  // Report totals
  let total = 0;
  for (const ch of bible.chapters) {
    const p = path.join(CHAPTERS_DIR, `ch_${String(ch.number).padStart(2, "0")}.txt`);
    if (fs.existsSync(p)) {
      total += countWords(fs.readFileSync(p, "utf8"));
    }
  }
  console.log(`TOTAL MANUSCRIPT BODY WORDS SO FAR: ${total}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
