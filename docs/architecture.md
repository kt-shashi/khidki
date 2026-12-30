# How Khidki is built

There is no server. A **worker** reads job feeds into a small database, a **builder** turns the database into plain files, and
GitHub Pages serves them. Searching happens in the visitor's browser.

```mermaid
flowchart LR
  feeds["Employers' feeds<br/>and job boards"] --> sources
  subgraph actions["GitHub Actions, three times a day"]
    subgraph worker["apps/ingest, the worker"]
      sources["packages/sources<br/>fetch and translate"] --> core["packages/core<br/>judge and describe"]
    end
    core --> db[("packages/db<br/>SQLite")]
    db --> web["apps/web, the builder"]
  end
  web --> pages["GitHub Pages<br/>one page per job,<br/>and a search file"]
  pages --> browser["Visitor's browser<br/>packages/search"]
  browser -- applies --> original["The original posting"]
```

## The parts

| Part                                          | Its one job                                                                                                  | May import       |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------- |
| [`packages/core`](../packages/core/src)       | Domain rules. Is this a real job? Can it be done from India? What does it ask for? No network and no storage | nothing          |
| [`packages/sources`](../packages/sources/src) | One small connector per source, and the polite HTTP client they share. Translates feeds and judges nothing   | core             |
| [`packages/db`](../packages/db/src)           | Schema and syncing: what is new, what has closed, what is listed twice                                       | core             |
| [`packages/search`](../packages/search/src)   | The search engine for the browser, and the compact file it reads                                             | core/browser     |
| [`apps/ingest`](../apps/ingest/src)           | The command line: read boards, find new employers, honour opt-outs                                           | all packages     |
| [`apps/web`](../apps/web/src)                 | The Astro site. Reads the database while building, and never contacts a job source                           | core, db, search |

Dependencies point inwards. ESLint fails the build when an import goes the other way, or when code meant for the browser asks
for something a browser does not have.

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
7. **Publish.** The builder makes a page for every open job from the last six months, a page for every employer, and one file for
   the search. Older postings are often never filled. The worker still keeps them, in case the employer posts them afresh.
8. **Forget.** Closed jobs lose their page at the next build, and are deleted from the database after 30 days.

## The website

Code is kept apart by where it runs:

| Folder in `apps/web/src`        | Runs                                                                             |
| ------------------------------- | -------------------------------------------------------------------------------- |
| `pages`, `layouts`, `build`     | Once, while building. Only these may touch the database or the settings          |
| `browser`                       | In the browser, on fixed pages: saving, the theme, ages such as "2 hours ago"    |
| `features`, `components`, `lib` | Both. A row of a job list is the same code on a fixed page and in search results |

Fixed pages carry almost no script. Two pages are small [Preact](https://preactjs.com) programs: the search, and the list of
saved jobs.

### How the search works

1. [`packJobs`](../packages/search/src/search-file.ts) writes every job's facts as columns of numbers and short texts. It holds
   no extracts and no links.
2. The search page downloads that file once and keeps it in memory.
3. [`TextIndex`](../packages/search/src/text-index.ts) cuts words back to their stems. Every word typed must match, in any
   spelling that [`synonyms.ts`](../packages/search/src/synonyms.ts) knows: "SDE" finds Software Engineers.
4. [`JobIndex`](../packages/search/src/job-index.ts) applies the filters and sorts. A match in the title counts most, titles that
   say it the way it was typed come first, and older jobs fade.

### Addresses

`/jobs/data-analyst-acme-3f9a1c2b7d4e/` ends in the job's id. When an employer changes a title, the address changes with it, so
the "not found" page looks the id up and sends the visitor on. If the job has closed, it says so and shows similar ones.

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
| [6](decisions/0006-static-site.md)       | A site of plain files, on GitHub Pages            |
| [7](decisions/0007-six-months.md)        | Nothing older than six months                     |
