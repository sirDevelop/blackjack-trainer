import React from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { DEVIATIONS, INSURANCE_INDEX, describeDeviation, formatCount } from '@/utils/basicStrategy';
import { BET_RAMP } from '@/utils/gameLogic';
import { money } from '@/utils/format';

const th = 'px-2 py-1.5 text-left font-medium text-gray-600 dark:text-gray-300';
const td = 'px-2 py-1.5';

const HILO = [
  { value: '+1', cards: '2 3 4 5 6', note: 'Low cards: good for the dealer', tone: 'text-emerald-700 dark:text-emerald-400' },
  { value: '0', cards: '7 8 9', note: 'Neutral: ignore', tone: '' },
  { value: '−1', cards: '10 J Q K A', note: 'High cards: good for you', tone: 'text-red-700 dark:text-red-400' },
];

const EXAMPLES = [
  [6, 3],
  [5, 2.5],
  [-3, 2],
  [7, 1.5],
];

/** Quick reference for counting, true count, bet ramp and index plays. Opens with "?". */
const CheatSheet = ({ open, onOpenChange, settings, onOpenCharts }) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Cheat sheet</DialogTitle>
        <DialogDescription>Press ? anywhere to open this. Opening it mid-shoe is noted in that shoe's review.</DialogDescription>
      </DialogHeader>
      <Tabs defaultValue="count">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="count">Running count</TabsTrigger>
          <TabsTrigger value="tc">True count & bet</TabsTrigger>
          <TabsTrigger value="index">Count plays</TabsTrigger>
        </TabsList>

        <TabsContent value="count" className="space-y-4 text-sm">
          <div className="grid grid-cols-3 gap-2 text-center">
            {HILO.map((h) => (
              <div key={h.value} className="rounded-lg border p-3 dark:border-gray-700">
                <div className={`text-2xl font-bold ${h.tone}`}>{h.value}</div>
                <div className="font-medium">{h.cards}</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">{h.note}</div>
              </div>
            ))}
          </div>
          <ol className="list-decimal space-y-1 pl-5">
            <li>After the shuffle the count is 0. The burn card isn't seen, so don't count it.</li>
            <li>Count every card you see: yours, other players', the dealer's upcard, and the hole card once it's flipped.</li>
            <li>Keep it going across hands until the next shuffle.</li>
          </ol>
          <p>
            <strong>Example:</strong> 5, K, 3, 9, A, 6 → +1 −1 +1 0 −1 +1 = <strong>+1</strong>
          </p>
          <ul className="list-disc space-y-1 pl-5 text-gray-700 dark:text-gray-300">
            <li>Cancel pairs: a low and a high card together are 0, so skip them (5+K, 3+A).</li>
            <li>A full deck adds up to 0. Counting down a deck and landing on 0 means you're accurate.</li>
          </ul>
        </TabsContent>

        <TabsContent value="tc" className="space-y-4 text-sm">
          <p className="rounded-md bg-gray-100 p-3 text-center font-semibold dark:bg-gray-800">
            True count = running count ÷ decks remaining
          </p>
          <p>
            Estimate decks played from the discard tray to the nearest half deck; decks remaining = {settings.numberOfDecks} −
            decks played (never below ½). Round the result; flooring or truncating is fine too, as long as you're consistent.
          </p>
          <table className="w-full tabular-nums">
            <thead>
              <tr className="border-b dark:border-gray-700">
                <th className={th}>Running count</th>
                <th className={th}>Decks left</th>
                <th className={th}>True count</th>
              </tr>
            </thead>
            <tbody>
              {EXAMPLES.map(([rc, d]) => (
                <tr key={`${rc}/${d}`} className="border-b last:border-0 dark:border-gray-800">
                  <td className={td}>{formatCount(rc)}</td>
                  <td className={td}>{d}</td>
                  <td className={td}>
                    {(rc / d).toFixed(2)} → <strong>{formatCount(Math.round(rc / d) + 0)}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <h4 className="font-semibold">Bet ramp (1 unit = {money(settings.minBet)})</h4>
          <table className="w-full tabular-nums">
            <tbody>
              {BET_RAMP.map((r) => (
                <tr key={r.label} className="border-b last:border-0 dark:border-gray-800">
                  <td className={td}>{r.label}</td>
                  <td className={td}>{r.units} unit{r.units > 1 ? 's' : ''}</td>
                  <td className={td}>
                    <strong>{money(Math.min(settings.maxBet, r.units * settings.minBet))}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>Bet by the true count, never the running count. Take insurance only at TC +{INSURANCE_INDEX} or higher.</p>
        </TabsContent>

        <TabsContent value="index" className="space-y-3 text-sm">
          <p className="text-gray-600 dark:text-gray-400">
            Hi-Lo Illustrious 18 and Fab 4 surrenders for this game (dealer hits soft 17). These are the spots where the true
            count overrides basic strategy.
          </p>
          <table className="w-full">
            <thead>
              <tr className="border-b dark:border-gray-700">
                <th className={th}>Hand</th>
                <th className={th}>Dealer</th>
                <th className={th}>Play</th>
                <th className={th}>When</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b dark:border-gray-800">
                <td className={td}>Any</td>
                <td className={td}>A</td>
                <td className={td}>Insurance</td>
                <td className={td}>TC ≥ +{INSURANCE_INDEX}</td>
              </tr>
              {DEVIATIONS.map((d) => {
                const r = describeDeviation(d);
                return (
                  <tr key={`${r.hand}-${r.upcard}-${r.action}`} className="border-b last:border-0 dark:border-gray-800">
                    <td className={td}>{r.hand}</td>
                    <td className={td}>{r.upcard}</td>
                    <td className={td}>{r.action}</td>
                    <td className={`${td} tabular-nums`}>{r.when}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <Button variant="outline" size="sm" onClick={onOpenCharts}>
            Full basic strategy charts
          </Button>
        </TabsContent>
      </Tabs>
    </DialogContent>
  </Dialog>
);

export default CheatSheet;
