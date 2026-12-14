// Builds src/data/words.json from data/level{1,2,3}.txt, src/data/words-es.json from data/es/level{1..4}.txt,
// and src/data/words-es2027.json from data/es2027/words.txt
// Line format: word|partOfSpeech|origin|definition|sentence[|sayAs] (or word|definition|sentence for es2027)
import { readFileSync, writeFileSync } from "node:fs";

const ALTERNATES = {
  fertilizer: ["fertiliser"],
  materialize: ["materialise"],
  odorant: ["odourant"],
  glycerin: ["glycerine"],
  brazier: ["brasier"],
  kerosene: ["kerosine"],
};

const norm = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim().replace(/\s+/g, " ");

const RULES = [
  [/([bcdfgklmnprstz])\1/, "$1"],
  [/([aeiou])([bcdfglmnprtz])([aeiouy])/, "$1$2$2$3"],
  [/ie/, "ei"],
  [/ei/, "ie"],
  [/ph/, "f"],
  [/ck/, "k"],
  [/tion$/, "sion"],
  [/sion$/, "tion"],
  [/ible$/, "able"],
  [/able$/, "ible"],
  [/ence$/, "ance"],
  [/ance$/, "ence"],
  [/ent$/, "ant"],
  [/ant$/, "ent"],
  [/ous$/, "us"],
  [/ous(ly)?$/, "ious$1"],
  [/er$/, "or"],
  [/or$/, "er"],
  [/ar$/, "er"],
  [/y$/, "ey"],
  [/le$/, "el"],
  [/e$/, ""],
  [/([^e])$/, "$1e"],
  [/c([ei])/, "s$1"],
  [/s([ei])/, "c$1"],
  [/([aeiou])\1/, "$1"], [/c([aou])/, "k$1"],
  [/k/, "c"],
  [/^kn/, "n"],
  [/wh/, "w"],
  [/gh/, "g"],
  [/ch/, "sh"],
  [/sh/, "ch"],
  [/ou/, "ow"],
  [/ai/, "ay"],
  [/ee/, "ea"],
  [/ea/, "ee"],
  [/oo/, "u"],
  [/qu/, "kw"],
  [/x/, "ks"],
  [/z/, "s"],
  [/([^aeiou])i([^aeiou])/, "$1e$2"],
  [/([^aeiou])e([^aeiou])/, "$1i$2"],
  [/([^aeiou])a([^aeiou])/, "$1e$2"],
  [/([^aeiou])o([^aeiou])/, "$1u$2"],
  [/([^aeiou])u([^aeiou])/, "$1o$2"],
  [/-/, ""],
  [/ /, ""],
];

function hash(s) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return h >>> 0;
}

function traps(word, alternates) {
  const lower = word.toLowerCase();
  const valid = new Set([word, ...alternates].map(norm));
  const cands = [];
  const add = (c) => {
    if (c && Math.abs(c.length - word.length) <= 2 && c.length > 1 && !valid.has(norm(c)) && !cands.some((x) => norm(x) === norm(c))) cands.push(c);
  };
  for (const [re, rep] of RULES) add(lower.replace(re, rep));
  const ruleCount = cands.length;
  const swaps = { a: "e", e: "i", i: "e", o: "u", u: "o", y: "i" };
  for (let i = 1; i < lower.length; i++) {
    const ch = lower[i];
    if (swaps[ch]) add(lower.slice(0, i) + swaps[ch] + lower.slice(i + 1));
    else if (/[lrtnspcmfgd]/.test(ch) && /[aeiou]/.test(lower[i - 1]) && /[aeiouy]/.test(lower[i + 1] ?? "")) add(lower.slice(0, i) + ch + lower.slice(i));
  }
  if (cands.length < 3) for (const [re, rep] of RULES) for (const c of [...cands]) add(c.replace(re, rep));
  const h = hash(word);
  const first = cands.slice(0, Math.max(3, Math.min(ruleCount, 12)));
  const picked = [];
  for (let i = 0; picked.length < 3 && i < first.length * 3; i++) {
    const c = first[(h + i * 7) % first.length];
    if (!picked.includes(c)) picked.push(c);
  }
  for (const c of cands) if (picked.length < 3 && !picked.includes(c)) picked.push(c);
  if (picked.length < 3) throw new Error(`not enough traps for ${word}`);
  const cap = word[0] !== word[0].toLowerCase();
  return picked.map((t) => (cap ? t[0].toUpperCase() + t.slice(1) : t));
}

const ES_RULES = [
  [/á/, "a"], [/é/, "e"], [/í/, "i"], [/ó/, "o"], [/ú/, "u"], [/ü/, "u"], [/ñ/, "n"],
  [/b/, "v"], [/v/, "b"],
  [/ll/, "y"], [/y/, "ll"],
  [/c([ei])/, "s$1"], [/s([ei])/, "c$1"], [/z/, "s"], [/s([aou])/, "z$1"], [/c([ei])/, "z$1"],
  [/^h/, ""], [/^([aeiou])/, "h$1"], [/([aeiou])h/, "$1"],
  [/g([ei])/, "j$1"], [/j([ei])/, "g$1"],
  [/rr/, "r"], [/([aeiou])r([aeiou])/, "$1rr$2"],
  [/qu/, "k"], [/k/, "qu"], [/x/, "s"], [/cc/, "c"], [/güe/, "gue"], [/gue/, "güe"],
  [/mb/, "nb"], [/mp/, "np"], [/nv/, "mv"],
  [/([aeiou])\1/, "$1"], [/c([aou])/, "k$1"], [/([aeiou])l([aeiou])/, "$1ll$2"], [/([aeiou])s([aeiou])/, "$1ss$2"],
  [/([aeiou])n([aeiou])/, "$1nn$2"], [/([^aeiou])e([^aeiou])/, "$1i$2"], [/([^aeiou])o([^aeiou])/, "$1u$2"],
];
const ACCENT = { a: "á", e: "é", i: "í", o: "ó", u: "ú" };
const strict = (s) => s.normalize("NFC").toLowerCase().trim().replace(/\s+/g, " ");

