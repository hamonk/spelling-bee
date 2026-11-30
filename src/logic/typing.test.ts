import { describe, expect, it } from "vitest";
import { BACKSPACE, editAnswer } from "./typing";

describe("editAnswer", () => {
  it("appends lowercase letters", () => expect(editAnswer("ra", "N")).toBe("ran"));
  it("appends accented letters and ñ", () => {
    expect(editAnswer("bal", "ó")).toBe("baló");
    expect(editAnswer("", "ñ")).toBe("ñ");
  });
  it("allows hyphens and single inner spaces", () => {
    expect(editAnswer("cul", "-")).toBe("cul-");
    expect(editAnswer("a", " ")).toBe("a ");
    expect(editAnswer("a ", " ")).toBe("a ");
    expect(editAnswer("", " ")).toBe("");
  });
  it("deletes one character, including ñ", () => {
    expect(editAnswer("ñandú", BACKSPACE)).toBe("ñand");
    expect(editAnswer("ñ", BACKSPACE)).toBe("");
    expect(editAnswer("", BACKSPACE)).toBe("");
  });
  it("ignores digits, punctuation and named keys", () => {
    expect(editAnswer("ab", "1")).toBe("ab");
    expect(editAnswer("ab", ".")).toBe("ab");
    expect(editAnswer("ab", "Shift")).toBe("ab");
  });
});
