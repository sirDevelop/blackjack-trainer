import React, { useId } from 'react';

/**
 * A discard tray sized to hold the whole shoe; the stack's height shows how
 * many cards have been played. Counters read it to estimate decks remaining.
 * `markings` draws a tick at every full deck, which real trays don't have.
 */
const DiscardTray = ({ discarded, totalCards, markings = false, height = 220, className = '' }) => {
  const id = useId().replace(/:/g, '');
  const width = 76;
  const pad = 7;
  const inner = height - pad * 2;
  const frac = Math.max(0, Math.min(1, discarded / totalCards));
  const fill = inner * frac;
  const y = height - pad - fill;
  const decks = Math.round(totalCards / 52);

  const ticks = [];
  if (markings) {
    for (let d = 1; d < decks; d++) {
      const ty = height - pad - inner * ((d * 52) / totalCards);
      ticks.push(
        <g key={d}>
          <line x1={width - pad - 9} x2={width - 2} y1={ty} y2={ty} className="stroke-gray-500" strokeWidth="1" />
          <text x={width - pad - 12} y={ty + 3} textAnchor="end" className="fill-gray-500 text-[9px]">
            {d}
          </text>
        </g>,
      );
    }
  }

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      aria-label={`Discard tray for a ${decks}-deck shoe`}
      className={className}
    >
      <defs>
        <pattern id={`tray-${id}`} width="8" height="2.4" patternUnits="userSpaceOnUse">
          <rect width="8" height="2.4" fill="#f3efe3" />
          <rect y="1.8" width="8" height="0.6" fill="#c8bfa4" />
        </pattern>
      </defs>
      <rect
        x="1.5"
        y="1.5"
        width={width - 3}
        height={height - 3}
        rx="8"
        className="fill-gray-800/10 stroke-gray-500 dark:fill-white/5"
        strokeWidth="1.5"
      />
      {fill > 0 && <rect x={pad} y={y} width={width - pad * 2} height={fill} rx="2" fill={`url(#tray-${id})`} />}
      {ticks}
    </svg>
  );
};

export default DiscardTray;
