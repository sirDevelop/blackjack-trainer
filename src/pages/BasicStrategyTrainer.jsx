import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import PlayingCard from '@/components/PlayingCard';
import StrategyGrid from '@/components/StrategyGrid';
import {
  CODE_LABELS,
  RULES_LABEL,
  explainCell,
  getBasicStrategyAction,
  getStrategyCell,
  isPairHand,
} from '@/utils/basicStrategy';
import {
  CHART_ROWS,
  TABLE_TITLES,
  cellKey,
  displayCell,
  dueReview,
  handForCell,
  parseCellKey,
  randomHand,
  scheduleAnswer,
} from '@/utils/drill';
import { CheckCircle2, XCircle, RotateCcw, Target, Repeat, ArrowRight, X } from 'lucide-react';

const STORAGE_KEY = 'bjt.strategy.v1';

const ACTIONS = [
  { id: 'hit', label: 'Hit', key: 'H' },
  { id: 'stand', label: 'Stand', key: 'S' },
  { id: 'double', label: 'Double', key: 'D' },
  { id: 'split', label: 'Split', key: 'P' },
  { id: 'surrender', label: 'Surrender', key: 'R' },
];
const ACTION_LABEL = Object.fromEntries(ACTIONS.map((a) => [a.id, a.label]));

const FILTERS = [
  { id: 'all', label: 'All hands' },
  { id: 'hard', label: 'Hard' },
  { id: 'soft', label: 'Soft' },
  { id: 'pair', label: 'Pairs' },
];

const EMPTY_PROGRESS = {
  stats: { hands: 0, correct: 0, streak: 0, bestStreak: 0 },
  misses: {},
  reviews: {},
};

const loadProgress = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved?.stats) return { ...EMPTY_PROGRESS, ...saved };
  } catch {
    // Corrupt or unavailable storage: start fresh.
  }
  return EMPTY_PROGRESS;
};

const rowLabel = (table, row) => CHART_ROWS[table].find((r) => r.key === row)?.label ?? row;

/**
 * Basic strategy drill.
 * - Every answer is explained, with the chart row and the deciding cell.
 * - Misses are re-dealt on a spaced-repetition schedule until they stick.
 * - Clicking any chart or heatmap cell starts a focused drill on that hand.
 */
