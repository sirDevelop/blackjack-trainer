import React, { useState } from 'react';
import { useBlackjackGame } from '@/hooks/useBlackjackGame';
import Hand from '@/components/Hand';
import GameControls from '@/components/GameControls';
import CountingDisplay from '@/components/CountingDisplay';
import BasicStrategyHelper from '@/components/BasicStrategyHelper';
import DeviationTrainer from '@/components/DeviationTrainer';
import BetSizingTrainer from '@/components/BetSizingTrainer';
import GameStats from '@/components/GameStats';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { DollarSign, Hash } from 'lucide-react';

const GameSimulator = ({ settings }) => {
  const game = useBlackjackGame(settings.numberOfDecks);
  const [showCounts, setShowCounts] = useState(settings.showCounts);
  const [lastAction, setLastAction] = useState(null);
  const [stats, setStats] = useState({
    handsPlayed: 0,
    handsWon: 0,
    handsLost: 0,
    handsPushed: 0,
    totalBet: 0,
    totalWinnings: 0,
    correctStrategies: 0,
    incorrectStrategies: 0,
    correctDeviations: 0,
    incorrectDeviations: 0,
    startingBalance: settings.startingBalance,
    currentBalance: settings.startingBalance,
    highestBalance: settings.startingBalance,
    lowestBalance: settings.startingBalance
  });

  const handleAction = (action) => {
    setLastAction(action);
    switch (action) {
      case 'hit':
        game.hit();
        break;
      case 'stand':
        game.stand();
        break;
      case 'double':
        game.double();
        break;
      case 'split':
        game.split();
        break;
      case 'surrender':
        game.surrender();
        break;
      case 'insurance':
        game.insurance();
        break;
      default:
        break;
    }
  };

  const handleStrategyFeedback = (isCorrect) => {
    setStats(prev => ({
      ...prev,
      correctStrategies: prev.correctStrategies + (isCorrect ? 1 : 0),
      incorrectStrategies: prev.incorrectStrategies + (isCorrect ? 0 : 1)
    }));
  };

  const handleDeviationFeedback = (isCorrect) => {
    setStats(prev => ({
      ...prev,
      correctDeviations: prev.correctDeviations + (isCorrect ? 1 : 0),
      incorrectDeviations: prev.incorrectDeviations + (isCorrect ? 0 : 1)
    }));
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold">Blackjack Table</h2>
              <div className="flex gap-2">
                <Badge variant="outline" className="flex items-center gap-1">
                  <DollarSign className="w-3 h-3" />
                  {game.balance}
                </Badge>
                <Badge variant="outline" className="flex items-center gap-1">
                  <Hash className="w-3 h-3" />
                  Bet: {game.bets[0] || 0}
                </Badge>
              </div>
            </div>

            <Separator className="mb-4" />

            <div className="space-y-4">
              <Hand
                cards={game.dealerHand}
                title="Dealer"
                result={game.results[0]}
              />

              {game.message && (
                <div className="text-center py-2">
                  <Badge variant="secondary" className="text-lg px-4 py-1">
                    {game.message}
                  </Badge>
                </div>
              )}

              <Separator />

              {game.playerHands.map((hand, index) => (
                <Hand
                  key={index}
                  cards={hand}
                  title={`Player${game.playerHands.length > 1 ? ` Hand ${index + 1}` : ''}`}
                  isActive={index === game.currentHandIndex}
                  result={game.results[index]}
                />
              ))}

              <GameControls
                gameState={game.gameState}
                balance={game.balance}
                onBet={game.placeBet}
                onHit={() => handleAction('hit')}
                onStand={() => handleAction('stand')}
                onDouble={() => handleAction('double')}
                onSplit={() => handleAction('split')}
                onSurrender={() => handleAction('surrender')}
                onInsurance={() => handleAction('insurance')}
                onNewRound={game.newRound}
                canDouble={game.canDouble}
                canSplit={game.canSplit}
                canSurrender={game.canSurrender}
                canInsurance={game.canInsurance}
                minBet={settings.minBet}
                maxBet={settings.maxBet}
              />
            </div>
          </Card>

          <CountingDisplay
            runningCount={game.runningCount}
            trueCount={game.trueCount}
            decksRemaining={game.decksRemaining}
            showCounts={showCounts}
            onToggleCounts={setShowCounts}
          />
        </div>

        <div className="space-y-6">
          {settings.showStrategy && (
            <BasicStrategyHelper
              playerHand={game.playerHands[game.currentHandIndex]}
              dealerUpcard={game.dealerHand[0]}
              lastAction={lastAction}
              canDouble={game.canDouble}
              canSurrender={game.canSurrender}
              onFeedback={handleStrategyFeedback}
            />
          )}

          {settings.enableDeviations && (
            <DeviationTrainer
              playerHand={game.playerHands[game.currentHandIndex]}
              dealerUpcard={game.dealerHand[0]}
              trueCount={game.trueCount}
              lastAction={lastAction}
              onFeedback={handleDeviationFeedback}
            />
          )}

          <BetSizingTrainer
            trueCount={game.trueCount}
            balance={game.balance}
            minBet={settings.minBet}
            maxBet={settings.maxBet}
            unitSize={25}
          />
        </div>
      </div>

      <GameStats stats={stats} />
    </div>
  );
};

export default GameSimulator;