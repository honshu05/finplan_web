# RT.2 Test-data clean-up

**When:** When test data builds up. Local databases only
**Rule:** read this file first. Each fault becomes its own backlog item. Add a row to the log; never change an old one.

## Steps

1. Name the database and prove it is local. Never the shared company, never production.
2. List what would go: counts per table, by the marker the seed script uses.
3. Show the owner the counts and get a yes.
4. Delete in one transaction, children first; repeat the count.
5. Remove leftover test containers and folders that you started.

## Run log

| Date | By | Counts before and after | Items filed |
|---|---|---|---|
