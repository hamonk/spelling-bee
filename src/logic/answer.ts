export function normalize(s: string): string {
  return s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim().replace(/\s+/g, " ");
}

export function isCorrect(input: string, entry: { word: string; alternates: string[] }): boolean {
  const n = normalize(input);
  return [entry.word, ...entry.alternates].some((w) => normalize(w) === n);
}

export function diffLetters(input: string, target: string): { ch: string; ok: boolean }[] {
  const typed = [...normalize(input)];
  return [...target].map((ch, i) => ({ ch, ok: normalize(ch) === typed[i] }));
}
