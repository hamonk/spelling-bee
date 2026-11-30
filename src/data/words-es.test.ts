import { describe, expect, it } from "vitest";
import pdf from "./pdf-list-es.json";
import { WORD_LISTS } from "./index";
import { normalizeStrict } from "../logic/answer";

const ES = WORD_LISTS.es;

describe("words-es.json", () => {
  it("contains exactly the PDF words for each level", () => {
    for (const level of [1, 2, 3, 4] as const) {
      const got = ES.filter((w) => w.level === level).map((w) => w.word).sort();
      const want = [...(pdf as Record<string, string[]>)[String(level)]].map((w) => w.normalize("NFC")).sort();
      expect(got).toEqual(want);
    }
  });

  it("has unique ids that don't clash with English ids", () => {
    const all = [...WORD_LISTS.en, ...ES].map((w) => w.id);
    expect(new Set(all).size).toBe(all.length);
  });

  it("has non-empty fields and lang es", () => {
    for (const w of ES) {
      expect(w.lang).toBe("es");
      for (const f of ["word", "partOfSpeech", "definition", "sentence", "origin"] as const) {
        expect(w[f].trim(), `${w.word}.${f}`).not.toBe("");
      }
    }
  });

  it("has 3 distinct traps that differ from the word (accents count)", () => {
    for (const w of ES) {
      expect(w.traps, w.word).toHaveLength(3);
      expect(new Set(w.traps.map(normalizeStrict)).size, w.word).toBe(3);
      for (const t of w.traps) expect(normalizeStrict(t), w.word).not.toBe(normalizeStrict(w.word));
    }
  });

  it("uses the exact word in the sentence and not in the definition", () => {
    for (const w of ES) {
      expect(normalizeStrict(w.sentence), w.word).toContain(normalizeStrict(w.word));
      expect(normalizeStrict(w.definition), w.word).not.toContain(normalizeStrict(w.word));
    }
  });
});
