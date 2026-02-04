
import { GoogleGenAI, Type } from "@google/genai";
import { UnoCard, CardColor, AIDifficulty } from "../types";

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function callGeminiWithRetry(params: any, maxRetries = 3) {
  let delay = 1000;
  for (let i = 0; i <= maxRetries; i++) {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    try {
      const response = await ai.models.generateContent(params);
      return response;
    } catch (error: any) {
      const errorMsg = error?.message || "";
      const status = error?.status || (errorMsg.includes('429') ? 429 : 500);
      
      if (errorMsg.includes("Requested entity was not found") || status === 404) {
        if (typeof window !== 'undefined' && (window as any).aistudio) {
          (window as any).aistudio.openSelectKey();
        }
        throw error;
      }

      const isRateLimit = status === 429 || errorMsg.toLowerCase().includes('quota') || errorMsg.includes('RESOURCE_EXHAUSTED');
      
      if (isRateLimit && i < maxRetries) {
        await sleep(delay);
        delay *= 2; 
        continue;
      }
      throw error;
    }
  }
}

/**
 * Heuristic Local AI (Beginner-Practical)
 */
const getHeuristicMove = (hand: UnoCard[], currentCard: UnoCard, activeWildColor: CardColor | null, difficulty: 'simple' | 'strategic') => {
  const currentEffectiveColor = activeWildColor || currentCard.color;
  
  // Find all playable cards
  const playable = hand.filter(c => 
    c.color === 'wild' || 
    c.color === currentEffectiveColor || 
    c.value === currentCard.value
  );

  if (playable.length === 0) return { cardId: null };

  if (difficulty === 'simple') {
    // Simple AI just plays the first card it finds
    const card = playable[0];
    return { cardId: card.id, chosenColor: 'red' as CardColor, reasoning: "I'll play this one!" };
  } else {
    // Strategic AI: 
    // 1. Save Wild cards for last or when no color matches
    // 2. Play action cards (Skip, +2) if someone has low cards
    // 3. Prefer matching color over matching value
    const actionCards = playable.filter(c => ['skip', 'reverse', 'draw2'].includes(c.value));
    const normalCards = playable.filter(c => c.color !== 'wild' && !actionCards.includes(c));
    const wilds = playable.filter(c => c.color === 'wild');

    let bestCard = normalCards[0] || actionCards[0] || wilds[0];
    
    // Choose color for Wilds based on what we have most of in hand
    const colorCounts: Record<CardColor, number> = { red: 0, blue: 0, green: 0, yellow: 0, wild: 0 };
    hand.forEach(c => { if(c.color !== 'wild') colorCounts[c.color]++ });
    const bestColor = (Object.entries(colorCounts).sort((a,b) => b[1] - a[1])[0][0]) as CardColor;

    return { cardId: bestCard.id, chosenColor: bestColor, reasoning: "Hmm, let me think..." };
  }
};

/**
 * Get the AI's move based on difficulty
 */
export const getWiseMove = async (
  hand: UnoCard[],
  currentCard: UnoCard,
  activeWildColor: CardColor | null,
  otherPlayerCardCounts: { name: string, count: number }[],
  difficulty: AIDifficulty = 'wise'
): Promise<{ cardId: string | null, chosenColor?: CardColor, reasoning?: string, isFallback?: boolean }> => {
  
  if (difficulty !== 'wise') {
    return { ...getHeuristicMove(hand, currentCard, activeWildColor, difficulty as 'simple' | 'strategic'), isFallback: true };
  }

  const currentEffectiveColor = activeWildColor || currentCard.color;
  const systemInstruction = `
    You are a world-class professional UNO player nicknamed "The Wise". 
    Thinking Budget: Max. Analyze the board and play perfectly.
    
    Current Rules: Match color (${currentEffectiveColor}) or value (${currentCard.value}).
    If playing Wild, choose a color that you have most of in your hand.
  `;

  const prompt = `
    Hand: ${JSON.stringify(hand.map(c => ({ color: c.color, value: c.value })))}
    Board Top: ${currentCard.color} ${currentCard.value} (Active: ${currentEffectiveColor})
    Opponents: ${JSON.stringify(otherPlayerCardCounts)}
    Determine best move. JSON format: { "cardId": "...", "chosenColor": "red|blue|green|yellow", "reasoning": "..." }
  `;

  try {
    const response = await callGeminiWithRetry({
      model: "gemini-3-pro-preview",
      contents: prompt,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingBudget: 32768 },
        responseMimeType: "application/json",
      }
    });

    const result = JSON.parse(response.text || '{}');
    // Map the logic back to the specific card ID in hand
    const foundCard = hand.find(c => 
      (result.cardId === c.id) || 
      (c.color === result.cardColor && c.value === result.cardValue)
    );
    
    return { 
      cardId: foundCard ? foundCard.id : (hand.find(c => c.color === 'wild')?.id || null), 
      chosenColor: result.chosenColor || 'red', 
      reasoning: result.reasoning, 
      isFallback: false 
    };
  } catch (error: any) {
    return { ...getHeuristicMove(hand, currentCard, activeWildColor, 'strategic'), isFallback: true };
  }
};
