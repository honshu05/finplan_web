# RT.9 Dependencies and security

**When:** Weekly
**Rule:** read this file first. Each fault becomes its own backlog item. Add a row to the log; never change an old one.

## Steps

1. `npm run verify:dependency-audit` and `npm run verify:renewals`.
2. Update small versions together, big ones alone, each with the full suite.
3. `node scripts/checks/verify-secrets.mjs --history` once a month.
4. Read failed sign-ins, refused requests and permission changes.
5. Read the base image and platform notices for end-of-support dates.

## Run log

| Date | By | Updated, and exceptions left | Items filed |
|---|---|---|---|
