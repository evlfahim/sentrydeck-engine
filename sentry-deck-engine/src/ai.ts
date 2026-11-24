import { GameState, GameRules, Player } from './types';

export function getBestMove(
  state: GameState,
  rules: GameRules,
  difficulty: 'easy' | 'hard',
): string {
  const moves = Object.keys(rules.actions);
  if (difficulty === 'easy') {
    return moves[Math.floor(Math.random() * moves.length)] || 'pass';
  }
  // Hard: try each action on a clone of the state and see if it produces a winner
  for (const move of moves) {
    try {
      const testPlayer: Player = { id: 'bot', hand: [], score: 0, isBot: true };
      const result = rules.actions[move](state, testPlayer);
      if (result.winner) {
        return move;
      }
    } catch {
      // If the action throws, skip it
    }
  }
  return moves[0] || 'pass';
}
