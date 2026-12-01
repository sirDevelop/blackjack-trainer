import React, { useEffect, useState } from 'react';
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

const TABS = [
  { id: 'home', label: 'Home', icon: HomeIcon },
  { id: 'game', label: 'Game', icon: Dices },
  { id: 'counting', label: 'Counting', icon: Calculator },
  { id: 'strategy', label: 'Strategy', icon: BookOpen },
  { id: 'deviations', label: 'Deviations', icon: TrendingUp },
  { id: 'betting', label: 'Betting', icon: DollarSign },
  { id: 'charts', label: 'Charts', icon: FileText },
];

// ?demo=1 turns on a guided tour with set-up hands for showing the app.
const DEMO = new URLSearchParams(window.location.search).has('demo');

// The open tab lives in the URL hash (#game, #strategy, …) so links can point
// at a tab and the back button works.
const tabFromHash = () => {
  const id = window.location.hash.slice(1);
  return TABS.some((t) => t.id === id) ? id : 'home';
};

function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [activeTab, setActiveTab] = useState(tabFromHash);

  useEffect(() => {
    const onHashChange = () => setActiveTab(tabFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Keep the active tab visible in the scrollable mobile tab bar.
  useEffect(() => {
    document
      .querySelector('[role="tab"][data-state="active"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [activeTab]);

  const selectTab = (tab) => {
    if (tab === activeTab) return;
    if (tab === 'home') {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    } else {
      window.location.hash = tab;
    }
    setActiveTab(tab);
  };
  // Set when a chart cell is clicked; the drill picks it up on mount.
  const [focusRequest, setFocusRequest] = useState(null);

  const navigate = (tab) => {
    selectTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const practiceHand = (table, row, upcard) => {
    setFocusRequest({ table, row, upcard, id: Date.now() });
    selectTab('strategy');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const [settings, setSettings] = useState({
    numberOfDecks: 6,
    minBet: 10,
    maxBet: 1000,
    startingBalance: 1000,
    showCounts: false,
    showStrategy: false,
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
        <div className="container mx-auto px-4 py-3 sm:py-4">
          <div className="flex justify-between items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="flex min-w-0 items-center gap-2 sm:gap-3 text-left rounded-md focus-visible:outline-2 focus-visible:outline-green-600"
              aria-label="Blackjack Card Counting Trainer: home"
            >
              <Dices className="w-7 h-7 shrink-0 sm:w-8 sm:h-8 text-green-600 dark:text-green-400" />
              <div className="min-w-0">
                <h1 className="truncate text-lg sm:text-2xl font-bold text-gray-900 dark:text-white">
                  Blackjack Card Counting Trainer
                </h1>
                <p className="hidden sm:block text-sm text-gray-500 dark:text-gray-400">
                  Master Basic Strategy & Card Counting
                </p>
              </div>
            </button>

            <div className="flex shrink-0 items-center gap-1 sm:gap-4">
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

      {DEMO && (
        <div className="border-b border-violet-200 bg-violet-50 dark:border-violet-900 dark:bg-violet-950/60">
          <div className="container mx-auto flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 text-sm text-violet-950 dark:text-violet-100">
            <span className="font-semibold">Demo tour</span>
            <button type="button" onClick={() => practiceHand('hard', '12', '3')} className="underline underline-offset-2 hover:no-underline">
              1. Strategy drill: try 12 vs 3
            </button>
            <button type="button" onClick={() => navigate('game')} className="underline underline-offset-2 hover:no-underline">
              2. Game: three hands where the count changes the play
            </button>
            <a href={window.location.pathname} className="ml-auto text-violet-700 hover:underline dark:text-violet-300">
              Exit demo
            </a>
          </div>
        </div>
      )}

      <main className="container mx-auto px-4 py-4 sm:py-8">
        <Tabs value={activeTab} onValueChange={selectTab} className="w-full">
          <div className="sticky top-0 z-20 -mx-4 mb-4 bg-green-50/95 px-4 py-2 backdrop-blur dark:bg-gray-900/95 sm:static sm:mx-0 sm:mb-6 sm:bg-transparent sm:p-0 sm:backdrop-blur-none sm:dark:bg-transparent">
            <TabsList className="flex h-auto w-full justify-start gap-1 overflow-x-auto [scrollbar-width:none] lg:grid lg:grid-cols-7">
              {TABS.map((tab) => {
                const TabIcon = tab.icon;
                return (
                  <TabsTrigger key={tab.id} value={tab.id} className="flex shrink-0 items-center gap-1.5 px-3 py-1.5">
                    <TabIcon className="h-4 w-4" aria-hidden="true" />
                    {tab.label}
                  </TabsTrigger>
                );
              })}
            </TabsList>
          </div>

          <TabsContent value="home">
            <Home onNavigate={navigate} />
          </TabsContent>

          <TabsContent value="game" className="space-y-6">
            <GameSimulator
              settings={settings}
              demo={DEMO}
              onSettingsChange={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
            />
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
              <div className="flex flex-row-reverse items-center justify-end gap-3">
                <Label htmlFor="show-counts">Show the real count at the table</Label>
                <Switch
                  id="show-counts"
                  checked={settings.showCounts}
                  onCheckedChange={(checked) =>
                    setSettings({ ...settings, showCounts: checked })
                  }
                />
              </div>
              <div className="flex flex-row-reverse items-center justify-end gap-3">
                <Label htmlFor="show-strategy">Show the right play before I act</Label>
                <Switch
                  id="show-strategy"
                  checked={settings.showStrategy}
                  onCheckedChange={(checked) =>
                    setSettings({ ...settings, showStrategy: checked })
                  }
                />
              </div>
              <div className="flex flex-row-reverse items-center justify-end gap-3">
                <Label htmlFor="enable-deviations">Grade using the count</Label>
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

      <footer className="mt-10 sm:mt-16 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-wrap justify-between items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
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
