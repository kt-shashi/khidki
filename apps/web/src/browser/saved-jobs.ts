import {
  STORAGE_KEY,
  parseSaved,
  setApplied,
  toggleSaved,
  type JobToSave,
  type SavedJob,
} from '@/features/saved/store';

const listeners = new Set<() => void>();

function read(): SavedJob[] {
  try {
    return parseSaved(localStorage.getItem(STORAGE_KEY));
  } catch {
    // Storage is blocked, so nothing was ever saved.
    return [];
  }
}

let jobs = read();

function write(next: SavedJob[]) {
  jobs = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(jobs));
  } catch {
    // Blocked or full. The list then lasts until the page is closed.
  }
  listeners.forEach((listener) => listener());
}

function refresh() {
  jobs = read();
  listeners.forEach((listener) => listener());
}

// Keeps other open tabs in step, and pages that the Back button brings back as they were.
window.addEventListener('storage', refresh);
window.addEventListener('pageshow', (event) => {
  if (event.persisted) refresh();
});

/** The jobs saved in this browser. */
export const savedJobs = {
  all: (): readonly SavedJob[] => jobs,
  find: (id: string): SavedJob | undefined => jobs.find((job) => job.id === id),
  toggle: (job: JobToSave) => write(toggleSaved(jobs, job, new Date())),
  markApplied: (job: JobToSave, applied: boolean) => write(setApplied(jobs, job, applied, new Date())),
  /** Calls back after every change, until the returned function is called. */
  watch(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
