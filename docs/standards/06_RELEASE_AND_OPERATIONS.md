# Release and operations

Sections 12 and 13 of `01_STANDARDS.md` hold the setup. This is the step-by-step, with the traps that really happened.
Originals to adapt: `reference/operations/scripts/gcp-hybrid-deploy.sh`, `reference/operations/deploy/`, `reference/process/AI_IDE_DevOps_Runbook_260914.md`.

## 1. Before the first release

- [ ] Accounts, billing and two-step sign-in (owner).
- [ ] Separate service accounts for run, build and scheduled jobs. Separate database roles for owner and runtime.
- [ ] Every setting in a versioned file. A deploy replaces the whole list, so a value typed in the console is lost next time.
- [ ] Secrets created and backed up outside the cloud account where losing one loses data.
- [ ] Health address, security headers, cross-origin list, mail records, `security.txt`.
- [ ] Alerts sent to two addresses, and proven by causing one.
- [ ] Spend alerts. They warn; they do not stop spending.
- [ ] Backups with point-in-time recovery. One restore done and timed.
- [ ] One full rehearsal: deploy, roll back, deploy again.

## 2. Release steps

1. **Owner says yes** to this release, by name.
2. Fetch. Read what is in it: `git log <live commit>..origin/<production branch>`.
3. Clone the exact commit into a new folder. A build uploads the *folder*, so unsaved work of other sessions would ship.
4. In the clone: own dependency install, own Python environment of the image's version, own database copy. Never link `node_modules` in: a clean install empties the original.
5. Run the **whole** suite, not only the changed area. Route lists and contracts break outside it.
6. Write down the live API revision and web version. That is the rollback.
7. Back up the database, then migrate as the owner role. Check there is one head.
8. Deploy the API, then the web app. Avoid the minutes when scheduled jobs fire: a job can hit a half-configured revision.
9. Check: health, sign-in, one read per main module, the changed screen, one deep link, the headers.
10. Prove what is live (§4). Record commit, revision, web version, time, migration, rollback, and what was not checked.
11. Move the "previous release" marker for the compatibility test. Update backlog, "What's new", help queue.
12. Delete the clone (it holds a copy of the settings) and stop only what you started.

Order: **migrate → API → web**. Each migration must work with the previous API, because a rollback does not undo it. To remove or rename a column: add new, write both, move reads, then drop in a later release.

## 3. Roll back

```bash
gcloud run services update-traffic <SERVICE> --region=<REGION> --to-revisions=<REVISION>=100
```
```bash
firebase hosting:clone <SITE>@<VERSION> <SITE>:live
```
Later: `--to-latest`. If a migration was applied, leave it; the previous code runs on it.

## 4. What is live?

Never from memory or a backlog line. Take the commit of the newest **successful** build, then:

```bash
git merge-base --is-ancestor <change commit> <live commit> && echo live || echo "not live"
```
One deploy can create several revisions; the last is the live one. Web-only releases are not in the API build list: use the hosting release list.

## 5. Traps

| Trap | Rule |
|---|---|
| Settings vanish after a deploy | All settings in the build file |
| All requests fail the browser's origin check | The origin list is in the build file and checked after deploy |
| Sign-in buttons vanish | Web build fails when a public key is missing |
| Checks passed against an old local server | Compare its start time |
| Python newer than the image | Same version everywhere |
| `python:latest`-style surprises | Pin base image and tools |
| Test copy is behind the code | Migrate the copy first |
| Two migration heads after a clean merge | `verify:migrations` |
| Old images deleted, no rollback image | Keep 10; rebuild from the commit for older |
| On-demand backups pile up | They never expire by themselves; ask before deleting |
| A hosted proxy cuts long uploads at 60 s | Send uploads straight to the API |
| Browser limit shorter than the server's | Database ≤ browser ≤ server, and a test checks it |
| Web page cached an hour | `no-cache` on every page address, long cache on hashed files |
| Request log shows secrets | Never put a secret in an address |
| Live revision scaled to zero | First request waits; show "waking up" or keep one warm |
| Old installed apps call removed routes | Keep the route one release after its last caller |

## 6. Production data

1. Read-only through `scripts/kit/prod-readonly.sh`. It forces a read-only session and asks for the company.
2. A fix to production data: write a script with a dry run, test it on a copy, back up, show the owner the exact counts, get a yes, apply in one transaction with an audit record, verify, record.
3. Never paste a secret into chat. The owner types it at a prompt.

## 7. Reading health

- Response time: middle, slowest 10 %, slowest 1 %, cold starts. Leave out `/health`. Watch the sample limit of the log tool: a full sample hides traffic.
- Compare the same weekday and hours.
- Errors: a daily list of errors only, to named people, never to users.
- Database: connections, size, slow statements, tables growing fastest.

## 8. Cost

One small instance count, scale to zero when idle, a warm-up job only in working hours, small connection pool (instances × pool ≤ database limit), image and archive clean-up, no uploads through a proxy, budget alert at 50, 90 and 100 %. If hosted test minutes run out, run the suite locally and leave the workflow on manual start; do not drop tests.

## 9. When something breaks

1. Is it everyone or one person? Check health, last release, alerts.
2. Started with a release → roll back first, study later.
3. Write times as you go. Keep the logs.
4. Personal data involved → start the breach plan and its clock at once.
5. Afterwards: cause, why no check caught it, the new test or check, one line in `08_LESSONS.md`.
