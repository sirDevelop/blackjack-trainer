import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { getDeviationAction } from '@/utils/basicStrategy';
import { DEVIATION_INDICES } from '@/utils/constants';
import { Info, TrendingUp, TrendingDown } from 'lucide-react';

const DeviationTrainer = ({
  playerHand,
  dealerUpcard,
  trueCount,
  lastAction,
  onFeedback
}) => {
  const [showDeviations, setShowDeviations] = useState(true);
  const [practiceMode, setPracticeMode] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (practiceMode && lastAction && playerHand.length >= 2 && dealerUpcard) {
      const correctAction = getDeviationAction(playerHand, dealerUpcard, trueCount);
      const isCorrect = lastAction === correctAction;

      setFeedback({
        correct: isCorrect,
        userAction: lastAction,
        correctAction: correctAction
      });

      if (onFeedback) {
        onFeedback(isCorrect);
      }
    }
  }, [lastAction, playerHand, dealerUpcard, trueCount, practiceMode, onFeedback]);

  const getActiveDeviations = () => {
    const deviations = [];

    Object.entries(DEVIATION_INDICES).forEach(([key, threshold]) => {
      const [handValue, dealerCard] = key.split('_vs_');

      if (trueCount >= threshold || (threshold < 0 && trueCount <= threshold)) {
        deviations.push({
          hand: handValue,
          dealer: dealerCard,
          threshold: threshold,
          active: true,
          action: trueCount >= threshold ? 'Deviate' : 'Basic'
        });
      }
    });

    return deviations;
  };

  const activeDeviations = getActiveDeviations();

  const getDeviationInfo = () => {
    if (!playerHand || playerHand.length < 2 || !dealerUpcard) {
      return null;
    }

    const deviationAction = getDeviationAction(playerHand, dealerUpcard, trueCount);
    return deviationAction;
  };

  const deviationAction = getDeviationInfo();

  return (
    <Card className="w-full">
      <CardContent className="pt-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Deviation Trainer</h3>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Switch
                id="practice-deviations"
                checked={practiceMode}
                onCheckedChange={setPracticeMode}
              />
              <Label htmlFor="practice-deviations" className="text-sm">
                Practice Mode
              </Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="show-deviations"
                checked={showDeviations}
                onCheckedChange={setShowDeviations}
              />
              <Label htmlFor="show-deviations" className="text-sm">
                Show Hints
              </Label>
            </div>
          </div>
        </div>

        <div className="mb-4 p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <Info className="w-4 h-4 text-purple-500" />
            <span className="text-sm font-medium">True Count:</span>
            <Badge variant="outline" className="font-bold">
              {trueCount > 0 ? '+' : ''}{trueCount}
            </Badge>
            {trueCount > 0 && <TrendingUp className="w-4 h-4 text-green-500" />}
            {trueCount < 0 && <TrendingDown className="w-4 h-4 text-red-500" />}
          </div>

          {showDeviations && activeDeviations.length > 0 && (
            <div className="mt-2 space-y-1">
              <div className="text-xs font-medium text-purple-700 dark:text-purple-300">
                Active Deviations:
              </div>
              {activeDeviations.slice(0, 3).map((dev, index) => (
                <div key={index} className="text-xs text-purple-600 dark:text-purple-400">
                  {dev.hand} vs {dev.dealer} (TC {dev.threshold >= 0 ? '≥' : '≤'} {dev.threshold})
                </div>
              ))}
            </div>
          )}
        </div>

        {practiceMode && feedback && (
          <div
            className={`p-3 rounded-lg ${
              feedback.correct
                ? 'bg-green-50 dark:bg-green-900/20'
                : 'bg-red-50 dark:bg-red-900/20'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="text-sm">
                {feedback.correct ? '✓' : '✗'}
                {feedback.correct
                  ? ' Correct deviation decision!'
                  : ` Should have chosen ${feedback.correctAction}`
                }
              </span>
            </div>
          </div>
        )}

        <div className="mt-4">
          <h4 className="text-sm font-medium mb-2">Key Deviations to Remember:</h4>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2 bg-gray-50 dark:bg-gray-800 rounded">
              <strong>16 vs 10:</strong> Stand at TC ≥ 0
            </div>
            <div className="p-2 bg-gray-50 dark:bg-gray-800 rounded">
              <strong>15 vs 10:</strong> Stand at TC ≥ 4
            </div>
            <div className="p-2 bg-gray-50 dark:bg-gray-800 rounded">
              <strong>12 vs 3:</strong> Stand at TC ≥ 2
            </div>
            <div className="p-2 bg-gray-50 dark:bg-gray-800 rounded">
              <strong>12 vs 2:</strong> Stand at TC ≥ 3
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default DeviationTrainer;