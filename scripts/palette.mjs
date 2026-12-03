#!/usr/bin/env node
// Design Kit — bibliothèque de palettes : règles apprises, analyse, suggestions,
// dérivation de tokens UI vérifiés, aperçu HTML. Aucune dépendance.
//
//   node palette.mjs rules    [--lib f.json ...] [--json]
//   node palette.mjs analyse  (--stops "#a,#b,..." | --design DESIGN.md) [--lib ...]
//   node palette.mjs suggest  [--brand "<couleur>"] [--n 3] [--lib ...] [--json]
//   node palette.mjs tokens   (--id <id> | --stops "#a,#b,...") [--brand "<couleur>"] [--lib ...]
//   node palette.mjs preview  --out apercu.html [--ids id1,id2,...] [--brand "<couleur>"] [--current DESIGN.md] [--lib ...]
//   node palette.mjs add      --lib f.json --name "Nom" --stops "#a,#b,..." [--effect type] [--tags a,b] [--source "..."]
//
// --lib peut être répété. La bibliothèque de départ (data/palettes.seed.json) est toujours chargée.

import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseColor, oklchToLin, linToOklch, inGamut, clip, over, ratio, hueDelta, fitGamut, fmt, r3, linToHex } from "./lib/color.mjs";
import { checkTokens, lightDark, themes } from "./contrast.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SEED = join(ROOT, "data", "palettes.seed.json");
const EFFECTS_CSS = join(ROOT, "assets", "effects.css");
const CSS_EFFECTS = ["hatching", "engraving", "crt-scanlines", "fluted-glass", "wave-lines", "flow-lines", "halftone", "ring-halftone", "led-matrix", "hex-dots", "diamond-dots", "triangle-dots", "film-grain", "mezzotint", "contour-bands"];
const CANVAS_FALLBACK = { digits: "led-matrix", ascii: "halftone", braille: "led-matrix", "pixel-dither": "film-grain", "bayer-dither": "mezzotint" };

// ---------- Arguments ----------
const [cmd, ...rest] = process.argv.slice(2);
const args = { lib: [] };
for (let i = 0; i < rest.length; i++) {
  const k = rest[i];
  if (!k.startsWith("--")) continue;
  const key = k.slice(2), val = rest[i + 1] && !rest[i + 1].startsWith("--") ? rest[++i] : true;
  if (key === "lib") args.lib.push(val); else args[key] = val;
}
const die = (msg) => { console.error(msg); process.exit(2); };

// ---------- Bibliothèque ----------
function loadLibrary() {
  const out = [];
  for (const [file, origin] of [[SEED, "seed"], ...args.lib.map((f) => [f, "user"])]) {
    if (!existsSync(file)) continue;
    const data = JSON.parse(readFileSync(file, "utf8"));
    for (const p of data.palettes || []) out.push({ ...p, origin });
  }
  return out;
}

const warmHue = (h) => h >= 20 && h <= 110;          // rouges orangés → jaunes
const coolHue = (h) => h >= 160 && h <= 300;         // verts bleutés → cyans → bleus → indigos

/** Profil d'une rampe de couleurs. */
function profile(stops) {
  const o = stops.map((s) => { const c = parseColor(s); if (!c) die(`Couleur illisible : ${s}`); return c.lch; });
  const L = o.map((x) => x[0]), C = o.map((x) => x[1]), H = o.map((x) => x[2]);
  const dL = L.slice(1).map((v, i) => v - L[i]);
  const shape = dL.every((d) => d > 0) ? "montante" : dL.every((d) => d < 0) ? "descendante" : "arche";
  const iDark = L.indexOf(Math.min(...L)), iLight = L.indexOf(Math.max(...L));
  const iAccent = C.indexOf(Math.max(...C));
  const chromatic = o.filter((x) => x[1] > 0.03).map((x) => x[2]);
  let span = 0;
  for (let i = 0; i < chromatic.length; i++) for (let j = i + 1; j < chromatic.length; j++) span = Math.max(span, Math.abs(hueDelta(chromatic[i], chromatic[j])));
  const family = chromatic.length < 2 && Math.max(...C) < 0.03 ? "neutre" : span <= 60 ? "analogue" : span >= 120 ? "opposition" : "intermédiaire";
  const ends = [o[0], o[o.length - 1]];
  const tempOpp = ends.every((e) => e[1] > 0.006) && ((warmHue(ends[0][2]) && coolHue(ends[1][2])) || (coolHue(ends[0][2]) && warmHue(ends[1][2])));
  const darkEnd = o[iDark], lightEnd = o[iLight];
  const coolShadowWarmLight = darkEnd[1] > 0.006 && lightEnd[1] > 0.006 && coolHue(darkEnd[2]) && warmHue(lightEnd[2]);
  // pont neutre : un arrêt peu chromatique entre deux familles de teintes opposées
  let bridge = false;
  if (family === "opposition") for (let i = 1; i < o.length - 1; i++) if (o[i][1] < 0.04 && Math.abs(hueDelta(o[i - 1][2], o[i + 1][2])) > 90) bridge = true;
  return {
    lch: o, L, C, H, shape, family, span,
    lRange: Math.max(...L) - Math.min(...L),
    cMax: Math.max(...C), iAccent, iDark, iLight,
    endChroma: Math.max(o[0][1], o[o.length - 1][1]),
    endChromaMin: Math.min(o[0][1], o[o.length - 1][1]),
    innerPeak: iAccent > 0 && iAccent < o.length - 1,
    tempOpp, coolShadowWarmLight, bridge,
  };
}

const q = (arr, p) => { const s = [...arr].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1) + 0.5))]; };
const pct = (n, d) => `${Math.round((100 * n) / d)} %`;

/** Règles apprises à partir de toute la bibliothèque (départ + utilisateur). */
function learnRules(lib) {
  const P = lib.map((p) => profile(p.stops));
  const n = P.length;
  const fam = (f) => P.filter((p) => p.family === f).length;
  const opp = P.filter((p) => p.family === "opposition");
  return {
    count: n,
    chromaMax: { median: q(P.map((p) => p.cMax), 0.5), p90: q(P.map((p) => p.cMax), 0.9), max: Math.max(...P.map((p) => p.cMax)) },
    endChromaMinMedian: q(P.map((p) => p.endChromaMin), 0.5),
    oneNeutralEnd: P.filter((p) => p.endChromaMin < 0.03).length,
    lightnessRange: { p10: q(P.map((p) => p.lRange), 0.1), median: q(P.map((p) => p.lRange), 0.5) },
    families: { analogue: fam("analogue"), opposition: fam("opposition"), neutre: fam("neutre"), "intermédiaire": fam("intermédiaire") },
    tempOpposition: P.filter((p) => p.tempOpp || p.coolShadowWarmLight).length,
    coolShadowWarmLight: P.filter((p) => p.coolShadowWarmLight).length,
    bridgeInOpposition: { yes: opp.filter((p) => p.bridge).length, of: opp.length },
    arch: P.filter((p) => p.shape === "arche").length,
    innerPeak: P.filter((p) => p.innerPeak).length,
  };
}

