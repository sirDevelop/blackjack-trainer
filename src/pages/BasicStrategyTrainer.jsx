import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import PlayingCard from '@/components/PlayingCard';
import { getBasicStrategyAction } from '@/utils/basicStrategy';
import { Deck } from '@/utils/deck';
import { CheckCircle, XCircle, RefreshCcw, Trophy } from 'lucide-react';

const BasicStrategyTrainer = ({ settings }) => {
  const [deck] = useState(() => new Deck(settings.numberOfDecks));
  const [scenario, setScenario] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [stats, setStats] = useState({
    correct: 0,
    incorrect: 0,
    streak: 0,
    bestStreak: 0
  });

  const generateScenario = () => {
    deck.reset();
    const playerCard1 = deck.draw();
    const playerCard2 = deck.draw();
    const dealerCard = deck.draw();

    setScenario({
      playerHand: [playerCard1, playerCard2],
      dealerUpcard: dealerCard
    });
    setFeedback(null);
  };

  const handleAction = (action) => {
    if (!scenario) return;

    const correctAction = getBasicStrategyAction(
      scenario.playerHand,
      scenario.dealerUpcard,
      true,
      true
    );

    const isCorrect = action === correctAction;

    setFeedback({
      correct: isCorrect,
      userAction: action,
      correctAction: correctAction
    });

    setStats(prev => ({
      correct: prev.correct + (isCorrect ? 1 : 0),
      incorrect: prev.incorrect + (isCorrect ? 0 : 1),
      streak: isCorrect ? prev.streak + 1 : 0,
      bestStreak: isCorrect ? Math.max(prev.streak + 1, prev.bestStreak) : prev.bestStreak
    }));
  };

  const nextScenario = () => {
    generateScenario();
  };

  const accuracy = stats.correct + stats.incorrect > 0
    ? Math.round((stats.correct / (stats.correct + stats.incorrect)) * 100)
    : 0;

  if (!scenario) {
    return (
      <Card>
        <CardContent className="pt-6 text-center">
          <h2 className="text-2xl font-bold mb-4">Basic Strategy Trainer</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Practice making the mathematically correct decision for every hand
          </p>
          <Button onClick={generateScenario} size="lg">
            Start Training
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
            <span>Basic Strategy Trainer</span>
            <div className="flex gap-2">
              <Badge variant="outline">
                Streak: {stats.streak}
              </Badge>
              <Badge variant="outline">
                Accuracy: {accuracy}%
              </Badge>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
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
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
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
                <div className="text-sm">
                  {feedback.correct ? (
                    <span>You correctly chose to {feedback.userAction}!</span>
                  ) : (
                    <span>
                      You chose to {feedback.userAction}, but the correct action is to {feedback.correctAction}.
                    </span>
                  )}
                </div>
              </div>

              <Button onClick={nextScenario} className="w-full">
                <RefreshCcw className="w-4 h-4 mr-2" />
                Next Hand
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Your Progress</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span>Accuracy</span>
              <span className="font-medium">{accuracy}%</span>
            </div>
            <Progress value={accuracy} className="h-2" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <div className="text-2xl font-bold text-green-600">{stats.correct}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Correct</div>
            </div>
            <div className="text-center p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
              <div className="text-2xl font-bold text-red-600">{stats.incorrect}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Incorrect</div>
            </div>
          </div>

          <div className="flex items-center justify-between p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-yellow-600" />
              <span className="text-sm font-medium">Best Streak</span>
            </div>
            <Badge variant="secondary">{stats.bestStreak}</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default BasicStrategyTrainer;