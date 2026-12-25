#!/usr/bin/env node
/** Proves every check both ways: it passes on good files and fails on a planted fault. Works in temporary folders only. */
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { RULES, scan } from "./patterns.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const APP = resolve(HERE, "../..");
const made = [];
let passed = 0;
const failures = [];
const expect = (name, ok, detail = "") => { if (ok) passed++; else failures.push(`${name}${detail ? `\n      ${detail.trim().split("\n").join("\n      ")}` : ""}`); };
const put = (dir, files) => { for (const [f, text] of Object.entries(files)) { if (text === null) { rmSync(join(dir, f), { force: true }); continue; } mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), text); } };
const box = (files) => { const dir = mkdtempSync(join(tmpdir(), "kit-selftest-")); made.push(dir); put(dir, files); return dir; };
const J = (v) => JSON.stringify(v, null, 2);
const run = (check, dir, args = [], env = {}) => { const r = spawnSync(process.execPath, [join(HERE, `${check}.mjs`), ...args], { env: { ...process.env, KIT_ROOT: dir, ...env }, encoding: "utf8" }); return { code: r.status, out: `${r.stdout}${r.stderr}` }; };
const config = { paths: { web: "web", python: "py", tests: ["tests"] }, app: { productionBranch: "main" } };
const covered = new Set();

/** good: files that pass. bad: [what, changed files, words the failure must contain]. */
function prove(check, good, bad, { settings = {}, args = [], env = {}, prep } = {}) {
  covered.add(check);
  const base = { "kit.config.json": J({ ...config, ...settings }), ...good };
  const make = (extra) => { const dir = box({ ...base, ...extra }); prep?.(dir); return dir; };
  const ok = run(check, make({}), args, env);
  expect(`${check}: passes good files`, ok.code === 0, ok.out);
  for (const [what, change, words] of bad) {
    const r = run(check, make(change), args, env);
    expect(`${check}: catches ${what}`, r.code === 1 && r.out.includes(words), `exit ${r.code}, wanted "${words}"\n${r.out}`);
  }
}

// ---- patterns: each rule on its own examples, then the counts
for (const rule of RULES) {
  for (const b of rule.bad) expect(`pattern ${rule.id}: catches ${J(b)}`, scan(rule, b).length > 0);
  for (const g of rule.good) expect(`pattern ${rule.id}: allows ${J(g)}`, scan(rule, g).length === 0);
}
const patternGood = { "web/a.tsx": "export const A = () => <p>Hi</p>;\n// alert('only a note')\n", "py/a.py": '"""date.today() in words"""\nX = 1\n' };
prove("verify-patterns", patternGood, [
  ["a new fault", { "web/b.tsx": 'alert("x");\n' }, "native-dialog"],
  ["one more than allowed", { "web/a.tsx": 'alert("x");\nalert("y");\n', "kit/baselines/patterns.json": J({ "native-dialog": { "web/a.tsx": 1 } }) }, "1 allowed, 2 found"],
  ["a count that fell but was not written down", { "kit/baselines/patterns.json": J({ "native-dialog": { "web/a.tsx": 2 } }) }, "--update"],
  ["a rule switched off without a reason", { "kit.config.json": J({ ...config, patterns: { off: { "native-dialog": "" } } }) }, "without a reason"],
]);
{
  const dir = box({ "kit.config.json": J(config), "web/a.tsx": 'alert("x");\n// kit-ok(native-date): old browser page\nconst i = <input type="date" />;\n' });
  expect("patterns: --adopt records what is there", run("verify-patterns", dir, ["--adopt"]).code === 0 && run("verify-patterns", dir).code === 0);
  expect("patterns: kit-ok with a reason is allowed", !readFileSync(join(dir, "kit/baselines/patterns.json"), "utf8").includes("native-date"));
  put(dir, { "web/a.tsx": 'alert("x");\nalert("y");\n' });
  expect("patterns: --update never raises", run("verify-patterns", dir, ["--update"]).code === 1);
  expect("patterns: --adopt works once", run("verify-patterns", dir, ["--adopt"]).code === 1);
  put(dir, { "web/a.tsx": "export {};\n" });
  expect("patterns: --update lowers", run("verify-patterns", dir, ["--update"]).code === 0 && run("verify-patterns", dir).code === 0);
}

