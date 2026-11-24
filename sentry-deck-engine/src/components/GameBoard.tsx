import React from 'react';
import { GameState } from '../types';

export function GameBoard({ state }: { state: GameState }) {
  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif' }}>
      <h2>{state.phase} - Turn {state.turn}</h2>
      <pre>{JSON.stringify(state, null, 2)}</pre>
    </div>
  );
}
