import type { WordEntry } from "./data/types";

let voices: SpeechSynthesisVoice[] = [];
let voiceURI: string | null = null;
let baseRate = 0.9;
let onSpeaking: (on: boolean) => void = () => {};

export const isSpeechSupported = () => typeof window !== "undefined" && "speechSynthesis" in window;

export function initVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!isSpeechSupported()) return Promise.resolve([]);
  return new Promise((resolve) => {
    const done = () => {
      voices = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("en"));
      resolve(voices);
    };
    if (speechSynthesis.getVoices().length) return done();
    speechSynthesis.addEventListener("voiceschanged", done, { once: true });
    setTimeout(done, 1500);
  });
}

export const getVoices = () => voices;

export function configureSpeech(opts: { voiceURI: string | null; rate: number }) {
  voiceURI = opts.voiceURI;
  baseRate = opts.rate;
}

export const setSpeakingListener = (fn: (on: boolean) => void) => (onSpeaking = fn);

function pickVoice(): SpeechSynthesisVoice | undefined {
  return (
    voices.find((v) => v.voiceURI === voiceURI) ??
    voices.find((v) => v.lang === "en-US" && v.localService) ??
    voices.find((v) => v.lang === "en-US") ??
    voices[0]
  );
}

export function speak(text: string, opts: { rate?: number } = {}): Promise<void> {
  if (!isSpeechSupported()) return Promise.resolve();
  speechSynthesis.cancel();
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    const v = pickVoice();
    if (v) u.voice = v;
    u.lang = v?.lang ?? "en-US";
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

export const sayWord = (e: WordEntry, slow = false) => speak(e.sayAs ?? e.word, { rate: baseRate * (slow ? 0.7 : 1) });
