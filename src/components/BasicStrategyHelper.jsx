import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { getBasicStrategyAction } from '@/utils/basicStrategy';
import { AlertCircle, CheckCircle, XCircle } from 'lucide-react';

const BasicStrategyHelper = ({
  playerHand,
  dealerUpcard,
  lastAction,
  canDouble,
  canSurrender,
  onFeedback
}) => {
  const [showHints, setShowHints] = useState(true);
  const [practiceMode, setPracticeMode] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (practiceMode && lastAction && playerHand.length >= 2 && dealerUpcard) {
      const correctAction = getBasicStrategyAction(
        playerHand,
        dealerUpcard,
        canDouble,
        canSurrender
      );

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
  }, [lastAction, playerHand, dealerUpcard, canDouble, canSurrender, practiceMode, onFeedback]);

  const getRecommendedAction = () => {
    if (!playerHand || playerHand.length < 2 || !dealerUpcard) {
      return null;
    }

    return getBasicStrategyAction(
      playerHand,
      dealerUpcard,
      canDouble,
      canSurrender
    );
  };

  const recommendedAction = getRecommendedAction();

  const actionLabels = {
    'hit': 'Hit',
    'stand': 'Stand',
    'double': 'Double Down',
    'split': 'Split',
    'surrender': 'Surrender'
  };

  const getActionColor = (action) => {
    switch (action) {
      case 'hit': return 'bg-blue-500';
      case 'stand': return 'bg-green-500';
      case 'double': return 'bg-yellow-500';
      case 'split': return 'bg-purple-500';
      case 'surrender': return 'bg-gray-500';
      default: return 'bg-gray-400';
    }
  };

  return (
    <Card className="w-full">
      <CardContent className="pt-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Basic Strategy Helper</h3>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Switch
                id="practice-mode"
                checked={practiceMode}
                onCheckedChange={setPracticeMode}
              />
              <Label htmlFor="practice-mode" className="text-sm">
                Practice Mode
              </Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="show-hints"
                checked={showHints}
                onCheckedChange={setShowHints}
              />
              <Label htmlFor="show-hints" className="text-sm">
                Show Hints
              </Label>
            </div>
          </div>
        </div>

        {showHints && recommendedAction && (
          <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-blue-500" />
              <span className="text-sm font-medium">Recommended Action:</span>
              <Badge className={`${getActionColor(recommendedAction)} text-white`}>
                {actionLabels[recommendedAction]}
              </Badge>
            </div>
          </div>
        )}

        {practiceMode && feedback && (
          <div
            className={`p-3 rounded-lg ${
              feedback.correct
                ? 'bg-green-50 dark:bg-green-900/20'
                : 'bg-red-50 dark:bg-red-900/20'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.correct ? (
                <>
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  <span className="text-sm font-medium text-green-700 dark:text-green-300">
                    Correct! You chose {actionLabels[feedback.userAction]}
                  </span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 text-red-500" />
                  <span className="text-sm font-medium text-red-700 dark:text-red-300">
                    Incorrect. You chose {actionLabels[feedback.userAction]},
                    but the correct action was {actionLabels[feedback.correctAction]}
                  </span>
                </>
              )}
            </div>
          </div>
        )}

        {practiceMode && (
          <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-500">Correct Decisions:</span>
              <span className="ml-2 font-bold text-green-600">0</span>
            </div>
            <div>
              <span className="text-gray-500">Incorrect Decisions:</span>
              <span className="ml-2 font-bold text-red-600">0</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default BasicStrategyHelper;