
import { UnoCard, GameState, Player, CardColor } from '../types';
import { COLORS, VALUES } from '../constants';

export class GameEngine {
  static createDeck(): UnoCard[] {
    const deck: UnoCard[] = [];
    let id = 0;
    COLORS.forEach(color => {
      VALUES.forEach(value => {
        const count = value === '0' ? 1 : 2;
        for (let i = 0; i < count; i++) {
          deck.push({ id: `card-${id++}`, color, value });
        }
      });
    });
    for (let i = 0; i < 4; i++) {
      deck.push({ id: `card-${id++}`, color: 'wild', value: 'wild' });
      deck.push({ id: `card-${id++}`, color: 'wild', value: 'wild4' });
    }
    return deck.sort(() => Math.random() - 0.5);
  }

  static validateMove(card: UnoCard, topCard: UnoCard, activeWildColor: CardColor | null): boolean {
    const effectiveColor = activeWildColor || topCard.color;
    return card.color === 'wild' || 
           card.color === effectiveColor || 
           card.value === topCard.value;
  }

  static canPlay(hand: UnoCard[], topCard: UnoCard, activeWildColor: CardColor | null): boolean {
    return hand.some(card => this.validateMove(card, topCard, activeWildColor));
  }

  static getNextPlayerIndex(current: number, direction: 1 | -1, total: number, skip: boolean = false): number {
    const step = skip ? direction * 2 : direction;
    return (current + step + total) % total;
  }
}
