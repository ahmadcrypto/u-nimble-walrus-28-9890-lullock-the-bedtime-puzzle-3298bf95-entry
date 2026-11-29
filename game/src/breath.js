// Lullock breathing cue: the closing rhythm — slow breaths in and out.
// Inhale 4 s, exhale 6 s, three rounds, then the session fades to good night.

import { BREATH_IN_MS, BREATH_OUT_MS, BREATH_ROUNDS, BREATH_R_MAX, BREATH_R_MIN } from './config.js';
import { clamp, smoothstep } from './world.js';

/** What the cue is doing right now: which half of which breath, and how far in. */
export function breathState(world) {
  const span = world.breathIn ? BREATH_IN_MS : BREATH_OUT_MS;
  return {
    kind: world.breathIn ? 'in' : 'out',
    t: clamp(world.breathMs / span, 0, 1),
    round: world.breathRound,
    total: BREATH_ROUNDS,
  };
}

/** The breathing circle's radius: it grows on the in-breath, shrinks on the out. */
export function breathRadius(world) {
  const { t } = breathState(world);
  const eased = smoothstep(0, 1, t);
  const lo = world.breathIn ? BREATH_R_MIN : BREATH_R_MAX;
  const hi = world.breathIn ? BREATH_R_MAX : BREATH_R_MIN;
  return lo + (hi - lo) * eased;
}
