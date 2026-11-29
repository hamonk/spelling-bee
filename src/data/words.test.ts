import { describe, expect, it } from "vitest";
import pdf from "./pdf-list.json";
import { WORDS } from "./index";
import { normalize } from "../logic/answer";

describe("words.json", () => {
  it("matches the PDF list in order for each level", () => {
    for (const level of [1, 2, 3] as const) {
      const got = WORDS.filter((w) => w.level === level).map((w) => w.word);
      expect(got).toEqual((pdf as Record<string, string[]>)[String(level)]);
    }
  });

  it("has unique ids and non-empty fields", () => {
    expect(new Set(WORDS.map((w) => w.id)).size).toBe(WORDS.length);
    for (const w of WORDS) {
      for (const f of ["word", "partOfSpeech", "definition", "sentence", "origin"] as const) {
        expect(w[f].trim(), `${w.word}.${f}`).not.toBe("");
      }
    }
  });

  it("has 3 distinct traps that are never valid spellings", () => {
    for (const w of WORDS) {
      const valid = [w.word, ...w.alternates].map(normalize);
      expect(w.traps, w.word).toHaveLength(3);
      expect(new Set(w.traps.map(normalize)).size, w.word).toBe(3);
      for (const t of w.traps) expect(valid, `${w.word} trap ${t}`).not.toContain(normalize(t));
    }
  });

  it("lists exactly the PDF's alternate spellings", () => {
    const alts = Object.fromEntries(WORDS.filter((w) => w.alternates.length).map((w) => [w.word, w.alternates]));
    expect(alts).toEqual({
      fertilizer: ["fertiliser"],
      materialize: ["materialise"],
      odorant: ["odourant"],
      glycerin: ["glycerine"],
      brazier: ["brasier"],
      kerosene: ["kerosine"],
    });
  });

  it("never gives the word away in the definition, and uses it in the sentence", () => {
    for (const w of WORDS) {
      expect(normalize(w.definition), w.word).not.toContain(normalize(w.word));
      expect(normalize(w.sentence), w.word).toContain(normalize(w.word));
    }
  });
});
