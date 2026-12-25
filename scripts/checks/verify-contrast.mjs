#!/usr/bin/env node
/** Text and background pairs meet WCAG AA in every theme. Pairs are listed in kit.config.json -> contrast. */
import { config, finish, read } from "./lib.mjs";

const { file, pairs } = config.contrast;
const css = read(file).replace(/\/\*[\s\S]*?\*\//g, "");
const vars = (selector) => {
  const out = {};
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g))
    if (m[1].split(",").some((s) => s.trim() === selector)) for (const v of m[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+)/g)) out[v[1]] = v[2].trim();
  return out;
};
const rgb = (value) => {
  let m = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (m) return (m[1].length === 3 ? [...m[1]].map((c) => c + c) : m[1].match(/../g)).map((h) => parseInt(h, 16));
  m = value.match(/^(?:rgb\()?\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)\s*\)?$/);
  return m ? m.slice(1, 4).map(Number) : null;
};
const light = (c) => c.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const problems = [];
const root = vars(":root");
let n = 0;
for (const { theme, text, on, min = 4.5 } of pairs) {
  const v = { ...root, ...vars(theme) };
  const resolve = (name, seen = 0) => {
    const ref = v[name]?.match(/^var\((--[\w-]+)\)$/);
    return ref && seen < 5 ? resolve(ref[1], seen + 1) : v[name];
  };
  const a = rgb(resolve(text) ?? "");
  const b = rgb(resolve(on) ?? "");
  if (!a || !b) {
    problems.push(`${theme}: cannot read ${!a ? text : on} (use #hex or R G B)`);
    continue;
  }
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
  const ratio = (hi + 0.05) / (lo + 0.05);
  n++;
  if (ratio < min) problems.push(`${theme}: ${text} on ${on} is ${ratio.toFixed(2)}:1, needs ${min}:1`);
}
finish("verify:contrast", problems, `${n} colour pair(s) readable`);
