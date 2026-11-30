import en from "./words.json";
import es from "./words-es.json";
import type { Lang, Level, WordEntry } from "./types";

export const WORD_LISTS: Record<Lang, WordEntry[]> = {
  en: (en as Omit<WordEntry, "lang">[]).map((w) => ({ ...w, lang: "en" }) as WordEntry),
  es: es as WordEntry[],
};
export const WORDS = WORD_LISTS.en;
export const WORDS_BY_ID = new Map([...WORD_LISTS.en, ...WORD_LISTS.es].map((w) => [w.id, w]));

export const LEVELS: Record<Lang, Level[]> = { en: [1, 2, 3], es: [1, 2, 3, 4] };
export const LEVEL_NAMES: Record<Lang, Record<number, string>> = {
  en: { 1: "One Bee", 2: "Two Bee", 3: "Three Bee" },
  es: { 1: "Level I", 2: "Level II", 3: "Level III", 4: "Level IV" },
};
