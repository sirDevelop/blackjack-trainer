import React, { useEffect, useRef, useState } from 'react';
import { useBlackjackGame } from '@/hooks/useBlackjackGame';
import Hand from '@/components/Hand';
import GameControls from '@/components/GameControls';
import CountingDisplay from '@/components/CountingDisplay';
import DecisionCoach, { DecisionFeedback } from '@/components/DecisionCoach';
import BetSizingTrainer from '@/components/BetSizingTrainer';
import GameStats from '@/components/GameStats';
import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { GAME_STATES } from '@/utils/constants';
import { getBasicStrategyAction, getDeviationAction, formatCount } from '@/utils/basicStrategy';
import { ACTION_LABELS, gradeBet, gradeInsurance, gradePlay } from '@/utils/coach';
import { DEMO_ROUNDS } from '@/utils/demo';
import { Lightbulb, PlayCircle } from 'lucide-react';

const KEY_ACTIONS = { h: 'hit', s: 'stand', d: 'double', p: 'split', r: 'surrender' };

const GameSimulator = ({ settings, onSettingsChange, demo = false }) => {
  const game = useBlackjackGame(settings.numberOfDecks, settings.startingBalance, demo ? DEMO_ROUNDS : null);
  const [showCounts, setShowCounts] = useState(settings.showCounts || demo);
  const demoRound = demo ? DEMO_ROUNDS[game.scriptIndex] : null;
  const [log, setLog] = useState([]); // every graded decision this session
  const [roundLog, setRoundLog] = useState([]); // graded decisions this hand
  const tableRef = useRef(null);

  const useCount = settings.enableDeviations;
  const showHint = settings.showStrategy;
  const hand = game.playerHands[game.currentHandIndex] ?? [];
  const upcard = game.dealerHand[0];
  const allowed = {
    hit: true,
    stand: true,
    double: game.canDouble,
    split: game.canSplit,
    surrender: game.canSurrender,
  };

  const record = (grade) => {
    setLog((prev) => [...prev, grade]);
    setRoundLog((prev) => [...prev, grade]);
  };

  const handleBet = (amount) => {
    setRoundLog([]);
    if (useCount) record(gradeBet({ bet: amount, minBet: settings.minBet, maxBet: settings.maxBet, trueCount: game.trueCount }));
    game.placeBet(amount);
  };

  const handleInsurance = (take) => {
    record(gradeInsurance({ took: take, trueCount: game.trueCount, useCount }));
    game.decideInsurance(take);
  };

  // Grade the play against the hand *before* the action changes it.
  const handleAction = (action) => {
    if (game.gameState !== GAME_STATES.PLAYER_TURN || !allowed[action]) return;
    record(
      gradePlay({
        hand,
        upcard,
        action,
        trueCount: game.trueCount,
        useCount,
        canDouble: game.canDouble,
        canSurrender: game.canSurrender,
        canSplit: game.canSplit,
      }),
    );
    game[action]();
  };

  const handleNewRound = () => {
    setRoundLog([]);
    game.newRound();
  };

  // Keyboard: H/S/D/P/R to play, Y/N for insurance, Enter for next hand.
  const handlers = useRef();
  handlers.current = { handleAction, handleInsurance, handleNewRound, state: game.gameState };
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (!tableRef.current?.offsetParent) return; // tab not visible
      const { state, ...h } = handlers.current;
      const key = e.key.toLowerCase();
      if (state === GAME_STATES.PLAYER_TURN && KEY_ACTIONS[key]) {
        e.preventDefault();
        h.handleAction(KEY_ACTIONS[key]);
      } else if (state === GAME_STATES.INSURANCE && (key === 'y' || key === 'n')) {
        e.preventDefault();
        h.handleInsurance(key === 'y');
      } else if (state === GAME_STATES.GAME_OVER && e.key === 'Enter') {
        e.preventDefault();
        h.handleNewRound();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const hint =
    showHint && game.gameState === GAME_STATES.PLAYER_TURN && hand.length >= 2 && upcard
      ? useCount
        ? getDeviationAction(hand, upcard, game.trueCount, {
            canDouble: game.canDouble,
            canSurrender: game.canSurrender,
            canSplit: game.canSplit,
          })
        : getBasicStrategyAction(hand, upcard, game.canDouble, game.canSurrender, game.canSplit)
      : null;
  const insuranceHint =
    showHint && game.gameState === GAME_STATES.INSURANCE
      ? useCount && game.trueCount >= 3 ? 'Take insurance' : 'No insurance'
      : null;

  const statusTone =
    game.gameState === GAME_STATES.GAME_OVER
      ? game.message.includes('win') ? 'text-emerald-700 dark:text-emerald-400'
        : game.message.includes('lose') ? 'text-red-700 dark:text-red-400' : 'text-gray-700 dark:text-gray-200'
      : 'text-gray-600 dark:text-gray-300';

  const s = game.session;
  const stats = {
    handsPlayed: s.hands,
    handsWon: s.won,
    handsLost: s.lost,
    handsPushed: s.pushed,
    totalBet: s.totalBet,
    correctStrategies: log.filter((g) => g.kind === 'play' && g.correct).length,
    incorrectStrategies: log.filter((g) => g.kind === 'play' && !g.correct).length,
    correctDeviations: log.filter((g) => (g.deviation || g.kind === 'insurance') && g.correct).length,
    incorrectDeviations: log.filter((g) => (g.deviation || g.kind === 'insurance') && !g.correct).length,
    startingBalance: s.startingBalance,
    currentBalance: game.balance,
    highestBalance: s.highestBalance,
    lowestBalance: s.lowestBalance,
  };

  const currentBet = game.bets.reduce((sum, b) => sum + b, 0) + game.insuranceBet;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-4 sm:p-6" ref={tableRef}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold sm:text-2xl">Blackjack table</h2>
              <dl className="flex gap-4 text-sm tabular-nums">
                <div>
                  <dt className="inline text-gray-500 dark:text-gray-400">Balance </dt>
                  <dd className="inline font-semibold">${game.balance}</dd>
                </div>
                <div>
                  <dt className="inline text-gray-500 dark:text-gray-400">In play </dt>
                  <dd className="inline font-semibold">${currentBet}</dd>
                </div>
              </dl>
            </div>

            {demoRound && (
              <section
                aria-label="Demo guide"
                className="mb-4 rounded-lg border border-violet-200 bg-violet-50 p-3 text-sm text-violet-950 dark:border-violet-900 dark:bg-violet-950/40 dark:text-violet-100"
              >
                <div className="mb-1.5 flex items-center gap-2 font-semibold">
                  <PlayCircle className="h-4 w-4" />
                  Demo hand {game.scriptIndex + 1} of {DEMO_ROUNDS.length}: {demoRound.title}
                </div>
                <ol className="list-decimal space-y-0.5 pl-5">
                  {demoRound.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
                <p className="mt-1.5 text-xs text-violet-700 dark:text-violet-300">
                  True count right now: <strong>{formatCount(game.trueCount)}</strong>
                </p>
              </section>
            )}

            <Separator className="mb-2" />

            <div className="space-y-3">
              <Hand cards={game.dealerHand} title="Dealer" />

              <p role="status" aria-live="polite" className={`min-h-6 text-center text-sm font-medium ${statusTone}`}>
                {game.message}
              </p>

              <Separator />

              <div className={game.playerHands.length > 1 ? 'grid gap-2 sm:grid-cols-2' : ''}>
                {game.playerHands.map((h, index) => (
                  <Hand
                    key={index}
                    cards={h}
                    title={game.playerHands.length > 1 ? `Hand ${index + 1} · $${game.bets[index]}` : 'You'}
                    isActive={game.gameState === GAME_STATES.PLAYER_TURN && index === game.currentHandIndex}
                    result={game.results[index]}
                  />
                ))}
              </div>

              {(hint || insuranceHint) && (
                <p className="flex items-center gap-2 rounded-md bg-blue-50 px-3 py-2 text-sm text-blue-900 dark:bg-blue-950 dark:text-blue-100">
                  <Lightbulb className="h-4 w-4 shrink-0" />
                  Coach suggests: <strong>{hint ? ACTION_LABELS[hint] : insuranceHint}</strong>
                  {useCount && <span className="text-blue-700 dark:text-blue-300">(true count {formatCount(game.trueCount)})</span>}
                </p>
              )}

              <GameControls
                gameState={game.gameState}
                balance={game.balance}
                currentBet={game.bets[0]}
                onBet={handleBet}
                onAction={handleAction}
                onInsurance={handleInsurance}
                onNewRound={handleNewRound}
                allowed={allowed}
                minBet={settings.minBet}
                maxBet={settings.maxBet}
              />

              {roundLog.length > 0 && (
                <section aria-label="How you played this hand" className="space-y-2 pt-1">
                  <h3 className="text-sm font-medium text-gray-600 dark:text-gray-300">This hand</h3>
                  <ol className="space-y-2">
                    {[...roundLog].reverse().map((g, i) => (
                      <li key={roundLog.length - i}>
                        <DecisionFeedback grade={g} />
                      </li>
                    ))}
                  </ol>
                </section>
              )}
            </div>
          </Card>

          <CountingDisplay
            runningCount={game.runningCount}
            trueCount={game.trueCount}
            decksRemaining={game.decksRemaining}
            showCounts={showCounts}
            onToggleCounts={() => setShowCounts((v) => !v)}
          />
        </div>

        <div className="space-y-6">
          <DecisionCoach
            log={log}
            useCount={useCount}
            showHint={showHint}
            onUseCountChange={(v) => onSettingsChange?.({ enableDeviations: v })}
            onShowHintChange={(v) => onSettingsChange?.({ showStrategy: v })}
          />

          <BetSizingTrainer
            trueCount={game.trueCount}
            balance={game.balance}
            minBet={settings.minBet}
            maxBet={settings.maxBet}
            unitSize={settings.minBet}
          />
        </div>
      </div>

      <GameStats stats={stats} />
    </div>
  );
};

export default GameSimulator;
