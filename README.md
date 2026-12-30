<div align="center">

# Khidki

**India's openings, in one window.**

An open-source job board that gathers the openings employers publish themselves, keeps the ones people in India can do, and
sends you to the source to apply. It is a free project to make applying easier, not a company.

**[Open Khidki](https://kt-shashi.github.io/khidki/)**

</div>

![The home page: a search box over a list of jobs, with window light falling across the page](docs/images/home-light.png)

_Khidki_ is Hindi for window. On 30 December 2026 it showed 10,825 jobs from 1,523 employers.

## What it does

- **Lists jobs in India, and remote jobs open to India.** A remote job that does not say who may apply is left out, because
  many turn out to be for one country only.
- **Reads the way people here search.** "SDE Bangalore" finds Software Engineers in Bengaluru. Pay is shown in lakhs, and
  freshers have their own filter.
- **Shows how fresh a job is.** Each one says when it was posted and when it was last seen open. Closed jobs disappear, and
  so does anything older than six months. Talent pools with no vacancy behind them never appear.
- **Asks nothing of you.** No account, cookies, ads or tracking. Searching happens inside your browser, and saved jobs stay
  there.
- **Costs nothing to run.** GitHub reads the feeds three times a day, builds plain pages and serves them. There is no server.

![A job page in the dark theme: what the job is, a button to apply at the source, and similar jobs beside it](docs/images/job-dark.png)

## Try it

You need [Node.js](https://nodejs.org) 22.23.4 or newer.

```bash
npm install
npm run ingest -- --source kula   # a small source to start with, about 20 seconds
npm run dev                       # http://localhost:3000
```

`npm run ingest` on its own reads everything, in about eight minutes. To put a copy online, see
[running your own copy](docs/running-it.md).

## Where the jobs come from

Employers publish openings through hiring systems, which offer them as public feeds. Khidki reads **over 1,100 employers** on
Greenhouse, Lever, Ashby, Workable and Kula, plus three job boards that allow reuse: Himalayas, Jobicy and, with a free key, Adzuna.

It does **not** scrape Naukri, LinkedIn, Indeed or other portals. They forbid it, and Indian courts have stopped sites that
did. That means Khidki has only part of the market, mostly companies that use modern hiring systems. It links to the portals for the rest.

## Documentation

|                                                       |                                                                 |
| ----------------------------------------------------- | --------------------------------------------------------------- |
| [Running your own copy](docs/running-it.md)           | Trying it, putting it on GitHub Pages, removing a listing       |
| [Indian law](docs/legal/india.md)                     | What is allowed, what is not, and a checklist before going live |
| [Architecture](docs/architecture.md)                  | How it is built, and the decisions behind it                    |
| [Contributing](CONTRIBUTING.md)                       | Adding employers, fixing misread jobs, commit rules             |
| [How GetMattered works](docs/research/getmattered.md) | The analysis this project started from                          |

## Built with

TypeScript throughout, [Astro](https://astro.build), [Preact](https://preactjs.com) and [Tailwind CSS](https://tailwindcss.com)
for the site, and SQLite for storage. The typeface is [Anek](https://github.com/EkType/Anek), by Ek Type in Mumbai.

## Licence

The code is under the [MIT licence](LICENSE). It does not cover the job postings, which belong to the employers who wrote them,
or the lists of employers, which are [credited separately](data/boards/README.md).
