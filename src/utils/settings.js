// App settings with their defaults. Saved settings are merged over these, so
// a new setting gets its default for people who saved before it existed.
export const DEFAULT_SETTINGS = {
  numberOfDecks: 6,
  penetration: 0.75,
  otherPlayers: 2,
  minBet: 10, // one betting unit
  maxBet: 1000,
  startingBalance: 1000,
  showCounts: false,
  showStrategy: false,
  enableDeviations: true,
  feedback: 'instant', // 'instant' (coach mode) | 'shoe' (casino mode: review at shoe end)
  countCheckChance: 0.25, // share of rounds followed by a surprise count check
  askDecks: true,
  trayMarkings: false,
  shoesPerSession: 3,
  readyCountSecs: 40,
};

export const withDefaults = (saved) => ({ ...DEFAULT_SETTINGS, ...(saved ?? {}) });

/** Settings that change the shoe or the seats: changing one starts a fresh table. */
export const tableKey = (s) => [s.numberOfDecks, s.penetration, s.otherPlayers, s.startingBalance].join('|');
