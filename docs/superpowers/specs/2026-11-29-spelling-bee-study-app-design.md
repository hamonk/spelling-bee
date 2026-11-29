# Spelling Bee Study App — Design

## Intent

A 12-year-old 7th grader is preparing for their **school spelling bee** using the
official *2026-2027 School Spelling Bee Study List* (Scripps). They study **alone**,
so the app has to say the words for them. The list has three levels: One Bee
(156 words), Two Bee (160) and Three Bee (171).

Success: short, regular sessions that spend time on the words they actually get
wrong, until they can spell the whole list.

## Goals

- Speak each word aloud. The learner spells it without seeing it.
- Bee-style helpers on every spoken question: **repeat**, **slower**,
  **definition**, **use it in a sentence**, **origin**, **part of speech**.
- Three study modes that share one review memory:
  - **Type it** (main mode): hear the word, type the spelling.
  - **Pick it**: hear the word, choose from 4 spellings (1 correct + 3 realistic traps).
  - **Audio flashcards**: hear the word, spell it in your head or aloud, flip,
    then mark yourself right or wrong.
- **Review that adapts** (the user's words): a word missed several times keeps
  coming back. A word right on the first try "slowly fades into the background".
- **Progress view** per level: mastered / shaky / not seen yet.
- Works on phone, tablet and laptop browsers. Free hosting, no account, no install.
- **Pretty and engaging** (the user's words: "beautiful colors and nice animations",
  not "ugly or too simple"), in the **Honey Pop** style the user picked (see below).

## Non-goals (v1)

- Spell-it-aloud with speech recognition (browsers recognise single letters poorly,
  and a false "wrong" is discouraging).
- Recorded or AI-generated audio files (the user chose the built-in browser voice).
- Accounts, syncing between devices, several learners on one device, parent dashboards.
- Words that aren't on the study list.

## Anti-goals

- A wrong pronunciation, definition or spelling in the data. That teaches the
  wrong thing, which is worse than missing a feature.
- Marking a correct answer wrong (e.g. an accepted alternate spelling, or a missing accent).
- Grinding: long forced sessions, or mastered words coming back too often.

## Constraints

- Static site on **GitHub Pages** (repo `hamonk/spelling-bee` is public, so Pages is free).
- Voice is the browser's **Web Speech API** (`speechSynthesis`). No server, no keys.
- Progress is stored in `localStorage` on the device.

## Approaches considered

| Approach | Trade-off | Verdict |
|---|---|---|
| Plain HTML/JS, no build step | Simplest, but awkward to unit-test the review and answer-checking logic | Rejected |
| **Vite + TypeScript, no UI framework** | Small build step; Vitest for logic; static output for Pages | **Chosen** (builder's call, the user left the how open) |
| React/Svelte app | More structure than ~5 screens need | Rejected |

Voice: the browser's built-in voice, picked by the user over pre-generated audio files
(those would sound the same on every device and be fixable per word, but take a one-time
generation step). To soften the voice's weak spots, each word may carry a `sayAs`
respelling that is spoken instead of the word (e.g. *duende* → "doo-EN-day").

Word content: written by Devin once and committed as JSON. No runtime dictionary API,
because free ones are missing proper nouns (*Krio*, *Tripoli*) and give no origins.

## Decided details

### Word data (`src/data/words.json`)

One entry per list item:

```json
{
  "id": "rendezvous",
  "word": "rendezvous",
  "level": 2,
  "alternates": [],
  "sayAs": null,
  "partOfSpeech": "noun",
  "definition": "a meeting at an agreed time and place",
  "sentence": "The friends planned a rendezvous at the park after school.",
  "origin": "French",
  "traps": ["rendevous", "rendezvouz", "randezvous"]
}
```

- Every word from the PDF, in its level, including multi-word entries (*a cappella*,
  *bogong moth*, *Addis Ababa*, *spes phthisica*), accented words (*piñata*, *éclair*)
  and hyphenated words (*cul-de-sac*).
- `alternates`: the PDF's "OR" spellings (*fertiliser*, *materialise*, *glycerine*,
  *brasier*, *kerosine*). Accepted as correct.
- The sentence never contains the word in a way that gives away its spelling in text.
  It is only spoken, and the target word may be spoken within it.
- `traps`: 3 distinct, plausible misspellings that are never a valid spelling.

### Answer checking (Type it)

- Ignore letter case (*december* = *December*) and leading/trailing spaces.
- Accent marks are optional (*pinata* is accepted for *piñata*), but the feedback
  shows the accented form.
- Spaces and hyphens inside the word must match (*culdesac* is wrong).
- Any entry in `alternates` is accepted.
- On a wrong answer, show the correct spelling next to the learner's attempt with
  the differing letters highlighted, then speak the word again.

### Review memory (shared by all modes)

Each word has a `box` from 0 to 5 plus a `dueAt` date. "Unseen" is no record.

| Box | Comes back after |
|---|---|
| 0 | later in the same session (after ~3 other words) |
| 1 | 1 day |
| 2 | 3 days |
| 3 | 7 days |
| 4 | 14 days |
| 5 | 30 days (counts as **mastered**) |

- **First time seen and right** → box 3 (fades fast, as the user asked).
- **Right** → box + 1.
- **Wrong** → box 0. The word must then be answered right **3 times in a row** before it
  can leave box 1. That matches "if I get a word wrong three times... it keeps coming back".
- **Pick it** is easier than typing, so a right answer there can't move a word past box 2.
  Only Type it and flashcards can master a word.
- Progress view: *mastered* = box ≥ 4, *shaky* = box 0–2 or missed in the last 2 sessions,
  *learning* = everything else seen, *not seen* = no record.

### Session flow

1. Home: pick level(s) (default: all three), mode, and length (10 / 20 / 40 words; default 20).
2. Queue order: overdue words first (box 0 before others), then new words, then
   not-yet-due words to fill in if needed.
3. Each question auto-speaks once after the learner taps to start (iOS only lets a page
   speak after a tap). Helper buttons stay available until they answer.
4. End-of-session screen: score, words missed (tap to hear again), and a
   "practice my misses again" button.

### Voice

- `speechSynthesis` with an English (en-US preferred) voice. In settings the learner
  can choose among the voices the device has, and set the speed. Both are saved.
- "Slower" replays at ~0.7× speed.
- Speak `sayAs` if set, otherwise `word`. Definition, sentence and origin are spoken
  and also shown as text (the sentence's text shows the target word as "____").
- If no voice is available, show a clear message (the app is unusable without one).

### Visual style: Honey Pop (picked by the user)

Reference mockup: `assets/2026-11-29-visual-style-mockups.html` (option A).

- **Colors:** honey gradient background (`#fff6d6` → `#ffe08a` → `#ffc94d`), deep navy
  ink (`#2b2350`), hot pink action color (`#ff5d8f`) with an orange accent (`#ff8a3d`), white cards.
- **Shapes:** rounded, chunky "3D" buttons with a solid darker bottom shadow that press
  down on tap. Pill-shaped helper chips. A large round navy speaker button.
- **Type:** a rounded, friendly font (e.g. Nunito), heavy weights for headings and the answer box.
- **Motion:**
  - pulsing rings around the speaker while it talks
  - a progress bar that fills smoothly
  - a streak counter in the header
  - confetti and a "Nailed it!" pop-up on a correct answer
  - a gentle shake plus a letter-by-letter reveal of the right spelling on a miss
  - slowly floating honeycomb shapes in the background
  - a card flip for flashcards
- **Accessibility:** respect `prefers-reduced-motion` (turn the animations off).
  Keep the text contrast readable on the yellow background.
- Emoji icons are fine (🐝 🔊 🐢 📖 💬 🌍 🔥).

### Hosting

- GitHub Action on push to `main`: install, test, build, deploy to GitHub Pages.

## Left to the builder

- Layout of screens other than the mocked one, and copy, in the Honey Pop style.
- Exact queue mixing and the "~3 other words" re-show gap.
- Which words need a `sayAs` (spot-check the built-in voice on the Three Bee list).
- A data-validation test: every PDF word is present once, at the right level;
  traps are distinct and not valid spellings; required fields are non-empty.
