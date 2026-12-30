# 8. Add jobs from Adzuna, on its terms

**Decided:** 30 December 2026, by the owner, to use it for now

Employers' own feeds miss most large Indian employers. [Adzuna](https://www.adzuna.in) had 65,087 jobs in India from 30 days,
and its official API gives them out for free with a key.

## How its terms are met

| Its [terms](https://developer.adzuna.com/docs/terms_of_service) ask for | What Khidki does                                                               |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Its name beside each advert, linked, at least 116 by 23 pixels          | A label on every row and job page                                              |
| Its links                                                               | Apply and the full posting both lead to Adzuna                                 |
| No published figures, such as vacancy counts                            | Its jobs are left out of every number, and lists say "and more through Adzuna" |
| Listings refreshed, and closed ones removed                             | Three reads a day, and no job stays longer than seven days                     |
| All data removed when the agreement ends                                | Without the key, the next run deletes its jobs                                 |

Salaries that Adzuna only predicts are not shown, because Khidki shows what employers state.

## robots.txt

The API's address bars all crawlers, as such addresses often do. Khidki obeys that file everywhere else. Here the publisher
issued a key and documents how to call the API, so its terms apply instead. The HTTP client allows this only for a site it
holds a key for.

## Still open

Two points are unclear, and Adzuna should answer them **before the site is public again**:

- API users must not "contact advertisers or other content providers to obtain their listings". Khidki also reads employers'
  public feeds.
- The free tier is "intended for evaluating the API". Lasting use may need more.

To leave Adzuna out, remove its two secrets or add `adzuna` to `sources` in `data/opt-outs.json`.

## Limits

A run asks for 8 pages of 50 jobs, so three runs a day make 24 requests. Taking everything would also pass the 1 GB that GitHub Pages
allows for a site.
