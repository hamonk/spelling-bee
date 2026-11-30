import { describe, expect, it } from "vitest";
import { diffLetters, isCorrect, normalize } from "./answer";

const e = (word: string, alternates: string[] = []) => ({ word, alternates });

describe("isCorrect", () => {
  it("ignores case", () => expect(isCorrect("december", e("December"))).toBe(true));
  it("makes accents optional", () => {
    expect(isCorrect("pinata", e("piñata"))).toBe(true);
    expect(isCorrect("piñata", e("piñata"))).toBe(true);
    expect(isCorrect("eclair", e("éclair"))).toBe(true);
  });
  it("requires hyphens and inner spaces", () => {
    expect(isCorrect("culdesac", e("cul-de-sac"))).toBe(false);
    expect(isCorrect("acappella", e("a cappella"))).toBe(false);
  });
  it("trims and collapses whitespace", () => expect(isCorrect(" a  cappella ", e("a cappella"))).toBe(true));
  it("accepts alternates", () => expect(isCorrect("fertiliser", e("fertilizer", ["fertiliser"]))).toBe(true));
  it("rejects misspellings", () => expect(isCorrect("rendevous", e("rendezvous"))).toBe(false));
});

describe("normalize", () => {
  it("strips marks, lowercases, collapses spaces", () => expect(normalize("  Éclair  Two ")).toBe("eclair two"));
});

describe("diffLetters", () => {
  it("marks each target letter as matching the input at that index", () => {
    expect(diffLetters("rendevous", "rendezvous").map((d) => d.ok)).toEqual([
      true, true, true, true, true, false, false, false, false, false,
    ]);
    expect(diffLetters("Pinata", "piñata").every((d) => d.ok)).toBe(true);
  });
});

describe("strict accents (Spanish)", () => {
  const strict = { strictAccents: true };
  it("requires accents and ñ", () => {
    expect(isCorrect("balon", e("balón"), strict)).toBe(false);
    expect(isCorrect("balón", e("balón"), strict)).toBe(true);
    expect(isCorrect("Balón ", e("balón"), strict)).toBe(true);
    expect(isCorrect("nandu", e("ñandú"), strict)).toBe(false);
    expect(isCorrect("ñandú", e("ñandú"), strict)).toBe(true);
  });
  it("accepts decomposed accents typed by some keyboards", () => {
    expect(isCorrect("balo\u0301n", e("balón"), strict)).toBe(true);
  });
  it("marks a missing accent as a wrong letter", () => {
    expect(diffLetters("balon", "balón", strict).map((d) => d.ok)).toEqual([true, true, true, false, true]);
  });
});
