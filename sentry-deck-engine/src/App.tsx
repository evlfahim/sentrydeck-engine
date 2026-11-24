import { useState, useEffect, useRef, useCallback } from 'react';
import { GameEngine } from './engine';
import { NetworkManager } from './network';
import type { DataConnection } from './network';
import { GameBoard } from './components/GameBoard';
import { useGame } from './hooks/useGame';
import type { GameState } from './types';
import rulesData from '../data/rules/example.json';
import { parseRules, validateMove } from './rules';
import { getBestMove } from './ai';

type ConnectionMode = 'host' | 'join' | 'offline';

function App() {
  const rules = parseRules(JSON.stringify(rulesData));
  const engineRef = useRef<GameEngine | null>(null);
  const networkRef = useRef<NetworkManager | null>(null);
  const myPeerIdRef = useRef<string>('');
  const [mode, setMode] = useState<ConnectionMode>('offline');
  const [remotePeerId, setRemotePeerId] = useState('');
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [peerId, setPeerId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [botDifficulty] = useState<'easy' | 'hard'>('easy');
  const botTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastProcessedTurnRef = useRef<number>(-1);

  // The current user's player ID: host/join mode determines role
  const myPlayerId = mode === 'join' ? 'player2' : 'player1';

  const { state, update } = useGame({
    turn: 0,
    phase: 'start',
    players: [],
    deck: [],
    log: [],
  } as GameState);

  const cleanup = useCallback(() => {
    if (botTimeoutRef.current) {
      clearTimeout(botTimeoutRef.current);
      botTimeoutRef.current = null;
    }
    if (networkRef.current) {
      networkRef.current.disconnect();
      networkRef.current = null;
    }
    setConnected(false);
    setPeerId(null);
    setError(null);
  }, []);

  // Initialize engine
  useEffect(() => {
    // In all modes, the engine tracks both players: player1 (host) and player2 (joiner/bot)
    const engine = new GameEngine(rules, ['player1', 'player2']);
    // In offline mode, mark player2 as a bot so the AI tick works
    if (mode === 'offline') {
      const p2 = engine.state.players.find(p => p.id === 'player2');
      if (p2) p2.isBot = true;
    }
    engineRef.current = engine;
    update(engine.state);
    lastProcessedTurnRef.current = -1;

    return () => {
      cleanup();
    };
  }, [rules, mode, update, cleanup]);

  // Start bot AI in offline mode
  useEffect(() => {
    if (mode !== 'offline' || !engineRef.current) return;

    const tick = () => {
      if (!engineRef.current) return;
      try {
        const eng = engineRef.current;
        const currentPlayer = eng.state.players[eng.state.turn];
        if (currentPlayer.isBot) {
          const move = getBestMove(eng.state, rules, botDifficulty);
          if (validateMove(rules, move)) {
            const newState = eng.applyMove(currentPlayer.id, move);
            update(newState);
          }
        } else {
          // Human turn — skip, wait for user input
          eng.state.turn = (eng.state.turn + 1) % eng.state.players.length;
          update({ ...eng.state });
        }
      } catch (err) {
        console.error('Bot tick error:', err);
      }
      botTimeoutRef.current = setTimeout(tick, 2000);
    };

    botTimeoutRef.current = setTimeout(tick, 2000);
    return () => {
      if (botTimeoutRef.current) {
        clearTimeout(botTimeoutRef.current);
        botTimeoutRef.current = null;
      }
    };
  }, [mode, rules, botDifficulty, update]);

  // Start P2P network
  const startNetwork = useCallback(() => {
    cleanup();

    const network = new NetworkManager((data) => {
      // Validate incoming state
      if (data.turn !== undefined && data.players) {
        engineRef.current!.state = data;
        update(data);
        lastProcessedTurnRef.current = data.turn;
      }
    });

    networkRef.current = network;

    network.peer.on('open', (id: string) => {
      myPeerIdRef.current = id;
      setPeerId(id);
      console.log('My PeerJS ID:', id);
    });

    network.peer.on('error', (err: any) => {
      console.error('PeerJS error:', err);
      setError(`PeerJS error: ${err.type || err.message}`);
    });

    // Handle incoming connections
    network.peer.on('connection', (conn: DataConnection) => {
      console.log('Incoming connection from:', conn.peer);
      conn.on('data', (data: unknown) => {
        // Handle state request from joiner
        if (data && typeof data === 'object' && 'type' in data && (data as any).type === 'request-state') {
          if (engineRef.current) {
            conn.send(engineRef.current.state);
            console.log('Sent game state to joiner');
          }
          return;
        }
        if (data && typeof data === 'object' && 'turn' in data && 'players' in data) {
          const gameState = data as GameState;
          engineRef.current!.state = gameState;
          update(gameState);
          lastProcessedTurnRef.current = gameState.turn;
        }
      });
      conn.on('close', () => {
        console.log('Remote disconnected');
        setConnected(false);
      });
      setConnected(true);
    });

    return network;
  }, [cleanup, update]);

  // Host a game
  const hostGame = useCallback(() => {
    setMode('host');
    setError(null);
    const network = startNetwork();
    if (!network) {
      setError('Failed to initialize network');
      return;
    }
    // Wait for peer ID, then set connected
    const waitId = setTimeout(() => {
      if (myPeerIdRef.current) {
        setConnected(true);
      }
    }, 2000);
    return () => clearTimeout(waitId);
  }, [startNetwork]);

  // Join a game
  const joinGame = useCallback(() => {
    if (!remotePeerId.trim()) {
      setError('Please enter a Peer ID');
      return;
    }
    setMode('join');
    setConnecting(true);
    setError(null);

    const network = startNetwork();
    if (!network) {
      setError('Failed to initialize network');
      setConnecting(false);
      return;
    }

    const conn = network.connectTo(remotePeerId.trim());
    if (!conn) {
      setError('Failed to connect. Is the host online?');
      setConnecting(false);
      return;
    }

    conn.on('open', () => {
      setConnected(true);
      setConnecting(false);
      console.log('Connected to host:', remotePeerId);
    });

    conn.on('error', () => {
      setError('Connection failed');
      setConnecting(false);
      setConnected(false);
    });

    // Timeout
    const timeout = setTimeout(() => {
      if (!connected) {
        setError('Connection timed out');
        setConnecting(false);
      }
    }, 10000);
    return () => clearTimeout(timeout);
  }, [remotePeerId, startNetwork, connected]);

  // Send move to remote peer
  const sendMove = useCallback((move: string) => {
    if (!engineRef.current || !networkRef.current) return;
    if (!validateMove(rules, move)) return;

    const engine = engineRef.current;
    // In join mode, the joiner is player2; in host mode, the host is player1
    const currentPlayerId = mode === 'join' ? 'player2' : 'player1';
    const newState = engine.applyMove(currentPlayerId, move);
    update(newState);
    networkRef.current.broadcast(newState);
  }, [mode, rules, update]);

  // P2P game loop: handle turns
  useEffect(() => {
    if (mode === 'offline' || !engineRef.current || !networkRef.current) return;

    const network = networkRef.current;

    const tick = () => {
      if (!engineRef.current || !networkRef.current) return;
      const engine = engineRef.current;

      // Check for winner
      for (const player of engine.state.players) {
        if (player.score >= 10) {
          engine.state.winner = player.id;
          engine.state.phase = 'gameover';
          update({ ...engine.state });
          network.broadcast({ ...engine.state });
          return;
        }
      }

      const currentPlayer = engine.state.players[engine.state.turn];
      if (currentPlayer.isBot) {
        // Bot takes its turn
        const move = getBestMove(engine.state, rules, botDifficulty);
        if (validateMove(rules, move)) {
          const newState = engine.applyMove(currentPlayer.id, move);
          update(newState);
          network.broadcast(newState);
        }
      }
      // If it's the human's turn, wait for user input
    };

    const interval = setInterval(tick, 2000);
    return () => clearInterval(interval);
  }, [mode, rules, botDifficulty, update]);

  // Sync state from remote peer on connection
  useEffect(() => {
    if (mode === 'join' && connected && engineRef.current && networkRef.current) {
      // Request initial state from host by sending a special message
      const conn = networkRef.current.connections.get(remotePeerId.trim());
      if (conn) {
        conn.send({ type: 'request-state' });
      }
    }
  }, [mode, connected, remotePeerId]);

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif', maxWidth: '800px', margin: '0 auto' }}>
      <h1>SentryDeck Engine</h1>

      {/* Connection Controls */}
      <div style={{ marginBottom: '20px', padding: '16px', border: '1px solid #ccc', borderRadius: '8px', background: '#f9f9f9' }}>
        <h3>Connection</h3>

        {/* Peer ID display */}
        {peerId && (
          <div style={{ marginBottom: '12px' }}>
            <strong>Your Peer ID:</strong>{' '}
            <code style={{ background: '#eee', padding: '2px 6px', borderRadius: '4px' }}>
              {peerId}
            </code>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(peerId);
              }}
              style={{ marginLeft: '8px', padding: '2px 8px', cursor: 'pointer' }}
            >
              Copy
            </button>
          </div>
        )}

        {/* Mode selection */}
        <div style={{ marginBottom: '12px' }}>
          <label>
            <input
              type="radio"
              name="mode"
              value="offline"
              checked={mode === 'offline'}
              onChange={() => { setMode('offline'); cleanup(); }}
              style={{ marginRight: '4px' }}
            />
            Offline (vs AI)
          </label>
          <label style={{ marginLeft: '16px' }}>
            <input
              type="radio"
              name="mode"
              value="host"
              checked={mode === 'host'}
              onChange={hostGame}
              style={{ marginRight: '4px' }}
            />
            Host Game
          </label>
          <label style={{ marginLeft: '16px' }}>
            <input
              type="radio"
              name="mode"
              value="join"
              checked={mode === 'join'}
              onChange={() => setMode('join')}
              style={{ marginRight: '4px' }}
            />
            Join Game
          </label>
        </div>

        {/* Join input */}
        {mode === 'join' && (
          <div style={{ marginBottom: '12px' }}>
            <input
              type="text"
              value={remotePeerId}
              onChange={(e) => setRemotePeerId(e.target.value)}
              placeholder="Enter host Peer ID"
              style={{ padding: '6px 10px', width: '250px', marginRight: '8px' }}
            />
            <button
              onClick={joinGame}
              disabled={connecting}
              style={{ padding: '6px 16px', cursor: connecting ? 'wait' : 'pointer' }}
            >
              {connecting ? 'Connecting...' : 'Connect'}
            </button>
          </div>
        )}

        {/* Status */}
        <div style={{ marginTop: '8px' }}>
          {connected && <span style={{ color: 'green' }}>✓ Connected</span>}
          {error && <span style={{ color: 'red' }}>✗ {error}</span>}
          {!connected && !error && mode !== 'offline' && <span style={{ color: 'gray' }}>Not connected</span>}
        </div>
      </div>

      {/* Human player actions (P2P mode) */}
      {mode !== 'offline' && connected && state.players.length > 0 && (
        <div style={{ marginBottom: '20px', padding: '12px', background: '#e8f4e8', borderRadius: '8px' }}>
          <h3>Your Turn</h3>
          <p>Player: {myPlayerId}</p>
          <button onClick={() => sendMove('play')} style={{ marginRight: '8px', padding: '8px 16px' }}>Play</button>
          <button onClick={() => sendMove('pass')} style={{ padding: '8px 16px' }}>Pass</button>
        </div>
      )}

      {/* Game Board */}
      <GameBoard state={state} />
    </div>
  );
}

export default App;
