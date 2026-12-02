import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import PlayingCard from '@/components/PlayingCard';
import { DecisionFeedback } from '@/components/DecisionCoach';
import { DEVIATIONS, describeDeviation, isPairHand } from '@/utils/basicStrategy';
import { gradePlay } from '@/utils/coach';
import { handForCell } from '@/utils/drill';
import { TrendingUp, TrendingDown } from 'lucide-react';

// Surrender is only offered for the Fab 4 surrender spots, so the classic
// 15/16 stand indices apply elsewhere (with surrender available, surrendering
// 15/16 is better).
const optionsFor = (deviation) => ({ canDouble: true, canSurrender: !!deviation.withSurrender, canSplit: true });

const DeviationPractice = () => {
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
    const deviation = DEVIATIONS[Math.floor(Math.random() * DEVIATIONS.length)];
    const { playerHand, dealerUpcard } = deviation.pair
      ? handForCell('pair', '10', deviation.upcard)
      : handForCell('hard', String(deviation.total), deviation.upcard);
    // Counts on both sides of the index so you have to check it.
    setTrueCount(deviation.index + Math.floor(Math.random() * 5) - 2);
    setScenario({ playerHand, dealerUpcard, deviation, info: describeDeviation(deviation) });
    setFeedback(null);
  };

  const handleAction = (action) => {
    if (!scenario || feedback) return;
    const grade = gradePlay({
      hand: scenario.playerHand,
      upcard: scenario.dealerUpcard,
      action,
      trueCount,
      ...optionsFor(scenario.deviation),
    });
    const shouldDeviate = Boolean(grade.deviation);
    setFeedback(grade);
    setStats(prev => ({
      correct: prev.correct + (grade.correct ? 1 : 0),
      incorrect: prev.incorrect + (grade.correct ? 0 : 1),
      deviationsApplied: prev.deviationsApplied + (shouldDeviate && grade.correct ? 1 : 0),
      deviationsMissed: prev.deviationsMissed + (shouldDeviate && !grade.correct ? 1 : 0)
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
          <CardTitle className="flex flex-wrap justify-between items-center gap-2">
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
              <strong>Index play:</strong> {scenario.info.hand} vs {scenario.info.upcard}: {scenario.info.action.toLowerCase()} when {scenario.info.when}
            </div>
            <div className="text-sm">
              <strong>Current true count:</strong> {trueCount > 0 ? '+' : ''}{trueCount}. Does the index play apply?
            </div>
            <div className="text-xs mt-2 text-gray-500 dark:text-gray-400">
              {scenario.deviation.withSurrender
                ? 'Late surrender is allowed on this hand.'
                : "Surrender isn't offered on this hand."}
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
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {['hit', 'stand', 'double', 'split', 'surrender'].map((action) => (
                <Button
                  key={action}
                  onClick={() => handleAction(action)}
                  size="lg"
                  className="w-full capitalize"
                  disabled={
                    (action === 'split' && !isPairHand(scenario.playerHand)) ||
                    (action === 'surrender' && !scenario.deviation.withSurrender)
                  }
                >
                  {action}
                </Button>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              <DecisionFeedback grade={feedback} />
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