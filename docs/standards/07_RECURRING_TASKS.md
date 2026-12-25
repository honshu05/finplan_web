# Recurring tasks

Each is a file in `plans/recurring/`. It has a trigger, steps, and a run log. Start one by saying "run RT.4" or with its slash command. The assistant reads the file first and never works from memory. Each run adds a row and never edits an old one. A fault found becomes its own backlog item.

| RT | Task | When |
|---|---|---|
| 1 | Response-time watch | Every deploy; weekly |
| 2 | Test-data clean-up | When test data builds up |
| 3 | Help guides and "What's new" | A screen or rule in a guide changes |
| 4 | Text on screen | Before a release; full read each quarter |
| 5 | Requests per page | Before a release; new screen; quarterly |
| 6 | Import and export files | Before a release; importer change |
| 7 | Demo site | On request; security fix |
| 8 | Tutorial videos | A screen they show changes |
| 9 | Dependencies and security | Weekly |
| 10 | Restore drill and access review | Quarterly |
| 11 | Screen review: remove, merge, reword | Every release |
| 12 | Tidy: backlog, branches, folders, notes | Monthly |

## Calendar

| | |
|---|---|
| Every change | Break it; browser; checks; docs |
| Every release | 1, 4, 5, 6, 11; release steps; "What's new" |
| Weekly | 1, 9; error list; spend |
| Monthly | 12; expiring exceptions, certificates and keys |
| Quarterly | 4 and 5 in full, 10 |
| Yearly | Outside security test, incident rehearsal, domain and licence renewals, holiday and tax tables |
