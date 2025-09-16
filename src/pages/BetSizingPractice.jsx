import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { getRecommendedBet, calculateKellyCriterion } from '@/utils/gameLogic';
import { DollarSign, TrendingUp, Target, Calculator } from 'lucide-react';

const BetSizingPractice = ({ settings }) => {
  const [scenario, setScenario] = useState(null);
  const [userBet, setUserBet] = useState(settings.minBet);
  const [feedback, setFeedback] = useState(null);
  const [useKelly, setUseKelly] = useState(false);
  const [stats, setStats] = useState({
    perfect: 0,
    good: 0,
    fair: 0,
    poor: 0,
    totalScenarios: 0
  });

  const generateScenario = () => {
    const trueCount = Math.floor(Math.random() * 11) - 3;
    const balance = 1000 + Math.floor(Math.random() * 4000);

    setScenario({
      trueCount,
      balance,
      unitSize: 25
    });
    setUserBet(settings.minBet);
    setFeedback(null);
  };

  const calculateOptimalBet = () => {
    if (!scenario) return settings.minBet;

    if (useKelly) {
      return calculateKellyCriterion(
        scenario.trueCount,
        scenario.balance,
        settings.minBet,
        settings.maxBet
      );
    }

    return getRecommendedBet(
      scenario.trueCount,
      scenario.unitSize,
      settings.minBet,
      settings.maxBet
    );
  };

  const evaluateBet = () => {
    const optimalBet = calculateOptimalBet();
    const diff = Math.abs(userBet - optimalBet);
    const percentDiff = (diff / optimalBet) * 100;

    let accuracy;
    if (percentDiff <= 10) {
      accuracy = 'perfect';
    } else if (percentDiff <= 25) {
      accuracy = 'good';
    } else if (percentDiff <= 50) {
      accuracy = 'fair';
    } else {
      accuracy = 'poor';
    }

    setFeedback({
      userBet,
      optimalBet,
      accuracy,
      percentDiff: Math.round(percentDiff)
    });

    setStats(prev => ({
      ...prev,
      [accuracy]: prev[accuracy] + 1,
      totalScenarios: prev.totalScenarios + 1
    }));
  };

  const getBetSpread = (trueCount) => {
    if (trueCount <= 0) return 1;
    return Math.min(12, Math.max(1, trueCount));
  };

  const getAccuracyScore = () => {
    if (stats.totalScenarios === 0) return 0;
    const weightedScore = (
      stats.perfect * 100 +
      stats.good * 75 +
      stats.fair * 50 +
      stats.poor * 25
    ) / stats.totalScenarios;
    return Math.round(weightedScore);
  };

  if (!scenario) {
    return (
      <Card>
        <CardContent className="pt-6 text-center">
          <h2 className="text-2xl font-bold mb-4">Bet Sizing Practice</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Learn to size your bets based on the true count and your bankroll
          </p>
          <Button onClick={generateScenario} size="lg">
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
            <span>Bet Sizing Practice</span>
            <div className="flex gap-2">
              <Badge variant="outline">
                Score: {getAccuracyScore()}%
              </Badge>
              <Badge variant="outline">
                Scenarios: {stats.totalScenarios}
              </Badge>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <div className="flex items-center gap-2 mb-3">
                <Calculator className="w-4 h-4 text-blue-500" />
                <span className="font-medium">Count Information</span>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>True Count:</span>
                  <Badge variant="outline">
                    {scenario.trueCount > 0 ? '+' : ''}{scenario.trueCount}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span>Bet Spread:</span>
                  <Badge variant="outline">
                    {getBetSpread(scenario.trueCount)}x
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span>Player Edge:</span>
                  <Badge variant="outline">
                    {((scenario.trueCount - 1) * 0.5).toFixed(1)}%
                  </Badge>
                </div>
              </div>
            </div>

            <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <div className="flex items-center gap-2 mb-3">
                <DollarSign className="w-4 h-4 text-green-500" />
                <span className="font-medium">Bankroll</span>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Balance:</span>
                  <Badge variant="outline">${scenario.balance}</Badge>
                </div>
                <div className="flex justify-between">
                  <span>Unit Size:</span>
                  <Badge variant="outline">${scenario.unitSize}</Badge>
                </div>
                <div className="flex justify-between">
                  <span>Max Bet:</span>
                  <Badge variant="outline">${settings.maxBet}</Badge>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="use-kelly">Betting System</Label>
              <div className="flex items-center gap-2">
                <span className="text-sm">Spread</span>
                <Switch
                  id="use-kelly"
                  checked={useKelly}
                  onCheckedChange={setUseKelly}
                />
                <span className="text-sm">Kelly</span>
              </div>
            </div>

            <div>
              <Label htmlFor="bet-slider" className="flex justify-between mb-2">
                <span>Your Bet:</span>
                <span className="text-xl font-bold">${userBet}</span>
              </Label>
              <Slider
                id="bet-slider"
                min={settings.minBet}
                max={Math.min(settings.maxBet, scenario.balance)}
                step={5}
                value={[userBet]}
                onValueChange={(value) => setUserBet(value[0])}
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>${settings.minBet}</span>
                <span>${Math.min(settings.maxBet, scenario.balance)}</span>
              </div>
            </div>

            {!feedback ? (
              <Button onClick={evaluateBet} className="w-full">
                Submit Bet
              </Button>
            ) : (
              <div className="space-y-4">
                <div className={`p-4 rounded-lg ${
                  feedback.accuracy === 'perfect' ? 'bg-green-50 dark:bg-green-900/20' :
                  feedback.accuracy === 'good' ? 'bg-blue-50 dark:bg-blue-900/20' :
                  feedback.accuracy === 'fair' ? 'bg-yellow-50 dark:bg-yellow-900/20' :
                  'bg-red-50 dark:bg-red-900/20'
                }`}>
                  <div className="flex items-center gap-2 mb-2">
                    <Target className="w-4 h-4" />
                    <span className="font-medium">
                      {feedback.accuracy === 'perfect' ? 'Perfect!' :
                       feedback.accuracy === 'good' ? 'Good!' :
                       feedback.accuracy === 'fair' ? 'Fair' :
                       'Needs Improvement'}
                    </span>
                  </div>
                  <div className="space-y-1 text-sm">
                    <div>Your Bet: ${feedback.userBet}</div>
                    <div>Optimal Bet: ${feedback.optimalBet}</div>
                    <div>Difference: {feedback.percentDiff}%</div>
                  </div>
                </div>

                <Button onClick={generateScenario} className="w-full">
                  Next Scenario
                </Button>
              </div>
            )}
          </div>

          <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <h4 className="font-medium mb-3">Bet Spread Guidelines</h4>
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

      <Card>
        <CardHeader>
          <CardTitle>Performance Statistics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <div className="text-2xl font-bold text-green-600">{stats.perfect}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Perfect</div>
            </div>
            <div className="text-center p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{stats.good}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Good</div>
            </div>
            <div className="text-center p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
              <div className="text-2xl font-bold text-yellow-600">{stats.fair}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Fair</div>
            </div>
            <div className="text-center p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
              <div className="text-2xl font-bold text-red-600">{stats.poor}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Poor</div>
            </div>
          </div>

          <div className="mt-4 p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg text-center">
            <div className="text-3xl font-bold text-purple-600">{getAccuracyScore()}%</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Overall Score</div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default BetSizingPractice;