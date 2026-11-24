export interface Card {
  id: string;
  name: string;
  type: string;
  stats: Record<string, number>;
}

export interface Player {
  id: string;
  hand: Card[];
  score: number;
  isBot: boolean;
}

export interface GameState {
  turn: number;
  phase: string;
  players: Player[];
  deck: Card[];
  log: string[];
  winner?: string;
}

export interface GameRules {
  name: string;
  maxPlayers: number;
  winCondition: string;
  actions: Record<string, (state: GameState, player: Player) => GameState>;
}
