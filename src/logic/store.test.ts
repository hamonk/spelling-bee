import { beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, loadProgress, loadSettings, saveProgress, saveSettings } from "./store";

beforeEach(() => {
  const m = new Map<string, string>();
  (globalThis as any).localStorage = {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
});

describe("store", () => {
  it("round-trips progress and settings", () => {
    saveProgress({ a: { state: "known", streak: 0, misses: 0, lastSeen: 1 } });
    expect(loadProgress().a.state).toBe("known");
    saveSettings({ ...DEFAULT_SETTINGS, rate: 0.8 });
    expect(loadSettings().rate).toBe(0.8);
  });
  it("falls back on corrupt data", () => {
    localStorage.setItem("sb.v1.progress", "{not json");
    localStorage.setItem("sb.v1.settings", "[]");
    expect(loadProgress()).toEqual({});
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });
  it("defaults the bee date to 2026-12-02", () => expect(DEFAULT_SETTINGS.beeDate).toBe("2026-12-02"));
});
