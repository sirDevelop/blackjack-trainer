import React, { useState } from 'react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useStored } from '@/utils/storage';
import {
  COOL_OFF_DAYS,
  DEFAULT_BANKROLL,
  DEFAULT_RULES,
  EMOTIONS,
  bankrollInfo,
  canStartNewBankroll,
  discipline,
  epochSessions,
  flagsFor,
  guardrails,
  localDay,
  readinessToday,
  sessionHours,
  sessionMinutes,
  suggestedStopLoss,
} from '@/utils/journal';
import { cn } from '@/lib/utils';
import { BookMarked, Lock, NotebookPen, Pencil, Trash2 } from 'lucide-react';

const money = (n, sign = false) => {
  const v = Math.round(Number(n || 0) * 100) / 100;
  const s = Math.abs(v).toLocaleString(undefined, { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });
  return (v < 0 ? '−$' : sign && v > 0 ? '+$' : '$') + s;
};
const fmtDate = (iso) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
const fmtTime = (iso) => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
const toneText = (n) => (n > 0 ? 'text-emerald-700 dark:text-emerald-400' : n < 0 ? 'text-red-700 dark:text-red-400' : '');

const BANNER = {
  good: 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100',
  warn: 'border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100',
  bad: 'border-red-200 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-100',
  info: 'border-gray-200 bg-gray-50 text-gray-800 dark:border-gray-700 dark:bg-gray-800/60 dark:text-gray-100',
};
const Banner = ({ tone = 'info', className, children }) => (
  <div role={tone === 'bad' ? 'alert' : undefined} className={cn('rounded-lg border px-3 py-2 text-sm', BANNER[tone], className)}>
    {children}
  </div>
);

const Stat = ({ label, children, className }) => (
  <div>
    <div className="text-xs text-gray-500 dark:text-gray-400">{label}</div>
    <div className={cn('text-lg font-semibold tabular-nums', className)}>{children}</div>
  </div>
);

const fieldClass =
  'w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

const Field = ({ label, hint, children, className }) => (
  <label className={cn('block space-y-1 text-sm', className)}>
    <span className="font-medium">{label}</span>
    {children}
    {hint && <span className="block text-xs text-gray-500 dark:text-gray-400">{hint}</span>}
  </label>
);

/** Radio buttons styled as a segmented control. */
const Segmented = ({ name, options, value, onChange }) => (
  <div role="radiogroup" className="flex flex-wrap gap-1.5">
    {options.map(([v, label]) => (
      <label
        key={v}
        className={cn(
          'cursor-pointer rounded-md border px-3 py-1.5 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
          value === v
            ? 'border-gray-900 bg-gray-900 text-white dark:border-white dark:bg-white dark:text-gray-900'
            : 'border-gray-300 dark:border-gray-600',
        )}
      >
        <input type="radio" name={name} value={v} checked={value === v} onChange={() => onChange(v)} className="sr-only" />
        {label}
      </label>
    ))}
  </div>
);

const Scale = ({ name, low, high, value, onChange }) => (
  <div>
    <Segmented name={name} options={[1, 2, 3, 4, 5].map((n) => [n, String(n)])} value={value} onChange={onChange} />
    <div className="mt-1 flex justify-between text-xs text-gray-500 dark:text-gray-400" style={{ maxWidth: '15rem' }}>
      <span>{low}</span>
      <span>{high}</span>
    </div>
  </div>
);

