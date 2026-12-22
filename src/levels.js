import { AMBIENT_PHASES } from './config.js';

/**
 * Level 1 and Level 2 blueprints for G1393: Cuckoo Pyrometer.
 *
 * Level 1: Carved clockmaker attic introduction — two-node pyrometer, two kiln zones,
 *          Expansion/Contraction thermal cycling, and NO active unsynchronized cuckoo weights.
 * Level 2: High-pressure finale — three-node coupled pyrometer, three kiln zones,
 *          rapid thermal cycling, and moving unsynchronized cuckoo weights blocking routes.
 */

export const LEVELS = [
  {
    id: 1,
    name: 'Level 1: Clockmaker West Attic',
    subtitle: 'Introductory Attic — Two-Node Pyrometer (No Active Cuckoo Weights)',
    introHint: 'Match filament color (Q/E) & strike chime (Space) in the gold arc to regulate kilns!',
    targetTemp: 54,
    tolerance: 8.5,
    holdSeconds: 2.2,
    initialPhase: AMBIENT_PHASES.EXPANSION,
    ambientCycleSeconds: 10.5,
    ambientStrength: 6.2,
    playerStart: { x: 480, y: 465 },
    bounds: { minX: 64, maxX: 896, minY: 195, maxY: 542 },
    kilns: [
      {
        id: 'kiln-west',
        label: 'West Kiln Zone',
        x: 280,
        y: 122,
        initialTemp: 70,
      },
      {
        id: 'kiln-east',
        label: 'East Kiln Zone',
        x: 680,
        y: 122,
        initialTemp: 72,
      },
    ],
    nodes: [
      {
        id: 'node-1',
        label: 'West Pyrometer',
        x: 280,
        y: 355,
        initialFilamentIndex: 0,
        expansionTargetIndex: 1, // Cobalt during Expansion
        contractionTargetIndex: 0, // Amber during Contraction
        pendulumFreq: 2.25,
        pendulumPhaseOffset: 0.2,
        links: [
          { kilnId: 'kiln-west', weight: 1.0 },
          { kilnId: 'kiln-east', weight: 0.22 },
        ],
      },
      {
        id: 'node-2',
        label: 'East Pyrometer',
        x: 680,
        y: 355,
        initialFilamentIndex: 2,
        expansionTargetIndex: 2, // Emerald during Expansion
        contractionTargetIndex: 0, // Amber during Contraction
        pendulumFreq: 2.25,
        pendulumPhaseOffset: 1.7,
        links: [
          { kilnId: 'kiln-east', weight: 1.0 },
          { kilnId: 'kiln-west', weight: 0.22 },
        ],
      },
    ],
    // Level 1 intentionally has no active unsynchronized cuckoo weights
    cuckooWeights: [],
  },
  {
    id: 2,
    name: 'Level 2: Grand Cuckoo Belfry',
    subtitle: 'Finale — Moving Unsynchronized Cuckoo Weights & 3-Node Array',
    introHint: 'Dodge unsynchronized cuckoo weights, match all 3 filaments, and strike resonant chimes!',
    targetTemp: 54,
    tolerance: 7.5,
    holdSeconds: 2.8,
    initialPhase: AMBIENT_PHASES.EXPANSION,
    ambientCycleSeconds: 8.0,
    ambientStrength: 8.6,
    playerStart: { x: 480, y: 500 },
    bounds: { minX: 64, maxX: 896, minY: 195, maxY: 545 },
    kilns: [
      {
        id: 'kiln-west',
        label: 'West Kiln Zone',
        x: 200,
        y: 122,
        initialTemp: 74,
      },
      {
        id: 'kiln-center',
        label: 'Heart Kiln Zone',
        x: 480,
        y: 116,
        initialTemp: 76,
      },
      {
        id: 'kiln-east',
        label: 'East Kiln Zone',
        x: 760,
        y: 122,
        initialTemp: 74,
      },
    ],
    nodes: [
      {
        id: 'node-1',
        label: 'West Pyrometer',
        x: 190,
        y: 388,
        initialFilamentIndex: 0,
        expansionTargetIndex: 1, // Cobalt
        contractionTargetIndex: 0, // Amber
        pendulumFreq: 2.65,
        pendulumPhaseOffset: 0.0,
        links: [
          { kilnId: 'kiln-west', weight: 1.0 },
          { kilnId: 'kiln-center', weight: 0.3 },
        ],
      },
      {
        id: 'node-2',
        label: 'Heart Pyrometer',
        x: 480,
        y: 318,
        initialFilamentIndex: 1,
        expansionTargetIndex: 2, // Emerald
        contractionTargetIndex: 1, // Cobalt
        pendulumFreq: 2.85,
        pendulumPhaseOffset: 1.25,
        links: [
          { kilnId: 'kiln-center', weight: 0.95 },
          { kilnId: 'kiln-west', weight: 0.25 },
          { kilnId: 'kiln-east', weight: 0.25 },
        ],
      },
      {
        id: 'node-3',
        label: 'East Pyrometer',
        x: 770,
        y: 388,
        initialFilamentIndex: 2,
        expansionTargetIndex: 1, // Cobalt
        contractionTargetIndex: 2, // Emerald
        pendulumFreq: 2.55,
        pendulumPhaseOffset: 2.4,
        links: [
          { kilnId: 'kiln-east', weight: 1.0 },
          { kilnId: 'kiln-center', weight: 0.3 },
        ],
      },
    ],
    // Unsynchronized cuckoo weights (distinct speeds, phase offsets, and axes)
    cuckooWeights: [
      {
        id: 'weight-west-lane',
        baseX: 335,
        baseY: 350,
        ampX: 48,
        ampY: 112,
        speedX: 1.9,
        speedY: 2.45,
        phaseOffset: 0.4,
        radius: 20,
      },
      {
        id: 'weight-east-lane',
        baseX: 625,
        baseY: 350,
        ampX: 48,
        ampY: 112,
        speedX: 2.15,
        speedY: 1.75,
        phaseOffset: 2.3,
        radius: 20,
      },
      {
        id: 'weight-belfry-cross',
        baseX: 480,
        baseY: 428,
        ampX: 245,
        ampY: 24,
        speedX: 1.65,
        speedY: 2.9,
        phaseOffset: 1.1,
        radius: 19,
      },
    ],
  },
];

export function getLevelBlueprint(levelIndex) {
  const safeIndex = Math.max(0, Math.min(LEVELS.length - 1, levelIndex));
  return LEVELS[safeIndex];
}
