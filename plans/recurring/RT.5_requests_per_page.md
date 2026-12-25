# RT.5 Requests per page

**When:** New screen; before a release; full pass each quarter
**Rule:** read this file first. Each fault becomes its own backlog item. Add a row to the log; never change an old one.

## Steps

1. Measure a production build, not the development server.
2. Per page and role: requests, repeats, size, time. `npm run test:browser` prints them.
3. Repeats must be 0. Tab changes and closed cards fetch nothing new.
4. Fix: join, cache, page, trim fields, combine start-up calls.
5. Lower the budget in `kit.config.json` when a page improves.

## Run log

| Date | By | Requests, repeats and kB per page | Items filed |
|---|---|---|---|
