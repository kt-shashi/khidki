# Running your own copy

Any machine with a disk and [Node.js](https://nodejs.org) 22.18 or newer will do. One small virtual server is enough.

**First, read [the legal guide](legal/india.md) and work through its checklist.**

## Setting up

```bash
npm ci
cp .env.example .env    # then fill it in
npm run ingest          # reads every source, in about ten minutes
npm run build
```

It is slow on purpose. Lever asks for one request a second, and Workable objects to much more than one every five seconds.
Later reads ask only for changes: on a second read, 295 of 296 Ashby boards answered "nothing new" in a few bytes.

## Keeping it going

Two programs run side by side, and share `data/khidki.db`:

```bash
npm start                       # the website, on port 3000. Set PORT to change it
npm run ingest -- --every 6h    # the worker
```

Run both under a process manager that restarts them, such as systemd or pm2, and put a web server with HTTPS in front of the
website.

## Updating

```bash
git pull
npm ci
npm run build
npm run ingest -- --fresh       # reads everything again under the new rules
```

Then restart both programs.

## Removing something

Add it to [`data/opt-outs.json`](../data/opt-outs.json) and run any ingest. It disappears at once and never returns.

```json
{
  "sources": [],
  "companies": ["Example Pvt. Ltd."],
  "boards": [{ "source": "lever", "board": "example" }],
  "urls": ["https://jobs.lever.co/example/123"]
}
```

For a small, quick run: `npm run ingest -- --source kula`.

## Finding more employers

```bash
npm run discover -- --source greenhouse
```

This goes through an open directory of employers and adds those with jobs for India to [`data/boards`](../data/boards). It takes
from minutes to over an hour, and continues where it left off if you stop it.

## Backups

None are needed. The database can be rebuilt from the feeds at any time.
