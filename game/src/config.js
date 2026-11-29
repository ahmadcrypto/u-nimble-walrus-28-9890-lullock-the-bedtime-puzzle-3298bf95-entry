// Lullock tuning: every number that shapes the session lives here, so the
// other files read intent instead of magic numbers. Angles are radians in
// canvas space (0 = east, positive turns clockwise because y points down).

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// The sleeping moon the piece orbits.
export const MOON = { x: 860, y: 330, r: 185 };

// The crescent piece travels along a ring around the moon.
export const ORBIT_R = 320;
export const PIECE_R = 85;
// Start high on the right, settle low on the left: a slow 170-degree turn.
export const START_ANGLE = -0.61; // about -35 degrees
export const TARGET_ANGLE = 2.36; // about 135 degrees
export const SETTLE_TOLERANCE = 0.055; // radians, about 3 degrees
export const SETTLE_HOLD_MS = 1200; // how long it must sit in the nest
export const SETTLE_EASE_MS = 1500; // the final glide into the nest

// How fast the piece answers the player: gentle, never twitchy.
export const DRAG_SMOOTHING = 0.1;
export const KEY_TURN_SPEED = 0.5; // radians per second on arrow keys

// The closing breathing cue: inhale 4 s, exhale 6 s, three rounds.
export const BREATH_IN_MS = 4000;
export const BREATH_OUT_MS = 6000;
export const BREATH_ROUNDS = 3;
export const BREATH_R_MIN = 62;
export const BREATH_R_MAX = 196;

// Dimming: 0 is the bright dusk opening, 1 is deep night.
export const DIM_AT_SETTLE = 1;

// Sky colours, dusk -> night, as [r, g, b] stops for the gradient.
export const SKY = {
  top: { from: [36, 54, 94], to: [5, 8, 26] },
  mid: { from: [91, 74, 125], to: [11, 17, 48] },
  low: { from: [201, 141, 111], to: [26, 35, 64] },
};
export const HILL = { from: [43, 52, 96], to: [8, 11, 30] };
export const STAR_COUNT = 110;
export const STAR_SEED = 20261129;

// Sound: a soft pad that quiets as the night deepens.
export const PAD = {
  freqA: 110,
  freqB: 164.81,
  detuneCents: 4,
  lowpassHz: 620,
  baseGain: 0.12,
  quietAtNight: 0.25, // gain multiplier at full dim
  breathGain: 0.35, // gain multiplier during the breathing cue
};
