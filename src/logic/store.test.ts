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
  it("defaults to the 2027 Spanish list in random order", () => {
    expect(DEFAULT_SETTINGS.list).toBe("es2027");
    expect(DEFAULT_SETTINGS.order).toBe("random");
  });
});

describe("store migration", () => {
  it("fills new defaults into settings saved before the 2027 list and order option existed", () => {
    localStorage.setItem("sb.v1.settings", JSON.stringify({ beeDate: "2026-12-02", voiceURI: null, rate: 1, length: 10, levels: [2] }));
    const s = loadSettings();
    expect(s).toMatchObject({ list: "es2027", order: "random", levels: [2], rate: 1, esLevels: [1, 2, 3, 4] });
  });
});
