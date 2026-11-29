// Lullock world: the session's state and its slow rules. No drawing here,
// no input here — just what the session is and how it changes over time.

import {
  BREATH_IN_MS,
  BREATH_OUT_MS,
  BREATH_ROUNDS,
  DRAG_SMOOTHING,
  KEY_TURN_SPEED,
  SETTLE_EASE_MS,
  SETTLE_HOLD_MS,
  SETTLE_TOLERANCE,
  START_ANGLE,
  TARGET_ANGLE,
} from './config.js';

export const PHASE = {
  TURN: 'turn', // the player turns the crescent toward the nest
  SETTLING: 'settling', // the piece glides the last bit into the nest
  BREATHING: 'breathing', // the closing breathing cue
  DONE: 'done', // faded to good night
};

/** A small deterministic PRNG so every render plants the same stars. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Smoothstep: 0 below lo, 1 above hi, an S-curve between. */
export function smoothstep(lo, hi, v) {
  const t = clamp((v - lo) / (hi - lo), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Shortest signed distance between two angles, in (-PI, PI]. */
export function angleDelta(a, b) {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d <= -Math.PI) d += Math.PI * 2;
  return d;
}

/** A fresh session: the piece at its start, the sky still dusk. */
export function createWorld() {
  return {
    phase: PHASE.TURN,
    angle: START_ANGLE, // the piece's actual angle on the ring
    targetAngle: START_ANGLE, // where the player's input is pulling it
    holdMs: 0, // how long the piece has sat inside the nest
    settleFrom: START_ANGLE,
    settleMs: 0,
    breathRound: 0,
    breathMs: 0, // ms inside the current breath (in or out)
    breathIn: true,
    doneMs: 0,
    keys: { left: false, right: false },
    dragging: false,
    frozen: false, // a ?shot= render holds still for the screenshot
  };
}

/** How far the piece has travelled toward the nest, 0 at the start, 1 there. */
export function progressOf(world) {
  return clamp((world.angle - START_ANGLE) / (TARGET_ANGLE - START_ANGLE), 0, 1);
}

/** How dark the night is: the progress, eased, full once the piece settles. */
export function dimnessOf(world) {
  if (world.phase === PHASE.BREATHING || world.phase === PHASE.DONE) return 1;
  return smoothstep(0, 1, progressOf(world));
}

/** Step the world by dtMs. Input only moves targetAngle; this eases toward it. */
export function updateWorld(world, dtMs) {
  if (world.frozen) return;
  const dt = dtMs / 1000;

  if (world.phase === PHASE.TURN) {
    if (world.keys.left) world.targetAngle -= KEY_TURN_SPEED * dt;
    if (world.keys.right) world.targetAngle += KEY_TURN_SPEED * dt;
    world.targetAngle = clamp(world.targetAngle, START_ANGLE, TARGET_ANGLE);
    world.angle += (world.targetAngle - world.angle) * DRAG_SMOOTHING;
    if (Math.abs(world.targetAngle - world.angle) < 0.001) world.angle = world.targetAngle;

    if (Math.abs(angleDelta(world.angle, TARGET_ANGLE)) < SETTLE_TOLERANCE) {
      world.holdMs += dtMs;
      if (world.holdMs >= SETTLE_HOLD_MS) {
        world.phase = PHASE.SETTLING;
        world.settleFrom = world.angle;
        world.settleMs = 0;
      }
    } else {
      world.holdMs = 0;
    }
    return;
  }

  if (world.phase === PHASE.SETTLING) {
    world.settleMs += dtMs;
    const t = smoothstep(0, 1, world.settleMs / SETTLE_EASE_MS);
    world.angle = world.settleFrom + angleDelta(TARGET_ANGLE, world.settleFrom) * t;
    if (world.settleMs >= SETTLE_EASE_MS) {
      world.angle = TARGET_ANGLE;
      world.phase = PHASE.BREATHING;
      world.breathRound = 0;
      world.breathMs = 0;
      world.breathIn = true;
    }
    return;
  }

  if (world.phase === PHASE.BREATHING) {
    world.breathMs += dtMs;
    const span = world.breathIn ? BREATH_IN_MS : BREATH_OUT_MS;
    if (world.breathMs >= span) {
      world.breathMs = 0;
      if (world.breathIn) {
        world.breathIn = false;
      } else {
        world.breathIn = true;
        world.breathRound += 1;
        if (world.breathRound >= BREATH_ROUNDS) {
          world.phase = PHASE.DONE;
          world.doneMs = 0;
        }
      }
    }
    return;
  }

  if (world.phase === PHASE.DONE) {
    world.doneMs += dtMs;
  }
}
