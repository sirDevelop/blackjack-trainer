import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import ShoeSummary, { AccuracyTiles } from '@/components/ShoeSummary';
import { formatCount } from '@/utils/basicStrategy';
import { ACTION_LABELS } from '@/utils/coach';
import { money } from '@/utils/format';
import { mostMissed, summarize } from '@/utils/shoeRecord';
import { useStored } from '@/utils/storage';

const fmtDate = (iso) =>
  new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const pct = ([right, total]) => (total ? `${Math.round((right / total) * 100)}%` : '–');

const th = 'px-2 py-2 text-left font-medium text-gray-600 dark:text-gray-300';
const td = 'px-2 py-2 align-top';

const Table = ({ head, children }) => (
  <div className="overflow-x-auto">
    <table className="w-full text-sm tabular-nums">
      <thead>
        <tr className="border-b dark:border-gray-700">
          {head.map((h) => (
            <th key={h} className={th}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="[&>tr]:border-b [&>tr:last-child]:border-0 dark:[&>tr]:border-gray-800">{children}</tbody>
    </table>
  </div>
);

/** History across shoes, drills and readiness checks, from saved progress. */
const Review = ({ onNavigate }) => {
  const [shoes] = useStored('shoes', []);
  const [drills] = useStored('drills', []);
  const [readiness] = useStored('readiness', []);
  const [open, setOpen] = useState(null);

  if (!shoes.length && !drills.length && !readiness.length) {
    return (
      <Card>
        <CardContent className="space-y-3 pt-6 text-center">
          <h2 className="text-2xl font-bold">Review</h2>
          <p className="text-gray-600 dark:text-gray-400">
            Nothing to review yet. Every shoe you play at the table and every drill you finish is saved here, in this
            browser.
          </p>
          <div className="flex justify-center gap-2">
            <Button onClick={() => onNavigate('game')}>Play a shoe</Button>
            <Button variant="outline" onClick={() => onNavigate('counting')}>
              Run a drill
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const recent = shoes.slice(-10);
  const misses = mostMissed(shoes);

  return (
    <div className="space-y-6">
      {shoes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>
              Last {recent.length} shoe{recent.length > 1 ? 's' : ''}
            </CardTitle>
            <CardDescription>
              Judge yourself on these numbers, not on money won. A few shoes of results is almost all variance.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AccuracyTiles summary={summarize(recent)} />
          </CardContent>
        </Card>
      )}

      {misses.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Most-missed spots</CardTitle>
            <CardDescription>Drill these in the Strategy and Deviations tabs.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table head={['Spot', 'Misses', 'Last time: right play', 'Rule']}>
              {misses.map((m) => (
                <tr key={m.situation}>
                  <td className={td}>{m.situation}</td>
                  <td className={td}>{m.misses}</td>
                  <td className={td}>
                    {ACTION_LABELS[m.last.bestAction] ?? '—'} at TC {formatCount(m.last.trueCount)}
                  </td>
                  <td className={`${td} text-gray-600 dark:text-gray-400`}>
                    {m.last.index
                      ? `Index: ${m.last.index.action.toLowerCase()} at ${m.last.index.when}`
                      : 'Basic strategy'}
                  </td>
                </tr>
              ))}
            </Table>
          </CardContent>
        </Card>
      )}

      {shoes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Shoe history</CardTitle>
          </CardHeader>
          <CardContent>
            <Table head={['Date', 'Rounds', 'Playing', 'Index', 'Bets', 'Count', 'Result', '']}>
              {shoes
                .slice()
                .reverse()
                .map((r) => {
                  const s = summarize(r);
                  return (
                    <tr key={r.id}>
                      <td className={td}>{fmtDate(r.date)}</td>
                      <td className={td}>{r.rounds}</td>
                      <td className={td}>{pct(s.plays)}</td>
                      <td className={td}>{pct(s.index)}</td>
                      <td className={td}>{pct(s.bets)}</td>
                      <td className={td}>{pct(s.rc)}</td>
                      <td className={`${td} ${r.net > 0 ? 'text-emerald-700 dark:text-emerald-400' : r.net < 0 ? 'text-red-700 dark:text-red-400' : ''}`}>
                        {money(r.net, true)}
                      </td>
                      <td className={td}>
                        <Button variant="outline" size="sm" onClick={() => setOpen(r)}>
                          Open
                        </Button>
                      </td>
                    </tr>
                  );
                })}
            </Table>
          </CardContent>
        </Card>
      )}

      {readiness.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Readiness checks</CardTitle>
          </CardHeader>
          <CardContent>
            <Table head={['Date', 'Result', 'Deck countdown', 'Flashcards', 'True count']}>
              {readiness
                .slice(-15)
                .reverse()
                .map((x) => (
                  <tr key={x.date}>
                    <td className={td}>{fmtDate(x.date)}</td>
                    <td className={td}>
                      {x.pass ? (
                        <span className="text-emerald-700 dark:text-emerald-400">✓ Pass</span>
                      ) : (
                        <span className="text-red-700 dark:text-red-400">✗ Fail</span>
                      )}
                    </td>
                    <td className={td}>
                      {x.count?.ok ? '✓' : '✗'} {x.count?.time?.toFixed(1)}s
                    </td>
                    <td className={td}>{Math.round((x.strategy ?? 0) * 100)}%</td>
                    <td className={td}>{Math.round((x.tc ?? 0) * 100)}%</td>
                  </tr>
                ))}
            </Table>
          </CardContent>
        </Card>
      )}

      {drills.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Drill history</CardTitle>
          </CardHeader>
          <CardContent>
            <Table head={['Date', 'Drill', 'Score', 'Detail']}>
              {drills
                .slice(-25)
                .reverse()
                .map((x) => (
                  <tr key={x.date + x.name}>
                    <td className={td}>{fmtDate(x.date)}</td>
                    <td className={td}>{x.name}</td>
                    <td className={td}>{Math.round(x.score * 100)}%</td>
                    <td className={`${td} text-gray-600 dark:text-gray-400`}>{x.detail}</td>
                  </tr>
                ))}
            </Table>
          </CardContent>
        </Card>
      )}

      <Dialog open={!!open} onOpenChange={(v) => !v && setOpen(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Shoe from {open && fmtDate(open.date)}</DialogTitle>
            <DialogDescription>{open?.decks ?? 6} decks · dealer hits soft 17 · DAS · late surrender</DialogDescription>
          </DialogHeader>
          {open && <ShoeSummary record={open} />}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Review;
