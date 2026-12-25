# RT.6 Import and export files

**When:** Importer or column change; before a release
**Rule:** read this file first. Each fault becomes its own backlog item. Add a row to the log; never change an old one.

## Steps

1. Download, change nothing, upload: 0 changes.
2. One row changed: exactly that row changes.
3. Bad file of each kind (wrong date, unknown name, duplicate, missing column, formula, 5,000 rows): refused whole, naming row and column.
4. Someone else changed the row meanwhile: refused.
5. Wrong role and wrong company: refused.
6. Opens in Excel, LibreOffice and Google Sheets; no cell starts a formula.

## Run log

| Date | By | File kinds tried | Items filed |
|---|---|---|---|
