export const SUITS = ['♠', '♥', '♦', '♣'];
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export const CARD_VALUES = {
  'A': 11,
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
  '10': 10,
  'J': 10,
  'Q': 10,
  'K': 10
};

export const COUNTING_VALUES = {
  'A': -1,
  '2': 1,
  '3': 1,
  '4': 1,
  '5': 1,
  '6': 1,
  '7': 0,
  '8': 0,
  '9': 0,
  '10': -1,
  'J': -1,
  'Q': -1,
  'K': -1
};

export const GAME_STATES = {
  WAITING: 'waiting',
  BETTING: 'betting',
  DEALING: 'dealing',
  PLAYER_TURN: 'player_turn',
  DEALER_TURN: 'dealer_turn',
  GAME_OVER: 'game_over'
};

export const PLAYER_ACTIONS = {
  HIT: 'hit',
  STAND: 'stand',
  DOUBLE: 'double',
  SPLIT: 'split',
  SURRENDER: 'surrender',
  INSURANCE: 'insurance'
};

export const HAND_RESULTS = {
  WIN: 'win',
  LOSE: 'lose',
  PUSH: 'push',
  BLACKJACK: 'blackjack',
  BUST: 'bust'
};

export const DEVIATION_INDICES = {
  '16_vs_10': 0,
  '15_vs_10': 4,
  'TT_vs_5': 5,
  'TT_vs_6': 4,
  '10_vs_10': 4,
  '10_vs_A': 3,
  '12_vs_3': 2,
  '12_vs_2': 3,
  '11_vs_A': 1,
  '9_vs_2': 1,
  '9_vs_7': 3,
  '16_vs_9': 5,
  '13_vs_2': -1,
  '13_vs_3': -2,
  '12_vs_4': 0,
  '12_vs_5': -2,
  '12_vs_6': -1,
  'A9_vs_5': 1,
  'A9_vs_6': 1
};