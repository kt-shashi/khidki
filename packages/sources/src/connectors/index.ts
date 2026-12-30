import type { SourceId } from '@khidki/core';
import type { Connector } from '../connector.ts';
import { adzuna } from './adzuna.ts';
import { ashby } from './ashby.ts';
import { greenhouse } from './greenhouse.ts';
import { himalayas } from './himalayas.ts';
import { jobicy } from './jobicy.ts';
import { kula } from './kula.ts';
import { lever } from './lever.ts';
import { workable } from './workable.ts';

/** Adding a source means writing one connector and listing it here and in core's catalogue. */
export const CONNECTORS: Readonly<Record<SourceId, Connector>> = {
  greenhouse,
  lever,
  ashby,
  workable,
  kula,
  himalayas,
  jobicy,
  adzuna,
};
