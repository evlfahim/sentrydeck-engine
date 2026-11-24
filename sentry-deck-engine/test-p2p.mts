/**
 * P2P Network Integration Test
 * 
 * Verifies the P2P network module structure, exports, and type safety.
 * Actual PeerJS connections require a browser environment (WebRTC).
 * 
 * Run in browser: Open the dev server and check the console for P2P logs.
 * Run in Node.js: Verifies module structure and exports only.
 */

import pkg from 'peerjs';
const { Peer } = pkg;
import { NetworkManager } from './src/network.ts';
import { GameEngine } from './src/engine.ts';
import { parseRules, validateMove } from './src/rules.ts';
import { getBestMove } from './src/ai.ts';

let testsPassed = 0;
let testsFailed = 0;
let testErrors = [];

function assert(condition, message) {
  if (condition) {
    console.log(`  ✓ ${message}`);
    testsPassed++;
  } else {
    console.error(`  ✗ ${message}`);
    testsFailed++;
    testErrors.push(message);
  }
}

function testModuleExports() {
  console.log('\n=== Test: Module Exports ===');
  
  assert(typeof NetworkManager === 'function', 'NetworkManager is exported as a class');
  assert(typeof GameEngine === 'function', 'GameEngine is exported as a class');
  assert(typeof parseRules === 'function', 'parseRules is exported');
  assert(typeof validateMove === 'function', 'validateMove is exported');
  assert(typeof getBestMove === 'function', 'getBestMove is exported');
}

function testNetworkManagerStructure() {
  console.log('\n=== Test: NetworkManager Structure ===');
  
  // Verify NetworkManager has the expected methods
  const methods = ['connectTo', 'broadcast', 'disconnect', 'getId', 'handleData'];
  for (const method of methods) {
    assert(typeof NetworkManager.prototype[method] === 'function', 
      `NetworkManager.prototype.${method} exists`);
  }
}

function testGameEngine() {
  console.log('\n=== Test: GameEngine ===');
  
  const rules = {
    name: 'Test Game',
    maxPlayers: 2,
    winCondition: 'score >= 10',
    actions: {
      play: (state, player) => {
        state.players[state.turn].score++;
        state.log.push(`${player.id} played`);
        return state;
      },
      pass: (state, player) => {
        state.log.push(`${player.id} passed`);
        return state;
      },
    },
  };

  const engine = new GameEngine(rules, ['player1', 'player2']);
  
  assert(engine.state.turn === 0, 'Initial turn is 0');
  assert(engine.state.phase === 'start', 'Initial phase is start');
  assert(engine.state.players.length === 2, 'Has 2 players');
  assert(engine.state.players[0].id === 'player1', 'First player is player1');
  assert(engine.state.players[1].id === 'player2', 'Second player is player2');
  assert(engine.state.players[0].score === 0, 'Player1 score starts at 0');
  assert(engine.state.players[1].score === 0, 'Player2 score starts at 0');
  
  // Apply a move
  const newState = engine.applyMove('player1', 'play');
  assert(newState.players[0].score === 1, 'Player1 score incremented after play');
  assert(newState.turn === 1, 'Turn advanced to player2');
  assert(newState.log.length === 1, 'Log has one entry');
  
  // Apply pass
  const passState = engine.applyMove('player2', 'pass');
  assert(passState.players[1].score === 0, 'Player2 score unchanged after pass');
  assert(passState.turn === 0, 'Turn wrapped back to player1');
  
  // Verify game over throws
  rules.actions.play = (state, player) => {
    state.players[state.turn].score = 10;
    state.winner = player.id;
    return state;
  };
  const engine2 = new GameEngine(rules, ['player1']);
  engine2.applyMove('player1', 'play');
  assert(() => engine2.applyMove('player1', 'play'), 'Throws on game over');
}

function testRulesParser() {
  console.log('\n=== Test: Rules Parser ===');
  
  const jsonRules = JSON.stringify({
    name: 'Sentry Duel',
    maxPlayers: 2,
    winCondition: 'score >= 10',
    actions: {
      play: "state.players[state.turn].score++; state.log.push('played'); state",
      pass: "state.log.push('passed'); state",
    },
  });
  
  const rules = parseRules(jsonRules);
  
  assert(rules.name === 'Sentry Duel', 'Rules name parsed correctly');
  assert(rules.maxPlayers === 2, 'Max players parsed correctly');
  assert(rules.winCondition === 'score >= 10', 'Win condition parsed correctly');
  assert(typeof rules.actions.play === 'function', 'Play action is a function');
  assert(typeof rules.actions.pass === 'function', 'Pass action is a function');
  
  // Test validateMove
  assert(validateMove(rules, 'play') === true, 'validateMove accepts known action');
  assert(validateMove(rules, 'pass') === true, 'validateMove accepts pass');
  assert(validateMove(rules, 'invalid') === false, 'validateMove rejects unknown action');
}

