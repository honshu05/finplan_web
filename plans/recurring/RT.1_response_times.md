# RT.1 Response-time watch

**When:** Every release; weekly
**Rule:** read this file first. Each fault becomes its own backlog item. Add a row to the log; never change an old one.

## Steps

1. Same weekday and hours as last time. Leave out health calls.
2. Middle, slowest 10 %, slowest 1 %, errors, cold starts, for the API and the ten busiest addresses.
3. Check the log tool did not cut the sample.
4. Slower by a quarter, or slowest 10 % over 1 second: find the cause (query count, missing index, cold start, big answer) and file an item.
5. Database: slow statements, connections, size, fastest-growing tables.

## Run log

| Date | By | Numbers beside the last run | Items filed |
|---|---|---|---|
