# UI patterns

One home for "which component and which pattern". Section 10 of `01_STANDARDS.md` holds the reasons.
Working originals are in the kit: `reference/frontend/`. Full rules with numbers: `reference/specs/…/14_ui_icon…`, `17_ui_copy…`, `20_notifications…`, `21_settings…`.

**Rule for every change:** use the shared piece named here. A second component that does the same job is a defect. A new pattern is added here, with its check, in the same change.

## 1. Navigation and menus

1. Work areas ("workspaces") are the top level. One is offered only if the person can open something in it. The switcher is in every shell, and so is the company switch.
2. Desktop: a left sidebar that collapses to a narrow rail with tooltips. Under 768 px: a bottom bar with the main destinations and **More**.
3. Order in a sidebar: Dashboard, day-to-day work, records, access, Help.
4. A menu entry the person cannot use is **absent**, never disabled, and never opens an empty or refused page. The page gate asks the same question as the menu entry.
5. Menu label and page title are the same words, from one labels file.
6. Every working screen has a "?" that opens its guide in a new tab.
7. "Find a page" searches only what this person can open, makes no request, and a check proves no page is missing from it.
8. Sign out sits in the profile panel, asks first when something is unfinished (a running timer, an unsent entry), and clears everything from the previous user.

## 2. Page layout

1. One page, one job. Settings pages hold settings; work pages hold work.
2. Order: title and one short line → main action → search (first, left) with filters beside it → list → pagination.
3. A thing is shown once: no repeated page, card and table titles.
4. One Refresh per screen, not one per card.
5. Opening a record and coming back keeps search, page, filters, sort and scroll position.
6. Content below the fold or in a closed card loads when it is reached or opened.
7. Nothing jumps when data arrives: a card reserves its height.

## 3. Shared components

| Need | Use (reference file) | Never |
|---|---|---|
| Pop-up | `components/ui/Modal.tsx` | a hand-built overlay |
| Confirm, alert, choose | `context/ConfirmDialogContext.tsx`; the button says the verb | `window.confirm`, `alert`, `prompt` |
| Result message | `components/ToastMessage.tsx`, `utils/transientNotice.ts` | a permanent "Saved" banner |
| Button | `components/ui/Button.tsx`: primary, secondary, ghost, danger; one primary per area | a new button style |
| Field | `components/ui/FormField.tsx`; errors in `FormValidationAlert.tsx` | an `<input>` with its own look |
| Date | `components/ui/DateInput.tsx` (shows the house format, holds `YYYY-MM-DD`) | a native date box |
| Date range | `components/ui/DateRangePicker.tsx` (presets, a maximum span) | two unrelated date boxes |
| Money | `components/ui/InrAmountInput.tsx`, `utils/formatInr.ts` | formatting by hand |
| Pick a record | `components/ui/SearchableSelect.tsx` (server search, 25 per query) | a `<select>` of a growing collection |
| Pick several | `components/ui/MultiPicker.tsx` | a multi-line native select |
| Search a list | `components/ui/ListSearchBar.tsx` + `hooks/useServerSearch.ts` | a page's own search box |
| Column sort, filter | `components/ui/TableColumnHeader.tsx` + `hooks/useTableColumnControls.ts` | filtering only the loaded page |
| Paging | `components/ui/PaginationBar.tsx` + `hooks/usePagination.ts`; `PagedRows.tsx` for rows already held | an unbounded list |
| Settings list | `MasterListCard.tsx` inside `SettingsCard.tsx` | a card of its own |
| Kept place | `hooks/useKeptInAddress.ts`, `utils/listPlace.ts` | state lost on back or reload |
| Load when seen | `hooks/useWhenNearViewport.ts` | everything on first paint |
| Chart | `components/ui/BarChart.tsx`: theme tokens, one legend order | hard-coded chart colours |
| Waiting for approval | `PendingApprovalNotice.tsx`, one badge | a new badge |
| Crash in one area | `components/ErrorBoundary.tsx` | a blank page |
| Server waking up | `components/ServerWakeBanner.tsx` | a frozen spinner |
| Theme | `components/ThemeToggle.tsx`, `utils/colorTheme.ts` | the operating system deciding |
| Refused page | `components/AccessDeniedPanel.tsx` | an empty page |

## 4. Lists