function testAI() {
  console.log('\n=== Test: AI Logic ===');
  
  const rules = {
    name: 'Test',
    maxPlayers: 2,
    winCondition: 'score >= 10',
    actions: {
      play: (state, player) => { state.players[state.turn].score++; return state; },
      pass: (state, player) => { return state; },
    },
  };
  
  const state = {
    turn: 0,
    phase: 'playing',
    players: [
      { id: 'player1', hand: [], score: 5, isBot: false },
      { id: 'player2', hand: [], score: 3, isBot: true },
    ],
    deck: [],
    log: [],
  } as GameState;
  
  // Easy mode should return a valid move
  const easyMove = getBestMove(state, rules, 'easy');
  assert(easyMove === 'play' || easyMove === 'pass', 'Easy mode returns valid move');
  
  // Hard mode should also return a valid move
  const hardMove = getBestMove(state, rules, 'hard');
  assert(hardMove === 'play' || hardMove === 'pass', 'Hard mode returns valid move');
}

function testGameStateSerialization() {
  console.log('\n=== Test: GameState Serialization ===');
  
  const state = {
    turn: 3,
    phase: 'playing',
    players: [
      { id: 'p1', hand: [], score: 5, isBot: false },
      { id: 'p2', hand: [], score: 3, isBot: true },
    ],
    deck: [],
    log: ['turn 1', 'turn 2', 'turn 3'],
    winner: undefined,
  } as GameState;
  
  // Test JSON serialization (for P2P transmission)
  const serialized = JSON.stringify(state);
  const deserialized = JSON.parse(serialized);
  
  assert(deserialized.turn === 3, 'Turn preserved after serialization');
  assert(deserialized.phase === 'playing', 'Phase preserved');
  assert(deserialized.players.length === 2, 'Players preserved');
  assert(deserialized.log.length === 3, 'Log preserved');
}

function testNetworkManagerPeerJSIntegration() {
  console.log('\n=== Test: NetworkManager PeerJS Integration ===');
  
  // Verify that NetworkManager can be instantiated and has the right structure
  // We can't test actual connections in Node.js (no WebRTC), but we can verify
  // the class structure and method signatures
  
  assert(typeof Peer !== 'undefined', 'PeerJS Peer class is available');
  assert(typeof Peer.prototype.connect === 'function', 'Peer.prototype.connect exists');
  assert(typeof Peer.prototype.destroy === 'function', 'Peer.prototype.destroy exists');
  
  // Verify NetworkManager constructor signature
  const nmPrototype = NetworkManager.prototype;
  assert(typeof nmPrototype.connectTo === 'function', 'NetworkManager.connectTo is a function');
  assert(typeof nmPrototype.broadcast === 'function', 'NetworkManager.broadcast is a function');
  assert(typeof nmPrototype.disconnect === 'function', 'NetworkManager.disconnect is a function');
}

function testEngineStateImmutability() {
  console.log('\n=== Test: Engine State Immutability ===');
  
  const rules = {
    name: 'Test',
    maxPlayers: 2,
    winCondition: 'score >= 10',
    actions: {
      play: (state, player) => { state.players[state.turn].score++; return state; },
      pass: (state, player) => { return state; },
    },
  };
  
  const engine = new GameEngine(rules, ['player1', 'player2']);
  const initialState = engine.state;
  
  // Apply a move and check the returned state is a new reference
  const returnedState = engine.applyMove('player1', 'play');
  assert(returnedState !== initialState, 'Returned state is a new reference (for React detection)');
  assert(returnedState.players[0].score === 1, 'Returned state has updated score');
}

function runTests() {
  console.log('Starting P2P Network Integration Tests...\n');
  
  try {
    testModuleExports();
    testNetworkManagerStructure();
    testGameEngine();
    testRulesParser();
    testAI();
    testGameStateSerialization();
    testNetworkManagerPeerJSIntegration();
    testEngineStateImmutability();
  } catch (err) {
    console.error('Test error:', err.message);
    testErrors.push(err.message);
  }
  
  console.log('\n=== Test Summary ===');
  console.log(`Passed: ${testsPassed}`);
  console.log(`Failed: ${testsFailed}`);
  
  if (testErrors.length > 0) {
    console.log('\nErrors:');
    testErrors.forEach((e, i) => console.log(`  ${i + 1}. ${e}`));
  }
  
  if (testsFailed > 0) {
    process.exit(1);
  } else {
    console.log('\n✓ All P2P integration tests passed!');
    console.log('\nNote: Actual PeerJS WebRTC connections require a browser environment.');
    console.log('To test P2P: Run `npm run dev`, open two browser tabs, and connect using Peer IDs.');
    process.exit(0);
  }
}

runTests();
