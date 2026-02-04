
import React from 'react';
import { UnoCard as UnoCardType, CardColor } from '../types';
import { COLOR_MAP, TEXT_COLOR_MAP } from '../constants';

interface UnoCardProps {
  card?: UnoCardType;
  onClick?: () => void;
  disabled?: boolean;
  small?: boolean;
  isBack?: boolean;
  highlighted?: boolean;
  rotation?: number;
}

const UnoCard: React.FC<UnoCardProps> = ({ 
  card, 
  onClick, 
  disabled, 
  small = false, 
  isBack = false,
  highlighted = false,
  rotation = 0
}) => {
  const getDisplayValue = (val: string) => {
    switch (val) {
      case 'skip': return '⊘';
      case 'reverse': return '⇄';
      case 'draw2': return '+2';
      case 'wild4': return '+4';
      case 'wild': return 'W';
      default: return val;
    }
  };

  const cardStyle = {
    transform: `rotate(${rotation}deg)`,
  };

  if (isBack) {
    return (
      <div 
        onClick={onClick}
        style={cardStyle}
        className={`${small ? 'w-8 h-12' : 'w-14 h-20'} bg-black rounded-lg border-[2.5px] border-white flex items-center justify-center shadow-2xl transition-all active:brightness-75 cursor-pointer overflow-hidden relative group`}
      >
        <div className="absolute inset-0 bg-[#0a0a0a]"></div>
        <div className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-white/10 to-transparent pointer-events-none"></div>
        <div className="absolute w-[110%] h-[75%] bg-gradient-to-br from-red-600 to-red-800 rounded-[100%] rotate-[-25deg] shadow-[0_0_15px_rgba(239,68,68,0.4)] border border-red-500/20"></div>
        <div className="relative z-10 flex items-center justify-center rotate-[-15deg]">
            <span className="text-yellow-400 font-black italic text-[14px] leading-none tracking-tighter drop-shadow-[0_2px_0_#fff,0_4px_0_#000,0_6px_8px_rgba(0,0,0,0.8)] uppercase">
              UNO
            </span>
        </div>
        <div className="absolute inset-1 border-[0.5px] border-white/10 rounded-lg pointer-events-none"></div>
      </div>
    );
  }

  if (!card) return null;

  const bgColor = COLOR_MAP[card.color];
  const textColorClass = TEXT_COLOR_MAP[card.color === 'wild' ? 'wild' : card.color];
  const display = getDisplayValue(card.value);

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={cardStyle}
      className={`
        ${small ? 'w-8 h-12 text-xs' : 'w-14 h-20 text-lg'}
        ${bgColor}
        ${highlighted ? 'ring-4 ring-yellow-400 z-50 shadow-[0_0_20px_rgba(250,204,21,0.6)]' : 'shadow-xl'}
        ${disabled ? 'opacity-90 cursor-default' : 'active:brightness-75 cursor-pointer'}
        relative rounded-lg border-[2px] border-white text-white font-black flex flex-col items-center justify-center transition-all duration-300 overflow-hidden
      `}
    >
      <div className="absolute top-0 left-0 w-full h-1/3 bg-gradient-to-b from-white/20 to-transparent pointer-events-none"></div>
      <span className="absolute top-0.5 left-1 text-[10px] drop-shadow-[0_1px_1px_rgba(0,0,0,0.5)] font-bold">{display}</span>
      
      <div className="absolute inset-1.5 bg-white/5 rounded-full border border-white/5 rotate-[15deg] shadow-inner"></div>
      
      <div className="relative z-10 w-10 h-10 flex items-center justify-center bg-white rounded-full shadow-lg">
         <span className={`text-xl font-black italic ${textColorClass.replace('text-white', 'text-black')}`} 
               style={{ color: card.color === 'wild' ? '#000' : undefined }}>
           {display}
         </span>
      </div>
      
      {card.color === 'wild' && (
        <div className="absolute inset-0 grid grid-cols-2 grid-rows-2 -z-0">
           <div className="bg-[#e01616]"></div>
           <div className="bg-[#0b4ec7]"></div>
           <div className="bg-[#fcc200]"></div>
           <div className="bg-[#198c19]"></div>
        </div>
      )}
      
      <span className="absolute bottom-0.5 right-1 text-[10px] rotate-180 drop-shadow-[0_1px_1px_rgba(0,0,0,0.5)] font-bold">{display}</span>
    </button>
  );
};

export default UnoCard;
