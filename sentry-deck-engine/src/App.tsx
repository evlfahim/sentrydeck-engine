import { useEffect, useRef } from 'react';
import { GameEngine } from './engine';
import { NetworkManager } from './network';
import { GameBoard } from './components/GameBoard';
import { useGame } from './hooks/useGame';
import type { GameState } from './types';
import rulesData from '../data/rules/example.json';
import { parseRules } from './rules';

function App() {
  const rules = parseRules(JSON.stringify(rulesData));
  const engineRef = useRef<GameEngine | null>(null);
  const networkRef = useRef<NetworkManager | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Initialize engine and network once
  useEffect(() => {
    const engine = new GameEngine(rules, ['player1', 'player2']);
    engineRef.current = engine;

    const network = new NetworkManager((data) => {
      // Receive state from peer and update local state
      engine.state = data;
      update(data);
    });
    networkRef.current = network;

    network.peer.on('open', () => {
      console.log('Peer ID:', network.peer.id);
    });

    // Start the game loop: each player takes a turn every 2 seconds
    const interval = setInterval(() => {
      if (!engineRef.current) return;
      try {
        const engine = engineRef.current;
        const currentPlayer = engine.state.players[engine.state.turn];
        if (currentPlayer.isBot) {
          // Bot plays automatically
          const newState = engine.applyMove(currentPlayer.id, 'play');
          update(newState);
          networkRef.current?.broadcast(newState);
        } else {
          // Human player: log that it's their turn
          engine.state.log.push(`${currentPlayer.id}: your turn!`);
          engine.state.turn = (engine.state.turn + 1) % engine.state.players.length;
          update({ ...engine.state });
        }
      } catch (err) {
        console.error('Game loop error:', err);
      }
    }, 2000);

    intervalRef.current = interval;

    return () => {
      clearInterval(interval);
      networkRef.current?.disconnect();
    };
  }, [rules]);

  const { state, update } = useGame(engineRef.current?.state || {
    turn: 0,
    phase: 'start',
    players: [],
    deck: [],
    log: [],
  } as GameState);

  return <GameBoard state={state} />;
}

export default App;