1. Every list is paged, or `kit/registers/lists.json` says why it cannot grow past a screenful.
2. A growing collection pages, searches, sorts and filters **on the server**: `{total, limit, offset, items}`, 25 by default.
3. Phone lists use **Load more**.
4. Loading, empty and failed are three designed states.
5. Ticks clear when search or a filter changes. Removing the last row of a page steps back a page.
6. A search effect must name every value it reads: a missing dependency means the box searches nothing, and the type checker does not notice. Turn on the React hooks lint rule.
7. Card grids drawn with `<div>` are invisible to a table scan; review them by hand.

## 5. Forms and saving

1. One press, one record: button disabled while saving **and** a repeat key the server refuses (`reference/backend/app/services/write_safety.py`).
2. Two people editing one record: the second save is refused with a clear message, never silently merged.
3. Labels always visible; a placeholder is an example. Typed text survives a failure. The message names the field and the fix.
4. An end before its start is refused on screen and on the server.
5. A value the form suggests is worked out again when late data arrives, without overwriting what the person typed.
6. Deleting asks first, names the record, and the button says the verb.
7. A form that ignores a click outside also ignores Escape once a field has changed.
8. Create forms ask for about ten fields. The rest lives on the details page.

## 6. Messages and alerts

1. One message per event. Success closes after about 4 seconds. **An error stays until closed.**
2. The code that raises a message sets its kind. Never guess "error" from the words.
3. One "Needs your attention" panel is the only thing that opens by itself, at most once a day. A new alert is a row in it.
4. Information (a decision on your request) is never counted as work.
5. Red means overdue only.

## 7. Look

| Thing | Rule |
|---|---|
| Corners | 4 px tick boxes, 6 px chips, 8 px buttons and fields, 12 px cards and pop-ups, full for pills |
| Headings | Five role classes: page 24–30, section 18, card 16, group 14, eyebrow 12. A screen never sets a heading size |
| Shadows | Small for cards and buttons, large for menus and toasts, extra large for pop-ups |
| Spacing | Framework scale only; page sections one gap apart; cards pad 16 px on phones, 24 px wider |
| Tables | One stylesheet rule for header and cells; inside a sideways-scroll box; numbers right-aligned with even-width digits |
| Text | 11 px minimum; body 14 px |
| Colour | Tokens only; status tokens success, warning, info, error; WCAG 2.2 AA in both themes |
| Icons | One icon font with an allow-list. A name that is not in the list shows as **text**. Never emoji as an icon |
| Motion | 150 ms open and close. Nothing endless |

## 8. Phone

1. Usable at 320 px: the top bar fits, nothing scrolls the page sideways, touch targets are 44 px.
2. Pickers open as bottom sheets; tables scroll inside their box and keep readable columns.
3. Global table styles hit phone tables too: check them after any stylesheet change.
4. Time entry accepts typing as well as a wheel.
5. "Open full site" is offered and remembered.

## 9. Small things that went wrong once

| What people saw | Cause | Rule |
|---|---|---|
| The word `restart_alt` on a button | Icon not in the font's allow-list | Add the icon and the list entry together (`verify:icons`) |
| `&amp;` or `&nbsp;` printed on screen | HTML entity inside a JavaScript string | Write the character itself (`verify:patterns`) |
| Half the page dark, half light | Date boxes followed the computer's theme | The app sets `color-scheme` |
| Pop-up in the wrong theme | It is drawn on `<body>`, outside the themed box | Put the theme on `<html>` |
| Whole screen "pulsing" | One endless dot animation | No endless animation; browser test counts them |
| Same number, two formats | Each screen formatted by hand | One helper (`verify:patterns`) |
| Search found nothing | Missing effect dependency | Lint rule plus a browser test that types and checks rows |
| Error vanished before it was read | The error used the success timer | Errors stay |
| Two identical records | Double tap on a slow phone | Disable plus server repeat key |
| Old company's name after switching | Cached data survived the switch | A switch reloads and clears everything |
| A menu entry opened "no access" | Menu and page asked different questions | One gate for both |
| Totals changed with the page | Sum of the loaded page | Totals come from the server |
| "[object Object]" in a message | A validation list printed as text | One place turns errors into sentences (`reference/frontend/api/plainError.ts`) |
| Blank screen after a release | The open tab asked for a file that was replaced | Reload once on a missing chunk |

## 10. Settings pages

One catalogue file declares each group, category, card, label and gate. A closed card shows a one-line summary and **fetches nothing**. Lists show 5 rows and "Show all". All uploads live on one page with the words Template · Download · Upload. Old addresses still work after a move.
