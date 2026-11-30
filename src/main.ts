import "./styles.css";
import { LEVELS, LEVEL_NAMES, WORD_LISTS, WORDS_BY_ID } from "./data/index";
import type { Lang, Level, WordEntry } from "./data/types";
import { diffLetters, isCorrect, normalize } from "./logic/answer";
import { beeLabel, studyDaysLeft, todaysGoal } from "./logic/goal";
import { Session, buildQueue, type QueueOptions } from "./logic/queue";
import { applyResult, type Mode, type Progress } from "./logic/review";
import { loadProgress, loadSettings, saveProgress, saveSettings, type Settings } from "./logic/store";
import {
  configureSpeech, getVoices, initVoices, isSpeechSupported, sayWord, setSpeakingListener, speak,
} from "./speech";
import { h, mount } from "./ui/dom";
import { cheer, confetti, shake, toast } from "./ui/fx";

let progress: Progress = loadProgress();
let settings: Settings = loadSettings();
configureSpeech(settings);
let speakerEl: HTMLElement | null = null;
setSpeakingListener((on) => speakerEl?.classList.toggle("talking", on));

const MODES: { id: Mode; ico: string; name: string; desc: string }[] = [
  { id: "type", ico: "⌨️", name: "Type it", desc: "Hear the word, type the spelling. Just like the bee." },
  { id: "pick", ico: "🎯", name: "Pick it", desc: "Hear the word, pick the right spelling out of 4." },
  { id: "flash", ico: "🃏", name: "Audio flashcards", desc: "Hear it, spell it out loud, flip to check." },
];

function updateSettings(patch: Partial<Settings>) {
  settings = { ...settings, ...patch };
  saveSettings(settings);
  configureSpeech(settings);
}

const list = (): Lang => settings.list;
const listWords = () => WORD_LISTS[list()];
const beeDate = () => (list() === "es" ? settings.esBeeDate : settings.beeDate);
const activeLevels = () => (list() === "es" ? settings.esLevels : settings.levels);
const levelName = (w: { level: Level; lang: Lang }) => LEVEL_NAMES[w.lang][w.level];
const strictFor = (w: WordEntry) => ({ strictAccents: w.lang === "es" });

function counts(levels?: Level[]) {
  const words = listWords();
  const pool = levels ? words.filter((w) => levels.includes(w.level)) : words;
  let known = 0, trouble = 0;
  for (const w of pool) {
    const s = progress[w.id]?.state;
    if (s === "known") known++;
    else if (s === "trouble") trouble++;
  }
  return { total: pool.length, known, trouble, fresh: pool.length - known - trouble };
}

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}
const todayStorageKey = (lang: Lang) => (lang === "es" ? "sb.v1.es.today" : "sb.v1.today");
function newSeenToday(lang: Lang = list()): number {
  try {
    const v = JSON.parse(localStorage.getItem(todayStorageKey(lang)) ?? "null");
    return v && v.day === todayKey() ? v.n : 0;
  } catch {
    return 0;
  }
}
function bumpNewSeenToday(lang: Lang) {
  localStorage.setItem(todayStorageKey(lang), JSON.stringify({ day: todayKey(), n: newSeenToday(lang) + 1 }));
}

