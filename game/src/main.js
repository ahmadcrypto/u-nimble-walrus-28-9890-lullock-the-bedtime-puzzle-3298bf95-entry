// Lullock main: one slow session on a canvas. Boots the world, steps it on
// each animation frame, and renders it. A ?shot= query freezes the session
// at one phase so screenshots are deterministic renders of the real game.

import { START_ANGLE, TARGET_ANGLE } from './config.js';
import { attachInput } from './input.js';
import { render } from './render.js';
import { createSound } from './sound.js';
import { PHASE, createWorld, dimnessOf, updateWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let world = createWorld();
const sound = createSound();

/** A ?shot=start|dimmed|breathing render holds one phase still for the camera. */
function applyShot(world) {
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (shot === 'dimmed') {
    world.angle = START_ANGLE + 0.93 * (TARGET_ANGLE - START_ANGLE);
    world.targetAngle = world.angle;
    world.frozen = true;
  } else if (shot === 'breathing') {
    world.phase = PHASE.BREATHING;
    world.angle = TARGET_ANGLE;
    world.targetAngle = TARGET_ANGLE;
    world.breathRound = 1; // second breath, mid inhale: a full open circle
    world.breathIn = true;
    world.breathMs = 3000;
    world.frozen = true;
  } else if (shot === 'start') {
    world.frozen = true;
  }
  return shot !== null;
}

const frozen = applyShot(world);
attachInput(canvas, () => world, (next) => { world = next; }, sound);

// A tiny read-only handle for automated checks; the game never uses it.
// `step` advances the world by ms without waiting on animation frames.
window.__lullock = { getWorld: () => world, step: (ms) => updateWorld(world, ms) };

let last = performance.now();
let chimePlayed = false;

function frame(now) {
  const dt = Math.min(50, now - last);
  last = now;
  const before = world.phase;
  if (!frozen) updateWorld(world, dt);
  if (before !== PHASE.BREATHING && world.phase === PHASE.BREATHING && !chimePlayed) {
    chimePlayed = true;
    sound.chime();
  }
  if (world.phase === PHASE.TURN) chimePlayed = false;
  sound.update(dimnessOf(world), world.phase);
  render(ctx, world, frozen ? 1000 : now);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
