import React, { useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import PlayingCard from '@/components/PlayingCard';
import DiscardTray from '@/components/DiscardTray';
import { DecisionFeedback } from '@/components/DecisionCoach';
import { formatCount, isPairHand } from '@/utils/basicStrategy';
import { BET_RAMP } from '@/utils/gameLogic';
import { push, useStored } from '@/utils/storage';
import {
  READINESS,
  cardStream,
  deckEstimationItem,
  flashcardSpot,
  gradeSpot,
  gradeTrueCountAnswer,
  isToday,
  readinessPassed,
  runningCountOf,
  scoreDeckEstimate,
  trueCountItem,
} from '@/utils/drills';
import { cn } from '@/lib/utils';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Gauge,
  Hash,
  Layers,
  ShieldCheck,
  Timer,
  XCircle,
} from 'lucide-react';

// ---------------------------------------------------------------------------
// Shared bits
// ---------------------------------------------------------------------------

const saveDrill = (name, score, detail) =>
  push('drills', { date: new Date().toISOString(), name, score, detail }, 300);

const fmtTime = (iso) => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
const money = (n) => `$${n}`;

/** Keyboard shortcuts for a drill, only while its tab is visible and not typing. */
const useDrillKeys = (ref, handler) => {
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  });
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (!ref.current?.offsetParent) return;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      handlerRef.current?.(e);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ref]);
};

const TONES = {
  good: {
    box: 'border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100',
    Icon: CheckCircle2,
    icon: 'text-emerald-600',
    label: 'Correct',
  },
  warn: {
    box: 'border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100',
    Icon: AlertTriangle,
    icon: 'text-amber-600',
    label: 'Close',
  },
  bad: {
    box: 'border-red-200 bg-red-50 text-red-950 dark:border-red-900 dark:bg-red-950/40 dark:text-red-100',
    Icon: XCircle,
    icon: 'text-red-600',
    label: 'Wrong',
  },
};

const Banner = ({ tone, children, className }) => {
  const t = TONES[tone];
  return (
    <div role="status" className={cn('flex gap-2 rounded-lg border p-3 text-sm', t.box, className)}>
      <t.Icon className={cn('mt-0.5 h-4 w-4 shrink-0', t.icon)} aria-label={t.label} />
      <div className="min-w-0">{children}</div>
    </div>
  );
};

const Mark = ({ ok, close }) => {
  const tone = ok ? 'good' : close ? 'warn' : 'bad';
  const t = TONES[tone];
  return <t.Icon className={cn('inline h-4 w-4 align-[-3px]', t.icon)} aria-label={t.label} />;
};

const Kbd = ({ children }) => (
  <kbd className="ml-1.5 rounded border border-current/30 px-1 font-mono text-[10px] opacity-70">{children}</kbd>
);

const Field = ({ label, id, children }) => (
  <div className="space-y-1.5">
    <Label htmlFor={id}>{label}</Label>
    {children}
  </div>
);

const Select = ({ id, value, onChange, options }) => (
  <select
    id={id}
    value={value}
    onChange={(e) => onChange(e.target.value)}
    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring dark:bg-gray-900"
  >
    {options.map(([v, l]) => (
      <option key={v} value={v}>
        {l}
      </option>
    ))}
  </select>
);

const numberOrNull = (text) => (String(text).trim() === '' ? null : Number(text));

const Score = ({ score, children }) => (
  <div className="space-y-1 rounded-lg border p-4 text-center">
    <div className="text-3xl font-bold tabular-nums">{Math.round(score * 100)}%</div>
    <div className="text-sm text-gray-600 dark:text-gray-300">{children}</div>
  </div>
);

const rampText = (minBet, maxBet) =>
  BET_RAMP.map((r) => `${r.label}: ${money(Math.min(maxBet, r.units * minBet))}`).join(' · ');

// ---------------------------------------------------------------------------
// Runners: one run of a drill. Each calls onDone(result) when finished and
// leaves its final state on screen so the parent can add buttons below.
// ---------------------------------------------------------------------------

