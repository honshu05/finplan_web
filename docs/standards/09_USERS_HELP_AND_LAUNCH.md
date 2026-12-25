# Users, help and launch

## 1. First days of a new customer

- Setting up a company creates everything it needs: owner account, roles, reference lists, defaults. Test with a brand-new company, not the old one.
- First steps in order: sign in, change password, accept terms, company details, people, first record. Each step says what comes next.
- Sample files for upload: Template, Download, Upload.
- Limits of a plan are shown before they are hit.

## 2. Help guides

Pipeline: a script signs in to a sandbox with invented people, walks the screens, takes marked and clean pictures, builds one page per role. Originals: `reference/help-portal/`.

- One guide per role; a guide never repeats another.
- Layout first, then first steps, then each job. Each step: what the screen is for, what each marked part does, rules, what to do when it goes wrong.
- Boxes always named **Rules to remember**, **Good to know**, **If something goes wrong**.
- "Press" a button, "click" a row or tab, "tap" on a phone. Labels exactly as on screen.
- One file, pictures inside, works offline, prints, readable at 390 px.
- Real names, amounts or item numbers never appear.
- The "?" on each screen opens the right section; `verify:docs-links` covers documents, and a check covers help links.
- Changes wait in one queue inside RT.3, not as separate backlog items.

## 3. What's new

One dated entry per change that is **proven live** (`06` §4): title, who it is for, what changed, how to use it, picture of the screen as it is today. New features and improvements only. The three newest also show on the sign-in page.

## 4. Tutorial videos

Real app, invented data, full HD, one chapter per job. Rehearse the whole script until it ends with no failure, then record once with a new person. Check with a contact sheet. Originals and the list of 16 known failures: `reference/tutorial-videos/`, `reference/process/RT.8.md`.

## 5. Demo site

Its own cloud project, invented data, resets by itself, no mail to strangers, limits per visitor. Product changes flow **into** the demo, never back. Steps: `reference/process/RT.7.md`.

## 6. Public site and search

- [ ] Title, description, one heading, share picture per page; sitemap; robots; canonical address.
- [ ] App pages and private guides are not indexed.
- [ ] Fast on a phone: small pictures, few scripts. Run PageSpeed Insights.
- [ ] Google Search Console and Bing Webmaster Tools; sitemap sent.
- [ ] Google Business Profile, LinkedIn page, Product Hunt or trade listings.
- [ ] Terms, privacy, contact, `security.txt`. Consent before any cookie that is not needed.
- [ ] A request form that cannot be abused by robots.

## 7. Mail to users

Only sign-in, security, legal, and documents a person asked for. One list of allowed kinds; the send function refuses others. Check SPF, DKIM, DMARC, and that a message really arrives.

## 8. Support

A person can report a problem from the screen; the report carries page, time and request number, never their data. Errors reach the owner daily. The three commonest questions become a guide step or a clearer label.

## 9. Trust documents

Terms, privacy, data-processing agreement, list of outside services used, backup and deletion statement, incident contact. Each has a version and a date.
