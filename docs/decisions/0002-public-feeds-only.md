# 2. Read public feeds, and never scrape job portals

**Decided:** 30 December 2026

Employers publish openings through hiring systems such as Greenhouse and Lever, and those systems offer them as open feeds.
Khidki reads those, plus job boards that allow reuse in writing. It takes nothing from Naukri, LinkedIn, Indeed or similar
sites, and links to them instead.

## Why

- **It is allowed.** Every source in [`sources.ts`](../../packages/core/src/sources.ts) carries its publisher's own words. The
  portals say the opposite, and Naukri has won a court order against a job search site before.
  See [the legal guide](../legal/india.md).
- **It is better data.** A feed is the original: current, structured, and gone when the job is gone.
- **It lasts.** Feeds are built to be read. Scrapers break whenever a page changes.

## What it costs

Khidki has a fraction of the jobs on the big portals, and leans towards technology companies and others that use modern hiring
systems. The site says so, and points people to the portals too.

## Sources considered and left out

| Source                                  | Reason                                                                                                                    |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| SmartRecruiters                         | robots.txt on its feed bars every crawler except LinkedIn's                                                               |
| Remotive                                | robots.txt bars its API path, and the free feed holds only about ten jobs                                                 |
| Recruitee                               | Closes its feed to readers without a token on 10 February 2027                                                            |
| Workday, BambooHR, Darwinbox, TurboHire | Terms, robots.txt or active blocking                                                                                      |
| We Work Remotely                        | Its feed page invites reuse, but its API terms forbid job search services. Ask first                                      |
| Keka                                    | Popular in India, but its feed is undocumented. Worth asking for permission                                               |
| Adzuna                                  | **The best way to grow.** Covers India widely and allows free sites with credit, but the operator must register for a key |