function printRules(r) {
  const n = r.count;
  console.log(`Règles apprises sur ${n} palettes\n`);
  console.log(`1. Chroma retenue : pic médian ${r.chromaMax.median.toFixed(3)}, 90 % sous ${r.chromaMax.p90.toFixed(3)}, jamais au-dessus de ${r.chromaMax.max.toFixed(3)}. Au-delà, on sort du registre de la bibliothèque.`);
  console.log(`2. Une extrémité calme : ${pct(r.oneNeutralEnd, n)} des palettes ont une extrémité quasi neutre (C < 0.03) ; chroma médiane de l'extrémité la plus calme ${r.endChromaMinMedian.toFixed(3)}.`);
  console.log(`3. Grande amplitude de clarté : ΔL médian ${r.lightnessRange.median.toFixed(2)} (10 % sous ${r.lightnessRange.p10.toFixed(2)}).`);
  console.log(`4. Deux familles, rien entre les deux : analogue ${r.families.analogue}, opposition ${r.families.opposition}, neutre ${r.families.neutre}, intermédiaire ${r.families["intermédiaire"]}.`);
  console.log(`5. Opposition de température entre extrémités : ${pct(r.tempOpposition, n)} des palettes ; ombres froides / lumières chaudes : ${r.coolShadowWarmLight}.`);
  console.log(`6. Pont neutre dans les oppositions : ${r.bridgeInOpposition.yes} sur ${r.bridgeInOpposition.of} passent par un arrêt presque gris entre les deux teintes.`);
  console.log(`7. Clarté en arche (le point le plus clair n'est pas une extrémité) : ${pct(r.arch, n)}.`);
  console.log(`8. Pic de chroma à l'intérieur de la rampe : ${pct(r.innerPeak, n)}.`);
}

// ---------- Résolution de clarté ----------
function solveL(H, C, L0, dir, ok, lo = 0.05, hi = 0.98) {
  for (let k = 0, L = r3(L0); L >= lo && L <= hi; k++, L = r3(L0 + 0.005 * k * dir)) {
    const c = fitGamut(L, C, H);
    if (ok(L, c)) return [L, c];
  }
  return null;
}
const linOf = (L, C, H) => clip(oklchToLin(L, C, H));

/** Teintes de statut éloignées d'au moins 35° de l'accent, dans leur plage sémantique. */
function statusHues(accentH) {
  const ranges = { success: [[110, 190]], warning: [[50, 100]], danger: [[0, 40], [340, 355]] };
  const def = { success: 145, warning: 75, danger: 25 };
  const out = {};
  // Ordre : l'avertissement a la plage la plus étroite, il choisit en premier ; chaque statut reste à ≥ 35° de
  // l'accent et à ≥ 30° des statuts déjà placés.
  for (const k of ["warning", "danger", "success"]) {
    const cands = [];
    for (const [a, b] of ranges[k]) for (let h = a; h <= b; h += 5) cands.push(h % 360);
    const dist = (h) => Math.abs(hueDelta(h, accentH));
    const free = (h) => Object.values(out).every((o) => Math.abs(hueDelta(h, o)) >= 30);
    const byDef = (x, y) => Math.abs(hueDelta(x, def[k])) - Math.abs(hueDelta(y, def[k]));
    const good = cands.filter((h) => dist(h) >= 35 && free(h)).sort(byDef);
    const ok = cands.filter(free).sort((x, y) => dist(y) - dist(x));
    out[k] = good[0] ?? ok[0] ?? cands.sort((x, y) => dist(y) - dist(x))[0];
  }
  return out;
}

// ---------- Types de produit ----------
const TYPES = join(ROOT, "data", "product-types.json");
function loadType(id) {
  if (!id) return null;
  const all = JSON.parse(readFileSync(TYPES, "utf8")).types;
  const t = all.find((x) => x.id === id);
  if (!t) die(`Type inconnu : ${id}. Types : ${all.map((x) => x.id).join(", ")}`);
  return t;
}
const inRange = (h, [a, b]) => (a <= b ? h >= a && h <= b : h >= a || h <= b);
const distToRange = (h, [a, b]) => (inRange(h, [a, b]) ? 0 : Math.min(Math.abs(hueDelta(h, a)), Math.abs(hueDelta(h, b))));

/** Adéquation d'une palette à un type de produit (plus haut = mieux). */
function typeFit(pr, type) {
  let s = 0;
  const why = [];
  if (type.structures.some((st) => st.startsWith(pr.family) || (st === "monochrome + accent" && pr.family === "analogue"))) { s += 2; why.push(`structure ${pr.family}`); }
  const aH = pr.lch[pr.iAccent][2];
  if (type.hues.prefer.length) {
    const d = Math.min(...type.hues.prefer.map((r) => distToRange(aH, r)));
    s += d === 0 ? 2 : d < 30 ? 1 : 0;
    if (d === 0) why.push("teinte d'accent dans les teintes du métier");
  }
  if (type.hues.avoid.some((r) => inRange(aH, r))) { s -= 3; why.push("teinte d'accent à éviter pour ce métier"); }
  if (pr.cMax >= type.chroma.accentMin * 0.7) s += 1;
  return { score: s, why };
}

/**
 * Adapte une rampe au type de produit au lieu de la copier :
 * - teinte : toutes les teintes tournent ensemble (les relations de la palette sont gardées) pour amener l'accent
 *   sur targetHue, ou dans la plage de teintes du métier la plus proche si l'accent tombe dans une teinte à éviter ;
 * - clarté : la rampe est ramenée dans les bornes du type (plus de quasi-noir pour un site de voyage) ;
 * - chroma : l'accent est ramené dans la plage du type, les arrêts neutres restent neutres.
 */
/** Arrêt chromatique dont la teinte est la plus proche de h, et l'écart. */
function nearestStop(pr, h) {
  const c = pr.lch.map((x, i) => ({ i, H: x[2], C: x[1] })).filter((x) => x.C > 0.03);
  if (!c.length) return { i: pr.iAccent, d: 180 };
  const best = c.sort((a, b) => Math.abs(hueDelta(a.H, h)) - Math.abs(hueDelta(b.H, h)))[0];
  return { i: best.i, d: Math.abs(hueDelta(best.H, h)) };
}

function adaptRamp(stops, type, targetHue, maxRot = 45) {
  const pr = profile(stops);
  const aH = pr.lch[pr.iAccent][2];
  let rot = 0;
  if (targetHue !== null && targetHue !== undefined) {
    // On aligne l'arrêt le plus proche de la cible, et on plafonne la rotation : au-delà, la logique de lumière
    // de la palette (ombres froides, lumières chaudes) se casse. Mieux vaut choisir une autre palette.
    const ref = pr.lch[nearestStop(pr, targetHue).i][2];
    rot = Math.max(-maxRot, Math.min(maxRot, hueDelta(ref, targetHue)));
  }
  else if (type.hues.avoid.some((r) => inRange(aH, r)) && type.hues.prefer.length) {
    const best = type.hues.prefer.map((r) => { const mid = (r[0] + r[1]) / 2; return { mid, d: Math.abs(hueDelta(aH, mid)) }; }).sort((a, b) => a.d - b.d)[0];
    rot = hueDelta(aH, best.mid);
  }
  const Lmin = Math.min(...pr.L), Lmax = Math.max(...pr.L);
  const { gradientMin: gMin, gradientMax: gMax } = type.lightness;
  const newMin = Math.max(gMin, Lmin), newMax = Math.min(gMax, Math.max(Lmax, newMin + 0.3));
  const remapL = (L) => (Lmax - Lmin < 0.01 ? L : newMin + ((L - Lmin) / (Lmax - Lmin)) * (newMax - newMin));
  const target = Math.min(type.chroma.accentMax, Math.max(type.chroma.accentMin, pr.cMax));
  const f = pr.cMax > 0.03 ? target / pr.cMax : 1;
  const out = pr.lch.map(([L, C, H]) => {
    const L2 = r3(remapL(L));
    const C2 = C >= 0.03 ? C * f : Math.min(C, 0.03);
    const H2 = Math.round((H + rot + 360) % 360);
    return fmt(L2, fitGamut(L2, C2, H2), H2);
  });
  return { stops: out, rot: Math.round(rot), lFrom: [Lmin, Lmax], lTo: [newMin, newMax], cFactor: f };
}

