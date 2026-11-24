import type { GameState, GameRules, Player } from './types';

export function getBestMove(state: GameState, rules: GameRules, difficulty: 'easy' | 'hard'): string {
  const moves = Object.keys(rules.actions);
  if (difficulty === 'easy') return moves[Math.floor(Math.random() * moves.length)] || 'pass';
  return moves.find(m => rules.actions[m](state, {} as Player)?.winner) || moves[0] || 'pass';
}
