# Spelling Bee Study App — Design

## Intent

A 12-year-old 7th grader is preparing for their **school spelling bee** using the
official *2026-2027 School Spelling Bee Study List* (Scripps). They study **alone**,
so the app has to say the words for them. The list has three levels: One Bee
(about 480 entries in total).

**The bee is Wednesday 2026-12-02, and today is Sunday 2026-11-29.** That leaves about
three study days (Sun, Mon, Tue). The site must be online today.

Success: by Tuesday night, every word on the list has been heard and spelled at least
once, and the words they got wrong have been drilled until they get them right.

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
- **Progress view** per level: Known / Trouble / New counts, plus a list of Trouble words.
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
- Grinding: long forced sessions, or Known words coming back too often.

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

### Review memory (shared by all modes): 3-day cram

Spacing words out over days doesn't fit a bee three days away, so review works
within sessions, not on a calendar. Each word is in one of these states:

| State | Meaning |
|---|---|
| **New** | not seen yet |
| **Trouble** | missed at least once and not yet fixed |
| **Known** | right on the first try, or fixed (3 right in a row after a miss) |

- **Right the first time** → Known. Known words only come back to fill a session
  when there's nothing else, or in the "Known check" (below). This is the "fade into
  the background" the user asked for.
- **Wrong** → Trouble, with a streak of 0. The word comes back after ~3 other words
  in the same session, and again in every later session, until it is right
  **3 times in a row**. Then it becomes Known.
- Trouble words also keep a miss count. Words missed more often come first.
- **Pick it** is easier than typing. A right answer there adds to the streak, but it
  can't make the 3rd one in a row: the final right answer must come from Type it
  or flashcards.
- **Known check** (a home-screen button, for Tuesday): one quick pass over Known words.
  A miss sends the word back to Trouble.

### Session flow

1. **Home** shows the countdown and coverage. For example: "Bee in 3 days · 212 of 480
   words seen · 37 trouble words · Today's goal: 90 new words". Today's goal is the
   New words left, divided by the study days left (counting today, through Tuesday).
   The bee date is a setting, prefilled with 2026-12-02.
2. Pick the mode and the length (10 / 20 / 40 words; default 20). Levels: all by default,
   with a filter.
3. **Queue order:** Trouble words first (most misses first), then New words in list
   order (One Bee → Two Bee → Three Bee), then Known words to fill the session if needed.
4. Each question speaks automatically, after the first tap that starts the session
   (iOS only lets a page speak after a tap). The helper buttons stay available
   until they answer.
5. **End of session:** score, the words missed (tap one to hear it again), and buttons for
   "practice my misses" and "keep going".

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
- Exact queue mixing and the "~3 other words" gap before a missed word returns.
- Which words need a `sayAs` (spot-check the built-in voice on the Three Bee list).
- A data-validation test: every PDF word is present once, at the right level;
  traps are distinct and not valid spellings; required fields are non-empty.
