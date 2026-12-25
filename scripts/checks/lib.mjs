/** Shared by every check: settings, file lists, shrink-only counts, one way to report. */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** KIT_ROOT lets the self-test point a check at a planted folder. */
export const ROOT = process.env.KIT_ROOT ? resolve(process.env.KIT_ROOT) : resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const has = (rel) => existsSync(join(ROOT, rel));
export const read = (rel) => readFileSync(join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
export const readJson = (rel, fallback) => {
  if (!has(rel)) {
    if (fallback === undefined) throw new Error(`${rel} is missing`);
    return fallback;
  }
  return JSON.parse(read(rel));
};
export const writeJson = (rel, value) => {
  mkdirSync(dirname(join(ROOT, rel)), { recursive: true });
  writeFileSync(join(ROOT, rel), JSON.stringify(value, null, 2) + "\n");
};
export const config = readJson("kit.config.json");
export const lineOf = (text, index) => text.slice(0, index).split("\n").length;

const NEVER = /(^|\/)(node_modules|dist|build|\.git|\.venv|venv|__pycache__|coverage|test-results|playwright-report|\.next)(\/|$)/;
let cached;
/** Files git knows plus new ones it does not ignore; a plain folder walk outside git. */
export function files() {
  if (cached) return cached;
  let list;
  try {
    const top = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    if (resolve(top) !== ROOT && relative(top, ROOT).startsWith("..")) throw new Error("outside");
    list = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "-z"], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28 }).split("\0").filter(Boolean);
  } catch {
    const walk = (d) => readdirSync(d).flatMap((n) => {
      const p = join(d, n);
      const rel = relative(ROOT, p).split("\\").join("/");
      if (NEVER.test(rel)) return [];
      return statSync(p).isDirectory() ? walk(p) : [rel];
    });
    list = walk(ROOT);
  }
  cached = [...new Set(list)].filter((f) => !NEVER.test(f) && existsSync(join(ROOT, f)) && statSync(join(ROOT, f)).isFile()).sort();
  return cached;
}
const under = (f, dir) => dir && (dir === "." || f === dir || f.startsWith(dir.replace(/\/$/, "") + "/"));
export const isTest = (f) => (config.paths.tests ?? []).some((d) => under(f, d)) || /(\.|_|\/)(test|spec)s?\.[a-z]+$|(^|\/)test_[^/]+\.py$|(^|\/)conftest\.py$/.test(f);
export const webFiles = () => files().filter((f) => under(f, config.paths.web) && /\.(tsx?|jsx?|mjs|vue|svelte)$/.test(f) && !isTest(f));
export const pyFiles = () => files().filter((f) => under(f, config.paths.python) && f.endsWith(".py") && !isTest(f));
export const cssFiles = () => files().filter((f) => under(f, config.paths.web) && /\.(css|scss)$/.test(f));
export const testFiles = () => files().filter((f) => isTest(f) && /\.(py|[mc]?[jt]sx?)$/.test(f));
export const shellFiles = () => files().filter((f) => /\.sh$/.test(f) || /^\.githooks\//.test(f));

/** Print every problem and leave with 1, or say what passed. */
export function finish(name, problems, ok) {
  if (problems.length) {
    console.error(`${name}: FAIL - ${problems.length} problem(s)`);
    for (const p of problems) console.error(`  x ${p}`);
    process.exit(1);
  }
  console.log(`${name}: PASS - ${ok}`);
}

/**
 * Shrink-only counts. `now` is {rule: {file: n}}. A count may fall, never rise; a new file starts at 0.
 * --adopt writes the first baseline of an existing app; --update writes smaller numbers and refuses larger ones.
 */
export function ratchet(name, rel, now, explain) {
  const adopt = process.argv.includes("--adopt");
  const update = process.argv.includes("--update");
  const base = readJson(rel, {});
  const problems = [];
  const fell = [];
  for (const [rule, byFile] of Object.entries(now)) {
    const was = base[rule] ?? {};
    for (const [f, n] of Object.entries(byFile)) if (n > (was[f] ?? 0)) problems.push(explain(rule, f, was[f] ?? 0, n));
    for (const [f, n] of Object.entries(was)) if ((byFile[f] ?? 0) < n) fell.push(`${f}: ${rule} ${n} -> ${byFile[f] ?? 0}`);
  }
  const clean = Object.fromEntries(Object.entries(now).filter(([, f]) => Object.keys(f).length).map(([r, f]) => [r, Object.fromEntries(Object.entries(f).sort())]));
  if (adopt) {
    if (has(rel)) finish(name, [`${rel} already exists: --adopt is for the first run only`], "");
    writeJson(rel, clean);
    console.log(`${name}: first counts written to ${rel}. From now on they may only fall.`);
    process.exit(0);
  }
  if (update) {
    if (problems.length) finish(name, ["--update never raises a count:", ...problems], "");
    writeJson(rel, clean);
    console.log(`${name}: smaller counts written to ${rel}`);
    process.exit(0);
  }
  if (fell.length) problems.push(`counts fell - run this check with --update and commit ${rel}:\n      ${fell.join("\n      ")}`);
  return problems;
}
export const total = (byFile) => Object.values(byFile ?? {}).reduce((a, b) => a + b, 0);
