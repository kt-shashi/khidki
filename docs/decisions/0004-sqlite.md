# 4. One SQLite file, using the driver built into Node

**Decided:** 30 December 2026

Jobs live in a single SQLite file, `data/khidki.db`, opened with `node:sqlite`.

## Why

- The site holds tens of thousands of jobs and has one writer. SQLite answers its searches in milliseconds, and full-text
  search is included.
- There is no server to run, so trying the project takes three commands.
- `better-sqlite3` is the usual choice, but has to be compiled when no ready-made build fits. That failed on the first Windows
  machine we tried. The built-in driver needs nothing.

## What it costs

- Node still marks the module experimental, so its interface could change. All use of it is inside `packages/db`.
- The website and the worker need to share a disk. Hosts without one, such as serverless platforms, would need a different
  implementation of that package.
