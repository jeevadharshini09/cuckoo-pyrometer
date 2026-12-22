import { AMBIENT_PHASES } from './config.js';
import { setStatusMessage } from './state.js';

/**
 * Switches ambient phase between EXPANSION and CONTRACTION and updates each
 * pyrometer node's target filament color accordingly.
 */
export function flipAmbientPhase(state) {
  const { ambient } = state;
  const nextPhase =
    ambient.phase === AMBIENT_PHASES.EXPANSION
      ? AMBIENT_PHASES.CONTRACTION
      : AMBIENT_PHASES.EXPANSION;

  ambient.phase = nextPhase;
  ambient.phaseCount += 1;

  for (const node of state.nodes) {
    node.targetFilamentIndex =
      nextPhase === AMBIENT_PHASES.EXPANSION
        ? node.expansionTargetIndex
        : node.contractionTargetIndex;
  }

  const label =
    nextPhase === AMBIENT_PHASES.EXPANSION
      ? 'EXPANSION PHASE — Kilns heating! Re-match filament colors!'
      : 'CONTRACTION PHASE — Kilns cooling! Re-match filament colors!';
  setStatusMessage(state, label, 2.8);

  return nextPhase;
}

/**
 * Advances the ambient temperature cycle and computes smooth thermal drift
 * across Expansion (positive heating) and Contraction (negative cooling) waves.
 *
 * Returns { flipped: boolean, phase: string }.
 */
export function updateAmbientCycle(state, dt) {
  const { ambient } = state;
  let flipped = false;

  ambient.phaseTimer -= dt;
  if (ambient.phaseTimer <= 0) {
    ambient.phaseTimer += ambient.cycleDuration;
    if (ambient.phaseTimer <= 0) {
      ambient.phaseTimer = ambient.cycleDuration;
    }
    flipAmbientPhase(state);
    flipped = true;
  }

  const progress = 1 - ambient.phaseTimer / Math.max(0.1, ambient.cycleDuration);
  const waveScale = 0.55 + 0.45 * Math.sin(progress * Math.PI);
  const strength = ambient.strength ?? 6.5;

  ambient.thermalDrift =
    ambient.phase === AMBIENT_PHASES.EXPANSION
      ? strength * waveScale
      : -strength * waveScale;

  return { flipped, phase: ambient.phase };
}
