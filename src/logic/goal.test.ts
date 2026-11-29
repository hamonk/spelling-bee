import { describe, expect, it } from "vitest";
import { beeLabel, studyDaysLeft, todaysGoal } from "./goal";

const d = (s: string) => new Date(s + "T10:00:00");

describe("goal", () => {
  it("counts study days through the day before the bee", () => {
    expect(studyDaysLeft(d("2026-11-29"), "2026-12-02")).toBe(3);
    expect(studyDaysLeft(d("2026-12-01"), "2026-12-02")).toBe(1);
    expect(studyDaysLeft(d("2026-12-02"), "2026-12-02")).toBe(0);
    expect(studyDaysLeft(d("2026-12-05"), "2026-12-02")).toBe(0);
  });
  it("splits new words over the days left", () => {
    expect(todaysGoal(270, 3)).toBe(90);
    expect(todaysGoal(271, 3)).toBe(91);
    expect(todaysGoal(10, 0)).toBe(0);
  });
  it("labels the countdown", () => {
    expect(beeLabel(d("2026-11-29"), "2026-12-02")).toBe("Bee in 3 days");
    expect(beeLabel(d("2026-12-01"), "2026-12-02")).toBe("Bee tomorrow!");
    expect(beeLabel(d("2026-12-02"), "2026-12-02")).toBe("Bee day!");
    expect(beeLabel(d("2026-12-03"), "2026-12-02")).toBe("The bee is over");
  });
});
