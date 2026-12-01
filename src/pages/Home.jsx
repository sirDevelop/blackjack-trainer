import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RULES_LABEL } from '@/utils/basicStrategy';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  Dices,
  DollarSign,
  FileText,
  Lightbulb,
  Repeat,
  Grid3x3,
  TrendingUp,
} from 'lucide-react';

const STRATEGY_PROGRESS_KEY = 'bjt.strategy.v1';

// The order a new player should work through the tabs.
const LEARNING_PATH = [
  {
    tab: 'strategy',
    icon: BookOpen,
    title: 'Learn basic strategy',
    what: 'Drill the best play for every starting hand against every dealer upcard. Use Charts as your reference while you learn.',
    why: 'Basic strategy is the mathematically best play for each hand. It cuts the house edge from around 2% for a typical player to about 0.5%. Counting only gives you an edge of around 1%, so if you still make strategy mistakes, they eat that whole edge. Learn this first.',
    goal: '95%+ accuracy over 100 hands, with an empty miss heatmap.',
  },
  {
    tab: 'counting',
    icon: Calculator,
    title: 'Keep the running count',
    what: 'Cards are dealt one at a time. Track the Hi-Lo count: 2–6 are +1, 7–9 are 0, tens and Aces are −1.',
    why: 'The count tells you when the cards left in the shoe favor you. When more tens and Aces remain, you get more blackjacks (paid 3:2) and the dealer busts more often. This is where a player’s edge over the casino comes from.',
    goal: 'Your count matches the real count at the end of a deck, at speed.',
  },
  {
    tab: 'deviations',
    icon: TrendingUp,
    title: 'Use the count to change plays',
    what: 'Divide the running count by decks left to get the true count, then learn the handful of hands where it changes the right play.',
    why: 'A running count of +6 means little with six decks left but a lot with one, and the true count corrects for that. Once you know it, a few hands have a different best play. These index plays add a real slice of extra edge.',
    goal: 'You know each index play (e.g. stand 16 vs 10 at a true count of 0 or more).',
  },
  {
    tab: 'betting',
    icon: DollarSign,
    title: 'Size your bets',
    what: 'Bet the minimum when the count is neutral or negative and raise your bet as the true count rises.',
    why: 'Knowing the count only makes money if you bet more when you have the edge. With flat bets the edge you found is almost worthless. Raising bets with the count turns it into profit, and sizing them to your bankroll keeps a bad run from wiping you out.',
    goal: 'You can name the right bet for any true count without thinking.',
  },
  {
    tab: 'game',
    icon: Dices,
    title: 'Put it all together',
    what: 'Play full hands at the table while keeping the count, sizing bets and making every decision. Turn hints off when you’re ready.',
    why: 'At a real table you do all of this at once, at dealer speed. Skills that work one at a time often break down when combined. Playing full hands builds the speed and automatic habits you need.',
    goal: 'Clean sessions with hints turned off.',
  },
];

const DRILL_FEATURES = [
  {
    icon: Lightbulb,
    title: 'Every answer is explained',
    text: 'You see why the play is right and where it sits on the chart, so you learn the pattern instead of memorizing cells.',
  },
  {
    icon: Repeat,
    title: 'Missed hands come back',
    text: 'Hands you get wrong are dealt again a few hands later, then less often as you get them right, until they stick.',
  },
  {
    icon: Grid3x3,
    title: 'See where you miss',
    text: 'A heatmap shows your weak spots. Click any cell, there or on the charts, to drill just that hand.',
  },
];

const SHORTCUTS = [
  ['H', 'Hit'],
  ['S', 'Stand'],
  ['D', 'Double'],
  ['P', 'Split'],
  ['R', 'Surrender'],
  ['Enter', 'Next hand'],
];

const readStrategyProgress = () => {
  try {
    return JSON.parse(localStorage.getItem(STRATEGY_PROGRESS_KEY))?.stats ?? null;
  } catch {
    return null;
  }
};

