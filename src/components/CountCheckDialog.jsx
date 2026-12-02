import React, { useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import DiscardTray from '@/components/DiscardTray';
import { formatCount } from '@/utils/basicStrategy';
import { gradeCountCheck } from '@/utils/shoeRecord';

const num = (v) => (v.trim() === '' ? null : Number(v));

const Line = ({ ok, label, you, actual }) => (
  <div className="flex items-start gap-2 text-sm">
    {ok ? (
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-label="right" />
    ) : (
      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-label="wrong" />
    )}
    <span>
      <strong>{label}</strong> you said {you ?? '—'}, actual {actual}
    </span>
  </div>
);

/**
 * Surprise count check between hands (and at every shoe end): asks the
 * running count, decks remaining from the tray, and the true count.
 * Mount it with a `key` per check so the inputs start empty.
 */
const CountCheckDialog = ({ check, askDecks, markings, onDone }) => {
  const [rc, setRc] = useState('');
  const [decks, setDecks] = useState('');
  const [tc, setTc] = useState('');
  const [result, setResult] = useState(null);

  if (!check) return null;

  const submit = (e) => {
    e.preventDefault();
    if (result) {
      onDone(result);
      return;
    }
    setResult(
      gradeCountCheck({
        answers: { rc: num(rc), decks: num(decks), tc: num(tc) },
        runningCount: check.runningCount,
        cardsRemaining: check.cardsRemaining,
        tableTrueCount: check.trueCount,
        final: check.final,
        askDecks,
      }),
    );
  };

  return (
    <Dialog open onOpenChange={() => {}}>
      <DialogContent className="max-w-xl [&>button:last-child]:hidden" onEscapeKeyDown={(e) => e.preventDefault()} onPointerDownOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{check.final
              ? check.demo
                ? 'End of the demo shoe: final count'
                : 'Cut card: final count for this shoe'
              : 'Surprise count check'}</DialogTitle>
          <DialogDescription>
            No peeking. Estimate decks from the tray: it holds the whole {Math.round(check.totalCards / 52)}-deck shoe.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-5 sm:grid-cols-[auto_1fr]">
          <DiscardTray discarded={check.discards} totalCards={check.totalCards} markings={markings} height={190} className="mx-auto" />
          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="cc-rc">Running count</Label>
              <Input id="cc-rc" type="number" step="1" inputMode="numeric" autoFocus value={rc} disabled={!!result} onChange={(e) => setRc(e.target.value)} />
            </div>
            {askDecks && (
              <div className="space-y-1">
                <Label htmlFor="cc-dk">Decks remaining</Label>
                <Input id="cc-dk" type="number" step="0.5" min="0.5" inputMode="decimal" value={decks} disabled={!!result} onChange={(e) => setDecks(e.target.value)} />
              </div>
            )}
            <div className="space-y-1">
              <Label htmlFor="cc-tc">True count</Label>
              <Input id="cc-tc" type="number" step="1" inputMode="numeric" value={tc} disabled={!!result} onChange={(e) => setTc(e.target.value)} />
            </div>
            {result && (
              <div className="space-y-1.5 rounded-md border p-3 dark:border-gray-700">
                <Line ok={result.rcOk} label="Running count:" you={result.rc} actual={formatCount(result.actualRc)} />
                {result.decksOk != null && (
                  <Line
                    ok={result.decksOk}
                    label="Decks remaining:"
                    you={result.decks}
                    actual={`${result.exactDecks.toFixed(2)} (≈ ${result.actualDecks})`}
                  />
                )}
                <Line
                  ok={result.tcOk}
                  label="True count:"
                  you={result.tc}
                  actual={`${formatCount(result.actualTc)} (${result.actualRc} ÷ ${result.actualDecks})`}
                />
              </div>
            )}
            <Button type="submit" className="w-full">
              {result ? 'Continue' : 'Check'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CountCheckDialog;
