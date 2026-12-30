# Contributing

Thank you for helping. The most useful things right now are **adding employers** and **correcting jobs that are read wrongly**.

## Setting up

You need [Node.js](https://nodejs.org) 22.23.4 or newer. Nothing else.

```bash
npm install
npm run ingest -- --source kula   # a small source, about 20 seconds
npm run dev                       # http://localhost:3000
```

Without a connection, `npm run sample` fills the empty database with invented jobs instead. The site reads the database when it
starts, so start it again after reading more jobs.

## Common changes

| To                                              | Go to                                                                                                |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Add an employer                                 | [`data/boards`](data/boards/README.md). One line, no code                                            |
| Teach it a city or an old city name             | [`cities.ts`](packages/core/src/location/cities.ts)                                                  |
| Teach it a skill, or a short form such as "SDE" | [`skills.ts`](packages/core/src/extract/skills.ts), [`synonyms.ts`](packages/search/src/synonyms.ts) |
| Fix a job filed under the wrong field           | [`category.ts`](packages/core/src/extract/category.ts)                                               |
| Add a whole new source                          | [Architecture: adding a source](docs/architecture.md#adding-a-source)                                |

When you fix something that was read wrongly, add the real wording to the test beside it. That keeps it fixed.

## Before you open a pull request

```bash
npm run check                      # formatting, lint, types and tests
npm run build && npm run verify    # after a change to the site: builds it and follows every link
```

## Branches and commits

- Branch from `main`, named after the change: `feat/…`, `fix/…`, `docs/…`, `perf/…`, `chore/…`, `ci/…`.
- Write commits as [Conventional Commits](https://www.conventionalcommits.org): `fix(core): trust a job's label over its address`.
- Keep each commit to one idea. Say in the body why it was needed, unless that is obvious.
- Merge with a merge commit, so that a branch stays readable as a unit.

## What will not be merged

Khidki reads only what publishers offer. Please do not send changes that:

- scrape Naukri, LinkedIn, Indeed or any site that forbids it,
- get past a login, CAPTCHA, rate limit or robots.txt,
- collect resumes or other personal data,
- store full job descriptions.

[The legal guide](docs/legal/india.md) gives the reasons.
