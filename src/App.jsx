import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Toaster } from '@/components/ui/sonner';

import GameSimulator from './pages/GameSimulator';
import CardCountingTrainer from './pages/CardCountingTrainer';
import BasicStrategyTrainer from './pages/BasicStrategyTrainer';
import DeviationPractice from './pages/DeviationPractice';
import BetSizingPractice from './pages/BetSizingPractice';
import StrategyCharts from './pages/StrategyCharts';
import Home from './pages/Home';

import {
  Dices,
  Calculator,
  BookOpen,
  TrendingUp,
  DollarSign,
  Settings,
  Moon,
  Sun,
  FileText,
  Github,
  Home as HomeIcon
} from 'lucide-react';

const REPO_URL = 'https://github.com/sirDevelop/blackjack-trainer';

function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [activeTab, setActiveTab] = useState('home');
  // Set when a chart cell is clicked; the drill picks it up on mount.
  const [focusRequest, setFocusRequest] = useState(null);

  const navigate = (tab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const practiceHand = (table, row, upcard) => {
    setFocusRequest({ table, row, upcard, id: Date.now() });
    setActiveTab('strategy');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const [settings, setSettings] = useState({
    numberOfDecks: 6,
    minBet: 10,
    maxBet: 1000,
    startingBalance: 1000,
    showCounts: false,
    showStrategy: true,
    enableDeviations: true,
    penetration: 0.75
  });

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    document.documentElement.classList.toggle('dark');
  };

  return (
    <div className={`min-h-screen bg-gradient-to-br from-green-50 to-green-100 dark:from-gray-900 dark:to-gray-800 ${darkMode ? 'dark' : ''}`}>
      <Toaster />

      <header className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="flex items-center gap-3 text-left rounded-md focus-visible:outline-2 focus-visible:outline-green-600"
              aria-label="Blackjack Card Counting Trainer: home"
            >
              <Dices className="w-8 h-8 text-green-600 dark:text-green-400" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Blackjack Card Counting Trainer
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Master Basic Strategy & Card Counting
                </p>
              </div>
            </button>

            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" asChild>
                <a href={REPO_URL} target="_blank" rel="noreferrer" aria-label="Source code on GitHub">
                  <Github className="w-5 h-5" />
                </a>
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleDarkMode}
                aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4 sm:grid-cols-7 mb-6">
            <TabsTrigger value="home" className="flex items-center gap-2" aria-label="Home">
              <HomeIcon className="w-4 h-4" />
              <span className="hidden sm:inline">Home</span>
            </TabsTrigger>
            <TabsTrigger value="game" className="flex items-center gap-2">
              <Dices className="w-4 h-4" />
              <span className="hidden sm:inline">Game</span>
            </TabsTrigger>
            <TabsTrigger value="counting" className="flex items-center gap-2">
              <Calculator className="w-4 h-4" />
              <span className="hidden sm:inline">Counting</span>
            </TabsTrigger>
            <TabsTrigger value="strategy" className="flex items-center gap-2">
              <BookOpen className="w-4 h-4" />
              <span className="hidden sm:inline">Strategy</span>
            </TabsTrigger>
            <TabsTrigger value="deviations" className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              <span className="hidden sm:inline">Deviations</span>
            </TabsTrigger>
            <TabsTrigger value="betting" className="flex items-center gap-2">
              <DollarSign className="w-4 h-4" />
              <span className="hidden sm:inline">Betting</span>
            </TabsTrigger>
            <TabsTrigger value="charts" className="flex items-center gap-2">
              <FileText className="w-4 h-4" />
              <span className="hidden sm:inline">Charts</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="home">
            <Home onNavigate={navigate} />
          </TabsContent>

          <TabsContent value="game" className="space-y-6">
            <GameSimulator settings={settings} />
          </TabsContent>

          <TabsContent value="counting" className="space-y-6">
            <CardCountingTrainer settings={settings} />
          </TabsContent>

          <TabsContent value="strategy" className="space-y-6">
            <BasicStrategyTrainer
              focusRequest={focusRequest}
              onFocusHandled={() => setFocusRequest(null)}
            />
          </TabsContent>

          <TabsContent value="deviations" className="space-y-6">
            <DeviationPractice settings={settings} />
          </TabsContent>

          <TabsContent value="betting" className="space-y-6">
            <BetSizingPractice settings={settings} />
          </TabsContent>

          <TabsContent value="charts" className="space-y-6">
            <StrategyCharts onPracticeHand={practiceHand} />
          </TabsContent>
        </Tabs>

        {activeTab !== 'home' && (
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Settings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="show-counts">Show Counts</Label>
                <Switch
                  id="show-counts"
                  checked={settings.showCounts}
                  onCheckedChange={(checked) =>
                    setSettings({ ...settings, showCounts: checked })
                  }
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="show-strategy">Show Strategy Hints</Label>
                <Switch
                  id="show-strategy"
                  checked={settings.showStrategy}
                  onCheckedChange={(checked) =>
                    setSettings({ ...settings, showStrategy: checked })
                  }
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="enable-deviations">Enable Deviations</Label>
                <Switch
                  id="enable-deviations"
                  checked={settings.enableDeviations}
                  onCheckedChange={(checked) =>
                    setSettings({ ...settings, enableDeviations: checked })
                  }
                />
              </div>
            </div>
          </CardContent>
        </Card>
        )}
      </main>

      <footer className="mt-16 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
        <div className="container mx-auto px-4 py-6">
          <div className="flex justify-between items-center text-sm text-gray-500 dark:text-gray-400">
            <div>
              © 2026 Blackjack Trainer. For education only; not gambling advice.
            </div>
            <div className="flex gap-4">
              <a href={REPO_URL} target="_blank" rel="noreferrer" className="hover:text-gray-700 dark:hover:text-gray-300">
                Source on GitHub
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App
