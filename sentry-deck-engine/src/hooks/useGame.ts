import { useState } from 'react';
import type { GameState } from '../types';

export function useGame(initialState: GameState) {
  const [state, setState] = useState(initialState);
  const update = (newState: GameState) => setState(newState);
  return { state, update };
}
