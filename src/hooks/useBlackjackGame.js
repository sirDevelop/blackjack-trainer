import { useCallback, useEffect, useRef, useState } from 'react';
import { Deck } from '../utils/deck';
import { shouldDealerHit, getTrueCount } from '../utils/gameLogic';
import { calculateHandValue, getBasicStrategyAction, isPairHand } from '../utils/basicStrategy';
import { COUNTING_VALUES, GAME_STATES } from '../utils/constants';

// Game state lives in a ref so every action (including the dealer's async
// draw loop) reads the latest state, and is mirrored into React state to
// re-render. This avoids the stale-closure bugs a chain of useCallbacks has.

const MAX_HANDS = 4;
const DEALER_DRAW_MS = 600;

const makeState = (balance, otherPlayers) => ({
  phase: GAME_STATES.BETTING,
  others: Array.from({ length: otherPlayers }, () => []), // other players' hands
  othersResults: Array.from({ length: otherPlayers }, () => null),
  playerHands: [[]],
  bets: [0],
  handDone: [false],
  handResults: [null],
  dealerHand: [],
  current: 0,
  balance,
  insuranceBet: 0,
  runningCount: 0,
  message: '',
  roundId: 0,
  session: {
    hands: 0,
    won: 0,
    lost: 0,
    pushed: 0,
    totalBet: 0,
    startingBalance: balance,
    highestBalance: balance,
    lowestBalance: balance,
  },
});

const card = (c, visible = true) => ({ rank: c.rank, suit: c.suit, visible });
const parseCard = (text) => ({ rank: text.slice(0, -1), suit: text.slice(-1), visible: true });
const total = (hand) => calculateHandValue(hand).value;
const isNatural = (hand, handCount) => handCount === 1 && hand.length === 2 && total(hand) === 21;

// Other players play basic strategy without splitting or surrendering (a
// double takes one card). Returns 'hit', 'double' or 'stand'.
const otherPlayerAction = (hand, upcard) => {
  if (total(hand) >= 21) return 'stand';
  return getBasicStrategyAction(hand, upcard, true, false, false);
};

const otherResult = (hand, dealer) => {
  const p = total(hand);
  const d = total(dealer);
  const pNat = isNatural(hand, 1);
  const dNat = isNatural(dealer, 1);
  if (p > 21) return 'bust';
  if (pNat && !dNat) return 'blackjack';
  if (dNat && !pNat) return 'lose';
  if (d > 21 || p > d) return 'win';
  return p === d ? 'push' : 'lose';
};

/**
 * @param options { penetration, otherPlayers }. You sit at first base: you're
 *   dealt and act first, then the other players, then the dealer.
 * @param script optional list of set-up rounds for demo mode. Each round:
 *   { runningCount, decksRemaining, cards: ['6♠', 'K♥', '4♦', '7♣', …] }
 *   Cards are dealt in order: player, dealer up, player, dealer hole, then
 *   every later draw. After the last round the game continues with a fresh shoe.
 */
