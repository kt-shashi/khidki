# Employer boards

Each file lists the employers read from one hiring system. One line is one employer:

```json
{ "board": "cred", "company": "CRED", "indian": true }
```

- `board` is the employer's name in the address of its job page: `jobs.lever.co/cred` gives `cred`.
- `company` is the name to show. Leave it out if the feed already gives a good one.
- `indian` means the employer hires in India by default, so a job marked only "Remote" is read as remote in India.

`excluded.json` lists boards left out on purpose, each with a reason. Publishers who asked to be left out are in
[`../opt-outs.json`](../opt-outs.json).

## Adding an employer

Add a line to the right file, then check it:

```bash
npm run ingest -- --source lever --board cred
```

## Credits

Most of these boards were found by going through two open directories and keeping the employers with jobs for people in
India. Both are shared under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/):

- **StoreSignal ATS job boards directory**, <https://github.com/storesignalhq/ats-job-boards>
- **LastRound AI ATS company directory**, <https://datahub.io/lastroundai-hiring-data/lastroundai-hiring-data/ats-directory>,
  a companion to its [pay transparency study](https://datahub.io/lastroundai-hiring-data/lastroundai-hiring-data/pay-transparency)

Changes made: filtered to employers with jobs for India, reshaped into these files, and some names corrected.
