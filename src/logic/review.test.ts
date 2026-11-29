import { describe, expect, it } from "vitest";
import { applyResult, type WordProgress } from "./review";

describe("applyResult", () => {
  it("new + right → known", () => {
    expect(applyResult(undefined, true, "type", 1)).toEqual({ state: "known", streak: 0, misses: 0, lastSeen: 1 });
  });
  it("new + wrong → trouble", () => {
    expect(applyResult(undefined, false, "type", 1)).toEqual({ state: "trouble", streak: 0, misses: 1, lastSeen: 1 });
  });
  it("trouble needs 3 right in a row", () => {
    let p = applyResult(undefined, false, "type", 1);
    p = applyResult(p, true, "type", 2);
    p = applyResult(p, true, "flash", 3);
    expect(p).toMatchObject({ state: "trouble", streak: 2 });
    p = applyResult(p, true, "type", 4);
    expect(p).toMatchObject({ state: "known", streak: 0, misses: 1 });
  });
  it("a miss resets the streak", () => {
    let p = applyResult(undefined, false, "type", 1);
    p = applyResult(p, true, "type", 2);
    p = applyResult(p, false, "type", 3);
    expect(p).toMatchObject({ state: "trouble", streak: 0, misses: 2 });
  });
  it("pick can't make the 3rd in a row", () => {
    let p: WordProgress = { state: "trouble", streak: 2, misses: 1, lastSeen: 0 };
    p = applyResult(p, true, "pick", 5);
    expect(p).toMatchObject({ state: "trouble", streak: 2 });
  });
  it("known + wrong → trouble", () => {
    const p = applyResult({ state: "known", streak: 0, misses: 1, lastSeen: 0 }, false, "pick", 5);
    expect(p).toMatchObject({ state: "trouble", streak: 0, misses: 2 });
  });
});
