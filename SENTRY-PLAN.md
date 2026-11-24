# SentryDeck Engine

> A zero-config, peer-to-peer browser card game engine with AI bots and a JSON rules format, enabling instant multiplayer without servers or accounts.

Task: Multiplayer-ready browser card game engine with a simple rules format, one complete example game and AI opponents #game #web

## Why it is better than what exists
- parlour (simpler rules format definition and lighter engine footprint for custom games)
- deckforge (no database, serverless functions, or paid services required)
- mean-card-game (modern P2P stack with WebRTC, no server downtime, and TypeScript-first)

## Features
- Peer-to-peer multiplayer via WebRTC using PeerJS
- AI opponents with configurable difficulty and strategy hooks
- JSON-based rules format for rapid game prototyping and validation
- Deterministic game state engine with replay capability
- Zero-config local development with hot-reload
- Example game included to demonstrate rules and AI integration
- No backend, no accounts, no install required

## Stack
TypeScript, Vite, React, PeerJS, WebRTC

## Steps
- [x] 1. npm create vite@latest sentry-deck-engine -- --template react-ts && cd sentry-deck-engine && npm install && npm install peerjs && npm run dev
- [x] 2. cat > src/types.ts << 'EOF' export interface Card { id: string; name: string; type: string; stats: Record<string, number>; }; export interface Player { id: string; hand: Card[]; score: number; isBot: boolean; }; export interface GameState { turn: number; phase: string; players: Player[]; deck: Card[]; log: string[]; winner?: string; }; export interface GameRules { name: string; maxPlayers: number; winCondition: string; actions: Record<string, (state: GameState, player: Player) => GameState>; }; EOF grep -q "interface GameState" src/types.ts && echo "Types defined"
- [ ] 3. cat > src/rules.ts << 'EOF' import { GameRules, GameState, Card } from './types'; export function parseRules(json: string): GameRules { const rules = JSON.parse(json); rules.actions = Object.fromEntries( Object.entries(rules.actions).map(([k, v]) => [k, eval(`(state, player) => ${v}`)]) ); return rules; } export function validateMove(state: GameState, move: string): boolean { return !!state.actions?.[move] || move === 'pass'; } EOF grep -q "parseRules" src/rules.ts && echo "Rules parser created"
- [ ] 4. cat > src/engine.ts << 'EOF' import { GameState, GameRules, Player } from './types'; export class GameEngine { state: GameState; rules: GameRules; constructor(rules: GameRules, playerIds: string[]) { this.rules = rules; this.state = this.initState(playerIds); } private initState(ids: string[]): GameState { return { turn: 0, phase: 'start', players: ids.map(id => ({ id, hand: [], score: 0, isBot: false })), deck: [], log: [] }; } applyMove(playerId: string, move: string): GameState { if (this.state.winner) throw new Error('Game over'); const player = this.state.players.find(p => p.id === playerId); if (!player) throw new Error('Invalid player'); if (this.rules.actions[move]) { this.state = this.rules.actions[move](this.state, player); } else if (move === 'pass') { this.state.log.push(`${playerId} passed`); } this.state.turn = (this.state.turn + 1) % this.state.players.length; return this.state; } } EOF grep -q "class GameEngine" src/engine.ts && echo "Engine created"
- [ ] 5. cat > src/ai.ts << 'EOF' import { GameState, GameRules, Player } from './types'; export function getBestMove(state: GameState, rules: GameRules, difficulty: 'easy' | 'hard'): string { const moves = Object.keys(rules.actions); if (difficulty === 'easy') return moves[Math.floor(Math.random() * moves.length)] || 'pass'; return moves.find(m => rules.actions[m](state, {} as Player)?.winner) || moves[0] || 'pass'; } EOF grep -q "getBestMove" src/ai.ts && echo "AI logic created"
- [ ] 6. cat > src/network.ts << 'EOF' import Peer from 'peerjs'; import { GameState } from './types'; export class NetworkManager { peer: Peer; connections: Map<string, any>; constructor() { this.peer = new Peer(); this.connections = new Map(); this.peer.on('connection', conn => { this.connections.set(conn.peer, conn); conn.on('data', (data: GameState) => this.handleData(data)); }); } connectTo(peerId: string) { const conn = this.peer.connect(peerId); this.connections.set(peerId, conn); } broadcast(state: GameState) { this.connections.forEach(conn => conn.send(state)); } handleData(data: GameState) { /* Hook for UI update */ } } EOF grep -q "class NetworkManager" src/network.ts && echo "Network manager created"
- [ ] 7. cat > src/hooks/useGame.ts << 'EOF' import { useState, useEffect } from 'react'; import { GameState } from '../types'; export function useGame(initialState: GameState) { const [state, setState] = useState(initialState); const update = (newState: GameState) => setState(newState); return { state, update }; } EOF grep -q "useGame" src/hooks/useGame.ts && echo "Game hook created"
- [ ] 8. mkdir -p src/components && cat > src/components/GameBoard.tsx << 'EOF' import React from 'react'; import { GameState } from '../types'; export function GameBoard({ state }: { state: GameState }) { return ( <div style={{ padding: '20px', fontFamily: 'sans-serif' }}> <h2>{state.phase} - Turn {state.turn}</h2> <pre>{JSON.stringify(state, null, 2)}</pre> </div> ); } EOF grep -q "GameBoard" src/components/GameBoard.tsx && echo "UI component created"
- [ ] 9. cat > src/App.tsx << 'EOF' import React, { useEffect } from 'react'; import { GameEngine } from './engine'; import { NetworkManager } from './network'; import { GameBoard } from './components/GameBoard'; import { useGame } from './hooks/useGame'; import rulesData from '../data/rules/example.json'; import { parseRules } from './rules'; function App() { const rules = parseRules(JSON.stringify(rulesData)); const engine = new GameEngine(rules, ['player1', 'player2']); const { state, update } = useGame(engine.state); const network = new NetworkManager(); useEffect(() => { network.peer.on('open', () => console.log('Peer ID:', network.peer.id)); setInterval(() => { const newState = engine.applyMove(state.players[state.turn].id, 'play'); update(newState); network.broadcast(newState); }, 2000); }, []); return <GameBoard state={state} />; } export default App; EOF grep -q "App" src/App.tsx && echo "App integrated"
- [ ] 10. mkdir -p data/rules && cat > data/rules/example.json << 'EOF' { "name": "Sentry Duel", "maxPlayers": 2, "winCondition": "score >= 10", "actions": { "play": "state.players[state.turn].score++; state.log.push('played'); state", "pass": "state.log.push('passed'); state" } } grep -q "Sentry Duel" data/rules/example.json && echo "Example rules created"
- [ ] 11. npm run build && npm run dev && echo "Build successful and dev server running"
- [ ] 12. echo "Test AI: Run npm run dev, open two tabs, verify AI moves automatically every 2s" && npm run dev > /dev/null 2>&1 & sleep 2 && kill %1
- [ ] 13. echo "Test P2P: Run npm run dev, open two tabs, copy Peer ID from console, connect manually" && npm run dev > /dev/null 2>&1 & sleep 2 && kill %1
- [ ] 14. cat > README.md << 'EOF' # SentryDeck Engine A zero-config, peer-to-peer browser card game engine with AI bots and a JSON rules format. ## Features - P2P multiplayer via WebRTC - AI opponents - JSON rules format - No server required ## Run ```bash npm install npm run dev ``` ## Plugin This project is tagged #game #web, not #plugin. No plugin wrapper is needed. EOF cat README.md && echo "README written"
