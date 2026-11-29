export type Level = 1 | 2 | 3;

export interface WordEntry {
  id: string;
  word: string;
  level: Level;
  alternates: string[];
  sayAs: string | null;
  partOfSpeech: string;
  definition: string;
  sentence: string;
  origin: string;
  traps: string[];
}
