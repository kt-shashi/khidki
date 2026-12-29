import { expect, it } from 'vitest';
import { expandQuery } from './synonyms.ts';

it('offers the words employers use for what people type', () => {
  const [role, city] = expandQuery('SDE Bangalore');
  expect(role).toContain('software engineer');
  expect(city).toEqual(['bangalore']);
});

it('treats a known phrase as one term', () => {
  expect(expandQuery('full stack developer')).toEqual([
    ['fullstack', 'full stack', 'full-stack'],
    ['developer'],
  ]);
});

it('survives punctuation and empty input', () => {
  expect(expandQuery('  "c++" (react) *')).toEqual([['c++'], ['reactjs', 'react.js', 'react']]);
  expect(expandQuery(' -- ')).toEqual([]);
});
