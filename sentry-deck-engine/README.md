# SentryDeck Engine

A zero-config, peer-to-peer browser card game engine with AI bots and a JSON rules format, enabling instant multiplayer without servers or accounts.

## Features

- **Peer-to-peer multiplayer** via WebRTC using PeerJS — no backend required
- **AI opponents** with configurable difficulty (easy/hard) and strategy hooks
- **JSON-based rules format** for rapid game prototyping and validation
- **Deterministic game state engine** with replay capability
- **Zero-config local development** with Vite hot-reload
- **Example game included** ("Sentry Duel") to demonstrate rules and AI integration
- **No backend, no accounts, no install required**

## Stack

- TypeScript
- Vite
- React
- PeerJS (WebRTC)

## Quick Start

```bash
cd sentry-deck-engine
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## Project Structure

```
sentry-deck-engine/
├── data/rules/
│   └── example.json          # Example game rules ("Sentry Duel")
├── src/
│   ├── types.ts              # TypeScript interfaces (Card, Player, GameState, GameRules)
│   ├── rules.ts              # JSON rules parser and move validator
│   ├── engine.ts             # Game engine (state management, move application)
│   ├── ai.ts                 # AI opponent logic (easy/hard difficulty)
│   ├── network.ts            # PeerJS WebRTC network manager
│   ├── hooks/
│   │   └── useGame.ts        # React hook for game state management
│   ├── components/
│   │   └── GameBoard.tsx     # Game board UI component
│   ├── App.tsx               # Main app component (integrates engine, AI, network)
│   └── main.tsx              # Entry point
├── index.html
├── vite.config.ts
├── tsconfig.json
└── package.json
```

## How It Works

### Game Rules (JSON)

Game rules are defined in JSON files under `data/rules/`. Each rule set specifies:

- `name`: Display name of the game
- `maxPlayers`: Maximum number of players
- `winCondition`: String describing the win condition
- `actions`: Object mapping action names to executable body strings

Example (`data/rules/example.json`):

```json
{
  "name": "Sentry Duel",
  "maxPlayers": 2,
  "winCondition": "score >= 10",
  "actions": {
    "play": "state.players[state.turn].score++; state.log.push('played'); state",
    "pass": "state.log.push('passed'); state"
  }
}
```

### Game Engine

The `GameEngine` class manages game state:

- Initializes players and game state from rules
- Applies moves by looking up the corresponding action function
- Cycles through players each turn
- Returns a new state reference for React reactivity

### AI Opponents

The `getBestMove()` function in `src/ai.ts` provides two difficulty levels:

- **Easy**: Randomly selects from available moves
- **Hard**: Evaluates each action by simulating it and returns the move that produces a winner

### Peer-to-Peer Networking

The `NetworkManager` class uses PeerJS for WebRTC communication:

- Generates a unique peer ID automatically
- Accepts incoming connections from remote peers
- Connects to remote peers by their ID
- Broadcasts game state to all connected peers
- Handles connection close and error events

## Testing

### Build

```bash
npm run build
```

### TypeScript Check

```bash
npx tsc --noEmit
```

### Dev Server

```bash
npm run dev
```

## Example Game: Sentry Duel

A simple 2-player scoring game where each player tries to accumulate points. Players alternate turns, and bots play automatically every 2 seconds. The game tracks scores and logs all actions.

## License

This project is provided as-is for game prototyping and experimentation.
