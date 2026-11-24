# Changelog

All notable changes to this project will be documented in this file.

## [0.1.0] — 2026-11-24

### Added

- **Peer-to-peer multiplayer** via WebRTC using PeerJS — host or join a game with no server required
- **AI opponents** with configurable difficulty (easy / hard) and strategy hooks
- **JSON-based rules format** — define a new game in a single JSON file under `data/rules/`
- **Deterministic game state engine** — every move produces a new state reference, enabling replay capability
- **Three play modes**: offline (vs AI), host a P2P game, or join an existing game
- **Example game** ("Sentry Duel") demonstrating rules definition and AI integration
- **Zero-config local development** with Vite hot-reload

### Fixed

- **Offline mode bot never played** — both players were created with `isBot: false`; fixed by marking player2 as a bot in offline mode
- **AI hard mode mutated game state** — `getBestMove()` now uses `structuredClone()` to deep-clone state before evaluating actions, preventing mutations from leaking back
- **P2P join mode applied moves for the wrong player** — joiner's buttons now correctly apply moves for `player2` instead of always applying for `player1`
- **P2P join broadcast overwrote host state** — joiner now requests state from host instead of broadcasting an empty engine state
- **Win condition was hardcoded** — win condition is now defined in the rules JSON and checked dynamically

[0.1.0]: https://github.com/owner/sentry-deck-engine/releases/tag/v0.1.0
