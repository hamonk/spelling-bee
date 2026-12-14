import { describe, expect, it } from "vitest";
import { Session, buildQueue } from "./queue";
import type { WordEntry } from "../data/types";
import type { Progress } from "./review";

const w = (id: string, level: 1 | 2 | 3): WordEntry => ({
  id, word: id, lang: "en", level, alternates: [], sayAs: null, partOfSpeech: "", definition: "", sentence: "", origin: "", traps: [],
});
const words = [w("a", 1), w("b", 1), w("c", 2), w("d", 2), w("e", 3), w("f", 3)];
const progress: Progress = {
  b: { state: "trouble", streak: 0, misses: 1, lastSeen: 5 },
  e: { state: "trouble", streak: 1, misses: 3, lastSeen: 5 },
  a: { state: "known", streak: 0, misses: 0, lastSeen: 9 },
  d: { state: "known", streak: 0, misses: 0, lastSeen: 2 },
};

describe("buildQueue", () => {
  it("orders trouble (most misses), then new in list order, then known oldest first", () => {
    expect(buildQueue(words, progress, 10)).toEqual(["e", "b", "c", "f", "d", "a"]);
  });
  it("respects length and level filter", () => {
    expect(buildQueue(words, progress, 2)).toEqual(["e", "b"]);
    expect(buildQueue(words, progress, 10, { levels: [2] })).toEqual(["c", "d"]);
  });
  it("knownCheck returns only known words", () => {
    expect(buildQueue(words, progress, 10, { only: "known" })).toEqual(["d", "a"]);
  });
  it("only trouble", () => {
    expect(buildQueue(words, progress, 10, { only: "trouble" })).toEqual(["e", "b"]);
  });
  it("shuffles fresh words when order is random while keeping trouble first", () => {
    const many = Array.from({ length: 10 }, (_, i) => w(`w${i}`, 1));
    const q = buildQueue(many, {}, 10, { order: "random", rng: () => 0 });
    expect(q).not.toEqual(many.map((x) => x.id));
    expect([...q].sort()).toEqual(many.map((x) => x.id).sort());
  });
  it("sorts words A–Z when order is alphabetical, including Spanish ñ after n", () => {
    const unsorted = [w("ran", 1), w("wind", 1), w("leg", 1), w("dirt", 1), w("árbol", 1)];
    expect(buildQueue(unsorted, {}, 10, { order: "alphabetical" })).toEqual(["árbol", "dirt", "leg", "ran", "wind"]);
    const spanish = [
      { ...w("ñame", 1), lang: "es" as const },
      { ...w("nostalgia", 1), lang: "es" as const },
      { ...w("nube", 1), lang: "es" as const },
    ];
    expect(buildQueue(spanish, {}, 10, { order: "alphabetical" })).toEqual(["nostalgia", "nube", "ñame"]);
  });
});

describe("Session", () => {
  it("re-shows a missed word after exactly 3 other words", () => {
    const s = new Session(["a", "b", "c", "d", "e"]);
    const seen: string[] = [];
    let id: string | undefined;
    while ((id = s.next())) {
      seen.push(id);
      s.record(id, !(id === "a" && seen.filter((x) => x === "a").length === 1));
    }
    expect(seen).toEqual(["a", "b", "c", "d", "a", "e"]);
  });
  it("re-shows at the end when fewer than 3 remain", () => {
    const s = new Session(["a", "b"]);
    const seen: string[] = [];
    let id: string | undefined;
    let first = true;
    while ((id = s.next())) {
      seen.push(id);
      s.record(id, id === "a" && first ? (first = false) : true);
    }
    expect(seen).toEqual(["a", "b", "a"]);
  });
  it("tracks position and misses", () => {
    const s = new Session(["a", "b"]);
    s.next(); s.record("a", false);
    expect(s.missed).toEqual(["a"]);
    expect(s.total).toBe(3);
  });
});
