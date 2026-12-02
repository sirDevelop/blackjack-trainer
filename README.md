# Blackjack Trainer

[![CI and deploy](https://github.com/sirDevelop/blackjack-trainer/actions/workflows/deploy.yml/badge.svg)](https://github.com/sirDevelop/blackjack-trainer/actions/workflows/deploy.yml)

**Live:** https://sirdevelop.github.io/blackjack-trainer/
**Guided demo:** https://sirdevelop.github.io/blackjack-trainer/?demo=1#game
(three set-up hands where the count changes the right play, a surprise count
check and an end-of-shoe review, in about a minute; sample history fills the
Review and Journal tabs, and none of it touches your real progress.
[Replay the hands in casino mode](https://sirdevelop.github.io/blackjack-trainer/?demo=1&casino=1#game)
to see the same hands with no feedback until the shoe ends.)

![The in-game coach catching a count-based play: basic strategy says hit 10 vs K, but at true count +4 the count says double](docs/screenshot-game.png)

![End-of-shoe review: accuracy by area, the index play that was missed, and how each count check went](docs/screenshot-shoe-review.png)

![The Review tab: accuracy across recent shoes and the spots missed most often](docs/screenshot-review.png)

![The strategy drill explaining a missed hand, with the chart row highlighted and a heatmap of misses](docs/screenshot-strategy.png)

A browser trainer for blackjack basic strategy, Hi-Lo card counting, count-based
deviations and bet sizing. Built with React 19, Vite, Tailwind and shadcn/ui.

## What makes it different

Most free trainers tell you *that* you were wrong. This one is built to make the
chart stick:

- **Every answer is explained.** Feedback shows the reason for the correct play
  ("the dealer shows a 5, a bust card…") and the chart row with the deciding
  cell highlighted.
- **Missed hands come back.** A small Leitner-style spaced-repetition scheduler
  re-deals each missed hand 3, then 8, then 20 hands later, and drops it back to
  the start on another miss.
- **See where you miss.** A heatmap over the strategy chart shows your misses;
  click any cell (or any cell on the reference charts) to drill that hand
  against every upcard.
- **Only legal moves.** Split is disabled unless you hold a pair; keyboard
  shortcuts (H · S · D · P · R, Enter for next) keep the drill fast.

## One source of truth

`src/utils/basicStrategy.js` holds the strategy tables (6 decks, dealer hits
soft 17, double after split, late surrender) using standard chart codes
(`D` = double else hit, `Ds` = double else stand, `Rp` = surrender else split…).
The drill, the in-game hints, the printable charts and the deviation table are
all generated from those tables and the `DEVIATIONS` list, so they can't drift
apart.

## Tests

```bash
npm test
```

Vitest covers the in-game decision grading (count-aware index plays,
insurance and bet sizing), the strategy engine (including regressions for face-card upcards
and the double/surrender fallbacks), Hi-Lo counting, dealer rules and payouts.
A seeded property test checks that for **every** chart cell the drill's hand
generator deals a hand that maps back to that exact cell.

## Accounts (optional)

Sign in with Google, GitHub or Discord to keep progress across devices. Auth and
storage run on Supabase; each person gets a profile on first sign-in, and row
level security keeps every account's data private. Without the two
`VITE_SUPABASE_*` values (see `.env.example` and `TODO.md`) the sign-in button is
hidden and everything stays in the browser, as before.

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run lint
npm run build
```

Every push to `master` runs lint, tests and the build in GitHub Actions, then
deploys `dist/` to GitHub Pages.

## Modules

| Tab | What you practice |
|---|---|
| Game | Full shoes at a table with other players, a discard tray and a cut card that moves. A decision coach grades every bet, insurance decision and play against basic strategy and the Hi-Lo true count. Surprise count checks ask your running count, decks left and true count; every shoe ends with a review. Casino mode holds all feedback until the shoe is over |
| Counting | Readiness check (deck countdown, flashcards, true count; pass/fail is saved), running count (self-paced or timed), deck estimation from the tray, true count and bet |
| Strategy | Basic strategy drill with explanations, review and heatmap |
| Deviations | Illustrious 18 and Fab 4 index plays at a given true count |
| Betting | Bet ramps by true count, with Kelly sizing |
| Charts | Printable strategy and deviation charts; click a cell to drill it |
| Review | Accuracy across saved shoes, most-missed spots, drill and readiness history |
| Journal | For real sessions: bankroll, a pre-session check-in with red flags, live stop-loss/tilt guardrails, a post-session reflection and a discipline score. A busted bankroll locks new sessions |

Press <kbd>?</kbd> anywhere for a cheat sheet. Progress is saved in your
browser (export a backup from Settings), and the built site works offline and
can be installed as an app.

For education only. This is not gambling advice.
