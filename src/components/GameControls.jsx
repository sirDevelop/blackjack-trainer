import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { GAME_STATES } from '@/utils/constants';

const Kbd = ({ children }) => (
  <kbd className="ml-2 hidden rounded border border-current px-1.5 text-[10px] opacity-60 sm:inline">{children}</kbd>
);

const PLAY_BUTTONS = [
  { id: 'hit', label: 'Hit', key: 'H' },
  { id: 'stand', label: 'Stand', key: 'S' },
  { id: 'double', label: 'Double', key: 'D' },
  { id: 'split', label: 'Split', key: 'P' },
  { id: 'surrender', label: 'Surrender', key: 'R' },
];

const GameControls = ({
  gameState,
  balance,
  currentBet,
  onBet,
  onAction,
  onInsurance,
  onNewRound,
  allowed,
  minBet = 10,
  maxBet = 1000,
}) => {
  const [betInput, setBetInput] = useState(String(minBet));
  const maxAllowed = Math.min(maxBet, balance);
  const bet = Number(betInput);
  const betError =
    !Number.isFinite(bet) || bet < minBet
      ? `Minimum bet is $${minBet}`
      : bet > maxAllowed
        ? `Maximum bet is $${maxAllowed}`
        : null;

  if (gameState === GAME_STATES.BETTING) {
    if (balance < minBet) {
      return (
        <p className="rounded-lg bg-gray-50 p-4 text-sm text-gray-600 dark:bg-gray-800 dark:text-gray-300">
          You don't have enough left for the minimum bet. Reload the page to start a new session.
        </p>
      );
    }
    return (
      <form
        className="space-y-3 rounded-lg border border-gray-200 p-4 dark:border-gray-700"
        onSubmit={(e) => {
          e.preventDefault();
          if (!betError) onBet(bet);
        }}
      >
        <Label htmlFor="bet-amount">Your bet</Label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
            <Input
              id="bet-amount"
              type="number"
              inputMode="numeric"
              value={betInput}
              onChange={(e) => setBetInput(e.target.value)}
              min={minBet}
              max={maxAllowed}
              className="pl-7"
              aria-invalid={Boolean(betError)}
              aria-describedby="bet-error"
            />
          </div>
          <Button type="submit" disabled={Boolean(betError)} className="px-8">
            Deal <Kbd>Enter</Kbd>
          </Button>
        </div>
        <p id="bet-error" className="min-h-5 text-sm text-red-600" aria-live="polite">{betError}</p>
        <div className="flex flex-wrap gap-2">
          {[1, 2, 5, 10].map((m) => (
            <Button
              key={m}
              type="button"
              variant="outline"
              size="sm"
              disabled={minBet * m > maxAllowed}
              onClick={() => setBetInput(String(minBet * m))}
            >
              ${minBet * m}
            </Button>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={() => setBetInput(String(maxAllowed))}>
            Max (${maxAllowed})
          </Button>
        </div>
      </form>
    );
  }

  if (gameState === GAME_STATES.INSURANCE) {
    const cost = currentBet / 2;
    return (
      <div className="space-y-3 rounded-lg border border-amber-300 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/40">
        <p className="text-sm font-medium">
          The dealer shows an Ace. Take insurance for ${cost}? It pays 2:1 if the dealer has blackjack.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => onInsurance(true)} disabled={cost > balance}>
            Take insurance <Kbd>Y</Kbd>
          </Button>
          <Button variant="outline" onClick={() => onInsurance(false)}>
            No insurance <Kbd>N</Kbd>
          </Button>
        </div>
      </div>
    );
  }

  if (gameState === GAME_STATES.PLAYER_TURN) {
    return (
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {PLAY_BUTTONS.map((b) => {
          const enabled = allowed[b.id];
          return (
            <Button
              key={b.id}
              size="lg"
              variant={b.id === 'surrender' ? 'outline' : 'default'}
              disabled={!enabled}
              title={enabled ? `${b.label} (${b.key})` : `${b.label} isn't available on this hand`}
              onClick={() => onAction(b.id)}
              className={b.id === 'surrender' ? 'col-span-2 sm:col-span-1' : ''}
            >
              {b.label} <Kbd>{b.key}</Kbd>
            </Button>
          );
        })}
      </div>
    );
  }

  if (gameState === GAME_STATES.GAME_OVER) {
    return (
      <Button onClick={onNewRound} size="lg" className="w-full">
        Next hand <Kbd>Enter</Kbd>
      </Button>
    );
  }

  // Dealing / dealer's turn: keep the layout steady while cards come out.
  return (
    <Button size="lg" className="w-full" disabled>
      Dealer is playing…
    </Button>
  );
};

export default GameControls;
