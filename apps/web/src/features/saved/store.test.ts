import { describe, expect, it } from 'vitest';
import { parseSaved, setApplied, toggleSaved } from './store';

const NOW = new Date('2026-12-30T06:00:00.000Z');
const job = { id: 'a', path: '/jobs/writer-acme-a/', title: 'Writer', company: 'Acme', place: 'Pune' };

describe('saved jobs', () => {
  it('adds a job, newest first, and removes it when toggled again', () => {
    const one = toggleSaved([], job, NOW);
    const two = toggleSaved(one, { ...job, id: 'b' }, NOW);
    expect(two.map(({ id }) => id)).toEqual(['b', 'a']);
    expect(toggleSaved(two, job, NOW).map(({ id }) => id)).toEqual(['b']);
  });

  it('saves a job that is marked as applied, and keeps it when unmarked', () => {
    const applied = setApplied([], job, true, NOW);
    expect(applied).toMatchObject([{ id: 'a', appliedAt: NOW.toISOString() }]);
    expect(setApplied(applied, job, false, NOW)).toMatchObject([{ id: 'a', appliedAt: null }]);
  });

  it('survives storage that is empty, broken or tampered with', () => {
    expect(parseSaved(null)).toEqual([]);
    expect(parseSaved('{oops')).toEqual([]);
    expect(parseSaved('{"a":1}')).toEqual([]);
    const good = toggleSaved([], job, NOW);
    const text = JSON.stringify([...good, { id: 'x' }, { ...good[0], path: 'https://evil.test' }]);
    expect(parseSaved(text)).toEqual(good);
  });
});
