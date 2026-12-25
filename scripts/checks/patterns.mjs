/**
 * The rule list of verify-patterns. Add a rule here instead of writing a new check when "this text must not appear" is
 * enough. `in`: web | css | py | tests | shell. `home`: files allowed to do it (extend in kit.config.json -> homes).
 * `bad` must be caught and `good` must pass: the self-test proves both.
 */
export const RULES = [
  // ---- web: one way to do each job
  { id: "direct-fetch", in: "web", re: /(?<![\w.$])(?:window\.)?fetch\(/g, home: /(^|\/)(api|lib)\/(apiFetch|http|client)\.[jt]sx?$/, use: "the one request function (timeout, sign-in expiry, errors, de-duplication live there)", bad: ['const r = await fetch("/api/x");'], good: ['const r = await apiFetch("/x");', "refetch();"] },
  { id: "other-http-client", in: "web", re: /\bXMLHttpRequest\b|from ["']axios["']/g, use: "the one request function", bad: ['import axios from "axios";'], good: ['import { apiFetch } from "../api/apiFetch";'] },
  { id: "native-dialog", in: "web", re: /\bwindow\.(?:alert|confirm|prompt)\(|(?<![\w.$])(?:alert|prompt)\(/g, use: "the shared confirm pop-up or toast", bad: ['alert("Saved")', 'if (window.confirm("Sure?")) go();'], good: ['await confirm({ title: "Delete office" });'] },
  { id: "native-date", in: "web", re: /type=["']date["']/g, home: /\/ui\//, use: "the shared date box (one format, one theme)", bad: ['<input type="date" />'], good: ["<DateInput value={d} />"] },
  { id: "own-popup", in: "web", re: /\bfixed inset-0\b/g, home: /\/ui\/Modal\.|ConfirmDialog/, use: "the shared pop-up (focus, Escape, screen readers)", bad: ['<div className="fixed inset-0 bg-black/50">'], good: ["<Modal open title='Edit'>"] },
  { id: "own-date-format", in: "web", re: /\.toLocale(?:Date|Time)String\(/g, home: /(^|\/)(utils|lib)\//, use: "the shared date formatter", bad: ["{d.toLocaleDateString()}"], good: ["{formatDate(d)}"] },
  { id: "own-number-format", in: "web", re: /\.toLocaleString\(|Intl\.NumberFormat/g, home: /(^|\/)(utils|lib)\//, use: "the shared money and number formatters", bad: ["{n.toLocaleString()}", 'new Intl.NumberFormat("en-IN")'], good: ["{formatMoney(n)}"] },
  { id: "utc-day", in: "web", re: /toISOString\(\)\s*\.\s*(?:split|slice|substring|substr)\(/g, use: "the local date helper (this gives yesterday's date in the early morning)", bad: ['new Date().toISOString().split("T")[0]'], good: ["localDateKey(new Date())", "sent: d.toISOString()"] },
  { id: "error-on-timer", in: "web", re: /setTimeout\(\s*\(\)\s*=>\s*\{?\s*set\w*Error\w*\(\s*(?:null|undefined|""|'')/g, use: "leave an error on screen until it is closed", bad: ["setTimeout(() => setError(null), 3000)"], good: ["setTimeout(() => setSaved(false), 3000)"] },
  { id: "guessed-message-kind", in: "web", re: /(?:type|kind|variant)=\{[^}\n]*\.(?:includes|match|test|startsWith)\(/g, use: "set success or error where the message is raised", bad: ['<Toast type={msg.includes("fail") ? "error" : "success"} />'], good: ["<Toast type={notice.kind} />"] },
  { id: "raw-error-text", in: "web", re: /set\w*(?:Error|Message|Notice)\w*\(\s*(?:e|err|error|ex)\.message\s*\)/g, use: "the error catalogue (never show an exception's own words)", bad: ["setError(err.message)"], good: ["setError(plainError(err))"] },
  { id: "endless-animation", in: "web", re: /\banimate-(?:pulse|ping|bounce)\b/g, use: "a still mark (a pulsing dot repaints the whole screen; a loading placeholder may say kit-ok)", bad: ['<span className="animate-pulse" />'], good: ['<span className="animate-spin" />'] },
  { id: "emoji-icon", in: "web", re: /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, use: "the icon set", bad: ["<button>\u{1F5D1} Delete</button>"], good: ["<button>Next \u2192</button>"] },
  { id: "entity-in-string", in: "web", re: /(?<![\w-]=)(["'`])(?:(?!\1)[^\n\\])*&(?:nbsp|amp|lt|gt|quot|apos|mdash|ndash|hellip|rarr|bull|middot|#\d+);(?:(?!\1)[^\n\\])*\1/g, use: "the character itself (React prints an entity inside a string as text)", bad: ['const a = "Fees &amp; costs";'], good: ['<a title="Fees &amp; costs">Fees &amp; costs</a>', 'const a = "Fees & costs";'] },
  { id: "raw-html", in: "web", re: /dangerouslySetInnerHTML|\.innerHTML\s*=/g, use: "text, or HTML cleaned by an allow-list", bad: ["<p dangerouslySetInnerHTML={{ __html: x }} />"], good: ["<p>{x}</p>"] },
  { id: "eval", in: "web", re: /(?<![\w.$])eval\(|new Function\(/g, use: "ordinary code", bad: ["eval(code)"], good: ["evaluate(code)"] },
  { id: "secret-in-address", in: "web", re: /[?&](?:token|access_token|password|secret|api_key)=\$\{/g, use: "a header or the request body (addresses are logged)", bad: ["`/file?token=${t}`"], good: ["`/file?page=${p}`"] },
  { id: "fixed-host", in: "web", re: /https?:\/\/(?:localhost|127\.0\.0\.1)/g, use: "the base address setting", bad: ['"http://localhost:8000/api"'], good: ["`${API_BASE_URL}/x`"] },
  { id: "debug-left-in", in: "web", re: /\bconsole\.(?:log|debug)\(|\bdebugger\b/g, use: "nothing, or the error reporter", bad: ["console.log(x)"], good: ["console.error(e)"] },
  { id: "any-type", in: "web", re: /:\s*any\b|<any>|\bas any\b/g, use: "a real type or unknown", bad: ["const x: any = 1;"], good: ["const x: unknown = 1;", 'title="for: anyone"'] },
  { id: "type-check-off", in: "web", re: /@ts-ignore|@ts-nocheck|eslint-disable/g, keepComments: true, use: "a fix (or @ts-expect-error with the reason)", bad: ["// @ts-ignore"], good: ["// a note"] },
  { id: "filler-words", in: "web", re: /["'`>][^"'`<>\n]*\b(?:successfully|[Cc]lick here|[Oo]ops)\b/g, use: 'plain wording: "Office saved."', bad: ['toast("Office saved successfully")'], good: ['toast("Office saved.")'] },
  { id: "plural-in-brackets", in: "web", re: /["'`>}][^"'`<>\n]*[a-z]\(s\)/g, use: "the plural helper", bad: ['"3 item(s)"'], good: ['pluralize(3, "item")', "total(s)"] },
  { id: "tiny-text", in: "web", re: /\btext-\[(?:[1-9]|10)(?:\.\d+)?px\]/g, use: "11 px or more", bad: ['className="text-[9px]"'], good: ['className="text-[11px]"'] },
  { id: "tiny-text-css", in: "css", re: /font-size:\s*(?:[1-9]|10)(?:\.\d+)?px/g, use: "11 px or more", bad: [".a { font-size: 9px; }"], good: [".a { font-size: 11px; }"] },
  { id: "endless-animation-css", in: "css", re: /animation(?:-iteration-count)?:[^;}]*\binfinite\b/g, use: "a still mark", bad: [".dot { animation: glow 2s infinite; }"], good: [".x { animation: open 150ms; }"] },
  // ---- python
  { id: "server-date", in: "py", re: /\b(?:date|datetime)\.today\(|\bdatetime\.now\(\s*\)|\bCURRENT_DATE\b|\bfunc\.current_date\(|(?:utcnow\(\)|now\((?:tz=)?(?:timezone\.utc|UTC)\))(?:\.replace\(tzinfo=None\))?\.date\(\)/g, use: "the office-date helper (cloud servers run on UTC)", bad: ["if d <= date.today():", "x = datetime.now()", "d = datetime.now(timezone.utc).date()"], good: ["today = office_today(db)", "at = datetime.now(timezone.utc)"] },
  { id: "old-utcnow", in: "py", re: /\bdatetime\.utcnow\(/g, use: "datetime.now(timezone.utc) or the one clock helper", bad: ["datetime.utcnow()"], good: ["utc_now()"] },
  { id: "silent-except", in: "py", re: /^[ \t]*except\b[^\n]*:[ \t]*(?:#(?![^\n]*justified:)[^\n]*)?\n(?:[ \t]*\n)*[ \t]*pass\b(?![^\n]*justified:)/gm, keepComments: true, use: "log or re-raise, or write `# justified: <reason>`", bad: ["try:\n    x()\nexcept ValueError:\n    pass\n"], good: ["try:\n    x()\nexcept ValueError:  # justified: optional file\n    pass\n"] },
  { id: "broad-except", in: "py", re: /\bexcept\s*(?:\(?\s*(?:Base)?Exception\b[^:\n]*)?:/g, use: "the errors you expect", bad: ["except Exception as e:", "except:"], good: ["except ValueError:"] },
  { id: "bare-rounding", in: "py", re: /\.quantize\((?:[^()\n]|\([^()\n]*\))*\)/g, unless: /rounding\s*=/, home: /money\.py$/, use: "the one money helper (the default rounds 2.345 down)", bad: ['x.quantize(Decimal("0.01"))'], good: ['x.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)'] },
  { id: "float-money", in: "py", re: /\bfloat\([^)\n]*(?:amount|price|salary|fee|rate|total|balance)/gi, use: "Decimal", bad: ["x = float(row.amount)"], good: ["x = Decimal(row.amount)"] },
  { id: "sql-from-text", in: "py", re: /\b(?:execute|text)\(\s*(?:f["']|["'][^"'\n]*["']\s*(?:%|\+|\.format\())/g, use: "bound parameters", bad: ['db.execute(f"select * from t where id={i}")', 'text("a" + b)'], good: ['db.execute(text("select 1 where id=:i"), {"i": i})'] },
  { id: "shell-command", in: "py", re: /shell\s*=\s*True|\bos\.system\(/g, use: "a list of arguments", bad: ["run(c, shell=True)"], good: ['run(["ls"])'] },
  { id: "tls-off", in: "py", re: /verify\s*=\s*False|_create_unverified_context/g, use: "certificate checks on", bad: ["get(u, verify=False)"], good: ["get(u, timeout=5)"] },
  { id: "unsafe-load", in: "py", re: /\bpickle\.loads?\(|\byaml\.load\((?![^)\n]*Safe)|(?<![\w.])eval\(|(?<![\w.])exec\(/g, use: "JSON or yaml.safe_load", bad: ["yaml.load(x)", "pickle.loads(b)"], good: ["yaml.safe_load(x)", "db.exec_driver_sql(q)"] },
  { id: "open-origins", in: "py", re: /allow_origins\s*=\s*\[\s*["']\*["']/g, use: "the exact list of addresses", bad: ['allow_origins=["*"]'], good: ["allow_origins=settings.origins"] },
  { id: "token-unchecked", in: "py", re: /verify_signature["']?\s*[:=]\s*False|algorithms\s*=\s*\[[^\]\n]*["']none["']/gi, use: "a checked signature", bad: ['jwt.decode(t, options={"verify_signature": False})'], good: ['jwt.decode(t, k, algorithms=["HS256"])'] },
  { id: "weak-random", in: "py", re: /^(?=.*(?:token|passw|secret|otp|code))[^#\n]*\brandom\.(?:choice|choices|randint|random|sample)\(/gim, use: "the secrets module", bad: ["token = random.choice(L)"], good: ["token = secrets.token_urlsafe()", "colour = random.choice(C)"] },
  { id: "second-mail-door", in: "py", re: /^\s*(?:import smtplib|from smtplib)\b/gm, home: /mail[^/]*\.py$/, use: "the one mail function with its list of kinds", bad: ["import smtplib"], good: ["from app.services.mail import send"] },
  { id: "file-in-database", in: "py", re: /\b(?:LargeBinary|BYTEA)\b/g, use: "file storage plus an address column", bad: ["photo = Column(LargeBinary)"], good: ["photo_uri = Column(String)"] },
  { id: "print-left-in", in: "py", re: /^[ \t]*print\(/gm, use: "the logger", bad: ["print(x)"], good: ["logger.info(x)"] },
  { id: "imports-test-data", in: "py", re: /^\s*(?:from|import)\s+(?:seeds?|tests?|demo)\b/gm, use: "nothing: shipped code never imports seed, test or demo code", bad: ["from seeds.demo import rows"], good: ["from app.models import Row"] },
  // ---- tests and scripts
  { id: "skipped-test", in: "tests", re: /\bpytest\.(?:skip|xfail|importorskip)\(|\bmark\.(?:skip|skipif|xfail)\b|\bunittest\.skip|\b(?:it|test|describe)\.(?:skip|only|todo|fixme)\b|(?<![\w.])x(?:it|describe)\(/g, use: "a test that runs, or fails with the reason", bad: ['pytest.skip("no db")', 'test.only("a", f)', "@pytest.mark.skipif(True)"], good: ['pytest.fail("no database")', 'test("a", f)'] },
  { id: "kill-by-name", in: "shell", re: /\b(?:pkill|killall)\b/g, use: "scripts/kit/proc.sh stop <name>", bad: ["pkill -f vite"], good: ['kill "$(cat run.pid)"'] },
  { id: "sed-in-place", in: "shell", re: /\bsed\s+(?:-[a-zA-Z]+\s+)*-i/g, use: "the editor, or a byte-safe script", bad: ["sed -i '' s/a/b/ f"], good: ["sed -n 1,5p f"] },
  { id: "stage-everything", in: "shell", re: /\bgit add (?:-A|--all|\.)(?:\s|$)/gm, use: "named files", bad: ["git add -A"], good: ["git add docs/a.md"] },
  { id: "job-shared-token", in: "shell", re: /scheduler jobs[\s\S]{0,400}?--headers[^\n]*(?:token|secret|key)/gi, use: "signed identity (--oidc-service-account-email)", bad: ['gcloud scheduler jobs create http x --headers="X-Token=abc"'], good: ["gcloud scheduler jobs create http x --oidc-service-account-email=$SA"] },
];

/** Comments are blanked (lines kept) so a note about a pattern is not a use of it. */
export function strip(text, kind) {
  const blank = (s) => s.replace(/[^\n]/g, " ");
  if (kind === "py") return text.replace(/^([ \t]*)[rRuUbB]?("""|''')[\s\S]*?\2/gm, blank).replace(/(^|\s)#.*$/gm, (m) => blank(m));
  if (kind === "shell") return text.replace(/(^|\s)#.*$/gm, (m) => blank(m));
  if (kind === "css") return text.replace(/\/\*[\s\S]*?\*\//g, blank);
  if (kind === "web") return text.replace(/\{\/\*[\s\S]*?\*\/\}|(?<![\w"'`/*])\/\*[\s\S]*?\*\//g, blank).replace(/(^|[\s;{}(),])\/\/.*$/gm, (m) => blank(m));
  return text;
}
/** Where `rule` is broken in `text`: a list of line numbers. A line saying `kit-ok(<rule>): <reason>` is allowed. */
export function scan(rule, text) {
  const lines = text.split("\n");
  const body = rule.keepComments ? text : strip(text, rule.in);
  return [...body.matchAll(rule.re)].filter((m) => !(rule.unless && rule.unless.test(m[0]))).map((m) => {
    const lead = m[0].length - m[0].replace(/^\s+/, "").length;
    return text.slice(0, m.index + lead).split("\n").length;
  }).filter((n) => !new RegExp(`kit-ok\\(${rule.id}\\):\\s*\\S`).test(`${lines[n - 1]}\n${lines[n - 2] ?? ""}`));
}
