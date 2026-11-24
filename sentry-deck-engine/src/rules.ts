import type { GameRules, GameState, Player } from './types';

/**
 * Parse a JSON rules string into a GameRules object.
 * Converts action body strings into executable functions using the Function constructor.
 */
export function parseRules(json: string): GameRules {
  const parsed: { name?: string; maxPlayers?: number; winCondition?: string; actions?: Record<string, unknown> } = JSON.parse(json);

  // Validate required fields
  if (!parsed.name || typeof parsed.name !== 'string') {
    throw new Error('Rules must have a "name" string field');
  }
  if (typeof parsed.maxPlayers !== 'number' || parsed.maxPlayers < 2) {
    throw new Error('Rules must have a "maxPlayers" number field >= 2');
  }
  if (!parsed.winCondition || typeof parsed.winCondition !== 'string') {
    throw new Error('Rules must have a "winCondition" string field');
  }
  if (!parsed.actions || typeof parsed.actions !== 'object' || Array.isArray(parsed.actions)) {
    throw new Error('Rules must have an "actions" object field');
  }

  // Convert action strings to functions
  const actions: Record<string, (state: GameState, player: Player) => GameState> = {};

  for (const [actionName, actionBody] of Object.entries(parsed.actions)) {
    if (typeof actionBody !== 'string') {
      throw new Error(`Action "${actionName}" must be a string body`);
    }
    try {
      // Use Function constructor to create action functions from string bodies.
      // Each action receives (state, player) and must return the (mutated) state.
      const fn = new Function('state', 'player', `${actionBody}; return state;`) as (state: GameState, player: Player) => GameState;
      actions[actionName] = fn;
    } catch (e) {
      throw new Error(`Failed to parse action "${actionName}": ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  return {
    name: parsed.name,
    maxPlayers: parsed.maxPlayers,
    winCondition: parsed.winCondition,
    actions,
  };
}

/**
 * Validate whether a move string is acceptable given the rules.
 * A move is valid if it matches a known action name or is "pass".
 */
export function validateMove(rules: GameRules, move: string): boolean {
  return move === 'pass' || typeof rules.actions[move] === 'function';
}
