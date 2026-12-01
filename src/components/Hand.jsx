import React from 'react';
import PlayingCard from './PlayingCard';
import { calculateHandValue } from '@/utils/gameLogic';
import { Badge } from '@/components/ui/badge';

const Hand = ({ cards = [], title, isActive = false, result = null }) => {
  // Only count face-up cards so the dealer's hole card isn't given away.
  const { value, soft } = calculateHandValue(cards.filter((c) => c.visible !== false));
  const displayValue = soft && value <= 21 ? `Soft ${value}` : value.toString();

  const getResultColor = () => {
    switch (result) {
      case 'win':
      case 'blackjack':
        return 'bg-green-500';
      case 'lose':
      case 'bust':
        return 'bg-red-500';
      case 'push':
        return 'bg-yellow-500';
      case 'surrender':
        return 'bg-gray-500';
      default:
        return 'bg-gray-700';
    }
  };

  return (
    <div className={`p-2 sm:p-4 rounded-lg ${isActive ? 'ring-2 ring-blue-500' : ''}`}>
      <div className="flex justify-between items-center mb-2 sm:mb-3">
        <h3 className="text-base sm:text-lg font-semibold">{title}</h3>
        <div className="flex gap-2">
          {cards.length > 0 && (
            <Badge variant="outline" className="text-sm">
              {displayValue}
            </Badge>
          )}
          {result && (
            <Badge className={`${getResultColor()} text-white`}>
              {result.toUpperCase()}
            </Badge>
          )}
        </div>
      </div>
      <div className="flex gap-2 flex-wrap">
        {cards.map((card, index) => (
          <PlayingCard
            key={index}
            card={card}
            hidden={!card.visible}
          />
        ))}
        {cards.length === 0 && (
          <div className="flex h-12 w-full items-center rounded-md border border-dashed border-gray-300 px-3 text-sm text-gray-400 dark:border-gray-600 dark:text-gray-500">
            No cards yet
          </div>
        )}
      </div>
    </div>
  );
};

export default Hand;