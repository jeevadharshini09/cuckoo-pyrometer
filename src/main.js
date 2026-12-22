import { createGameController } from './game.js';

const canvas = document.getElementById('game-canvas');
const btnLevel1 = document.getElementById('btn-level-1');
const btnLevel2 = document.getElementById('btn-level-2');
const btnRestart = document.getElementById('btn-restart');
const btnMute = document.getElementById('btn-mute');

if (canvas) {
  const controller = createGameController(canvas, {
    onStateChange(state) {
      if (btnMute) {
        btnMute.textContent = state.muted ? 'Sound: Off' : 'Sound: On';
      }
      if (btnLevel1 && btnLevel2) {
        btnLevel1.classList.toggle('btn-active', state.levelIndex === 0);
        btnLevel2.classList.toggle('btn-active', state.levelIndex === 1);
      }
    },
  });

  btnLevel1?.addEventListener('click', () => {
    controller.startLevel(0, true);
    btnLevel1.blur();
  });
  btnLevel2?.addEventListener('click', () => {
    controller.startLevel(1, true);
    btnLevel2.blur();
  });
  btnRestart?.addEventListener('click', () => {
    controller.restartCurrentLevel();
    btnRestart.blur();
  });
  btnMute?.addEventListener('click', () => {
    controller.toggleMute();
    btnMute.blur();
  });

  controller.start();
}
