import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { GAME_STATES } from '@/utils/constants';

const GameControls = ({
  gameState,
  balance,
  onBet,
  onHit,
  onStand,
  onDouble,
  onSplit,
  onSurrender,
  onInsurance,
  onNewRound,
  canDouble,
  canSplit,
  canSurrender,
  canInsurance,
  minBet = 10,
  maxBet = 1000
}) => {
  const [betAmount, setBetAmount] = useState(minBet);

  const handleBetChange = (e) => {
    const value = parseInt(e.target.value) || 0;
    setBetAmount(Math.min(Math.max(value, minBet), Math.min(maxBet, balance)));
  };

  const handleQuickBet = (multiplier) => {
    setBetAmount(Math.min(minBet * multiplier, Math.min(maxBet, balance)));
  };

  if (gameState === GAME_STATES.BETTING) {
    return (
      <Card className="w-full">
        <CardContent className="pt-6">
          <div className="space-y-4">
            <div>
              <Label htmlFor="bet-amount">Bet Amount</Label>
              <div className="flex gap-2 mt-2">
                <Input
                  id="bet-amount"
                  type="number"
                  value={betAmount}
                  onChange={handleBetChange}
                  min={minBet}
                  max={Math.min(maxBet, balance)}
                  className="flex-1"
                />
                <Button
                  onClick={() => onBet(betAmount)}
                  disabled={betAmount > balance || betAmount < minBet}
                  className="px-8"
                >
                  Deal
                </Button>
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleQuickBet(1)}
              >
                Min (${minBet})
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleQuickBet(2)}
              >
                2x (${minBet * 2})
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleQuickBet(5)}
              >
                5x (${minBet * 5})
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleQuickBet(10)}
              >
                10x (${minBet * 10})
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setBetAmount(Math.min(maxBet, balance))}
              >
                Max
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (gameState === GAME_STATES.PLAYER_TURN) {
    return (
      <Card className="w-full">
        <CardContent className="pt-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <Button onClick={onHit} className="w-full">
              Hit
            </Button>
            <Button onClick={onStand} className="w-full">
              Stand
            </Button>
            {canDouble && (
              <Button
                onClick={onDouble}
                disabled={betAmount > balance}
                className="w-full"
              >
                Double
              </Button>
            )}
            {canSplit && (
              <Button
                onClick={onSplit}
                disabled={betAmount > balance}
                className="w-full"
              >
                Split
              </Button>
            )}
            {canSurrender && (
              <Button
                onClick={onSurrender}
                variant="outline"
                className="w-full"
              >
                Surrender
              </Button>
            )}
            {canInsurance && (
              <Button
                onClick={onInsurance}
                variant="outline"
                disabled={betAmount / 2 > balance}
                className="w-full"
              >
                Insurance
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (gameState === GAME_STATES.GAME_OVER) {
    return (
      <Card className="w-full">
        <CardContent className="pt-6">
          <Button onClick={onNewRound} className="w-full">
            New Round
          </Button>
        </CardContent>
      </Card>
    );
  }

  return null;
};

export default GameControls;