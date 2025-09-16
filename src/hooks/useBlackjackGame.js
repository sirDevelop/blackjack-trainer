import { useState, useCallback, useEffect } from 'react';
import { Deck } from '../utils/deck';
import {
  calculateHandValue,
  isBlackjack,
  isBust,
  shouldDealerHit,
  determineWinner,
  calculatePayout,
  getRunningCount,
  getTrueCount
} from '../utils/gameLogic';
import { GAME_STATES } from '../utils/constants';

export const useBlackjackGame = (numberOfDecks = 6) => {
  const [deck, setDeck] = useState(() => new Deck(numberOfDecks));
  const [gameState, setGameState] = useState(GAME_STATES.BETTING);
  const [playerHands, setPlayerHands] = useState([[]]);
  const [dealerHand, setDealerHand] = useState([]);
  const [currentHandIndex, setCurrentHandIndex] = useState(0);
  const [bets, setBets] = useState([0]);
  const [balance, setBalance] = useState(1000);
  const [runningCount, setRunningCount] = useState(0);
  const [dealtCards, setDealtCards] = useState([]);
  const [results, setResults] = useState([]);
  const [insuranceBet, setInsuranceBet] = useState(0);
  const [message, setMessage] = useState('Place your bet');

  const dealCard = useCallback((hidden = false) => {
    const card = deck.draw();
    if (card && hidden) {
      card.hide();
    }
    return card;
  }, [deck]);

  const updateCounts = useCallback((cards) => {
    const visibleCards = cards.filter(card => card && card.visible);
    const newDealtCards = [...dealtCards, ...visibleCards];
    setDealtCards(newDealtCards);
    const newRunningCount = getRunningCount(newDealtCards);
    setRunningCount(newRunningCount);
  }, [dealtCards]);

  const placeBet = useCallback((amount) => {
    if (amount > balance || amount <= 0) {
      setMessage('Invalid bet amount');
      return false;
    }

    setBets([amount]);
    setBalance(prev => prev - amount);
    setGameState(GAME_STATES.DEALING);
    setMessage('');

    setTimeout(() => {
      dealInitialCards(amount);
    }, 500);

    return true;
  }, [balance]);

  const dealInitialCards = useCallback((betAmount) => {
    const playerCard1 = dealCard();
    const dealerCard1 = dealCard();
    const playerCard2 = dealCard();
    const dealerCard2 = dealCard(true);

    const newPlayerHand = [playerCard1, playerCard2];
    const newDealerHand = [dealerCard1, dealerCard2];

    setPlayerHands([newPlayerHand]);
    setDealerHand(newDealerHand);
    setBets([betAmount]);

    updateCounts([playerCard1, dealerCard1, playerCard2]);

    if (isBlackjack(newPlayerHand) || isBlackjack(newDealerHand)) {
      dealerCard2.reveal();
      updateCounts([dealerCard2]);
      finishGame([newPlayerHand], newDealerHand, [betAmount]);
    } else {
      setGameState(GAME_STATES.PLAYER_TURN);
      setMessage('Your turn');
    }
  }, [dealCard, updateCounts]);

  const hit = useCallback(() => {
    if (gameState !== GAME_STATES.PLAYER_TURN) return;

    const newCard = dealCard();
    const newHands = [...playerHands];
    newHands[currentHandIndex] = [...newHands[currentHandIndex], newCard];
    setPlayerHands(newHands);

    updateCounts([newCard]);

    if (isBust(newHands[currentHandIndex])) {
      if (currentHandIndex < newHands.length - 1) {
        setCurrentHandIndex(prev => prev + 1);
      } else {
        startDealerTurn();
      }
    }
  }, [gameState, playerHands, currentHandIndex, dealCard, updateCounts]);

  const stand = useCallback(() => {
    if (gameState !== GAME_STATES.PLAYER_TURN) return;

    if (currentHandIndex < playerHands.length - 1) {
      setCurrentHandIndex(prev => prev + 1);
    } else {
      startDealerTurn();
    }
  }, [gameState, currentHandIndex, playerHands.length]);

  const double = useCallback(() => {
    if (gameState !== GAME_STATES.PLAYER_TURN) return;
    if (playerHands[currentHandIndex].length !== 2) return;
    if (bets[currentHandIndex] > balance) return;

    const newCard = dealCard();
    const newHands = [...playerHands];
    newHands[currentHandIndex] = [...newHands[currentHandIndex], newCard];
    setPlayerHands(newHands);

    const newBets = [...bets];
    newBets[currentHandIndex] *= 2;
    setBets(newBets);
    setBalance(prev => prev - bets[currentHandIndex]);

    updateCounts([newCard]);

    if (currentHandIndex < newHands.length - 1) {
      setCurrentHandIndex(prev => prev + 1);
    } else {
      startDealerTurn();
    }
  }, [gameState, playerHands, currentHandIndex, bets, balance, dealCard, updateCounts]);

  const split = useCallback(() => {
    if (gameState !== GAME_STATES.PLAYER_TURN) return;
    if (playerHands[currentHandIndex].length !== 2) return;
    if (playerHands[currentHandIndex][0].rank !== playerHands[currentHandIndex][1].rank) return;
    if (bets[currentHandIndex] > balance) return;

    const currentHand = playerHands[currentHandIndex];
    const newHands = [...playerHands];
    newHands[currentHandIndex] = [currentHand[0], dealCard()];
    newHands.splice(currentHandIndex + 1, 0, [currentHand[1], dealCard()]);
    setPlayerHands(newHands);

    const newBets = [...bets];
    newBets.splice(currentHandIndex + 1, 0, bets[currentHandIndex]);
    setBets(newBets);
    setBalance(prev => prev - bets[currentHandIndex]);

    updateCounts([newHands[currentHandIndex][1], newHands[currentHandIndex + 1][1]]);
  }, [gameState, playerHands, currentHandIndex, bets, balance, dealCard, updateCounts]);

  const surrender = useCallback(() => {
    if (gameState !== GAME_STATES.PLAYER_TURN) return;
    if (playerHands[currentHandIndex].length !== 2) return;

    const surrenderPayout = bets[currentHandIndex] / 2;
    setBalance(prev => prev + surrenderPayout);

    const newResults = [...results];
    newResults[currentHandIndex] = 'surrender';
    setResults(newResults);

    if (currentHandIndex < playerHands.length - 1) {
      setCurrentHandIndex(prev => prev + 1);
    } else {
      setGameState(GAME_STATES.GAME_OVER);
      setMessage('Hand surrendered');
    }
  }, [gameState, playerHands, currentHandIndex, bets, results]);

  const insurance = useCallback(() => {
    if (gameState !== GAME_STATES.PLAYER_TURN) return;
    if (dealerHand[0].rank !== 'A') return;
    if (insuranceBet > 0) return;

    const insuranceAmount = bets[0] / 2;
    if (insuranceAmount > balance) return;

    setInsuranceBet(insuranceAmount);
    setBalance(prev => prev - insuranceAmount);
  }, [gameState, dealerHand, bets, balance, insuranceBet]);

  const startDealerTurn = useCallback(() => {
    setGameState(GAME_STATES.DEALER_TURN);
    setMessage('Dealer turn');

    const newDealerHand = [...dealerHand];
    newDealerHand[1].reveal();
    setDealerHand(newDealerHand);
    updateCounts([newDealerHand[1]]);

    const dealerPlay = async () => {
      let currentDealerHand = [...newDealerHand];

      while (shouldDealerHit(currentDealerHand)) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        const newCard = dealCard();
        currentDealerHand = [...currentDealerHand, newCard];
        setDealerHand(currentDealerHand);
        updateCounts([newCard]);
      }

      finishGame(playerHands, currentDealerHand, bets);
    };

    dealerPlay();
  }, [dealerHand, playerHands, bets, dealCard, updateCounts]);

  const finishGame = useCallback((finalPlayerHands, finalDealerHand, finalBets) => {
    const gameResults = [];
    let totalPayout = 0;

    finalPlayerHands.forEach((hand, index) => {
      if (results[index] === 'surrender') {
        gameResults.push('surrender');
        return;
      }

      const result = determineWinner(hand, finalDealerHand);
      gameResults.push(result);
      const payout = calculatePayout(result, finalBets[index]);
      totalPayout += payout;
    });

    if (insuranceBet > 0 && isBlackjack(finalDealerHand)) {
      totalPayout += insuranceBet * 2;
    }

    setResults(gameResults);
    setBalance(prev => prev + totalPayout + finalBets.reduce((sum, bet) => sum + bet, 0));
    setGameState(GAME_STATES.GAME_OVER);

    const winCount = gameResults.filter(r => r === 'win' || r === 'blackjack').length;
    const loseCount = gameResults.filter(r => r === 'lose' || r === 'bust').length;
    if (winCount > loseCount) {
      setMessage('You win!');
    } else if (loseCount > winCount) {
      setMessage('Dealer wins');
    } else {
      setMessage('Push');
    }
  }, [results, insuranceBet]);

  const newRound = useCallback(() => {
    if (deck.needsReshuffle()) {
      deck.reset();
      setRunningCount(0);
      setDealtCards([]);
    }

    setPlayerHands([[]]);
    setDealerHand([]);
    setCurrentHandIndex(0);
    setBets([0]);
    setResults([]);
    setInsuranceBet(0);
    setGameState(GAME_STATES.BETTING);
    setMessage('Place your bet');
  }, [deck]);

  const getTrueCountValue = useCallback(() => {
    return getTrueCount(runningCount, deck.getDecksRemaining());
  }, [runningCount, deck]);

  return {
    gameState,
    playerHands,
    dealerHand,
    currentHandIndex,
    bets,
    balance,
    runningCount,
    trueCount: getTrueCountValue(),
    message,
    results,
    decksRemaining: deck.getDecksRemaining(),
    placeBet,
    hit,
    stand,
    double,
    split,
    surrender,
    insurance,
    newRound,
    canDouble: playerHands[currentHandIndex]?.length === 2,
    canSplit: playerHands[currentHandIndex]?.length === 2 &&
              playerHands[currentHandIndex][0]?.rank === playerHands[currentHandIndex][1]?.rank &&
              bets[currentHandIndex] <= balance,
    canSurrender: playerHands[currentHandIndex]?.length === 2,
    canInsurance: dealerHand[0]?.rank === 'A' && insuranceBet === 0
  };
};