export const useBlackjackGame = (
  numberOfDecks = 6,
  startingBalance = 1000,
  script = null,
  { penetration = 0.75, otherPlayers = 0 } = {},
) => {
  // Demo hands are dealt from a fixed script, so nobody else sits down.
  const seats = script ? 0 : otherPlayers;
  const deckRef = useRef(null);
  if (!deckRef.current) deckRef.current = new Deck(numberOfDecks, penetration);
  const queueRef = useRef([]); // scripted cards to deal before the shoe

  // Set up the shoe for scripted round `index` (or a fresh shoe once the script is done).
  const armRound = (index) => {
    const deck = deckRef.current;
    deck.reset();
    const round = script?.[index];
    if (!round) {
      queueRef.current = [];
      return { scriptIndex: index, runningCount: 0 };
    }
    deck.burn(Math.max(0, deck.getTotalCards() - Math.round(round.decksRemaining * 52)));
    queueRef.current = round.cards.map(parseCard);
    return { scriptIndex: index, runningCount: round.runningCount };
  };

  const stateRef = useRef(null);
  if (!stateRef.current) {
    stateRef.current = makeState(startingBalance, seats);
    if (script) stateRef.current = { ...stateRef.current, ...armRound(0) };
  }
  const [snapshot, setSnapshot] = useState(stateRef.current);
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const commit = useCallback((patch) => {
    stateRef.current = { ...stateRef.current, ...patch };
    setSnapshot(stateRef.current);
  }, []);

  // Draw a card, updating the running count if it's dealt face up.
  const draw = useCallback((visible = true) => {
    const deck = deckRef.current;
    let { runningCount } = stateRef.current;
    let c;
    if (queueRef.current.length > 0) {
      c = { ...queueRef.current.shift(), visible };
      deck.burn(1); // keep decks-remaining (and so the true count) consistent
    } else {
      if (deck.getCardsRemaining() === 0) {
        deck.reset();
        runningCount = 0;
      }
      c = card(deck.draw(), visible);
    }
    if (visible) runningCount += COUNTING_VALUES[c.rank];
    stateRef.current = { ...stateRef.current, runningCount };
    return c;
  }, []);

  const revealHole = useCallback(() => {
    const s = stateRef.current;
    const [up, hole] = s.dealerHand;
    if (!hole || hole.visible) return s.dealerHand;
    const dealerHand = [up, { ...hole, visible: true }];
    commit({ dealerHand, runningCount: s.runningCount + COUNTING_VALUES[hole.rank] });
    return dealerHand;
  }, [commit]);

  const settle = useCallback(() => {
    const s = stateRef.current;
    const dealer = s.dealerHand;
    const dealerTotal = total(dealer);
    const dealerNatural = isNatural(dealer, 1);
    let returned = 0;
    let staked = s.insuranceBet;

    const handResults = s.playerHands.map((hand, i) => {
      const bet = s.bets[i];
      staked += bet;
      if (s.handResults[i] === 'surrender') {
        returned += bet / 2;
        return 'surrender';
      }
      const playerTotal = total(hand);
      const natural = isNatural(hand, s.playerHands.length);
      if (playerTotal > 21) return 'bust';
      if (natural && !dealerNatural) {
        returned += bet * 2.5;
        return 'blackjack';
      }
      if (dealerNatural && !natural) return 'lose';
      if (natural && dealerNatural) {
        returned += bet;
        return 'push';
      }
      if (dealerTotal > 21 || playerTotal > dealerTotal) {
        returned += bet * 2;
        return 'win';
      }
      if (playerTotal === dealerTotal) {
        returned += bet;
        return 'push';
      }
      return 'lose';
    });

    if (s.insuranceBet > 0 && dealerNatural) returned += s.insuranceBet * 3;

    const balance = s.balance + returned;
    const net = returned - staked;
    const session = {
      ...s.session,
      hands: s.session.hands + 1,
      won: s.session.won + (net > 0 ? 1 : 0),
      lost: s.session.lost + (net < 0 ? 1 : 0),
      pushed: s.session.pushed + (net === 0 ? 1 : 0),
      totalBet: s.session.totalBet + staked,
      highestBalance: Math.max(s.session.highestBalance, balance),
      lowestBalance: Math.min(s.session.lowestBalance, balance),
    };

    let message;
    if (net > 0) message = `You win $${net}`;
    else if (net < 0) message = `You lose $${-net}`;
    else message = s.playerHands.length > 1 ? 'You break even' : 'Push: your bet is returned';
    if (dealerNatural && s.insuranceBet > 0) {
      message = `Dealer has blackjack. Insurance paid 2:1. ${net === 0 ? 'It covered your bet: you break even' : message}`;
    } else if (dealerNatural) {
      message = `Dealer has blackjack. ${message}`;
    }

    const othersResults = s.others.map((h) => otherResult(h, dealer));
    commit({ phase: GAME_STATES.GAME_OVER, handResults, othersResults, balance, session, message });
  }, [commit]);

  // After your hands: the other players act one card at a time, then the
  // dealer reveals the hole card and draws (only if someone is still live).
  const dealerTurn = useCallback(() => {
    const { roundId } = stateRef.current;
    const stale = () => stateRef.current.roundId !== roundId;
    const later = (fn) => timers.current.push(setTimeout(fn, DEALER_DRAW_MS));

    const dealerPlays = () => {
      if (stale()) return;
      revealHole();
      const s = stateRef.current;
      const youLive = s.playerHands.some(
        (h, i) => s.handResults[i] !== 'surrender' && total(h) <= 21 && !isNatural(h, s.playerHands.length),
      );
      const othersLive = s.others.some((h) => total(h) <= 21 && !isNatural(h, 1));
      if (!youLive && !othersLive) {
        settle();
        return;
      }
      commit({ phase: GAME_STATES.DEALER_TURN, message: 'Dealer plays' });
      const step = () => {
        if (stale()) return;
        const hand = stateRef.current.dealerHand;
        if (shouldDealerHit(hand)) {
          const c = draw();
          commit({ dealerHand: [...hand, c] });
          later(step);
        } else {
          settle();
        }
      };
      later(step);
    };

    if (stateRef.current.others.length === 0) {
      dealerPlays();
      return;
    }

    commit({ phase: GAME_STATES.DEALER_TURN, message: 'Other players' });
    const upcard = stateRef.current.dealerHand[0];
    let seat = 0;
    const othersStep = () => {
      if (stale()) return;
      const { others } = stateRef.current;
      while (seat < others.length && otherPlayerAction(others[seat], upcard) === 'stand') seat++;
      if (seat >= others.length) {
        dealerPlays();
        return;
      }
      const action = otherPlayerAction(others[seat], upcard);
      const next = [...others];
      next[seat] = [...others[seat], draw()];
      commit({ others: next });
      if (action === 'double') seat++;
      later(othersStep);
    };
    later(othersStep);
  }, [commit, draw, revealHole, settle]);

  // Move to the next unfinished hand, or to the dealer.
  const advance = useCallback(() => {
    const s = stateRef.current;
    const next = s.handDone.findIndex((done, i) => i > s.current && !done);
    if (next !== -1) {
      commit({ current: next, message: `Hand ${next + 1}` });
    } else {
      dealerTurn();
    }
  }, [commit, dealerTurn]);

  const finishHand = useCallback((index, patch = {}) => {
    const s = stateRef.current;
    const handDone = [...s.handDone];
    handDone[index] = true;
    commit({ ...patch, handDone });
    advance();
  }, [advance, commit]);

  // After insurance is settled (or not offered): dealer peeks for blackjack.
  const peek = useCallback(() => {
    const s = stateRef.current;
    const dealerNatural = isNatural(s.dealerHand, 1);
    const playerNatural = isNatural(s.playerHands[0], 1);
    if (dealerNatural || (playerNatural && s.others.length === 0)) {
      revealHole();
      settle();
    } else if (playerNatural) {
      commit({ handDone: [true], message: 'Blackjack!' });
      dealerTurn();
    } else {
      const lostInsurance = s.insuranceBet > 0 ? 'No dealer blackjack; insurance lost. ' : '';
      commit({ phase: GAME_STATES.PLAYER_TURN, message: `${lostInsurance}Your turn` });
    }
  }, [commit, dealerTurn, revealHole, settle]);

  const placeBet = useCallback((amount) => {
    const s = stateRef.current;
    if (s.phase !== GAME_STATES.BETTING) return false;
    if (!(amount > 0) || amount > s.balance) {
      commit({ message: 'Bet must be more than $0 and no more than your balance' });
      return false;
    }
    if (queueRef.current.length === 0 && deckRef.current.needsReshuffle()) {
      deckRef.current.reset();
      stateRef.current = { ...stateRef.current, runningCount: 0 };
    }
    const p1 = draw();
    const others1 = s.others.map(() => draw());
    const up = draw();
    const p2 = draw();
    const others = others1.map((c) => [c, draw()]);
    const hole = draw(false);
    commit({
      others,
      othersResults: others.map(() => null),
      phase: GAME_STATES.DEALING,
      roundId: s.roundId + 1,
      playerHands: [[p1, p2]],
      bets: [amount],
      handDone: [false],
      handResults: [null],
      dealerHand: [up, hole],
      current: 0,
      balance: s.balance - amount,
      insuranceBet: 0,
      message: '',
    });
    if (up.rank === 'A') {
      commit({ phase: GAME_STATES.INSURANCE, message: 'Dealer shows an Ace. Insurance?' });
    } else {
      peek();
    }
    return true;
  }, [commit, draw, peek]);

  const decideInsurance = useCallback((take) => {
    const s = stateRef.current;
    if (s.phase !== GAME_STATES.INSURANCE) return;
    const cost = s.bets[0] / 2;
    if (take && cost <= s.balance) {
      commit({ insuranceBet: cost, balance: s.balance - cost });
    }
    peek();
  }, [commit, peek]);

  const hit = useCallback(() => {
    const s = stateRef.current;
    if (s.phase !== GAME_STATES.PLAYER_TURN) return;
    const playerHands = [...s.playerHands];
    playerHands[s.current] = [...playerHands[s.current], draw()];
    commit({ playerHands });
    if (total(playerHands[s.current]) >= 21) finishHand(s.current);
  }, [commit, draw, finishHand]);

  const stand = useCallback(() => {
    const s = stateRef.current;
    if (s.phase !== GAME_STATES.PLAYER_TURN) return;
    finishHand(s.current);
  }, [finishHand]);

  const double = useCallback(() => {
    const s = stateRef.current;
    const hand = s.playerHands[s.current];
    const bet = s.bets[s.current];
    if (s.phase !== GAME_STATES.PLAYER_TURN || hand.length !== 2 || bet > s.balance) return;
    const playerHands = [...s.playerHands];
    playerHands[s.current] = [...hand, draw()];
    const bets = [...s.bets];
    bets[s.current] = bet * 2;
    finishHand(s.current, { playerHands, bets, balance: s.balance - bet });
  }, [draw, finishHand]);

  const split = useCallback(() => {
    const s = stateRef.current;
    const hand = s.playerHands[s.current];
    const bet = s.bets[s.current];
    if (
      s.phase !== GAME_STATES.PLAYER_TURN ||
      !isPairHand(hand) ||
      bet > s.balance ||
      s.playerHands.length >= MAX_HANDS
    ) return;

    const i = s.current;
    const splittingAces = hand[0].rank === 'A';
    const first = [hand[0], draw()];
    const second = [hand[1], draw()];
    const playerHands = [...s.playerHands];
    playerHands.splice(i, 1, first, second);
    const bets = [...s.bets];
    bets.splice(i, 1, bet, bet);
    const handResults = [...s.handResults];
    handResults.splice(i, 1, null, null);
    const handDone = [...s.handDone];
    // Split aces get one card each and stand.
    handDone.splice(i, 1, splittingAces || total(first) === 21, splittingAces || total(second) === 21);

    commit({ playerHands, bets, handResults, handDone, balance: s.balance - bet, message: `Hand ${i + 1}` });
    if (handDone[i]) {
      // Current hand is already finished; move on (current stays at i so advance looks past it).
      advance();
    }
  }, [advance, commit, draw]);

  const surrender = useCallback(() => {
    const s = stateRef.current;
    const hand = s.playerHands[s.current];
    if (s.phase !== GAME_STATES.PLAYER_TURN || hand.length !== 2 || s.playerHands.length !== 1) return;
    const handResults = [...s.handResults];
    handResults[s.current] = 'surrender';
    finishHand(s.current, { handResults });
  }, [finishHand]);

  // Clear the table for the next bet. Returns { shoeOver } so the caller can
  // run an end-of-shoe count check before calling shuffle().
  const newRound = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    const s = stateRef.current;
    let { runningCount, scriptIndex } = s;
    let message = '';
    queueRef.current = [];
    if (script && scriptIndex < script.length) {
      ({ runningCount, scriptIndex } = armRound(scriptIndex + 1));
      if (scriptIndex === script.length) message = 'New shoe shuffled: the count starts again at 0';
    }
    commit({
      scriptIndex,
      phase: GAME_STATES.BETTING,
      playerHands: [[]],
      bets: [0],
      handDone: [false],
      handResults: [null],
      others: s.others.map(() => []),
      othersResults: s.others.map(() => null),
      dealerHand: [],
      current: 0,
      insuranceBet: 0,
      runningCount,
      message,
    });
    return { shoeOver: !script && deckRef.current.needsReshuffle() };
    // armRound only depends on the script, which is fixed for the game's lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [commit]);

  const shuffle = useCallback(() => {
    deckRef.current.reset();
    commit({ runningCount: 0, message: 'New shoe shuffled: the count starts again at 0' });
  }, [commit]);

  const s = snapshot;
  const deck = deckRef.current;
  const hand = s.playerHands[s.current] ?? [];
  const playerTurn = s.phase === GAME_STATES.PLAYER_TURN;
  const firstTwo = hand.length === 2;
  const bet = s.bets[s.current] ?? 0;
  const onTable =
    s.playerHands.reduce((n, h) => n + h.length, 0) +
    s.others.reduce((n, h) => n + h.length, 0) +
    s.dealerHand.length;

  return {
    gameState: s.phase,
    playerHands: s.playerHands,
    dealerHand: s.dealerHand,
    currentHandIndex: s.current,
    bets: s.bets,
    balance: s.balance,
    insuranceBet: s.insuranceBet,
    runningCount: s.runningCount,
    trueCount: getTrueCount(s.runningCount, deck.getDecksRemaining()),
    decksRemaining: deck.getDecksRemaining(),
    cardsRemaining: deck.getCardsRemaining(),
    totalCards: deck.getTotalCards(),
    discards: deck.getDealtCards().length - onTable,
    others: s.others,
    othersResults: s.othersResults,
    message: s.message,
    results: s.handResults,
    scriptIndex: s.scriptIndex ?? null,
    session: s.session,
    placeBet,
    decideInsurance,
    hit,
    stand,
    double,
    split,
    surrender,
    newRound,
    shuffle,
    canDouble: playerTurn && firstTwo && bet <= s.balance,
    canSplit: playerTurn && isPairHand(hand) && bet <= s.balance && s.playerHands.length < MAX_HANDS,
    canSurrender: playerTurn && firstTwo && s.playerHands.length === 1,
  };
};
