
import React, { useState, useEffect, useRef } from 'react';
import { UnoCard as UnoCardType, Player, GameState, CardColor, AIDifficulty, UserAccount } from './types';
import UnoCard from './components/UnoCard';
import { getWiseMove } from './services/geminiService';
import { GameEngine } from './services/gameEngine';
import { StorageService } from './services/storage';
import { sounds } from './services/soundService';

const INITIAL_HAND_SIZE = 7;
const TURN_TIME_LIMIT = 15;

const THEMES = [
  { id: 'sky', name: 'Sky Blue', colors: ['#8dd642', '#5ba429', '#3a6d1a'], price: 0 },
  { id: 'midnight', name: 'Midnight', colors: ['#1e293b', '#0f172a', '#020617'], price: 300 },
  { id: 'volcano', name: 'Volcano', colors: ['#dc2626', '#991b1b', '#7f1d1d'], price: 500 },
  { id: 'forest', name: 'Mystic Forest', colors: ['#065f46', '#064e3b', '#022c22'], price: 400 },
];

const ICONS = [
  { seed: 'Adventurer', name: 'Adventurer', price: 0 },
  { seed: 'Mojo', name: 'Mojo', price: 150 },
  { seed: 'Pixel', name: 'Pixel', price: 200 },
  { seed: 'BigSmile', name: 'Cheery', price: 250 },
  { seed: 'Cool', name: 'Cool Guy', price: 300 },
];

const MainLogo: React.FC<{ small?: boolean }> = ({ small }) => (
  <div className={`relative flex flex-col items-center justify-center ${small ? 'mb-4 scale-75' : 'mb-12 scale-[1.1]'} transform-gpu transition-all`}>
    <div className={`${small ? 'w-32 h-32' : 'w-64 h-64'} rounded-full bg-gradient-to-b from-blue-400 to-blue-700 relative overflow-hidden shadow-[0_0_80px_rgba(255,255,255,0.3)] border-4 border-white/20`}>
      <div className="absolute top-4 left-6 w-32 h-20 bg-green-500 rounded-full blur-xl opacity-80"></div>
      <div className="absolute bottom-10 right-10 w-28 h-24 bg-green-600 rounded-full blur-xl opacity-70"></div>
      <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-white/30"></div>
    </div>
    <div className="absolute z-20 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-12 transform-gpu">
      <div className="relative">
        <span className={`${small ? 'text-5xl' : 'text-9xl'} font-black italic tracking-tighter uppercase text-white select-none drop-shadow-[0_8px_0_#000,0_20px_40px_rgba(0,0,0,0.6)]`}>
          <span className="bg-clip-text text-transparent bg-gradient-to-b from-white via-yellow-400 to-yellow-600">UNO</span>!
        </span>
      </div>
    </div>
  </div>
);

