// Lumen Drift — keyboard and mouse input.
// One job: turn raw DOM events into one clean snapshot the update loop
// reads each frame: a movement vector, a fire request and a mouse target.
// The ship answers in the same frame the key goes down.

import { KEYS } from './config.js';

function keyInList(event, list) {
  return list.includes(event.code);
}

export function createInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    firePressed: false,
    mouseX: null,
    mouseY: null,
    mouseDown: false,
    pausePressed: false,
    mutePressed: false,
    restartPressed: false,
    startPressed: false,
  };
}

export function attachInput(input, canvas) {
  function onKeyDown(event) {
    if (keyInList(event, KEYS.up)) input.up = true;
    if (keyInList(event, KEYS.down)) input.down = true;
    if (keyInList(event, KEYS.left)) input.left = true;
    if (keyInList(event, KEYS.right)) input.right = true;
    if (keyInList(event, KEYS.fire)) {
      if (!event.repeat) input.firePressed = true;
      event.preventDefault();
    }
    if (keyInList(event, KEYS.pause) && !event.repeat) input.pausePressed = true;
    if (keyInList(event, KEYS.mute) && !event.repeat) input.mutePressed = true;
    if (keyInList(event, KEYS.restart) && !event.repeat) input.restartPressed = true;
    if (keyInList(event, KEYS.start) && !event.repeat) input.startPressed = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
  }

  function onKeyUp(event) {
    if (keyInList(event, KEYS.up)) input.up = false;
    if (keyInList(event, KEYS.down)) input.down = false;
    if (keyInList(event, KEYS.left)) input.left = false;
    if (keyInList(event, KEYS.right)) input.right = false;
  }

  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  }

  function onMouseDown(event) {
    onMouseMove(event);
    input.mouseDown = true;
    if (!event.repeat) input.firePressed = true;
  }

  function onMouseUp() {
    input.mouseDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
}

export function movementVector(input) {
  let x = 0;
  let y = 0;
  if (input.left) x -= 1;
  if (input.right) x += 1;
  if (input.up) y -= 1;
  if (input.down) y += 1;
  if (x !== 0 && y !== 0) {
    const inv = 1 / Math.hypot(x, y);
    x *= inv;
    y *= inv;
  }
  return { x, y };
}

export function consumeEdgeTriggers(input) {
  const edges = {
    fire: input.firePressed,
    pause: input.pausePressed,
    mute: input.mutePressed,
    restart: input.restartPressed,
    start: input.startPressed,
  };
  input.firePressed = false;
  input.pausePressed = false;
  input.mutePressed = false;
  input.restartPressed = false;
  input.startPressed = false;
  return edges;
}
