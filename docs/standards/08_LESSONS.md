# Lessons

Each line cost time once. Add a row when something new bites; if it can be checked by a script, write the check too.

## Data and correctness

| What happened | Now |
|---|---|
| Server on UTC: between midnight and 05:30 in India "today" was yesterday, so started leave could be cancelled | Office date helper; `verify:patterns` |
| Midnight-to-midnight filter in UTC missed or added entries | Convert the office day to a UTC range |
| Two rounding rules gave different totals | One money helper, half up |
| Rounding to "0.5" kept one decimal instead of the nearest half | Its own half-step helper |
| Browser total covered only the loaded page | Totals from the server |
| A list of parts stopped silently at 100 rows | Read every row, or page and say so |
| Record numbers came from "highest + 1" and collided | Numbers allocated under a lock |
| Same id exists in two companies; a lookup crossed over | Match company and id together |
| Company setting was lost after a commit | Set it at the start of every transaction |
| Request details kept in a module variable reached another user | Never |
| Stale cached person after a bulk update | Bulk writes clear the cache too |
| Two people decided one request | Lock the row; the second gets a clear refusal |
| A coded value changed its meaning by its label | Rules read real columns, never labels |
| Import replaced an unknown name with a default | Refuse, naming row and column |
| Import run twice doubled the data | Repeat-safe imports |
| Dry run sent real e-mails | A dry run sends nothing; a test proves it |
| A mail failure turned a saved record into an error 500 | Mail goes after the save |
| Error text of the database reached the screen | One place writes error sentences |
| Two tables both claimed to be the truth for a day's hours | Name one source; a check guards it |
| Test names appeared in real lists | One throwaway company for tests |

## Interface

See `02_UI_PATTERNS.md` §9.

## Database and migrations

| What happened | Now |
|---|---|
| Production was many migrations behind and nobody knew | Deploy refuses when the database is behind |
| Two branches, one parent, two heads | Check after every merge |
| Table built by models differed from the migrated one | Compare them by script |
| A fresh database missed sequences and reference rows | Build from nothing in the test run |
| A new table had no company policy | Row-security audit |
| Migration broke the previous release | Expand, then contract |
| Bytes stored in the database made it huge | Files in storage, address in the database |
| Search on a joined name was slow | An index for each searched column, in the same change |

## Tools

| What happened | Now |
|---|---|
| Scripted edit changed every line ending | Bytes only; `verify:line-endings` |
| A file was emptied because it was opened for writing before it was read | Temporary file, then rename |
| `pkill -f` stopped Docker and other sessions | Stop by saved number or own port |
| `git stash` hid other sessions' work | Blocked by the hook |
| Linked `node_modules` was wiped | Install in each folder |
| Command without its database address used the shared one | Same line, every time |
| Restarted computer left containers stopped and tests failed oddly | Check the container is up first |
| Test runner found an older server on the port | Refuse busy ports |
| Check counted differently on another machine | Pin tool versions |
| "Skipped" read as "passed" | A check that cannot run fails |
| Backlog said "not deployed" for two dozen live items | Prove from build history |
| Two sessions took the same item number | Fetch first; script gives the number |

## Performance

| What happened | Now |
|---|---|
| Same request sent by five components | One request function that joins duplicates |
| Each tab refetched everything | Short cache; refetch only what changed |
| A page read a whole collection | Server pages of 25 |
| Every call crossed an extra proxy | Browser calls the API address directly |
| Query count grew with rows | Query budget test |
| First load asked six small things | One start-up request |
| Hidden cards fetched data | Load on open |
| Measured in development and got double | Measure a production build |

## People and process

| What happened | Now |
|---|---|
| "Done" from reading the code | Evidence or it is not done |
| Rule written in a plan died with the plan | Spec plus check |
| Optional phases were never built | Every phase in a plan is required |
| Items waited weeks on a release | Deploy is not part of done |
| The owner was asked the same question twice | Decisions file |
| Work paused for a sign-off on something already live | Live and in use means archive |
| Alerts by e-mail were ignored | Critical mail only; one panel in the app |
| The owner opened a screen and it was empty | Seed data is part of the work |
| A press was lost while the phone looked for a location | Save first, location after |
