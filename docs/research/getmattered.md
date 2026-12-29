# How GetMattered works, and what Khidki takes from it

_Read on 30 December 2026, from public pages only. Nobody signed in, and the app behind the login was not seen._

**In short.** [GetMattered](https://getmattered.com) is a paid service that finds jobs, rewrites your resume for each one
and submits the application for you. Its job supply is not classic web scraping. It reads the **public job feeds** of
applicant tracking systems (ATS), the software employers use to publish openings. That part is worth learning from. The
auto-apply part is not something Khidki should copy.

## The product

| Topic            | What the site says                                                                                                                                              |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Promise          | "Auto-apply that ends on an interview."                                                                                                                         |
| Operator         | One person, in business as an individual ([about](https://getmattered.com/about))                                                                               |
| Flow             | Match jobs to a resume, score them 0 to 100, tailor the resume, create the employer account if one is needed, submit, then wait for the employer's confirmation |
| Free plan        | 5 applications in total, then a paid plan                                                                                                                       |
| Paid plans       | $38.99 and $89.99 a month, up to 280 and 650 applications a month ([pricing](https://getmattered.com/pricing.md))                                               |
| Sign-in          | Needed to see any job. `/jobs` returns 404 to visitors, and no job page is in the sitemap                                                                       |
| Other interfaces | iPhone and Android apps, a developer API, and an MCP server for AI assistants                                                                                   |
| Built with       | TanStack Start and React on Cloudflare, set in the Geist typeface                                                                                               |
| India            | Not mentioned on any page read. The FAQ says roles in "Berlin, London, Toronto or Austin" get the same service                                                  |

## Where its jobs come from

```
 Find boards            Read feeds               Keep them fresh          Use them
 ───────────            ──────────               ───────────────          ────────
 Open directory of  →   Public JSON feed of  →   Re-check postings,   →   Score against a resume,
 employer boards        each employer board      pull closed ones         then auto-apply
 + users' searches
```

**1. It finds employer boards.** The About page credits "the StoreSignal ATS job boards directory", used under CC BY 4.0,
for some board addresses. An article adds that other boards come from "our users' searches".

**2. It reads each board's public feed.** The same article lists the feeds it relies on
([source](https://getmattered.com/blog/search-greenhouse-lever-ashby-job-boards)):

| System     | Public feed, no login                               |
| ---------- | --------------------------------------------------- |
| Greenhouse | `boards-api.greenhouse.io/v1/boards/{company}/jobs` |
| Lever      | `api.lever.co/v0/postings/{company}?mode=json`      |
| Ashby      | `api.ashbyhq.com/posting-api/job-board/{company}`   |

**3. The index is large.** It published these counts for 2 November 2026, for those three systems:

| System     |    Boards | Open postings | Posted in the last 30 days |
| ---------- | --------: | ------------: | -------------------------: |
| Greenhouse |     3,559 |        48,405 |                     28,751 |
| Lever      |     1,235 |        24,737 |                     15,471 |
| Ashby      |     2,152 |        18,059 |                     11,007 |
| **Total**  | **6,946** |    **91,201** |               55,229 (61%) |

**4. It removes dead postings.** It re-checks each posting and "pulls a card when our checks find the posting closed or
gone" ([source](https://getmattered.com/blog/ghost-jobs-laws-2026-how-to-spot)). It does not say how often.

**5. It can also use job boards through your own account.** LinkedIn, StepStone and Dice connectors are listed as live.
Its FAQ admits that "LinkedIn does not allow automated activity and can restrict an account for it."

## What it does well

- **It goes to the source.** An employer's own feed is accurate, current and meant for publication. A copy on another job
  board is none of those for certain.
- **It treats dead listings as a defect.** People lose hours to jobs that closed weeks ago.
- **It shows how well a job fits before you spend time on it.**
- **It is open about its sources,** down to the licence of its board directory.

## Where it falls short, for India

- Nothing separates a remote job that India may apply to from one limited to the US.
- Jobs cannot be browsed without an account, and useful volume costs $38.99 a month.
- No sign of rupee salaries in lakhs, years-of-experience filters, or Indian cities and hiring terms.
- **It answers for you.** Its [terms](https://getmattered.com/legal/terms) say that when a form needs an answer it does not
  have, "we choose one so that your application can go out". They add that this can cover subjects such as "your right to
  work, a criminal record, your date of birth". Where a phone number is missing, "we enter a placeholder number".
  An applicant could end up sending an employer something untrue.

## What Khidki does with this

| Lesson                                      | Decision in Khidki                                                                            |
| ------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Public ATS feeds are the best supply        | **Adopt.** The same class of source, read directly                                            |
| An open directory finds employer boards     | **Adopt.** Openly licensed directories, credited, filtered to employers with jobs for India   |
| Closed jobs must disappear                  | **Adopt, and show it.** Every listing states when it was posted and last checked              |
| Remote rarely means "anywhere"              | **Add.** A remote job is listed only when the posting says India, APAC or worldwide may apply |
| Jobs hide behind a login                    | **Reverse.** Everything is public, with no account                                            |
| Resume upload and scoring                   | **Leave out.** No personal data collected means little to leak and little to regulate         |
| Auto-apply, invented answers, LinkedIn bots | **Refuse.** People apply themselves, on the employer's own page                               |

## Keeping a clean distance

GetMattered's terms forbid using its service "to build a competing product". Khidki therefore uses **none** of its data, API,
code, text or design. This page records facts from its public pages, with links. Every feed Khidki reads belongs to an
employer or a job board that publishes it, and is reached directly.