/** Dérive les tokens UI (light + dark) d'une rampe, avec accent éventuellement imposé. */
function deriveTokens(stops, brand, type) {
  const pr = profile(stops);
  const dark = pr.lch[pr.iDark], light = pr.lch[pr.iLight];
  let [aL, aC, aH] = pr.lch[pr.iAccent];
  let accentNote = "arrêt le plus chromatique de la rampe";
  if (brand) { const b = parseColor(brand); if (!b) die(`Couleur de marque illisible : ${brand}`); [aL, aC, aH] = b.lch; accentNote = "couleur de marque"; }
  else if (aC < 0.04 && !type) { aH = dark[2]; aC = Math.max(aC, 0.03); accentNote = "palette neutre : accent « encre », peu chromatique"; }
  else if (type) {
    // Hors marque, la chroma de l'accent suit le type de produit (un réseau social veut un accent plus franc qu'un outil de santé).
    const c0 = aC;
    aC = Math.min(type.chroma.accentMax, Math.max(type.chroma.accentMin, aC));
    if (c0 < 0.04) aH = pr.lch.filter((x) => x[1] >= 0.02).sort((a, b) => b[1] - a[1])[0]?.[2] ?? dark[2];
    if (Math.abs(c0 - aC) > 0.005) accentNote = `arrêt le plus chromatique, chroma ramenée à ${aC.toFixed(2)} pour le type « ${type.name} »`;
  }
  aC = Math.min(aC, 0.22); aH = Math.round(aH);

  let nLightH = Math.round(light[1] > 0.006 ? light[2] : dark[2]);
  // Certains métiers veulent des fonds clairs chauds (photos de voyage, plats, papier) : on ramène la teinte du fond dans cette plage.
  if (type?.neutralLightHues && !inRange(nLightH, type.neutralLightHues)) {
    const [a, b] = type.neutralLightHues;
    nLightH = Math.abs(hueDelta(nLightH, a)) < Math.abs(hueDelta(nLightH, b)) ? a : b;
  }
  const nDarkH = Math.round(dark[1] > 0.006 ? dark[2] : light[2]);
  const tint = (c, lo, hi) => r3(Math.min(hi, Math.max(lo, c)));
  const nMax = type?.chroma.neutralMax ?? 0.01;
  // Neutres sombres un peu plus teintés : un fond sombre teinté se lit « nuit », un fond gris se lit « noir ».
  const lc = tint(Math.max(light[1] * 0.5, type?.neutralLightHues ? 0.008 : 0), 0.003, Math.min(nMax, 0.014)), dc = tint(dark[1] * 0.5, 0.008, Math.max(0.018, nMax));
  const dBase = type?.lightness.darkCanvas ?? 0.18;

  // ----- Light -----
  const N = (L, C, H) => [L, fitGamut(L, C, H), H];
  const Ls = { canvas: N(0.985, lc, nLightH), surface: [1, 0, 0], subtle: N(0.955, lc, nLightH), elevated: [1, 0, 0] };
  const sLin = Object.values(Ls).map((x) => linOf(...x));
  const minOn = (lin, bgs) => Math.min(...bgs.map((b) => ratio(lin, b)));
  const T = 4.6, B = 3.05;
  const textL = (L0) => solveL(nDarkH, dc, L0, -1, (L, c) => minOn(linOf(L, c, nDarkH), sLin) >= T);
  const tp = N(0.2, dc, nDarkH), ts = textL(0.42), tm = textL(0.52);
  const ctrl = solveL(nDarkH, dc * 0.8, 0.66, -1, (L, c) => minOn(linOf(L, c, nDarkH), sLin) >= B);
  const white = linOf(0.99, 0, 0);
  const acc = solveL(aH, aC, Math.min(aL, 0.62), -1, (L, c) => {
    const a = linOf(L, c, aH);
    const subOk = sLin.every((bg) => ratio(a, over(a, 0.1, bg)) >= T);
    return minOn(a, sLin) >= T && subOk && ratio(white, a) >= T;
  });
  if (!acc) die("Impossible de trouver un accent lisible en light mode.");
  const hovL = r3(Math.max(0.1, acc[0] - 0.06));
  const hov = [hovL, fitGamut(hovL, acc[1] * 0.9, aH), aH];
  const sh = statusHues(aH);
  const stat = (H, C) => solveL(H, C, 0.6, -1, (L, c) => minOn(linOf(L, c, H), sLin) >= T);
  const lightTokens = {
    "--bg-canvas": fmt(...Ls.canvas), "--bg-surface": fmt(...Ls.surface), "--bg-surface-subtle": fmt(...Ls.subtle), "--bg-surface-elevated": fmt(...Ls.elevated),
    "--text-primary": fmt(...tp), "--text-secondary": fmt(ts[0], ts[1], nDarkH), "--text-muted": fmt(tm[0], tm[1], nDarkH),
    "--border-subtle": fmt(...tp, 0.08), "--border-default": fmt(...tp, 0.14), "--border-strong": fmt(...tp, 0.24),
    "--border-control": fmt(ctrl[0], ctrl[1], nDarkH),
    "--accent-solid": fmt(acc[0], acc[1], aH), "--accent-hover": fmt(...hov), "--accent-subtle": fmt(acc[0], acc[1], aH, 0.1), "--text-on-accent": fmt(0.99, 0, 0),
  };
  for (const [k, C] of [["success", 0.14], ["warning", 0.12], ["danger", 0.19]]) { const s = stat(sh[k], C); lightTokens[`--status-${k}`] = fmt(s[0], s[1], sh[k]); }

  // ----- Dark -----
  const Ds = { canvas: N(dBase, dc, nDarkH), surface: N(r3(dBase + 0.03), r3(dc * 1.1), nDarkH), subtle: N(r3(dBase + 0.06), r3(dc * 1.2), nDarkH), elevated: N(r3(dBase + 0.09), r3(dc * 1.2), nDarkH) };
  const dLin = Object.values(Ds).map((x) => linOf(...x));
  const lcd = tint(light[1] * 0.3, 0.003, 0.01);
  const dText = (L0) => solveL(nLightH, lcd, L0, 1, (L, c) => minOn(linOf(L, c, nLightH), dLin) >= T);
  const dtp = N(0.96, lcd, nLightH), dts = dText(0.76), dtm = dText(0.62);
  const dctrl = solveL(nDarkH, dc, 0.5, 1, (L, c) => minOn(linOf(L, c, nDarkH), dLin) >= B);
  const onAcc = [0.16, r3(Math.min(dc, 0.01)), nDarkH];
  const dacc = solveL(aH, aC * 0.8, 0.62, 1, (L, c) => {
    const a = linOf(L, c, aH);
    const subOk = dLin.every((bg) => ratio(a, over(a, 0.15, bg)) >= T);
    return minOn(a, dLin) >= T && subOk && ratio(linOf(...onAcc), a) >= T;
  });
  if (!dacc) die("Impossible de trouver un accent lisible en dark mode.");
  const dhovL = r3(Math.min(0.95, dacc[0] + 0.06));
  const dstat = (H, C) => solveL(H, C, 0.6, 1, (L, c) => minOn(linOf(L, c, H), dLin) >= T);
  const darkTokens = {
    "--bg-canvas": fmt(...Ds.canvas), "--bg-surface": fmt(...Ds.surface), "--bg-surface-subtle": fmt(...Ds.subtle), "--bg-surface-elevated": fmt(...Ds.elevated),
    "--text-primary": fmt(...dtp), "--text-secondary": fmt(dts[0], dts[1], nLightH), "--text-muted": fmt(dtm[0], dtm[1], nLightH),
    "--border-subtle": fmt(0.98, 0, 0, 0.08), "--border-default": fmt(0.98, 0, 0, 0.14), "--border-strong": fmt(0.98, 0, 0, 0.22),
    "--border-control": fmt(dctrl[0], dctrl[1], nDarkH),
    "--accent-solid": fmt(dacc[0], dacc[1], aH), "--accent-hover": fmt(dhovL, fitGamut(dhovL, dacc[1] * 0.8, aH), aH), "--accent-subtle": fmt(dacc[0], dacc[1], aH, 0.15), "--text-on-accent": fmt(...onAcc),
  };
  for (const [k, C] of [["success", 0.15], ["warning", 0.13], ["danger", 0.17]]) { const s = dstat(sh[k], C); darkTokens[`--status-${k}`] = fmt(s[0], s[1], sh[k]); }

  // Accent secondaire (rare) : arrêt chromatique de température opposée, pour les palettes « opposition ».
  let highlight = null;
  if (pr.family === "opposition") {
    const cand = pr.lch.map((x, i) => ({ x, i })).filter(({ x }) => x[1] > 0.04 && Math.abs(hueDelta(x[2], aH)) >= 90).sort((a, b) => b.x[1] - a.x[1])[0];
    if (cand) highlight = { light: fmt(...cand.x), hue: Math.round(cand.x[2]) };
  }
  return { profile: pr, light: lightTokens, dark: darkTokens, accentNote, highlight };
}

