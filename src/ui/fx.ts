const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const COLORS = ["#ff5d8f", "#2b2350", "#ff8a3d", "#ffffff", "#ffd84d"];

export function confetti(n = 40) {
  if (reduced()) return;
  for (let i = 0; i < n; i++) {
    const c = document.createElement("i");
    c.className = "confetti";
    c.style.left = `${Math.random() * 100}vw`;
    c.style.background = COLORS[i % COLORS.length];
    c.style.animationDuration = `${1.4 + Math.random() * 1.4}s`;
    c.style.animationDelay = `${Math.random() * 0.25}s`;
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 3200);
  }
}

export function toast(text: string) {
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = text;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 1400);
}

export function shake(el: HTMLElement) {
  el.classList.remove("shake");
  void el.offsetWidth;
  el.classList.add("shake");
}

const CHEERS = ["Nailed it!", "Bee-autiful!", "Perfect!", "You got it!", "Sweet as honey!", "Buzzing!"];
export const cheer = () => `🎉 ${CHEERS[Math.floor(Math.random() * CHEERS.length)]}`;
