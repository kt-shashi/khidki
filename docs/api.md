# Search Khidki from your own tools

A small program for your own computer. Scripts can ask it for jobs over HTTP, and AI agents can connect to it over MCP. It reads the
public site, so it needs no key and no database, and nothing about you leaves your computer except the pages it opens.

You need [Node.js](https://nodejs.org) 22.23.4 or newer.

```bash
git clone https://github.com/kt-shashi/khidki.git
cd khidki
npm install
npm run api
```

## For scripts

```bash
curl "http://localhost:4100/jobs?role=backend&role=fullstack&place=bengaluru&not=senior,lead&within=7"
curl "http://localhost:4100/jobs/01f1dcfb1ed3"
```

| Address      | Answer                                                                                                |
| ------------ | ----------------------------------------------------------------------------------------------------- |
| `/jobs`      | Jobs that fit. Takes `role`, `field`, `not`, `q`, `place`, `level`, `mode`, `within`, `limit`, `page` |
| `/jobs/{id}` | One job with `applyUrl`, after asking the employer's hiring system whether it is still open           |
| `/roles`     | Every role, by field                                                                                  |
| `/places`    | Every place, with how many jobs it has                                                                |
| `/`          | What each parameter takes                                                                             |

`open` is `open`, `closed` or `unknown`. A closed job has no `applyUrl`. A mistake in a question gets a message that says what would
have worked.

## For AI agents

Add this to your agent's MCP settings, with the folder you cloned into:

```json
{
  "mcpServers": {
    "khidki": { "command": "node", "args": ["/path/to/khidki/apps/api/src/cli.ts", "--mcp"] }
  }
}
```

The agent gets four tools: `search_jobs`, `get_job`, `list_roles` and `list_places`. Then ask it for something like "find backend jobs
in Pune from this week that are not senior".

## Applying

Khidki finds jobs and gives the link. It never applies. If your agent fills in applications, **look at each one before it is sent**:

- Some hiring sites forbid automated applications, and may block you for them.
- An application is a statement about you. A wrong or invented answer is yours to explain.

## What is left out

Only jobs that the employer's own hiring system lists are here. Himalayas forbids passing its jobs on, and the terms of other job
boards are unclear about it. Please do not publish what you fetch: the postings belong to the employers.