// ---- repository. Fake secrets are put together here so that this file holds none.
prove("verify-secrets", { "a.env.example": "SECRET_KEY=\n", "py/a.py": 'password = os.environ["P"]\nx = {"password": "input[type=password]"}\nurl = "postgresql://postgres:testpw@127.0.0.1/x"\n' }, [
  ["a private key", { "k.txt": `-----BEGIN ${"PRIVATE KEY"}-----\n` }, "private key"],
  ["a cloud key", { "k.txt": `AKIA${"ABCDEFGHIJKLMNOP"}\n` }, "AWS key"],
  ["a password in code", { "py/b.py": `pass${"word"} = "${"Tr0ub4dor-and-3"}"\n` }, "password in code"],
  ["a live database address", { "b.md": `postgresql://app:${"hunter2zz"}@10.1.2.3/app\n` }, "database address"],
  ["a settings file", { ".env": "A=1\n" }, "must not be in the repository"],
]);
prove("verify-ai-anchors", Object.fromEntries([...["CLAUDE.md", "AGENTS.md", "GEMINI.md"].map((f) => [f, "x\n<!-- rules:start -->\nspecs/t/01_a.md\n<!-- rules:end -->\n"]), ["specs/t/01_a.md", "a"], [".claude/settings.json", J({ permissions: { allow: ["Bash(git status:*)"] } })]]), [
  ["different rules", { "GEMINI.md": "<!-- rules:start -->\nother specs/t/01_a.md\n<!-- rules:end -->\n" }, "GEMINI.md differs"],
  ["an unlisted spec", { "specs/t/02_b.md": "b" }, "02_b.md is not listed"],
  ["a risky permission", { ".claude/settings.json": J({ permissions: { allow: ["Bash(git push:*)"] } }) }, "pre-allows"],
]);
const spec = (n) => `# x\n\n**Spec Identifier**: \`SPEC-${n}\`\n`;
prove("verify-specs", { "package.json": J({ scripts: { "verify:a": "x" } }), "specs/a/11_d.md": `${spec(11)}\n\`verify:a\`\n`, "docs/App_260101_1000_x.md": "SPEC-11\n" }, [
  ["a plan with no spec", { "docs/App_260101_1000_x.md": "nothing\n" }, "cites no SPEC-NN"],
  ["a spec that does not exist", { "docs/App_260101_1000_x.md": "SPEC-99\n" }, "SPEC-99 does not exist"],
  ["the same id twice", { "specs/a/12_e.md": spec(11) }, "already used"],
  ["a command missing from the list", { "package.json": J({ scripts: { "verify:a": "x", "verify:new": "x" } }) }, "`verify:new` is not in the list"],
]);
const row = "| [A1](items/A1.md) | One | Open |\n";
const head = "| ID | Title | Status |\n|---|---|---|\n";
const item = "# A1\n\n**Status:** Open\n**Held by:** nothing external\n\n## Tasks\n";
prove("verify-backlog", { "plans/Backlog_pending.md": head + row, "plans/items/A1.md": item }, [
  ["an item that is not listed", { "plans/items/A2.md": item }, "A2.md is not in"],
  ["a row without a file", { "plans/items/A1.md": null }, "has no item file"],
  ["no Held by line", { "plans/items/A1.md": "**Status:** Open\n" }, "Held by"],
  ["an item waiting for a release", { "plans/items/A1.md": item.replace("nothing external", "next deploy") }, "Releasing is not part of done"],
  ["pending and archived", { "plans/archive/A1.md": item }, "both pending and archived"],
]);
prove("verify-docs-links", { "a.md": "[b](b.md) [w](https://x.test) `[no](gone.md)`\n", "b.md": "b" }, [["a dead link", { "a.md": "\n[b](gone.md)\n" }, "a.md:2 -> gone.md"]]);
const git = (dir, ...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "-c", "core.autocrlf=false", "-c", "core.hooksPath=/dev/null", ...a], { cwd: dir, stdio: "pipe" });
{
  covered.add("verify-line-endings");
  const dir = box({ "kit.config.json": J(config), "a.txt": "one\r\ntwo\r\n", "b.txt": "one\ntwo\n" });
  git(dir, "init", "-q"); git(dir, "add", "a.txt", "b.txt", "kit.config.json"); git(dir, "commit", "-qm", "x");
  put(dir, { "a.txt": "one\r\n2\r\n" });
  expect("verify-line-endings: passes an ordinary change", run("verify-line-endings", dir).code === 0);
  put(dir, { "a.txt": "one\n2\n" });
  const r = run("verify-line-endings", dir);
  expect("verify-line-endings: catches a conversion", r.code === 1 && r.out.includes("was CRLF, is now LF"), r.out);
  put(dir, { "a.txt": "one\r\ntwo\r\n", "b.txt": "one\r\ntwo\n" });
  expect("verify-line-endings: catches mixed endings", run("verify-line-endings", dir).out.includes("is now mixed"));
}
prove("verify-wiring", { "package.json": J({ scripts: { "verify:all": "node scripts/checks/verify-all.mjs", "verify:a": "node scripts/checks/verify-a.mjs" } }), "scripts/checks/verify-a.mjs": "", ".githooks/pre-commit": "verify:secrets", ".githooks/pre-push": "verify:all", "release.sh": "npm run verify:all" }, [
  ["a check that never runs", { "scripts/checks/verify-b.mjs": "" }, "verify-b.mjs has no command"],
  ["a hook without its check", { ".githooks/pre-push": "true" }, "pre-push no longer runs"],
  ["a release script without the checks", { "release.sh": "true" }, "release.sh no longer runs"],
], { settings: { release: { script: "release.sh" } } });
const inDays = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const renew = (date) => ({ "kit/registers/renewals.json": J({ items: [{ what: "Domain", date, how: "registrar" }] }) });
prove("verify-renewals", renew(inDays(90)), [["a date that is near", renew(inDays(5)), "runs out in"], ["a date that has passed", renew(inDays(-5)), "ran out"], ["a missing date", renew(""), "needs what, date"]]);
prove("verify-size", { "web/a.ts": "x\n".repeat(5) }, [["a file over the limit", { "web/a.ts": "x\n".repeat(30) }, "over the limit"]], { settings: { size: { web: 10, python: 10 } } });

