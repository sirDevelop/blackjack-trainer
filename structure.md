# Project Structure

```
blackjack-trainer/
├── .github/workflows/deploy.yml # Lint, test, build, deploy to GitHub Pages
├── public/                     # Static assets
│   └── favicon.svg
│
├── src/                       # Source code
│   ├── components/            # Reusable React components
│   │   ├── ui/               # shadcn/ui components
│   │   │   ├── badge.jsx
│   │   │   ├── button.jsx
│   │   │   ├── card.jsx
│   │   │   ├── dialog.jsx
│   │   │   ├── input.jsx
│   │   │   ├── label.jsx
│   │   │   ├── select.jsx
│   │   │   ├── separator.jsx
│   │   │   ├── slider.jsx
│   │   │   ├── sonner.jsx
│   │   │   ├── switch.jsx
│   │   │   └── tabs.jsx
│   │   │
│   │   ├── BasicStrategyHelper.jsx    # Basic strategy hints and feedback
│   │   ├── BetSizingTrainer.jsx      # Bet sizing practice component
│   │   ├── CountingDisplay.jsx       # Card counting display with controls
│   │   ├── DeviationTrainer.jsx      # Deviation practice component
│   │   ├── GameControls.jsx          # Game action buttons and betting
│   │   ├── GameStats.jsx             # Session statistics display
│   │   ├── Hand.jsx                  # Card hand display component
│   │   └── PlayingCard.jsx           # Individual playing card component
│   │
│   ├── hooks/                        # Custom React hooks
│   │   └── useBlackjackGame.js      # Main game logic hook
│   │
│   ├── lib/                          # Library utilities
│   │   └── utils.js                 # Utility functions (shadcn)
│   │
│   ├── pages/                        # Page components (main modules)
│   │   ├── BasicStrategyTrainer.jsx # Basic strategy training page
│   │   ├── BetSizingPractice.jsx   # Bet sizing practice page
│   │   ├── CardCountingTrainer.jsx  # Card counting trainer page
│   │   ├── DeviationPractice.jsx    # Deviation practice page
│   │   └── GameSimulator.jsx        # Main game simulator page
│   │
│   ├── utils/                        # Game logic utilities
│   │   ├── basicStrategy.js         # Strategy tables, explanations, deviations (source of truth)
│   │   ├── drill.js                 # Chart rows, hand generation, spaced repetition
│   │   ├── *.test.js                # Vitest unit tests
│   │   ├── constants.js             # Game constants and enums
│   │   ├── deck.js                  # Card and deck classes
│   │   └── gameLogic.js             # Core game logic functions
│   │
│   ├── App.jsx                       # Main application component
│   ├── index.css                    # Global styles with Tailwind
│   └── main.jsx                     # Application entry point
│
├── .env                              # Environment variables
├── .env.example                     # Environment variables example
├── .gitignore                       # Git ignore file
├── components.json                  # shadcn/ui configuration
├── jsconfig.json                    # JavaScript configuration
├── index.html                       # HTML entry point
├── package.json                     # Project dependencies
├── package-lock.json                # Locked dependencies
├── postcss.config.js                # PostCSS configuration
├── README.md                        # Project documentation
├── structure.md                     # This file
├── tailwind.config.js               # Tailwind CSS configuration
└── vite.config.js                   # Vite configuration
```

## Architecture Overview

### Component Hierarchy

```
App.jsx
├── Header (with dark mode toggle)
├── Tabs
│   ├── GameSimulator
│   │   ├── Hand (Dealer)
│   │   ├── Hand (Player)
│   │   ├── GameControls
│   │   ├── CountingDisplay
│   │   ├── BasicStrategyHelper
│   │   ├── DeviationTrainer
│   │   ├── BetSizingTrainer
│   │   └── GameStats
│   │
│   ├── CardCountingTrainer
│   │   ├── PlayingCard
│   │   └── Statistics
│   │
│   ├── BasicStrategyTrainer
│   │   ├── PlayingCard
│   │   └── Progress
│   │
│   ├── DeviationPractice
│   │   ├── PlayingCard
│   │   └── Statistics
│   │
│   └── BetSizingPractice
│       └── Performance Stats
│
├── Settings Panel
└── Footer
```

### Data Flow

1. **Game State**: Managed by `useBlackjackGame` hook
2. **Settings**: Passed down from App component as props
3. **User Actions**: Handled by callbacks passed to components
4. **Statistics**: Tracked locally in each module

### Key Files

#### Core Logic
- `utils/gameLogic.js`: Contains all game calculations
- `utils/basicStrategy.js`: Strategy tables and deviation logic
- `utils/deck.js`: Card deck management
- `hooks/useBlackjackGame.js`: Stateful game logic

#### UI Components
- `components/PlayingCard.jsx`: Visual card representation
- `components/Hand.jsx`: Hand display with value calculation
- `components/GameControls.jsx`: Action buttons and betting interface

#### Training Modules
- `pages/GameSimulator.jsx`: Full game with all features
- `pages/CardCountingTrainer.jsx`: Focused counting practice
- `pages/BasicStrategyTrainer.jsx`: Strategy decision practice
- `pages/DeviationPractice.jsx`: Advanced strategy deviations
- `pages/BetSizingPractice.jsx`: Bankroll management training

### Styling Strategy

- **Tailwind CSS**: Utility-first styling
- **shadcn/ui**: Pre-built accessible components
- **Dark Mode**: Toggle between light and dark themes
- **Responsive Design**: Mobile-first approach

### State Management

- **Local State**: React hooks (useState, useEffect)
- **Game State**: Custom hook (useBlackjackGame)
- **Settings**: Lifted state in App component
- **No external state management library needed**

## Development Guidelines

### Adding New Features

1. Create utility functions in `src/utils/`
2. Build reusable components in `src/components/`
3. Implement page-level features in `src/pages/`
4. Use shadcn/ui components when possible
5. Follow existing naming conventions

### Code Style

- Use functional components with hooks
- Implement proper error handling
- Add comments for complex logic
- Keep components focused and single-purpose
- Use descriptive variable names

### Testing Approach

- Manual testing for game logic
- Component isolation for UI testing
- Edge case validation for counting logic
- Performance testing for large deck simulations

### Performance Considerations

- Lazy load heavy components
- Optimize re-renders with React.memo
- Use efficient data structures for deck management
- Minimize state updates in game loop

## Build & Deployment

### Development
```bash
npm run dev
```

### Production Build
```bash
npm run build
```

### Preview Build
```bash
npm run preview
```

### Deployment Options
- Vercel (recommended)
- Netlify
- GitHub Pages
- Any static hosting service

## Future Enhancements

- [ ] Multiple counting systems (KO, Omega II)
- [ ] Tournament mode
- [ ] Progress tracking with localStorage
- [ ] Detailed statistics export
- [ ] Mobile app version
- [ ] Multiplayer practice
- [ ] Voice commands
- [ ] Advanced shuffle tracking