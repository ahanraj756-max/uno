
export type CardColor = 'red' | 'blue' | 'green' | 'yellow' | 'wild';

export type CardValue = 
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9'
  | 'skip' | 'reverse' | 'draw2' | 'wild' | 'wild4';

export interface UnoCard {
  id: string;
  color: CardColor;
  value: CardValue;
}

export type AIDifficulty = 'simple' | 'strategic' | 'wise';

export interface Player {
  id: string;
  name: string;
  hand: UnoCard[];
  isAI: boolean;
  difficulty?: AIDifficulty;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
  isSystem?: boolean;
}

export interface GameState {
  deck: UnoCard[];
  discardPile: UnoCard[];
  players: Player[];
  currentPlayerIndex: number;
  direction: 1 | -1;
  winner: string | null;
  status: 'lobby' | 'playing' | 'gameover';
  lastActionMessage: string;
  pendingDraw: number;
  activeWildColor: CardColor | null;
  messages: ChatMessage[];
}

export interface UserAccount {
  username: string;
  password: string; // Stored in plain text for this local mock, but noted as 'password'
  stats: {
    totalGames: number;
    totalWins: number;
    totalCardsPlayed: number;
    tokens: number;
    unlockedAvatars: string[];
    equippedAvatar: string;
    unlockedBackgrounds: string[];
    equippedBackground: string;
  }
}

export interface AuthState {
  currentUser: UserAccount | null;
}
