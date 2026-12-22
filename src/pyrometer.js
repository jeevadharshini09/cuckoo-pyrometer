import { FILAMENTS, GAME_CONFIG, GAME_STATES } from './config.js';
import {
  clamp,
  computePendulumAngleDeg,
  isPendulumInSweetSpot,
  wrapIndex,
} from './math.js';
import { adjustCoreIntegrity, setStatusMessage } from './state.js';

export function findNodeById(state, nodeId) {
  return state.nodes.find((node) => node.id === nodeId) ?? null;
}

export function isNodeMatched(node) {
  return node.activeFilamentIndex === node.targetFilamentIndex;
}

/**
 * Cycles a pyrometer node's active filament color by `step` (+1 or -1).
 */
export function cycleFilament(state, nodeId, step = 1) {
  const node = findNodeById(state, nodeId);
  if (!node) return null;

  node.activeFilamentIndex = wrapIndex(
    node.activeFilamentIndex + step,
    FILAMENTS.length,
  );
  const active = FILAMENTS[node.activeFilamentIndex];
  const matched = isNodeMatched(node);

  setStatusMessage(
    state,
    matched
      ? `${node.label}: ${active.name} filament MATCHED! Strike chime (Space/Click) in gold arc!`
      : `${node.label}: switched filament to ${active.name}.`,
    1.8,
  );

  return { node, matched, filament: active };
}

/**
 * Directly sets a pyrometer node's filament index.
 */
export function setFilamentIndex(state, nodeId, index) {
  const node = findNodeById(state, nodeId);
  if (!node) return false;
  node.activeFilamentIndex = wrapIndex(index, FILAMENTS.length);
  return true;
}

/**
 * Strikes the pendulum chime on a pyrometer unit.
 * - Matched color + pendulum inside sweet spot => Resonant Chime (strong kiln pull + core heal)
 * - Matched color off-beat => Standard Chime (moderate kiln pull)
 * - Mismatched color => Dissonant Surge (heat spike + fragile core damage)
 */
export function strikeChime(state, nodeId) {
  const node = findNodeById(state, nodeId);
  if (!node || state.mode !== GAME_STATES.PLAYING) {
    return { quality: null };
  }
  if (node.chimeCooldown > 0) {
    return { quality: 'cooldown' };
  }

  node.chimeCooldown = GAME_CONFIG.chimeCooldownSeconds;
  node.chimeFlashTimer = 0.55;

  const kilnMap = new Map(state.kilns.map((k) => [k.id, k]));
  const matched = isNodeMatched(node);
  const targetTemp = state.levelMeta?.targetTemp ?? 54;

  if (matched) {
    const resonant = node.inSweetSpot;
    const pullStrength = resonant
      ? GAME_CONFIG.resonantChimePull
      : GAME_CONFIG.standardChimePull;

    for (const link of node.links) {
      const kiln = kilnMap.get(link.kilnId);
      if (!kiln) continue;
      const diff = targetTemp - kiln.temp;
      const step = clamp(diff, -pullStrength * link.weight, pullStrength * link.weight);
      kiln.temp = clamp(kiln.temp + step, 0, 100);

      if (resonant) {
        adjustCoreIntegrity(
          state,
          kiln,
          GAME_CONFIG.resonantCoreHeal * link.weight,
        );
      }
    }

    node.lastChimeQuality = resonant ? 'resonant' : 'matched';
    setStatusMessage(
      state,
      resonant
        ? `RESONANT CHIME on ${node.label}! Kilns regulated & cores stabilized!`
        : `Chime on ${node.label} (off-beat). Time the gold arc for resonance!`,
      1.9,
    );
    return { quality: node.lastChimeQuality };
  }

  // Mismatched filament chime causes dissonant heat surge
  node.lastChimeQuality = 'dissonant';
  for (const link of node.links) {
    const kiln = kilnMap.get(link.kilnId);
    if (!kiln) continue;
    kiln.temp = clamp(
      kiln.temp + GAME_CONFIG.dissonantHeatSpike * link.weight,
      0,
      100,
    );
    adjustCoreIntegrity(
      state,
      kiln,
      -GAME_CONFIG.dissonantCoreDamage * link.weight,
      'Fragile core shattered from dissonant chime surge!',
    );
    if (state.mode === GAME_STATES.GAME_OVER) {
      break;
    }
  }

  if (state.mode === GAME_STATES.PLAYING) {
    const needed = FILAMENTS[node.targetFilamentIndex];
    setStatusMessage(
      state,
      `DISSONANT CHIME! Match ${needed.name} (${needed.glyph}) before striking!`,
      2.2,
    );
  }
  return { quality: 'dissonant' };
}

/**
 * Updates swinging pendulum kinematics and chime cooldown timers on all pyrometer nodes.
 */
export function updatePyrometers(state, dt) {
  for (const node of state.nodes) {
    node.pendulumPhase += node.pendulumFreq * dt;
    node.pendulumAngleDeg = computePendulumAngleDeg(
      node.pendulumPhase,
      GAME_CONFIG.pendulumMaxAngleDeg,
    );
    node.inSweetSpot = isPendulumInSweetSpot(
      node.pendulumAngleDeg,
      GAME_CONFIG.chimeSweetSpotDeg,
    );

    if (node.chimeCooldown > 0) {
      node.chimeCooldown = Math.max(0, node.chimeCooldown - dt);
    }
    if (node.chimeFlashTimer > 0) {
      node.chimeFlashTimer = Math.max(0, node.chimeFlashTimer - dt);
    }
  }
}