function gradientCss(id, stops, family) {
  const space = family === "opposition" ? "oklab" : "oklch";
  const list = stops.map((s, i) => `${s} ${Math.round((100 * i) / (stops.length - 1))}%`).join(", ");
  return `--gradient-${id}: linear-gradient(180deg in ${space}, ${list});`;
}

/** Dégradé à paliers (pour l'effet contour-bands). */
function bandedCss(id, stops, bands = 12) {
  const lins = stops.map((s) => clip(parseColor(s).lin));
  const at = (t) => {
    const x = t * (lins.length - 1), i = Math.min(lins.length - 2, Math.floor(x)), f = x - i;
    return linToHex(lins[i].map((v, k) => v + (lins[i + 1][k] - v) * f));
  };
  const parts = [];
  for (let b = 0; b < bands; b++) {
    const c = at((b + 0.5) / bands), a = ((100 * b) / bands).toFixed(1), z = ((100 * (b + 1)) / bands).toFixed(1);
    parts.push(`${c} ${a}% ${z}%`);
  }
  return `--gradient-${id}-banded: linear-gradient(180deg, ${parts.join(", ")});`;
}

function effectInfo(p, type) {
  const t = p.effect?.type;
  const css = t ? (CSS_EFFECTS.includes(t) ? t : CANVAS_FALLBACK[t]) : null;
  // Le type de produit a ses textures : une texture d'écran CRT n'a rien à faire sur un site de voyage.
  if (type?.textures?.length && (!css || !type.textures.includes(css))) {
    const pick = type.textures[0];
    return { cls: `fx-${pick}`, type: pick, note: `.fx .fx-${pick} (texture du type « ${type.name} »${t ? `, à la place de « ${t} »` : ""})` };
  }
  if (!t) return { cls: null, type: null, note: "aucun effet" };
  if (CSS_EFFECTS.includes(t)) return { cls: `fx-${t}`, type: t, note: `.fx .fx-${t}` };
  return { cls: css ? `fx-${css}` : null, type: css, note: `« ${t} » demande un canvas ; équivalent CSS le plus proche : .fx-${css}` };
}

function tokensBlock(t) {
  return Object.entries(t).map(([k, v]) => `  ${k}: ${v};`).join("\n");
}

function verify(tok) {
  const log = [];
  const f = checkTokens("Light", tok.light, (s) => log.push(s)) + checkTokens("Dark", tok.dark, (s) => log.push(s));
  return { failures: f, log };
}

function getStops(lib) {
  if (args.id) { const p = lib.find((x) => x.id === args.id); if (!p) die(`Palette inconnue : ${args.id}`); return p; }
  if (args.stops) return { id: args.name ? slug(args.name) : "custom", name: args.name || "Personnalisée", stops: String(args.stops).split(",").map((s) => s.trim()) };
  die("Donner --id ou --stops.");
}
const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Classement des palettes pour une marque donnée. */
function rank(lib, brand, type) {
  const b = brand ? parseColor(brand) : null;
  return lib.map((p) => {
    const pr = profile(p.stops);
    let score = 0;
    if (b) {
      const bh = b.lch[2];
      const dist = Math.min(...pr.lch.filter((x) => x[1] > 0.03).map((x) => Math.abs(hueDelta(x[2], bh))), 180);
      score = dist; // plus petit = la marque « appartient » déjà à la palette
    }
    const fit = type ? typeFit(pr, type) : { score: 0, why: [] };
    return { p, pr, score: score - fit.score * 15, dist: score, fit };
  }).sort((x, y) => x.score - y.score);
}

/** Choisit n palettes variées : une par famille d'abord. */
function diverse(ranked, n, hasBrand) {
  const out = [];
  const take = (r) => { if (r && !out.includes(r) && out.length < n) out.push(r); };
  // Avec une marque, seules les palettes qui contiennent déjà une teinte proche (≤ 45°) passent en priorité.
  const pool = hasBrand ? ranked.filter((r) => (r.dist ?? r.score) <= 45) : ranked;
  for (const fam of ["analogue", "opposition", "neutre"]) take(pool.find((r) => r.pr.family === fam && !out.some((o) => o.pr.family === fam)));
  for (const r of pool) take(r);
  for (const r of ranked) take(r);
  return hasBrand ? out.sort((a, b) => a.score - b.score) : out;
}

// ---------- Aperçu HTML ----------
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

