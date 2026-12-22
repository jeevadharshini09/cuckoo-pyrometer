import { CANVAS_HEIGHT, CANVAS_WIDTH, GAME_CONFIG, GAME_STATES } from './config.js';
import { distance } from './math.js';
import { findNearestNode } from './player.js';
import { cycleFilament, strikeChime } from './pyrometer.js';
import { setStatusMessage } from './state.js';

/**
 * Creates unified keyboard and mouse input handling for G1393: Cuckoo Pyrometer.
 */
export function createInputManager(canvas, getState, callbacks = {}) {
  const inputState = {
    up: false,
    down: false,
    left: false,
    right: false,
    moveTarget: null,
    pointerX: CANVAS_WIDTH / 2,
    pointerY: CANVAS_HEIGHT / 2,
  };

  function toCanvasCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / (rect.width || CANVAS_WIDTH);
    const scaleY = CANVAS_HEIGHT / (rect.height || CANVAS_HEIGHT);
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  function performCycle(state, step) {
    if (!state.player.activeNodeId) {
      setStatusMessage(state, 'Move near a pyrometer unit to match its filament!', 1.5);
      return;
    }
    const result = cycleFilament(state, state.player.activeNodeId, step);
    if (result && callbacks.onFilamentCycle) {
      callbacks.onFilamentCycle(result);
    }
  }

  function performStrike(state) {
    if (!state.player.activeNodeId) {
      setStatusMessage(state, 'Move near a pyrometer unit to strike its chime!', 1.5);
      return;
    }
    const result = strikeChime(state, state.player.activeNodeId);
    if (result?.quality && callbacks.onChimeStrike) {
      callbacks.onChimeStrike(result.quality);
    }
  }

  function handleKeyDown(event) {
    const key = event.key.toLowerCase();
    const state = getState();

    if (
      key === 'arrowup' ||
      key === 'arrowdown' ||
      key === 'arrowleft' ||
      key === 'arrowright' ||
      key === ' ' ||
      key === 'tab'
    ) {
      event.preventDefault();
    }

    if (key === 'w' || key === 'arrowup') inputState.up = true;
    if (key === 's' || key === 'arrowdown') inputState.down = true;
    if (key === 'a' || key === 'arrowleft') inputState.left = true;
    if (key === 'd' || key === 'arrowright') inputState.right = true;

    if (event.repeat) {
      return;
    }

    if (key === 'r' && callbacks.onRestart) {
      callbacks.onRestart();
      return;
    }
    if (key === 'm' && callbacks.onToggleMute) {
      callbacks.onToggleMute();
      return;
    }

    if (state.mode !== GAME_STATES.PLAYING) {
      if ((key === 'enter' || key === ' ') && callbacks.onConfirm) {
        callbacks.onConfirm();
      }
      return;
    }

    if (key === 'q' || key === '[') {
      performCycle(state, -1);
      return;
    }
    if (key === 'e' || key === ']') {
      performCycle(state, 1);
      return;
    }
    if (key === ' ' || key === 'f') {
      performStrike(state);
      return;
    }

    if (key >= '1' && key <= '3') {
      const idx = Number(key) - 1;
      if (idx < state.nodes.length) {
        const target = state.nodes[idx];
        state.selectedNodeIndex = idx;
        inputState.moveTarget = { x: target.x, y: target.y };
      }
    } else if (key === 'tab' && state.nodes.length > 0) {
      const nextIdx = (state.selectedNodeIndex + 1) % state.nodes.length;
      state.selectedNodeIndex = nextIdx;
      const target = state.nodes[nextIdx];
      inputState.moveTarget = { x: target.x, y: target.y };
    }
  }

  function handleKeyUp(event) {
    const key = event.key.toLowerCase();
    if (key === 'w' || key === 'arrowup') inputState.up = false;
    if (key === 's' || key === 'arrowdown') inputState.down = false;
    if (key === 'a' || key === 'arrowleft') inputState.left = false;
    if (key === 'd' || key === 'arrowright') inputState.right = false;
  }

  function updateCursor(state, x, y) {
    if (state.mode !== GAME_STATES.PLAYING) {
      canvas.style.cursor = 'pointer';
      return;
    }
    const hover = findNearestNode(state, x, y, GAME_CONFIG.pyrometerRadius + 18);
    if (hover) {
      const inReach =
        distance(state.player.x, state.player.y, hover.node.x, hover.node.y) <=
        GAME_CONFIG.interactRadius + 12;
      canvas.style.cursor = inReach ? 'pointer' : 'crosshair';
      return;
    }
    canvas.style.cursor = 'crosshair';
  }

  function handlePointerDown(event) {
    const { x, y } = toCanvasCoords(event.clientX, event.clientY);
    inputState.pointerX = x;
    inputState.pointerY = y;

    const state = getState();
    if (state.mode !== GAME_STATES.PLAYING) {
      if (callbacks.onConfirm) {
        callbacks.onConfirm();
      }
      return;
    }

    const clicked = findNearestNode(state, x, y, GAME_CONFIG.pyrometerRadius + 18);
    if (clicked) {
      const playerDist = distance(
        state.player.x,
        state.player.y,
        clicked.node.x,
        clicked.node.y,
      );
      if (playerDist <= GAME_CONFIG.interactRadius + 12) {
        state.player.activeNodeId = clicked.node.id;
        state.selectedNodeIndex = clicked.index;
        // Inner bell strikes chime; outer ring cycles filament color
        if (clicked.distance <= 20) {
          performStrike(state);
        } else {
          performCycle(state, 1);
        }
        return;
      }
    }

    inputState.moveTarget = { x, y };
  }

  function handlePointerMove(event) {
    const { x, y } = toCanvasCoords(event.clientX, event.clientY);
    inputState.pointerX = x;
    inputState.pointerY = y;
    updateCursor(getState(), x, y);
  }

  function handleWindowBlur() {
    inputState.up = false;
    inputState.down = false;
    inputState.left = false;
    inputState.right = false;
  }

  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('blur', handleWindowBlur);
  canvas.addEventListener('pointerdown', handlePointerDown);
  window.addEventListener('pointermove', handlePointerMove);

  return {
    state: inputState,
    clearTransient() {
      inputState.moveTarget = null;
    },
    destroy() {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
      canvas.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
    },
  };
}
