# Testing

## 1. Rules

1. No skipped tests. A test that cannot run **fails** with the reason. `verify:patterns` refuses skip, only and todo.
2. Tests use a throwaway database and throwaway companies, and clean up. The run fails if anything is left behind.
3. A bug fix starts with a test that fails without the fix.
4. A failure that depends on the date or random data is fixed, never rerun until green.
5. An empty database plus the repository's scripts must run the whole suite.
6. Every check is proven both ways: it passes on good code and fails on a planted fault.
7. When hosted test runs are paused or cost money, the whole suite runs on the developer's machine before a push.

## 2. Try to break it — compulsory for every change

| Try | Examples |
|---|---|
| Both sides of every limit | 0, 1, the limit, one over; 2 MB and 2 MB + 1 byte; the first and last day |
| Odd input | Empty, spaces, very long, emoji, quotes, `<script>`, `=1+1`, `%` and `_` in search, null byte, negative, decimals, huge numbers |
| Wrong person | Signed out, wrong role, own record, another person's id, another company's id |
| Press again | Save 2, 5 and 10 times; reload mid-save; two tabs; back button |
| Two at once | Two approvers, two editors, two deductions from one balance |
| Every state | Draft, waiting, held, rejected, withdrawn, approved, locked, deleted, past date |
| Dates | Month end, year end, leap day, financial year, 00:00 to 05:30 local time, another time zone, daylight saving |
| Failures | Network lost, server 500, slow answer, session expired half way, mail server down |
| Volume | 0 rows, 1 row, 26 rows, 10,000 rows |
| Order | Open the screen before its data has arrived; do step 3 before step 2 |

Then use the screen in a browser: as each role, both themes, keyboard only, 320 px and 768 px wide.
Then a security look: who can call this route, what can they send, what comes back.

**Completion note:** what was broken on purpose, what was found and fixed, what was not tested.

## 3. Layers

| Layer | What it proves |
|---|---|
| Unit | Money, dates, permissions, parsers, status rules |
| API on a real PostgreSQL | Behaviour, permissions, isolation, errors. Never SQLite |
| Browser | Main flows per role, dead ends, repeated saves, phone width, accessibility |
| Contract | Route list, permission list, shapes, frozen as files; a change is reviewed |
| Previous release | Last release's code works on the new schema |
| Migration | Up, down, up again; one head; new database equals migrated database |
| Hostile files | Zip bomb, XML entity, macro, renamed type, oversized, replayed |
| Races | Double submit, two approvers, balance deduction |
| Query count | A list of 25 and of 100 use the same number of statements |

Reference tests: `reference/backend/tests/` and `reference/browser-tests/`.

## 4. Browser suite shipped with the kit

`e2e/` runs on any web app from the `browser` settings in `kit.config.json`:

| Test | Fails when |
|---|---|
| `01-health` | A page has a console error, a failed request, an empty body, or shows `undefined`, `NaN`, `[object Object]` |
| `02-accessibility` | A WCAG A or AA problem not on the shrink-only list |
| `03-width` | A page scrolls sideways or has a tiny touch target at phone width |
| `04-animation` | Something animates for ever on a resting page |
| `05-calls` | A page makes more requests than its budget, or the same request twice |
| `06-links` | A link in the app leads to an error page |

## 5. Traps

| Trap | Rule |
|---|---|
| Development mode runs effects twice, so counts double and some faults hide | Measure with effects running once, or on a production build |
| Signing in for every test hits the rate limit | Sign in once per role and reuse the saved session |
| The browser tool deletes old results at start | Copy results out before the next run |
| A test passes because a superuser ignores row security | Switch to the runtime role in the test |
| A flag that skips two-factor in development is set during tests | Tests start from a clean environment |
| Encrypted sample rows cannot be read with the test key | Blank them in the copy, or load the development key |
| A copied database already contains leftovers that change the result | Also run on a database built from nothing |
| Tests need reference rows someone typed by hand | Reference data comes from migrations or a seed |
| The check "passed" in an old server | Compare the server's start time with your change |
| Waiting for the frame, not the data | Wait for a row |
| Run once, in one order | Shuffle, and run order-sensitive suites ten times |

## 6. Test data

One seed script, only for throwaway company names, dry run by default, reset by deleting the whole company. It holds every role, every state, dates relative to today, something to approve and something to reject. If the owner opens a screen and there is nothing to look at, the seed is unfinished.
