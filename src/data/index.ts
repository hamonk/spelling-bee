import en from "./words.json";
import es from "./words-es.json";
import es2027 from "./words-es2027.json";
import type { Lang, Level, ListId, WordEntry } from "./types";

export const WORD_LISTS: Record<ListId, WordEntry[]> = {
  es2027: es2027 as WordEntry[],
  es: es as WordEntry[],
  en: (en as Omit<WordEntry, "lang">[]).map((w) => ({ ...w, lang: "en" }) as WordEntry),
};
export const LIST_LANG: Record<ListId, Lang> = { es2027: "es", es: "es", en: "en" };
export const WORDS = WORD_LISTS.en;
export const WORDS_BY_ID = new Map(
  [...WORD_LISTS.es2027, ...WORD_LISTS.es, ...WORD_LISTS.en].map((w) => [w.id, w]),
);

export const LEVELS: Record<ListId, Level[]> = { es2027: [1], es: [1, 2, 3, 4], en: [1, 2, 3] };
export const LEVEL_NAMES: Record<ListId, Record<number, string>> = {
  es2027: { 1: "Guía 2027" },
  es: { 1: "Level I", 2: "Level II", 3: "Level III", 4: "Level IV" },
  en: { 1: "One Bee", 2: "Two Bee", 3: "Three Bee" },
};
