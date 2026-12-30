# 11. An API that runs on the visitor's own computer

**Decided:** 31 December 2026

People want their own tools and AI agents to search Khidki. The site is a set of plain files, so there is no server to ask.

- **The API runs on each person's computer.** It reads the public site as a browser would, and answers at `localhost` and over MCP. It
  costs nothing to run, and no one else sees what is asked.
- **It is stricter than the site.** The site ignores a filter it does not know. An agent would take the wrong jobs for the right ones,
  so here a mistake is an error that lists what would have worked.
- **It holds verified jobs only,** because some job boards do not allow theirs to be passed on.
- **It is no bulk download.** A page holds up to 50 jobs, without extracts, and links to apply come one job at a time.
- **It never applies.** It tells agents to show each application to the person first.
- **It is closed to websites.** It listens only on this computer, and refuses requests under any other name, so that a page open in a
  browser cannot reach it.
