# Spelling Bee Study App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Honey Pop–styled static website that speaks each study-list word and drills it (Type it / Pick it / Flashcards) with a 3-day cram review, live on GitHub Pages today.

**Architecture:** A Vite + TypeScript single-page app with no framework. The logic lives in pure modules (`answer`, `review`, `queue`, `goal`, `store`) unit-tested with Vitest. A thin `speech` wrapper sits over `speechSynthesis`, and `ui/` renders the screens with plain DOM and CSS animations. The word content is one committed JSON file.

**Tech Stack:** Vite 5, TypeScript 5, Vitest, Web Speech API, localStorage, GitHub Actions → GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-11-29-spelling-bee-study-app-design.md`

## Global Constraints

- Static only: no server, no API keys, no runtime network calls besides the site's own files.
- Vite `base: "/spelling-bee/"` (Pages URL `https://hamonk.github.io/spelling-bee/`).
- Bee date default `2026-12-02`; study days count today through the day before the bee.
- States: `new | trouble | known`; a Trouble word becomes Known after **3 right in a row**, and the 3rd must come from Type it or Flashcards.
- A missed word comes back after **3** other words in the same session.
- Session lengths 10 / 20 / 40, default 20.
- Honey Pop palette: `#fff6d6 #ffe08a #ffc94d` background, ink `#2b2350`, action `#ff5d8f`, accent `#ff8a3d`. Respect `prefers-reduced-motion`.
- Answer: ignore case, trim and collapse spaces, accents optional, hyphens and inner spaces must match, `alternates` accepted.

## Review Focus

1. Phone keyboards autocorrecting or capitalising the typed answer would give the spelling away or change it. The answer input must set `autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"`.
2. Chrome returns no voices until `voiceschanged` fires, and iOS only speaks after a tap. The first word must still be spoken after the start tap.
3. If saved progress is corrupt or from an older format, the app must start fresh instead of crashing.
4. After the bee date (or on it), the countdown must say "Bee day!" / "Bee is over", never show a negative number or divide by zero.
5. A double space or a trailing space in a multi-word answer (`a  cappella `) must still count as correct.

---

### Task 1: Scaffold, Pages deploy, Honey Pop base

**Files:** Create `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.ts`, `src/styles.css`, `.github/workflows/deploy.yml`.

- [ ] `npm create`-equivalent by hand: deps `vite`, `typescript`, `vitest`. Scripts `dev`, `build` (`tsc --noEmit && vite build`), `test` (`vitest run`).
- [ ] `vite.config.ts`: `base: "/spelling-bee/"`, vitest `environment: "node"`.
- [ ] `styles.css`: CSS variables for the palette, Nunito via Google Fonts link with a system fallback, the chunky button (`box-shadow: 0 6px 0 <darker>`, which presses to `translateY(4px)` on `:active`), floating honeycomb background, and a `@media (prefers-reduced-motion: reduce)` block that disables animations.
- [ ] Workflow: on push to `main` + `workflow_dispatch`: checkout, setup-node 20, `npm ci`, `npm test`, `npm run build`, `actions/upload-pages-artifact` (`dist`), `actions/deploy-pages`.
- [ ] Verify: `npm run build` succeeds; `npm run dev` shows the honey background.
- [ ] Commit.

### Task 2: Word list + content data

**Files:** Create `src/data/words.json`, `src/data/types.ts`, test `src/data/words.test.ts`.

**Interfaces:** Produces `type Level = 1|2|3`, `interface WordEntry { id; word; level; alternates: string[]; sayAs: string|null; partOfSpeech; definition; sentence; origin; traps: string[] }`, `export const WORDS: WordEntry[]` (from `src/data/index.ts`).

- [ ] Write the test first:
  - Each level's entries equal the PDF list in order (the test holds the raw PDF list as arrays per level).
  - Ids are unique.
  - All text fields are non-empty.
  - `traps.length === 3`, all distinct, and none equal (case-insensitive) to `word` or an alternate.
  - The alternates are exactly: fertilizer→fertiliser, materialize→materialise, glycerin→glycerine, brazier→brasier, kerosene→kerosine.
- [ ] Write `words.json` for every entry. The definition must not contain the word itself. `sayAs` is only for words the built-in voice is likely to mispronounce (Three Bee foreign and proper nouns).
- [ ] `npm test` passes. Commit.

### Task 3: Answer checking

**Files:** Create `src/logic/answer.ts`, test `src/logic/answer.test.ts`.

**Interfaces:** Produces `normalize(s: string): string`, `isCorrect(input: string, entry: Pick<WordEntry,"word"|"alternates">): boolean`, `diffLetters(input: string, target: string): {ch: string; ok: boolean}[]` (per target char; ok = matches input at the same index, case/accent-insensitive).

- [ ] Tests: `isCorrect("december",{word:"December"})`, `"pinata"`/`"piñata"` ✓, `"eclair"` ✓, `"culdesac"` ✗ for `cul-de-sac`, `" a  cappella "` ✓, `"acappella"` ✗, `"fertiliser"` ✓ via alternates, `"rendevous"` ✗.
- [ ] Implement: `normalize` = NFD, strip combining marks, lowercase, trim, collapse whitespace.
- [ ] Pass, commit.

### Task 4: Review engine, queue, goal, storage

**Files:** Create `src/logic/review.ts`, `src/logic/queue.ts`, `src/logic/goal.ts`, `src/logic/store.ts`, tests beside each.

