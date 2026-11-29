export type Mode = "type" | "pick" | "flash";

export interface WordProgress {
  state: "trouble" | "known";
  streak: number;
  misses: number;
  lastSeen: number;
}

export type Progress = Record<string, WordProgress>;

export const STREAK_TO_FIX = 3;

export function applyResult(p: WordProgress | undefined, correct: boolean, mode: Mode, now: number): WordProgress {
  const misses = p?.misses ?? 0;
  if (!correct) return { state: "trouble", streak: 0, misses: misses + 1, lastSeen: now };
  if (!p || p.state === "known") return { state: "known", streak: 0, misses, lastSeen: now };
  const streak = p.streak + 1;
  if (streak >= STREAK_TO_FIX) {
    if (mode === "pick") return { ...p, streak: STREAK_TO_FIX - 1, lastSeen: now };
    return { state: "known", streak: 0, misses, lastSeen: now };
  }
  return { ...p, streak, lastSeen: now };
}
