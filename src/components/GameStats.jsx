import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { TrendingUp, TrendingDown, Activity, Target, Award, Percent } from 'lucide-react';

const GameStats = ({ stats = {} }) => {
  const {
    handsPlayed = 0,
    handsWon = 0,
    handsLost = 0,
    handsPushed = 0,
    totalBet = 0,
    totalWinnings = 0,
    correctStrategies = 0,
    incorrectStrategies = 0,
    correctDeviations = 0,
    incorrectDeviations = 0,
    startingBalance = 1000,
    currentBalance = 1000,
    highestBalance = 1000,
    lowestBalance = 1000
  } = stats;

  const winRate = handsPlayed > 0 ? ((handsWon / handsPlayed) * 100).toFixed(1) : 0;
  const strategyAccuracy = (correctStrategies + incorrectStrategies) > 0
    ? ((correctStrategies / (correctStrategies + incorrectStrategies)) * 100).toFixed(1)
    : 0;
  const deviationAccuracy = (correctDeviations + incorrectDeviations) > 0
    ? ((correctDeviations / (correctDeviations + incorrectDeviations)) * 100).toFixed(1)
    : 0;
  const netProfit = currentBalance - startingBalance;
  const roi = totalBet > 0 ? ((netProfit / totalBet) * 100).toFixed(1) : 0;

  return (
    <Card className="w-full">
      <CardContent className="pt-6">
        <h3 className="text-lg font-semibold mb-4">Session Statistics</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-500" />
              <span className="text-sm font-medium">Performance</span>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Hands Played:</span>
                <span className="font-medium">{handsPlayed}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Win Rate:</span>
                <Badge variant={winRate >= 50 ? "success" : "destructive"}>
                  {winRate}%
                </Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Wins/Losses:</span>
                <span className="font-medium">{handsWon}/{handsLost}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Pushes:</span>
                <span className="font-medium">{handsPushed}</span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-green-500" />
              <span className="text-sm font-medium">Financials</span>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Current Balance:</span>
                <span className="font-medium">${currentBalance}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Net Profit:</span>
                <Badge variant={netProfit >= 0 ? "success" : "destructive"}>
                  {netProfit >= 0 ? '+' : ''}{netProfit}
                </Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">ROI:</span>
                <Badge variant={roi >= 0 ? "success" : "destructive"}>
                  {roi}%
                </Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">High/Low:</span>
                <span className="font-medium text-xs">
                  ${highestBalance}/${lowestBalance}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-purple-500" />
              <span className="text-sm font-medium">Accuracy</span>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Strategy:</span>
                <Badge variant={strategyAccuracy >= 80 ? "success" : "destructive"}>
                  {strategyAccuracy}%
                </Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Correct/Total:</span>
                <span className="font-medium text-xs">
                  {correctStrategies}/{correctStrategies + incorrectStrategies}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Deviations:</span>
                <Badge variant={deviationAccuracy >= 70 ? "success" : "destructive"}>
                  {deviationAccuracy}%
                </Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Correct/Total:</span>
                <span className="font-medium text-xs">
                  {correctDeviations}/{correctDeviations + incorrectDeviations}
                </span>
              </div>
            </div>
          </div>
        </div>

        <Separator className="my-4" />

        <div className="flex gap-2 flex-wrap">
          {winRate >= 50 && (
            <Badge variant="success" className="flex items-center gap-1">
              <Award className="w-3 h-3" />
              Winning Session
            </Badge>
          )}
          {strategyAccuracy >= 90 && (
            <Badge variant="success" className="flex items-center gap-1">
              <Target className="w-3 h-3" />
              Strategy Master
            </Badge>
          )}
          {deviationAccuracy >= 80 && (
            <Badge variant="success" className="flex items-center gap-1">
              <Percent className="w-3 h-3" />
              Deviation Expert
            </Badge>
          )}
          {handsPlayed >= 100 && (
            <Badge variant="secondary" className="flex items-center gap-1">
              <Activity className="w-3 h-3" />
              Centurion
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default GameStats;