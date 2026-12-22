import { updateAmbientCycle } from './ambient.js';
import { createAudioController } from './audio.js';
import { GAME_CONFIG, GAME_STATES } from './config.js';
import { updateCuckooWeights } from './cuckooWeights.js';
import { createInputManager } from './input.js';
import { updateKilns } from './kilns.js';
import { getLevelBlueprint, LEVELS } from './levels.js';
import { updatePlayer } from './player.js';
import { updatePyrometers } from './pyrometer.js';
import { renderAtticBackground } from './render/atticRenderer.js';
import { renderHud } from './render/hudRenderer.js';
import { renderKilnsAndHazards } from './render/kilnAndHazardRenderer.js';
import { renderPyrometers } from './render/pyrometerRenderer.js';
import { createGameState, loadLevelIntoState, transitionMode } from './state.js';

/**
 * Advances one deterministic simulation frame of G1393: Cuckoo Pyrometer.
 */
export function stepGame(state, inputState, dt, audio = null) {
  const safeDt = Math.min(Math.max(0, dt), GAME_CONFIG.maxDt);
  state.elapsed += safeDt;

  if (state.statusMessageTimer > 0) {
    state.statusMessageTimer = Math.max(0, state.statusMessageTimer - safeDt);
  }

  if (state.mode !== GAME_STATES.PLAYING) {
    updatePyrometers(state, safeDt);
    updateCuckooWeights(state, safeDt);
    return state.mode;
  }

  const blueprint = getLevelBlueprint(state.levelIndex);
  updatePlayer(state, inputState, blueprint.bounds, safeDt);
  updatePyrometers(state, safeDt);

  const weightResult = updateCuckooWeights(state, safeDt, blueprint.bounds);
  if (weightResult.hit) {
    if (inputState) {
      inputState.moveTarget = null;
    }
    if (audio) {
      audio.playWeightClank();
    }
    if (state.mode === GAME_STATES.GAME_OVER) {
      if (audio) audio.playMeltdownTone();
      return state.mode;
    }
  }

  const ambientResult = updateAmbientCycle(state, safeDt);
  if (ambientResult.flipped && audio) {
    audio.playPhaseFlip();
  }

  const prevMode = state.mode;
  const kilnResult = updateKilns(state, safeDt);

  if (prevMode === GAME_STATES.PLAYING && state.mode === GAME_STATES.GAME_OVER) {
    if (audio) audio.playMeltdownTone();
    return state.mode;
  }

  if (kilnResult.levelCleared) {
    const isLastLevel = state.levelIndex >= LEVELS.length - 1;
    transitionMode(
      state,
      isLastLevel ? GAME_STATES.VICTORY : GAME_STATES.LEVEL_COMPLETE,
    );
    if (audio) {
      audio.playVictoryChime();
    }
  }

  return state.mode;
}

/**
 * Creates and runs the interactive HTML5 Canvas game controller.
 */
export function createGameController(canvas, uiCallbacks = {}) {
  const ctx = canvas.getContext('2d');
  const audio = createAudioController();
  const state = createGameState(0, getLevelBlueprint(0));

  let rafId = null;
  let lastTimestamp = 0;

  function syncUi() {
    if (uiCallbacks.onStateChange) {
      uiCallbacks.onStateChange(state);
    }
  }

  function startLevel(levelIndex, immediatePlay = true) {
    const blueprint = getLevelBlueprint(levelIndex);
    loadLevelIntoState(state, levelIndex, blueprint);
    input.clearTransient();
    transitionMode(state, immediatePlay ? GAME_STATES.PLAYING : GAME_STATES.MENU);
    syncUi();
  }

  function restartCurrentLevel() {
    startLevel(state.levelIndex, true);
  }

  function handleConfirm() {
    if (state.mode === GAME_STATES.MENU) {
      transitionMode(state, GAME_STATES.PLAYING);
      syncUi();
    } else if (state.mode === GAME_STATES.LEVEL_COMPLETE) {
      const nextIndex = Math.min(LEVELS.length - 1, state.levelIndex + 1);
      startLevel(nextIndex, true);
    } else if (state.mode === GAME_STATES.GAME_OVER) {
      restartCurrentLevel();
    } else if (state.mode === GAME_STATES.VICTORY) {
      startLevel(0, true);
    }
  }

  function toggleMute() {
    state.muted = !state.muted;
    audio.setMuted(state.muted);
    syncUi();
    return state.muted;
  }

  const input = createInputManager(canvas, () => state, {
    onRestart: restartCurrentLevel,
    onConfirm: handleConfirm,
    onToggleMute: toggleMute,
    onFilamentCycle: ({ matched }) => audio.playFilamentClick(matched),
    onChimeStrike: (quality) => audio.playChime(quality),
  });

  function render() {
    renderAtticBackground(ctx, state);
    renderPyrometers(ctx, state);
    renderKilnsAndHazards(ctx, state, input.state);
    renderHud(ctx, state);
  }

  function loop(timestamp) {
    if (!lastTimestamp) {
      lastTimestamp = timestamp;
    }
    const dt = (timestamp - lastTimestamp) / 1000;
    lastTimestamp = timestamp;

    const prevMode = state.mode;
    stepGame(state, input.state, dt, audio);
    if (state.mode !== prevMode) {
      syncUi();
    }

    render();
    rafId = window.requestAnimationFrame(loop);
  }

  return {
    state,
    start() {
      syncUi();
      if (rafId === null) {
        lastTimestamp = 0;
        rafId = window.requestAnimationFrame(loop);
      }
    },
    stop() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      input.destroy();
    },
    startLevel,
    restartCurrentLevel,
    toggleMute,
  };
}
