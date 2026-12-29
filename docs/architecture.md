# How Khidki is built

Two programs share one database file. The **worker** reads job feeds and writes. The **website** only reads.

```mermaid
flowchart LR
  feeds["Employers' feeds<br/>and job boards"] --> sources
  subgraph worker["apps/ingest, the worker"]
    sources["packages/sources<br/>fetch and translate"] --> core["packages/core<br/>judge and describe"]
  end
  core --> db[("packages/db<br/>SQLite")]
  db --> web["apps/web, the site"]
  web --> visitor["Visitor"]
  visitor -- applies --> original["The original posting"]
```

## The parts

| Part                                          | Its one job                                                                                                  | May import   |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------ |
| [`packages/core`](../packages/core/src)       | Domain rules. Is this a real job? Can it be done from India? What does it ask for? No network and no storage | nothing      |
| [`packages/sources`](../packages/sources/src) | One small connector per source, and the polite HTTP client they share. Translates feeds and judges nothing   | core         |
| [`packages/db`](../packages/db/src)           | Schema, syncing and search                                                                                   | core         |
| [`apps/ingest`](../apps/ingest/src)           | The command line: read boards, find new employers, honour opt-outs                                           | all packages |
| [`apps/web`](../apps/web/src)                 | The Next.js site. Never contacts a job source                                                                | core, db     |

Dependencies point inwards. ESLint fails the build when an import goes the other way.

Node runs the TypeScript files as they are, so the packages have no build step. Only the website is built.

## The life of a job

1. **Read.** The worker goes through [`data/boards`](../data/boards) and asks each feed for changes since last time. Unchanged
   feeds answer in a few bytes.
2. **Translate.** A connector turns the source's fields into a `RawJob`, in the source's own words.
3. **Judge.** [`normalizeJob`](../packages/core/src/normalize.ts) applies the same rules to every source. It drops postings
   with no vacancy behind them, jobs outside India, and remote jobs that do not say India may apply.
4. **Describe.** It reads experience, pay, skills and a few short extracts. The full text is then thrown away.
5. **Save.** Jobs missing from a complete feed are closed. A feed that fails closes nothing, and one that turns up empty is
   believed only the second time.
6. **Tidy.** When two sources carry the same role, the employer's own posting is shown. Each employer gets one place at the
   top of a day before anyone gets a second.
7. **Forget.** Closed jobs are deleted after 30 days.

## Adding a source

1. Read its terms and robots.txt. If either says no, stop here. [The legal guide](legal/india.md) explains why.
2. Add it to [`sources.ts`](../packages/core/src/sources.ts), quoting what the publisher says about reuse. TypeScript then
   points out everything that is missing.
3. Write a connector in [`packages/sources/src/connectors`](../packages/sources/src/connectors). `lever.ts` is a good one to
   copy, at about 80 lines.
4. Add a test with a sample in the shape the real feed uses.

## Decisions

|                                          |                                                   |
| ---------------------------------------- | ------------------------------------------------- |
| [1](decisions/0001-the-name.md)          | The name                                          |
| [2](decisions/0002-public-feeds-only.md) | Read public feeds, and never scrape job portals   |
| [3](decisions/0003-extracts-only.md)     | Keep facts and extracts, not descriptions         |
| [4](decisions/0004-sqlite.md)            | One SQLite file, using the driver built into Node |
| [5](decisions/0005-no-accounts.md)       | No accounts                                       |
