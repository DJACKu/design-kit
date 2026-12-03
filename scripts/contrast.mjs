#!/usr/bin/env node
// Vérifie les tokens couleur d'un DESIGN.md (ou d'un fichier CSS) :
// contrastes WCAG sur les 4 surfaces, gamut sRGB, écart de teinte entre rôles.
// Usage : node contrast.mjs <DESIGN.md | fichier.css> [--dark-selector ".dark"]
// Aucune dépendance. Accepte oklch(), #hex, rgb()/rgba().

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseColor, clip, over, ratio, hueDelta } from "./lib/color.mjs";

export const SURFACES = ["--bg-canvas", "--bg-surface", "--bg-surface-subtle", "--bg-surface-elevated"];
const TEXTS = ["--text-primary", "--text-secondary", "--text-muted", "--accent-solid", "--status-success", "--status-warning", "--status-danger"];
const ROLES = ["--accent-solid", "--status-success", "--status-warning", "--status-danger"];

/** Extrait les blocs `sélecteur { --var: valeur; }` d'un texte CSS ou Markdown. */
export function extractBlocks(text) {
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

/** Remplace les alias `var(--x)` (et `var(--x, repli)`) par leur valeur, récursivement. */
export function resolveVars(vars) {
  const out = {};
  const resolve = (v, depth) => {
    if (depth > 10) return v;
    return v.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\))?[^()]*))?\)/g, (m, name, fallback) => {
      if (vars[name] !== undefined) return resolve(vars[name], depth + 1);
      return fallback !== undefined ? resolve(fallback.trim(), depth + 1) : m;
    });
  };
  for (const [k, v] of Object.entries(vars)) out[k] = resolve(v, 0);
  return out;
}

const CORE = [...SURFACES, ...TEXTS, "--text-on-accent", "--accent-hover", "--accent-subtle", "--border-control"];

/** Vérifie un jeu de tokens. Renvoie le nombre d'échecs ; écrit le détail via log. */
export function checkTokens(name, rawVars, log = console.log) {
  let failures = 0;
  const vars = resolveVars(rawVars);
  log(`\n=== ${name} ===`);
  const get = (k) => (vars[k] ? parseColor(vars[k]) : null);
  const missing = [...SURFACES, ...TEXTS, "--text-on-accent", "--accent-hover", "--accent-subtle", "--border-control"].filter((k) => !vars[k]);
  if (missing.length) log(`Tokens absents : ${missing.join(", ")}`);

  for (const [k, v] of Object.entries(vars)) {
    if (!/^--(bg|text|border|accent|status)-/.test(k) || parseColor(v)) continue;
    if (CORE.includes(k)) { log(`NON VÉRIFIABLE : ${k}: ${v} — valeur non littérale, contraste inconnu`); failures++; }
    else log(`Non analysé (valeur non littérale) : ${k}: ${v}`);
  }

  for (const k of Object.keys(vars)) {
    const c = get(k);
    if (c && !c.inGamut) { log(`HORS GAMUT sRGB : ${k} — baisser la chroma`); failures++; }
  }

  const surfaces = SURFACES.map((k) => [k, get(k)]).filter(([, c]) => c && c.alpha === 1);
  const row = (label, color, min, bgs) => {
    const res = bgs.map(([bk, bg]) => {
      const fg = color.alpha < 1 ? over(clip(color.lin), color.alpha, clip(bg.lin)) : clip(color.lin);
      const r = ratio(fg, clip(bg.lin));
      if (r < min) failures++;
      return `${bk.replace("--bg-", "")} ${r.toFixed(2)}${r < min ? " ✗" : ""}`;
    });
    log(`${label.padEnd(18)} (min ${min}) : ${res.join(" | ")}`);
  };

  for (const k of TEXTS) { const c = get(k); if (c) row(k, c, 4.5, surfaces); }
  // Rôles de texte propres au projet (ex. --highlight-text, --premium-text) : même seuil.
  for (const k of Object.keys(vars).filter((x) => /^--[\w-]+-text$/.test(x) && !TEXTS.includes(x))) { const c = get(k); if (c) row(k, c, 4.5, surfaces); }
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
    log(`${"accent / subtle".padEnd(18)} (min 4.5) : ${res.join(" | ")}`);
  }

  const hues = ROLES.map((k) => [k, get(k)]).filter(([, c]) => c && c.lch[1] > 0.03);
  for (let i = 0; i < hues.length; i++)
    for (let j = i + 1; j < hues.length; j++) {
      const d = Math.abs(hueDelta(hues[i][1].lch[2], hues[j][1].lch[2]));
      if (d < 30) { log(`Teintes trop proches : ${hues[i][0]} / ${hues[j][0]} = ${d.toFixed(0)}° (min 30°)`); failures++; }
    }
  return failures;
}

/** Sépare les variables light et dark d'un texte. */
export function lightDark(text, darkSelectors = [".dark", '[data-theme="dark"]', "[data-theme='dark']", "prefers-color-scheme: dark"]) {
  const all = extractBlocks(text);
  const isDark = (sel) => darkSelectors.some((d) => sel.includes(d));
  const light = Object.assign({}, ...all.filter((b) => !isDark(b.selector)).map((b) => b.vars));
  const darkOnly = Object.assign({}, ...all.filter((b) => isDark(b.selector)).map((b) => b.vars));
  return { light: resolveVars(light), dark: Object.keys(darkOnly).length ? resolveVars({ ...light, ...darkOnly }) : null };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const file = process.argv[2];
  if (!file) {
    console.error('Usage : node contrast.mjs <DESIGN.md | fichier.css> [--dark-selector ".dark"]');
    process.exit(2);
  }
  const dsIdx = process.argv.indexOf("--dark-selector");
  const { light, dark } = lightDark(readFileSync(file, "utf8"), dsIdx > -1 ? [process.argv[dsIdx + 1]] : undefined);
  let failures = checkTokens("Light", light);
  if (dark) failures += checkTokens("Dark", dark);
  else console.log("\n(Aucun bloc dark mode trouvé.)");
  console.log(failures ? `\n${failures} échec(s).` : "\nTout passe.");
  process.exit(failures ? 1 : 0);
}
