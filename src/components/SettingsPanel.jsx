import React, { useRef, useState } from 'react';
import { toast } from 'sonner';
import { Settings, Download, Upload, Trash2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { exportAll, importAll, save } from '@/utils/storage';
import { DEFAULT_SETTINGS } from '@/utils/settings';

const selectClass =
  'flex h-9 w-full rounded-md border border-input bg-transparent px-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring dark:bg-gray-900';

const Field = ({ id, label, hint, children }) => (
  <div className="space-y-1">
    <Label htmlFor={id}>{label}</Label>
    {children}
    {hint && <p className="text-xs text-gray-500 dark:text-gray-400">{hint}</p>}
  </div>
);

const Choice = ({ id, value, options, onChange }) => (
  <select id={id} className={selectClass} value={String(value)} onChange={(e) => onChange(e.target.value)}>
    {options.map(([v, label]) => (
      <option key={String(v)} value={String(v)}>
        {label}
      </option>
    ))}
  </select>
);

const Toggle = ({ id, label, hint, checked, onChange }) => (
  <div className="flex items-start justify-between gap-4">
    <Label htmlFor={id} className="leading-snug">
      {label}
      {hint && <span className="block text-xs font-normal text-gray-500 dark:text-gray-400">{hint}</span>}
    </Label>
    <Switch id={id} checked={checked} onCheckedChange={onChange} />
  </div>
);

const download = (name, text) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

/** Table, betting and training settings, plus backup of saved progress. */
const SettingsPanel = ({ settings, onChange }) => {
  const fileRef = useRef(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const set = (key, parse = (v) => v) => (v) => onChange({ [key]: parse(v) });
  const num = (key, min, max) => (e) => {
    const n = Number(e.target.value);
    if (Number.isFinite(n) && e.target.value !== '') onChange({ [key]: Math.min(max, Math.max(min, n)) });
  };

  const onImport = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      importAll(JSON.parse(await file.text()));
      toast.success('Backup imported');
    } catch (err) {
      toast.error(err.message || 'Could not read that file');
    }
  };

  return (
    <Card className="mt-8">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings className="h-5 w-5" />
          Settings
        </CardTitle>
        <CardDescription>
          Saved in this browser. Changing the shoe, seats or bankroll starts a fresh table. Strategy is for 4–8 decks, dealer
          hits soft 17, double after split, late surrender, blackjack pays 3:2.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
        <section className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Table</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field id="set-decks" label="Decks">
              <Choice
                id="set-decks"
                value={settings.numberOfDecks}
                options={[[4, '4'], [6, '6'], [8, '8']]}
                onChange={set('numberOfDecks', Number)}
              />
            </Field>
            <Field id="set-pen" label="Penetration" hint="Where the cut card goes (varies ±3%).">
              <Choice
                id="set-pen"
                value={settings.penetration}
                options={[0.65, 0.7, 0.75, 0.8, 0.85].map((p) => [p, `${Math.round(p * 100)}%`])}
                onChange={set('penetration', Number)}
              />
            </Field>
            <Field id="set-others" label="Other players" hint="More cards to count each round.">
              <Choice
                id="set-others"
                value={settings.otherPlayers}
                options={[0, 1, 2, 3, 4, 5].map((n) => [n, String(n)])}
                onChange={set('otherPlayers', Number)}
              />
            </Field>
            <Field id="set-shoes" label="Shoes per session" hint="Your plan for a real session.">
              <Choice
                id="set-shoes"
                value={settings.shoesPerSession}
                options={[1, 2, 3, 4, 5, 6].map((n) => [n, String(n)])}
                onChange={set('shoesPerSession', Number)}
              />
            </Field>
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Betting</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field id="set-min" label="Table minimum = 1 unit ($)">
              <Input id="set-min" type="number" min="1" key={settings.minBet}
                defaultValue={settings.minBet} onBlur={num('minBet', 1, 100000)} />
            </Field>
            <Field id="set-max" label="Table maximum ($)">
              <Input id="set-max" type="number" min="1" key={settings.maxBet}
                defaultValue={settings.maxBet} onBlur={num('maxBet', 1, 1000000)} />
            </Field>
            <Field id="set-bank" label="Training bankroll ($)">
              <Input
                id="set-bank"
                type="number"
                min="100"
                key={settings.startingBalance}
                defaultValue={settings.startingBalance}
                onBlur={num('startingBalance', 100, 10000000)}
              />
            </Field>
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Training</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field id="set-feedback" label="Feedback">
              <Choice
                id="set-feedback"
                value={settings.feedback}
                options={[
                  ['instant', 'Instant (coach mode)'],
                  ['shoe', 'End of shoe (casino mode)'],
                ]}
                onChange={set('feedback')}
              />
            </Field>
            <Field id="set-checks" label="Surprise count checks" hint="Plus one at every shoe end.">
              <Choice
                id="set-checks"
                value={settings.countCheckChance}
                options={[
                  [0, 'Off'],
                  [0.1, '10% of rounds'],
                  [0.25, '25% of rounds'],
                  [0.5, '50% of rounds'],
                  [1, 'Every round'],
                ]}
                onChange={set('countCheckChance', Number)}
              />
            </Field>
            <Field id="set-ready" label="Readiness: deck countdown limit (s)">
              <Input
                id="set-ready"
                type="number"
                min="10"
                max="120"
                key={settings.readyCountSecs}
                defaultValue={settings.readyCountSecs}
                onBlur={num('readyCountSecs', 10, 120)}
              />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-4 pt-2 md:grid-cols-2 lg:grid-cols-3">
            <Toggle
              id="set-show-counts"
              label="Show the real count at the table"
              checked={settings.showCounts}
              onChange={set('showCounts')}
            />
            <Toggle
              id="set-show-strategy"
              label="Show the right play before I act"
              hint="Off in casino mode."
              checked={settings.showStrategy}
              onChange={set('showStrategy')}
            />
            <Toggle
              id="set-deviations"
              label="Grade using the count"
              checked={settings.enableDeviations}
              onChange={set('enableDeviations')}
            />
            <Toggle
              id="set-ask-decks"
              label="Ask decks remaining in count checks"
              checked={settings.askDecks}
              onChange={set('askDecks')}
            />
            <Toggle
              id="set-tray"
              label="Deck marks on the discard tray"
              hint="Real trays don't have them: turn off once you can read the tray."
              checked={settings.trayMarkings}
              onChange={set('trayMarkings')}
            />
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Your data</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Shoes, drills, readiness checks and your journal live only in this browser. Clearing browser data erases them,
            so export a backup now and then.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() =>
                download(`blackjack-trainer-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(exportAll(), null, 2))
              }
            >
              <Download className="mr-2 h-4 w-4" /> Export backup
            </Button>
            <Button variant="outline" onClick={() => fileRef.current?.click()}>
              <Upload className="mr-2 h-4 w-4" /> Import backup
            </Button>
            <input ref={fileRef} type="file" accept="application/json" hidden onChange={onImport} />
            <Button variant="outline" onClick={() => setConfirmClear(true)}>
              <Trash2 className="mr-2 h-4 w-4" /> Clear training history
            </Button>
            <Button variant="ghost" onClick={() => onChange(DEFAULT_SETTINGS)}>
              Reset settings
            </Button>
          </div>
        </section>
      </CardContent>

      <Dialog open={confirmClear} onOpenChange={setConfirmClear}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clear training history?</DialogTitle>
            <DialogDescription>
              This deletes saved shoes, drills and readiness checks. Your journal and bankroll are kept.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmClear(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                ['shoes', 'drills', 'readiness'].forEach((k) => save(k, []));
                setConfirmClear(false);
                toast('Training history cleared');
              }}
            >
              Clear
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

export default SettingsPanel;
