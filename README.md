# Khidki

**India's openings, in one window.** A free, open-source site that gathers jobs in India, and remote jobs open to India, from
employers' own hiring pages. Every link goes to the source. No account, ads or tracking. Not a company.

![The Khidki home page](docs/images/home-light.png)

## Run it

You need [Node.js](https://nodejs.org) 22.23.4 or newer.

```bash
npm install
npm run ingest -- --source kula   # a few jobs, in about 20 seconds
npm run dev                       # http://localhost:3000
```

## More

[Use it from your own tools or AI agent](docs/api.md) · [Put it online](docs/running-it.md) · [How it works](docs/architecture.md) · [Indian law](docs/legal/india.md) ·
[Contribute](CONTRIBUTING.md)

Code under the [MIT licence](LICENSE). Job postings belong to the employers who wrote them.
