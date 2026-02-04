
import { UserAccount } from '../types';

const USERS_DB_KEY = 'wise_uno_users_db_v3';
const CURRENT_USER_KEY = 'wise_uno_current_user_v3';

export const StorageService = {
  // Get the entire user "database"
  getUsers: (): Record<string, UserAccount> => {
    const data = localStorage.getItem(USERS_DB_KEY);
    return data ? JSON.parse(data) : {};
  },

  // Save the entire user "database"
  saveUsers: (users: Record<string, UserAccount>) => {
    localStorage.setItem(USERS_DB_KEY, JSON.stringify(users));
  },

  // Auth: Create a new account
  createAccount: (username: string, password: string): UserAccount | null => {
    const users = StorageService.getUsers();
    if (users[username]) return null; // Already exists

    const newUser: UserAccount = {
      username,
      password,
      stats: {
        totalGames: 0,
        totalWins: 0,
        totalCardsPlayed: 0,
        tokens: 250,
        unlockedAvatars: ['Adventurer'],
        equippedAvatar: 'Adventurer',
        unlockedBackgrounds: ['sky'],
        equippedBackground: 'sky'
      }
    };

    users[username] = newUser;
    StorageService.saveUsers(users);
    StorageService.setCurrentUser(newUser);
    return newUser;
  },

  // Auth: Login
  login: (username: string, password: string): UserAccount | null => {
    const users = StorageService.getUsers();
    const user = users[username];
    if (user && user.password === password) {
      StorageService.setCurrentUser(user);
      return user;
    }
    return null;
  },

  // Current User Session
  getCurrentUser: (): UserAccount | null => {
    const data = localStorage.getItem(CURRENT_USER_KEY);
    if (!data) return null;
    
    // Refresh data from DB to ensure stats are up to date
    const users = StorageService.getUsers();
    return users[data] || null;
  },

  setCurrentUser: (user: UserAccount | null) => {
    if (user) {
      localStorage.setItem(CURRENT_USER_KEY, user.username);
    } else {
      localStorage.removeItem(CURRENT_USER_KEY);
    }
  },

  // Update stats for the active user
  updateStatsOnWin: (winnerName: string, cardsPlayedByPlayer: number): { total: number, win: number, part: number, cards: number } | null => {
    const currentUser = StorageService.getCurrentUser();
    if (!currentUser) return null;

    const users = StorageService.getUsers();
    const user = users[currentUser.username];
    
    user.stats.totalGames += 1;
    
    const partReward = 25; 
    let winReward = 0;
    if (winnerName === user.username) {
      user.stats.totalWins += 1;
      winReward = 100;
    }
    const cardsReward = cardsPlayedByPlayer;

    const totalReward = partReward + winReward + cardsReward;
    user.stats.tokens += totalReward;
    user.stats.totalCardsPlayed += cardsPlayedByPlayer;
    
    users[currentUser.username] = user;
    StorageService.saveUsers(users);
    return { total: totalReward, win: winReward, part: partReward, cards: cardsReward };
  },

  // Save modified user stats back to the database
  saveUserStats: (username: string, stats: UserAccount['stats']) => {
    const users = StorageService.getUsers();
    if (users[username]) {
      users[username].stats = stats;
      StorageService.saveUsers(users);
    }
  }
};
