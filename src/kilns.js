import { AMBIENT_PHASES, GAME_CONFIG, GAME_STATES } from './config.js';
import { clamp } from './math.js';
import { isNodeMatched } from './pyrometer.js';
import { adjustCoreIntegrity } from './state.js';

/**
 * Checks whether a single kiln zone sits within the safe regulated temperature band.
 */
export function isKilnRegulated(kiln, tolerance) {
  return Math.abs(kiln.temp - kiln.targetTemp) <= tolerance;
}

/**
 * Updates kiln zone temperatures under ambient Expansion/Contraction drift and
 * filament-matched pyrometer regulation, evaluates fragile core melt risk,
 * and tracks level-clear hold progress.
 *
 * Returns { allRegulated: boolean, levelCleared: boolean, meltingCount: number }.
 */
export function updateKilns(state, dt) {
  const tolerance = state.levelMeta?.tolerance ?? GAME_CONFIG.regulatedTolerance;
  const ambientDrift = state.ambient.thermalDrift ?? 0;

  // Accumulate pyrometer regulation / mismatch forces per kiln
  const netControl = new Map(state.kilns.map((k) => [k.id, 0]));
  const kilnMap = new Map(state.kilns.map((k) => [k.id, k]));

  for (const node of state.nodes) {
    const matched = isNodeMatched(node);
    for (const link of node.links) {
      const kiln = kilnMap.get(link.kilnId);
      if (!kiln) continue;

      if (matched) {
        const error = kiln.targetTemp - kiln.temp;
        const pull = clamp(error * 0.45, -1, 1) * GAME_CONFIG.matchedRegulateRate * link.weight;
        netControl.set(kiln.id, (netControl.get(kiln.id) ?? 0) + pull);
      } else {
        // Mismatched filament amplifies ambient thermal runaway
        const runawayDir =
          state.ambient.phase === AMBIENT_PHASES.EXPANSION ? 1 : -1;
        const drift = runawayDir * GAME_CONFIG.mismatchDriftRate * link.weight * 0.55;
        netControl.set(kiln.id, (netControl.get(kiln.id) ?? 0) + drift);
      }
    }
  }

  let regulatedCount = 0;
  let meltingCount = 0;

  for (const kiln of state.kilns) {
    const controlDelta = netControl.get(kiln.id) ?? 0;
    kiln.temp = clamp(kiln.temp + (ambientDrift + controlDelta) * dt, 0, 100);

    kiln.regulated = isKilnRegulated(kiln, tolerance);
    kiln.melting =
      kiln.temp >= GAME_CONFIG.meltThresholdHigh ||
      kiln.temp <= GAME_CONFIG.meltThresholdLow;

    if (kiln.regulated) {
      regulatedCount += 1;
    }
    if (kiln.melting) {
      meltingCount += 1;
    }

    if (state.mode === GAME_STATES.PLAYING) {
      if (kiln.melting) {
        const overFactor =
          kiln.temp >= GAME_CONFIG.meltThresholdHigh
            ? 1 + (kiln.temp - GAME_CONFIG.meltThresholdHigh) / 18
            : 1 + (GAME_CONFIG.meltThresholdLow - kiln.temp) / 18;
        adjustCoreIntegrity(
          state,
          kiln,
          -GAME_CONFIG.meltDamagePerSec * overFactor * dt,
          kiln.temp >= GAME_CONFIG.meltThresholdHigh
            ? 'Fragile core melted from excessive kiln heat!'
            : 'Fragile core fractured from extreme contraction chill!',
        );
        if (state.mode === GAME_STATES.GAME_OVER) {
          return { allRegulated: false, levelCleared: false, meltingCount };
        }
      } else if (kiln.regulated && kiln.coreIntegrity < 100) {
        adjustCoreIntegrity(state, kiln, GAME_CONFIG.coreRecoveryPerSec * dt);
      }
    }
  }

  const allRegulated = state.kilns.length > 0 && regulatedCount === state.kilns.length;
  state.allRegulated = allRegulated;

  if (allRegulated) {
    state.regulateHoldTimer = Math.min(
      state.regulateHoldRequired,
      state.regulateHoldTimer + dt,
    );
  } else {
    state.regulateHoldTimer = Math.max(0, state.regulateHoldTimer - dt * 1.25);
  }

  const levelCleared =
    allRegulated &&
    state.regulateHoldTimer >= state.regulateHoldRequired &&
    state.mode === GAME_STATES.PLAYING;

  return { allRegulated, levelCleared, meltingCount };
}
