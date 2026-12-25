# Domain patterns

Business patterns solved in the reference app. Use one when the new app needs it, and read the original first. These describe **how**, not that every app needs them.

| Pattern | The idea | Original |
|---|---|---|
| **Approval before change** (maker-checker) | A change is stored as a request with before and after. One waiting request per record. The sender can never approve. One list, one badge. With a single owner it applies at once | `specs/…/18_maker_checker…`, `backend/app/services/change_sets.py`, `change_requests.py` |
| **Status flows** | One table of allowed moves, who may make them, and the words shown | `workflow_transitions.py` |
| **To-do list** | One count feeds badge, panel and lists. Work and information are separate. Every alert says what makes it go away | `action_required.py`, `specs/…/20_notifications…` |
| **Period close** | Lock date per month, switch off by default, reopening is recorded, both sides of the date tested | `period_lock.py`, `specs/…/08_attendance…` §9 |
| **Spreadsheet in and out** | File explains itself, same columns both ways, whole file or nothing, every error with row and column, edits to stale data refused | `workbook_*.py`, `specs/…/13_repo…` §8, `process/RT.6.md` |
| **Sensitive downloads** | Ask for the password again, mask bank numbers, record, tell the owners | `bulk_step_up.py` |
| **Roles and rights table** | Four levels: full, read, own only, none. Edited on screen, checked on the server | `specs/…/06_identity…` |
| **Several companies, one sign-in** | Switch is a hard boundary; shared people are checked across linked companies | `backend/app/tenancy/` |
| **Seats and plans** | Licensed and free accounts; limits enforced on the server | `tenancy/plans.py`, `seat_limits.py` |
| **Tags** | Headings and values to describe and slice; no rule reads them | `tags.py`, `specs/…/19_tags…` |
| **Person leaves** | Keep what others depend on without the personal details, erase the rest, on a schedule | `account_delete.py`, `specs/…/15_account…` |
| **Audit trail** | Append-only in the database itself; company events apart from platform events | `audit.py` |
| **Attendance** | Save the press, then the place. Office hours and time zone per office. Location kept for a short time | `utils/punch.ts`, `location_retention.py` |
| **Time entry** | Start and end, no overlap, week grid, offline queue, day checks shown as information | `specs/…/08_attendance…`, `utils/offlineTimesheetQueue.ts` |
| **Leave** | Days worked out from working days and holidays; each change of balance recorded; financial year edges tested | `specs/…/09_workforce…` |
| **Invoice numbers** | Series per tax number and year, no gaps, allocated under a lock; draft first, final number on issue | `pk_allocate.py`, `row_locks.py` |
| **Measures and dashboards** | One definition per number, owner-set limits, one request per page, names only on opening | `specs/…/10_financials…`, `22_role_dashboards.md` |
| **Settings page** | One catalogue, one home per setting, closed cards fetch nothing | `specs/…/21_settings…`, `utils/masterSettingsCatalog.ts` |
| **Find a page** | Built from the route list and its gates | `frontend/utils/pageSearch/` |
| **Chat alerts** (Teams) | Off by default, keys encrypted per company, signed callbacks, job pauses when unused | `webhook_hmac.py`, `secret_box.py` |
| **Calendar feed** | Private address that can be reset | `calendar_ics.py` |
| **Consent** | Versioned text, asked again on change, reason recorded | `legal_policy.py`, `components/ConsentGate.tsx` |
| **Lite edition** | Same server and rules, fewer screens, own frozen contract | `backend/scripts/`, `specs/…/12_frontend…` §3 |
| **Phone app shell** | Few daily tasks, bottom tabs, "Open full site" | `utils/mobilePreference.ts` |
| **Generic list and record routes** | One factory with paging, search, field limits, permission and company checks | `backend/app/api/v1/crud_factory.py` |

Paths are inside the kit's `reference/` folder.
