
import { CardColor, CardValue } from './types';

export const COLORS: CardColor[] = ['red', 'blue', 'green', 'yellow'];
export const VALUES: CardValue[] = [
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
  'skip', 'reverse', 'draw2'
];

export const COLOR_MAP: Record<CardColor, string> = {
  red: 'bg-[#e01616]',
  blue: 'bg-[#0b4ec7]',
  green: 'bg-[#198c19]',
  yellow: 'bg-[#fcc200]',
  wild: 'bg-[#1a1a1a]'
};

export const TEXT_COLOR_MAP: Record<CardColor, string> = {
  red: 'text-[#e01616]',
  blue: 'text-[#0b4ec7]',
  green: 'text-[#198c19]',
  yellow: 'text-[#fcc200]',
  wild: 'text-white'
};
