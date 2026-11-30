type Child = Node | string | null | undefined | false;

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Record<string, unknown> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v as EventListener);
    else if (k === "class") el.className = String(v);
    else if (k === "style") el.setAttribute("style", String(v));
    else if (k in el && k !== "list") (el as any)[k] = v;
    else el.setAttribute(k, String(v));
  }
  for (const c of children) if (c !== null && c !== undefined && c !== false) el.append(c);
  return el;
}

let keyHandler: ((e: KeyboardEvent) => void) | null = null;
window.addEventListener("keydown", (e) => keyHandler?.(e));
export const setKeyHandler = (fn: ((e: KeyboardEvent) => void) | null) => (keyHandler = fn);

export function mount(...nodes: (Node | null)[]) {
  keyHandler = null;
  const app = document.getElementById("app")!;
  app.replaceChildren(h("div", { class: "screen" }, ...nodes.filter((n): n is Node => n !== null)));
  window.scrollTo(0, 0);
}
