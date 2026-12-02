// Sunpatch Garden — mouse and keyboard. One job: turn pointer and key
// presses into the world's actions, using the renderer's hit-testing.
import { hitTest } from './render.js';

export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';

export function createInput(canvas, handlers) {
  function pointFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const { x, y } = pointFromEvent(event);
    handlers.onHover(x, y);
  });

  canvas.addEventListener('click', (event) => {
    const { x, y } = pointFromEvent(event);
    handlers.onClick(x, y);
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    handlers.onKey(event.key);
  });

  return {};
}
