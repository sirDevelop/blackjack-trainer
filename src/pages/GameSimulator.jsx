import React, { useEffect, useRef, useState } from 'react';
import { useBlackjackGame } from '@/hooks/useBlackjackGame';
import Hand from '@/components/Hand';
import GameControls from '@/components/GameControls';
import CountingDisplay from '@/components/CountingDisplay';
import DecisionCoach, { DecisionFeedback } from '@/components/DecisionCoach';
import BetSizingTrainer from '@/components/BetSizingTrainer';
import GameStats from '@/components/GameStats';
import DiscardTray from '@/components/DiscardTray';
import PlayingCard from '@/components/PlayingCard';
import CountCheckDialog from '@/components/CountCheckDialog';
import ShoeSummary from '@/components/ShoeSummary';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { GAME_STATES } from '@/utils/constants';
import { getBasicStrategyAction, getDeviationAction, formatCount } from '@/utils/basicStrategy';
import { ACTION_LABELS, gradeBet, gradeInsurance, gradePlay } from '@/utils/coach';
import { DEMO_ROUNDS } from '@/utils/demo';
import { compactGrade } from '@/utils/shoeRecord';
import { push } from '@/utils/storage';
import { calculateHandValue } from '@/utils/basicStrategy';
import { EyeOff, Lightbulb, PlayCircle } from 'lucide-react';

const KEY_ACTIONS = { h: 'hit', s: 'stand', d: 'double', p: 'split', r: 'surrender' };

const freshShoe = (balance, peeking) => ({
  grades: [],
  checks: [],
  rounds: 0,
  startBalance: balance,
  peeks: peeking ? 1 : 0,
  cheatSheet: 0,
});

const RESULT_TEXT = { win: 'Win', blackjack: 'Blackjack', lose: 'Lose', bust: 'Bust', push: 'Push' };

