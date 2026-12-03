#!/usr/bin/env node
// Vérifie les tokens couleur d'un DESIGN.md (ou d'un fichier CSS) :
// contrastes WCAG sur les 4 surfaces, gamut sRGB, écart de teinte entre rôles.
// Usage : node contrast.mjs <DESIGN.md | fichier.css> [--dark-selector ".dark"]
// Aucune dépendance. Accepte oklch(), #hex, rgb()/rgba().

import { readFileSync } from "node:fs";

const file = process.argv[2];
if (!file) {
  console.error('Usage : node contrast.mjs <DESIGN.md | fichier.css> [--dark-selector ".dark"]');
  process.exit(2);
}
const dsIdx = process.argv.indexOf("--dark-selector");
const darkSelectors = dsIdx > -1 ? [process.argv[dsIdx + 1]] : [".dark", '[data-theme="dark"]', "[data-theme='dark']", "prefers-color-scheme: dark"];
const src = readFileSync(file, "utf8");

// ---------- Couleur ----------
const toLin = (x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
const toEnc = (x) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);

function oklchToLin(L, C, H) {
  const h = (H * Math.PI) / 180, a = C * Math.cos(h), b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}
function linToOklch([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
}

function parseColor(raw) {
  const v = raw.trim().toLowerCase();
  let m = v.match(/^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?\s*(?:\/\s*([\d.]+)(%?))?\s*\)$/);
  if (m) {
    const L = m[2] ? +m[1] / 100 : +m[1];
    const alpha = m[5] === undefined ? 1 : m[6] ? +m[5] / 100 : +m[5];
    const lin = oklchToLin(L, +m[3], +m[4]);
    return { lin, alpha, lch: [L, +m[3], +m[4]], inGamut: lin.every((x) => x >= -0.0015 && x <= 1.0015) };
  }
  m = v.match(/^#([0-9a-f]{3,8})$/);
  if (m) {
    let h = m[1];
    if (h.length <= 4) h = [...h].map((c) => c + c).join("");
    const ch = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
    const alpha = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
    const lin = ch.map(toLin);
    return { lin, alpha, lch: linToOklch(lin), inGamut: true };
  }
  m = v.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+)(%?))?\s*\)$/);
  if (m) {
    const lin = [m[1], m[2], m[3]].map((x) => toLin(+x / 255));
    const alpha = m[4] === undefined ? 1 : m[5] ? +m[4] / 100 : +m[4];
    return { lin, alpha, lch: linToOklch(lin), inGamut: true };
  }
  return null; // var(), color-mix(), etc. : non géré
}

const clip = (c) => c.map((x) => Math.min(1, Math.max(0, x)));
const over = (fg, a, bg) => fg.map((f, i) => toLin(a * toEnc(f) + (1 - a) * toEnc(bg[i]))); // comme le navigateur
const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

// ---------- Extraction des blocs ----------
function blocks(text) {
  const out = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(text))) {
    const vars = {};
    for (const d of m[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) vars[d[1]] = d[2].replace(/\/\*.*?\*\//g, "").trim();
    if (Object.keys(vars).length) out.push({ selector: m[1].trim().split("\n").pop().trim(), vars });
  }
  return out;
}
const all = blocks(src);
const isDark = (sel) => darkSelectors.some((d) => sel.includes(d));
const light = Object.assign({}, ...all.filter((b) => !isDark(b.selector)).map((b) => b.vars));
const darkOnly = Object.assign({}, ...all.filter((b) => isDark(b.selector)).map((b) => b.vars));
const hasDark = Object.keys(darkOnly).length > 0;

// ---------- Vérifications ----------
const SURFACES = ["--bg-canvas", "--bg-surface", "--bg-surface-subtle", "--bg-surface-elevated"];
const TEXTS = ["--text-primary", "--text-secondary", "--text-muted", "--accent-solid", "--status-success", "--status-warning", "--status-danger"];
const ROLES = ["--accent-solid", "--status-success", "--status-warning", "--status-danger"];
let failures = 0;

function check(name, vars) {
  console.log(`\n=== ${name} ===`);
  const get = (k) => (vars[k] ? parseColor(vars[k]) : null);
  const missing = [...SURFACES, ...TEXTS, "--text-on-accent", "--accent-hover", "--accent-subtle", "--border-control"].filter((k) => !vars[k]);
  if (missing.length) console.log(`Tokens absents : ${missing.join(", ")}`);

  const unparsed = Object.entries(vars).filter(([k, v]) => /^--(bg|text|border|accent|status)-/.test(k) && !parseColor(v));
  for (const [k, v] of unparsed) console.log(`Non analysé (valeur non littérale) : ${k}: ${v}`);

  for (const [k] of Object.entries(vars)) {
    const c = get(k);
    if (c && !c.inGamut) { console.log(`HORS GAMUT sRGB : ${k} — baisser la chroma`); failures++; }
  }

  const surfaces = SURFACES.map((k) => [k, get(k)]).filter(([, c]) => c && c.alpha === 1);
  const row = (label, color, min, bgs) => {
    const res = bgs.map(([bk, bg]) => {
      const fg = color.alpha < 1 ? over(clip(color.lin), color.alpha, clip(bg.lin)) : clip(color.lin);
      const r = ratio(fg, clip(bg.lin));
      if (r < min) failures++;
      return `${bk.replace("--bg-", "")} ${r.toFixed(2)}${r < min ? " ✗" : ""}`;
    });
    console.log(`${label.padEnd(18)} (min ${min}) : ${res.join(" | ")}`);
  };

  for (const k of TEXTS) { const c = get(k); if (c) row(k, c, 4.5, surfaces); }
  const ctrl = get("--border-control");
  if (ctrl) row("--border-control", ctrl, 3, surfaces);

  const onAcc = get("--text-on-accent");
  const accBgs = ["--accent-solid", "--accent-hover"].map((k) => [k, get(k)]).filter(([, c]) => c);
  if (onAcc && accBgs.length) row("--text-on-accent", onAcc, 4.5, accBgs.map(([k, c]) => [k.replace("--", "--bg-"), c]));

  const sub = get("--accent-subtle"), acc = get("--accent-solid");
  if (sub && acc && surfaces.length) {
    const res = surfaces.map(([bk, bg]) => {
      const tinted = sub.alpha < 1 ? over(clip(sub.lin), sub.alpha, clip(bg.lin)) : clip(sub.lin);
      const r = ratio(clip(acc.lin), tinted);
      if (r < 4.5) failures++;
      return `${bk.replace("--bg-", "")} ${r.toFixed(2)}${r < 4.5 ? " ✗" : ""}`;
    });
    console.log(`${"accent / subtle".padEnd(18)} (min 4.5) : ${res.join(" | ")}`);
  }

  const hues = ROLES.map((k) => [k, get(k)]).filter(([, c]) => c && c.lch[1] > 0.03);
  for (let i = 0; i < hues.length; i++)
    for (let j = i + 1; j < hues.length; j++) {
      let d = Math.abs(hues[i][1].lch[2] - hues[j][1].lch[2]) % 360;
      d = Math.min(d, 360 - d);
      if (d < 30) { console.log(`Teintes trop proches : ${hues[i][0]} / ${hues[j][0]} = ${d.toFixed(0)}° (min 30°)`); failures++; }
    }
}

check("Light", light);
if (hasDark) check("Dark", { ...light, ...darkOnly });
else console.log("\n(Aucun bloc dark mode trouvé.)");

console.log(failures ? `\n${failures} échec(s).` : "\nTout passe.");
process.exit(failures ? 1 : 0);
