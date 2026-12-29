import type { SourceId } from '@khidki/core';
import type { Connector } from '../connector.ts';
import { ashby } from './ashby.ts';
import { greenhouse } from './greenhouse.ts';
import { himalayas } from './himalayas.ts';
import { jobicy } from './jobicy.ts';
import { lever } from './lever.ts';
import { recruitee } from './recruitee.ts';
import { workable } from './workable.ts';

/** Adding a source means writing one connector and listing it here and in core's catalogue. */
export const CONNECTORS: Readonly<Record<SourceId, Connector>> = {
  greenhouse,
  lever,
  ashby,
  workable,
  recruitee,
  himalayas,
  jobicy,
};