// ---- web
prove("verify-env-example", { ".env.example": "VITE_API=\nDB=\n", "web/a.ts": "import.meta.env.VITE_API", "py/a.py": 'os.environ["DB"]' }, [
  ["a setting nobody named", { "py/a.py": 'os.getenv("OTHER_ONE")' }, "OTHER_ONE"],
  ["a secret built into the page", { ".env.example": "VITE_API=\nDB=\nVITE_SECRET=\n", "web/a.ts": "import.meta.env.VITE_SECRET" }, "built into the public page"],
]);
const icons = { icons: { listFile: "index.html", listPattern: 'icon_names=([^&"]+)', usePatterns: ['icon="([a-z0-9_]+)"'], unusedCeiling: 0 } };
prove("verify-icons", { "index.html": "x?icon_names=add,edit&y", "web/a.tsx": '<B icon="add" /><B icon="edit" />' }, [["an icon that is not loaded", { "web/a.tsx": '<B icon="add" /><B icon="edit" /><B icon="gone" />' }, '"gone"'], ["icons nobody uses", { "web/a.tsx": '<B icon="add" />' }, "not used"]], { settings: icons });
const css = (dark) => `:root { --bg: #ffffff; --ink: #222; } .dark { --bg: #111111; --ink: ${dark}; }`;
prove("verify-contrast", { "s.css": css("240 240 240") }, [["grey on black", { "s.css": css("#444444") }, "needs 4.5:1"], ["a colour it cannot read", { "s.css": css("tomato") }, "cannot read"]], { settings: { contrast: { file: "s.css", pairs: [":root", ".dark"].map((theme) => ({ theme, text: "--ink", on: "--bg" })) } } });
const list = "export const A = () => <ul>{rows.map((r) => <li key={r.id}>{r.n}</li>)}</ul>;";
const reg = (lists, owedCeiling = 0) => ({ "kit/registers/lists.json": J({ owedCeiling, lists }) });
prove("verify-lists", { "web/a.tsx": list, ...reg({ "web/a.tsx::rows": { status: "bounded", why: "12 months" } }) }, [
  ["a list nobody registered", reg({}), "is a new list"],
  ["paging that is not there", reg({ "web/a.tsx::rows": { status: "paged" } }), "has no paging"],
  ["a list that is gone", { "web/a.tsx": "export {}" }, "registered but gone"],
  ["one more list owed", reg({ "web/a.tsx::rows": { status: "owed", why: "later" } }), "rose to 1"],
]);