// ---------- Home ----------
function home() {
  const c = counts();
  const now = new Date();
  const days = studyDaysLeft(now, beeDate());
  const seenToday = newSeenToday();
  const goal = todaysGoal(c.fresh + seenToday, days);
  const goalPct = goal ? Math.min(100, (seenToday / goal) * 100) : 100;

  const lengthChips = h("div", { class: "chips" },
    ...([10, 20, 40] as const).map((n) =>
      h("button", { class: `chip ${settings.length === n ? "on" : ""}`, onclick: () => { updateSettings({ length: n }); home(); } }, `${n} words`)));
  const levelChips = h("div", { class: "chips" },
    ...LEVELS[list()].map((l) =>
      h("button", {
        class: `chip ${activeLevels().includes(l) ? "on" : ""}`,
        onclick: () => {
          const cur = activeLevels();
          const next = (cur.includes(l) ? cur.filter((x) => x !== l) : [...cur, l].sort()) as Level[];
          if (next.length) updateSettings(list() === "es" ? { esLevels: next } : { levels: next });
          home();
        },
      }, `🐝 ${LEVEL_NAMES[list()][l]}`)));
  const listToggle = h("div", { class: "toggle", role: "tablist" },
    ...(["en", "es"] as Lang[]).map((l) =>
      h("button", {
        class: `toggle-btn ${list() === l ? "on" : ""}`, role: "tab", "aria-selected": list() === l,
        onclick: () => { if (list() !== l) { updateSettings({ list: l }); home(); } },
      }, l === "en" ? "🇺🇸 English" : "🇪🇸 Español")));

  mount(
    h("div", { class: "topbar" }, h("span", {}, "🐝 Spelling Bee"), h("span", { class: "pill countdown" }, `🗓️ ${beeLabel(now, beeDate())}`)),
    listToggle,
    h("h1", {}, list() === "es" ? "¡Vamos a deletrear!" : days > 0 ? "Let's get buzzing!" : "You've got this!"),
    h("div", { class: "hero" },
      h("div", { class: "stat" }, h("b", {}, String(c.total - c.fresh)), h("span", {}, `of ${c.total} seen`)),
      h("div", { class: "stat" }, h("b", { style: "color:var(--pink)" }, String(c.trouble)), h("span", {}, "trouble words")),
      h("div", { class: "stat" }, h("b", { style: "color:var(--green-dark)" }, String(c.known)), h("span", {}, "known"))),
    days > 0 && c.fresh + seenToday > 0
      ? h("div", { class: "card" },
          h("div", { class: "row between" }, h("b", {}, "Today's goal"), h("span", { class: "muted" }, `${Math.min(seenToday, goal)} / ${goal} new words`)),
          h("div", { class: "goalbar" }, h("i", { style: `width:${goalPct}%` })),
          h("small", { class: "muted" }, seenToday >= goal ? "Goal done! Keep fixing trouble words. 💪" : "See every word at least once before the bee."))
      : null,
    h("h2", {}, "Choose a game"),
    h("div", { class: "modes" }, ...MODES.map((m) =>
      h("button", { class: "btn mode", onclick: () => start(m.id, {}) },
        h("span", { class: "ico" }, m.ico), h("span", {}, h("b", {}, m.name), h("small", {}, m.desc))))),
    h("h2", {}, "Session"),
    lengthChips,
    h("div", { style: "height:10px" }),
    levelChips,
    h("h2", {}, "Extra practice"),
    h("div", { class: "row" },
      h("button", { class: "btn navy small", disabled: !c.trouble, onclick: () => start("type", { only: "trouble" }) }, `🔥 Trouble words (${c.trouble})`),
      h("button", { class: "btn white small", disabled: !c.known, onclick: () => start("type", { only: "known" }, 1000) }, `✅ Known check (${c.known})`)),
    h("div", { class: "row", style: "margin-top:22px;justify-content:center" },
      h("button", { class: "link", onclick: progressScreen }, "📊 Progress"),
      h("button", { class: "link", onclick: settingsScreen }, "⚙️ Settings")),
  );
}

// ---------- Session ----------
interface Run { session: Session; mode: Mode; streak: number; correct: number }

function start(mode: Mode, opts: QueueOptions, length: number = settings.length) {
  const queue = buildQueue(listWords(), progress, length, { levels: activeLevels(), ...opts });
  if (!queue.length) return toast("No words to practice here!");
  const run: Run = { session: new Session(queue), mode, streak: 0, correct: 0 };
  mount(
    h("div", { class: "center", style: "margin-top:20vh" },
      h("div", { style: "font-size:80px" }, MODES.find((m) => m.id === mode)!.ico),
      h("h1", {}, MODES.find((m) => m.id === mode)!.name),
      h("p", { class: "muted" }, `${queue.length} words · turn your sound on 🔊`),
      h("div", { style: "height:20px" }),
      h("button", { class: "btn block", onclick: () => question(run) }, "START ▶"),
      h("button", { class: "link", style: "margin-top:12px", onclick: home }, "Back")),
  );
}

function record(run: Run, w: WordEntry, correct: boolean) {
  if (!progress[w.id]) bumpNewSeenToday(w.lang);
  progress[w.id] = applyResult(progress[w.id], correct, run.mode, Date.now());
  saveProgress(progress);
  run.session.record(w.id, correct);
  run.streak = correct ? run.streak + 1 : 0;
  if (correct) run.correct++;
}

