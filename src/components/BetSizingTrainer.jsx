import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { getRecommendedBet, calculateKellyCriterion } from '@/utils/gameLogic';
import { DollarSign, TrendingUp, TrendingDown, Calculator } from 'lucide-react';

const BetSizingTrainer = ({
  trueCount,
  balance,
  minBet = 10,
  maxBet = 1000,
  unitSize = 25,
  onBetRecommendation
}) => {
  const [showRecommendations, setShowRecommendations] = useState(true);
  const [useKelly, setUseKelly] = useState(false);
  const [userBet, setUserBet] = useState(minBet);
  const [feedback, setFeedback] = useState(null);

  const getRecommendation = () => {
    if (useKelly) {
      return calculateKellyCriterion(trueCount, balance, minBet, maxBet);
    }
    return getRecommendedBet(trueCount, unitSize, minBet, maxBet);
  };

  const recommendedBet = getRecommendation();

  useEffect(() => {
    if (onBetRecommendation) {
      onBetRecommendation(recommendedBet);
    }
  }, [recommendedBet, onBetRecommendation]);

  const checkBetAccuracy = () => {
    const diff = Math.abs(userBet - recommendedBet);
    const percentDiff = (diff / recommendedBet) * 100;

    if (percentDiff <= 10) {
      return 'excellent';
    } else if (percentDiff <= 25) {
      return 'good';
    } else if (percentDiff <= 50) {
      return 'fair';
    } else {
      return 'poor';
    }
  };

  const getBetSpread = () => {
    if (trueCount <= 0) return 1;
    return Math.min(12, Math.max(1, trueCount));
  };

  const handleBetSubmit = () => {
    const accuracy = checkBetAccuracy();
    setFeedback({
      userBet,
      recommendedBet,
      accuracy,
      trueCount
    });
  };

  return (
    <Card className="w-full">
      <CardContent className="pt-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Bet Sizing Trainer</h3>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Switch
                id="use-kelly"
                checked={useKelly}
                onCheckedChange={setUseKelly}
              />
              <Label htmlFor="use-kelly" className="text-sm">
                Kelly Criterion
              </Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="show-recommendations"
                checked={showRecommendations}
                onCheckedChange={setShowRecommendations}
              />
              <Label htmlFor="show-recommendations" className="text-sm">
                Show Hints
              </Label>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Calculator className="w-4 h-4 text-blue-500" />
              <span className="text-sm font-medium">Count Info</span>
            </div>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span>True Count:</span>
                <Badge variant="outline">{trueCount > 0 ? '+' : ''}{trueCount}</Badge>
              </div>
              <div className="flex justify-between">
                <span>Bet Spread:</span>
                <Badge variant="outline">{getBetSpread()}x</Badge>
              </div>
              <div className="flex justify-between">
                <span>Edge:</span>
                <Badge variant="outline">
                  {((trueCount - 1) * 0.5).toFixed(1)}%
                </Badge>
              </div>
            </div>
          </div>

          <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <DollarSign className="w-4 h-4 text-green-500" />
              <span className="text-sm font-medium">Bankroll</span>
            </div>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span>Balance:</span>
                <Badge variant="outline">${balance}</Badge>
              </div>
              <div className="flex justify-between">
                <span>Unit Size:</span>
                <Badge variant="outline">${unitSize}</Badge>
              </div>
              <div className="flex justify-between">
                <span>Max Bet:</span>
                <Badge variant="outline">${maxBet}</Badge>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <Label htmlFor="bet-slider" className="flex justify-between mb-2">
              <span>Your Bet:</span>
              <span className="text-lg font-bold">${userBet}</span>
            </Label>
            <Slider
              id="bet-slider"
              min={minBet}
              max={Math.min(maxBet, balance)}
              step={5}
              value={[userBet]}
              onValueChange={(value) => setUserBet(value[0])}
              className="mb-2"
            />
            <div className="flex justify-between text-xs text-gray-500">
              <span>${minBet}</span>
              <span>${Math.min(maxBet, balance)}</span>
            </div>
          </div>

          {showRecommendations && (
            <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-yellow-500" />
                <span className="text-sm font-medium">Recommended Bet:</span>
                <Badge className="bg-yellow-500 text-white">
                  ${recommendedBet}
                </Badge>
              </div>
              <div className="text-xs text-yellow-700 dark:text-yellow-300 mt-1">
                {useKelly ? 'Based on Kelly Criterion' : 'Based on bet spread strategy'}
              </div>
            </div>
          )}

          <Button onClick={handleBetSubmit} className="w-full">
            Submit Bet
          </Button>

          {feedback && (
            <div
              className={`p-3 rounded-lg ${
                feedback.accuracy === 'excellent' || feedback.accuracy === 'good'
                  ? 'bg-green-50 dark:bg-green-900/20'
                  : 'bg-orange-50 dark:bg-orange-900/20'
              }`}
            >
              <div className="text-sm">
                <div className="font-medium mb-1">
                  Bet Accuracy: {feedback.accuracy.toUpperCase()}
                </div>
                <div className="space-y-1 text-xs">
                  <div>Your bet: ${feedback.userBet}</div>
                  <div>Optimal bet: ${feedback.recommendedBet}</div>
                  <div>
                    Difference: ${Math.abs(feedback.userBet - feedback.recommendedBet)}
                    ({Math.round(Math.abs(feedback.userBet - feedback.recommendedBet) / feedback.recommendedBet * 100)}%)
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
          <h4 className="text-sm font-medium mb-2">Bet Spread Guidelines:</h4>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>TC ≤ 0: Minimum bet</div>
            <div>TC +1: 2x unit</div>
            <div>TC +2: 4x unit</div>
            <div>TC +3: 8x unit</div>
            <div>TC +4: 10x unit</div>
            <div>TC ≥ +5: 12x unit</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default BetSizingTrainer;