// ---- server, image, cloud
const route = (dep) => `router = APIRouter()\n@router.get("/people")\nasync def people(db: S = Depends(get_db)${dep}):\n    return []\n`;
prove("verify-routes", { "py/a.py": route(", u: U = Depends(get_current_user)") }, [["a route anyone can call", { "py/a.py": route("") }, "GET /people @ py/a.py has no gate"], ["a stale entry", { "kit/registers/public-routes.json": J({ "GET /old @ py/a.py": "why" }) }, "gated or gone"]], { settings: { routes: { gates: ["Depends\\(\\s*(?:get_current_user|require_\\w+)"] } } });
{
  const dir = box({ "kit.config.json": J({ ...config, routes: { gates: ["Depends\\(get_current_user"] } }), "py/a.py": 'router = APIRouter(prefix="/x", dependencies=[Depends(get_current_user)])\n@router.post("/a")\ndef a():\n    pass\n@router.get("/open")\ndef b():\n    pass\n' });
  expect("verify-routes: a gate on the router covers its routes", run("verify-routes", dir).code === 0);
}
prove("verify-python-imports", { "py/__init__.py": "", "py/a.py": "from . import b\nfrom .c.d import X\n", "py/b.py": "", "py/c/d.py": "X = 1\n" }, [["one dot too many", { "py/c/d.py": "from ...b import X\n" }, "is not there"]]);
const mig = (id, down, body = "op.add_column('t', x)") => `revision = "${id}"\ndown_revision = ${down}\ndef upgrade():\n    ${body}\ndef downgrade():\n    op.drop_column('t', 'x')\n`;
prove("verify-migrations", { "m/1.py": mig("a", "None"), "m/2.py": mig("b", '"a"') }, [
  ["two heads", { "m/3.py": mig("c", '"a"') }, "2 heads"],
  ["a missing parent", { "m/3.py": mig("c", '"zz"') }, "does not exist"],
  ["a drop without a reason", { "m/3.py": mig("c", '"b"', "op.drop_column('t', 'y')") }, "needs a reason"],
  ["an entry that is no longer true", { "kit/registers/destructive-migrations.json": J({ a: "old" }) }, "remove it"],
], { settings: { migrations: { kind: "alembic", dir: "m" } } });
const table = "create table people (id int);\n";
prove("verify-migrations", { "m/001_a.sql": `${table}alter table people enable row level security;\n` }, [
  ["a table without row security", { "m/001_a.sql": table }, "never turns row level security on"],
  ["the same number twice", { "m/001_b.sql": "select 1;" }, "already used"],
  ["a drop without a reason", { "m/002_b.sql": "alter table people drop column x;" }, "needs a reason"],
], { settings: { migrations: { kind: "sql", dir: "m" } } });
const docker = "FROM python:3.12.8-slim\nCOPY app app\nUSER app\n";
prove("verify-image", { Dockerfile: docker, ".dockerignore": ".env\ntests/\n" }, [
  ["an image without a fixed version", { Dockerfile: docker.replace(":3.12.8-slim", "") }, "no fixed version"],
  ["root", { Dockerfile: docker.replace("USER app", "") }, "runs as root"],
  ["tests in the image", { ".dockerignore": ".env\n" }, "must list tests"],
  ["a secret in the image", { Dockerfile: `${docker}ENV DB_PASSWORD=abc\n` }, "secret in ENV DB_PASSWORD"],
], { settings: { image: { dockerfile: "Dockerfile", mustIgnore: [".env", "tests"] } } });
const build = (env, sec = "DATABASE_URL=db:latest", acc = "- --service-account=x\n") => `- run\n- deploy\n${acc}- --set-env-vars=${env}\n- --set-secrets=${sec}\n`;
prove("verify-cloud-config", { "b.yaml": build("^|^ENVIRONMENT=production|ORIGINS=https://a.test") }, [
  ["a forgotten setting", { "b.yaml": build("ORIGINS=https://a.test") }, "ENVIRONMENT is not set"],
  ["a secret as a plain setting", { "b.yaml": build("ENVIRONMENT=production,SMTP_PASSWORD=x") }, "SMTP_PASSWORD is a plain setting"],
  ["a missing secret", { "b.yaml": build("ENVIRONMENT=production", "OTHER=x:latest") }, "secret DATABASE_URL"],
  ["open origins", { "b.yaml": build("^|^ENVIRONMENT=production|ORIGINS=*") }, "origins contain"],
  ["the default account", { "b.yaml": build("ENVIRONMENT=production", undefined, "") }, "--service-account"],
], { settings: { cloud: { buildFile: "b.yaml", requiredEnv: ["ENVIRONMENT"], requiredSecrets: ["DATABASE_URL"] } } });
const headers = (drop, ignore = []) => J({ hosting: { ignore, headers: [{ source: "**", headers: [["X-Content-Type-Options", "nosniff"], ["X-Frame-Options", "DENY"], ["Referrer-Policy", "same-origin"], ["Permissions-Policy", "camera=()"], ["Strict-Transport-Security", "max-age=31536000"], ["Cache-Control", "no-cache"]].filter(([k]) => k !== drop).map(([key, value]) => ({ key, value })) }] } });
prove("verify-hosting-headers", { "firebase.json": headers() }, [["a missing header", { "firebase.json": headers("X-Frame-Options") }, "x-frame-options"], ["cached pages", { "firebase.json": headers("Cache-Control") }, "no-cache"], ["dot-folders left out", { "firebase.json": headers(null, ["**/.*"]) }, "security.txt"]]);

