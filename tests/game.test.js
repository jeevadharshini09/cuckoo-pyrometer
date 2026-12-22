import { updateAmbientCycle } from '../src/ambient.js';
import { AMBIENT_PHASES, FILAMENTS, GAME_CONFIG, GAME_STATES } from '../src/config.js';
import { updateCuckooWeights } from '../src/cuckooWeights.js';
import { stepGame } from '../src/game.js';
import { getLevelBlueprint, LEVELS } from '../src/levels.js';
import {
  circleIntersectsCircle,
  computePendulumAngleDeg,
  isPendulumInSweetSpot,
  wrapIndex,
} from '../src/math.js';
import {
  cycleFilament,
  isNodeMatched,
  setFilamentIndex,
  strikeChime,
} from '../src/pyrometer.js';
import { createGameState, loadLevelIntoState, transitionMode } from '../src/state.js';

function assert(condition, message) {
  if (!condition) {
    throw new Error(message || 'Assertion failed');
  }
}

function assertApprox(actual, expected, eps, message) {
  if (Math.abs(actual - expected) > eps) {
    throw new Error(`${message || 'assertApprox failed'}: expected ${expected} +/- ${eps}, got ${actual}`);
  }
}

function emptyInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    moveTarget: null,
  };
}

const tests = [];
function test(name, fn) {
  tests.push({ name, fn });
}

test('math: wrapIndex, pendulum angle, sweet spot, and circle collision', () => {
  assert(wrapIndex(-1, 3) === 2, 'wrapIndex negative');
  assert(wrapIndex(4, 3) === 1, 'wrapIndex overflow');
  assertApprox(computePendulumAngleDeg(0, 44), 0, 1e-6, 'pendulum center');
  assertApprox(computePendulumAngleDeg(Math.PI / 2, 44), 44, 1e-6, 'pendulum peak');
  assert(isPendulumInSweetSpot(10, 14) === true, 'inside sweet spot');
  assert(isPendulumInSweetSpot(-20, 14) === false, 'outside sweet spot');

  const hit = circleIntersectsCircle(100, 100, 15, 120, 100, 19);
  assert(hit.hit === true, 'expected circle collision');
  assertApprox(hit.nx, -1, 1e-6, 'push normal points left (-x)');
});

test('levels: Level 1 has 2 nodes & 0 cuckoo weights; Level 2 has 3 nodes & moving cuckoo weights', () => {
  assert(LEVELS.length === 2, 'expected 2 playable levels');
  const lvl1 = getLevelBlueprint(0);
  const lvl2 = getLevelBlueprint(1);

  assert(lvl1.nodes.length === 2, 'Level 1 must have two-node pyrometer');
  assert(lvl1.kilns.length === 2, 'Level 1 must have 2 kiln zones');
  assert(lvl1.cuckooWeights.length === 0, 'Level 1 must have no active cuckoo weights');

  assert(lvl2.nodes.length === 3, 'Level 2 must have 3 pyrometer nodes');
  assert(lvl2.kilns.length === 3, 'Level 2 must have 3 kiln zones');
  assert(lvl2.cuckooWeights.length >= 3, 'Level 2 must have moving cuckoo weights');
});

test('ambient: Expansion cycles to Contraction and updates target filament colors', () => {
  const lvl1 = getLevelBlueprint(0);
  const state = createGameState(0, lvl1);
  transitionMode(state, GAME_STATES.PLAYING);

  assert(state.ambient.phase === AMBIENT_PHASES.EXPANSION, 'starts in EXPANSION');
  const initialTargets = state.nodes.map((n) => n.targetFilamentIndex);

  const step = 0.05;
  const stepsToFlip = Math.ceil((lvl1.ambientCycleSeconds + 0.1) / step);
  let flipped = false;
  for (let i = 0; i < stepsToFlip; i += 1) {
    const res = updateAmbientCycle(state, step);
    if (res.flipped) flipped = true;
  }

  assert(flipped === true, 'ambient phase should flip after cycleDuration');
  assert(state.ambient.phase === AMBIENT_PHASES.CONTRACTION, 'flipped to CONTRACTION');
  assert(state.ambient.thermalDrift < 0, 'contraction produces negative thermal drift');
  assert(
    state.nodes.some((n, idx) => n.targetFilamentIndex !== initialTargets[idx]),
    'node target filaments update on phase change',
  );
});

test('pyrometer: matching filament & resonant chime regulates kiln; mismatched chime spikes heat & damages core', () => {
  const lvl1 = getLevelBlueprint(0);
  const state = createGameState(0, lvl1);
  transitionMode(state, GAME_STATES.PLAYING);

  const node = state.nodes[0];
  // Force mismatch
  setFilamentIndex(state, node.id, (node.targetFilamentIndex + 1) % FILAMENTS.length);
  const tempBefore = state.kilns[0].temp;
  const coreBefore = state.kilns[0].coreIntegrity;
  const bad = strikeChime(state, node.id);
  assert(bad.quality === 'dissonant', 'mismatched strike should be dissonant');
  assert(state.kilns[0].temp > tempBefore, 'dissonant strike heats kiln');
  assert(state.kilns[0].coreIntegrity < coreBefore, 'dissonant strike damages fragile core');

  // Now match & strike inside sweet spot
  node.chimeCooldown = 0;
  node.inSweetSpot = true;
  setFilamentIndex(state, node.id, node.targetFilamentIndex);
  assert(isNodeMatched(node) === true, 'node should report matched');
  const tempMid = state.kilns[0].temp;
  const coreMid = state.kilns[0].coreIntegrity;
  const good = strikeChime(state, node.id);
  assert(good.quality === 'resonant', 'sweet-spot matched strike should be resonant');
  assert(state.kilns[0].temp < tempMid, 'resonant chime pulls hot kiln down toward target');
  assert(state.kilns[0].coreIntegrity > coreMid, 'resonant chime stabilizes fragile core');
});

