import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import StrategyGrid, { StrategyLegend } from '@/components/StrategyGrid';
import { DEVIATIONS, RULES_LABEL, describeDeviation } from '@/utils/basicStrategy';
import { TABLE_TITLES } from '@/utils/drill';
import { Printer, MousePointerClick, CheckCircle } from 'lucide-react';

const ORDER_OF_OPERATIONS = [
  { title: 'Surrender?', description: 'Late surrender is only offered on your first two cards, so check it first.' },
  { title: 'Split?', description: 'Only with a pair. If the pairs chart says no, play the hand by its total.' },
  { title: 'Double?', description: 'Only on your first two cards. "Ds" means stand if you can\'t double; "D" means hit.' },
  { title: 'Hit or stand', description: 'Everything else comes down to the hard or soft total.' },
];

const TIPS = [
  'Always split Aces. Always split 8s, except surrender 8,8 against an Ace.',
  'Never split 5s or 10s.',
  'Double 11 against every upcard (dealer hits soft 17).',
  'Stand on hard 17 and up; hit hard 8 and below.',
  'Stand 12 against 4–6 and 13–16 against 2–6: the dealer busts often.',
  'Surrender 16 against 9, 10, A and 15 against 10, A.',
];

/** Reference charts generated from the same tables the trainer grades against. */
const StrategyCharts = ({ onPracticeHand }) => {
  const [selectedChart, setSelectedChart] = useState('basic');

  return (
    <Card>
      <CardHeader className="space-y-1">
        <CardTitle className="flex flex-wrap items-center justify-between gap-2">
          Strategy charts
          <Button variant="outline" size="sm" onClick={() => window.print()} className="print:hidden">
            <Printer className="mr-2 h-4 w-4" /> Print
          </Button>
        </CardTitle>
        <p className="text-sm text-gray-500 dark:text-gray-400">{RULES_LABEL}</p>
      </CardHeader>
      <CardContent className="px-3 sm:px-6">
        <Tabs value={selectedChart} onValueChange={setSelectedChart}>
          <TabsList className="mb-4 grid h-auto w-full grid-cols-3 print:hidden">
            <TabsTrigger value="basic" className="whitespace-normal py-1.5">Basic strategy</TabsTrigger>
            <TabsTrigger value="deviations" className="whitespace-normal py-1.5">Deviations</TabsTrigger>
            <TabsTrigger value="rules" className="whitespace-normal py-1.5">How to read</TabsTrigger>
          </TabsList>

          <TabsContent value="basic" className="space-y-6">
            <div className="space-y-3 rounded-lg bg-gray-50 p-4 dark:bg-gray-800">
              <StrategyLegend />
              {onPracticeHand && (
                <p className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300 print:hidden">
                  <MousePointerClick className="h-4 w-4" />
                  Click any cell to practice that hand in the drill.
                </p>
              )}
            </div>
            <div className="grid gap-8 xl:grid-cols-2">
              {['hard', 'soft', 'pair'].map((table) => (
                <section key={table} className={table === 'pair' ? 'xl:col-span-2 xl:max-w-[calc(50%-1rem)]' : ''}>
                  <h3 className="mb-2 font-semibold">
                    {TABLE_TITLES[table]}
                    <span className="ml-2 text-xs font-normal text-gray-500 dark:text-gray-400">your hand ↓ · dealer upcard →</span>
                  </h3>
                  <StrategyGrid table={table} caption={`${TABLE_TITLES[table]} basic strategy`} onCellClick={onPracticeHand} />
                </section>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="deviations" className="space-y-4">
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Hi-Lo index plays: change the basic strategy play when the true count (TC) crosses the index.
              These are the plays the Deviations trainer grades against. Where surrender is offered,
              surrendering 15 and 16 against a 10 still comes first.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full max-w-2xl text-sm">
                <thead>
                  <tr className="border-b text-left text-gray-500 dark:text-gray-400">
                    <th className="py-2 font-medium">Hand</th>
                    <th className="py-2 font-medium">Dealer</th>
                    <th className="py-2 font-medium">When</th>
                    <th className="py-2 font-medium">Play</th>
                  </tr>
                </thead>
                <tbody>
                  {DEVIATIONS.map((d) => {
                    const row = describeDeviation(d);
                    return (
                      <tr key={`${row.hand}-${row.upcard}`} className="border-b last:border-0">
                        <td className="py-2 font-medium">{row.hand}</td>
                        <td className="py-2">{row.upcard}</td>
                        <td className="py-2 font-mono">{row.when}</td>
                        <td className="py-2">{row.action}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </TabsContent>

          <TabsContent value="rules" className="grid gap-6 md:grid-cols-2">
            <section>
              <h3 className="mb-3 font-semibold">Order of decisions</h3>
              <ol className="space-y-3">
                {ORDER_OF_OPERATIONS.map((rule, idx) => (
                  <li key={rule.title} className="flex gap-3 rounded-lg bg-gray-50 p-3 dark:bg-gray-800">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-sm font-bold text-white">
                      {idx + 1}
                    </span>
                    <div>
                      <div className="font-medium">{rule.title}</div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{rule.description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
            <section>
              <h3 className="mb-3 font-semibold">Rules of thumb</h3>
              <ul className="space-y-2">
                {TIPS.map((tip) => (
                  <li key={tip} className="flex items-start gap-2 text-sm">
                    <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    {tip}
                  </li>
                ))}
              </ul>
            </section>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

export default StrategyCharts;
