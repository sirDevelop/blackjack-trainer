import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import PlayingCard from '@/components/PlayingCard';
import { getBasicStrategyAction, getDeviationAction } from '@/utils/basicStrategy';
import { DEVIATION_INDICES } from '@/utils/constants';
import { Deck } from '@/utils/deck';
import { TrendingUp, TrendingDown, CheckCircle, XCircle } from 'lucide-react';

const DeviationPractice = ({ settings }) => {
  const [deck] = useState(() => new Deck(settings.numberOfDecks));
  const [scenario, setScenario] = useState(null);
  const [trueCount, setTrueCount] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const [stats, setStats] = useState({
    correct: 0,
    incorrect: 0,
    deviationsApplied: 0,
    deviationsMissed: 0
  });

  const generateDeviationScenario = () => {
    deck.reset();

    const deviationKeys = Object.keys(DEVIATION_INDICES);
    const randomKey = deviationKeys[Math.floor(Math.random() * deviationKeys.length)];
    const [handValue, dealerValue] = randomKey.split('_vs_');

    let playerHand = [];
    let dealerUpcard = null;

    if (handValue === 'TT') {
      playerHand = [
        { rank: '10', suit: '♠' },
        { rank: '10', suit: '♥' }
      ];
    } else if (handValue === 'A9') {
      playerHand = [
        { rank: 'A', suit: '♠' },
        { rank: '9', suit: '♥' }
      ];
    } else {
      const value = parseInt(handValue);
      if (value === 16) {
        playerHand = [
          { rank: '10', suit: '♠' },
          { rank: '6', suit: '♥' }
        ];
      } else if (value === 15) {
        playerHand = [
          { rank: '10', suit: '♠' },
          { rank: '5', suit: '♥' }
        ];
      } else if (value === 13) {
        playerHand = [
          { rank: '10', suit: '♠' },
          { rank: '3', suit: '♥' }
        ];
      } else if (value === 12) {
        playerHand = [
          { rank: '7', suit: '♠' },
          { rank: '5', suit: '♥' }
        ];
      } else if (value === 11) {
        playerHand = [
          { rank: '6', suit: '♠' },
          { rank: '5', suit: '♥' }
        ];
      } else if (value === 10) {
        playerHand = [
          { rank: '6', suit: '♠' },
          { rank: '4', suit: '♥' }
        ];
      } else if (value === 9) {
        playerHand = [
          { rank: '5', suit: '♠' },
          { rank: '4', suit: '♥' }
        ];
      }
    }

    dealerUpcard = { rank: dealerValue, suit: '♦' };

    const threshold = DEVIATION_INDICES[randomKey];
    const randomCount = threshold + Math.floor(Math.random() * 5) - 2;

    setTrueCount(randomCount);
    setScenario({
      playerHand,
      dealerUpcard,
      deviationKey: randomKey,
      threshold
    });
    setFeedback(null);
  };

  const handleAction = (action) => {
    if (!scenario) return;

    const basicAction = getBasicStrategyAction(
      scenario.playerHand,
      scenario.dealerUpcard,
      true,
      true
    );

    const deviationAction = getDeviationAction(
      scenario.playerHand,
      scenario.dealerUpcard,
      trueCount
    );

    const isCorrect = action === deviationAction;
    const shouldDeviate = deviationAction !== basicAction;

    setFeedback({
      correct: isCorrect,
      userAction: action,
      correctAction: deviationAction,
      basicAction: basicAction,
      shouldDeviate: shouldDeviate
    });

    setStats(prev => ({
      correct: prev.correct + (isCorrect ? 1 : 0),
      incorrect: prev.incorrect + (isCorrect ? 0 : 1),
      deviationsApplied: prev.deviationsApplied + (shouldDeviate && isCorrect ? 1 : 0),
      deviationsMissed: prev.deviationsMissed + (shouldDeviate && !isCorrect ? 1 : 0)
    }));
  };

  const accuracy = stats.correct + stats.incorrect > 0
    ? Math.round((stats.correct / (stats.correct + stats.incorrect)) * 100)
    : 0;

  if (!scenario) {
    return (
      <Card>
        <CardContent className="pt-6 text-center">
          <h2 className="text-2xl font-bold mb-4">Deviation Practice</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Learn when to deviate from basic strategy based on the true count
          </p>
          <Button onClick={generateDeviationScenario} size="lg">
            Start Practice
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex justify-between items-center">
            <span>Deviation Practice</span>
            <div className="flex gap-2">
              <Badge variant="outline" className="flex items-center gap-1">
                True Count: {trueCount > 0 ? '+' : ''}{trueCount}
                {trueCount > 0 && <TrendingUp className="w-3 h-3 text-green-500" />}
                {trueCount < 0 && <TrendingDown className="w-3 h-3 text-red-500" />}
              </Badge>
              <Badge variant="outline">
                Accuracy: {accuracy}%
              </Badge>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
            <div className="text-sm mb-2">
              <strong>Scenario:</strong> {scenario.deviationKey.replace('_vs_', ' vs ')}
            </div>
            <div className="text-sm">
              <strong>Deviation Index:</strong> TC {scenario.threshold >= 0 ? '≥' : '≤'} {scenario.threshold}
            </div>
            <div className="text-sm mt-2">
              <strong>Current True Count:</strong> {trueCount}
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-medium mb-2">Dealer's Upcard</h3>
              <div className="flex justify-center">
                <PlayingCard card={scenario.dealerUpcard} />
              </div>
            </div>

            <div>
              <h3 className="text-sm font-medium mb-2">Your Hand</h3>
              <div className="flex justify-center gap-2">
                {scenario.playerHand.map((card, index) => (
                  <PlayingCard key={index} card={card} />
                ))}
              </div>
            </div>
          </div>

          {!feedback ? (
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={() => handleAction('hit')} size="lg" className="w-full">
                Hit
              </Button>
              <Button onClick={() => handleAction('stand')} size="lg" className="w-full">
                Stand
              </Button>
              <Button onClick={() => handleAction('double')} size="lg" className="w-full">
                Double
              </Button>
              <Button onClick={() => handleAction('split')} size="lg" className="w-full">
                Split
              </Button>
              <Button onClick={() => handleAction('surrender')} size="lg" variant="outline" className="w-full">
                Surrender
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className={`p-4 rounded-lg ${
                feedback.correct
                  ? 'bg-green-50 dark:bg-green-900/20'
                  : 'bg-red-50 dark:bg-red-900/20'
              }`}>
                <div className="flex items-center gap-2 mb-2">
                  {feedback.correct ? (
                    <>
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      <span className="font-medium text-green-700 dark:text-green-300">
                        Correct!
                      </span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-5 h-5 text-red-500" />
                      <span className="font-medium text-red-700 dark:text-red-300">
                        Incorrect
                      </span>
                    </>
                  )}
                </div>
                <div className="text-sm space-y-1">
                  <div>
                    <strong>Your Action:</strong> {feedback.userAction}
                  </div>
                  <div>
                    <strong>Correct Action:</strong> {feedback.correctAction}
                  </div>
                  <div>
                    <strong>Basic Strategy:</strong> {feedback.basicAction}
                  </div>
                  {feedback.shouldDeviate && (
                    <div className="mt-2 p-2 bg-yellow-50 dark:bg-yellow-900/20 rounded">
                      This is a deviation from basic strategy based on the true count!
                    </div>
                  )}
                </div>
              </div>

              <Button onClick={generateDeviationScenario} className="w-full">
                Next Scenario
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Statistics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <div className="text-2xl font-bold text-green-600">{stats.correct}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Correct</div>
            </div>
            <div className="text-center p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
              <div className="text-2xl font-bold text-red-600">{stats.incorrect}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Incorrect</div>
            </div>
            <div className="text-center p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
              <div className="text-2xl font-bold text-purple-600">{stats.deviationsApplied}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Deviations Applied</div>
            </div>
            <div className="text-center p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
              <div className="text-2xl font-bold text-orange-600">{stats.deviationsMissed}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Deviations Missed</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DeviationPractice;