# 3. Keep facts and extracts, not descriptions

**Decided:** 30 December 2026

From each posting Khidki keeps the facts (title, employer, place, dates, pay, experience, skills) and up to eight short points
with a summary. The full description is read once and thrown away.

## Why

- Facts carry no copyright in India. An employer's prose probably does, and storing it already counts as copying.
- Some publishers define what they allow. Lever's robots.txt describes search as "returning hyperlinks and short excerpts".
- Lines with a phone number or email are dropped on the way, so personal data never reaches the database.
- A short page is easier to judge than a long one, and sends people to the original sooner.

## What it costs

People need one more click to read everything. Search covers titles, employers, skills and places, but not full descriptions.
When the rules for reading postings improve, feeds have to be read again: `npm run ingest -- --fresh`.