/** Running count: flip through a stream of cards, then name the count. */
const CountRun = ({ n, group, mode, ms, onDone }) => {
  const rootRef = useRef(null);
  const [cards] = useState(() => cardStream(n));
  const [shown, setShown] = useState({ i: 0, cards: [] });
  const [phase, setPhase] = useState('flipping');
  const [answer, setAnswer] = useState('');
  const [result, setResult] = useState(null);
  const times = useRef({ start: null, end: null });
  const inputRef = useRef(null);

  const flip = () => {
    if (phase !== 'flipping') return;
    if (shown.i >= n) {
      times.current.end = performance.now();
      setPhase('ask');
      return;
    }
    if (times.current.start == null) times.current.start = performance.now();
    const next = cards.slice(shown.i, shown.i + group);
    setShown({ i: shown.i + next.length, cards: next });
  };

  // Timed mode: the next flip is scheduled after each one.
  useEffect(() => {
    if (mode !== 'timed' || phase !== 'flipping') return undefined;
    const t = setTimeout(flip, shown.i === 0 ? 1200 : ms);
    return () => clearTimeout(t);
  });

  useEffect(() => {
    if (phase === 'ask') inputRef.current?.focus();
  }, [phase]);

  useDrillKeys(rootRef, (e) => {
    if (mode === 'self' && e.code === 'Space') {
      e.preventDefault();
      flip();
    }
  });

  const submit = () => {
    if (result) return;
    const a = numberOrNull(answer);
    const rc = runningCountOf(cards);
    const time = (times.current.end - times.current.start) / 1000;
    const r = { ok: a === rc, time, rc, answer: a, n };
    setResult(r);
    onDone(r);
  };

  if (phase === 'flipping') {
    return (
      <div ref={rootRef} className="space-y-4">
        <button
          type="button"
          onClick={mode === 'self' ? flip : undefined}
          className="flex min-h-[200px] w-full items-center justify-center gap-2 rounded-lg border border-dashed p-4"
          aria-label={mode === 'self' ? 'Flip the next cards' : 'Cards'}
        >
          {shown.cards.length ? (
            shown.cards.map((c, i) => <PlayingCard key={`${shown.i}-${i}`} card={c} />)
          ) : (
            <span className="max-w-sm text-sm text-gray-500 dark:text-gray-400">
              {mode === 'self'
                ? 'Press Space or tap to flip. The timer starts on your first flip; flip once more after the last cards to stop it.'
                : 'Get ready…'}
            </span>
          )}
        </button>
        <Progress value={(shown.i / n) * 100} aria-label="Cards dealt" />
        <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
          <span className="tabular-nums">
            {shown.i} / {n}
          </span>
          {mode === 'self' && (
            <Button onClick={flip}>
              {shown.i >= n ? 'Stop the clock' : 'Flip'} <Kbd>Space</Kbd>
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div ref={rootRef} className="space-y-3">
      <Label htmlFor="rc-answer" className="text-base">
        Running count?
      </Label>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Input
          id="rc-answer"
          ref={inputRef}
          type="number"
          inputMode="numeric"
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          disabled={Boolean(result)}
          className="h-12 max-w-[10rem] text-2xl"
        />
        {!result && <Button type="submit">Submit</Button>}
      </form>
      {result && (
        <Banner tone={result.ok ? 'good' : 'bad'}>
          {result.ok ? 'Correct' : 'Off'}: the count was <strong>{formatCount(result.rc)}</strong>
          {result.answer != null && !result.ok && <>, you said {formatCount(result.answer)}</>} ·{' '}
          {result.time.toFixed(1)}s for {n} cards
        </Banner>
      )}
    </div>
  );
};

/** Deck estimation: read the tray, call decks remaining. */
const DeckRun = ({ decks, reps, markings, onDone }) => {
  const rootRef = useRef(null);
  const [k, setK] = useState(0);
  const [item, setItem] = useState(() => deckEstimationItem(decks));
  const [pick, setPick] = useState(null);
  const totals = useRef({ score: 0, err: 0 });

  const graded = pick == null ? null : scoreDeckEstimate(pick, item.actual);

  const choose = (g) => {
    if (pick != null) return;
    const r = scoreDeckEstimate(g, item.actual);
    totals.current.score += r.score;
    totals.current.err += r.err;
    setPick(g);
  };

  const next = () => {
    if (pick == null) return;
    if (k + 1 >= reps) {
      onDone({ score: totals.current.score / reps, avgErr: totals.current.err / reps });
      return;
    }
    setK(k + 1);
    setItem(deckEstimationItem(decks));
    setPick(null);
  };

  useDrillKeys(rootRef, (e) => {
    if (pick != null && (e.key === 'Enter' || e.code === 'Space')) {
      e.preventDefault();
      next();
    }
  });

  const tone = graded ? (graded.score === 1 ? 'good' : graded.score ? 'warn' : 'bad') : null;

  return (
    <div ref={rootRef} className="space-y-3">
      <div className="text-sm text-gray-500 dark:text-gray-400 tabular-nums">
        {k + 1} / {reps}
      </div>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
        <DiscardTray discarded={item.discarded} totalCards={item.total} markings={markings} height={280} className="mx-auto shrink-0 sm:mx-0" />
        <div className="flex-1 space-y-3">
          <h3 className="font-semibold">Decks remaining?</h3>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {item.choices.map((c) => (
              <Button
                key={c}
                variant={pick === c ? 'default' : 'outline'}
                disabled={pick != null}
                onClick={() => choose(c)}
                className="tabular-nums"
              >
                {c}
              </Button>
            ))}
          </div>
          {graded && (
            <>
              <Banner tone={tone}>
                Actual: <strong>{item.actual.toFixed(2)} decks</strong> left ({item.discarded} cards played). You said {pick}.
              </Banner>
              <Button onClick={next}>
                Next <Kbd>Enter</Kbd>
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

/** True count and bet: running count plus the tray gives the true count, then the bet. */
const TcRun = ({ reps, tray, decks, minBet, maxBet, markings, onDone }) => {
  const rootRef = useRef(null);
  const tcRef = useRef(null);
  const betRef = useRef(null);
  const [k, setK] = useState(0);
  const [item, setItem] = useState(() => trueCountItem(decks));
  const [tc, setTc] = useState('');
  const [bet, setBet] = useState('');
  const [graded, setGraded] = useState(null);
  const totals = useRef({ score: 0, tcRight: 0, betRight: 0 });

  useEffect(() => {
    tcRef.current?.focus();
  }, [k]);

  const check = () => {
    if (graded) return;
    const g = gradeTrueCountAnswer({ item, tcAnswer: numberOrNull(tc), betAnswer: numberOrNull(bet), minBet, maxBet });
    totals.current.score += g.score;
    totals.current.tcRight += g.tcOk ? 1 : 0;
    totals.current.betRight += g.betOk ? 1 : 0;
    setGraded(g);
  };

  const next = () => {
    if (!graded) return;
    if (k + 1 >= reps) {
      const t = totals.current;
      onDone({ score: t.score / reps, tcRight: t.tcRight, betRight: t.betRight, reps });
      return;
    }
    setK(k + 1);
    setItem(trueCountItem(decks));
    setTc('');
    setBet('');
    setGraded(null);
  };

  useDrillKeys(rootRef, (e) => {
    if (graded && e.key === 'Enter') {
      e.preventDefault();
      next();
    }
  });

  return (
    <div ref={rootRef} className="space-y-3">
      <div className="text-sm text-gray-500 dark:text-gray-400 tabular-nums">
        {k + 1} / {reps}
      </div>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
        {tray && (
          <DiscardTray discarded={item.discarded} totalCards={item.total} markings={markings} height={240} className="mx-auto shrink-0 sm:mx-0" />
        )}
        <form
          className="flex-1 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            check();
          }}
        >
          <div className="text-lg">
            Running count <strong className="text-2xl tabular-nums">{formatCount(item.runningCount)}</strong>
          </div>
          {!tray && (
            <div className="text-sm text-gray-600 dark:text-gray-300">
              Decks remaining: <strong>{item.decks}</strong>
            </div>
          )}
          <div className="grid max-w-sm grid-cols-2 gap-3">
            <Field label="True count" id="tc-answer">
              <Input
                id="tc-answer"
                ref={tcRef}
                type="number"
                inputMode="numeric"
                value={tc}
                disabled={Boolean(graded)}
                onChange={(e) => setTc(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    betRef.current?.focus();
                  }
                }}
              />
            </Field>
            <Field label="Your bet ($)" id="bet-answer">
              <Input
                id="bet-answer"
                ref={betRef}
                type="number"
                inputMode="numeric"
                step={minBet}
                min="0"
                value={bet}
                disabled={Boolean(graded)}
                onChange={(e) => setBet(e.target.value)}
              />
            </Field>
          </div>
          {!graded && <Button type="submit">Check</Button>}
          {graded && (
            <div className="space-y-2">
              <ul className="space-y-1 text-sm">
                <li>
                  <Mark ok={graded.tcOk} close={graded.close} /> True count <strong>{formatCount(item.tc)}</strong> ={' '}
                  {item.runningCount} ÷ {graded.decks} decks ({(item.remaining / 52).toFixed(2)} exact)
                  {graded.close && ' · your deck estimate was half a deck off'}
                </li>
                <li>
                  <Mark ok={graded.betOk} /> Bet <strong>{money(graded.rec)}</strong>
                  {!graded.betOk && `, you bet ${money(numberOrNull(bet) ?? 0)}`}
                </li>
              </ul>
              <Button type="button" onClick={next}>
                Next <Kbd>Enter</Kbd>
              </Button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

const PLAY_KEYS = { h: 'hit', s: 'stand', d: 'double', p: 'split', r: 'surrender' };
const PLAY_LABELS = { hit: 'Hit', stand: 'Stand', double: 'Double', split: 'Split', surrender: 'Surrender' };

/** Strategy flashcards: basic strategy, index plays and insurance at a given true count. */
const FlashRun = ({ mode, reps, onDone }) => {
  const rootRef = useRef(null);
  const [k, setK] = useState(0);
  const [spot, setSpot] = useState(() => flashcardSpot(mode));
  const [grade, setGrade] = useState(null);
  const results = useRef({ right: 0, misses: [] });
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const next = () => {
    clearTimeout(timer.current);
    if (k + 1 >= reps) {
      onDone({ score: results.current.right / reps, misses: results.current.misses });
      return;
    }
    setK(k + 1);
    setSpot(flashcardSpot(mode));
    setGrade(null);
  };

  const enabled = (a) =>
    spot.kind === 'insurance' ||
    (a === 'double' ? spot.canDouble : a === 'split' ? spot.canSplit && isPairHand(spot.hand) : a === 'surrender' ? spot.canSurrender : true);

  const answer = (a) => {
    if (grade) return;
    if (spot.kind !== 'insurance' && !enabled(a)) return;
    const g = gradeSpot(spot, a);
    setGrade(g);
    if (g.correct) {
      results.current.right++;
      timer.current = setTimeout(next, 900);
    } else {
      results.current.misses.push(g);
    }
  };

  useDrillKeys(rootRef, (e) => {
    const key = e.key.toLowerCase();
    if (grade) {
      if (!grade.correct && (e.key === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        next();
      }
      return;
    }
    if (spot.kind === 'insurance' && (key === 'y' || key === 'n')) {
      e.preventDefault();
      answer(key === 'y');
    } else if (spot.kind === 'play' && PLAY_KEYS[key]) {
      e.preventDefault();
      answer(PLAY_KEYS[key]);
    }
  });

  return (
    <div ref={rootRef} className="space-y-4">
      <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
        <span className="tabular-nums">
          {k + 1} / {reps}
        </span>
        <span className="rounded-full border px-3 py-1 text-gray-800 dark:text-gray-100">
          {spot.kind === 'play' && !spot.useCount ? 'Basic strategy' : <>True count <strong>{formatCount(spot.trueCount)}</strong></>}
        </span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <h3 className="mb-2 text-sm font-medium">Dealer</h3>
          <PlayingCard card={spot.upcard} />
        </div>
        <div>
          <h3 className="mb-2 text-sm font-medium">You</h3>
          <div className="flex gap-2">
            {spot.hand.map((c, i) => (
              <PlayingCard key={i} card={c} />
            ))}
          </div>
        </div>
      </div>
      {spot.kind === 'insurance' ? (
        <div className="space-y-2">
          <p className="text-sm font-medium">Dealer shows an Ace. Insurance?</p>
          <div className="grid grid-cols-2 gap-2">
            <Button disabled={Boolean(grade)} onClick={() => answer(true)}>
              Yes <Kbd>Y</Kbd>
            </Button>
            <Button disabled={Boolean(grade)} onClick={() => answer(false)}>
              No <Kbd>N</Kbd>
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {Object.entries(PLAY_KEYS).map(([key, a]) => (
            <Button key={a} disabled={Boolean(grade) || !enabled(a)} onClick={() => answer(a)}>
              {PLAY_LABELS[a]} <Kbd>{key.toUpperCase()}</Kbd>
            </Button>
          ))}
        </div>
      )}
      {spot.kind === 'play' && !spot.canSurrender && (
        <p className="text-xs text-gray-500 dark:text-gray-400">Surrender isn't offered on this hand.</p>
      )}
      {grade && (
        <div className="space-y-2">
          <DecisionFeedback grade={grade} />
          {!grade.correct && (
            <Button onClick={next}>
              Next <Kbd>Enter</Kbd>
            </Button>
          )}
        </div>
      )}
    </div>
  );
};

const MissList = ({ misses }) =>
  misses.length ? (
    <div className="space-y-2">
      <h4 className="text-sm font-medium">Missed ({misses.length})</h4>
      <ul className="space-y-2">
        {misses.map((g, i) => (
          <li key={i}>
            <DecisionFeedback grade={g} compact />
          </li>
        ))}
      </ul>
    </div>
  ) : (
    <Banner tone="good">Perfect run.</Banner>
  );

// ---------------------------------------------------------------------------
// Drill screens: setup, run, result
// ---------------------------------------------------------------------------

const DrillShell = ({ title, onBack, children }) => (
  <Card>
    <CardHeader>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="mr-1 h-4 w-4" /> All drills
        </Button>
        <CardTitle>{title}</CardTitle>
      </div>
    </CardHeader>
    <CardContent className="space-y-4">{children}</CardContent>
  </Card>
);

const AgainButtons = ({ onAgain, onChange }) => (
  <div className="flex flex-wrap gap-2">
    <Button onClick={onAgain}>Again</Button>
    <Button variant="outline" onClick={onChange}>
      Change settings
    </Button>
  </div>
);

const RunningCountDrill = ({ onBack }) => {
  const [opts, setOpts] = useState({ mode: 'self', n: 52, group: 2, ms: 800 });
  const [run, setRun] = useState(null); // { id } while running
  const [result, setResult] = useState(null);

  const start = () => {
    setResult(null);
    setRun({ id: Date.now() });
  };
  const done = (r) => {
    setResult(r);
    saveDrill(
      'Running count',
      r.ok ? 1 : 0,
      `${opts.n} cards, ${opts.group}/flip, ${opts.mode === 'self' ? 'self-paced' : `${opts.ms}ms`}, ${r.time.toFixed(1)}s`,
    );
  };

  return (
    <DrillShell title="Running count" onBack={onBack}>
      {!run ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Mode" id="cd-mode">
              <Select
                id="cd-mode"
                value={opts.mode}
                onChange={(mode) => setOpts({ ...opts, mode })}
                options={[['self', 'Self-paced: Space or tap flips'], ['timed', 'Timed flash']]}
              />
            </Field>
            <Field label="Cards" id="cd-n">
              <Select id="cd-n" value={opts.n} onChange={(n) => setOpts({ ...opts, n: Number(n) })} options={[26, 52, 104, 156].map((n) => [n, n])} />
            </Field>
            <Field label="Cards per flip" id="cd-g">
              <Select id="cd-g" value={opts.group} onChange={(g) => setOpts({ ...opts, group: Number(g) })} options={[1, 2, 3].map((n) => [n, n])} />
            </Field>
            <Field label="Flash speed in ms (timed)" id="cd-ms">
              <Input
                id="cd-ms"
                type="number"
                min="150"
                step="50"
                value={opts.ms}
                disabled={opts.mode !== 'timed'}
                onChange={(e) => setOpts({ ...opts, ms: Math.max(150, Number(e.target.value) || 800) })}
              />
            </Field>
          </div>
          <Button onClick={start}>Start</Button>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Cards come from a shuffled 6-deck shoe, so the final count isn&apos;t automatically zero. Practice cancelling
            pairs: a 5 and a K is zero, so skip it. Benchmark: one deck in under 25 seconds, no mistakes.
          </p>
        </>
      ) : (
        <>
          <CountRun key={run.id} {...opts} onDone={done} />
          {result && <AgainButtons onAgain={start} onChange={() => setRun(null)} />}
        </>
      )}
    </DrillShell>
  );
};

const DeckEstimationDrill = ({ onBack, defaultDecks, markings }) => {
  const [opts, setOpts] = useState({ decks: [2, 6, 8].includes(defaultDecks) ? defaultDecks : 6, reps: 15 });
  const [run, setRun] = useState(null);
  const [result, setResult] = useState(null);

  const start = () => {
    setResult(null);
    setRun({ id: Date.now() });
  };
  const done = (r) => {
    setResult(r);
    saveDrill('Deck estimation', r.score, `${opts.decks} decks, ${opts.reps} reps, avg error ${r.avgErr.toFixed(2)} decks`);
  };

  return (
    <DrillShell title="Deck estimation" onBack={onBack}>
      {!run ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Shoe size" id="de-d">
              <Select id="de-d" value={opts.decks} onChange={(d) => setOpts({ ...opts, decks: Number(d) })} options={[[6, '6 decks'], [8, '8 decks'], [2, '2 decks']]} />
            </Field>
            <Field label="Reps" id="de-n">
              <Select id="de-n" value={opts.reps} onChange={(n) => setOpts({ ...opts, reps: Number(n) })} options={[10, 15, 25].map((n) => [n, n])} />
            </Field>
          </div>
          <Button onClick={start}>Start</Button>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            The tray holds the whole shoe. Judge decks played from the bottom, then subtract from the shoe size. Full
            credit within ¼ deck, half credit within ½.
          </p>
        </>
      ) : result ? (
        <>
          <Score score={result.score}>
            Average error: <strong>{result.avgErr.toFixed(2)} decks</strong>
          </Score>
          <AgainButtons onAgain={start} onChange={() => setRun(null)} />
        </>
      ) : (
        <DeckRun key={run.id} decks={opts.decks} reps={opts.reps} markings={markings} onDone={done} />
      )}
    </DrillShell>
  );
};

const TrueCountDrill = ({ onBack, decks, minBet, maxBet, markings }) => {
  const [opts, setOpts] = useState({ reps: 15, tray: true });
  const [run, setRun] = useState(null);
  const [result, setResult] = useState(null);

  const start = () => {
    setResult(null);
    setRun({ id: Date.now() });
  };
  const done = (r) => {
    setResult(r);
    saveDrill('True count and bet', r.score, `${r.reps} reps, TC ${r.tcRight}/${r.reps}, bet ${r.betRight}/${r.reps}`);
  };

  return (
    <DrillShell title="True count and bet" onBack={onBack}>
      {!run ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Reps" id="tc-n">
              <Select id="tc-n" value={opts.reps} onChange={(n) => setOpts({ ...opts, reps: Number(n) })} options={[10, 15, 25].map((n) => [n, n])} />
            </Field>
            <label className="flex items-center gap-2 self-end pb-2 text-sm">
              <input type="checkbox" checked={opts.tray} onChange={(e) => setOpts({ ...opts, tray: e.target.checked })} />
              Estimate decks from the tray (realistic)
            </label>
          </div>
          <Button onClick={start}>Start</Button>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {decks}-deck shoe. True count = running count ÷ decks remaining (to the nearest half deck); rounding,
            rounding down or truncating are all accepted. Your ramp: {rampText(minBet, maxBet)}.
          </p>
        </>
      ) : result ? (
        <>
          <Score score={result.score}>
            True count right: <strong>{result.tcRight}/{result.reps}</strong> · Bet right:{' '}
            <strong>{result.betRight}/{result.reps}</strong>
          </Score>
          <AgainButtons onAgain={start} onChange={() => setRun(null)} />
        </>
      ) : (
        <TcRun key={run.id} reps={opts.reps} tray={opts.tray} decks={decks} minBet={minBet} maxBet={maxBet} markings={markings} onDone={done} />
      )}
    </DrillShell>
  );
};

const ReadinessCheck = ({ onBack, countSecs, decks, minBet, maxBet, markings }) => {
  // intro → count → flash → tc → final
  const [stage, setStage] = useState('intro');
  const [count, setCount] = useState(null);
  const [flash, setFlash] = useState(null);
  const [final, setFinal] = useState(null);

  const countPass = count && count.ok && count.time <= countSecs;
  const flashPass = flash && flash.score >= READINESS.flashPass;

  const finish = (tc) => {
    const parts = readinessPassed({ countOk: count.ok, countTime: count.time, countSecs, strategy: flash.score, tc: tc.score });
    push(
      'readiness',
      { date: new Date().toISOString(), pass: parts.pass, count: { ok: count.ok, time: count.time }, strategy: flash.score, tc: tc.score },
      200,
    );
    setFinal({ ...parts, tcScore: tc.score });
    setStage('final');
  };

  return (
    <DrillShell title="Readiness check" onBack={onBack}>
      {stage === 'intro' && (
        <>
          <h3 className="font-semibold">Three parts, about five minutes</h3>
          <ol className="list-decimal space-y-1 pl-5 text-sm">
            <li>
              <strong>Deck countdown:</strong> 52 cards, two at a time, self-paced. Pass = exact count in {countSecs}s or less.
            </li>
            <li>
              <strong>{READINESS.flashcards} strategy flashcards</strong>, basic plus index plays. Pass = 90% or better.
            </li>
            <li>
              <strong>{READINESS.tcReps} true count and bet reps</strong> using the tray. Pass = 80% or better.
            </li>
          </ol>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Take this right before you head to the casino. If you fail, that&apos;s your answer for today: train instead
            of playing.
          </p>
          <Button onClick={() => setStage('count')}>Begin</Button>
        </>
      )}

      {stage === 'count' && (
        <>
          <h3 className="font-semibold">Part 1: deck countdown</h3>
          <CountRun n={52} group={2} mode="self" ms={0} onDone={setCount} />
          {count && (
            <>
              <Banner tone={countPass ? 'good' : 'bad'}>
                Part 1: {countPass ? 'pass' : `fail${count.ok ? ` (too slow: ${count.time.toFixed(1)}s)` : ''}`}
              </Banner>
              <Button onClick={() => setStage('flash')}>Part 2: flashcards</Button>
            </>
          )}
        </>
      )}

      {stage === 'flash' && (
        <>
          <h3 className="font-semibold">Part 2: strategy flashcards</h3>
          {!flash ? (
            <FlashRun mode="mixed" reps={READINESS.flashcards} onDone={setFlash} />
          ) : (
            <>
              <Banner tone={flashPass ? 'good' : 'bad'}>
                Part 2: {Math.round(flash.score * 100)}% {flashPass ? 'pass' : 'fail'}
              </Banner>
              <MissList misses={flash.misses} />
              <Button onClick={() => setStage('tc')}>Part 3: true count</Button>
            </>
          )}
        </>
      )}

      {stage === 'tc' && (
        <>
          <h3 className="font-semibold">Part 3: true count and bet</h3>
          <TcRun reps={READINESS.tcReps} tray decks={decks} minBet={minBet} maxBet={maxBet} markings={markings} onDone={finish} />
        </>
      )}

      {stage === 'final' && final && (
        <>
          <div
            className={cn(
              'rounded-lg border-2 p-6 text-center',
              final.pass ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40' : 'border-red-500 bg-red-50 dark:bg-red-950/40',
            )}
          >
            <div className="flex items-center justify-center gap-2 text-3xl font-bold">
              {final.pass ? <CheckCircle2 className="h-8 w-8 text-emerald-600" /> : <XCircle className="h-8 w-8 text-red-600" />}
              {final.pass ? 'READY' : 'NOT READY'}
            </div>
          </div>
          <ul className="space-y-1 text-sm">
            <li>
              <Mark ok={final.count} /> Deck countdown: {count.ok ? 'correct' : 'wrong count'}, {count.time.toFixed(1)}s
            </li>
            <li>
              <Mark ok={final.strategy} /> Flashcards: {Math.round(flash.score * 100)}%
            </li>
            <li>
              <Mark ok={final.tc} /> True count and bet: {Math.round(final.tcScore * 100)}%
            </li>
          </ul>
          <p className="text-sm">
            {final.pass
              ? 'Logged. Stick to the plan: your shoes, your stop-loss, your ramp.'
              : 'Logged. A miss here becomes a bigger miss at a loud table. Train today, play another day.'}
          </p>
          <Button onClick={onBack}>Back to drills</Button>
        </>
      )}
    </DrillShell>
  );
};

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

const DRILLS = [
  { id: 'count', title: 'Running count', icon: Timer, text: 'Flip cards at your own pace or on a timer. Benchmark: one deck in under 25s, no mistakes.' },
  { id: 'decks', title: 'Deck estimation', icon: Layers, text: 'Read the discard tray and call decks remaining to the nearest half deck.' },
  { id: 'tc', title: 'True count and bet', icon: Gauge, text: 'Running count plus the discard tray gives the true count, then your bet from the ramp.' },
];

const CardCountingTrainer = ({ settings = {} }) => {
  const [view, setView] = useState('menu');
  const [readiness] = useStored('readiness', []);
  const last = readiness[readiness.length - 1];
  const readyToday = last && isToday(last.date) ? last : null;

  const decks = settings.numberOfDecks ?? 6;
  const minBet = settings.minBet ?? 10;
  const maxBet = settings.maxBet ?? Infinity;
  const countSecs = settings.readyCountSecs ?? READINESS.defaultCountSecs;
  const markings = Boolean(settings.trayMarkings);
  const back = () => setView('menu');

  let body;
  if (view === 'ready') {
    body = <ReadinessCheck onBack={back} countSecs={countSecs} decks={decks} minBet={minBet} maxBet={maxBet} markings={markings} />;
  } else if (view === 'count') {
    body = <RunningCountDrill onBack={back} />;
  } else if (view === 'decks') {
    body = <DeckEstimationDrill onBack={back} defaultDecks={decks} markings={markings} />;
  } else if (view === 'tc') {
    body = <TrueCountDrill onBack={back} decks={decks} minBet={minBet} maxBet={maxBet} markings={markings} />;
  } else {
    body = (
      <Card>
        <CardHeader>
          <CardTitle>Counting drills</CardTitle>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Short, focused reps. Run the readiness check right before any real session; your result is saved.
          </p>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setView('ready')}
            className="rounded-lg border-2 border-green-600 bg-green-50 p-4 text-left transition hover:bg-green-100 dark:bg-green-950/40 dark:hover:bg-green-950 sm:col-span-2"
          >
            <div className="flex items-center gap-2 font-semibold">
              <ShieldCheck className="h-5 w-5 text-green-700 dark:text-green-400" /> Readiness check
            </div>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              Deck countdown, strategy and index plays, and true count conversion. Pass or fail is saved.
            </p>
            <p className="mt-2 text-sm">
              {readyToday ? (
                <>
                  <Mark ok={readyToday.pass} /> {readyToday.pass ? 'Passed' : 'Failed'} today at {fmtTime(readyToday.date)}
                </>
              ) : (
                <span className="text-gray-500 dark:text-gray-400">Not taken today</span>
              )}
            </p>
          </button>
          {DRILLS.map((drill) => {
            const DrillIcon = drill.icon;
            return (
            <button
              key={drill.id}
              type="button"
              onClick={() => setView(drill.id)}
              className="rounded-lg border p-4 text-left transition hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <div className="flex items-center gap-2 font-semibold">
                <DrillIcon className="h-5 w-5 text-green-700 dark:text-green-400" /> {drill.title}
              </div>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{drill.text}</p>
            </button>
            );
          })}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {body}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Hash className="h-5 w-5" /> Hi-Lo Count Values
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="rounded-lg bg-green-50 p-3 dark:bg-green-900/20">
              <div className="font-medium text-green-700 dark:text-green-300">+1</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">2, 3, 4, 5, 6</div>
            </div>
            <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800">
              <div className="font-medium">0</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">7, 8, 9</div>
            </div>
            <div className="rounded-lg bg-red-50 p-3 dark:bg-red-900/20">
              <div className="font-medium text-red-700 dark:text-red-300">-1</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">10, J, Q, K, A</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default CardCountingTrainer;
