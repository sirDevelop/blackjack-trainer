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
  constructor(numberOfDecks = 1) {
    this.numberOfDecks = numberOfDecks;
    this.cards = [];
    this.dealtCards = [];
    this.penetration = 0.75;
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
  }

  shuffle() {
    for (let i = this.cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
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

  needsReshuffle() {
    const totalCards = this.numberOfDecks * 52;
    const cardsDealt = this.dealtCards.length;
    return cardsDealt / totalCards >= this.penetration;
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
  }
}