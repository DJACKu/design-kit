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
    const body = m[2].replace(/\/\*[\s\S]*?\*\//g, "");
    for (const d of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) vars[d[1]] = d[2].trim();
    if (!Object.keys(vars).length) continue;
    // Sélecteur : dernière ligne, plus les lignes précédentes terminées par une virgule (sélecteurs multiples).
    const lines = m[1].replace(/\/\*[\s\S]*?\*\//g, "").split("\n").map((l) => l.trim()).filter(Boolean);
    let i = lines.length - 1;
    while (i > 0 && lines[i - 1].endsWith(",")) i--;
    out.push({ selector: lines.slice(i).join(" "), vars });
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

  // Surfaces translucides : composées sur --bg-canvas, comme le navigateur les affiche.
  const canvas = get("--bg-canvas");
  const surfaces = SURFACES.map((k) => [k, get(k)]).filter(([, c]) => c).map(([k, c]) => {
    if (c.alpha === 1) return [k, c];
    if (k !== "--bg-canvas" && canvas && canvas.alpha === 1) return [k, { ...c, lin: over(clip(c.lin), c.alpha, clip(canvas.lin)), alpha: 1 }];
    return [k, null];
  }).filter(([, c]) => c);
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

  // Texte posé sur un aplat : --text-on-accent sur l'accent (ou sur --accent-fill si le projet sépare
  // l'accent « texte » de l'accent « aplat »), et chaque --text-on-<x> sur son aplat --accent-<x> / --<x>-solid / --<x>.
  const onAcc = get("--text-on-accent");
  const accBgKeys = vars["--accent-fill"] ? ["--accent-fill"] : ["--accent-solid", "--accent-hover"];
  const accBgs = accBgKeys.map((k) => [k, get(k)]).filter(([, c]) => c);
  if (onAcc && accBgs.length) row("--text-on-accent", onAcc, 4.5, accBgs.map(([k, c]) => [k.replace("--", "--bg-"), c]));
  for (const k of Object.keys(vars).filter((x) => /^--text-on-[\w-]+$/.test(x) && x !== "--text-on-accent")) {
    const name = k.slice("--text-on-".length);
    const bgKey = [`--accent-${name}`, `--${name}-solid`, `--${name}`].find((b) => get(b));
    const fg = get(k);
    if (bgKey && fg) row(k, fg, 4.5, [[bgKey.replace("--", "--bg-"), get(bgKey)]]);
  }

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

/** Clé de thème d'un sélecteur, ou null pour le thème de base. */
function themeKey(sel, darkSelectors) {
  if (darkSelectors && darkSelectors.some((d) => sel.includes(d))) return "dark";
  const m = sel.match(/data-theme\s*=\s*["']?([\w-]+)/);
  if (m) return m[1];
  if (/prefers-color-scheme:\s*dark/.test(sel) || /(^|[\s,])\.dark\b/.test(sel)) return "dark";
  if (/prefers-color-scheme:\s*light/.test(sel) || /(^|[\s,])\.light\b/.test(sel)) return "light";
  return null;
}

/** Tous les thèmes d'un texte : la base, puis chaque thème (base + surcharges). Valeurs résolues. */
export function themes(text, darkSelectors) {
  const all = extractBlocks(text);
  const base = Object.assign({}, ...all.filter((b) => !themeKey(b.selector, darkSelectors)).map((b) => b.vars));
  const keys = [...new Set(all.map((b) => themeKey(b.selector, darkSelectors)).filter(Boolean))];
  const label = (vars) => { const c = parseColor(resolveVars(vars)["--bg-canvas"] || ""); return c ? (c.lch[0] < 0.5 ? "sombre" : "clair") : "?"; };
  const out = [{ key: "base", name: `Base (${label(base)})`, vars: resolveVars(base) }];
  for (const k of keys) {
    const merged = { ...base, ...Object.assign({}, ...all.filter((b) => themeKey(b.selector, darkSelectors) === k).map((b) => b.vars)) };
    out.push({ key: k, name: `Thème « ${k} » (${label(merged)})`, vars: resolveVars(merged) });
  }
  return out;
}

/** Compatibilité : base et premier thème alternatif. */
export function lightDark(text, darkSelectors) {
  const t = themes(text, darkSelectors);
  return { light: t[0].vars, dark: t[1] ? t[1].vars : null };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const file = process.argv[2];
  if (!file) {
    console.error('Usage : node contrast.mjs <DESIGN.md | fichier.css> [--dark-selector ".dark"]');
    process.exit(2);
  }
  const dsIdx = process.argv.indexOf("--dark-selector");
  const all = themes(readFileSync(file, "utf8"), dsIdx > -1 ? [process.argv[dsIdx + 1]] : undefined);
  let failures = 0;
  for (const t of all) failures += checkTokens(t.name, t.vars);
  if (all.length === 1) console.log("\n(Un seul thème trouvé.)");
  console.log(failures ? `\n${failures} échec(s).` : "\nTout passe.");
  process.exit(failures ? 1 : 0);
}
