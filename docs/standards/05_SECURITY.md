# Security and privacy

Checklist for every app. Section 8 of `01_STANDARDS.md` holds the rules; this file says how to check them. Reference code: `reference/backend/app/services/`, `reference/backend/app/tenancy/`.

## 1. Standards and where each is tested

| Standard | Covers | Test |
|---|---|---|
| OWASP Top 10 A01 | Access control, fetching inside addresses | Role × route × method; another user's id; another company's id |
| A02 | Settings | Headers, debug off, API docs closed in production, cloud settings |
| A03 | Supply chain | `verify:dependency-audit`, image scan, pinned versions |
| A04 | Cryptography | Password hash strength, encryption of ID and bank numbers at rest |
| A05 | Injection | SQL, HTML, header, log, spreadsheet formula, XML entity |
| A06 | Design | Threat list, limits on business actions |
| A07 | Sign-in | Lockout, same answer for unknown users, token replay |
| A08 | Integrity | Signed webhooks, build source |
| A09 | Logging | Events recorded, no personal data in logs, alerts proven by causing one |
| A10 | Errors | Fail closed, no stack traces |
| OWASP API Top 10 | Object, property and function access, resource use | Extra-field sweep on every create and update |
| ASVS 5.0 level 2 | Whole application | Checklist with a test or a "does not apply" reason |
| WCAG 2.2 AA | Accessibility | Browser test 02 |
| Local privacy law | Consent, erase, breach report, retention | See §6. Check dates and hours in the official text |

## 2. Sign-in

- Slow salted password hash; upgrade the hash at next sign-in when the setting rises.
- Same message and similar time for a wrong password and an unknown e-mail. Limit attempts by account and by address.
- Take the caller's address from the hop your own proxy adds, not from a header the caller can write.
- Reset links work once, expire, and are stored hashed. Changing the password signs out everywhere.
- A temporary password is random, shown or sent once, and must be changed. **Never a pattern** such as the company's short name plus a number.
- Two-factor for owners and administrators. Ask again before a bulk download, a bank change or an ownership change.
- Google or Microsoft sign-in never creates an account by itself; check the provider's token, audience and directory.
- A development-only bypass is refused when the environment is production, and a test proves it.

## 3. Permissions and company separation

- The server decides; the screen only hides. Every route has a gate or a written public reason (`verify:routes`).
- "May approve" and "may edit" are different rights. Nobody approves their own request.
- The company comes from the signed-in session, once per request. Missing means refuse; never a default.
- Forced row-level security on every company table. The runtime database role owns nothing and cannot bypass it.
- Set the company again at the start of **every** transaction: a commit clears it.
- A reference to a company's row matches `(tenant_id, id)`, never the id alone.
- No request data in module-level variables: it leaks between users.
- A shared cache key contains the company and the person's access.
- Every route that hands out a file is listed with who may take it.

## 4. Input and output

- Size limits before reading; type by content, not by name; strip location data from photos; check zip expansion.
- Files are private, reached by short-lived links, stored under the company's folder.
- Cells starting with `=`, `+`, `-`, `@` are neutralised on export and refused on import.
- Fetching a web address given by a user refuses internal addresses, after redirects too (`ssrf_guard.py`).
- HTML from users is cleaned by an allow-list. No `dangerouslySetInnerHTML` without it.
- Unknown fields in a request are refused or ignored, never saved.

## 5. Platform

- Headers: HSTS, nosniff, frame, referrer, permissions (`verify:hosting-headers`). Plan a content policy, report-only first.
- Exact cross-origin list, never `*`.
- Secrets only in the secret manager. No key files. Rotation: add the new key in front, redeploy, re-save, drop the old one. **Back up an encryption key**: losing it loses the data.
- Separate accounts for running, building and scheduled jobs, each with the least rights. Two database roles: owner for migrations, runtime for the app.
- Scheduled jobs use signed identity, not a shared token.
- Operator scripts stay out of the production image (`verify:image`).
- Mail domain: SPF, DKIM, DMARC, then MTA-STS. `security.txt` with a contact that somebody reads.
- Two-step sign-in on the owner's cloud, code and domain accounts, plus a second trusted owner or sealed spare key.
- Alerts: failed sign-in spike, new platform administrator, permission change, backup failure, spend.

## 6. Privacy and leaving

- Ask for location only when needed, keep it for a set time, then delete it.
- Encrypt government ID and bank numbers. Show the last four digits.
- Deleting a person: records others depend on are kept with the person's details removed; the rest is erased. Check **every** table that refers to the person.
- Deleting a company leaves zero rows and zero files, and a test proves it.
- Terms and privacy text have versions; consent records which version.
- Written plan for a breach: who decides, who is told, within how many hours. Rehearse once a year.

## 7. Live check with a throwaway company

After a release: create `prodcheck-<random>`, sign in, read, upload, download, prove a second company cannot see the first, delete both, prove nothing is left. The script refuses a live address without a flag and the typed host name. Reference: `reference/backend/scripts/prod_throwaway_check.py`.

## 8. Rhythm

| When | Do |
|---|---|
| Every change | Who can call it, what can they send, what comes back |
| Every release | §3 to §5 checks, headers, live check |
| Weekly | Dependency audit, access log look |
| Quarterly | Users, keys and service accounts review; restore drill |
| Yearly | Outside penetration test, incident rehearsal |
