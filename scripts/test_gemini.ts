import { GoogleGenAI, ThinkingLevel } from "@google/genai";
async function main() {
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
  });
  const t0 = Date.now();
  const res = await ai.models.generateContent({
    model: "gemini-4-hydrogen",
    contents: "Write a 1500-word scene in spare, blunt, unmelodic British English first-person prose from a 6-year-old boy named Ethelred Fernsby measuring his hallway in London on 9 March 2016.",
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      maxOutputTokens: 8192,
    }
  });
  const words = (res.text || "").trim().split(/\s+/).length;
  console.log("Elapsed ms:", Date.now() - t0, "Words:", words);
}
main().catch(e => { console.error(e); process.exit(1); });
