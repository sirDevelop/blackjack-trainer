import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Eye, EyeOff } from 'lucide-react';

const CountingDisplay = ({ runningCount, trueCount, decksRemaining, showCounts, onToggleCounts }) => {
  const [userRunningCount, setUserRunningCount] = useState(0);
  const [userTrueCount, setUserTrueCount] = useState(0);

  const handleRunningCountChange = (delta) => {
    setUserRunningCount(prev => prev + delta);
  };

  const handleTrueCountChange = (delta) => {
    setUserTrueCount(prev => prev + delta);
  };

  const resetCounts = () => {
    setUserRunningCount(0);
    setUserTrueCount(0);
  };

  const checkAccuracy = () => {
    const runningAccurate = userRunningCount === runningCount;
    const trueAccurate = userTrueCount === trueCount;
    return { runningAccurate, trueAccurate };
  };

  const { runningAccurate, trueAccurate } = checkAccuracy();

  return (
    <Card className="w-full">
      <CardContent className="pt-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Card Counting</h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggleCounts}
          >
            {showCounts ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            <span className="ml-2">{showCounts ? 'Hide' : 'Show'} Counts</span>
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Running Count</label>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleRunningCountChange(-1)}
              >
                -1
              </Button>
              <div className="flex-1 text-center">
                <div className="text-2xl font-bold">{userRunningCount}</div>
                {showCounts && (
                  <Badge
                    variant={runningAccurate ? "success" : "destructive"}
                    className="mt-1"
                  >
                    Actual: {runningCount}
                  </Badge>
                )}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleRunningCountChange(1)}
              >
                +1
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">True Count</label>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleTrueCountChange(-1)}
              >
                -1
              </Button>
              <div className="flex-1 text-center">
                <div className="text-2xl font-bold">{userTrueCount}</div>
                {showCounts && (
                  <Badge
                    variant={trueAccurate ? "success" : "destructive"}
                    className="mt-1"
                  >
                    Actual: {trueCount}
                  </Badge>
                )}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleTrueCountChange(1)}
              >
                +1
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Decks Remaining</label>
            <div className="text-center">
              <div className="text-2xl font-bold">{decksRemaining.toFixed(1)}</div>
              <Badge variant="outline" className="mt-1">
                {Math.round(decksRemaining * 52)} cards
              </Badge>
            </div>
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          <Button variant="outline" size="sm" onClick={resetCounts}>
            Reset My Counts
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setUserRunningCount(runningCount);
              setUserTrueCount(trueCount);
            }}
          >
            Sync with Actual
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default CountingDisplay;