import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Download,
  ChevronRight,
  BookOpen,
  Info,
  FileText,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { toast } from 'sonner';

const StrategyCharts = () => {
  const [selectedChart, setSelectedChart] = useState('basic');

  const handleDownload = (chartType) => {
    toast.success(`Downloading ${chartType} chart...`);
    // In a real app, this would trigger actual file download
  };

  const basicStrategyData = {
    hard: {
      title: 'Hard Totals',
      data: [
        { total: '17-21', '2': 'S', '3': 'S', '4': 'S', '5': 'S', '6': 'S', '7': 'S', '8': 'S', '9': 'S', '10': 'S', 'A': 'S' },
        { total: '16', '2': 'S', '3': 'S', '4': 'S', '5': 'S', '6': 'S', '7': 'H', '8': 'H', '9': 'H', '10': 'H', 'A': 'H' },
        { total: '15', '2': 'S', '3': 'S', '4': 'S', '5': 'S', '6': 'S', '7': 'H', '8': 'H', '9': 'H', '10': 'H', 'A': 'H' },
        { total: '14', '2': 'S', '3': 'S', '4': 'S', '5': 'S', '6': 'S', '7': 'H', '8': 'H', '9': 'H', '10': 'H', 'A': 'H' },
        { total: '13', '2': 'S', '3': 'S', '4': 'S', '5': 'S', '6': 'S', '7': 'H', '8': 'H', '9': 'H', '10': 'H', 'A': 'H' },
        { total: '12', '2': 'H', '3': 'H', '4': 'S', '5': 'S', '6': 'S', '7': 'H', '8': 'H', '9': 'H', '10': 'H', 'A': 'H' },
        { total: '11', '2': 'D', '3': 'D', '4': 'D', '5': 'D', '6': 'D', '7': 'D', '8': 'D', '9': 'D', '10': 'D', 'A': 'H' },
        { total: '10', '2': 'D', '3': 'D', '4': 'D', '5': 'D', '6': 'D', '7': 'D', '8': 'D', '9': 'D', '10': 'H', 'A': 'H' },
        { total: '9', '2': 'H', '3': 'D', '4': 'D', '5': 'D', '6': 'D', '7': 'H', '8': 'H', '9': 'H', '10': 'H', 'A': 'H' },
        { total: '5-8', '2': 'H', '3': 'H', '4': 'H', '5': 'H', '6': 'H', '7': 'H', '8': 'H', '9': 'H', '10': 'H', 'A': 'H' }
      ]
    },
    soft: {
      title: 'Soft Totals',
      data: [
        { total: 'A,9', '2': 'S', '3': 'S', '4': 'S', '5': 'S', '6': 'S', '7': 'S', '8': 'S', '9': 'S', '10': 'S', 'A': 'S' },
        { total: 'A,8', '2': 'S', '3': 'S', '4': 'S', '5': 'S', '6': 'Ds', '7': 'S', '8': 'S', '9': 'S', '10': 'S', 'A': 'S' },
        { total: 'A,7', '2': 'Ds', '3': 'Ds', '4': 'Ds', '5': 'Ds', '6': 'Ds', '7': 'S', '8': 'S', '9': 'H', '10': 'H', 'A': 'H' },
        { total: 'A,6', '2': 'H', '3': 'D', '4': 'D', '5': 'D', '6': 'D', '7': 'H', '8': 'H', '9': 'H', '10': 'H', 'A': 'H' },
        { total: 'A,5', '2': 'H', '3': 'H', '4': 'D', '5': 'D', '6': 'D', '7': 'H', '8': 'H', '9': 'H', '10': 'H', 'A': 'H' },
        { total: 'A,4', '2': 'H', '3': 'H', '4': 'D', '5': 'D', '6': 'D', '7': 'H', '8': 'H', '9': 'H', '10': 'H', 'A': 'H' },
        { total: 'A,3', '2': 'H', '3': 'H', '4': 'H', '5': 'D', '6': 'D', '7': 'H', '8': 'H', '9': 'H', '10': 'H', 'A': 'H' },
        { total: 'A,2', '2': 'H', '3': 'H', '4': 'H', '5': 'D', '6': 'D', '7': 'H', '8': 'H', '9': 'H', '10': 'H', 'A': 'H' }
      ]
    },
    pairs: {
      title: 'Pairs',
      data: [
        { total: 'A,A', '2': 'SP', '3': 'SP', '4': 'SP', '5': 'SP', '6': 'SP', '7': 'SP', '8': 'SP', '9': 'SP', '10': 'SP', 'A': 'SP' },
        { total: '10,10', '2': 'S', '3': 'S', '4': 'S', '5': 'S', '6': 'S', '7': 'S', '8': 'S', '9': 'S', '10': 'S', 'A': 'S' },
        { total: '9,9', '2': 'SP', '3': 'SP', '4': 'SP', '5': 'SP', '6': 'SP', '7': 'S', '8': 'SP', '9': 'SP', '10': 'S', 'A': 'S' },
        { total: '8,8', '2': 'SP', '3': 'SP', '4': 'SP', '5': 'SP', '6': 'SP', '7': 'SP', '8': 'SP', '9': 'SP', '10': 'SP', 'A': 'SP' },
        { total: '7,7', '2': 'SP', '3': 'SP', '4': 'SP', '5': 'SP', '6': 'SP', '7': 'SP', '8': 'H', '9': 'H', '10': 'H', 'A': 'H' },
        { total: '6,6', '2': 'SP', '3': 'SP', '4': 'SP', '5': 'SP', '6': 'SP', '7': 'H', '8': 'H', '9': 'H', '10': 'H', 'A': 'H' },
        { total: '5,5', '2': 'D', '3': 'D', '4': 'D', '5': 'D', '6': 'D', '7': 'D', '8': 'D', '9': 'D', '10': 'H', 'A': 'H' },
        { total: '4,4', '2': 'H', '3': 'H', '4': 'H', '5': 'SP', '6': 'SP', '7': 'H', '8': 'H', '9': 'H', '10': 'H', 'A': 'H' },
        { total: '3,3', '2': 'SP', '3': 'SP', '4': 'SP', '5': 'SP', '6': 'SP', '7': 'SP', '8': 'H', '9': 'H', '10': 'H', 'A': 'H' },
        { total: '2,2', '2': 'SP', '3': 'SP', '4': 'SP', '5': 'SP', '6': 'SP', '7': 'SP', '8': 'H', '9': 'H', '10': 'H', 'A': 'H' }
      ]
    }
  };

  const deviationCharts = {
    h17: [
      { count: '+3', hand: '12', dealer: '2', action: 'Stand' },
      { count: '+2', hand: '12', dealer: '3', action: 'Stand' },
      { count: '-1', hand: '12', dealer: '4', action: 'Hit' },
      { count: '0', hand: '13', dealer: '2', action: 'Stand' },
      { count: '-1', hand: '13', dealer: '3', action: 'Stand' },
      { count: '+4', hand: '15', dealer: '10', action: 'Surrender' },
      { count: '0', hand: '16', dealer: '9', action: 'Surrender' },
      { count: '+5', hand: '16', dealer: '10', action: 'Stand' }
    ],
    s17: [
      { count: '+3', hand: '12', dealer: '2', action: 'Stand' },
      { count: '+2', hand: '12', dealer: '3', action: 'Stand' },
      { count: '-1', hand: '12', dealer: '4', action: 'Hit' },
      { count: '-1', hand: '13', dealer: '2', action: 'Stand' },
      { count: '-2', hand: '13', dealer: '3', action: 'Stand' },
      { count: '+4', hand: '15', dealer: '10', action: 'Surrender' },
      { count: '0', hand: '16', dealer: '9', action: 'Surrender' },
      { count: '+5', hand: '16', dealer: '10', action: 'Stand' }
    ]
  };

  const ChartTable = ({ data, title }) => (
    <div className="overflow-x-auto">
      <h3 className="text-lg font-semibold mb-3 text-gray-800 dark:text-white">{title}</h3>
      <table className="w-full border-collapse">
        <thead>
          <tr className="bg-gray-100 dark:bg-gray-700">
            <th className="border border-gray-300 dark:border-gray-600 px-2 py-1 text-sm font-semibold">Hand</th>
            {['2', '3', '4', '5', '6', '7', '8', '9', '10', 'A'].map(dealer => (
              <th key={dealer} className="border border-gray-300 dark:border-gray-600 px-2 py-1 text-sm font-semibold">
                {dealer}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-700">
              <td className="border border-gray-300 dark:border-gray-600 px-2 py-1 font-medium text-sm">
                {row.total}
              </td>
              {['2', '3', '4', '5', '6', '7', '8', '9', '10', 'A'].map(dealer => (
                <td
                  key={dealer}
                  className={`border border-gray-300 dark:border-gray-600 px-2 py-1 text-center text-sm font-semibold
                    ${row[dealer] === 'S' ? 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200' : ''}
                    ${row[dealer] === 'H' ? 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200' : ''}
                    ${row[dealer] === 'D' ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200' : ''}
                    ${row[dealer] === 'Ds' ? 'bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200' : ''}
                    ${row[dealer] === 'SP' ? 'bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200' : ''}
                  `}
                >
                  {row[dealer]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Strategy Charts Reference
            </div>
            <Badge variant="outline">Essential Tools</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-6 p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-0.5" />
              <div>
                <h3 className="font-semibold text-amber-800 dark:text-amber-200 mb-1">
                  Important: Learn Charts in Order!
                </h3>
                <p className="text-sm text-amber-700 dark:text-amber-300">
                  Master Basic Strategy perfectly before moving to deviations. Basic Strategy alone cuts the house edge to ~0.5%.
                </p>
              </div>
            </div>
          </div>

          <Tabs value={selectedChart} onValueChange={setSelectedChart}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="basic">Basic Strategy</TabsTrigger>
              <TabsTrigger value="deviations">Deviations</TabsTrigger>
              <TabsTrigger value="rules">Chart Rules</TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold">Basic Strategy Chart</h2>
                <Button
                  onClick={() => handleDownload('Basic Strategy')}
                  variant="outline"
                  size="sm"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download PDF
                </Button>
              </div>

              <div className="grid gap-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <div className="text-sm space-y-2">
                  <h4 className="font-semibold">Legend:</h4>
                  <div className="flex flex-wrap gap-4">
                    <span className="flex items-center gap-1">
                      <span className="w-6 h-6 bg-red-100 dark:bg-red-900 rounded text-center text-xs font-bold text-red-800 dark:text-red-200">H</span>
                      Hit
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-6 h-6 bg-blue-100 dark:bg-blue-900 rounded text-center text-xs font-bold text-blue-800 dark:text-blue-200">S</span>
                      Stand
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-6 h-6 bg-green-100 dark:bg-green-900 rounded text-center text-xs font-bold text-green-800 dark:text-green-200">D</span>
                      Double (if allowed, otherwise hit)
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-6 h-6 bg-purple-100 dark:bg-purple-900 rounded text-center text-xs font-bold text-purple-800 dark:text-purple-200">Ds</span>
                      Double (if allowed, otherwise stand)
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-6 h-6 bg-yellow-100 dark:bg-yellow-900 rounded text-center text-xs font-bold text-yellow-800 dark:text-yellow-200">SP</span>
                      Split
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-8">
                <ChartTable data={basicStrategyData.hard.data} title={basicStrategyData.hard.title} />
                <ChartTable data={basicStrategyData.soft.data} title={basicStrategyData.soft.title} />
                <ChartTable data={basicStrategyData.pairs.data} title={basicStrategyData.pairs.title} />
              </div>
            </TabsContent>

            <TabsContent value="deviations" className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold">Illustrious 18 Deviations</h2>
                <div className="flex gap-2">
                  <Button
                    onClick={() => handleDownload('H17 Deviations')}
                    variant="outline"
                    size="sm"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    H17
                  </Button>
                  <Button
                    onClick={() => handleDownload('S17 Deviations')}
                    variant="outline"
                    size="sm"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    S17
                  </Button>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">H17 Deviations</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b">
                            <th className="text-left py-2 text-sm">Count</th>
                            <th className="text-left py-2 text-sm">Hand</th>
                            <th className="text-left py-2 text-sm">Dealer</th>
                            <th className="text-left py-2 text-sm">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {deviationCharts.h17.map((row, idx) => (
                            <tr key={idx} className="border-b hover:bg-gray-50 dark:hover:bg-gray-800">
                              <td className="py-2 text-sm font-mono">{row.count}</td>
                              <td className="py-2 text-sm">{row.hand}</td>
                              <td className="py-2 text-sm">{row.dealer}</td>
                              <td className="py-2">
                                <Badge variant={row.action === 'Stand' ? 'default' : row.action === 'Hit' ? 'destructive' : 'secondary'}>
                                  {row.action}
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">S17 Deviations</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b">
                            <th className="text-left py-2 text-sm">Count</th>
                            <th className="text-left py-2 text-sm">Hand</th>
                            <th className="text-left py-2 text-sm">Dealer</th>
                            <th className="text-left py-2 text-sm">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {deviationCharts.s17.map((row, idx) => (
                            <tr key={idx} className="border-b hover:bg-gray-50 dark:hover:bg-gray-800">
                              <td className="py-2 text-sm font-mono">{row.count}</td>
                              <td className="py-2 text-sm">{row.hand}</td>
                              <td className="py-2 text-sm">{row.dealer}</td>
                              <td className="py-2">
                                <Badge variant={row.action === 'Stand' ? 'default' : row.action === 'Hit' ? 'destructive' : 'secondary'}>
                                  {row.action}
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="rules" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Order of Operations</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-4">
                    {[
                      {
                        number: '1',
                        title: 'Can I/Should I Surrender?',
                        description: 'If playing with late surrender, this is only available on first two cards. Cannot surrender after taking a hit.'
                      },
                      {
                        number: '2',
                        title: 'Can I/Should I Split?',
                        description: 'Only available when first two cards are a pair or two ten-valued cards.'
                      },
                      {
                        number: '3',
                        title: 'Can I/Should I Double?',
                        description: 'When basic strategy calls for doubling, you\'re likely to win! Some casinos restrict doubling on certain hands.'
                      },
                      {
                        number: '4',
                        title: 'Should I Hit or Stand?',
                        description: 'The last decision to consider. If other options aren\'t appropriate, choose to hit or stand.'
                      }
                    ].map((rule, idx) => (
                      <div key={idx} className="flex gap-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                        <div className="flex-shrink-0 w-10 h-10 bg-green-600 text-white rounded-full flex items-center justify-center font-bold">
                          {rule.number}
                        </div>
                        <div>
                          <h4 className="font-semibold mb-1">{rule.title}</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {rule.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Key Memorization Tips</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {[
                      'Always split Aces and 8s',
                      'Never split 10s or 5s',
                      'Always double 11 (except vs Ace in H17)',
                      'Stand on hard 17 and above',
                      'Hit hard 8 and below',
                      'Stand on soft 19 and above',
                      '12 vs 4-6: Stand (dealer busts often)',
                      '16 vs 10: Worst hand in blackjack'
                    ].map((tip, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 mt-0.5 flex-shrink-0" />
                        <span className="text-sm">{tip}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Card className="bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5" />
            <div>
              <h3 className="font-semibold text-blue-800 dark:text-blue-200 mb-2">
                Remember: Perfect Basic Strategy is Essential!
              </h3>
              <p className="text-sm text-blue-700 dark:text-blue-300 mb-3">
                Basic strategy must be perfect before adding card counting. Even one mistake per 100 hands significantly reduces your edge.
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="text-blue-700 border-blue-300">
                  <BookOpen className="w-4 h-4 mr-2" />
                  Practice Basic Strategy
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default StrategyCharts;