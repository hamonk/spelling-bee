import type { Level, WordEntry } from "../data/types";
import type { Progress } from "./review";

export interface QueueOptions {
  levels?: Level[];
  only?: "trouble" | "known";
}

export function buildQueue(words: WordEntry[], progress: Progress, length: number, opts: QueueOptions = {}): string[] {
  const pool = opts.levels ? words.filter((w) => opts.levels!.includes(w.level)) : words;
  const trouble = pool
    .filter((w) => progress[w.id]?.state === "trouble")
    .sort((a, b) => progress[b.id].misses - progress[a.id].misses);
  const fresh = pool.filter((w) => !progress[w.id]);
  const known = pool
    .filter((w) => progress[w.id]?.state === "known")
    .sort((a, b) => progress[a.id].lastSeen - progress[b.id].lastSeen);
  const ordered = opts.only === "trouble" ? trouble : opts.only === "known" ? known : [...trouble, ...fresh, ...known];
  return ordered.slice(0, length).map((w) => w.id);
}

export const REPEAT_GAP = 3;

export class Session {
  private queue: string[];
  private pos = 0;
  readonly missed: string[] = [];
  readonly results: { id: string; correct: boolean }[] = [];

  constructor(queue: string[]) {
    this.queue = [...queue];
  }

  get total(): number {
    return this.queue.length;
  }

  get index(): number {
    return this.pos;
  }

  next(): string | undefined {
    return this.queue[this.pos];
  }

  record(id: string, correct: boolean): void {
    this.results.push({ id, correct });
    if (!correct) {
      if (!this.missed.includes(id)) this.missed.push(id);
      this.queue.splice(Math.min(this.pos + 1 + REPEAT_GAP, this.queue.length), 0, id);
    }
    this.pos++;
  }
}
