import type { Lang, WordEntry } from "./data/types";

let voices: SpeechSynthesisVoice[] = [];
let voiceURIs: Record<Lang, string | null> = { en: null, es: null };
let baseRate = 0.9;
let onSpeaking: (on: boolean) => void = () => {};

export const isSpeechSupported = () => typeof window !== "undefined" && "speechSynthesis" in window;

export function initVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!isSpeechSupported()) return Promise.resolve([]);
  return new Promise((resolve) => {
    const done = () => {
      voices = speechSynthesis.getVoices();
      resolve(voices);
    };
    if (speechSynthesis.getVoices().length) return done();
    speechSynthesis.addEventListener("voiceschanged", done, { once: true });
    setTimeout(done, 1500);
  });
}

export const getVoices = (lang: Lang) => voices.filter((v) => v.lang.toLowerCase().startsWith(lang));

export function configureSpeech(opts: { voiceURI: string | null; esVoiceURI: string | null; rate: number }) {
  voiceURIs = { en: opts.voiceURI, es: opts.esVoiceURI };
  baseRate = opts.rate;
}

export const setSpeakingListener = (fn: (on: boolean) => void) => (onSpeaking = fn);

const PREFERRED: Record<Lang, string[]> = { en: ["en-US"], es: ["es-MX", "es-US", "es-ES"] };

function pickVoice(lang: Lang): SpeechSynthesisVoice | undefined {
  const pool = getVoices(lang);
  const chosen = pool.find((v) => v.voiceURI === voiceURIs[lang]);
  if (chosen) return chosen;
  for (const tag of PREFERRED[lang]) {
    const v = pool.find((x) => x.lang === tag && x.localService) ?? pool.find((x) => x.lang === tag);
    if (v) return v;
  }
  return pool[0];
}

export function speak(text: string, opts: { rate?: number; lang?: Lang } = {}): Promise<void> {
  if (!isSpeechSupported()) return Promise.resolve();
  const lang = opts.lang ?? "en";
  speechSynthesis.cancel();
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    const v = pickVoice(lang);
    if (v) u.voice = v;
    u.lang = v?.lang ?? (lang === "es" ? "es-MX" : "en-US");
    u.rate = opts.rate ?? baseRate;
    const end = () => {
      onSpeaking(false);
      resolve();
    };
    u.onstart = () => onSpeaking(true);
    u.onend = end;
    u.onerror = end;
    speechSynthesis.speak(u);
  });
}

export const sayWord = (e: WordEntry, slow = false) =>
  speak(e.sayAs ?? e.word, { rate: baseRate * (slow ? 0.7 : 1), lang: e.lang });