/** Another player's seat: small cards, total and result. */
const OtherSeat = ({ seat, cards, result }) => {
  const { value, soft } = calculateHandValue(cards);
  return (
    <div className="min-w-0 rounded-md border border-gray-200 p-2 dark:border-gray-700">
      <div className="mb-1 flex items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
        <span>Player {seat}</span>
        {cards.length > 0 && (
          <span className="tabular-nums">
            {soft && value <= 21 ? `soft ${value}` : value}
            {result && ` · ${RESULT_TEXT[result]}`}
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-1">
        {cards.length ? cards.map((c, i) => <PlayingCard key={i} card={c} size="sm" />) : <div className="h-14" />}
      </div>
    </div>
  );
};

// casinoDemo: the demo hands again, with no hints or feedback until the shoe review.
const GameSimulator = ({ settings, onSettingsChange, demo = false, casinoDemo = false }) => {
  const game = useBlackjackGame(settings.numberOfDecks, settings.startingBalance, demo ? DEMO_ROUNDS : null, {
    penetration: settings.penetration,
    otherPlayers: settings.otherPlayers,
  });
  const [showCounts, setShowCounts] = useState(settings.showCounts || demo);
  // Casino mode: no feedback or hints until the shoe is over.
  const casino = demo ? casinoDemo : settings.feedback === 'shoe';
  const shoe = useRef(null);
  if (!shoe.current) shoe.current = freshShoe(settings.startingBalance, settings.showCounts);
  const [shoeNumber, setShoeNumber] = useState(1);
  const [check, setCheck] = useState(null); // pending count check
  const [shoeReview, setShoeReview] = useState(null); // finished shoe record
  const demoRound = demo ? DEMO_ROUNDS[game.scriptIndex] : null;
  const [log, setLog] = useState([]); // every graded decision this session
  const [roundLog, setRoundLog] = useState([]); // graded decisions this hand
  const tableRef = useRef(null);

  const useCount = settings.enableDeviations;
  const showHint = settings.showStrategy && !casino;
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
    shoe.current.grades.push(compactGrade(grade));
  };

  const endShoe = (partial = false) => {
    const s = shoe.current;
    const rec = {
      id: Date.now(),
      date: new Date().toISOString(),
      shoe: shoeNumber,
      partial,
      decks: settings.numberOfDecks,
      rounds: s.rounds,
      net: game.balance - s.startBalance,
      grades: s.grades,
      checks: s.checks,
      peeks: s.peeks,
      cheatSheet: s.cheatSheet,
    };
    if (rec.rounds > 0) push('shoes', rec, 300); // demo mode saves to its own sample history
    setShoeReview(rec);
  };

  const nextShoe = () => {
    game.shuffle();
    shoe.current = freshShoe(game.balance, showCounts);
    setShoeNumber((n) => n + 1);
    setShoeReview(null);
    setLog([]);
    setRoundLog([]);
  };

  const onCheckDone = (result) => {
    shoe.current.checks.push(result);
    setCheck(null);
    if (result.final) endShoe();
  };

  const toggleCounts = () => {
    if (!showCounts) shoe.current.peeks += 1;
    setShowCounts((v) => !v);
  };

  // Opening the cheat sheet mid-shoe is fine while learning, but it's noted in the review.
  useEffect(() => {
    const onCheatSheet = () => {
      if (tableRef.current?.offsetParent) shoe.current.cheatSheet += 1;
    };
    window.addEventListener('bjt-cheatsheet', onCheatSheet);
    return () => window.removeEventListener('bjt-cheatsheet', onCheatSheet);
  }, []);

  const handleBet = (amount) => {
    setRoundLog([]);
    shoe.current.rounds += 1;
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
    // In the demo, hand 1 is followed by a count check and the cut card comes
    // out after the last set-up hand, so the whole loop shows in three hands.
    const demoHand = demo ? game.scriptIndex : null;
    if (demo && (demoHand == null || demoHand >= DEMO_ROUNDS.length)) {
      game.newRound();
      return;
    }
    const { shoeOver: realShoeOver } = game.newRound();
    const shoeOver = demo ? demoHand === DEMO_ROUNDS.length - 1 : realShoeOver;
    const snapshot = {
      runningCount: game.runningCount,
      cardsRemaining: game.cardsRemaining,
      totalCards: game.totalCards,
      discards: game.totalCards - game.cardsRemaining,
      trueCount: game.trueCount,
      id: Date.now(),
      demo,
    };
    if (shoeOver) setCheck({ ...snapshot, final: true });
    else if (demo ? demoHand === 0 : Math.random() < settings.countCheckChance) setCheck({ ...snapshot, final: false });
  };

  // Keyboard: H/S/D/P/R to play, Y/N for insurance, Enter for next hand.
  const handlers = useRef();
  handlers.current = { handleAction, handleInsurance, handleNewRound, state: game.gameState, blocked: !!(check || shoeReview) };
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (!tableRef.current?.offsetParent) return; // tab not visible
      const { state, blocked, ...h } = handlers.current;
      if (blocked) return;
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
              <div>
                <h2 className="text-xl font-bold sm:text-2xl">Blackjack table</h2>
                {!demo && (
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Shoe {shoeNumber}
                    {settings.shoesPerSession ? ` of ${settings.shoesPerSession} planned` : ''} · round {shoe.current.rounds}
                    {settings.otherPlayers > 0 && ` · ${settings.otherPlayers} other player${settings.otherPlayers > 1 ? 's' : ''}`}
                    {casino && ' · casino mode'}
                  </p>
                )}
              </div>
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
                {casino ? (
                  <p>
                    Casino mode: no steps, hints or feedback. The count is shown, so play each hand and bet from it.
                    You'll see how you did when the demo shoe ends after hand {DEMO_ROUNDS.length}.
                  </p>
                ) : (
                  <ol className="list-decimal space-y-0.5 pl-5">
                    {demoRound.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                )}
                <p className="mt-1.5 text-xs text-violet-700 dark:text-violet-300">
                  True count right now: <strong>{formatCount(game.trueCount)}</strong>
                </p>
              </section>
            )}

            <Separator className="mb-2" />

            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <Hand cards={game.dealerHand} title="Dealer" />
                </div>
                {(
                  <figure className="flex shrink-0 flex-col items-center gap-1 pt-2">
                    <DiscardTray
                      discarded={game.discards}
                      totalCards={game.totalCards}
                      markings={settings.trayMarkings}
                      height={120}
                    />
                    <figcaption className="text-[11px] text-gray-500 dark:text-gray-400">Discards</figcaption>
                  </figure>
                )}
              </div>

              <p role="status" aria-live="polite" className={`min-h-6 text-center text-sm font-medium ${statusTone}`}>
                {game.message}
              </p>

              <Separator />

              {game.others.length > 0 && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {game.others.map((cards, i) => (
                    <OtherSeat key={i} seat={i + 2} cards={cards} result={game.othersResults[i]} />
                  ))}
                </div>
              )}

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

              {game.gameState === GAME_STATES.BETTING && !demo && shoe.current.rounds > 0 && (
                <div className="flex justify-end">
                  <Button variant="ghost" size="sm" onClick={() => endShoe(true)}>
                    End shoe and review
                  </Button>
                </div>
              )}

              {!casino && roundLog.length > 0 && (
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
            onToggleCounts={toggleCounts}
          />
        </div>

        <div className="space-y-6">
          {casino ? (
            <Card>
              <CardContent className="space-y-2 pt-6 text-sm text-gray-600 dark:text-gray-300">
                <h3 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-white">
                  <EyeOff className="h-5 w-5" /> Casino mode
                </h3>
                <p>
                  No hints or feedback until the cut card comes out, like a real table. Every decision is still graded,
                  and you'll see the full review at the end of the shoe.
                </p>
                <p>{demo ? 'Use "Back to coach mode" in the tour bar to switch back.' : 'Switch back to coach mode in Settings.'}</p>
              </CardContent>
            </Card>
          ) : (
          <DecisionCoach
            log={log}
            useCount={useCount}
            showHint={showHint}
            onUseCountChange={(v) => onSettingsChange?.({ enableDeviations: v })}
            onShowHintChange={(v) => onSettingsChange?.({ showStrategy: v })}
          />
          )}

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

      <CountCheckDialog
        key={check?.id}
        check={check}
        askDecks={settings.askDecks}
        markings={settings.trayMarkings}
        onDone={onCheckDone}
      />

      <Dialog open={!!shoeReview} onOpenChange={(open) => !open && nextShoe()}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Shoe {shoeReview?.shoe} review</DialogTitle>
            <DialogDescription>
              Judge yourself on these numbers, not the result: a few shoes of results is almost all variance.
            </DialogDescription>
          </DialogHeader>
          {shoeReview && <ShoeSummary record={shoeReview} />}
          {shoeReview && settings.shoesPerSession > 0 && shoeReview.shoe >= settings.shoesPerSession && (
            <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
              ! That's {shoeReview.shoe} shoes, your planned session length. At a real table, this is where you color up
              and leave, win or lose.
            </p>
          )}
          <Button onClick={nextShoe} autoFocus>
            Shuffle and start shoe {(shoeReview?.shoe ?? 0) + 1}
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default GameSimulator;
