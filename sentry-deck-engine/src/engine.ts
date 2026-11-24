import type { GameState, GameRules } from './types';

export class GameEngine {
  state: GameState;
  rules: GameRules;

  constructor(rules: GameRules, playerIds: string[]) {
    this.rules = rules;
    this.state = this.initState(playerIds);
  }

  private initState(ids: string[]): GameState {
    return {
      turn: 0,
      phase: 'start',
      players: ids.map(id => ({ id, hand: [], score: 0, isBot: false })),
      deck: [],
      log: [],
    };
  }

  applyMove(playerId: string, move: string): GameState {
    if (this.state.winner) {
      throw new Error('Game over');
    }

    const player = this.state.players.find(p => p.id === playerId);
    if (!player) {
      throw new Error('Invalid player');
    }

    if (this.rules.actions[move]) {
      this.state = this.rules.actions[move](this.state, player);
    } else if (move === 'pass') {
      this.state.log.push(`${playerId} passed`);
    }

    this.state.turn = (this.state.turn + 1) % this.state.players.length;

    // Return a new reference so React detects the change
    return structuredClone(this.state);
  }
}
