# Running Khidki under Indian law

_Checked on 30 December 2026. This is research, not legal advice. Have a practising Indian lawyer read it before you launch,
above all the sections on copying, on computer access and on placement agencies._

## The short answer

You may run a free site like this one in India, as long as it stays an index and not a copy. No law we found forbids it
or requires a licence for it today. No court has approved it either, so the design has to keep the risk low:

- read only feeds that employers and job boards publish for others to read,
- keep facts and a short extract, never the full posting,
- send people to the original to apply,
- keep no personal data,
- take things down quickly when asked.

Copying listings from Naukri, LinkedIn or Indeed would be a different matter. **In December 2005 the Delhi High Court ordered
a job search site, Bixee.com, to stop deep-linking to and copying Naukri's listings**
([Business Standard](https://www.business-standard.com/article/economy-policy/hc-tells-site-not-to-use-naukri-com-content-105122901007_1.html)).
That is the closest Indian case to this project, and the reason Khidki sends people to those sites but takes nothing from them.

## The three largest risks

| Risk                                                        | Why it is real                                                                                                                                                                                                                                                                      | How Khidki lowers it                                                                                       |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| **A sudden court order over copying**                       | Indian courts have granted such orders before hearing the other side. In 2022 one blocked a whole site over scraped listings ([Just Dial order](https://images.assettype.com/barandbench/2022-04/1a6162ca-ea77-479f-89c8-76a38f6a737a/Just_Dial_v__M_s_Local_Search_Solutions.pdf)) | Takes nothing from rival portals, keeps short extracts, and can switch off any source, employer or posting |
| **A claim that reading the feeds was "without permission"** | Section 43 of the IT Act covers copying data without permission, and section 66 makes it a crime when done dishonestly. No court has ruled on public feeds                                                                                                                          | Records each publisher's own words on reuse, obeys robots.txt, and has no way around a block               |
| **Being treated as a placement agency**                     | A 2025 Maharashtra Act counts "publication of advertisement" as a placement activity, with up to three years in prison for acting unregistered                                                                                                                                      | Acts for no employer, takes no resumes or fees. The Act needs a notification to start, and we found none   |

## What each law asks, and what the code does

| Law                                                                                                                                          | What matters here                                                                                                                                                                                                                                               | In Khidki                                                                                                                                                                             |
| -------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **[IT Act, 2000](https://indiacode.gov.in/server/api/core/bitstreams/770a7d02-48f2-4274-bab9-10d0f48ee264/content)**, s.43 and s.66          | Permission is the question. Lever says its postings "may be scraped by third parties". Its robots.txt allows search, which it describes as "hyperlinks and short excerpts". Ignoring a refusal, or getting past a login or CAPTCHA, would be hard to defend     | [`HttpClient`](../../packages/sources/src/http/client.ts) reads robots.txt first and stops at a refusal. Permissions are quoted in [`sources.ts`](../../packages/core/src/sources.ts) |
| **[Copyright Act, 1957](https://copyright.gov.in/Documents/Copyrightrules1957.pdf)**                                                         | Facts are free: "there cannot be any copyright in facts" ([ANI v OpenAI](https://indiankanoon.org/doc/93327052/), para 97). An employer's own prose is probably protected, and even storing it is a restricted act (s.14). No safe length is set for an extract | [`highlights.ts`](../../packages/core/src/extract/highlights.ts) keeps at most eight short points and a summary. The full text is read, then discarded                                |
| **[Data protection Act, 2023](https://www.meity.gov.in/static/uploads/2024/06/2bf1f0e9f04e6fb4f8fef35e82c42aa5.pdf)** (DPDP)                 | Its main duties start **18 months after 13 November 2025, in May 2027** ([notification](https://egazette.gov.in/WriteReadData/2025/267647.pdf)). Details a person made public themselves are exempt, but software cannot tell who published them                | Lines with a phone number or email are dropped before saving. No accounts, cookies or analytics. Saved jobs never leave the browser                                                   |
| **[IT Rules, 2021](https://www.meity.gov.in/static/uploads/2026/02/550681ab908f8afb135b0ad42816a1c9.pdf)**, as amended in February 2026      | A site that picks its own content is probably not a protected "intermediary". The duties are cheap, so follow them anyway: a named contact, a reply in 24 hours and a result in 7 days. The limits were cut on 20 February 2026, so older guides are wrong      | The [removal page](../../apps/web/src/pages/removal.astro) states them, and [`opt-outs.json`](../../data/opt-outs.json) carries requests out for good                                 |
| **[Emigration Act, 1983](https://indiacode.gov.in/handle/123456789/533807)**                                                                 | "Recruitment" for work abroad includes "the issuing of any advertisement", and recruiting agents need a certificate. Remote work from India involves no departure, so it falls outside                                                                          | [`abroad.ts`](../../packages/core/src/location/abroad.ts) leaves out jobs advertised in India but done in another country                                                             |
| **[Maharashtra Private Placement Agencies Act, 2025](https://prsindia.org/files/bills_acts/acts_states/maharashtra/2025/Act24of2025MH.pdf)** | "Placement" means actual appointment, which helps an index. The wide wording does not                                                                                                                                                                           | See "Dates to watch" below                                                                                                                                                            |
| **[Trade Marks Act, 1999](https://indiacode.gov.in/handle/123456789/516626)**, s.30                                                          | Naming an employer to say whose job it is counts as honest use. Logos go further than needed                                                                                                                                                                    | Names in plain text, no logos, and a line saying Khidki is not connected with them                                                                                                    |
| **[Consumer Protection Act, 2019](https://consumeraffairs.gov.in/public/upload/files/CP%20Act%202019_1732700731.pdf)**                       | A free service is mostly outside it. Paid placement would bring in the e-commerce rules, with stricter ones from 1 January 2027                                                                                                                                 | No paid placement, no invented salaries                                                                                                                                               |
| **Social Security Code, 2020**                                                                                                               | In force since 21 November 2025. A "career centre" is a government term, and reporting vacancies is the employer's duty                                                                                                                                         | The site never calls itself one                                                                                                                                                       |
| **[CERT-In directions, 2022](https://www.cert-in.org.in/PDF/CERT-In_Directions_70B_28.04.2022.pdf)**                                         | Businesses must report incidents within 6 hours and keep logs for 180 days. A private individual is probably outside                                                                                                                                            | There is no server to break into. GitHub keeps the logs of the site itself, and the operator cannot see them                                                                          |

## What must never be added

1. Listings from Naukri, LinkedIn, Indeed, Foundit, Internshala, Instahyre, Apna or any other portal, without written permission.
2. Anything that gets past a login, a CAPTCHA, a rate limit or an IP block.
3. Resumes, applications, fees or work on behalf of an employer.
4. On-site jobs outside India.
5. A public download of the listings, or an API that serves them to the world. The [local API](../api.md) is neither: it runs on
   one person's computer, reads the site as their browser would, and leaves out every job that came through a job board. Himalayas forbids passing its jobs on, and full copies raise every copyright risk
   above. The file the search page reads is part of the site, and holds facts only: no extracts and no links. Himalayas says
   itself that a site may fetch its jobs in "a build step" and serve them "from your own origin"
   ([API guide](https://himalayas.app/api)). Never offer that file to others.
6. `JobPosting` markup for search engines. Himalayas forbids it for its jobs, and Google asks for the full description,
   which Khidki does not keep.

## GitHub's own rules

The site is hosted on [GitHub Pages](../running-it.md), so these apply too:

- Pages is "not intended for or allowed to be used as a free web-hosting service to run your online business, e-commerce site"
  or paid software ([limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)). Khidki has
  to stay free. Donation links are allowed.
- Actions may be used for "the production, testing, deployment, or publication" of the project, and heavy use can be restricted
  ([terms](https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features#actions)). That is
  why the feeds are read three times a day and no more.
- After a copyright notice, GitHub gives about one working day to fix it, and then switches the whole repository off, and the
  site with it ([policy](https://docs.github.com/en/site-policy/content-removal-policies/dmca-takedown-policy)). Read the mail of
  your GitHub account.
- GitHub records the IP address of every visitor. The privacy page says so.

## Before you go live

- [ ] Set `OPERATOR_NAME` and `CONTACT_EMAIL`. The privacy, terms and removal pages show them, and warn until they are set.
- [ ] Watch that mailbox. The removal page promises a first reply within **24 hours**, copyright action within **36 hours**,
      court or government orders within **3 hours** and the rest within **7 days**. A removal is online within minutes of a commit. Change the page if you cannot keep to that.
- [ ] Set `CRAWLER_USER_AGENT` to a name and a page, so that publishers can reach you.
- [ ] Read each source's terms again, and update `checked` in [`sources.ts`](../../packages/core/src/sources.ts).
- [ ] Search the [trade marks register](https://tmrsearch.ipindia.gov.in/) for the name. We could not: the search needs a person.
- [ ] Have a lawyer read this page.

## Dates to watch

| When           | What                                                                                                                                                   |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Any day        | Maharashtra may bring its placement agencies Act into force. Agencies that exist by then get 180 days to register. Check the state gazette every month |
| 1 January 2027 | New e-commerce rules on sponsored listings. They matter only if you ever accept paid placement                                                         |
| 15 March 2027  | ANI's appeal against OpenAI is listed in the Delhi High Court. It may change what counts as fair use of public text                                    |
| May 2027       | The main duties of the data protection Act begin                                                                                                       |
| Unknown        | The Overseas Mobility Bill, which would replace the Emigration Act, is still a draft                                                                   |

## What is unsettled

We found no Indian ruling on any of these, which does not prove that none exists:

- whether reading a public feed can be "without permission" under the IT Act,
- whether robots.txt or website terms bind someone who only reads a page,
- whether a job description is protected by copyright,
- whether a job aggregator is an intermediary.

The government has told Parliament that scraping public _user_ data is regulated by the IT Act
([Rajya Sabha, 7 February 2025](https://sansad.in/getFile/annex/267/AU558_hhtT2g.pdf?source=pqars)). That is a statement of
policy, and it concerns people's data rather than job postings.

ANI v OpenAI was decided for OpenAI in July 2026, but do not lean on it. The court stressed that the use was "completely an
internal process" that gave nothing to third parties (para 189). A public website is the opposite.

## How this was checked

The Acts, gazette notifications and the ANI judgment were read directly. The Bixee order was read only in press reports, and
its final outcome is not known.