function esTraps(word) {
  const lower = word.toLowerCase();
  const cands = [];
  const add = (c) => {
    if (c && c.length > 1 && c !== lower && !cands.includes(c)) cands.push(c);
  };
  for (const [re, rep] of ES_RULES) add(lower.replace(re, rep));
  const hasAccent = /[áéíóú]/.test(lower);
  const vowels = [...lower].map((ch, i) => (ACCENT[ch] ? i : -1)).filter((i) => i >= 0);
  for (const i of vowels.slice(-3)) {
    const plain = lower.normalize("NFD").replace(/\p{M}/gu, "");
    const withAccent = (hasAccent ? plain : lower).slice(0, i) + ACCENT[lower[i]] + (hasAccent ? plain : lower).slice(i + 1);
    add(withAccent);
  }
  const h = hash(word);
  const ordered = cands.map((c, i) => [c, (h + i * 2654435761) >>> 0]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
  if (hasAccent) {
    const noAccent = lower.normalize("NFD").replace(/[\u0301]/g, "").normalize("NFC");
    ordered.splice(ordered.indexOf(noAccent), 1);
    ordered.unshift(noAccent);
  }
  const swaps = { a: "e", e: "i", i: "e", o: "u", u: "o" };
  for (let i = 0; ordered.length < 3 && i < lower.length; i++) {
    const ch = lower[i];
    const c = swaps[ch] ? lower.slice(0, i) + swaps[ch] + lower.slice(i + 1) : /[bcdfglmnprstz]/.test(ch) ? lower.slice(0, i) + ch + lower.slice(i) : "";
    if (c && c !== lower && !ordered.includes(c)) ordered.push(c);
  }
  const picked = ordered.slice(0, 3);
  if (picked.length < 3) throw new Error(`not enough traps for ${word}`);
  const cap = word[0] !== word[0].toLowerCase();
  return picked.map((t) => (cap ? t[0].toUpperCase() + t.slice(1) : t));
}

const esOut = [];
for (const level of [1, 2, 3, 4]) {
  const lines = readFileSync(`data/es/level${level}.txt`, "utf8").split("\n").filter((l) => l.trim());
  for (const line of lines) {
    const [word, partOfSpeech, origin, definition, sentence, sayAs] = line.split("|").map((s) => s.trim());
    esOut.push({
      id: `es-${level}-${norm(word).replace(/[^a-z]+/g, "-")}${/ñ/.test(word) ? "-n" : ""}`,
      word: word.normalize("NFC"),
      lang: "es",
      level,
      alternates: [],
      sayAs: sayAs || null,
      partOfSpeech,
      definition,
      sentence,
      origin,
      traps: esTraps(word),
    });
  }
}
writeFileSync("src/data/words-es.json", JSON.stringify(esOut, null, 1) + "\n");
console.log(`wrote ${esOut.length} Spanish words`);

const es2027Out = [];
const es2027Ids = new Set();
const es2027Lines = readFileSync("data/es2027/words.txt", "utf8").split("\n").filter((l) => l.trim());
for (const line of es2027Lines) {
  const [word, definition, sentence, sayAs] = line.split("|").map((s) => s.trim());
  const baseId = `es2027-${norm(word).replace(/[^a-z]+/g, "-")}${/ñ/.test(word) ? "-n" : ""}`;
  let id = baseId;
  let n = 2;
  while (es2027Ids.has(id)) id = `${baseId}-${n++}`;
  es2027Ids.add(id);
  es2027Out.push({
    id,
    word: word.normalize("NFC"),
    lang: "es",
    level: 1,
    alternates: [],
    sayAs: sayAs || null,
    partOfSpeech: "",
    definition,
    sentence,
    origin: "",
    traps: esTraps(word),
  });
}
writeFileSync("src/data/words-es2027.json", JSON.stringify(es2027Out, null, 1) + "\n");
console.log(`wrote ${es2027Out.length} Spanish 2027 words`);

const out = [];
for (const level of [1, 2, 3]) {
  const lines = readFileSync(`data/level${level}.txt`, "utf8").split("\n").filter((l) => l.trim());
  for (const line of lines) {
    const [word, partOfSpeech, origin, definition, sentence, sayAs] = line.split("|").map((s) => s.trim());
    const alternates = ALTERNATES[word] ?? [];
    out.push({
      id: norm(word).replace(/[^a-z]+/g, "-"),
      word,
      level,
      alternates,
      sayAs: sayAs || null,
      partOfSpeech,
      definition,
      sentence,
      origin,
      traps: traps(word, alternates),
    });
  }
}
writeFileSync("src/data/words.json", JSON.stringify(out, null, 1) + "\n");
console.log(`wrote ${out.length} words`);
