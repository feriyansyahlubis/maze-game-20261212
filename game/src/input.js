// input.js — keyboard and mouse, translated into game intentions. Held
// directions keep a small stack so the most recent key wins and releasing it
// falls back to the one before; clicks become either a button press or a
// walk-to cell. What the intentions *do* is main.js's business.

import { VIEW } from './config.js';
import { screenButtons } from './render-hud.js';

const KEY_DIRS = {
  ArrowUp: 0, KeyW: 0,
  ArrowRight: 1, KeyD: 1,
  ArrowDown: 2, KeyS: 2,
  ArrowLeft: 3, KeyA: 3,
};

export function makeInput(canvas, game, handlers) {
  const input = {
    heldStack: [],       // direction indices, most recent last
    sprint: false,
    get heldDir() {
      return this.heldStack.length > 0 ? this.heldStack[this.heldStack.length - 1] : -1;
    },
  };

  const toCanvas = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (VIEW.width / rect.width),
      y: (event.clientY - rect.top) * (VIEW.height / rect.height),
    };
  };

  const cellAt = (point) => {
    const { layout, maze } = game;
    const x = Math.floor((point.x - layout.ox) / layout.cell);
    const y = Math.floor((point.y - layout.oy) / layout.cell);
    if (x < 0 || y < 0 || x >= maze.cols || y >= maze.rows) return null;
    return { x, y };
  };

  const buttonAt = (point) => {
    for (const button of screenButtons(game)) {
      if (button.disabled) continue;
      if (point.x >= button.x && point.x <= button.x + button.w &&
          point.y >= button.y && point.y <= button.y + button.h) {
        return button.id;
      }
    }
    return null;
  };

  window.addEventListener('keydown', (event) => {
    handlers.onAnyInput();
    if (event.code in KEY_DIRS) {
      event.preventDefault();
      const dir = KEY_DIRS[event.code];
      if (!input.heldStack.includes(dir)) input.heldStack.push(dir);
      handlers.onDirectionKey();
      return;
    }
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') input.sprint = true;
    if (event.repeat) return;
    if (event.code === 'Space') {
      event.preventDefault();
      handlers.onAction('flare');
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      handlers.onAction('pauseKey');
    } else if (event.code === 'KeyM') {
      handlers.onAction('mute');
    } else if (event.code === 'KeyH') {
      handlers.onAction('helpKey');
    } else if (event.code === 'KeyR') {
      handlers.onAction('restartKey');
    } else if (event.code === 'Enter') {
      handlers.onAction('confirm');
    }
  });

  window.addEventListener('keyup', (event) => {
    if (event.code in KEY_DIRS) {
      const dir = KEY_DIRS[event.code];
      input.heldStack = input.heldStack.filter((d) => d !== dir);
    }
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') input.sprint = false;
  });

  window.addEventListener('blur', () => {
    input.heldStack = [];
    input.sprint = false;
  });

  canvas.addEventListener('pointermove', (event) => {
    const point = toCanvas(event);
    game.hoverButton = buttonAt(point);
    canvas.style.cursor = game.hoverButton ? 'pointer' : 'default';
    handlers.onHover(game.screen === 'playing' ? cellAt(point) : null);
  });

  canvas.addEventListener('pointerdown', (event) => {
    handlers.onAnyInput();
    const point = toCanvas(event);
    const button = buttonAt(point);
    if (button) {
      handlers.onAction(button);
      return;
    }
    if (game.screen === 'playing') {
      const cell = cellAt(point);
      if (cell) handlers.onCellClick(cell);
    }
  });

  return input;
}
