# Running your own copy

Khidki needs a public GitHub repository and nothing else. GitHub reads the feeds, builds the site and serves it, for free.

**First, read [the legal guide](legal/india.md) and work through its checklist.**

## On your own computer

You need [Node.js](https://nodejs.org) 22.23.4 or newer.

```bash
npm install
npm run ingest                      # reads every source, in about eight minutes
npm run dev                         # http://localhost:3000, for working on it
npm run build && npm run preview    # exactly what visitors will get
```

In a hurry? `npm run ingest -- --source kula` reads one small source in about 20 seconds, and `npm run sample` fills an empty
database with invented jobs without reading anything.

The first read is slow on purpose. Lever asks for one request a second, and Workable objects to much more than one every five
seconds. Later reads ask only for changes: on a second read, 295 of 296 Ashby boards answered "nothing new" in a few bytes.

## Putting it online

1. **Make the repository public.** On GitHub's free plan, Pages works only for public repositories.
2. **Say who runs it.** Under **Settings → Secrets and variables → Actions → Variables**, add:

   | Variable             | For example                                                                                         |
   | -------------------- | --------------------------------------------------------------------------------------------------- |
   | `OPERATOR_NAME`      | The name shown on the privacy, terms and removal pages                                              |
   | `CONTACT_EMAIL`      | Where complaints and removal requests go. It will be public                                         |
   | `CRAWLER_USER_AGENT` | `KhidkiBot/0.1 (+https://you.github.io/khidki/sources/)`, so that publishers can see who is reading |

   To add jobs from Adzuna, get a free key from [its developer site](https://developer.adzuna.com) and save it under **Secrets**
   as `ADZUNA_APP_ID` and `ADZUNA_APP_KEY`. Read [the decision](decisions/0008-adzuna.md) first. Without a key, Adzuna is left out.

3. **Switch on Pages.** Under **Settings → Pages**, set **Source** to **GitHub Actions**.
4. **Start the first run.** Under **Actions → Publish**, press **Run workflow**. After about ten minutes the site is at
   `https://<your name>.github.io/<repository>/`.

To rehearse before going public, run the same workflow with **trial** ticked. It reads the feeds and builds the site, but puts
nothing online. A private repository has about 2,000 free minutes a month, and one trial takes about nine.

## Keeping it going

[`publish.yml`](../.github/workflows/publish.yml) runs at 06:17, 13:17 and 20:17 Indian time, and after every change to `main`.
If anything fails, the last good site stays online and GitHub sends you an email.

- **GitHub pauses the schedule after 60 days without a commit.** Open **Actions → Publish** and press **Enable workflow**.
- **After changing how jobs are read,** run it once with **fresh** ticked, so that every job is read by the new rules.
- **If a source refuses GitHub's computers,** its jobs stay as they were and the run's log names it. Do not work around it.

## Removing something

Add it to [`data/opt-outs.json`](../data/opt-outs.json) and commit to `main`, which GitHub's own editor can do from a phone. The
site is rebuilt at once, without waiting for the next read, and what you removed never returns.

```json
{
  "sources": [],
  "companies": ["Example Pvt. Ltd."],
  "boards": [{ "source": "lever", "board": "example" }],
  "urls": ["https://jobs.lever.co/example/123"]
}
```

## Finding more employers

```bash
npm run discover -- --source greenhouse
```

This goes through an open directory of employers and adds those with jobs for India to [`data/boards`](../data/boards). It takes
from minutes to over an hour, and continues where it left off if you stop it.

## Using your own domain

Set it under **Settings → Pages → Custom domain**. The next build picks the new address up by itself. A domain of your own also
makes `robots.txt` count, and lets you move to another host without losing visitors.

## Another host

`apps/web/dist` is a folder of plain files that any web server can serve. Set `SITE_URL` before building, and point unknown
addresses at `404.html`.

## Backups

None are needed. The database can be rebuilt from the feeds at any time.
