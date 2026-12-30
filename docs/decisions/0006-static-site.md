# 6. A site of plain files, on GitHub Pages

**Decided:** 30 December 2026

Khidki is hosted on GitHub Pages and nowhere else. Pages serves files and runs nothing, so there is no server: every page is
made in advance, and searching happens in the visitor's browser. The pages are built with [Astro](https://astro.build).

## Why

- **It costs nothing,** and there is nothing to keep running, patch or have broken into.
- **It is private by design.** What someone searches for never leaves their browser.
- **It is fast.** A job's page is about 5 KB of text to download.

## Why Astro, and not the Next.js site it replaces

The first version ran on Next.js, which can also export plain files. Both were tried with the same 13,671 jobs:

|                             | Next.js export |   Astro |
| --------------------------- | -------------: | ------: |
| On disk, per job page       |         115 KB | 17.5 KB |
| All pages (limit: 1,000 MB) |       1,570 MB |  264 MB |
| Scripts on a job page       |         213 KB |    6 KB |

Next.js did not fit. It keeps a second copy of every page for its own router, which this site has no use for.

## What it costs

- **New jobs appear only when the site is rebuilt,** three times a day.
- **Searching needs JavaScript,** and first downloads a file of about 400 KB. Without scripts, every job can still be reached
  through its company.
- **The search file grows with the number of jobs.** At 50,000 it would be about 1.4 MB, and should then be split by month. On a
  slow phone, the first search already takes a few seconds. Later ones are instant.
- **No email alerts,** and nothing else that has to happen while nobody is looking.
- Pages cannot send security headers. The rules for scripts travel inside each page instead, but nothing can stop another site
  from showing Khidki in a frame.