const Home = ({ onNavigate }) => {
  const progress = readStrategyProgress();
  const hasProgress = progress?.hands > 0;
  const accuracy = hasProgress ? Math.round((progress.correct / progress.hands) * 100) : null;

  return (
    <div className="space-y-10">
      {/* Hero */}
      <section className="overflow-hidden rounded-2xl bg-emerald-800 text-white shadow-sm">
        <div className="grid gap-8 px-6 py-10 sm:px-10 md:grid-cols-[1.4fr_1fr] md:items-center md:py-14">
          <div>
            <p className="mb-3 text-sm font-semibold uppercase tracking-wider text-emerald-200">
              Free blackjack trainer
            </p>
            <h2 className="text-3xl font-bold leading-tight sm:text-4xl">
              Learn to play every blackjack hand correctly, then learn to count cards.
            </h2>
            <p className="mt-4 max-w-xl text-lg text-emerald-50">
              Practice basic strategy, card counting and bet sizing in short drills.
              When you get something wrong, you’ll see why, and that hand comes back
              until you’ve learned it.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button size="lg" variant="secondary" onClick={() => onNavigate('strategy')}>
                {hasProgress ? 'Continue the strategy drill' : 'Start with basic strategy'}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="border-emerald-300 bg-transparent text-white hover:bg-emerald-700 hover:text-white"
                onClick={() => onNavigate('game')}
              >
                Play a hand
              </Button>
            </div>
            {hasProgress && (
              <p className="mt-4 text-sm text-emerald-200">
                Welcome back: {progress.hands} hands practiced, {accuracy}% correct.
              </p>
            )}
          </div>

          {/* Example of the drill's feedback */}
          <div aria-hidden="true" className="hidden md:block">
            <div className="rounded-xl bg-white/10 p-5 ring-1 ring-white/20">
              <div className="mb-4 flex items-end justify-center gap-6">
                <div className="text-center">
                  <div className="mb-1 text-[11px] uppercase tracking-wide text-emerald-200">Dealer</div>
                  <MiniCard rank="5" suit="♦" red />
                </div>
                <div className="text-center">
                  <div className="mb-1 text-[11px] uppercase tracking-wide text-emerald-200">You</div>
                  <div className="flex gap-1.5">
                    <MiniCard rank="10" suit="♠" />
                    <MiniCard rank="3" suit="♥" red />
                  </div>
                </div>
              </div>
              <div className="rounded-lg bg-white p-3 text-sm text-gray-800">
                <div className="font-semibold text-emerald-700">Correct: Stand</div>
                <p className="mt-1 text-gray-600">
                  The dealer shows a 5, a bust card: they must hit to 17 and bust often.
                  Don’t risk busting yourself.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Who it's for */}
      <section className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="pt-6">
            <h3 className="font-semibold">New to blackjack strategy?</h3>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              Start with step 1. Basic strategy alone cuts the house edge to around half a percent,
              and it’s the foundation for everything else here.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <h3 className="font-semibold">Already know the chart?</h3>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              Run a quick strategy drill to find any leaks, then move on to counting, index plays
              and bet sizing.
            </p>
          </CardContent>
        </Card>
      </section>

      {/* How to use it */}
      <section>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">How to use it</h2>
        <p className="mt-1 text-gray-600 dark:text-gray-300">
          Work through the tabs in this order. Each step builds on the one before it, so move on
          once you hit that step’s goal.
        </p>
        <ol className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {LEARNING_PATH.map((step, i) => {
            const Icon = step.icon;
            return (
              <li key={step.tab}>
                <button
                  type="button"
                  onClick={() => onNavigate(step.tab)}
                  className="group flex h-full w-full flex-col rounded-xl border border-gray-200 bg-white p-5 text-left shadow-sm transition hover:border-emerald-400 hover:shadow-md focus-visible:outline-2 focus-visible:outline-emerald-600 dark:border-gray-700 dark:bg-gray-900 dark:hover:border-emerald-500"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-sm font-bold text-white">
                      {i + 1}
                    </span>
                    <Icon className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
                    <h3 className="font-semibold text-gray-900 dark:text-white">{step.title}</h3>
                  </div>
                  <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">{step.what}</p>
                  <p className="mt-3 flex-1 rounded-md bg-emerald-50 p-3 text-sm text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-100">
                    <span className="font-semibold">Why it matters: </span>
                    {step.why}
                  </p>
                  <p className="mt-3 text-sm">
                    <span className="font-medium text-gray-900 dark:text-white">Goal: </span>
                    <span className="text-gray-600 dark:text-gray-300">{step.goal}</span>
                  </p>
                  <span className="mt-4 inline-flex items-center text-sm font-medium text-emerald-700 group-hover:underline dark:text-emerald-400">
                    Open {step.tab === 'game' ? 'the table' : `the ${step.tab} tab`}
                    <ArrowRight className="ml-1 h-4 w-4" />
                  </span>
                </button>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => onNavigate('charts')}
              className="group flex h-full w-full flex-col justify-center rounded-xl border border-dashed border-gray-300 p-5 text-left transition hover:border-emerald-400 dark:border-gray-600"
            >
              <div className="flex items-center gap-3">
                <FileText className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
                <h3 className="font-semibold text-gray-900 dark:text-white">Reference charts</h3>
              </div>
              <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                The full strategy and deviation charts, printable. Click any cell to practice that hand.
              </p>
              <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                <span className="font-medium text-gray-900 dark:text-white">Why it matters: </span>
                seeing the whole chart helps you spot the patterns (for example, “stand on 12–16 when
                the dealer shows 2–6”), so you’re not memorizing 300 separate cells.
              </p>
            </button>
          </li>
        </ol>
      </section>

      {/* How the drill works */}
      <section>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">How the strategy drill works</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {DRILL_FEATURES.map((feature) => {
            const { icon: Icon, title, text } = feature;
            return (
            <Card key={title}>
              <CardContent className="pt-6">
                <Icon className="h-6 w-6 text-emerald-700 dark:text-emerald-400" />
                <h3 className="mt-3 font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{text}</p>
              </CardContent>
            </Card>
            );
          })}
        </div>
      </section>

      {/* Shortcuts and rules */}
      <section className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="pt-6">
            <h3 className="font-semibold">Keyboard shortcuts in the drill</h3>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-600 dark:text-gray-300">
              {SHORTCUTS.map(([key, label]) => (
                <li key={key} className="flex items-center gap-1.5">
                  <kbd className="rounded border border-gray-300 bg-gray-50 px-1.5 py-0.5 font-mono text-xs text-gray-800 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100">
                    {key}
                  </kbd>
                  {label}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <h3 className="font-semibold">Table rules used</h3>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              {RULES_LABEL}. These are common rules in US casinos. Your progress is saved in this
              browser only; there’s no account or sign-up.
            </p>
          </CardContent>
        </Card>
      </section>

      <p className="text-center text-sm text-gray-500 dark:text-gray-400">
        For learning and practice only. No real money is involved, and nothing here is gambling advice.
      </p>
    </div>
  );
};

const MiniCard = ({ rank, suit, red = false }) => (
  <div
    className={`flex h-16 w-11 flex-col items-center justify-center rounded-md bg-white font-bold shadow ${
      red ? 'text-red-600' : 'text-gray-900'
    }`}
  >
    <span className="text-lg leading-none">{rank}</span>
    <span className="text-lg leading-none">{suit}</span>
  </div>
);

export default Home;
