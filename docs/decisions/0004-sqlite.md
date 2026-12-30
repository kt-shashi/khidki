# 4. One SQLite file, using the driver built into Node

**Decided:** 30 December 2026

Jobs live in a single SQLite file, `data/khidki.db`, opened with `node:sqlite`.

## Why

- Jobs have to be remembered between reads: when each was first seen, and whether it is still there. One file with one writer
  is enough for that.
- There is no server to run, so trying the project takes three commands. On GitHub, the file is kept in the cache between runs.
- `better-sqlite3` is the usual choice, but has to be compiled when no ready-made build fits. That failed on the first Windows
  machine we tried. The built-in driver needs nothing.

## What it costs

- Node still marks the module experimental, so its interface could change. All use of it is inside `packages/db`.
- Visitors never reach the database. It is read while the site is built, and [the search](0006-static-site.md) works from a file
  made from it.
