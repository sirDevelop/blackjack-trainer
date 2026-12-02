import React from 'react';
import { CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import { formatCount } from '@/utils/basicStrategy';
import { ACTION_LABELS } from '@/utils/coach';
import { AREA_LABELS, TARGETS, status, summarize } from '@/utils/shoeRecord';
import { cn } from '@/lib/utils';
import { money } from '@/utils/format';

const TONE = {
  good: 'border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/40',
  warn: 'border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/40',
  bad: 'border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/40',
};
const ICON = { good: '✓', warn: '!', bad: '✗' };

/** Accuracy tiles: percentage, right/total, and a status symbol (not color alone). */
export const AccuracyTiles = ({ summary, areas = Object.keys(AREA_LABELS) }) => (
  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
    {areas
      .filter((k) => summary[k][1] > 0 || ['plays', 'bets', 'rc', 'tc'].includes(k))
      .map((k) => {
        const [right, total] = summary[k];
        const st = status(summary[k], TARGETS[k]);
        return (
          <div key={k} className={cn('rounded-lg border p-3', st ? TONE[st] : 'border-gray-200 dark:border-gray-700')}>
            <div className="text-xs text-gray-600 dark:text-gray-300">{AREA_LABELS[k]}</div>
            <div className="text-2xl font-bold tabular-nums">{total ? `${Math.round((right / total) * 100)}%` : '–'}</div>
            <div className="text-xs text-gray-500 dark:text-gray-400 tabular-nums">
              {st && <span className="mr-1 font-semibold">{ICON[st]}</span>}
              {total ? `${right}/${total}` : 'no data'}
            </div>
          </div>
        );
      })}
  </div>
);

const Mark = ({ ok }) =>
  ok ? (
    <CheckCircle2 className="inline h-4 w-4 text-emerald-600" aria-label="right" />
  ) : (
    <XCircle className="inline h-4 w-4 text-red-600" aria-label="wrong" />
  );

const th = 'px-2 py-1.5 text-left font-medium text-gray-600 dark:text-gray-300';
const td = 'px-2 py-1.5 align-top';

export const CountChecksTable = ({ checks }) =>
  checks.length ? (
    <div className="overflow-x-auto">
      <table className="w-full text-sm tabular-nums">
        <thead>
          <tr className="border-b dark:border-gray-700">
            <th className={th}>When</th>
            <th className={th}>Running count</th>
            <th className={th}>Decks left</th>
            <th className={th}>True count</th>
          </tr>
        </thead>
        <tbody>
          {checks.map((c, i) => (
            <tr key={i} className="border-b last:border-0 dark:border-gray-800">
              <td className={td}>{c.final ? 'Shoe end' : `Check ${i + 1}`}</td>
              <td className={td}>
                <Mark ok={c.rcOk} /> {c.rc ?? '—'} <span className="text-gray-500">/ {formatCount(c.actualRc)}</span>
              </td>
              <td className={td}>
                {c.decksOk == null ? (
                  <span className="text-gray-400">—</span>
                ) : (
                  <>
                    <Mark ok={c.decksOk} /> {c.decks ?? '—'}{' '}
                    <span className="text-gray-500">/ {c.exactDecks.toFixed(2)}</span>
                  </>
                )}
              </td>
              <td className={td}>
                <Mark ok={c.tcOk} /> {c.tc ?? '—'} <span className="text-gray-500">/ {formatCount(c.actualTc)}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p className="text-sm text-gray-500 dark:text-gray-400">No count checks this shoe.</p>
  );

export const MistakeList = ({ grades }) => {
  const misses = grades.filter((g) => !g.correct);
  if (!misses.length) return <p className="text-sm text-emerald-700 dark:text-emerald-400">✓ No mistakes.</p>;
  return (
    <ul className="space-y-1.5 text-sm">
      {misses.map((g, i) => (
        <li key={i} className="flex gap-2">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-label="mistake" />
          <span>
            <span className="font-medium">{g.situation}</span>
            <span className="text-gray-500 dark:text-gray-400"> · TC {formatCount(g.trueCount)} · </span>
            {g.title}
            {g.index && (
              <span className="text-gray-500 dark:text-gray-400">
                {' '}
                (index: {g.index.action.toLowerCase()} {g.index.hand} v {g.index.upcard} at {g.index.when})
              </span>
            )}
            {g.kind === 'play' && g.bestAction && !g.title.includes(ACTION_LABELS[g.bestAction]) && (
              <span> Correct: {ACTION_LABELS[g.bestAction]}.</span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
};

/** Everything about one shoe: accuracy, notes, mistakes, count checks. */
const ShoeSummary = ({ record }) => {
  const s = summarize(record);
  return (
    <div className="space-y-4">
      <AccuracyTiles summary={s} />
      <p className="text-sm text-gray-600 dark:text-gray-300">
        {record.rounds} rounds · result <strong>{money(record.net, true)}</strong>
        {record.partial && ' · ended early'}
        {s.peeks > 0 && (
          <span className="text-amber-700 dark:text-amber-400">
            {' '}
            · <AlertTriangle className="inline h-3.5 w-3.5" /> looked at the count {s.peeks}×
          </span>
        )}
        {s.cheatSheet > 0 && (
          <span className="text-amber-700 dark:text-amber-400">
            {' '}
            · <AlertTriangle className="inline h-3.5 w-3.5" /> opened the cheat sheet {s.cheatSheet}×
          </span>
        )}
      </p>
      <section>
        <h4 className="mb-1.5 text-sm font-semibold">Mistakes</h4>
        <MistakeList grades={record.grades} />
      </section>
      <section>
        <h4 className="mb-1.5 text-sm font-semibold">Count checks</h4>
        <CountChecksTable checks={record.checks} />
      </section>
    </div>
  );
};

export default ShoeSummary;
