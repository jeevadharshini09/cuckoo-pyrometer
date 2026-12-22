import { AMBIENT_PHASES, GAME_CONFIG, GAME_STATES } from './config.js';

/**
 * Creates a fresh mutable game state object for G1393: Cuckoo Pyrometer.
 */
export function createGameState(levelIndex = 0, levelBlueprint = null) {
  const state = {
    mode: GAME_STATES.MENU,
    levelIndex,
    elapsed: 0,
    muted: false,
    failReason: '',

    // Ambient Expansion / Contraction thermal cycle
    ambient: {
      phase: AMBIENT_PHASES.EXPANSION,
      cycleDuration: 10,
      phaseTimer: 10,
      thermalDrift: 0,
      phaseCount: 0,
    },

    // Regulation hold tracking
    regulateHoldTimer: 0,
    regulateHoldRequired: GAME_CONFIG.regulatedHoldSeconds,
    allRegulated: false,

    // Level metadata & entities
    levelMeta: null,
    player: {
      x: 480,
      y: 455,
      vx: 0,
      vy: 0,
      knockVx: 0,
      knockVy: 0,
      radius: GAME_CONFIG.playerRadius,
      facingAngle: -Math.PI / 2,
      invulnTimer: 0,
      stunTimer: 0,
      activeNodeId: null,
    },
    nodes: [],
    kilns: [],
    cuckooWeights: [],

    // UI & feedback
    selectedNodeIndex: 0,
    statusMessage: '',
    statusMessageTimer: 0,
  };

  if (levelBlueprint) {
    loadLevelIntoState(state, levelIndex, levelBlueprint);
  }

  return state;
}

/**
 * Populates an existing state container with a level blueprint while preserving
 * user settings such as `muted`.
 */
export function loadLevelIntoState(state, levelIndex, levelBlueprint) {
  state.levelIndex = levelIndex;
  state.elapsed = 0;
  state.failReason = '';
  state.regulateHoldTimer = 0;
  state.allRegulated = false;
  state.selectedNodeIndex = 0;

  state.levelMeta = {
    id: levelBlueprint.id,
    name: levelBlueprint.name,
    subtitle: levelBlueprint.subtitle,
    targetTemp: levelBlueprint.targetTemp,
    tolerance: levelBlueprint.tolerance ?? GAME_CONFIG.regulatedTolerance,
    holdSeconds: levelBlueprint.holdSeconds ?? GAME_CONFIG.regulatedHoldSeconds,
  };
  state.regulateHoldRequired = state.levelMeta.holdSeconds;

  const initialPhase = levelBlueprint.initialPhase ?? AMBIENT_PHASES.EXPANSION;
  const cycleDuration = levelBlueprint.ambientCycleSeconds ?? 10;
  state.ambient = {
    phase: initialPhase,
    cycleDuration,
    phaseTimer: cycleDuration,
    thermalDrift:
      initialPhase === AMBIENT_PHASES.EXPANSION
        ? levelBlueprint.ambientStrength
        : -levelBlueprint.ambientStrength,
    phaseCount: 0,
    strength: levelBlueprint.ambientStrength ?? 6.5,
  };

  state.player.x = levelBlueprint.playerStart.x;
  state.player.y = levelBlueprint.playerStart.y;
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.knockVx = 0;
  state.player.knockVy = 0;
  state.player.facingAngle = -Math.PI / 2;
  state.player.invulnTimer = 0;
  state.player.stunTimer = 0;
  state.player.activeNodeId = null;

  state.nodes = levelBlueprint.nodes.map((node) => ({
    id: node.id,
    label: node.label,
    x: node.x,
    y: node.y,
    activeFilamentIndex: node.initialFilamentIndex ?? 0,
    targetFilamentIndex:
      initialPhase === AMBIENT_PHASES.EXPANSION
        ? node.expansionTargetIndex
        : node.contractionTargetIndex,
    expansionTargetIndex: node.expansionTargetIndex,
    contractionTargetIndex: node.contractionTargetIndex,
    pendulumFreq: node.pendulumFreq ?? 2.2,
    pendulumPhase: node.pendulumPhaseOffset ?? 0,
    pendulumAngleDeg: 0,
    inSweetSpot: false,
    chimeCooldown: 0,
    chimeFlashTimer: 0,
    lastChimeQuality: null, // 'resonant' | 'matched' | 'dissonant'
    links: node.links.map((link) => ({ ...link })),
  }));

  state.kilns = levelBlueprint.kilns.map((kiln) => ({
    id: kiln.id,
    label: kiln.label,
    x: kiln.x,
    y: kiln.y,
    temp: kiln.initialTemp ?? 68,
    targetTemp: levelBlueprint.targetTemp,
    coreIntegrity: 100,
    regulated: false,
    melting: false,
  }));

  state.cuckooWeights = (levelBlueprint.cuckooWeights ?? []).map((w) => ({
    ...w,
    x: w.baseX,
    y: w.baseY,
    phase: w.phaseOffset ?? 0,
    prevX: w.baseX,
    prevY: w.baseY,
  }));

  setStatusMessage(
    state,
    levelBlueprint.introHint ?? `${levelBlueprint.name}: Match filaments & chime to regulate kilns!`,
    4.2,
  );
  return state;
}

/**
 * Transitions the game state machine to a valid next mode.
 */
export function transitionMode(state, nextMode, reason = '') {
  const validModes = Object.values(GAME_STATES);
  if (!validModes.includes(nextMode)) {
    throw new Error(`Invalid game mode: ${nextMode}`);
  }
  state.mode = nextMode;
  if (nextMode === GAME_STATES.GAME_OVER) {
    state.failReason = reason || 'A fragile kiln core melted!';
  } else if (nextMode === GAME_STATES.PLAYING) {
    state.failReason = '';
  }
  return state.mode;
}

/**
 * Sets a temporary HUD status message.
 */
export function setStatusMessage(state, message, duration = 2.4) {
  state.statusMessage = message;
  state.statusMessageTimer = duration;
}

/**
 * Applies damage (or healing with negative delta) to a kiln's fragile core
 * and transitions to GAME_OVER if any core reaches 0%.
 */
export function adjustCoreIntegrity(state, kiln, delta, reason = 'Fragile kiln core melted!') {
  if (!kiln || state.mode !== GAME_STATES.PLAYING) {
    return kiln?.coreIntegrity ?? 0;
  }
  kiln.coreIntegrity = Math.max(0, Math.min(100, kiln.coreIntegrity + delta));
  if (kiln.coreIntegrity <= 0) {
    transitionMode(state, GAME_STATES.GAME_OVER, `${kiln.label}: ${reason}`);
  }
  return kiln.coreIntegrity;
}
