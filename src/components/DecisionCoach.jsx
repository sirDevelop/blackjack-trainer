import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { CheckCircle2, XCircle } from 'lucide-react';
import { formatCount } from '@/utils/basicStrategy';
import { cn } from '@/lib/utils';

/** One graded decision: verdict, what happened, and why. */
export const DecisionFeedback = ({ grade, compact = false }) => (
  <div
    className={cn(
      'flex gap-2.5 rounded-lg border p-3',
      grade.correct
        ? 'border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/40'
        : 'border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/40',
    )}
  >
    {grade.correct ? (
      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-label="Good decision" />
    ) : (
      <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-label="Mistake" />
    )}
    <div className="min-w-0 space-y-0.5">
      <div className="text-sm font-semibold">{grade.title}</div>
      <div className="text-xs text-gray-500 dark:text-gray-400">
        {grade.situation} · true count {formatCount(grade.trueCount)}
      </div>
      {!compact && <p className="text-sm text-gray-700 dark:text-gray-300">{grade.reason}</p>}
    </div>
  </div>
);

const pct = (good, total) => (total ? `${Math.round((good / total) * 100)}%` : '–');

/** Session tally of graded decisions, with the coach's settings. */
const DecisionCoach = ({ log, useCount, showHint, onUseCountChange, onShowHintChange }) => {
  const plays = log.filter((g) => g.kind === 'play');
  const countPlays = log.filter((g) => g.kind === 'insurance' || g.deviation);
  const bets = log.filter((g) => g.kind === 'bet');
  const tally = (list) => ({ good: list.filter((g) => g.correct).length, total: list.length });
  const rows = [
    ['Playing decisions', tally(plays)],
    ['Count plays (index plays & insurance)', tally(countPlays)],
    ['Bet sizing', tally(bets)],
  ];
  const recentMistakes = log.filter((g) => !g.correct).slice(-4).reverse();

  return (
    <Card>
      <CardContent className="space-y-5 pt-6">
        <div>
          <h3 className="text-lg font-semibold">Decision coach</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Every bet, insurance decision and play is graded against basic strategy
            {useCount ? ' and the true count' : ''}.
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex items-start justify-between gap-4">
            <Label htmlFor="coach-count" className="leading-snug">
              Grade using the count
              <span className="block text-xs font-normal text-gray-500 dark:text-gray-400">
                Index plays, insurance and bet size follow the Hi-Lo true count.
              </span>
            </Label>
            <Switch id="coach-count" checked={useCount} onCheckedChange={onUseCountChange} />
          </div>
          <div className="flex items-start justify-between gap-4">
            <Label htmlFor="coach-hint" className="leading-snug">
              Show the right play before I act
              <span className="block text-xs font-normal text-gray-500 dark:text-gray-400">
                Turn off to test yourself.
              </span>
            </Label>
            <Switch id="coach-hint" checked={showHint} onCheckedChange={onShowHintChange} />
          </div>
        </div>

        <dl className="divide-y divide-gray-100 rounded-lg border border-gray-200 text-sm dark:divide-gray-800 dark:border-gray-700">
          {rows.map(([label, { good, total }]) => (
            <div key={label} className="flex items-center justify-between gap-3 px-3 py-2">
              <dt className="text-gray-600 dark:text-gray-300">{label}</dt>
              <dd className="shrink-0 tabular-nums">
                <span className="font-semibold">{good}/{total}</span>
                <span className="ml-2 text-gray-500 dark:text-gray-400">{pct(good, total)}</span>
              </dd>
            </div>
          ))}
        </dl>

        <div>
          <h4 className="mb-2 text-sm font-medium">Recent mistakes</h4>
          {recentMistakes.length ? (
            <ul className="space-y-2">
              {recentMistakes.map((g, i) => (
                <li key={i}>
                  <DecisionFeedback grade={g} compact />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {log.length ? 'None yet. Keep it up.' : 'Play a hand to start.'}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default DecisionCoach;
