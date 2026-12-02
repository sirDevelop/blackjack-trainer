import React from 'react';
import { Card } from '@/components/ui/card';

// size 'sm' is for other players' hands at the table.
const PlayingCard = ({ card, hidden = false, size = 'md' }) => {
  const isRed = card?.suit === '♥' || card?.suit === '♦';

  if (size === 'sm') {
    return hidden ? (
      <div className="h-14 w-10 rounded-md border-2 border-gray-300 bg-gradient-to-br from-blue-900 to-blue-700" />
    ) : (
      <div
        className={`flex h-14 w-10 flex-col items-center justify-center rounded-md border-2 border-gray-800 bg-white font-bold leading-tight ${isRed ? 'text-red-500' : 'text-black'}`}
      >
        <span className="text-sm">{card.rank}</span>
        <span className="text-base">{card.suit}</span>
      </div>
    );
  }

  if (hidden) {
    return (
      <Card className="w-16 h-24 sm:w-20 sm:h-28 flex items-center justify-center bg-gradient-to-br from-blue-900 to-blue-700 border-2 border-gray-300">
        <div className="text-white text-3xl">?</div>
      </Card>
    );
  }

  if (!card) {
    return (
      <Card className="w-16 h-24 sm:w-20 sm:h-28 flex items-center justify-center border-2 border-dashed border-gray-400 bg-gray-100">
        <div className="text-gray-400 text-xs">Empty</div>
      </Card>
    );
  }

  return (
    <Card className="w-16 h-24 sm:w-20 sm:h-28 flex flex-col items-center justify-center bg-white border-2 border-gray-800 relative">
      <div className={`text-2xl sm:text-3xl font-bold ${isRed ? 'text-red-500' : 'text-black'}`}>
        {card.rank}
      </div>
      <div className={`text-3xl sm:text-4xl ${isRed ? 'text-red-500' : 'text-black'}`}>
        {card.suit}
      </div>
      <div className={`absolute top-1 left-1 text-xs sm:text-sm font-bold ${isRed ? 'text-red-500' : 'text-black'}`}>
        {card.rank}
      </div>
      <div className={`absolute bottom-1 right-1 text-xs sm:text-sm font-bold rotate-180 ${isRed ? 'text-red-500' : 'text-black'}`}>
        {card.rank}
      </div>
    </Card>
  );
};

export default PlayingCard;