function maskSentence(w: WordEntry) {
  const n = normalize(w.word);
  const plain = w.sentence.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const i = plain.indexOf(n);
  return i < 0 ? w.sentence : w.sentence.slice(0, i) + "____" + w.sentence.slice(i + w.word.length);
}

function shell(run: Run, w: WordEntry, body: Node[]) {
  const s = run.session;
  const clue = h("div", { class: "clue" });
  const show = (label: string, text: string, spoken = text) => {
    clue.replaceChildren(h("div", { class: "card" }, h("b", {}, label), text));
    speak(spoken, { lang: w.lang });
  };
  speakerEl = h("button", { class: "speaker", "aria-label": "Hear the word", onclick: () => sayWord(w) }, "🔊");
  mount(
    h("div", { class: "topbar" },
      h("button", { class: "link", onclick: home }, "✕ Quit"),
      h("span", { class: "pill" }, `🔥 ${run.streak} streak`)),
    h("div", { class: "progress" }, h("i", { style: `width:${(s.index / s.total) * 100}%` })),
    h("div", { class: "lvl" }, `${levelName(w)} · word ${s.index + 1} of ${s.total}`),
    speakerEl,
    h("div", { class: "hint" }, "Tap to hear it again"),
    h("div", { class: "helpers" },
      h("button", { class: "chip", onclick: () => sayWord(w, true) }, "🐢 Slower"),
      h("button", { class: "chip", onclick: () => show("Definition", w.definition) }, "📖 Definition"),
      h("button", { class: "chip", onclick: () => show("Sentence", maskSentence(w), w.sentence) }, "💬 Sentence"),
      h("button", { class: "chip", onclick: () => show("Origin", w.origin, w.lang === "es" ? `Origen: ${w.origin}.` : `It comes from ${w.origin}.`) }, "🌍 Origin"),
      h("button", { class: "chip", onclick: () => show("Part of speech", w.partOfSpeech) }, "🏷️ Part of speech")),
    clue,
    ...body,
  );
  setTimeout(() => sayWord(w), 250);
}

function question(run: Run) {
  const id = run.session.next();
  if (!id) return summary(run);
  const w = WORDS_BY_ID.get(id)!;
  if (run.mode === "type") typeIt(run, w);
  else if (run.mode === "pick") pickIt(run, w);
  else flashIt(run, w);
}

function celebrate() {
  confetti();
  toast(cheer());
}

function afterMiss(run: Run, w: WordEntry, typed: string | null, area: HTMLElement) {
  const diff = typed === null ? [...w.word].map((ch) => ({ ch, ok: true })) : diffLetters(typed, w.word, strictFor(w));
  area.replaceChildren(
    h("p", { class: "center", style: "font-weight:900" }, "Not quite! Here's how it's spelled:"),
    typed ? h("div", { class: "yours" }, typed) : "",
    h("div", { class: "reveal" }, ...diff.map((d, i) =>
      h("span", { class: `${d.ch === " " ? "space" : d.ok ? "" : "bad"}`, style: `animation-delay:${i * 0.06}s` }, d.ch))),
    w.alternates.length ? h("p", { class: "center muted" }, `Also accepted: ${w.alternates.join(", ")}`) : "",
    h("button", { class: "btn navy block", onclick: () => question(run) }, "NEXT ▶"),
  );
  setTimeout(() => sayWord(w), 300);
}

function typeIt(run: Run, w: WordEntry) {
  const input = h("input", {
    class: "answer", type: "text", autocomplete: "off", autocorrect: "off", autocapitalize: "off",
    spellcheck: false, enterkeyhint: "done", "aria-label": "Type the spelling", placeholder: "type it here…",
  });
  const area = h("div", {});
  const check = () => {
    if (!input.value.trim()) return shake(input);
    const ok = isCorrect(input.value, w, strictFor(w));
    input.disabled = true;
    record(run, w, ok);
    if (ok) {
      celebrate();
      setTimeout(() => question(run), 1100);
    } else {
      shake(input);
      afterMiss(run, w, input.value.trim(), area);
    }
  };
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") check(); });
  area.append(h("button", { class: "btn block", onclick: check }, "CHECK ✓"));
  const accents = w.lang === "es"
    ? h("div", { class: "accents" }, ...["á", "é", "í", "ó", "ú", "ü", "ñ"].map((ch) =>
        h("button", {
          class: "chip accent", type: "button", "aria-label": `Type ${ch}`,
          onpointerdown: (e: Event) => e.preventDefault(),
          onclick: () => {
            const a = input.selectionStart ?? input.value.length;
            const b = input.selectionEnd ?? a;
            input.value = input.value.slice(0, a) + ch + input.value.slice(b);
            input.setSelectionRange(a + 1, a + 1);
            input.focus();
          },
        }, ch)))
    : null;
  shell(run, w, accents ? [input, accents, area] : [input, area]);
  input.focus();
}

