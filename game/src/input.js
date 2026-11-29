// Lullock input: one slow way to turn the piece — drag around the moon, or
// the arrow keys. Nothing fast, nothing that punishes. A click (or R) after
// the session ends starts it over.

import { MOON, START_ANGLE, TARGET_ANGLE } from './config.js';
import { PHASE, angleDelta, clamp, createWorld } from './world.js';

/** Angle of a pointer event around the moon, in canvas coordinates. */
function pointerAngle(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const x = (event.clientX - rect.left) * scaleX;
  const y = (event.clientY - rect.top) * scaleY;
  return Math.atan2(y - MOON.y, x - MOON.x);
}

/** How far a drag has turned since it started, unwrapped, in radians. */
function unwrapDelta(from, to) {
  return angleDelta(to, from);
}

/**
 * Wire the canvas and keys to a world. Returns a function that swaps in a
 * fresh world (used by the restart) — the listeners keep working on it.
 */
export function attachInput(canvas, getWorld, setWorld, sound) {
  let dragStartPointer = null;
  let dragStartTarget = 0;

  canvas.addEventListener('pointerdown', (event) => {
    const world = getWorld();
    sound.unlock();
    if (world.phase === PHASE.DONE) {
      setWorld(createWorld());
      return;
    }
    if (world.phase !== PHASE.TURN) return;
    canvas.setPointerCapture(event.pointerId);
    world.dragging = true;
    dragStartPointer = pointerAngle(event, canvas);
    dragStartTarget = world.targetAngle;
  });

  canvas.addEventListener('pointermove', (event) => {
    const world = getWorld();
    if (!world.dragging || dragStartPointer === null) return;
    const now = pointerAngle(event, canvas);
    const turned = unwrapDelta(dragStartPointer, now);
    world.targetAngle = clamp(dragStartTarget + turned, START_ANGLE, TARGET_ANGLE);
  });

  const endDrag = () => {
    const world = getWorld();
    world.dragging = false;
    dragStartPointer = null;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    const world = getWorld();
    if (event.key === 'ArrowLeft') {
      world.keys.left = true;
      sound.unlock();
      event.preventDefault();
    } else if (event.key === 'ArrowRight') {
      world.keys.right = true;
      sound.unlock();
      event.preventDefault();
    } else if ((event.key === 'r' || event.key === 'R') && world.phase === PHASE.DONE) {
      setWorld(createWorld());
    }
  });
  window.addEventListener('keyup', (event) => {
    const world = getWorld();
    if (event.key === 'ArrowLeft') world.keys.left = false;
    if (event.key === 'ArrowRight') world.keys.right = false;
  });
}