**Interfaces:**
- `type Mode = "type"|"pick"|"flash"`; `interface WordProgress { state: "trouble"|"known"; streak: number; misses: number; lastSeen: number }`; `type Progress = Record<string, WordProgress>` (missing = new).
- `applyResult(p: WordProgress|undefined, correct: boolean, mode: Mode, now: number): WordProgress`.
- `buildQueue(words: WordEntry[], progress: Progress, length: number, opts?: {knownCheck?: boolean}): string[]` (ids).
- `class Session { constructor(queue: string[]); next(): string|undefined; record(id: string, correct: boolean): void }`. A miss re-inserts the id 3 positions later, and keeps doing so until it's answered right in this session.
- `studyDaysLeft(today: Date, beeDate: string): number`; `todaysGoal(newLeft: number, daysLeft: number): number`.
- `loadProgress(): Progress`, `saveProgress(p)`, `loadSettings(): Settings`, `saveSettings(s)`; `Settings { beeDate: string; voiceURI: string|null; rate: number; length: 10|20|40; levels: Level[] }`. Storage key `sb.v1.*`.

- [ ] Tests for `applyResult`:
  - new + right → known.
  - new + wrong → trouble, streak 0, misses 1.
  - trouble + right ×2 (type) → still trouble, streak 2; the 3rd (type) → known.
  - trouble streak 2 + right via `pick` → trouble, streak 2 (capped).
  - known + wrong → trouble, misses+1.
- [ ] Tests for `buildQueue`:
  - trouble ordered by misses desc, then new in list order (level 1→3), then known oldest-`lastSeen` first.
  - respects the length and the level filter.
  - `knownCheck` returns only known ids.
- [ ] Tests for `Session`: a miss re-shows after exactly 3 other ids (or at the end if fewer remain).
- [ ] Tests for the goal:
  - Sun 2026-11-29 with bee 2026-12-02 → 3 days.
  - Tue → 1.
  - Wed → 0, and `todaysGoal(n,0)===0`.
  - `todaysGoal(270,3)===90` (ceil).
- [ ] Tests for the store, using a fake `localStorage`: invalid JSON → `{}` and default settings.
- [ ] Implement, pass, commit.

### Task 5: Speech

**Files:** Create `src/speech.ts`.

**Interfaces:** `initVoices(): Promise<SpeechSynthesisVoice[]>` (resolves on `voiceschanged` or after 1.5 s), `speak(text: string, opts?: {rate?: number}): Promise<void>` (cancels the current speech; uses the voice and rate from settings; resolves on `end`/`error`), `sayWord(e: WordEntry, slow?: boolean)` (speaks `e.sayAs ?? e.word`, at 0.7× the rate when slow), `isSpeechSupported(): boolean`, `isSpeaking` callback hook for the pulsing ring.

- [ ] Prefer an `en-US` voice, then any `en-*` voice.
- [ ] Manual check in the browser: the word is spoken. Commit.

### Task 6: Screens

**Files:** Create `src/ui/home.ts`, `src/ui/session.ts`, `src/ui/modes/type.ts`, `src/ui/modes/pick.ts`, `src/ui/modes/flash.ts`, `src/ui/summary.ts`, `src/ui/progress.ts`, `src/ui/settings.ts`, `src/ui/fx.ts` (confetti, shake, toast); modify `src/main.ts` (simple router), `src/styles.css`.

- [ ] **Home:**
  - countdown ("Bee in N days" / "Bee day!" / "Bee is over")
  - coverage ("X of Y words seen · Z trouble words")
  - today's goal
  - mode cards (Type it, Pick it, Flashcards)
  - length chips and level chips
  - "Known check" and "Practice trouble words" buttons
  - links to Progress and Settings
- [ ] **Session shell:**
  - header with the level, "word i of n", progress bar and streak
  - big speaker button (pulsing rings while speaking)
  - helper chips: Slower, Definition, Sentence (the text shows the word as `____`), Origin, Part of speech. Each one speaks and shows its text.
  - the first word is spoken from the start tap
- [ ] **Type it:** input with the Review Focus #1 attributes, Enter = Check. Right → confetti + "Nailed it!". Wrong → shake + letter reveal via `diffLetters` + the word spoken again + Next.
- [ ] **Pick it:** 4 shuffled buttons (word + traps). On a wrong pick, show the right one.
- [ ] **Flashcards:** "Flip" → card-flip animation showing the spelling, then "I got it" / "I missed it".
- [ ] **Summary:** score, missed words (tap → speak), "Practice my misses", "Keep going", "Home".
- [ ] **Progress:** Known / Trouble / New counts per level, and a Trouble list (tap → speak).
- [ ] **Settings:** bee date, voice select, speed slider (0.6–1.2), "Test voice", "Reset progress" (confirm).
- [ ] **No speech support:** a friendly full-screen message.
- [ ] Verify by hand in the browser at phone width (390×844): one full session in each mode, the refresh keeps progress, and reduced motion disables the animations. Commit.

### Task 7: Ship

- [ ] Push the branch and open a PR.
- [ ] With the user's OK, enable Pages (`gh api -X POST repos/hamonk/spelling-bee/pages -f build_type=workflow`) and merge to `main`.
- [ ] Confirm that `https://hamonk.github.io/spelling-bee/` loads and speaks a word.