const BasicStrategyTrainer = ({ focusRequest, onFocusHandled }) => {
  const [progress, setProgress] = useState(loadProgress);
  const [filter, setFilter] = useState('all');
  const [focus, setFocus] = useState(null); // { table, row, upcard? }
  const [scenario, setScenario] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [heatTable, setHeatTable] = useState('hard');
  const nextRef = useRef(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  }, [progress]);

  const deal = useCallback((opts = {}) => {
    const { focusTarget = focus, handNumber = progress.stats.hands, reviews = progress.reviews } = opts;
    let hand;
    let source = 'random';

    const review = dueReview(reviews, handNumber);
    if (focusTarget) {
      const upcards = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'A'];
      const upcard = focusTarget.upcard ?? upcards[Math.floor(Math.random() * upcards.length)];
      hand = handForCell(focusTarget.table, focusTarget.row, upcard);
      source = 'focus';
    } else if (review) {
      const { table, row, upcard } = parseCellKey(review.key);
      hand = handForCell(table, row, upcard);
      source = 'review';
    } else {
      hand = randomHand(filter);
    }

    setScenario({ ...hand, source });
    setFeedback(null);
  }, [focus, filter, progress.stats.hands, progress.reviews]);

  // Start a focused drill when the charts page sends one over.
  useEffect(() => {
    if (!focusRequest) return;
    const target = { table: focusRequest.table, row: focusRequest.row, upcard: focusRequest.upcard };
    setFocus({ table: target.table, row: target.row });
    deal({ focusTarget: target });
    onFocusHandled?.();
    // Only react to new requests, not to deal() changing identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusRequest]);

  const startFocus = (table, row, upcard) => {
    setFocus({ table, row });
    deal({ focusTarget: { table, row, upcard } });
  };

  const exitFocus = () => {
    setFocus(null);
    deal({ focusTarget: null });
  };

  const changeFilter = (id) => {
    setFilter(id);
    setFocus(null);
    setScenario(null);
    setFeedback(null);
  };

  const answer = useCallback((action) => {
    if (!scenario || feedback) return;
    const { playerHand, dealerUpcard } = scenario;
    const correctAction = getBasicStrategyAction(playerHand, dealerUpcard);
    const decided = getStrategyCell(playerHand, dealerUpcard);
    const shown = displayCell(playerHand, dealerUpcard);
    const key = cellKey(shown.table, shown.row, shown.upcard);
    const correct = action === correctAction;

    setFeedback({ action, correctAction, correct, decided, shown, reason: explainCell(decided) });
    setProgress((prev) => {
      const handNumber = prev.stats.hands + 1;
      const streak = correct ? prev.stats.streak + 1 : 0;
      return {
        stats: {
          hands: handNumber,
          correct: prev.stats.correct + (correct ? 1 : 0),
          streak,
          bestStreak: Math.max(prev.stats.bestStreak, streak),
        },
        misses: correct ? prev.misses : { ...prev.misses, [key]: (prev.misses[key] ?? 0) + 1 },
        reviews: scheduleAnswer(prev.reviews, key, correct, handNumber),
      };
    });
  }, [scenario, feedback]);

  // Keyboard: H/S/D/P/R to answer, Enter or Space for the next hand.
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (feedback && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        nextRef.current?.click();
        return;
      }
      const action = ACTIONS.find((a) => a.key.toLowerCase() === e.key.toLowerCase());
      if (!action || !scenario || feedback) return;
      if (action.id === 'split' && !isPairHand(scenario.playerHand)) return;
      e.preventDefault();
      answer(action.id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [answer, scenario, feedback]);

  const resetProgress = () => {
    setProgress(EMPTY_PROGRESS);
    setScenario(null);
    setFeedback(null);
    setFocus(null);
  };

  const { stats, misses, reviews } = progress;
  const accuracy = stats.hands ? Math.round((stats.correct / stats.hands) * 100) : null;
  const dueCount = Object.keys(reviews).length;
  const topMisses = useMemo(
    () =>
      Object.entries(misses)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([key, count]) => ({ ...parseCellKey(key), count })),
    [misses],
  );

  const canSplit = scenario && isPairHand(scenario.playerHand);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      {/* Drill */}
      <Card className="overflow-hidden">
        <CardHeader className="space-y-3">
          <CardTitle className="flex flex-wrap items-center justify-between gap-2">
            <span>Basic Strategy Drill</span>
            <span className="text-xs font-normal text-gray-500 dark:text-gray-400">{RULES_LABEL}</span>
          </CardTitle>
          {focus ? (
            <div className="flex items-center justify-between gap-2 rounded-md bg-blue-50 px-3 py-2 text-sm text-blue-900 dark:bg-blue-950 dark:text-blue-100">
              <span className="flex items-center gap-2">
                <Target className="h-4 w-4" />
                Focused practice: <strong>{TABLE_TITLES[focus.table].replace(/s$/, '')} {rowLabel(focus.table, focus.row)}</strong> against every upcard
              </span>
              <Button size="sm" variant="ghost" onClick={exitFocus}>
                <X className="mr-1 h-4 w-4" /> Exit
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Hands to practice">
              {FILTERS.map((f) => (
                <Button
                  key={f.id}
                  size="sm"
                  variant={filter === f.id ? 'default' : 'outline'}
                  aria-pressed={filter === f.id}
                  onClick={() => changeFilter(f.id)}
                >
                  {f.label}
                </Button>
              ))}
            </div>
          )}
        </CardHeader>

        <CardContent className="space-y-5">
          {!scenario ? (
            <div className="rounded-xl bg-emerald-800 px-6 py-14 text-center text-white">
              <h2 className="mb-2 text-2xl font-bold">Learn the chart by playing it</h2>
              <p className="mx-auto mb-6 max-w-md text-emerald-100">
                Pick the best play for each hand. Every answer comes with the reason, and hands you
                miss come back until you get them right.
              </p>
              <Button size="lg" variant="secondary" onClick={() => deal()}>
                Deal first hand <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <p className="mt-4 hidden text-xs text-emerald-200 sm:block">Keyboard: H · S · D · P (split) · R (surrender) · Enter for next</p>
            </div>
          ) : (
            <>
              <div className="relative rounded-xl bg-emerald-800 px-4 py-6 text-white">
                {scenario.source === 'review' && (
                  <Badge className="absolute right-3 top-3 bg-amber-300 text-amber-950 hover:bg-amber-300">
                    <Repeat className="mr-1 h-3 w-3" /> Review: you missed this
                  </Badge>
                )}
                <div className="flex flex-col items-center gap-5">
                  <div className="text-center">
                    <div className="mb-2 text-xs uppercase tracking-wide text-emerald-200">Dealer shows</div>
                    <PlayingCard card={scenario.dealerUpcard} />
                  </div>
                  <div className="text-center">
                    <div className="mb-2 text-xs uppercase tracking-wide text-emerald-200">Your hand</div>
                    <div className="flex justify-center gap-2">
                      {scenario.playerHand.map((c, i) => (
                        <PlayingCard key={i} card={c} />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {!feedback ? (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {ACTIONS.map((a) => {
                    const disabled = a.id === 'split' && !canSplit;
                    return (
                      <Button
                        key={a.id}
                        size="lg"
                        variant={a.id === 'surrender' ? 'outline' : 'default'}
                        disabled={disabled}
                        title={disabled ? 'You can only split a pair' : `${a.label} (${a.key})`}
                        onClick={() => answer(a.id)}
                        className="justify-between"
                      >
                        {a.label}
                        <kbd className="ml-2 rounded border border-current px-1.5 text-[10px] opacity-60">{a.key}</kbd>
                      </Button>
                    );
                  })}
                </div>
              ) : (
                <div
                  role="status"
                  className={`space-y-4 rounded-lg border p-4 ${
                    feedback.correct
                      ? 'border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/40'
                      : 'border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/40'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {feedback.correct ? (
                      <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
                    ) : (
                      <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
                    )}
                    <div className="space-y-1">
                      <div className="font-semibold">
                        {feedback.correct
                          ? `Correct: ${ACTION_LABEL[feedback.correctAction]}`
                          : `You chose ${ACTION_LABEL[feedback.action]}. The play is ${ACTION_LABEL[feedback.correctAction]}.`}
                      </div>
                      <p className="text-sm text-gray-700 dark:text-gray-300">{feedback.reason}</p>
                      {!feedback.correct && (
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          This hand will come back in a few hands for review.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="rounded-md bg-white p-2 dark:bg-gray-900">
                    <div className="mb-1 flex justify-between text-xs text-gray-500 dark:text-gray-400">
                      <span>{TABLE_TITLES[feedback.shown.table]} chart, dealer upcard across the top</span>
                      <span>{CODE_LABELS[feedback.decided.code]}</span>
                    </div>
                    <StrategyGrid
                      table={feedback.shown.table}
                      rows={[feedback.shown.row]}
                      highlight={{ row: feedback.shown.row, upcard: feedback.shown.upcard }}
                      compact
                    />
                  </div>

                  <Button ref={nextRef} onClick={() => deal()} className="w-full" autoFocus>
                    Next hand <ArrowRight className="ml-2 h-4 w-4" />
                    <kbd className="ml-2 rounded border border-current px-1.5 text-[10px] opacity-60">Enter</kbd>
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Progress */}
      <div className="space-y-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center justify-between text-base">
              Your progress
              <Button size="sm" variant="ghost" onClick={resetProgress} disabled={!stats.hands}>
                <RotateCcw className="mr-1 h-3.5 w-3.5" /> Reset
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-4 gap-2 text-center">
              {[
                ['Hands', stats.hands],
                ['Accuracy', accuracy === null ? '–' : `${accuracy}%`],
                ['Streak', stats.streak],
                ['Best', stats.bestStreak],
              ].map(([label, value]) => (
                <div key={label} className="rounded-md bg-gray-50 py-2 dark:bg-gray-800">
                  <dd className="text-xl font-bold tabular-nums">{value}</dd>
                  <dt className="text-[11px] text-gray-500 dark:text-gray-400">{label}</dt>
                </div>
              ))}
            </dl>
            {dueCount > 0 && (
              <p className="mt-3 flex items-center gap-1.5 text-sm text-amber-700 dark:text-amber-300">
                <Repeat className="h-4 w-4" /> {dueCount} missed hand{dueCount === 1 ? '' : 's'} queued for review
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Where you miss</CardTitle>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Darker cells are hands you've missed more often. Click any cell to drill it.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            {topMisses.length > 0 ? (
              <ul className="flex flex-wrap gap-2">
                {topMisses.map((m) => (
                  <li key={cellKey(m.table, m.row, m.upcard)}>
                    <button
                      type="button"
                      onClick={() => startFocus(m.table, m.row, m.upcard)}
                      className="rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-800 hover:bg-red-100 dark:border-red-900 dark:bg-red-950 dark:text-red-200"
                    >
                      {m.table === 'soft' ? 'Soft ' : m.table === 'hard' ? 'Hard ' : ''}
                      {rowLabel(m.table, m.row)} vs {m.upcard} · {m.count}×
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-gray-500 dark:text-gray-400">No misses yet. Deal a few hands.</p>
            )}

            <Tabs value={heatTable} onValueChange={setHeatTable}>
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="hard">Hard</TabsTrigger>
                <TabsTrigger value="soft">Soft</TabsTrigger>
                <TabsTrigger value="pair">Pairs</TabsTrigger>
              </TabsList>
              {['hard', 'soft', 'pair'].map((t) => (
                <TabsContent key={t} value={t}>
                  <StrategyGrid
                    table={t}
                    heat={misses}
                    compact
                    caption={`${TABLE_TITLES[t]} miss heatmap`}
                    onCellClick={startFocus}
                  />
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default BasicStrategyTrainer;
