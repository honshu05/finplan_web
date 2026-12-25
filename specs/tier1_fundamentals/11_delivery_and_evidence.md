# Delivery and evidence

**Spec Identifier**: `SPEC-11`
**Applies to**: every change
**Checked by**: `npm run verify:specs`, `npm run verify:backlog`, `npm run verify:wiring`

## 1. Order of work
1. Item in the backlog. 2. Plan in `docs/` for anything larger than a small fix, naming its specs. 3. Own branch and folder. 4. Build. 5. Prove. 6. Try to break it. 7. Specs, help queue and decisions updated. 8. Owner is asked before a commit.

## 2. Done means
- [ ] The commands in section 3 for the area pass, and the output was read.
- [ ] Used in a browser as the role it is for, phone and computer, light and dark.
- [ ] Tried to break it: empty, huge, twice, two people, wrong role, wrong company, no network, midnight.
- [ ] A test fails without the change.
- [ ] A rule that must outlive the feature has a check.
- [ ] No test data, debug line or temporary flag is left.
- [ ] What was not tested is written down.

A release is not part of done. Releases are grouped and the owner starts them.

## 3. Commands

| Command | Proves |
|---|---|
| `verify:all` | everything below, then types, tests and build |
| `verify:secrets` | no secret in the repository |
| `verify:line-endings` | changed files kept their line endings |
| `verify:patterns` | banned text did not grow |
| `verify:ai-anchors` | assistant files match; nothing risky is pre-allowed |
| `verify:specs` | plans cite specs; this list is complete |
| `verify:backlog` | index and items agree |
| `verify:docs-links` | links in documents work |
| `verify:wiring` | hooks and release script run the checks |
| `verify:renewals` | nothing is about to run out |
| `verify:size` | files stay readable |
| `verify:env-example` | every setting is named |
| `verify:icons` | every icon is loaded |
| `verify:contrast` | text is readable in every theme |
| `verify:lists` | every list is paged or explained |
| `verify:hosting-headers` | safe headers, pages not cached |
| `verify:image` | the image is clean |
| `verify:cloud-config` | settings live in the build file |
| `verify:migrations` | one line of migrations |
| `verify:routes` | every route has a gate |
| `verify:python-imports` | relative imports exist |
| `verify:python-static` | ruff and mypy findings only fall |
| `verify:dependency-audit` | no known vulnerability |
| `test:kit` | each check catches its fault and passes good code |
| `test:browser` | pages open, fit, are accessible and stay quiet |

## 4. Exceptions
None for sections 2 and 3. A command that does not apply is listed in `kit.config.json` under `notApplicable` with its reason.
