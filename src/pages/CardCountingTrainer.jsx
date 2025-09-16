import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import PlayingCard from '@/components/PlayingCard';
import { Deck } from '@/utils/deck';
import { COUNTING_VALUES } from '@/utils/constants';
import { Timer, RotateCcw, Play, Pause, CheckCircle, XCircle } from 'lucide-react';

const CardCountingTrainer = ({ settings }) => {
  const [deck] = useState(() => new Deck(settings.numberOfDecks));
  const [currentCard, setCurrentCard] = useState(null);
  const [previousCards, setPreviousCards] = useState([]);
  const [runningCount, setRunningCount] = useState(0);
  const [userCount, setUserCount] = useState(0);
  const [speed, setSpeed] = useState(2000);
  const [isRunning, setIsRunning] = useState(false);
  const [showCount, setShowCount] = useState(false);
  const [practiceMode, setPracticeMode] = useState('running');
  const [results, setResults] = useState({ correct: 0, incorrect: 0 });
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    let interval;
    if (isRunning) {
      interval = setInterval(() => {
        dealNextCard();
      }, speed);
    }
    return () => clearInterval(interval);
  }, [isRunning, speed]);

  const dealNextCard = () => {
    const card = deck.draw();
    if (card) {
      setCurrentCard(card);
      setPreviousCards(prev => [...prev.slice(-4), card]);
      const countValue = COUNTING_VALUES[card.rank];
      setRunningCount(prev => prev + countValue);
    } else {
      setIsRunning(false);
      checkAnswer();
    }
  };

  const handleCountAdjust = (delta) => {
    setUserCount(prev => prev + delta);
  };

  const checkAnswer = () => {
    const isCorrect = userCount === runningCount;
    setFeedback({
      correct: isCorrect,
      userCount,
      actualCount: runningCount
    });
    setResults(prev => ({
      correct: prev.correct + (isCorrect ? 1 : 0),
      incorrect: prev.incorrect + (isCorrect ? 0 : 1)
    }));
  };

  const reset = () => {
    deck.reset();
    setCurrentCard(null);
    setPreviousCards([]);
    setRunningCount(0);
    setUserCount(0);
    setIsRunning(false);
    setFeedback(null);
  };

  const togglePractice = () => {
    setIsRunning(!isRunning);
  };

  const getCountValueDisplay = (rank) => {
    const value = COUNTING_VALUES[rank];
    if (value > 0) return `+${value}`;
    if (value < 0) return `${value}`;
    return '0';
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex justify-between items-center">
            <span>Card Counting Trainer</span>
            <div className="flex gap-2">
              <Badge variant="outline">
                Cards Remaining: {deck.getCardsRemaining()}
              </Badge>
              <Badge variant="outline">
                Speed: {(speed / 1000).toFixed(1)}s
              </Badge>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex justify-center items-center min-h-[200px]">
            {currentCard ? (
              <div className="relative">
                <PlayingCard card={currentCard} />
                {showCount && (
                  <Badge
                    className="absolute -top-2 -right-2"
                    variant={COUNTING_VALUES[currentCard.rank] > 0 ? "success" :
                            COUNTING_VALUES[currentCard.rank] < 0 ? "destructive" : "secondary"}
                  >
                    {getCountValueDisplay(currentCard.rank)}
                  </Badge>
                )}
              </div>
            ) : (
              <div className="text-center text-gray-400">
                <p className="text-lg mb-2">Ready to practice?</p>
                <Button onClick={togglePractice}>
                  <Play className="w-4 h-4 mr-2" />
                  Start Practice
                </Button>
              </div>
            )}
          </div>

          {previousCards.length > 0 && (
            <div className="flex justify-center gap-2">
              {previousCards.map((card, index) => (
                <div key={index} className="scale-75 opacity-50">
                  <PlayingCard card={card} />
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Your Count</Label>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleCountAdjust(-1)}
                >
                  -1
                </Button>
                <div className="flex-1 text-center">
                  <div className="text-3xl font-bold">{userCount}</div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleCountAdjust(1)}
                >
                  +1
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Actual Count</Label>
              <div className="text-center">
                {showCount ? (
                  <div className="text-3xl font-bold">{runningCount}</div>
                ) : (
                  <div className="text-3xl font-bold text-gray-400">???</div>
                )}
              </div>
            </div>
          </div>

          {feedback && (
            <div className={`p-4 rounded-lg ${
              feedback.correct
                ? 'bg-green-50 dark:bg-green-900/20'
                : 'bg-red-50 dark:bg-red-900/20'
            }`}>
              <div className="flex items-center gap-2">
                {feedback.correct ? (
                  <>
                    <CheckCircle className="w-5 h-5 text-green-500" />
                    <span className="font-medium">Correct! The count is {feedback.actualCount}</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 text-red-500" />
                    <span className="font-medium">
                      Incorrect. You said {feedback.userCount}, but the count is {feedback.actualCount}
                    </span>
                  </>
                )}
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <Label htmlFor="speed-slider" className="flex justify-between mb-2">
                <span>Card Speed</span>
                <span>{(speed / 1000).toFixed(1)}s</span>
              </Label>
              <Slider
                id="speed-slider"
                min={500}
                max={5000}
                step={500}
                value={[speed]}
                onValueChange={(value) => setSpeed(value[0])}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Switch
                  id="show-count"
                  checked={showCount}
                  onCheckedChange={setShowCount}
                />
                <Label htmlFor="show-count">Show Count Values</Label>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={togglePractice}
                >
                  {isRunning ? (
                    <>
                      <Pause className="w-4 h-4 mr-2" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 mr-2" />
                      Resume
                    </>
                  )}
                </Button>
                <Button variant="outline" onClick={reset}>
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Reset
                </Button>
                <Button onClick={checkAnswer}>
                  Check Answer
                </Button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{results.correct}</div>
              <div className="text-sm text-gray-500">Correct</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">{results.incorrect}</div>
              <div className="text-sm text-gray-500">Incorrect</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Hi-Lo Count Values</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <div className="font-medium text-green-700 dark:text-green-300">+1</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">2, 3, 4, 5, 6</div>
            </div>
            <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <div className="font-medium">0</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">7, 8, 9</div>
            </div>
            <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
              <div className="font-medium text-red-700 dark:text-red-300">-1</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">10, J, Q, K, A</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default CardCountingTrainer;