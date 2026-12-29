import type { SiteStats } from '@khidki/db';
import type { BoardOutcome } from './pipeline.ts';

interface Totals {
  boards: number;
  unchanged: number;
  seen: number;
  kept: number;
  added: number;
  closed: number;
  failed: number;
}

export function totalsBySource(outcomes: BoardOutcome[]): Map<string, Totals> {
  const totals = new Map<string, Totals>();
  for (const { board, error, unchanged, ...counts } of outcomes) {
    const sum = totals.get(board.source) ?? {
      boards: 0,
      unchanged: 0,
      seen: 0,
      kept: 0,
      added: 0,
      closed: 0,
      failed: 0,
    };
    sum.boards++;
    if (error) sum.failed++;
    if (unchanged) sum.unchanged++;
    for (const key of ['seen', 'kept', 'added', 'closed'] as const) sum[key] += counts[key];
    totals.set(board.source, sum);
  }
  return totals;
}

const count = new Intl.NumberFormat('en-IN');

export function describeRun(outcomes: BoardOutcome[], stats: SiteStats, seconds: number): string {
  const columns = ['boards', 'unchanged', 'seen', 'kept', 'added', 'closed', 'failed'] as const;
  const rows = [...totalsBySource(outcomes)].map(([source, sum]) => [
    source,
    ...columns.map((column) => count.format(sum[column])),
  ]);
  const table = [['source', ...columns], ...rows];
  const widths = table[0]?.map((_, index) => Math.max(...table.map((row) => row[index]?.length ?? 0))) ?? [];
  const lines = table.map((row) =>
    row
      .map((cell, index) =>
        index === 0 ? cell.padEnd(widths[index] ?? 0) : cell.padStart(widths[index] ?? 0),
      )
      .join('  '),
  );

  const failures = outcomes.filter((outcome) => outcome.error);
  const reasons = Map.groupBy(failures, (outcome) => outcome.error ?? '');
  const problems = [...reasons]
    .sort(([, a], [, b]) => b.length - a.length)
    .slice(0, 8)
    .map(
      ([reason, group]) =>
        `  ${group.length} × ${reason} (e.g. ${group[0]?.board.source}/${group[0]?.board.board})`,
    );

  return [
    ...lines,
    '',
    `${count.format(stats.openJobs)} open jobs from ${count.format(stats.companies)} employers, in ${Math.round(seconds)}s.`,
    ...(problems.length > 0 ? ['', 'Could not read:', ...problems] : []),
  ].join('\n');
}