/** Bankroll over sessions, with a reference line at the starting amount. */
const BankrollChart = ({ points, start }) => {
  const [hover, setHover] = useState(null);
  if (points.length < 2) {
    return <p className="text-sm text-gray-500 dark:text-gray-400">The bankroll line appears after your first logged session.</p>;
  }
  const W = 600;
  const H = 190;
  const m = { l: 58, r: 14, t: 14, b: 22 };
  const ys = [...points.map((p) => p.y), 0, start];
  let lo = Math.min(...ys);
  let hi = Math.max(...ys);
  const span = hi - lo || 1;
  lo -= span * 0.06;
  hi += span * 0.06;
  const x = (i) => m.l + (W - m.l - m.r) * (i / (points.length - 1));
  const y = (v) => m.t + (H - m.t - m.b) * (1 - (v - lo) / (hi - lo));
  const raw = (hi - lo) / 4;
  const pow = 10 ** Math.floor(Math.log10(raw || 1));
  const n = raw / pow;
  const step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pow;
  const grid = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) grid.push(v);
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join('');

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    setHover(Math.max(0, Math.min(points.length - 1, Math.round(((px - m.l) / (W - m.l - m.r)) * (points.length - 1)))));
  };

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Bankroll over ${points.length - 1} sessions, now ${money(points[points.length - 1].y)}`}
        onMouseMove={onMove}
        onMouseLeave={() => setHover(null)}
      >
        {grid.map((v) => (
          <g key={v}>
            <line x1={m.l} x2={W - m.r} y1={y(v)} y2={y(v)} className={v === 0 ? 'stroke-gray-400' : 'stroke-gray-200 dark:stroke-gray-700'} />
            <text x={m.l - 8} y={y(v) + 4} textAnchor="end" className="fill-gray-500 text-[11px]">{money(v)}</text>
          </g>
        ))}
        <line x1={m.l} x2={W - m.r} y1={y(start)} y2={y(start)} strokeDasharray="4 4" className="stroke-gray-400" />
        <text x={W - m.r} y={y(start) - 5} textAnchor="end" className="fill-gray-500 text-[11px]">start</text>
        <path d={path} fill="none" strokeWidth="2" className="stroke-emerald-600 dark:stroke-emerald-400" />
        {points.map((p, i) => (
          <circle key={i} cx={x(i)} cy={y(p.y)} r={hover === i ? 5 : 3.5} className="fill-emerald-600 dark:fill-emerald-400" />
        ))}
        {hover != null && <line x1={x(hover)} x2={x(hover)} y1={m.t} y2={H - m.b} className="stroke-gray-400" />}
      </svg>
      {hover != null && (
        <div className="pointer-events-none absolute top-0 rounded-md border bg-background px-2 py-1 text-xs shadow"
          style={{ left: `${Math.min(75, (x(hover) / W) * 100)}%` }}>
          <div className="text-gray-500">{points[hover].label}</div>
          <b>{money(points[hover].y)}</b>
        </div>
      )}
    </div>
  );
};

const ConfirmDialog = ({ open, onOpenChange, title, body, confirmLabel, onConfirm }) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{body}</DialogDescription>
      </DialogHeader>
      <DialogFooter className="gap-2">
        <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
        <Button variant="destructive" onClick={() => { onConfirm(); onOpenChange(false); }}>{confirmLabel}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);

/* ---------- Pre-session check-in ---------- */
const PreSessionDialog = ({ open, onOpenChange, rules, bankroll, unit, readiness, lastSession, onStart }) => {
  const initial = () => ({
    casino: '',
    date: localDay(new Date()),
    game: '6 decks · H17 · DAS · late surrender · 3:2',
    tableMin: unit,
    unit,
    maxShoes: 3,
    stopLoss: suggestedStopLoss(bankroll, unit),
    winGoal: '',
    sleep: '',
    alcohol: false,
    mood: 3,
    stress: 2,
    why: '',
    committed: rules.map(() => false),
    ack: false,
  });
  const [f, setF] = useState(initial);
  const set = (patch) => setF((prev) => ({ ...prev, ...patch }));

  const flags = flagsFor({ readiness, sleep: f.sleep, alcohol: f.alcohol, mood: f.mood, stress: f.stress, stopLoss: f.stopLoss, bankroll, lastSession });
  const allRules = f.committed.length === rules.length && f.committed.every(Boolean);
  const canStart = allRules && (!flags.length || f.ack);

  const start = () => {
    onStart({
      id: `s${Date.now()}`,
      status: 'active',
      startedAt: new Date().toISOString(),
      date: f.date,
      casino: f.casino.trim(),
      game: f.game.trim(),
      tableMin: Number(f.tableMin) || 0,
      unit: Number(f.unit) || 0,
      maxShoes: Number(f.maxShoes),
      stopLoss: Number(f.stopLoss) || 0,
      winGoal: Number(f.winGoal) || 0,
      pre: {
        sleep: f.sleep === '' ? null : Number(f.sleep),
        alcohol: f.alcohol,
        mood: f.mood,
        stress: f.stress,
        why: f.why.trim(),
        readiness: readiness ? (readiness.pass ? 'pass' : 'fail') : 'none',
        flags,
      },
      live: { shoes: 0, pl: 0, notes: [], tilt: [] },
    });
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (o) setF(initial()); onOpenChange(o); }}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Pre-session check-in</DialogTitle>
          <DialogDescription>Check in before you leave the house, not at the table.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Casino"><Input value={f.casino} onChange={(e) => set({ casino: e.target.value })} placeholder="Where are you playing?" /></Field>
          <Field label="Date"><Input type="date" value={f.date} onChange={(e) => set({ date: e.target.value })} /></Field>
          <Field label="Game"><Input value={f.game} onChange={(e) => set({ game: e.target.value })} /></Field>
          <Field label="Table minimum ($)"><Input type="number" min="0" value={f.tableMin} onChange={(e) => set({ tableMin: e.target.value })} /></Field>
          <Field label="Unit ($)"><Input type="number" min="0" value={f.unit} onChange={(e) => set({ unit: e.target.value })} /></Field>
          <Field label="Max shoes">
            <select className={fieldClass} value={f.maxShoes} onChange={(e) => set({ maxShoes: Number(e.target.value) })}>
              {[1, 2, 3].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </Field>
          <Field label="Stop-loss ($)" hint="This is the only cash you bring.">
            <Input type="number" min="0" value={f.stopLoss} onChange={(e) => set({ stopLoss: e.target.value })} />
          </Field>
          <Field label="Win goal ($, optional)" hint="Doesn't change your edge; it's a discipline anchor.">
            <Input type="number" min="0" value={f.winGoal} placeholder={`e.g. ${f.stopLoss}`} onChange={(e) => set({ winGoal: e.target.value })} />
          </Field>
          <Field label="Sleep last night (hours)">
            <Input type="number" step="0.5" min="0" max="16" value={f.sleep} onChange={(e) => set({ sleep: e.target.value })} />
          </Field>
          <label className="flex items-center gap-2 self-end pb-2 text-sm">
            <input type="checkbox" className="h-4 w-4" checked={f.alcohol} onChange={(e) => set({ alcohol: e.target.checked })} />
            I&apos;ve had alcohol today
          </label>
          <div className="space-y-1 text-sm">
            <div className="font-medium">Mood</div>
            <Scale name="mood" low="awful" high="great" value={f.mood} onChange={(v) => set({ mood: v })} />
          </div>
          <div className="space-y-1 text-sm">
            <div className="font-medium">Money stress</div>
            <Scale name="stress" low="none" high="a lot" value={f.stress} onChange={(v) => set({ stress: v })} />
          </div>
          <Field label="Why am I playing today?" className="sm:col-span-2">
            <textarea rows={2} className={fieldClass} placeholder="Honest answer" value={f.why} onChange={(e) => set({ why: e.target.value })} />
          </Field>
        </div>

        <div className="space-y-2">
          <h4 className="text-sm font-semibold">Commit to your rules</h4>
          {rules.map((rule, i) => (
            <label key={i} className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 shrink-0"
                checked={!!f.committed[i]}
                onChange={(e) => set({ committed: f.committed.map((c, j) => (j === i ? e.target.checked : c)) })}
              />
              {rule}
            </label>
          ))}
        </div>

        {flags.length > 0 && (
          <Banner tone="warn">
            <b>! Red flags</b>
            <ul className="my-1 list-disc pl-5">
              {flags.map((flag) => <li key={flag}>{flag}</li>)}
            </ul>
            <label className="flex items-center gap-2">
              <input type="checkbox" className="h-4 w-4" checked={f.ack} onChange={(e) => set({ ack: e.target.checked })} />
              I&apos;ve read these and I&apos;m still choosing to play
            </label>
          </Banner>
        )}

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={start} disabled={!canStart}>Start session</Button>
        </DialogFooter>
        {!allRules && <p className="text-right text-xs text-gray-500 dark:text-gray-400">Tick every rule to start.</p>}
      </DialogContent>
    </Dialog>
  );
};

/* ---------- Post-session reflection ---------- */
const PostSessionDialog = ({ session, onOpenChange, onSave }) => {
  const peak = session.live.tilt.length ? Math.max(...session.live.tilt.map((t) => t.v)) : 1;
  const [f, setF] = useState(() => ({
    result: session.live.pl,
    shoes: session.live.shoes,
    maxBet: '',
    hours: sessionHours(session),
    ramp: null,
    leftOnPlan: null,
    chased: null,
    peakTilt: peak,
    emotions: [],
    heat: null,
    accuracy: '',
    good: '',
    diff: '',
  }));
  const set = (patch) => setF((prev) => ({ ...prev, ...patch }));

  const save = () => {
    if (!f.ramp || !f.leftOnPlan || !f.chased) {
      toast.warning('Answer the three yes/no questions. They are the point of this.');
      return;
    }
    onSave({
      result: Number(f.result) || 0,
      shoes: Number(f.shoes) || 0,
      maxBet: Number(f.maxBet) || 0,
      hours: Number(f.hours) || 0,
      ramp: f.ramp,
      leftOnPlan: f.leftOnPlan,
      chased: f.chased,
      peakTilt: f.peakTilt,
      emotions: f.emotions,
      heat: f.heat,
      accuracy: f.accuracy,
      good: f.good.trim(),
      diff: f.diff.trim(),
    });
  };

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Post-session reflection</DialogTitle>
          <DialogDescription>Write it now, while it&apos;s honest.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Result ($, negative for a loss)"><Input type="number" value={f.result} onChange={(e) => set({ result: e.target.value })} /></Field>
          <Field label="Shoes played"><Input type="number" min="0" value={f.shoes} onChange={(e) => set({ shoes: e.target.value })} /></Field>
          <Field label="Biggest bet ($)"><Input type="number" min="0" value={f.maxBet} onChange={(e) => set({ maxBet: e.target.value })} /></Field>
          <Field label="Hours"><Input type="number" step="0.25" min="0" value={f.hours} onChange={(e) => set({ hours: e.target.value })} /></Field>
          <div className="space-y-1 text-sm">
            <div className="font-medium">Did you bet by the ramp? *</div>
            <Segmented name="ramp" options={[['yes', 'Yes'], ['mostly', 'Mostly'], ['no', 'No']]} value={f.ramp} onChange={(v) => set({ ramp: v })} />
          </div>
          <div className="space-y-1 text-sm">
            <div className="font-medium">Did you leave when the plan said? *</div>
            <Segmented name="left" options={[['yes', 'Yes'], ['no', 'No']]} value={f.leftOnPlan} onChange={(v) => set({ leftOnPlan: v })} />
          </div>
          <div className="space-y-1 text-sm">
            <div className="font-medium">Did you chase losses or bet on emotion? *</div>
            <Segmented name="chased" options={[['no', 'No'], ['yes', 'Yes']]} value={f.chased} onChange={(v) => set({ chased: v })} />
          </div>
          <div className="space-y-1 text-sm">
            <div className="font-medium">Peak tilt</div>
            <Scale name="peak" low="calm" high="on tilt" value={f.peakTilt} onChange={(v) => set({ peakTilt: v })} />
          </div>
          <div className="space-y-1 text-sm sm:col-span-2">
            <div className="font-medium">Emotions during the session</div>
            <div className="flex flex-wrap gap-1.5">
              {EMOTIONS.map((emo) => {
                const on = f.emotions.includes(emo);
                return (
                  <label key={emo} className={cn('cursor-pointer rounded-full border px-2.5 py-1 text-xs has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring', on ? 'border-gray-900 bg-gray-900 text-white dark:border-white dark:bg-white dark:text-gray-900' : 'border-gray-300 dark:border-gray-600')}>
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={on}
                      onChange={() => set({ emotions: on ? f.emotions.filter((x) => x !== emo) : [...f.emotions, emo] })}
                    />
                    {on ? '✓ ' : ''}{emo}
                  </label>
                );
              })}
            </div>
          </div>
          <div className="space-y-1 text-sm">
            <div className="font-medium">Heat from the casino?</div>
            <Segmented name="heat" options={[['none', 'None'], ['some', 'Some attention'], ['backoff', 'Backed off']]} value={f.heat} onChange={(v) => set({ heat: v })} />
          </div>
          <Field label="Count accuracy (self-rated)">
            <select className={fieldClass} value={f.accuracy} onChange={(e) => set({ accuracy: e.target.value })}>
              <option value="">—</option>
              <option>Solid</option>
              <option>Lost it once</option>
              <option>Lost it a lot</option>
            </select>
          </Field>
          <Field label="What went well?" className="sm:col-span-2">
            <textarea rows={2} className={fieldClass} value={f.good} onChange={(e) => set({ good: e.target.value })} />
          </Field>
          <Field label="What will I do differently?" className="sm:col-span-2">
            <textarea rows={2} className={fieldClass} value={f.diff} onChange={(e) => set({ diff: e.target.value })} />
          </Field>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Back</Button>
          <Button onClick={save}>Save session</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

/* ---------- Live session ---------- */
const LiveSession = ({ session: s, onUpdate, onEnd, onDiscard }) => {
  const [note, setNote] = useState('');
  const L = s.live;
  const now = () => new Date().toISOString();
  const addNote = () => {
    const text = note.trim();
    if (!text) return;
    onUpdate((x) => { x.live.notes.push({ t: now(), text }); });
    setNote('');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-lg font-semibold">Live: {s.casino || 'Session'}</h3>
        <span className="text-sm text-gray-500 dark:text-gray-400">{sessionMinutes(s)} min · started {fmtTime(s.startedAt)}</span>
      </div>
      {guardrails(s).map(([tone, text]) => <Banner key={text} tone={tone}>{text}</Banner>)}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2 rounded-lg border p-3">
          <div className="text-xs text-gray-500 dark:text-gray-400">Shoes</div>
          <div className="text-2xl font-semibold tabular-nums">{L.shoes} / {s.maxShoes}</div>
          <Button size="sm" variant="outline" onClick={() => onUpdate((x) => {
            x.live.shoes += 1;
            x.live.notes.push({ t: now(), text: `Shoe ${x.live.shoes} finished.` });
          })}>+1 shoe done</Button>
        </div>
        <div className="space-y-2 rounded-lg border p-3">
          <Label htmlFor="live-pl" className="text-xs font-normal text-gray-500 dark:text-gray-400">Up / down ($)</Label>
          <Input
            id="live-pl"
            type="number"
            step={s.unit || 5}
            defaultValue={L.pl}
            key={L.pl}
            onBlur={(e) => onUpdate((x) => { x.live.pl = Number(e.target.value) || 0; })}
            onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
          />
          <div className="text-xs text-gray-500 dark:text-gray-400">
            Stop-loss −{money(s.stopLoss)}{s.winGoal ? ` · goal +${money(s.winGoal)}` : ''}
          </div>
        </div>
      </div>

      <div className="space-y-1">
        <div className="text-sm font-medium">How are you feeling right now?</div>
        <div className="flex gap-1.5">
          {[1, 2, 3, 4, 5].map((n) => (
            <Button
              key={n}
              size="sm"
              variant="outline"
              className={cn('w-10', n >= 4 && 'border-red-300 dark:border-red-800')}
              aria-label={`Tilt ${n} of 5`}
              onClick={() => onUpdate((x) => {
                const t = { t: now(), v: n };
                x.live.tilt.push(t);
                x.live.notes.push({ t: t.t, text: `Tilt check: ${n}/5` });
              })}
            >
              {n}
            </Button>
          ))}
        </div>
        <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400" style={{ maxWidth: '15rem' }}>
          <span>calm</span><span>on tilt</span>
        </div>
      </div>

      <div className="flex gap-2">
        <Input value={note} placeholder="Quick note: what happened, how you feel" onChange={(e) => setNote(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') addNote(); }} />
        <Button variant="outline" onClick={addNote}>Add</Button>
      </div>
      {L.notes.length > 0 && <NoteList notes={[...L.notes].reverse()} />}

      <div className="flex flex-wrap gap-2">
        <Button onClick={onEnd}>End session and reflect</Button>
        <Button variant="ghost" size="sm" onClick={onDiscard}>Discard</Button>
      </div>
    </div>
  );
};

const NoteList = ({ notes }) => (
  <ul className="space-y-1 text-sm">
    {notes.map((n, i) => (
      <li key={i}><span className="mr-2 text-xs text-gray-500 dark:text-gray-400">{fmtTime(n.t)}</span>{n.text}</li>
    ))}
  </ul>
);

const checkMark = (ok) =>
  ok === true || ok === 1 ? <span className="text-emerald-600" aria-label="Yes">✓</span>
    : ok ? <span className="text-amber-600" aria-label="Partly">≈</span>
      : <span className="text-red-600" aria-label="No">✗</span>;

/* ---------- Session history ---------- */
const SessionRow = ({ s, onDelete }) => {
  const p = s.post;
  const d = discipline(s);
  const res = Number(p.result) || 0;
  const tone = d.score === 100 ? 'good' : d.score >= 70 ? 'warn' : 'bad';
  const icon = { good: '✓', warn: '!', bad: '✗' }[tone];
  return (
    <details className="group rounded-lg border">
      <summary className="flex cursor-pointer flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2 text-sm">
        <span className="font-medium">{fmtDate(s.startedAt)}</span>
        <span>{s.casino || 'Session'}</span>
        <span className="text-gray-500 dark:text-gray-400">{p.shoes}/{s.maxShoes} shoes</span>
        <span className={cn('tabular-nums', toneText(res))}>{money(res, true)}</span>
        <Badge variant="outline" className={cn('ml-auto', BANNER[tone])}>{icon} Discipline {d.score}%</Badge>
      </summary>
      <div className="space-y-3 border-t px-3 py-3 text-sm">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <h4 className="mb-1 font-semibold">Discipline</h4>
            <ul className="space-y-0.5">
              {d.checks.map(([label, ok]) => <li key={label}>{checkMark(ok)} {label}</li>)}
            </ul>
          </div>
          <div>
            <h4 className="mb-1 font-semibold">Details</h4>
            <ul className="space-y-0.5 text-gray-700 dark:text-gray-300">
              <li>{s.game} · min {money(s.tableMin)} · unit {money(s.unit)} · max bet {money(p.maxBet)}</li>
              <li>Stop-loss {money(s.stopLoss)}{s.winGoal ? ` · win goal ${money(s.winGoal)}` : ''} · {p.hours}h</li>
              <li>Before: mood {s.pre.mood}/5 · stress {s.pre.stress}/5 · sleep {s.pre.sleep ?? '—'}h · {s.pre.alcohol ? 'alcohol' : 'sober'} · readiness {s.pre.readiness}</li>
              <li>
                Peak tilt {p.peakTilt}/5{p.emotions?.length ? ` · ${p.emotions.join(', ')}` : ''}
                {p.heat && p.heat !== 'none' ? ` · heat: ${p.heat}` : ''}{p.accuracy ? ` · count: ${p.accuracy}` : ''}
              </li>
            </ul>
          </div>
        </div>
        {s.pre.flags?.length > 0 && (
          <p><span className="text-amber-700 dark:text-amber-400">! Red flags you played through:</span> {s.pre.flags.join(' ')}</p>
        )}
        {s.pre.why && <p><b>Why I played:</b> {s.pre.why}</p>}
        {p.good && <p><b>Went well:</b> {p.good}</p>}
        {p.diff && <p><b>Do differently:</b> {p.diff}</p>}
        {s.live.notes.length > 0 && <NoteList notes={s.live.notes} />}
        <Button variant="ghost" size="sm" onClick={() => onDelete(s.id)}>
          <Trash2 className="mr-1.5 h-4 w-4" /> Delete session
        </Button>
      </div>
    </details>
  );
};

/* ---------- Rules ---------- */
const RulesDialog = ({ open, onOpenChange, rules, onSave }) => {
  const [text, setText] = useState(rules.join('\n'));
  return (
    <Dialog open={open} onOpenChange={(o) => { if (o) setText(rules.join('\n')); onOpenChange(o); }}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>My rules</DialogTitle>
          <DialogDescription>One per line. You&apos;ll tick every one before each session.</DialogDescription>
        </DialogHeader>
        <textarea rows={10} className={fieldClass} value={text} onChange={(e) => setText(e.target.value)} aria-label="Rules, one per line" />
        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={() => setText(DEFAULT_RULES.join('\n'))}>Restore defaults</Button>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => {
            const list = text.split('\n').map((x) => x.trim()).filter(Boolean);
            onSave(list.length ? list : DEFAULT_RULES);
            onOpenChange(false);
          }}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

/* ---------- Bankroll admin ---------- */
const BankrollAdmin = ({ info, onSetStart, onNewBankroll }) => {
  const [start, setStart] = useState(String(info.start));
  const [amount, setAmount] = useState('2000');
  const [confirmText, setConfirmText] = useState('');
  const canReset = canStartNewBankroll(info);

  return (
    <div className="space-y-3 text-sm">
      <p>
        Started with <b>{money(info.start)}</b>, now <b>{money(info.current)}</b> across {info.sessions} session{info.sessions === 1 ? '' : 's'}.
      </p>
      {info.sessions === 0 && !info.busted && (
        <div className="flex flex-wrap items-end gap-2">
          <Field label="Starting bankroll ($)">
            <Input type="number" min="1" value={start} onChange={(e) => setStart(e.target.value)} className="w-40" />
          </Field>
          <Button variant="outline" onClick={() => {
            const v = Number(start);
            if (!(v > 0)) return toast.warning('Enter an amount above $0');
            onSetStart(v);
            toast.success(`✓ Starting bankroll set to ${money(v)}`);
          }}>Save</Button>
        </div>
      )}
      {info.busted && !canReset && (
        <Banner tone="bad">
          <Lock className="mr-1 inline h-4 w-4" aria-hidden="true" />
          ✗ Bankroll gone. Starting a new one is locked until {info.unlockAt?.toLocaleDateString()} ({info.coolOffDays}-day cooling-off). That&apos;s the rule you set for yourself.
        </Banner>
      )}
      {canReset && (
        <div className="space-y-2">
          <p className="text-gray-600 dark:text-gray-400">
            Your previous bankroll is gone and the {info.coolOffDays}-day cooling-off period has passed. Starting a new bankroll should be a sober, planned decision, never a reaction.
          </p>
          <div className="flex flex-wrap items-end gap-2">
            <Field label="New bankroll ($)">
              <Input type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-40" />
            </Field>
            <Field label={<>Type <b>NEW BANKROLL</b> to confirm</>}>
              <Input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} className="w-48" />
            </Field>
            <Button variant="outline" onClick={() => {
              if (confirmText.trim() !== 'NEW BANKROLL') return toast.warning('Type NEW BANKROLL exactly to confirm');
              onNewBankroll(Math.max(1, Number(amount) || 2000));
              setConfirmText('');
              toast.success('New bankroll started. Same rules apply.');
            }}>Start new bankroll</Button>
          </div>
        </div>
      )}
      {!info.busted && info.sessions > 0 && (
        <p className="text-gray-500 dark:text-gray-400">
          Starting a new bankroll only unlocks after this one hits zero and a {COOL_OFF_DAYS}-day cooling-off period passes.
        </p>
      )}
    </div>
  );
};

/* ---------- Page ---------- */
const Journal = ({ settings }) => {
  const unit = settings?.minBet ?? 10;
  const [sessions, setSessions] = useStored('journal', []);
  const [rules, setRules] = useStored('journalRules', DEFAULT_RULES);
  const [bank, setBank] = useStored('bankroll', DEFAULT_BANKROLL);
  const [readiness] = useStored('readiness', []);

  const [preOpen, setPreOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [reflectId, setReflectId] = useState(null);
  const [confirm, setConfirm] = useState(null); // { title, body, label, action }

  const all = sessions || [];
  const done = epochSessions(bank, all);
  const info = bankrollInfo(bank, all);
  const cur = info.current;
  const busted = info.busted;
  const net = cur - bank.start;
  const active = all.find((s) => s.status === 'active');
  const ready = readinessToday(readiness);
  const reflecting = reflectId ? all.find((s) => s.id === reflectId) : null;

  const scored = done.map(discipline);
  const recent = scored.slice(-5);
  const avgDisc = recent.length ? Math.round(recent.reduce((a, d) => a + d.score, 0) / recent.length) : null;
  let streak = 0;
  for (let i = scored.length - 1; i >= 0 && scored[i].score === 100; i--) streak++;
  const hours = done.reduce((a, s) => a + (Number(s.post.hours) || 0), 0);
  const meter = Math.max(0, Math.min(100, (cur / bank.start) * 100));

  const points = [{ label: 'Start', y: bank.start }];
  let run = bank.start;
  for (const s of done) {
    run += Number(s.post.result) || 0;
    points.push({ label: `${fmtDate(s.startedAt)} · ${s.casino || 'Session'}`, y: run });
  }

  const updateSession = (id, fn) =>
    setSessions((list) => list.map((s) => {
      if (s.id !== id) return s;
      const copy = structuredClone(s);
      fn(copy);
      return copy;
    }));

  const history = all.filter((s) => s.status === 'done').sort((a, b) => b.startedAt.localeCompare(a.startedAt));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="flex items-center gap-2 text-2xl font-bold"><NotebookPen className="h-6 w-6" /> Journal</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          For real casino sessions: your bankroll, a check-in before you go, guardrails while you play, and an honest reflection after. Everything stays in this browser.
        </p>
      </div>

      {busted && (
        <Banner tone="bad" className="text-base">
          ✗ The bankroll is gone. You decided in advance what that means: you&apos;re done. No reload, no &quot;one more shoe.&quot; New sessions are locked.
        </Banner>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Bankroll</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Stat label="Bankroll now" className={cn('text-2xl', toneText(cur - bank.start))}>{money(cur)}</Stat>
              <Stat label="Started with">{money(bank.start)}</Stat>
              <Stat label="Net" className={toneText(net)}>{money(net, true)}</Stat>
              <Stat label="Sessions">{done.length}</Stat>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700" role="img" aria-label={`${Math.round(meter)}% of starting bankroll left`}>
              <div className="h-full bg-emerald-600 dark:bg-emerald-500" style={{ width: `${meter}%` }} />
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {busted ? 'Nothing left to lose. Done.' : `${money(cur)} between you and walking away for good.`}
            </p>
            <BankrollChart points={points} start={bank.start} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>{active ? 'Session in progress' : 'Next session'}</CardTitle></CardHeader>
          <CardContent>
            {active ? (
              <LiveSession
                session={active}
                onUpdate={(fn) => updateSession(active.id, fn)}
                onEnd={() => setReflectId(active.id)}
                onDiscard={() => setConfirm({
                  title: 'Discard this session?',
                  body: 'Use this only if you never actually played.',
                  label: 'Discard',
                  action: () => setSessions((list) => list.filter((s) => s.id !== active.id)),
                })}
              />
            ) : busted ? (
              <p className="flex items-center gap-2 text-gray-600 dark:text-gray-400"><Lock className="h-4 w-4" /> Locked. Your bankroll is gone.</p>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-gray-600 dark:text-gray-400">Check in before you leave the house, not at the table.</p>
                <p className="text-sm">
                  {ready ? (
                    ready.pass
                      ? <><span className="text-emerald-600">✓</span> Readiness check passed today at {fmtTime(ready.date)}</>
                      : <><span className="text-red-600">✗</span> Readiness check <b>failed</b> today. That&apos;s a sign to stay home.</>
                  ) : (
                    <><span className="text-amber-600">!</span> No readiness check today. <a href="#counting" className="underline">Take it first.</a></>
                  )}
                </p>
                <Button size="lg" onClick={() => setPreOpen(true)}>Start pre-session check-in</Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="flex items-center gap-2"><BookMarked className="h-5 w-5" /> My rules</CardTitle>
            <Button variant="outline" size="sm" onClick={() => setRulesOpen(true)}><Pencil className="mr-1.5 h-4 w-4" /> Edit</Button>
          </CardHeader>
          <CardContent>
            <ol className="list-decimal space-y-1 pl-5 text-sm">
              {rules.map((r, i) => <li key={i}>{r}</li>)}
            </ol>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Discipline</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Stat label="Avg (last 5)">{avgDisc == null ? '—' : `${avgDisc}%`}</Stat>
              <Stat label="Perfect streak">{streak}</Stat>
              <Stat label="Hours played">{hours.toFixed(1)}</Stat>
              <Stat label="Per hour">{hours ? money(net / hours) : '—'}</Stat>
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Discipline is the part you control. Money results over a handful of sessions are mostly variance; your edge only shows up over hundreds of hours. Score yourself on the plan, not the result.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Sessions</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {history.length ? history.map((s) => (
            <SessionRow key={s.id} s={s} onDelete={(id) => setConfirm({
              title: 'Delete this session?',
              body: 'This removes it from the journal and changes your bankroll total.',
              label: 'Delete',
              action: () => setSessions((list) => list.filter((x) => x.id !== id)),
            })} />
          )) : <p className="text-sm text-gray-500 dark:text-gray-400">No sessions logged yet.</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Real bankroll</CardTitle></CardHeader>
        <CardContent>
          <BankrollAdmin
            info={info}
            onSetStart={(v) => setBank((b) => ({ ...b, start: v }))}
            onNewBankroll={(v) => setBank({ start: v, epoch: Date.now() })}
          />
        </CardContent>
      </Card>

      <PreSessionDialog
        open={preOpen}
        onOpenChange={setPreOpen}
        rules={rules}
        bankroll={cur}
        unit={unit}
        readiness={ready}
        lastSession={done[done.length - 1]}
        onStart={(s) => { setSessions((list) => [...list, s]); setPreOpen(false); }}
      />
      <RulesDialog open={rulesOpen} onOpenChange={setRulesOpen} rules={rules} onSave={setRules} />
      {reflecting && (
        <PostSessionDialog
          session={reflecting}
          onOpenChange={(o) => { if (!o) setReflectId(null); }}
          onSave={(post) => {
            const saved = { ...structuredClone(reflecting), status: 'done', endedAt: new Date().toISOString(), post };
            setSessions((list) => list.map((s) => (s.id === saved.id ? saved : s)));
            setReflectId(null);
            const d = discipline(saved);
            if (d.score === 100) toast.success(`✓ Discipline ${d.score}%. That's the job done right.`);
            else toast.warning(`! Discipline ${d.score}%. Read what slipped, and fix one thing next time.`);
          }}
        />
      )}
      <ConfirmDialog
        open={!!confirm}
        onOpenChange={(o) => { if (!o) setConfirm(null); }}
        title={confirm?.title}
        body={confirm?.body}
        confirmLabel={confirm?.label}
        onConfirm={() => confirm?.action()}
      />
    </div>
  );
};

export default Journal;
