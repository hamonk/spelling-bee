import type { Lang, Level } from "../data/types";
import type { Progress } from "./review";

export interface Settings {
  list: Lang;
  beeDate: string;
  voiceURI: string | null;
  rate: number;
  length: 10 | 20 | 40;
  levels: Level[];
  esBeeDate: string;
  esVoiceURI: string | null;
  esLevels: Level[];
}

export const DEFAULT_SETTINGS: Settings = {
  list: "en",
  beeDate: "2026-12-02",
  voiceURI: null,
  rate: 0.9,
  length: 20,
  levels: [1, 2, 3],
  esBeeDate: "2026-12-02",
  esVoiceURI: null,
  esLevels: [1, 2, 3, 4],
};

const PROGRESS_KEY = "sb.v1.progress";
const SETTINGS_KEY = "sb.v1.settings";

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

export function loadProgress(): Progress {
  const v = read(PROGRESS_KEY);
  return isObject(v) ? (v as Progress) : {};
}

export function saveProgress(p: Progress): void {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
}

export function loadSettings(): Settings {
  const v = read(SETTINGS_KEY);
  return isObject(v) ? { ...DEFAULT_SETTINGS, ...(v as Partial<Settings>) } : { ...DEFAULT_SETTINGS };
}

export function saveSettings(s: Settings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

export function resetProgress(): void {
  localStorage.removeItem(PROGRESS_KEY);
}
