// Conversions OKLCH <-> sRGB, contraste WCAG, gamut. Aucune dépendance.

export const toLin = (x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
export const toEnc = (x) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);

export function oklchToLin(L, C, H) {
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

export function linToOklch([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
}

export const inGamut = (lin) => lin.every((x) => x >= -0.0015 && x <= 1.0015);
export const clip = (c) => c.map((x) => Math.min(1, Math.max(0, x)));
export const over = (fg, a, bg) => fg.map((f, i) => toLin(a * toEnc(f) + (1 - a) * toEnc(bg[i])));
export const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
export function ratio(a, b) {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** Écart de teinte signé, dans [-180, 180]. */
export const hueDelta = (a, b) => ((b - a + 540) % 360) - 180;

/** Parse oklch(), #hex, rgb()/rgba(). Renvoie { lin, alpha, lch, inGamut } ou null. */
export function parseColor(raw) {
  const v = String(raw).trim().toLowerCase();
  let m = v.match(/^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?\s*(?:\/\s*([\d.]+)(%?))?\s*\)$/);
  if (m) {
    const L = m[2] ? +m[1] / 100 : +m[1];
    const alpha = m[5] === undefined ? 1 : m[6] ? +m[5] / 100 : +m[5];
    const lin = oklchToLin(L, +m[3], +m[4]);
    return { lin, alpha, lch: [L, +m[3], +m[4]], inGamut: inGamut(lin) };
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
  return null;
}

/** Réduit la chroma jusqu'à entrer dans le gamut sRGB. */
export function fitGamut(L, C, H) {
  let c = C;
  c = Math.floor(c * 1000) / 1000;
  while (c > 0 && !inGamut(oklchToLin(L, c, H))) c = Math.round((c - 0.001) * 1000) / 1000;
  return Math.max(0, c);
}

const num = (x, d) => { const s = (+x).toFixed(d).replace(/0+$/, "").replace(/\.$/, ""); return s === "" || s === "-0" ? "0" : s; };
/** Formate en oklch(). Les valeurs doivent déjà être arrondies (L et C à 3 décimales, H entier) pour que le texte corresponde au calcul. */
export const fmt = (L, C, H, a) => `oklch(${num(L, 3)} ${num(C, 3)} ${Math.round(H)}${a !== undefined && a < 1 ? ` / ${a}` : ""})`;
export const r3 = (x) => Math.round(x * 1000) / 1000;

export function linToHex(lin) {
  return "#" + clip(lin).map((x) => Math.round(toEnc(x) * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
}
