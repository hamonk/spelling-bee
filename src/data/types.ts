export type Lang = "en" | "es";
export type ListId = "es2027" | "es" | "en";
export type Level = 1 | 2 | 3 | 4;

export interface WordEntry {
  id: string;
  word: string;
  lang: Lang;
  level: Level;
  alternates: string[];
  sayAs: string | null;
  partOfSpeech: string;
  definition: string;
  sentence: string;
  origin: string;
  traps: string[];
}