// ---- tools: stand-ins answer for ruff, mypy, npm and pip-audit
const tool = (text) => `#!/bin/sh\n${text}\n`;
const exe = (f) => (dir) => chmodSync(join(dir, f), 0o755);
const lint = (ruff, mypy) => ({ "api/.venv/bin/python": tool(`case "$2" in ruff) echo '${ruff}';; mypy) echo '${mypy}';; esac`) });
prove("verify-python-static", { ...lint("[1]", "Found 2 errors in 1 file"), "kit/baselines/python-static.json": J({ ruff: { app: 1 }, mypy: { app: 2 } }) }, [
  ["one more finding", lint("[1,2]", "Found 2 errors in 1 file"), "2 findings (ceiling 1)"],
  ["a tool that did not run", lint("", "Success"), "ruff did not run"],
], { settings: { pythonStatic: { cwd: "api", target: "app" } }, prep: exe("api/.venv/bin/python") });
{
  const vuln = J({ vulnerabilities: { lib: { severity: "high" } } });
  const exc = (expires) => ({ "kit/registers/dependency-exceptions.json": J({ "npm:.:lib": { reason: "not reachable", expires } }) });
  covered.add("verify-dependency-audit");
  const dir = box({ "kit.config.json": J({ ...config, audit: { npm: ["."] } }), "bin/npm": tool(`cat <<'X'\n${vuln}\nX`), ...exc(inDays(9)) });
  exe("bin/npm")(dir);
  const env = { PATH: `${join(dir, "bin")}:${process.env.PATH}` };
  expect("verify-dependency-audit: allows a dated exception", run("verify-dependency-audit", dir, [], env).code === 0);
  put(dir, exc(inDays(-1)));
  expect("verify-dependency-audit: catches an exception that ended", run("verify-dependency-audit", dir, [], env).out.includes("ended on"));
  put(dir, { "kit/registers/dependency-exceptions.json": "{}" });
  expect("verify-dependency-audit: catches a vulnerability", run("verify-dependency-audit", dir, [], env).code === 1);
  put(dir, { "bin/npm": tool("echo broken") });
  expect("verify-dependency-audit: fails when the audit did not run", run("verify-dependency-audit", dir, [], env).out.includes("did not run"));
}