function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

function pickIt(run: Run, w: WordEntry) {
  const area = h("div", {});
  const options = shuffle([w.word, ...w.traps]);
  const buttons = options.map((o) =>
    h("button", { class: "btn white block choice", onclick: () => choose(o) }, o));
  const choose = (o: string) => {
    buttons.forEach((b) => (b.disabled = true));
    const ok = o === w.word;
    record(run, w, ok);
    buttons.forEach((b) => {
      if (b.textContent === w.word) b.classList.add("right");
      else if (b.textContent === o) b.classList.add("wrong");
    });
    if (ok) {
      celebrate();
      setTimeout(() => question(run), 1100);
    } else {
      area.append(h("button", { class: "btn navy block", onclick: () => question(run) }, "NEXT ▶"));
      setTimeout(() => sayWord(w), 300);
    }
  };
  shell(run, w, [h("div", { class: "choices" }, ...buttons), area]);
}

function flashIt(run: Run, w: WordEntry) {
  const card = h("div", { class: "flip" },
    h("div", { class: "flip-inner" },
      h("div", { class: "face front" }, "Spell it out loud, then flip! 🗣️"),
      h("div", { class: "face back" }, w.word)));
  const area = h("div", {});
  const grade = (ok: boolean) => {
    record(run, w, ok);
    if (ok) { celebrate(); setTimeout(() => question(run), 1000); }
    else question(run);
  };
  const flip = () => {
    card.classList.add("flipped");
    area.replaceChildren(h("div", { class: "row", style: "flex-wrap:nowrap" },
      h("button", { class: "btn block", style: "flex:1", onclick: () => grade(false) }, "✗ Missed it"),
      h("button", { class: "btn green block", style: "flex:1", onclick: () => grade(true) }, "✓ Got it")));
  };
  card.addEventListener("click", flip);
  area.append(h("button", { class: "btn navy block", onclick: flip }, "FLIP 🔄"));
  shell(run, w, [card, area]);
}

// ---------- Summary ----------
function summary(run: Run) {
  const firstTry = new Set<string>();
  const seen = new Set<string>();
  for (const r of run.session.results) {
    if (!seen.has(r.id) && r.correct) firstTry.add(r.id);
    seen.add(r.id);
  }
  const missed = run.session.missed.map((id) => WORDS_BY_ID.get(id)!);
  if (!missed.length) confetti(80);
  mount(
    h("div", { class: "center" },
      h("div", { style: "font-size:64px;margin-top:20px" }, missed.length ? "🐝" : "🏆"),
      h("h1", {}, missed.length ? "Session done!" : "Perfect session!"),
      h("div", { class: "big-score" }, `${firstTry.size}/${seen.size}`),
      h("p", { class: "muted" }, "right on the first try")),
    missed.length
      ? h("div", {}, h("h2", {}, "Words to work on"),
          h("div", { class: "list" }, ...missed.map((w) =>
            h("button", { class: "word-row", onclick: () => sayWord(w) }, h("span", {}, `🔊 ${w.word}`), h("span", { class: "badge" }, "trouble")))))
      : null,
    h("div", { style: "display:grid;gap:14px;margin-top:22px" },
      missed.length ? h("button", { class: "btn block", onclick: () => practiceIds(run.mode, missed.map((w) => w.id)) }, "🔁 PRACTICE MY MISSES") : null,
      h("button", { class: "btn navy block", onclick: () => start(run.mode, {}) }, "KEEP GOING ▶"),
      h("button", { class: "btn white block", onclick: home }, "HOME")),
  );
}

function practiceIds(mode: Mode, ids: string[]) {
  question({ session: new Session(ids), mode, streak: 0, correct: 0 });
}

