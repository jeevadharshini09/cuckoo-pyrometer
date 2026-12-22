/**
 * Core configuration, canvas dimensions, carved clockmaker attic palette,
 * filament color definitions, and Hard-difficulty gameplay constants
 * for G1393: Cuckoo Pyrometer.
 */

export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 600;

export const GAME_STATES = Object.freeze({
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  GAME_OVER: 'GAME_OVER',
  VICTORY: 'VICTORY',
});

export const AMBIENT_PHASES = Object.freeze({
  EXPANSION: 'EXPANSION',
  CONTRACTION: 'CONTRACTION',
});

export const FILAMENTS = Object.freeze([
  {
    id: 'amber',
    name: 'Amber',
    glyph: '▲',
    color: '#f09d38',
    glow: 'rgba(240, 157, 56, 0.35)',
  },
  {
    id: 'cobalt',
    name: 'Cobalt',
    glyph: '◆',
    color: '#4ea8ff',
    glow: 'rgba(78, 168, 255, 0.35)',
  },
  {
    id: 'emerald',
    name: 'Emerald',
    glyph: '●',
    color: '#4fd18b',
    glow: 'rgba(79, 209, 139, 0.35)',
  },
]);

export const PALETTE = Object.freeze({
  // Carved clockmaker attic
  atticFloor: '#17100c',
  atticGrain: '#241912',
  rafterWood: '#3a2618',
  rafterHighlight: '#5c3d27',
  carvedTrim: '#9a6e38',
  brassDark: '#6c4d21',
  brassMid: '#be8b3e',
  brassBright: '#eec373',

  // Ambient thermal tints
  expansionTint: 'rgba(232, 108, 48, 0.12)',
  contractionTint: 'rgba(72, 150, 232, 0.12)',

  // Kiln zones & fragile cores
  kilnFrame: '#291e17',
  kilnTrack: '#130e0b',
  kilnRegulated: '#4fd18b',
  kilnWarn: '#f0a843',
  kilnMelt: '#e84f45',
  coreHealthy: '#7be3ff',
  coreCritical: '#ff5d52',

  // Unsynchronized cuckoo weights
  weightBrass: '#c48336',
  weightShadow: '#452b14',
  weightDanger: '#e85b48',
  chainSteel: '#8e8478',

  // Clockmaker striker (player)
  playerBody: '#f5ead6',
  playerTrim: '#e89b3c',
  playerCore: '#4ea8ff',

  // HUD & overlays
  hudBg: 'rgba(18, 12, 9, 0.88)',
  hudBorder: 'rgba(232, 155, 60, 0.45)',
  textLight: '#f4ead6',
  textMuted: '#baa790',
});

export const GAME_CONFIG = Object.freeze({
  maxDt: 0.05,

  // Player striker kinematics
  playerRadius: 15,
  playerSpeed: 245,
  interactRadius: 72,
  hitInvulnSeconds: 1.0,
  hitStunSeconds: 0.35,

  // Pendulum-chime pyrometer tuning
  pyrometerRadius: 34,
  pendulumMaxAngleDeg: 44,
  chimeSweetSpotDeg: 14, // Hard timing window around vertical center
  resonantChimePull: 17, // strong temperature pull toward target on sweet-spot match
  standardChimePull: 8.5, // pull when color-matched off-beat
  dissonantHeatSpike: 11, // kiln heat spike on wrong-color chime strike
  dissonantCoreDamage: 9,
  resonantCoreHeal: 5.5,
  chimeCooldownSeconds: 0.45,

  // Kiln & fragile core rules (Hard difficulty)
  regulatedTolerance: 8,
  regulatedHoldSeconds: 2.6,
  matchedRegulateRate: 8.5, // passive pull toward target when node filament matches
  mismatchDriftRate: 7.2, // extra drift away from target when filament mismatches
  meltThresholdHigh: 80, // kiln temp above this melts the fragile core
  meltThresholdLow: 20, // extreme contraction instability also stresses core
  meltDamagePerSec: 15.5,
  coreRecoveryPerSec: 3.2, // slow recovery when kiln is regulated

  // Cuckoo weight collision penalty (Level 2)
  weightHitCoreDamage: 14,
  weightKnockbackSpeed: 260,
});