function mockCard(title, tok, mode) {
  const vars = Object.entries(tok).filter(([, v]) => !/url\(/.test(v)).map(([k, v]) => `${k}:${v}`).join(";");
  return `<div class="mock" style="${esc(vars)}"><p class="mode">${mode}</p>
<h4>${esc(title)}</h4><p class="t2">Texte secondaire lisible sur toutes les surfaces.</p><p class="t3">Métadonnée · il y a 2 min</p>
<div class="row"><button class="btn">Action principale</button><button class="btn2">Secondaire</button><span class="lnk">Lien</span></div>
<div class="row"><span class="badge" style="color:var(--status-success)">● Succès</span><span class="badge" style="color:var(--status-warning, var(--status-danger))">● Attention</span><span class="badge" style="color:var(--status-danger)">● Erreur</span></div>
<label>Champ<input value="Valeur saisie"></label></div>`;
}

function proposalCard(it, darkFirst, notes) {
  const sw = it.stops.map((s) => `<span style="background:${s}" title="${s}"></span>`).join("");
  const src = it.fx.type === "contour-bands" ? bandedCss(it.id, it.stops) : it.gradient;
  const grad = src.replace(/^--gradient-[\w-]+: /, "").replace(/;$/, "");
  const darkInk = it.profile.L[0] > 0.7 ? " fx--ink-dark" : "";
  const fx = it.fx.cls ? `fx ${it.fx.cls}${darkInk}` : "fx";
  const cards = darkFirst ? mockCard(it.name, it.dark, "Sombre") + mockCard(it.name, it.light, "Clair") : mockCard(it.name, it.light, "Clair") + mockCard(it.name, it.dark, "Sombre");
  const note = notes[it.id] ? `<p class="note">${esc(notes[it.id])}</p>` : "";
  return `<article><header><h3>${esc(it.name)}</h3><p>${esc(it.label)}</p></header>${note}
<div class="${fx} hero" style="--fx-gradient:${grad}"><span>${esc(it.name)}</span></div>
<div class="sw">${sw}</div>${it.sourceStops ? `<p class="meta">D'après « ${esc(it.name)} » :</p><div class="sw src">${it.sourceStops.map((s) => `<span style="background:${s}"></span>`).join("")}</div>` : ""}
<p class="meta">Structure : ${it.profile.family} · ${esc(it.fx.note)}${it.highlight ? ` · accent secondaire rare : ${it.highlight.light}` : ""}</p>
${cards}
<p class="meta ${it.check.failures ? "ko" : "ok"}">${it.check.failures ? `${it.check.failures} échec(s) de contraste` : "Contrastes vérifiés : tout passe"}</p></article>`;
}

function currentColumn(file, notes) {
  const ts = themes(readFileSync(file, "utf8"));
  let f = 0;
  const cards = ts.map((t) => { f += checkTokens(t.name, t.vars, () => {}); return mockCard("Actuel", t.vars, t.name); }).join("");
  const base = ts[0].vars;
  const roles = Object.keys(base).filter((k) => /^--[\w-]+-(solid|fill)$/.test(k) && parseColor(base[k])).map((k) => `<span class="chip"><i style="background:${base[k]}"></i>${k}</span>`).join("");
  const note = notes.current ? `<p class="note">${esc(notes.current)}</p>` : "";
  return `<article class="current"><header><h3>Palette du projet</h3><p>${esc(file)}</p></header>${note}${roles ? `<div class="chips">${roles}</div>` : ""}${cards}<p class="meta ${f ? "ko" : "ok"}">${f ? `${f} échec(s) de contraste` : "Contrastes : tout passe"}</p></article>`;
}

function previewHtml(groups, current, intro) {
  const css = existsSync(EFFECTS_CSS) ? readFileSync(EFFECTS_CSS, "utf8") : "";
  const sections = groups.filter((g) => g.html).map((g) => `<section><h2>${esc(g.title)}</h2><p class="sub">${esc(g.sub)}</p><div class="grid">${g.html}</div></section>`).join("\n");
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Exploration DA — Design Kit</title><style>
${css}
*{box-sizing:border-box}body{margin:0;font:15px/1.5 system-ui,sans-serif;background:#f4f4f5;color:#18181b;padding:24px}
h1{font-size:20px;margin:0 0 4px}.intro{color:#52525b;margin:0 0 24px;max-width:75ch}
h2{font-size:17px;margin:28px 0 2px}.sub{color:#52525b;margin:0 0 12px;font-size:14px;max-width:75ch}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:20px}
article{background:#fff;border-radius:12px;padding:16px;border:1px solid #e4e4e7;min-width:0}
article.current{max-width:640px}
header h3{margin:0;font-size:16px}header p{margin:0 0 12px;color:#71717a;font-size:13px;overflow-wrap:anywhere}
.note{font-size:14px;color:#27272a;background:#f4f4f5;border-radius:8px;padding:8px 10px;margin:0 0 10px}
.hero{height:170px;border-radius:8px;display:flex;align-items:end;padding:12px}
.hero span{font-weight:600;font-size:22px;letter-spacing:-.02em;color:#fff;text-shadow:0 1px 12px rgb(0 0 0/.35)}
.sw{display:flex;height:20px;margin:8px 0;border-radius:4px;overflow:hidden}.sw span{flex:1}.sw.src{height:8px;margin-top:2px;opacity:.85}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 6px}.chip{font-size:12px;color:#3f3f46;display:inline-flex;align-items:center;gap:4px}.chip i{width:14px;height:14px;border-radius:4px;display:inline-block;border:1px solid #0001}
.meta{font-size:12px;color:#52525b;margin:6px 0}.ok{color:#15803d}.ko{color:#b91c1c}
.mock{background:var(--bg-canvas);color:var(--text-primary);border-radius:8px;padding:14px;margin-top:10px;border:1px solid var(--border-default)}
.mock .mode{margin:0;font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--text-muted)}
.mock h4{margin:4px 0;font-size:17px;letter-spacing:-.02em}.t2{color:var(--text-secondary);margin:0}.t3{color:var(--text-muted);font-size:13px;margin:2px 0 10px}
.row{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0;align-items:center}
.btn{background:var(--accent-action, var(--accent-fill, var(--accent-solid)));color:var(--text-on-action, var(--text-on-accent));border:0;border-radius:8px;padding:8px 14px;font:inherit;font-weight:600}
.btn2{background:var(--bg-surface);color:var(--text-primary);border:1px solid var(--border-strong);border-radius:8px;padding:8px 14px;font:inherit}
.lnk{color:var(--accent-solid);font-weight:600;font-size:14px}
.badge{font-size:13px;background:var(--bg-surface-subtle);border-radius:6px;padding:2px 8px}
label{display:block;font-size:13px;color:var(--text-secondary)}input{display:block;width:100%;margin-top:4px;padding:8px;border-radius:8px;border:1px solid var(--border-control);background:var(--bg-surface);color:var(--text-primary);font:inherit}
</style></head><body><h1>Exploration DA</h1>
<p class="intro">${esc(intro)}</p>
${current ? `<section><h2>Ta DA actuelle</h2><div class="grid">${current}</div></section>` : ""}
${sections}</body></html>`;
}

// ---------- Analyse d'un DESIGN.md (jeu de tokens, pas une rampe) ----------
const warmOrCool = (c) => (!c || c.lch[1] < 0.006 ? null : warmHue(c.lch[2]) ? "chaud" : coolHue(c.lch[2]) ? "froid" : "neutre");

function analyseDesign(theme, r) {
  const v = theme.vars;
  const canvasC = v["--bg-canvas"] && parseColor(v["--bg-canvas"]);
  const col = (k) => {
    const c = v[k] && parseColor(v[k]);
    if (!c) return null;
    if (c.alpha < 1 && canvasC && canvasC.alpha === 1) return { lch: linToOklch(over(clip(c.lin), c.alpha, clip(canvasC.lin))) };
    return c;
  };
  const canvas = col("--bg-canvas"), text = col("--text-primary");
  const accentKey = v["--accent-fill"] ? "--accent-fill" : "--accent-solid";
  const accent = col(accentKey);
  if (!canvas || !text || !accent) { console.log(`\n=== ${theme.name} ===\nTokens --bg-canvas, --text-primary ou ${accentKey} illisibles : analyse impossible.`); return; }
  const roles = Object.keys(v).filter((k) => /^--[\w-]+-(solid|fill)$/.test(k) && !k.startsWith("--status-") && k !== accentKey)
    .map((k) => [k, col(k)]).filter(([, c]) => c && c.lch[1] >= 0.03);
  const hued = [[accentKey, accent], ...roles, ...(canvas.lch[1] >= 0.02 ? [["--bg-canvas", canvas]] : [])].filter(([, c]) => c.lch[1] >= 0.02);
  let span = 0, pair = null;
  for (let i = 0; i < hued.length; i++) for (let j = i + 1; j < hued.length; j++) {
    const d = Math.abs(hueDelta(hued[i][1].lch[2], hued[j][1].lch[2]));
    if (d > span) { span = d; pair = [hued[i][0], hued[j][0]]; }
  }
  const family = hued.length < 2 ? (accent.lch[1] < 0.03 ? "neutre" : "monochrome + accent") : span <= 60 ? "analogue" : span >= 120 ? "opposition" : "intermédiaire";
  const tC = warmOrCool(canvas), tT = warmOrCool(text), tA = warmOrCool(accent);
  const tempContrast = (tC === "chaud" && (tT === "froid" || tA === "froid")) || (tC === "froid" && (tT === "chaud" || tA === "chaud"));
  const cMax = Math.max(accent.lch[1], ...roles.map(([, c]) => c.lch[1]));
  const dL = Math.abs(text.lch[0] - canvas.lch[0]);
  const f = (c) => `L ${c.lch[0].toFixed(2)} C ${c.lch[1].toFixed(3)} H ${Math.round(c.lch[2])}`;

  console.log(`\n=== ${theme.name} ===`);
  console.log(`Fond ${f(canvas)} (${tC || "gris"}) · texte ${f(text)} (${tT || "gris"}) · accent ${accentKey} ${f(accent)} (${tA || "gris"})`);
  if (roles.length) console.log(`Autres couleurs de rôle : ${roles.map(([k, c]) => `${k} H ${Math.round(c.lch[2])}`).join(", ")}`);
  console.log(`Structure : ${family}${pair ? ` (écart max ${span.toFixed(0)}° entre ${pair.join(" et ")})` : ""} · contraste de température : ${tempContrast ? "oui" : "non"} · ΔL texte/fond ${dL.toFixed(2)} · chroma max ${cMax.toFixed(3)}`);

  const notes = [];
  if (cMax > r.chromaMax.max) notes.push(`Chroma ${cMax.toFixed(3)} : plus vif que toute la bibliothèque (max ${r.chromaMax.max.toFixed(3)}). Pas une erreur pour un accent d'app ; pour un rendu plus éditorial, viser C entre ${r.chromaMax.median.toFixed(2)} et ${r.chromaMax.p90.toFixed(2)}.`);
  if (family === "intermédiaire") notes.push(`Écart de ${span.toFixed(0)}° entre ${pair.join(" et ")} : zone que la bibliothèque évite (ni ≤ 60°, ni ≥ 120°).`);
  if (canvas.lch[1] < 0.004 && text.lch[1] < 0.004) notes.push("Neutres gris purs : la bibliothèque teinte toujours ses neutres (C 0.005–0.02).");
  if (!tempContrast && family !== "neutre") notes.push(`Pas de contraste de température entre fond, texte et accent (présent dans ${pct(r.tempOpposition, r.count)} de la bibliothèque).`);
  if (dL < r.lightnessRange.p10) notes.push(`ΔL texte/fond ${dL.toFixed(2)} : hiérarchie plate.`);
  console.log(notes.length ? notes.map((n) => `- ${n}`).join("\n") : "- Conforme aux règles de la bibliothèque : rien à corriger sur le fond. L'exploration sert ici à essayer d'autres directions, pas à réparer.");
}

// ---------- Commandes ----------
const lib = loadLibrary();

if (cmd === "rules") {
  const r = learnRules(lib);
  if (args.json) console.log(JSON.stringify(r, null, 2)); else printRules(r);
} else if (cmd === "analyse") {
  const r = learnRules(lib);
  let stops;
  if (args.design) {
    for (const t of themes(readFileSync(args.design, "utf8"))) analyseDesign(t, r);
    process.exit(0);
  } else if (args.stops) stops = String(args.stops).split(",").map((s) => s.trim());
  else die("Donner --stops ou --design.");
  const p = profile(stops);
  console.log(`Famille : ${p.family} (écart de teinte ${p.span.toFixed(0)}°) · forme : ${p.shape} · ΔL ${p.lRange.toFixed(2)} · chroma max ${p.cMax.toFixed(3)}\n`);
  const notes = [];
  if (p.cMax > r.chromaMax.max) notes.push(`Chroma ${p.cMax.toFixed(3)} : plus vif que toute la bibliothèque (max ${r.chromaMax.max.toFixed(3)}). Ce n'est pas une erreur pour un accent d'app, mais pour un rendu plus éditorial, viser C entre ${r.chromaMax.median.toFixed(2)} et ${r.chromaMax.p90.toFixed(2)}.`);
  else if (p.cMax > r.chromaMax.p90) notes.push(`Chroma ${p.cMax.toFixed(3)} dans les 10 % les plus vifs de la bibliothèque : acceptable pour un accent rare, pas pour des surfaces.`);
  if (p.family === "intermédiaire") notes.push(`Écart de teinte de ${p.span.toFixed(0)}° : zone que la bibliothèque évite (ni analogue ≤ 60°, ni opposition ≥ 120°). Rapprocher les teintes ou assumer une vraie opposition.`);
  if (p.family === "opposition" && !p.bridge && stops.length >= 4 && !args.fromDesign) notes.push("Opposition sans pont neutre : le milieu du dégradé risque d'être boueux. Insérer un arrêt presque gris, ou interpoler en oklab.");
  if (p.lRange < r.lightnessRange.p10) notes.push(`Amplitude de clarté faible (ΔL ${p.lRange.toFixed(2)}) : hiérarchie plate.`);
  if (p.endChromaMin > 0.05 && p.family !== "neutre") notes.push(`Les deux extrémités sont saturées : ${pct(r.oneNeutralEnd, r.count)} de la bibliothèque garde une extrémité quasi neutre.`);
  if (p.family === "neutre") notes.push("Palette neutre : la bibliothèque compense par une texture (grain, lignes) ou un accent « encre ».");
  if (!p.tempOpp && !p.coolShadowWarmLight && p.family !== "neutre") notes.push(`Pas d'opposition de température (présente dans ${pct(r.tempOpposition, r.count)} de la bibliothèque) : piste d'amélioration — neutres d'ombre plus froids, fonds clairs plus chauds, ou l'inverse.`);
  console.log(notes.length ? notes.map((n) => `- ${n}`).join("\n") : "- Conforme aux règles de la bibliothèque.");
} else if (cmd === "suggest") {
  const n = +(args.n || 3);
  const type = loadType(args.type);
  // Avec un type (sans marque), le classement suit l'adéquation au métier ; avec une marque, la proximité de teinte.
  const picks = type && !args.brand ? rank(lib, null, type).slice(0, n) : diverse(rank(lib, args.brand, type), n, !!args.brand);
  const res = picks.map(({ p, pr, fit }) => ({ id: p.id, name: p.name, origin: p.origin, family: pr.family, stops: p.stops, effect: p.effect?.type || null, fit: fit?.why || [] }));
  if (args.json) console.log(JSON.stringify(res, null, 2));
  else res.forEach((r) => console.log(`${r.id.padEnd(18)} ${r.family.padEnd(13)} ${r.origin.padEnd(5)} ${r.stops.join(" ")}  ${r.effect || ""}${r.fit.length ? `  [${r.fit.join(", ")}]` : ""}`));
} else if (cmd === "types") {
  const all = JSON.parse(readFileSync(TYPES, "utf8")).types;
  if (args.json) console.log(JSON.stringify(all, null, 2));
  else all.forEach((t) => console.log(`${t.id.padEnd(12)} ${t.name} — ${t.mode}, sombre à L ${t.lightness.darkCanvas}, dégradé L ${t.lightness.gradientMin}–${t.lightness.gradientMax}, accent C ${t.chroma.accentMin}–${t.chroma.accentMax}`));
} else if (cmd === "tokens") {
  const p0 = getStops(lib);
  const type = loadType(args.type);
  let p = p0;
  if (type) {
    const bh = args.brand ? parseColor(args.brand)?.lch[2] : args.hue !== undefined ? +args.hue : null;
    const ad = adaptRamp(p0.stops, type, bh);
    p = { ...p0, stops: ad.stops };
    console.log(`/* Adaptée au type « ${type.name} » : teinte ${ad.rot >= 0 ? "+" : ""}${ad.rot}°, clarté ${ad.lFrom.map((x) => x.toFixed(2)).join("–")} → ${ad.lTo.map((x) => x.toFixed(2)).join("–")}, chroma ×${ad.cFactor.toFixed(2)} */`);
  }
  const tok = deriveTokens(p.stops, args.brand, type);
  const chk = verify(tok);
  const fx = effectInfo(p, type);
  console.log(`/* ${p.name} — famille ${tok.profile.family} ; accent : ${tok.accentNote} */`);
  console.log(`:root {\n${tokensBlock(tok.light)}\n}\n\n.dark {\n${tokensBlock(tok.dark)}\n}\n`);
  console.log(`/* Dégradé signature (surfaces décoratives uniquement) */\n:root {\n  ${gradientCss(p.id, p.stops, tok.profile.family)}\n  ${bandedCss(p.id, p.stops)}\n}`);
  console.log(`/* Effet : ${fx.note} */`);
  if (tok.highlight) console.log(`/* Accent secondaire rare (badges, mise en avant) : ${tok.highlight.light} — à vérifier avant usage en texte */`);
  console.log(chk.failures ? `\n/* ${chk.failures} ÉCHEC(S) :\n${chk.log.filter((l) => l.includes("✗") || l.startsWith("Teintes") || l.startsWith("HORS")).join("\n")}\n*/` : "\n/* Contrastes vérifiés (light + dark) : tout passe. */");
  process.exit(chk.failures ? 1 : 0);
} else if (cmd === "preview") {
  if (!args.out) die("Donner --out <fichier.html>.");
  // Deux groupes : « fidèles » (accent = la marque) et « ruptures » (la palette entière, nouvelle direction).
  //   --keep <ids>   fidèles explicites      --break <ids>  ruptures explicites
  //   --ids <ids>    ancien comportement : toutes fidèles si --brand, sinon toutes libres
  // Sans liste : 2 fidèles proches de la marque + 2 ruptures de familles différentes, loin de la marque.
  const byId = (list) => String(list).split(",").map((id) => { const p = lib.find((x) => x.id === id.trim()); if (!p) die(`Palette inconnue : ${id}`); return p; });
  let keep = [], brk = [];
  if (args.keep || args.break) { keep = args.keep ? byId(args.keep) : []; brk = args.break ? byId(args.break) : []; }
  else if (args.ids) (args.brand ? keep : brk).push(...byId(args.ids));
  // Teintes de la DA actuelle (accent, fond teinté, couleurs de rôle) : servent à éloigner les ruptures.
  const cur = [];
  if (args.current) {
    const v = themes(readFileSync(args.current, "utf8"))[0].vars;
    for (const k of Object.keys(v)) if (/^--(accent-(solid|fill)|bg-canvas|[\w-]+-solid)$/.test(k) && !k.startsWith("--status-")) {
      const c = parseColor(v[k]); if (c && c.lch[1] >= (k === "--bg-canvas" ? 0.02 : 0.03)) cur.push(c.lch[2]);
    }
  }
  if (args.brand && parseColor(args.brand)) cur.push(parseColor(args.brand).lch[2]);
  const type = loadType(args.type);
  if (args.keep || args.break || args.ids) { /* listes explicites, traitées plus haut */ }
  else if (type) {
    // Avec un type : on classe par adéquation au métier, puis on ADAPTE (teinte, clarté, chroma) au lieu de copier.
    const pool = lib.map((p) => ({ p, pr: profile(p.stops) })).filter((x) => x.pr.family !== "neutre" || type.structures.includes("neutre"))
      .map((x) => ({ ...x, fit: typeFit(x.pr, type).score }));
    // Palette la plus proche d'une teinte cible : écart de l'arrêt le plus proche, corrigé par l'adéquation au métier.
    const closest = (h, exclude) => pool.filter((x) => !exclude.includes(x.p))
      .map((x) => ({ ...x, d: nearestStop(x.pr, h).d })).sort((a, b) => (a.d - a.fit * 8) - (b.d - b.fit * 8))[0];
    if (args.brand) {
      const bh = parseColor(args.brand).lch[2];
      for (let i = 0; i < 2; i++) { const x = closest(bh, keep); if (x) keep.push(x.p); }
    }
    // Ruptures : d'abord des teintes cibles (teintes du métier les plus éloignées de la DA actuelle, écartées entre elles),
    // puis la palette la plus proche de chacune.
    const cands = [];
    for (const [a, b] of type.hues.prefer) { const span = (b - a + 360) % 360; for (let i = 0; i <= 4; i++) cands.push(Math.round((a + (span * i) / 4) % 360)); }
    if (!cands.length) for (let h = 0; h < 360; h += 30) cands.push(h);
    const allowed = cands.filter((h) => !type.hues.avoid.some((r) => inRange(h, r)));
    const targets = [];
    const away = (h) => Math.min(180, ...[...cur, ...targets].map((u) => Math.abs(hueDelta(h, u))));
    while (targets.length < 3 && allowed.length) {
      const h = [...allowed].sort((x, y) => away(y) - away(x))[0];
      if (away(h) < 50) break;
      targets.push(h);
    }
    // Si la DA actuelle occupe déjà les teintes typiques du métier, la rupture va chercher ailleurs sur le cercle
    // (hors teintes à éviter) : c'est justement ce qui en fait une rupture.
    const circle = [];
    for (let h = 0; h < 360; h += 15) if (!type.hues.avoid.some((r) => inRange(h, r))) circle.push(h);
    while (targets.length < 2 && circle.length) {
      const h = [...circle].sort((x, y) => away(y) - away(x))[0];
      if (away(h) < 35) break;
      targets.push(h);
    }
    args._targets = targets;
    for (const h of targets) { const x = closest(h, [...keep, ...brk]); if (x) brk.push(x.p); }
  }
  else {
    const ranked = rank(lib, args.brand);
    keep = args.brand ? diverse(ranked, 2, true).map((x) => x.p) : [];
    const distance = (pr) => {
      const hs = pr.lch.filter((x) => x[1] > 0.03).map((x) => x[2]);
      if (!hs.length || !cur.length) return 0;
      return Math.min(...hs.map((h) => Math.min(...cur.map((c) => Math.abs(hueDelta(h, c))))));
    };
    const far = ranked.filter((x) => !keep.includes(x.p) && x.pr.family !== "intermédiaire" && x.pr.family !== "neutre")
      .map((x) => ({ ...x, d: distance(x.pr) })).sort((a, b) => b.d - a.d || b.pr.cMax - a.pr.cMax);
    const fams = new Set();
    for (const x of far) if (!fams.has(x.pr.family) && brk.length < 2) { brk.push(x.p); fams.add(x.pr.family); }
    for (const x of far) if (brk.length < (args.brand ? 2 : 3) && !brk.includes(x.p)) brk.push(x.p);
  }
  const notes = args.notes ? JSON.parse(readFileSync(args.notes, "utf8")) : {};
  // Créations : palettes composées pour ce projet, hors bibliothèque.
  //   --custom creations.json  →  [{ "id", "name", "stops": ["#…", "oklch(…)", …], "group": "fidele" | "rupture", "effect": "<type>" }]
  if (args.custom) {
    for (const c of JSON.parse(readFileSync(args.custom, "utf8"))) {
      if (!c.name || !Array.isArray(c.stops) || c.stops.length < 3) die(`Création invalide (nom et au moins 3 arrêts) : ${JSON.stringify(c).slice(0, 80)}`);
      c.stops.forEach((s) => { if (!parseColor(s)) die(`Couleur illisible dans « ${c.name} » : ${s}`); });
      const p = { id: c.id || slug(c.name), name: c.name, stops: c.stops, effect: c.effect ? { type: c.effect } : undefined, origin: "création", custom: true };
      (c.group === "fidele" ? keep : brk).push(p);
    }
  }
  // Teinte cible d'une rupture : dans les teintes du métier, la plus éloignée de la DA actuelle et des ruptures déjà choisies.
  const used = [...cur];
  const ruptureHue = (pr) => {
    const own = pr.lch[pr.iAccent][2];
    const cands = [own];
    for (const [a, b] of type?.hues.prefer || []) { const span = (b - a + 360) % 360; for (let i = 0; i <= 4; i++) cands.push((a + (span * i) / 4) % 360); }
    if (!(type?.hues.prefer || []).length) for (let d = 60; d < 360; d += 30) cands.push((own + d) % 360);
    const ok = cands.filter((h) => !(type?.hues.avoid || []).some((r) => inRange(h, r)));
    const score = (h) => (used.length ? Math.min(...used.map((u) => Math.abs(hueDelta(h, u)))) : 180) - (h === own ? 0 : 5);
    const h = (ok.length ? ok : cands).sort((x, y) => score(y) - score(x))[0];
    used.push(h);
    return h;
  };
  const build = (p, brand) => {
    let stops = p.stops, adaptNote = "";
    if (type) {
      const pr0 = profile(p.stops);
      const ti = brk.indexOf(p);
      // Une création est déjà pensée pour le projet : on ne fait pas tourner ses teintes, on la borne seulement au type.
      const target = brand ? parseColor(brand).lch[2] : p.custom ? null : (args._targets && ti > -1 && args._targets[ti] !== undefined ? args._targets[ti] : ruptureHue(pr0));
      const ad = adaptRamp(p.stops, type, target, brand ? 45 : 30);
      stops = ad.stops;
      adaptNote = `adaptée au type « ${type.name} » : teinte ${ad.rot >= 0 ? "+" : ""}${ad.rot}°, clarté ${ad.lTo.map((x) => x.toFixed(2)).join("–")}`;
    }
    const tok = deriveTokens(stops, brand, type);
    const label = (p.custom ? `Création pour ce projet${brand ? ", accent = ta couleur de marque" : ""}`
      : brand ? `Structure « ${p.name} », accent = ta couleur de marque` : `Rupture : structure « ${p.name} », nouvelle direction`) + (adaptNote ? ` — ${adaptNote}` : "");
    return { ...p, stops, sourceStops: type && !p.custom ? p.stops : null, ...tok, label, gradient: gradientCss(p.id, stops, tok.profile.family), fx: effectInfo(p, type), check: verify(tok) };
  };
  const kItems = keep.map((p) => build(p, args.brand)), bItems = brk.map((p) => build(p, null));
  let darkFirst = !!args["dark-first"];
  if (args.current) { const c = parseColor(themes(readFileSync(args.current, "utf8"))[0].vars["--bg-canvas"] || ""); if (c && c.lch[0] < 0.5) darkFirst = true; }
  const groups = [
    { title: "Fidèles à ta marque", sub: "Ta couleur de marque reste l'accent. Changent : la température des neutres, le dégradé signature et la texture.", html: kItems.map((it) => proposalCard(it, darkFirst, notes)).join("\n") },
    { title: "Ruptures", sub: "D'autres directions, palette complète. Elles sortent volontairement de ton identité actuelle : pour une refonte, une version saisonnière, une sous-marque, ou simplement pour comparer.", html: bItems.map((it) => proposalCard(it, darkFirst, notes)).join("\n") },
  ];
  const intro = "Propositions dérivées de la bibliothèque de palettes. Les contrastes de chaque proposition sont calculés, pas estimés. Rien n'est appliqué tant que tu n'as pas choisi — tu peux aussi mélanger (la palette de l'une, la texture d'une autre).";
  mkdirSync(dirname(args.out), { recursive: true });
  writeFileSync(args.out, previewHtml(groups, args.current ? currentColumn(args.current, notes) : "", intro));
  console.log(`Aperçu écrit : ${args.out}`);
  for (const [g, list] of [["fidèle", kItems], ["rupture", bItems]]) list.forEach((it) => console.log(`- ${g.padEnd(8)} ${it.id.padEnd(16)} ${it.profile.family.padEnd(13)} ${it.check.failures ? `${it.check.failures} échec(s)` : "contrastes OK"}`));
} else if (cmd === "add") {
  if (!args.lib.length) die("Donner --lib <fichier.json> (bibliothèque utilisateur).");
  if (!args.name || !args.stops) die("Donner --name et --stops.");
  const stops = String(args.stops).split(",").map((s) => s.trim());
  if (stops.length < 2 || stops.length > 9) die("Entre 2 et 9 arrêts.");
  stops.forEach((s) => { if (!parseColor(s)) die(`Couleur illisible : ${s}`); });
  const file = args.lib[args.lib.length - 1];
  const data = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { version: 1, palettes: [] };
  const id = slug(args.name);
  if (lib.some((p) => p.id === id)) die(`Une palette « ${id} » existe déjà.`);
  const entry = { id, name: args.name, stops: stops.map((s) => (s.startsWith("#") ? s.toUpperCase() : s)) };
  if (args.effect) entry.effect = { type: args.effect, params: {} };
  if (args.tags) entry.tags = String(args.tags).split(",").map((t) => t.trim());
  if (args.source) entry.source = args.source;
  data.palettes.push(entry);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
  const pr = profile(entry.stops);
  console.log(`Ajoutée à ${file} : ${id} (famille ${pr.family}, ${data.palettes.length} palette(s) utilisateur).`);
} else {
  console.log(readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1, 13).join("\n").replace(/^\/\/ ?/gm, ""));
  process.exit(cmd ? 2 : 0);
}
