import { Catalogue, JobStore, openDatabase } from '@khidki/db';
import { loadConfig } from './config.ts';
import { addSampleJobs } from './sample.ts';

const config = loadConfig();
const db = openDatabase(config.databasePath);
try {
  const { openJobs } = new Catalogue(db).totals();
  if (openJobs > 0) {
    throw new Error(
      `${config.databasePath} already holds ${openJobs} jobs. To try the site with invented ones, set DATABASE_PATH to a new file.`,
    );
  }
  const jobs = addSampleJobs(new JobStore(db));
  console.log(`Added ${jobs.length} invented jobs to ${config.databasePath}.`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  db.close();
}
