export function normalize(s: string): string {
  return s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim().replace(/\s+/g, " ");
}

export function normalizeStrict(s: string): string {
  return s.normalize("NFC").toLowerCase().trim().replace(/\s+/g, " ");
}

export interface CheckOptions {
  strictAccents?: boolean;
}

export function isCorrect(input: string, entry: { word: string; alternates: string[] }, opts: CheckOptions = {}): boolean {
  const norm = opts.strictAccents ? normalizeStrict : normalize;
  const n = norm(input);
  return [entry.word, ...entry.alternates].some((w) => norm(w) === n);
}

export function diffLetters(input: string, target: string, opts: CheckOptions = {}): { ch: string; ok: boolean }[] {
  const norm = opts.strictAccents ? normalizeStrict : normalize;
  const typed = [...norm(input)];
  return [...target.normalize("NFC")].map((ch, i) => ({ ch, ok: norm(ch) === typed[i] }));
}