test('gameplay: Level 1 regulates both kilns and transitions to LEVEL_COMPLETE', () => {
  const lvl1 = getLevelBlueprint(0);
  const state = createGameState(0, lvl1);
  transitionMode(state, GAME_STATES.PLAYING);

  const input = emptyInput();
  for (let i = 0; i < 200; i += 1) {
    // Keep both nodes matched to current Expansion/Contraction targets and strike when in sweet spot
    for (const node of state.nodes) {
      if (!isNodeMatched(node)) {
        setFilamentIndex(state, node.id, node.targetFilamentIndex);
      }
      if (node.inSweetSpot && node.chimeCooldown <= 0) {
        strikeChime(state, node.id);
      }
    }
    stepGame(state, input, 0.05);
    if (state.mode === GAME_STATES.LEVEL_COMPLETE) break;
  }

  assert(state.mode === GAME_STATES.LEVEL_COMPLETE, `expected LEVEL_COMPLETE, got ${state.mode}`);
  assert(state.kilns.every((k) => k.regulated), 'all Level 1 kilns must be regulated');
});

test('gameplay: Level 2 regulates all 3 kilns across phase cycles and transitions to VICTORY', () => {
  const lvl2 = getLevelBlueprint(1);
  const state = createGameState(1, lvl2);
  transitionMode(state, GAME_STATES.PLAYING);

  const input = emptyInput();
  for (let i = 0; i < 240; i += 1) {
    for (const node of state.nodes) {
      if (!isNodeMatched(node)) {
        setFilamentIndex(state, node.id, node.targetFilamentIndex);
      }
      if (node.inSweetSpot && node.chimeCooldown <= 0) {
        strikeChime(state, node.id);
      }
    }
    stepGame(state, input, 0.05);
    if (state.mode === GAME_STATES.VICTORY) break;
  }

  assert(state.mode === GAME_STATES.VICTORY, `expected VICTORY, got ${state.mode}`);
  assert(state.kilns.every((k) => k.regulated), 'all Level 2 kilns must be regulated');
});

test('cuckooWeights & gameOver: weight collisions and core meltdown trigger GAME_OVER, and restart resets cleanly', () => {
  const lvl2 = getLevelBlueprint(1);
  const state = createGameState(1, lvl2);
  transitionMode(state, GAME_STATES.PLAYING);

  updateCuckooWeights(state, 0.016, lvl2.bounds);
  const w = state.cuckooWeights[0];
  state.player.x = w.x;
  state.player.y = w.y;
  const hit = updateCuckooWeights(state, 0.016, lvl2.bounds);
  assert(hit.hit === true, 'expected cuckoo weight collision');
  assert(state.player.stunTimer > 0, 'collision applies brief stun');
  assert(state.kilns.some((k) => k.coreIntegrity < 100), 'collision jolts nearest core');

  // Force core meltdown via sustained overheating
  state.kilns[0].temp = 98;
  state.kilns[0].coreIntegrity = 4;
  const input = emptyInput();
  for (let i = 0; i < 30; i += 1) {
    stepGame(state, input, 0.05);
    if (state.mode === GAME_STATES.GAME_OVER) break;
  }
  assert(state.mode === GAME_STATES.GAME_OVER, `expected GAME_OVER on core melt, got ${state.mode}`);

  // Instant restart verification
  loadLevelIntoState(state, 1, lvl2);
  transitionMode(state, GAME_STATES.PLAYING);
  assert(state.mode === GAME_STATES.PLAYING, 'restart returns to PLAYING');
  assert(state.kilns.every((k) => k.coreIntegrity === 100), 'restart restores 100% core integrity');
  assert(state.regulateHoldTimer === 0, 'restart resets regulateHoldTimer');
});

export function runTests() {
  const results = [];
  let passed = 0;
  let failed = 0;

  for (const t of tests) {
    try {
      t.fn();
      passed += 1;
      results.push({ name: t.name, ok: true });
    } catch (err) {
      failed += 1;
      results.push({ name: t.name, ok: false, error: err.message });
    }
  }

  return { passed, failed, total: tests.length, results };
}

if (typeof process !== 'undefined' && process.versions?.node) {
  const summary = runTests();
  for (const r of summary.results) {
    console.log(`${r.ok ? 'PASS' : 'FAIL'} - ${r.name}${r.error ? `: ${r.error}` : ''}`);
  }
  console.log(`\n${summary.passed}/${summary.total} tests passed.`);
  if (summary.failed > 0) {
    process.exitCode = 1;
  }
}
