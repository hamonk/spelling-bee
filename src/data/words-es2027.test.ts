import { describe, expect, it } from "vitest";
import { WORD_LISTS } from "./index";
import { normalizeStrict } from "../logic/answer";

const ES2027 = WORD_LISTS.es2027;

describe("words-es2027.json", () => {
  it("contains all 1,212 words from the 2027 PDF in alphabetical order", () => {
    expect(ES2027).toHaveLength(1212);
    expect(ES2027[0].word).toBe("abarcar");
    expect(ES2027[ES2027.length - 1].word).toBe("zumbar");
  });

  it("has unique ids that don't clash with other lists", () => {
    const all = [...WORD_LISTS.es2027, ...WORD_LISTS.es, ...WORD_LISTS.en].map((w) => w.id);
    expect(new Set(all).size).toBe(all.length);
  });

  it("has non-empty word, definition, sentence and lang es", () => {
    for (const w of ES2027) {
      expect(w.lang).toBe("es");
      expect(w.level).toBe(1);
      for (const f of ["word", "definition", "sentence"] as const) {
        expect(w[f].trim(), `${w.word}.${f}`).not.toBe("");
      }
    }
  });

  it("has 3 distinct traps that differ from the word (accents count)", () => {
    for (const w of ES2027) {
      expect(w.traps, w.word).toHaveLength(3);
      expect(new Set(w.traps.map(normalizeStrict)).size, w.word).toBe(3);
      for (const t of w.traps) expect(normalizeStrict(t), w.word).not.toBe(normalizeStrict(w.word));
    }
  });

  it("matches every word in its example sentence and has clean punctuation", () => {
    for (const w of ES2027) {
      expect(w.sentence.toLowerCase(), w.word).toContain(w.word.toLowerCase());
      for (const f of ["definition", "sentence"] as const) {
        const text = w[f];
        expect(text[0], `${w.word}.${f} start`).toMatch(/^[A-ZÁÉÍÓÚÜÑ¡¿"“«]/);
        expect(text, `${w.word}.${f} end`).toMatch(/[.!?"”»]$/);
        expect((text.match(/\(/g) ?? []).length, `${w.word}.${f} parens`).toBe(
          (text.match(/\)/g) ?? []).length,
        );
        expect((text.match(/"/g) ?? []).length % 2, `${w.word}.${f} quotes`).toBe(0);
        expect(text, `${w.word}.${f} repeated word`).not.toMatch(
          /(?<![a-záéíóúüñ])([a-záéíóúüñ]+)\s+\1(?![a-záéíóúüñ])/i,
        );
      }
    }
  });
});
