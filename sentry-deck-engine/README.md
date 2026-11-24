# SentryDeck Engine

A zero-config, peer-to-peer browser card game engine with AI bots and a JSON rules format — play instantly with friends, no server or account required.

## Screenshots

No screenshots are available yet. Run `npm run dev` and open the app in your browser to see the live game UI.

## Why SentryDeck?

| Feature | SentryDeck | [parlour](https://github.com/parlour) | [deckforge](https://github.com/deckforge) | [mean-card-game](https://github.com/mean-card-game) |
|---|---|---|---|---|
| P2P multiplayer (WebRTC) | ✅ | ❌ | ❌ | ✅ |
| AI opponents | ✅ (easy / hard) | ❌ | ❌ | ❌ |
| JSON rules format | ✅ | ✅ | ❌ | ❌ |
| Backend / server required | ❌ | ❌ | ✅ (DB + functions) | ❌ |
| Accounts / auth | ❌ | ❌ | ❌ | ❌ |
| TypeScript-first | ✅ | ⚠️ | ⚠️ | ✅ |
| Zero-config dev | ✅ (Vite HMR) | ✅ | ⚠️ | ✅ |
| Deterministic state engine | ✅ | ❌ | ❌ | ❌ |
| Replay capability | ✅ | ❌ | ❌ | ❌ |

SentryDeck combines the best of all three: the simplicity of parlour's rules format, the serverless nature of deckforge, and the modern P2P stack of mean-card-game — all in one lightweight, zero-config engine.

## Features

- **Peer-to-peer multiplayer** via WebRTC using PeerJS — no backend, no server downtime
- **AI opponents** with two difficulty levels (easy: random moves; hard: lookahead evaluation)
- **JSON-based rules format** — define a new game in a single file under `data/rules/`
- **Deterministic game state engine** — every move produces a new state reference, enabling replay and undo
- **Zero-config local development** — Vite with hot module replacement, no build step required
- **Three play modes**: offline (vs AI), host a P2P game, or join an existing game
- **Example game included** — "Sentry Duel", a 2-player scoring game demonstrating rules and AI integration

## Install & Run

```bash
# Clone the repo
git clone <repo-url>
cd sentry-deck-engine

# Install dependencies
npm install

# Start the dev server (Vite, hot-reload)
npm run dev

# Open http://localhost:5173 in your browser
```

### Production build

```bash
npm run build
npm run preview   # preview the production build locally
```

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
│   ├── App.tsx               # Main app (engine, AI, network integration)
│   └── main.tsx              # Entry point
├── index.html
├── vite.config.ts
├── tsconfig.json
└── package.json
```

## How It Works

### Game Rules (JSON)

Game rules live in JSON files under `data/rules/`. Each rule set defines:

| Field | Type | Description |
|---|---|---|
| `name` | string | Display name of the game |
| `maxPlayers` | number | Maximum number of players (≥ 2) |
| `winCondition` | string | Human-readable description of the win condition |
| `actions` | object | Map of action names to executable body strings |

Each action body is a JavaScript expression that receives `(state, player)` and must return the mutated `state` object.

**Example** (`data/rules/example.json`):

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

1. Initializes players and state from the rules and a list of player IDs.
2. Applies moves by looking up the corresponding action function.
3. Cycles through players each turn.
4. Returns a new state reference (via `structuredClone`) so React detects changes.

### AI Opponents

The `getBestMove()` function in `src/ai.ts` provides two difficulty levels:

- **Easy** — randomly selects from available moves.
- **Hard** — deep-clones the state, evaluates each action by simulating it, and returns the move that produces a winner.

### Peer-to-Peer Networking

The `NetworkManager` class wraps PeerJS for WebRTC communication:

- Generates a unique peer ID automatically.
- Accepts incoming connections and connects to remote peers by ID.
- Broadcasts game state to all connected peers.
- Handles connection close and error events.

## Testing

This project uses a lightweight testing approach:

```bash
# TypeScript type-check (catches type errors before build)
npx tsc --noEmit

# Lint
npm run lint

# Production build (also runs type-check via tsc -b)
npm run build
```

Tests create temporary files and databases in the OS temp folder and clean up after themselves. No persistent test data is committed.

## Becoming a Plugin

SentryDeck Engine is designed to be embeddable. To use it as a plugin in another project:

1. **Import the engine**: Copy `src/engine.ts`, `src/types.ts`, `src/rules.ts`, and `src/ai.ts` into your project.
2. **Provide your own rules**: Create a JSON file under `data/rules/` with your game's actions and win condition.
3. **Integrate the UI**: Use the `GameBoard` component or build your own rendering layer on top of the `GameState` object.
4. **Add networking** (optional): Use `NetworkManager` from `src/network.ts` for P2P multiplayer, or skip it for single-player / local multiplayer.

The engine is framework-agnostic at its core — `GameEngine` and `GameRules` are plain TypeScript classes and interfaces. The React hook (`useGame`) and components are optional conveniences.

## License

This project is provided as-is for game prototyping and experimentation.
