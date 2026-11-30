import type { Lang } from "../data/types";
import { BACKSPACE } from "../logic/typing";
import { h } from "./dom";

const ROWS: Record<Lang, string[][]> = {
  en: [
    [..."qwertyuiop"],
    [..."asdfghjkl"],
    [..."zxcvbnm", BACKSPACE],
    ["-", " "],
  ],
  es: [
    [..."qwertyuiop"],
    [..."asdfghjklñ"],
    [..."zxcvbnm", BACKSPACE],
    [..."áéíóúü"],
    ["-", " "],
  ],
};

const LABELS: Record<string, string> = { [BACKSPACE]: "⌫", " ": "space", "-": "-" };

export function createKeyboard(lang: Lang, onKey: (key: string) => void): HTMLElement {
  const press = (key: string, el: HTMLElement) => (e: Event) => {
    e.preventDefault();
    el.classList.remove("pressed");
    void el.offsetWidth;
    el.classList.add("pressed");
    setTimeout(() => el.classList.remove("pressed"), 180);
    onKey(key);
  };
  return h("div", { class: "keyboard", role: "group", "aria-label": "Letter keyboard" },
    ...ROWS[lang].map((row) =>
      h("div", { class: "kb-row" }, ...row.map((key) => {
        const cls = key === BACKSPACE ? "kb-key wide" : key === " " ? "kb-key space" : key === "-" ? "kb-key wide" : "kb-key";
        const el = h("button", { class: cls, type: "button", "aria-label": key === BACKSPACE ? "Delete" : key === " " ? "Space" : key }, LABELS[key] ?? key);
        el.addEventListener("pointerdown", press(key, el));
        el.addEventListener("click", (e) => { if ((e as PointerEvent).pointerType === "") press(key, el)(e); });
        return el;
      }))));
}
