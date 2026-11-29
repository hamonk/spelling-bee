import raw from "./words.json";
import type { WordEntry } from "./types";

export const WORDS = raw as WordEntry[];
export const WORDS_BY_ID = new Map(WORDS.map((w) => [w.id, w]));
