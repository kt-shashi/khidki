/**
 * Schema history. Each entry runs once, in order, and is never edited after
 * release: a change to the schema is a new entry at the end.
 */
export const MIGRATIONS: readonly string[] = [
  `
  CREATE TABLE companies (
    row   INTEGER PRIMARY KEY,
    slug  TEXT NOT NULL UNIQUE,
    key   TEXT NOT NULL UNIQUE,
    name  TEXT NOT NULL
  ) STRICT;

  CREATE TABLE jobs (
    row              INTEGER PRIMARY KEY,
    id               TEXT NOT NULL UNIQUE,
    source           TEXT NOT NULL,
    board            TEXT NOT NULL,
    external_id      TEXT NOT NULL,
    -- 1 when the posting comes from the employer's own hiring system.
    direct           INTEGER NOT NULL CHECK (direct IN (0, 1)),
    company          INTEGER NOT NULL REFERENCES companies (row),
    title            TEXT NOT NULL,
    scope            TEXT NOT NULL,
    work_mode        TEXT NOT NULL,
    category         TEXT NOT NULL,
    level            TEXT,
    min_years        INTEGER,
    max_years        INTEGER,
    employment_type  TEXT,
    salary_min       REAL,
    salary_max       REAL,
    salary_currency  TEXT,
    salary_period    TEXT,
    posted_at        TEXT,
    expires_at       TEXT,
    first_seen_at    TEXT NOT NULL,
    last_seen_at     TEXT NOT NULL,
    closed_at        TEXT,
    fingerprint      TEXT NOT NULL,
    -- 1 when a better source already lists the same role.
    duplicate        INTEGER NOT NULL DEFAULT 0 CHECK (duplicate IN (0, 1)),
    -- The job's place among those its employer listed on the same day, from 1.
    turn             INTEGER NOT NULL DEFAULT 1,
    -- The date the site sorts by, and that date on an Indian calendar.
    listed_at        TEXT GENERATED ALWAYS AS (coalesce(posted_at, first_seen_at)) VIRTUAL,
    listed_day       TEXT GENERATED ALWAYS AS (date(coalesce(posted_at, first_seen_at), '+330 minutes')) VIRTUAL
  ) STRICT;

  CREATE INDEX jobs_open ON jobs (listed_day DESC, turn, listed_at DESC, row DESC)
    WHERE closed_at IS NULL AND duplicate = 0;
  CREATE INDEX jobs_by_board ON jobs (source, board);
  CREATE INDEX jobs_by_company ON jobs (company);
  CREATE INDEX jobs_by_fingerprint ON jobs (fingerprint);

  -- What only a job's own page shows. Kept apart so that lists, which read
  -- thousands of rows to filter and count, never load it.
  CREATE TABLE job_details (
    job         INTEGER PRIMARY KEY REFERENCES jobs (row) ON DELETE CASCADE,
    url         TEXT NOT NULL,
    apply_url   TEXT NOT NULL,
    skills      TEXT NOT NULL,
    highlights  TEXT NOT NULL
  ) STRICT;

  CREATE TABLE job_cities (
    job     INTEGER NOT NULL REFERENCES jobs (row) ON DELETE CASCADE,
    city    TEXT NOT NULL,
    -- The metro region the city belongs to, or the city itself.
    market  TEXT NOT NULL,
    PRIMARY KEY (job, city)
  ) STRICT, WITHOUT ROWID;
  CREATE INDEX job_cities_by_market ON job_cities (market, job);

  CREATE VIRTUAL TABLE jobs_text USING fts5 (
    title, company, skills, places,
    content = '',
    contentless_delete = 1,
    tokenize = "porter unicode61 remove_diacritics 2 tokenchars '+#'"
  );

  CREATE TABLE boards (
    source           TEXT NOT NULL,
    board            TEXT NOT NULL,
    last_attempt_at  TEXT NOT NULL,
    last_success_at  TEXT,
    last_error       TEXT,
    -- The source's mark for the version last saved, to ask whether anything changed.
    etag             TEXT,
    failures         INTEGER NOT NULL DEFAULT 0,
    -- Reads in a row that returned nothing although jobs were open before.
    empty_reads      INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (source, board)
  ) STRICT, WITHOUT ROWID;
  `,
  // Searching moved to the visitor's browser, so the text index has no reader left.
  'DROP TABLE jobs_text;',
];