// ---------- Progress ----------
function progressScreen() {
  const trouble = listWords().filter((w) => progress[w.id]?.state === "trouble")
    .sort((a, b) => progress[b.id].misses - progress[a.id].misses);
  mount(
    h("div", { class: "topbar" }, h("button", { class: "link", onclick: home }, "← Home"), h("span", {}, list() === "es" ? "📊 Progress · Español" : "📊 Progress · English")),
    ...LEVELS[list()].map((l) => {
      const c = counts([l]);
      return h("div", { class: "card", style: "margin-top:14px" },
        h("div", { class: "row between" }, h("b", {}, `🐝 ${LEVEL_NAMES[list()][l]}`), h("span", { class: "muted" }, `${c.known} known · ${c.trouble} trouble · ${c.fresh} new`)),
        h("div", { class: "levelbar" },
          h("i", { class: "k", style: `width:${(c.known / c.total) * 100}%` }),
          h("i", { class: "t", style: `width:${(c.trouble / c.total) * 100}%` })));
    }),
    h("h2", {}, `Trouble words (${trouble.length})`),
    trouble.length
      ? h("div", { class: "list" }, ...trouble.map((w) =>
          h("button", { class: "word-row", onclick: () => sayWord(w) },
            h("span", {}, `🔊 ${w.word}`),
            h("span", { class: "badge" }, `missed ${progress[w.id].misses}× · ${progress[w.id].streak}/3`))))
      : h("p", { class: "muted" }, "None yet. Nice! 🎉"),
  );
}

// ---------- Settings ----------
function settingsScreen() {
  const es = list() === "es";
  const voices = getVoices(list());
  const current = es ? settings.esVoiceURI : settings.voiceURI;
  const voiceSel = h("select", {
    onchange: (e: Event) => {
      const v = (e.target as HTMLSelectElement).value || null;
      updateSettings(es ? { esVoiceURI: v } : { voiceURI: v });
    },
  }, h("option", { value: "" }, "Automatic"),
    ...voices.map((v) => h("option", { value: v.voiceURI, selected: v.voiceURI === current }, `${v.name} (${v.lang})`)));
  const rateLabel = h("span", {}, `${settings.rate.toFixed(2)}×`);
  const listName = es ? "Español" : "English";
  mount(
    h("div", { class: "topbar" }, h("button", { class: "link", onclick: home }, "← Home"), h("span", {}, `⚙️ Settings · ${listName}`)),
    h("label", { class: "field" }, `🗓️ ${listName} bee date`,
      h("input", {
        type: "date", value: beeDate(),
        onchange: (e: Event) => {
          const v = (e.target as HTMLInputElement).value;
          if (v) updateSettings(es ? { esBeeDate: v } : { beeDate: v });
        },
      })),
    h("label", { class: "field" }, `🗣️ ${listName} voice`, voiceSel),
    voices.length ? null : h("p", { class: "muted" }, es
      ? "No Spanish voice found on this device. On iPad: Settings → Accessibility → Spoken Content → Voices → Spanish."
      : "No English voice found on this device."),
    h("label", { class: "field" }, h("span", {}, "🐢 Speed ", rateLabel),
      h("input", {
        type: "range", min: 0.6, max: 1.2, step: 0.05, value: settings.rate,
        oninput: (e: Event) => { const r = Number((e.target as HTMLInputElement).value); updateSettings({ rate: r }); rateLabel.textContent = `${r.toFixed(2)}×`; },
      })),
    h("button", {
      class: "btn navy block",
      onclick: () => es
        ? speak("mariposa. Una mariposa se posó en la flor.", { lang: "es" })
        : speak("rendezvous. The friends planned a rendezvous at the park."),
    }, "🔊 TEST VOICE"),
    h("div", { style: "height:30px" }),
    h("button", {
      class: "btn white block",
      onclick: () => {
        if (!confirm(`Erase all ${listName} progress on this device?`)) return;
        for (const w of listWords()) delete progress[w.id];
        saveProgress(progress);
        localStorage.removeItem(todayStorageKey(list()));
        toast("Progress reset");
        home();
      },
    }, `🗑️ RESET ${listName.toUpperCase()} PROGRESS`),
  );
}

// ---------- Boot ----------
if (!isSpeechSupported()) {
  mount(h("div", { class: "center", style: "margin-top:20vh" },
    h("div", { style: "font-size:70px" }, "🔇"),
    h("h1", {}, "No voice available"),
    h("p", {}, "This browser can't read words aloud. Try Safari or Chrome on a phone, tablet or computer.")));
} else {
  initVoices();
  home();
}
