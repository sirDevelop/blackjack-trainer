import { SUITS, RANKS } from './constants';

export class Card {
  constructor(rank, suit) {
    this.rank = rank;
    this.suit = suit;
    this.visible = true;
  }

  toString() {
    return `${this.rank}${this.suit}`;
  }

  hide() {
    this.visible = false;
  }

  reveal() {
    this.visible = true;
  }
}

export class Deck {
  constructor(numberOfDecks = 1, penetration = 0.75, rand = Math.random) {
    this.numberOfDecks = numberOfDecks;
    this.cards = [];
    this.dealtCards = [];
    this.penetration = penetration;
    this.rand = rand;
    this.reset();
  }

  reset() {
    this.cards = [];
    this.dealtCards = [];

    for (let deck = 0; deck < this.numberOfDecks; deck++) {
      for (const suit of SUITS) {
        for (const rank of RANKS) {
          this.cards.push(new Card(rank, suit));
        }
      }
    }

    this.shuffle();
    this.placeCutCard();
  }

  // Dealers never put the cut card in exactly the same spot: vary it by up to
  // 3% of the shoe either side of the target penetration.
  placeCutCard() {
    const total = this.getTotalCards();
    const spread = Math.round(total * 0.03);
    const offset = Math.floor(this.rand() * (spread * 2 + 1)) - spread;
    this.cutAt = Math.min(total - 20, Math.max(26, Math.round(total * this.penetration) + offset));
  }

  shuffle() {
    for (let i = this.cards.length - 1; i > 0; i--) {
      const j = Math.floor(this.rand() * (i + 1));
      [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
    }
  }

  // Never reshuffles mid-hand: callers check needsReshuffle() between rounds.
  // Only an empty shoe forces a reset here.
  draw() {
    if (this.cards.length === 0) {
      this.reset();
    }

    const card = this.cards.pop();
    if (card) {
      this.dealtCards.push(card);
    }
    return card;
  }

  /** True once the cut card has come out. */
  needsReshuffle() {
    return this.dealtCards.length >= this.cutAt;
  }

  /** Deal cards face down to nobody, e.g. to start a demo mid-shoe. */
  burn(count) {
    for (let i = 0; i < count && this.cards.length > 0; i++) {
      this.dealtCards.push(this.cards.pop());
    }
  }

  getCardsRemaining() {
    return this.cards.length;
  }

  getDecksRemaining() {
    return this.cards.length / 52;
  }

  getTotalCards() {
    return this.numberOfDecks * 52;
  }

  getDealtCards() {
    return this.dealtCards;
  }

  setPenetration(penetration) {
    this.penetration = Math.max(0.5, Math.min(0.9, penetration));
    this.placeCutCard();
  }
}