const PlayerProfile: React.FC<{ 
  player?: Player; 
  isActive: boolean; 
  position: 'bottom-left' | 'top' | 'left' | 'right';
  message?: string;
  timeLeft?: number;
  thinking?: boolean;
  avatarSeed?: string;
}> = ({ player, isActive, position, message, timeLeft, thinking, avatarSeed }) => {
  if (!player) return null;
  
  const getContainerStyles = () => {
    switch(position) {
      case 'bottom-left': return "absolute bottom-6 left-6 flex-col";
      case 'left': return "absolute top-[42%] -translate-y-1/2 left-12 flex-col";
      case 'top': return "absolute top-10 left-1/2 -translate-x-1/2 flex-col";
      case 'right': return "absolute top-[42%] -translate-y-1/2 right-12 flex-col";
    }
  };

  const currentSeed = !player.isAI && avatarSeed ? avatarSeed : player.name;

  return (
    <div className={`${getContainerStyles()} flex items-center gap-2 z-[200] transition-all duration-300 ${isActive ? 'scale-110' : 'opacity-90'}`}>
      <div className="relative">
        <div className={`avatar-frame w-24 h-24 overflow-hidden bg-neutral-800 border-4 ${isActive ? 'border-yellow-400 shadow-[0_0_20px_rgba(250,204,21,0.6)]' : 'border-white/40 shadow-xl'}`}>
          <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${currentSeed}`} alt={player.name} className="w-full h-full object-cover" />
          {player.isAI && <div className="badge-icon bg-blue-600 rounded-full border-2 border-white flex items-center justify-center text-[10px] font-black text-white shadow-md">BOT</div>}
          {!player.isAI && <div className="badge-icon bg-yellow-500 rounded-full border-2 border-white flex items-center justify-center text-[10px] font-black text-white shadow-md">YOU</div>}
        </div>
        {isActive && timeLeft !== undefined && (
          <div className="absolute -bottom-2 -right-2 w-10 h-10 rounded-full bg-yellow-400 border-2 border-white flex items-center justify-center text-black font-black text-sm shadow-xl z-20">
            {timeLeft}
          </div>
        )}
      </div>
      <div className="bg-black/60 backdrop-blur-xl px-5 py-1.5 rounded-full border border-white/30 shadow-2xl">
        <span className="text-[12px] font-black text-white uppercase tracking-widest">{player.name}</span>
      </div>
    </div>
  );
};

const OpponentHand: React.FC<{ count: number, position: 'top' | 'left' | 'right' }> = ({ count, position }) => {
  const maxVisible = 12;
  const cards = Array.from({ length: Math.min(count, maxVisible) });
  
  const getContainerStyles = () => {
    switch(position) {
      case 'left': return "absolute left-44 top-[42%] -translate-y-1/2 w-32 h-64";
      case 'right': return "absolute right-44 top-[42%] -translate-y-1/2 w-32 h-64";
      case 'top': return "absolute top-36 left-1/2 -translate-x-1/2 w-64 h-32";
    }
  };

  return (
    <div className={`${getContainerStyles()} z-20 pointer-events-none flex items-center justify-center`}>
      {cards.map((_, i) => {
        const mid = (cards.length - 1) / 2;
        const offset = (i - mid) * 18;
        const rotation = (i - mid) * 10;
        let transform = '';
        if (position === 'left') transform = `translateY(${offset}px) rotate(${90 + rotation}deg)`;
        if (position === 'right') transform = `translateY(${offset}px) rotate(${-90 + rotation}deg)`;
        if (position === 'top') transform = `translateX(${offset}px) rotate(${rotation}deg)`;

        return (
          <div key={i} className="absolute transform transition-all duration-500 ease-out" style={{ transform: `${transform} scale(0.75)`, opacity: 0.95 }}>
            <UnoCard isBack />
          </div>
        );
      })}
    </div>
  );
};

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(StorageService.getCurrentUser());
  const [view, setView] = useState<'login' | 'menu' | 'setup' | 'profile' | 'shop'>(currentUser ? 'menu' : 'login');
  const [loginMode, setLoginMode] = useState<'login' | 'signup'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const [gameState, setGameState] = useState<GameState>({
    deck: [], discardPile: [], players: [], currentPlayerIndex: 0, direction: 1, winner: null, status: 'lobby', lastActionMessage: 'Welcome!', pendingDraw: 0, activeWildColor: null, messages: [],
  });

  const [difficulty, setDifficulty] = useState<AIDifficulty>('strategic');
  const [isThinking, setIsThinking] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [timeLeft, setTimeLeft] = useState(TURN_TIME_LIMIT);
  const [rewardData, setRewardData] = useState<{ total: number, win: number, part: number, cards: number } | null>(null);
  const [cardsPlayedThisRound, setCardsPlayedThisRound] = useState(0);

  const [musicMuted, setMusicMuted] = useState(sounds.isMusicMuted());
  const [sfxMuted, setSfxMuted] = useState(sounds.isMuted());
  const [musicVol, setMusicVol] = useState(0.4);

  const currentTheme = THEMES.find(t => t.id === currentUser?.stats.equippedBackground) || THEMES[0];

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!username || !password) {
      setAuthError("Please fill in all fields.");
      return;
    }
    
    let user;
    if (loginMode === 'signup') {
      user = StorageService.createAccount(username, password);
      if (!user) setAuthError("Username already exists.");
    } else {
      user = StorageService.login(username, password);
      if (!user) setAuthError("Invalid username or password.");
    }

    if (user) {
      setCurrentUser(user);
      setView('menu');
      sounds.play('special');
    }
  };

  const handleLogout = () => {
    StorageService.setCurrentUser(null);
    setCurrentUser(null);
    setView('login');
  };

  const initializeGame = (aiCount: number) => {
    if (!currentUser) return;
    let fullDeck = GameEngine.createDeck();
    const players: Player[] = [];
    players.push({ id: `p-0`, name: currentUser.username, hand: fullDeck.splice(0, INITIAL_HAND_SIZE), isAI: false });
    for (let i = 0; i < aiCount; i++) {
      players.push({ id: `ai-${i}`, name: `Bot ${i + 1}`, hand: fullDeck.splice(0, INITIAL_HAND_SIZE), isAI: true, difficulty });
    }
    let firstCard = fullDeck.pop()!;
    while (firstCard.color === 'wild') { fullDeck.unshift(firstCard); firstCard = fullDeck.pop()!; }
    setGameState({ ...gameState, deck: fullDeck, discardPile: [firstCard], players, status: 'playing', lastActionMessage: 'Game Start!', winner: null });
    setCardsPlayedThisRound(0);
    setRewardData(null);
    setTimeLeft(TURN_TIME_LIMIT);
    sounds.play('special');
    sounds.playMusic();
  };

  const handleMove = (cardId: string, chosenColor?: CardColor) => {
    setGameState(prev => {
      const currentPlayer = prev.players[prev.currentPlayerIndex];
      if (!currentPlayer || !currentUser) return prev;

      if (cardId === 'draw') {
        let newDeck = [...prev.deck];
        let newDiscard = [...prev.discardPile];
        if (newDeck.length === 0) {
          const top = newDiscard.pop()!;
          newDeck = [...newDiscard].sort(() => Math.random() - 0.5);
          newDiscard = [top];
        }
        const drawn = newDeck.pop()!;
        const newPlayers = [...prev.players];
        newPlayers[prev.currentPlayerIndex].hand.push(drawn);
        const nextIdx = GameEngine.getNextPlayerIndex(prev.currentPlayerIndex, prev.direction, prev.players.length);
        sounds.play('draw');
        return { ...prev, deck: newDeck, discardPile: newDiscard, players: newPlayers, currentPlayerIndex: nextIdx, lastActionMessage: `${currentPlayer.name} draws.` };
      }

      const card = currentPlayer.hand.find(c => c.id === cardId);
      if (!card || !GameEngine.validateMove(card, prev.discardPile[prev.discardPile.length - 1], prev.activeWildColor)) return prev;

      if (prev.currentPlayerIndex === 0) setCardsPlayedThisRound(c => c + 1);

      const newHand = currentPlayer.hand.filter(c => c.id !== cardId);
      const newPlayers = [...prev.players];
      newPlayers[prev.currentPlayerIndex].hand = newHand;

      if (newHand.length === 1) sounds.playUno();

      if (newHand.length === 0) {
        const rewards = StorageService.updateStatsOnWin(currentPlayer.name, cardsPlayedThisRound + (prev.currentPlayerIndex === 0 ? 1 : 0));
        setRewardData(rewards);
        setCurrentUser(StorageService.getCurrentUser());
        sounds.play('win');
        sounds.pauseMusic();
        return { ...prev, players: newPlayers, winner: currentPlayer.name, status: 'gameover' };
      }

      let nextPlayerIndex = GameEngine.getNextPlayerIndex(prev.currentPlayerIndex, prev.direction, prev.players.length);
      let nextDirection = prev.direction;
      let nextPendingDraw = 0;
      let newWildColor = null;

      if (card.value === 'skip') nextPlayerIndex = GameEngine.getNextPlayerIndex(prev.currentPlayerIndex, prev.direction, prev.players.length, true);
      else if (card.value === 'reverse') nextDirection = (prev.players.length === 2 ? prev.direction : -prev.direction) as 1 | -1;
      else if (card.value === 'draw2') nextPendingDraw = 2;
      else if (card.value === 'wild4') { nextPendingDraw = 4; newWildColor = chosenColor || 'red'; }
      else if (card.value === 'wild') newWildColor = chosenColor || 'red';

      sounds.play(card.color === 'wild' ? 'special' : 'play');
      setTimeLeft(TURN_TIME_LIMIT);
      return { ...prev, discardPile: [...prev.discardPile, card], players: newPlayers, currentPlayerIndex: nextPlayerIndex, direction: nextDirection, pendingDraw: nextPendingDraw, activeWildColor: newWildColor, lastActionMessage: `${currentPlayer.name} played ${card.value}` };
    });
  };

  const handlePurchase = (type: 'icon' | 'theme', item: any) => {
    if (!currentUser) return;
    const newStats = { ...currentUser.stats };
    if (type === 'icon') {
      if (newStats.unlockedAvatars.includes(item.seed)) newStats.equippedAvatar = item.seed;
      else if (newStats.tokens >= item.price) {
        newStats.tokens -= item.price;
        newStats.unlockedAvatars.push(item.seed);
        newStats.equippedAvatar = item.seed;
      }
    } else {
      if (newStats.unlockedBackgrounds.includes(item.id)) newStats.equippedBackground = item.id;
      else if (newStats.tokens >= item.price) {
        newStats.tokens -= item.price;
        newStats.unlockedBackgrounds.push(item.id);
        newStats.equippedBackground = item.id;
      }
    }
    StorageService.saveUserStats(currentUser.username, newStats);
    setCurrentUser(StorageService.getCurrentUser());
    sounds.play('special');
  };

  useEffect(() => {
    if (gameState.status !== 'playing') return;
    const player = gameState.players[gameState.currentPlayerIndex];
    if (player?.isAI) {
      const turn = async () => {
        setIsThinking(true);
        await new Promise(r => setTimeout(r, 2000));
        const move = await getWiseMove(player.hand, gameState.discardPile[gameState.discardPile.length-1], gameState.activeWildColor, gameState.players.map(p=>({name:p.name, count: p.hand.length})), player.difficulty);
        if (move.cardId) handleMove(move.cardId, move.chosenColor);
        else handleMove('draw');
        setIsThinking(false);
      };
      turn();
    }
  }, [gameState.currentPlayerIndex, gameState.status]);

  useEffect(() => {
    if (gameState.status !== 'playing') return;
    const t = setInterval(() => setTimeLeft(p => p > 0 ? p - 1 : 0), 1000);
    return () => clearInterval(t);
  }, [gameState.status, gameState.currentPlayerIndex]);

  if (view === 'login') {
    return (
      <div className="h-screen w-screen radial-burst flex items-center justify-center p-6">
        <div className="bg-black/40 backdrop-blur-3xl p-8 rounded-[40px] border-4 border-white/20 w-full max-w-md shadow-2xl animate-in zoom-in duration-500">
          <MainLogo small />
          <h2 className="text-3xl font-black italic text-yellow-400 mb-6 uppercase text-center">{loginMode === 'login' ? 'Login' : 'Create Account'}</h2>
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <input 
                type="text" placeholder="Username" 
                className="w-full bg-white/10 border-2 border-white/20 rounded-2xl p-4 text-white font-bold placeholder:text-white/40 focus:border-yellow-400 transition-colors outline-none"
                value={username} onChange={e => setUsername(e.target.value)}
              />
            </div>
            <div>
              <input 
                type="password" placeholder="Password" 
                className="w-full bg-white/10 border-2 border-white/20 rounded-2xl p-4 text-white font-bold placeholder:text-white/40 focus:border-yellow-400 transition-colors outline-none"
                value={password} onChange={e => setPassword(e.target.value)}
              />
            </div>
            {authError && <p className="text-red-500 text-xs font-bold text-center">{authError}</p>}
            <button type="submit" className="w-full bg-yellow-400 text-black py-4 rounded-2xl font-black uppercase text-sm border-b-4 border-yellow-600 active:border-b-0 active:translate-y-1 transition-all">
              {loginMode === 'login' ? 'Login' : 'Signup'}
            </button>
          </form>
          <button 
            onClick={() => setLoginMode(loginMode === 'login' ? 'signup' : 'login')}
            className="w-full mt-4 text-white/60 font-bold uppercase text-[10px] hover:text-white transition-colors"
          >
            {loginMode === 'login' ? "Don't have an account? Sign up" : "Already have an account? Log in"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen bg-[#4fb6f0] overflow-hidden relative font-sans perspective-container">
      {gameState.status === 'lobby' ? (
        <div className="absolute inset-0 flex items-center justify-center radial-burst p-8 z-[1000]">
          {/* Profile Quick-Access Top Left */}
          {currentUser && (
            <div className="absolute top-6 left-6 flex items-center gap-4 z-[1100]">
              <button 
                onClick={() => setView('profile')}
                className="group relative"
              >
                <div className="w-16 h-16 rounded-2xl border-4 border-white/40 bg-black/40 backdrop-blur-md overflow-hidden shadow-xl hover:scale-110 transition-transform group-hover:border-yellow-400">
                  <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser.stats.equippedAvatar}`} className="w-full h-full object-cover" />
                </div>
                <div className="absolute -bottom-2 -right-2 bg-yellow-400 rounded-full w-6 h-6 flex items-center justify-center border-2 border-white shadow-lg">
                   <span className="text-[8px] font-black">👤</span>
                </div>
              </button>
              <div className="flex flex-col">
                <span className="text-white font-black uppercase italic text-lg tracking-tighter drop-shadow-md">{currentUser.username}</span>
                <div className="flex items-center gap-2 bg-black/30 px-3 py-1 rounded-full border border-white/10">
                  <span className="text-yellow-400 text-xs">🪙</span>
                  <span className="text-white font-black text-xs">{currentUser.stats.tokens}</span>
                </div>
              </div>
            </div>
          )}

          {view === 'menu' && (
            <div className="bg-black/20 backdrop-blur-3xl p-10 rounded-[50px] border-4 border-white/20 w-full max-w-md shadow-2xl flex flex-col gap-4 animate-in zoom-in duration-500">
              <MainLogo />
              <button onClick={() => setView('setup')} className="bg-gradient-to-r from-orange-600 to-yellow-500 py-6 rounded-3xl font-black italic text-3xl border-4 border-white shadow-xl hover:scale-105 transition-all uppercase tracking-tighter">Solo Run</button>
              <div className="grid grid-cols-2 gap-4">
                <button onClick={() => setView('shop')} className="bg-blue-600 py-4 rounded-2xl font-black uppercase text-sm border-2 border-white/20 hover:bg-blue-500 transition-colors">Shop 🏪</button>
                <button onClick={() => setView('profile')} className="bg-white/10 py-4 rounded-2xl font-black uppercase text-sm border-2 border-white/20">Stats 📊</button>
              </div>
            </div>
          )}

          {view === 'profile' && currentUser && (
            <div className="bg-black/40 backdrop-blur-3xl p-8 rounded-[40px] border-4 border-white/20 w-full max-w-md shadow-2xl animate-in zoom-in duration-300">
               <div className="flex flex-col items-center mb-6">
                 <div className="w-32 h-32 rounded-[30px] border-4 border-yellow-400 bg-neutral-900 overflow-hidden shadow-2xl mb-4">
                   <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser.stats.equippedAvatar}`} className="w-full h-full object-cover" />
                 </div>
                 <h2 className="text-3xl font-black italic text-white uppercase tracking-tighter">{currentUser.username}</h2>
                 <p className="text-white/40 font-bold text-xs uppercase tracking-widest">Wise Player</p>
               </div>
               <div className="grid grid-cols-2 gap-4 mb-8">
                 <div className="bg-white/5 p-4 rounded-2xl border border-white/10 text-center">
                    <span className="block text-white/40 text-[10px] font-black uppercase">Games Played</span>
                    <span className="text-2xl font-black text-white">{currentUser.stats.totalGames}</span>
                 </div>
                 <div className="bg-white/5 p-4 rounded-2xl border border-white/10 text-center">
                    <span className="block text-white/40 text-[10px] font-black uppercase">Wins</span>
                    <span className="text-2xl font-black text-yellow-400">{currentUser.stats.totalWins}</span>
                 </div>
               </div>
               <div className="space-y-3">
                 <button onClick={() => setView('shop')} className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black uppercase text-sm shadow-xl">Go to Shop</button>
                 <button onClick={() => setView('menu')} className="w-full bg-white/10 text-white py-3 rounded-2xl font-black uppercase text-sm">Back</button>
                 <button onClick={handleLogout} className="w-full text-red-500/60 font-black uppercase text-[10px] mt-4 hover:text-red-500 transition-colors">Logout Account</button>
               </div>
            </div>
          )}

          {view === 'shop' && currentUser && (
            <div className="bg-black/40 backdrop-blur-3xl p-8 rounded-[40px] border-4 border-white/20 w-full max-w-3xl shadow-2xl h-[85vh] flex flex-col">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-3xl font-black italic text-yellow-400 uppercase">Wise Market</h2>
                <div className="bg-yellow-400 text-black px-6 py-2 rounded-full font-black flex items-center gap-2">
                  <span>🪙</span> {currentUser.stats.tokens}
                </div>
              </div>
              <div className="flex-1 overflow-y-auto pr-2 space-y-8 no-scrollbar">
                <section>
                  <h3 className="text-white font-black uppercase text-sm mb-4 tracking-widest opacity-60">Icon Seeds</h3>
                  <div className="grid grid-cols-5 gap-4">
                    {ICONS.map(icon => {
                      const isUnlocked = currentUser.stats.unlockedAvatars.includes(icon.seed);
                      const isEquipped = currentUser.stats.equippedAvatar === icon.seed;
                      return (
                        <div key={icon.seed} className={`bg-white/5 p-4 rounded-3xl border-2 transition-all ${isEquipped ? 'border-yellow-400' : 'border-transparent'}`}>
                          <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${icon.seed}`} className="w-full aspect-square rounded-2xl mb-3" />
                          <button 
                            disabled={!isUnlocked && currentUser.stats.tokens < icon.price}
                            onClick={() => handlePurchase('icon', icon)}
                            className={`w-full py-2 rounded-xl text-[10px] font-black uppercase ${isEquipped ? 'bg-yellow-400 text-black' : isUnlocked ? 'bg-white text-black' : 'bg-blue-600 text-white'}`}
                          >
                            {isEquipped ? 'Equipped' : isUnlocked ? 'Equip' : `${icon.price} 🪙`}
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </section>
                <section>
                  <h3 className="text-white font-black uppercase text-sm mb-4 tracking-widest opacity-60">Table Themes</h3>
                  <div className="grid grid-cols-4 gap-4">
                    {THEMES.map(theme => {
                      const isUnlocked = currentUser.stats.unlockedBackgrounds.includes(theme.id);
                      const isEquipped = currentUser.stats.equippedBackground === theme.id;
                      return (
                        <div key={theme.id} className={`bg-white/5 p-4 rounded-3xl border-2 transition-all ${isEquipped ? 'border-yellow-400' : 'border-transparent'}`}>
                          <div className="w-full aspect-video rounded-xl mb-3" style={{ background: `linear-gradient(to bottom, ${theme.colors[0]}, ${theme.colors[2]})` }}></div>
                          <button 
                            disabled={!isUnlocked && currentUser.stats.tokens < theme.price}
                            onClick={() => handlePurchase('theme', theme)}
                            className={`w-full py-2 rounded-xl text-[10px] font-black uppercase ${isEquipped ? 'bg-yellow-400 text-black' : isUnlocked ? 'bg-white text-black' : 'bg-blue-600 text-white'}`}
                          >
                            {isEquipped ? 'Active' : isUnlocked ? 'Select' : `${theme.price} 🪙`}
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </section>
              </div>
              <button onClick={() => setView('menu')} className="mt-6 w-full py-4 bg-white/10 rounded-2xl text-white font-black uppercase text-sm border-2 border-white/20 hover:bg-white/20 transition-colors">Return to Hub</button>
            </div>
          )}

          {view === 'setup' && (
            <div className="bg-black/30 backdrop-blur-3xl p-8 rounded-[40px] border-4 border-white/20 w-full max-w-md shadow-2xl">
              <h2 className="text-3xl font-black italic text-yellow-400 mb-6 uppercase text-center">Game Mode</h2>
              <div className="space-y-4 mb-8">
                {[
                  { id: 'simple', label: 'Easy' },
                  { id: 'strategic', label: 'Medium' },
                  { id: 'wise', label: 'Hard 🧠' }
                ].map(d => (
                  <button key={d.id} onClick={() => setDifficulty(d.id as AIDifficulty)} className={`w-full py-4 rounded-2xl font-black uppercase transition-all border-4 ${difficulty === d.id ? 'bg-yellow-400 text-black border-white scale-105' : 'bg-white/10 text-white border-transparent opacity-60'}`}>
                    {d.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <button onClick={() => setView('menu')} className="bg-white/10 py-4 rounded-2xl font-black uppercase text-sm">Back</button>
                <button onClick={() => initializeGame(3)} className="bg-green-500 py-4 rounded-2xl font-black uppercase text-sm border-4 border-white">Start Game</button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="h-full w-full relative flex flex-col" style={{ backgroundColor: currentTheme.colors[1] }}>
          <div className="planet-surface" style={{ background: `radial-gradient(circle at 50% 100%, ${currentTheme.colors[0]} 0%, ${currentTheme.colors[1]} 60%, ${currentTheme.colors[2]} 100%)` }}></div>
          {/* In-Game UI */}
          <PlayerProfile player={gameState.players[0]} isActive={gameState.currentPlayerIndex === 0} position="bottom-left" timeLeft={gameState.currentPlayerIndex === 0 ? timeLeft : undefined} avatarSeed={currentUser?.stats.equippedAvatar} />
          <PlayerProfile player={gameState.players[1]} isActive={gameState.currentPlayerIndex === 1} position="left" thinking={gameState.currentPlayerIndex === 1 && isThinking} timeLeft={gameState.currentPlayerIndex === 1 ? timeLeft : undefined} />
          <OpponentHand count={gameState.players[1]?.hand.length || 0} position="left" />
          <PlayerProfile player={gameState.players[2]} isActive={gameState.currentPlayerIndex === 2} position="top" thinking={gameState.currentPlayerIndex === 2 && isThinking} timeLeft={gameState.currentPlayerIndex === 2 ? timeLeft : undefined} />
          <OpponentHand count={gameState.players[2]?.hand.length || 0} position="top" />
          <PlayerProfile player={gameState.players[3]} isActive={gameState.currentPlayerIndex === 3} position="right" thinking={gameState.currentPlayerIndex === 3 && isThinking} timeLeft={gameState.currentPlayerIndex === 3 ? timeLeft : undefined} />
          <OpponentHand count={gameState.players[3]?.hand.length || 0} position="right" />
          
          <div className="flex-1 relative">
            <div onClick={() => gameState.currentPlayerIndex === 0 && handleMove('draw')} className="absolute left-[38%] top-[42%] -translate-x-1/2 -translate-y-1/2 cursor-pointer hover:scale-110 active:scale-95 z-30">
              <UnoCard isBack />
            </div>
            <div className="animate-play-card z-40 shadow-2xl">
              <UnoCard card={gameState.discardPile[gameState.discardPile.length-1]} disabled />
              {gameState.activeWildColor && <div className="absolute -bottom-6 -right-6 w-14 h-14 rounded-full border-4 border-white shadow-2xl animate-pulse" style={{ backgroundColor: gameState.activeWildColor }}></div>}
            </div>
          </div>
          
          <div className="h-56 relative flex items-center justify-center z-[110] pb-10 px-4">
            <div className="flex -space-x-8 perspective-[1000px] max-w-[95%]">
              {gameState.players[0]?.hand.map((card, idx) => {
                const count = gameState.players[0].hand.length;
                const mid = (count - 1) / 2;
                const rotation = (idx - mid) * (count > 10 ? 3 : 5);
                const translateY = Math.abs(idx - mid) * (count > 10 ? 2 : 4);
                const canPlay = gameState.currentPlayerIndex === 0 && GameEngine.validateMove(card, gameState.discardPile[gameState.discardPile.length-1], gameState.activeWildColor);
                return (
                  <div key={card.id} className="hand-card-container hover:-translate-y-28 transition-all duration-300 relative" style={{ transform: `rotate(${rotation}deg) translateY(${translateY}px)`, zIndex: 100 + idx }}>
                    <UnoCard card={card} onClick={() => { if(gameState.currentPlayerIndex === 0) card.color === 'wild' ? setShowColorPicker(card.id) : handleMove(card.id) }} highlighted={canPlay} />
                  </div>
                );
              })}
            </div>
          </div>

          {showColorPicker && (
            <div className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center z-[2000]">
              <div className="bg-white/10 backdrop-blur-2xl p-14 rounded-[70px] grid grid-cols-2 gap-10">
                {['red', 'blue', 'green', 'yellow'].map(c => (
                  <button key={c} onClick={() => { handleMove(showColorPicker, c as CardColor); setShowColorPicker(null); }} className="w-32 h-32 rounded-[40px] border-4 border-white" style={{ backgroundColor: c === 'red' ? '#e01616' : c === 'blue' ? '#0b4ec7' : c === 'green' ? '#198c19' : '#fcc200' }} />
                ))}
              </div>
            </div>
          )}

          {gameState.winner && rewardData && (
            <div className="fixed inset-0 bg-black/85 backdrop-blur-2xl flex flex-col items-center justify-center z-[3000] p-10 text-center animate-in fade-in duration-500">
              <h1 className="text-9xl font-black text-white italic mb-2 uppercase tracking-tighter drop-shadow-2xl">
                {gameState.winner === currentUser?.username ? 'VICTORY' : 'DEFEAT'}
              </h1>
              <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-8 rounded-[40px] w-full max-w-lg mb-12">
                <div className="flex justify-between items-center text-yellow-400 text-3xl font-black italic">
                   <span>Earned</span>
                   <span>+{rewardData.total} 🪙</span>
                </div>
              </div>
              <button onClick={() => { setGameState({...gameState, status: 'lobby'}); setView('menu'); sounds.pauseMusic(); }} className="bg-gradient-to-r from-yellow-400 to-yellow-600 text-black px-20 py-8 rounded-[40px] font-black text-3xl">Return to Hub</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default App;
