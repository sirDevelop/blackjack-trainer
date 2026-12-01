import React from 'react';
import { DEALER_UPCARDS, CODE_LABELS } from '@/utils/basicStrategy';
import { CHART_ROWS, chartCode, cellKey } from '@/utils/drill';
import { cn } from '@/lib/utils';

// Every cell carries its letter code and the fills differ in lightness as
// well as hue, so the chart still reads without color.
const CODE_STYLES = {
  H: 'bg-white text-gray-900 dark:bg-gray-900 dark:text-gray-100',
  S: 'bg-amber-300 text-amber-950',
  D: 'bg-emerald-600 text-white',
  Ds: 'bg-emerald-600 text-white',
  R: 'bg-gray-500 text-white',
  Rs: 'bg-gray-500 text-white',
  P: 'bg-sky-600 text-white',
  Rp: 'bg-gray-500 text-white',
};

const SHORT = { H: 'H', S: 'S', D: 'D', Ds: 'Ds', R: 'R', Rs: 'Rs', P: 'P', Rp: 'Rp' };

const heatStyle = (misses) => {
  if (!misses) return 'bg-gray-50 text-transparent dark:bg-gray-800';
  if (misses === 1) return 'bg-red-200 text-red-900';
  if (misses === 2) return 'bg-red-400 text-white';
  return 'bg-red-600 text-white';
};

/**
 * Basic strategy chart for one table (hard / soft / pair).
 *
 * - rows: limit to these row keys (e.g. one row in feedback)
 * - highlight: { row, upcard } cell to ring
 * - heat: { [cellKey]: missCount } renders a miss heatmap instead of plays
 * - onCellClick(table, rowKey, upcard)
 */
const StrategyGrid = ({ table, rows, highlight, heat, onCellClick, compact = false, caption }) => {
  const shownRows = CHART_ROWS[table].filter((r) => !rows || rows.includes(r.key));
  const cellPad = compact ? 'h-7 text-[11px]' : 'h-9 text-xs sm:text-sm';

  return (
    <div className="overflow-x-auto">
      <table className={cn('w-full table-fixed border-separate border-spacing-0.5 tabular-nums', !compact && 'min-w-[18rem]')}>
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr>
            <th scope="col" className={cn('w-11 text-left font-medium text-gray-500 dark:text-gray-400', compact ? 'text-[11px]' : 'text-xs')}>
              <span className="sr-only">Your hand</span>
            </th>
            {DEALER_UPCARDS.map((up) => (
              <th
                key={up}
                scope="col"
                className={cn(
                  'font-semibold text-gray-600 dark:text-gray-300',
                  compact ? 'text-[11px]' : 'text-xs',
                  highlight?.upcard === up && 'text-gray-950 dark:text-white underline underline-offset-4',
                )}
              >
                {up}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {shownRows.map((r) => (
            <tr key={r.key}>
              <th
                scope="row"
                className={cn(
                  'pr-1 text-left font-semibold text-gray-700 dark:text-gray-200 whitespace-nowrap',
                  compact ? 'text-[11px]' : 'text-xs sm:text-sm',
                )}
              >
                {r.label}
              </th>
              {DEALER_UPCARDS.map((up) => {
                const code = chartCode(table, r.key, up);
                const isHi = highlight && highlight.row === r.key && highlight.upcard === up;
                const misses = heat?.[cellKey(table, r.key, up)] ?? 0;
                const label = heat
                  ? `${r.label} vs ${up}: ${misses} miss${misses === 1 ? '' : 'es'}`
                  : `${r.label} vs ${up}: ${CODE_LABELS[code]}`;
                const content = heat ? (misses || '') : SHORT[code];
                const className = cn(
                  'relative w-full rounded-sm font-bold flex items-center justify-center',
                  cellPad,
                  heat ? heatStyle(misses) : CODE_STYLES[code],
                  isHi && 'ring-2 ring-offset-1 ring-gray-950 dark:ring-white dark:ring-offset-gray-900 z-10',
                  onCellClick && 'cursor-pointer hover:brightness-90 focus-visible:outline-2 focus-visible:outline-blue-500',
                );
                return (
                  <td key={up} className="p-0">
                    {onCellClick ? (
                      <button
                        type="button"
                        className={className}
                        aria-label={`${label}. Practice this hand`}
                        title={`${label} — click to practice`}
                        onClick={() => onCellClick(table, r.key, up)}
                      >
                        {content}
                      </button>
                    ) : (
                      <div className={className} aria-label={label} title={label}>
                        {content}
                      </div>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export const StrategyLegend = () => (
  <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
    {Object.entries(CODE_LABELS).map(([code, label]) => (
      <span key={code} className="flex items-center gap-1.5">
        <span className={cn('inline-flex h-6 min-w-6 px-1 items-center justify-center rounded-sm text-xs font-bold border border-gray-200 dark:border-gray-700', CODE_STYLES[code])}>
          {code}
        </span>
        {label}
      </span>
    ))}
  </div>
);

export default StrategyGrid;
