import type { GameState, GameRules, Player } from './types';

export function getBestMove(state: GameState, rules: GameRules, difficulty: 'easy' | 'hard'): string {
  const moves = Object.keys(rules.actions);
  if (difficulty === 'easy') return moves[Math.floor(Math.random() * moves.length)] || 'pass';
  // Deep-clone the state before evaluating each action, so the original state is never mutated.
  return moves.find(m => {
    const cloned = structuredClone(state);
    return rules.actions[m](cloned, {} as Player)?.winner;
  }) || moves[0] || 'pass';
}
