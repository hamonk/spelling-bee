const DAY = 86_400_000;

function dayNumber(d: Date): number {
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
}

function daysUntil(today: Date, beeDate: string): number {
  const [y, m, d] = beeDate.split("-").map(Number);
  if (!y || !m || !d) return 0;
  return dayNumber(new Date(y, m - 1, d)) - dayNumber(today);
}

export function studyDaysLeft(today: Date, beeDate: string): number {
  return Math.max(0, daysUntil(today, beeDate));
}

export function todaysGoal(newLeft: number, daysLeft: number): number {
  return daysLeft <= 0 ? 0 : Math.ceil(newLeft / daysLeft);
}

export function beeLabel(today: Date, beeDate: string): string {
  const n = daysUntil(today, beeDate);
  if (n > 1) return `Bee in ${n} days`;
  if (n === 1) return "Bee tomorrow!";
  if (n === 0) return "Bee day!";
  return "The bee is over";
}
