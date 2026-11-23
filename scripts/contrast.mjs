/**
 * Reads the light-mode tokens straight out of src/styles.css and prints WCAG
 * contrast for every pair the page actually puts together. Run it after any
 * palette change — a "high contrast" claim is a number, not an opinion.
 *
 *   node scripts/contrast.mjs
 */
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");

/** First `oklch(L C H)` definition of each token wins, so `.dark` never leaks in. */
const tokens = {};
for (const m of css.matchAll(/--([a-z0-9-]+):\s*oklch\(([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)/g)) {
  if (!(m[1] in tokens)) tokens[m[1]] = { L: +m[2], C: +m[3], H: +m[4] };
}

/** OKLCH → linear sRGB → relative luminance (the WCAG numerator, minus 0.05). */
function luminance({ L, C, H }) {
  const h = (H * Math.PI) / 180;
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);

  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;

  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];

  const [r, g, bl] = rgb.map((v) => Math.min(1, Math.max(0, v)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
}

function ratio(fg, bg) {
  const a = luminance(tokens[fg]);
  const b = luminance(tokens[bg]);
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
}

const PAIRS = [
  ["foreground", "background", 7, "body copy"],
  ["ink", "paper", 7, "hero reverse"],
  ["copper", "paper", 7, "accent text / links (AAA)"],
  ["copper", "background", 7, "accent text on page (AAA)"],
  ["muted-foreground", "background", 7, "secondary copy (AAA)"],
  ["muted-foreground", "card", 7, "secondary copy in cards"],
  ["primary-foreground", "copper", 4.5, "button label on copper"],
  ["cta-foreground", "cta-from", 4.5, "CTA label on bright amber (top)"],
  ["cta-foreground", "cta-to", 4.5, "CTA label on orange (bottom)"],
  ["pill-foreground", "pill", 7, "lavender pill label"],
  ["copper-soft-foreground", "copper-soft", 7, "success badge"],
  ["ember", "ink", 7, "ember on dark"],
  ["paper", "ink", 7, "paper on ink"],
  ["input", "card", 3, "field border (WCAG 1.4.11)"],
  ["border", "background", 1.5, "hairline rule visibility"],
];

let worst = Infinity;
console.log("pair".padEnd(44), "ratio".padStart(6), " floor", "  verdict");
for (const [fg, bg, floor, label] of PAIRS) {
  if (!tokens[fg] || !tokens[bg]) {
    console.log(`${label}: MISSING TOKEN ${fg}/${bg}`);
    continue;
  }
  const r = ratio(fg, bg);
  worst = Math.min(worst, r / floor);
  const pass = r >= floor ? "pass" : "FAIL";
  console.log(
    `${(label + "  " + fg + " on " + bg).padEnd(44)} ${r.toFixed(2).padStart(6)}:1 ${String(floor).padStart(5)}  ${pass}`,
  );
}
console.log(`\nweakest pair is at ${(worst * 100).toFixed(0)}% of its floor`);
process.exit(worst >= 1 ? 0 : 1);
