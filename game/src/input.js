// Keyboard + mouse, read as one input state. Arrows / WASD to run, Space / Up /
// click to jump, Shift to dash, Down / S to hide in a haystack, P to pause,
// M to mute, Enter / Space / click to confirm on menus. Mouse clicks count as
// jump while playing, so the whole game works with keyboard, mouse, or both.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_JUMP = 8;
export const ACTION_DASH = 16;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let clicked = false;
  let clickedAt = 0;

  function keyDown(event) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) event.preventDefault();
    if (event.repeat) return;
    keys.add(event.key.toLowerCase());
    if (event.key === ' ' || event.key === 'Enter') actions |= ACTION_CONFIRM | ACTION_JUMP;
    if (event.key === 'ArrowUp' || event.key === 'w') actions |= ACTION_JUMP;
    if (event.key === 'Shift') actions |= ACTION_DASH;
    if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') actions |= ACTION_PAUSE;
    if (event.key === 'm' || event.key === 'M') actions |= ACTION_MUTE;
  }
  function keyUp(event) { keys.delete(event.key.toLowerCase()); }
  function mouseDown(event) {
    event.preventDefault();
    clicked = true;
    clickedAt = performance.now();
    actions |= ACTION_CONFIRM | ACTION_JUMP;
  }
  function blur() { keys.clear(); }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  window.addEventListener('blur', blur);
  canvas.addEventListener('mousedown', mouseDown);
  canvas.addEventListener('touchstart', mouseDown, { passive: false });

  function heldLeft() { return keys.has('arrowleft') || keys.has('a'); }
  function heldRight() { return keys.has('arrowright') || keys.has('d'); }
  function heldDown() { return keys.has('arrowdown') || keys.has('s'); }
  function heldUp() { return keys.has('arrowup') || keys.has('w'); }

  /** Direction -1 / 0 / 1 from held keys; jump edges are consumed here. */
  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  function consumeClick() {
    const was = clicked && performance.now() - clickedAt < 400;
    clicked = false;
    return was;
  }

  return { heldLeft, heldRight, heldDown, heldUp, takeActions, consumeClick };
}