// ---- the command that runs them all
{
  covered.add("verify-all");
  const files = (scripts, extra = {}) => ({ "package.json": J({ scripts }), "kit.config.json": J({ ...config, ...extra }) });
  expect("verify-all: passes", run("verify-all", box(files({ "verify:a": "true" }))).code === 0);
  expect("verify-all: one failure fails it", run("verify-all", box(files({ "verify:a": "true", "verify:b": "false" }))).code === 1);
  const na = run("verify-all", box(files({ "verify:a": "false" }, { notApplicable: { "verify:a": "no such part" } })));
  expect("verify-all: what does not apply is shown as NOT RUN", na.code === 0 && na.out.includes("NOT RUN  verify:a  (no such part)"), na.out);
  expect("verify-all: no reason, no exception", run("verify-all", box(files({ "verify:a": "true" }, { notApplicable: { "verify:a": "" } }))).code === 1);
  expect("verify-all: a suite without its database fails", run("verify-all", box(files({}, { suites: [{ name: "t", run: ["true"], needs: ["KIT_NOT_SET"] }] }))).code === 1);
}

// ---- Claude Code hook
const hook = join(APP, ".claude/hooks/guard-bash.mjs");
if (!existsSync(hook)) expect("the Claude Code hook is there", false);
else {
  const ask = (command) => spawnSync(process.execPath, [hook], { input: J({ tool_input: { command } }), encoding: "utf8" }).status;
  for (const c of ["pkill -f vite", "cd x && git stash", "git add -A", "git add .", "git reset --hard", "git clean -fd", "git checkout -- .", "git commit -am 'x'", "git commit -m 'x' --no-verify", "git push --force", "sed -i '' s/a/b/ f", "git -C ../x stash pop"]) expect(`hook: stops ${c}`, ask(c) === 2);
  for (const c of ["git status", "git stash list", "git add docs/a.md", "git commit -m 'never git stash; or pkill'", "git push --force-with-lease", "echo 'pkill -f x'", "git checkout feature/a", "git commit --amend -m x", "cat <<'EOF'\ngit stash\nEOF"]) expect(`hook: allows ${c}`, ask(c) === 0);
}

// ---- backlog scripts, run on a copy
{
  const dir = box({ "kit.config.json": J(config), "plans/Backlog_pending.md": head, "plans/ITEM_TEMPLATE.md": "# {{ID}} {{TITLE}}\n\n**Status:** Not started\n**Held by:** nothing external\n\n- [ ] Build\n\n## Completion note\n\n_Say it._\n", "plans/items/.gitkeep": "", "plans/archive/.gitkeep": "" });
  const kit = join(APP, "scripts/kit");
  const node = (script, ...a) => spawnSync(process.execPath, [join(kit, script), ...a], { env: { ...process.env, KIT_ROOT: dir }, encoding: "utf8" });
  node("new-item.mjs", "First $& thing"); node("new-item.mjs", "Second");
  expect("new-item: two items, valid backlog", existsSync(join(dir, "plans/items/A2.md")) && run("verify-backlog", dir).code === 0);
  expect("new-item: the title is kept as typed", readFileSync(join(dir, "plans/items/A1.md"), "utf8").includes("First $& thing"));
  expect("archive-item: refuses open tasks", node("archive-item.mjs", "A1").status === 1);
  put(dir, { "plans/items/A1.md": "**Status:** Done\n- [x] Build\n\n## Completion note\n\n_Say it._\n" });
  expect("archive-item: refuses an empty note", node("archive-item.mjs", "A1").status === 1);
  put(dir, { "plans/items/A1.md": "**Status:** Done\n- [x] Build\n\n## Completion note\n\nRan the tests.\n" });
  expect("archive-item: moves the item", node("archive-item.mjs", "A1").status === 0 && existsSync(join(dir, "plans/archive/A1.md")) && run("verify-backlog", dir).code === 0);
  node("new-item.mjs", "Third");
  expect("new-item: never reuses a number", existsSync(join(dir, "plans/items/A3.md")));
}

for (const f of readdirSync(HERE).filter((f) => /^verify-.*\.mjs$/.test(f))) expect(`${f} is proven here`, covered.has(f.slice(0, -4)));
for (const dir of made) if (dir.startsWith(tmpdir())) rmSync(dir, { recursive: true, force: true });
if (failures.length) {
  console.error(`selftest: FAIL - ${failures.length} of ${passed + failures.length}`);
  for (const f of failures) console.error(`  x ${f}`);
  process.exit(1);
}
console.log(`selftest: PASS - ${passed} proofs, every check caught its planted fault`);
