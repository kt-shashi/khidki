'use client';

import { useSyncExternalStore } from 'react';
import { STORAGE_KEY, parseSaved, setApplied, toggleSaved, type JobToSave, type SavedJob } from './store';

const NOTHING: SavedJob[] = [];
const listeners = new Set<() => void>();
let cachedText: string | null = null;
let cachedJobs: SavedJob[] = NOTHING;

function readText(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/** React compares snapshots by identity, so the same text must give the same list. */
function snapshot(): SavedJob[] {
  const text = readText();
  if (text !== cachedText) {
    cachedText = text;
    cachedJobs = parseSaved(text);
  }
  return cachedJobs;
}

function write(jobs: SavedJob[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(jobs));
  } catch {
    // Storage is blocked or full. There is nowhere else to keep the list.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Keeps other open tabs in step.
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

export function useSaved() {
  const jobs = useSyncExternalStore(subscribe, snapshot, () => NOTHING);
  return {
    jobs,
    toggle: (job: JobToSave) => write(toggleSaved(snapshot(), job, new Date())),
    markApplied: (job: JobToSave, applied: boolean) =>
      write(setApplied(snapshot(), job, applied, new Date())),
  };
}
