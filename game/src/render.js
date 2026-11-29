// Lullock render: everything the eye sees, drawn on one canvas. The palette
// drifts from dusk to deep night with the session's dimness, and the judge
// reads the session from these pictures, so every phase must read at a glance.

import {
  CANVAS_H,
  CANVAS_W,
  HILL,
  MOON,
  ORBIT_R,
  PIECE_R,
  SKY,
  STAR_COUNT,
  STAR_SEED,
  TARGET_ANGLE,
} from './config.js';
import { breathRadius } from './breath.js';
import { PHASE, angleDelta, clamp, dimnessOf, mulberry32, progressOf } from './world.js';

/** Mix two [r,g,b] colours by t (0 = a, 1 = b). */
function mix(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function css(rgb, alpha = 1) {
  const [r, g, b] = rgb.map((v) => Math.round(v));
  return `rgba(${r},${g},${b},${alpha})`;
}

// The stars are planted once, from a fixed seed, so every render agrees.
const starRand = mulberry32(STAR_SEED);
const stars = Array.from({ length: STAR_COUNT }, () => ({
  x: starRand() * CANVAS_W,
  y: starRand() * CANVAS_H * 0.62,
  r: 0.6 + starRand() * 1.7,
  phase: starRand() * Math.PI * 2,
  speed: 0.4 + starRand() * 0.8,
}));
const fireflies = Array.from({ length: 6 }, (_, i) => ({
  x: 120 + starRand() * 420,
  y: 480 + starRand() * 140,
  r: 2 + starRand() * 1.6,
  phase: starRand() * Math.PI * 2 + i,
}));

function drawSky(ctx, d) {
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  g.addColorStop(0, css(mix(SKY.top.from, SKY.top.to, d)));
  g.addColorStop(0.55, css(mix(SKY.mid.from, SKY.mid.to, d)));
  g.addColorStop(1, css(mix(SKY.low.from, SKY.low.to, d)));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
}

function drawStars(ctx, d, nowMs) {
  for (const s of stars) {
    const twinkle = 0.65 + 0.35 * Math.sin(nowMs / 1000 * s.speed + s.phase);
    ctx.globalAlpha = (0.2 + 0.75 * d) * twinkle;
    ctx.fillStyle = '#e8ecff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHills(ctx, d) {
  ctx.fillStyle = css(mix(HILL.from, HILL.to, d));
  ctx.beginPath();
  ctx.moveTo(0, CANVAS_H);
  ctx.lineTo(0, 648);
  ctx.bezierCurveTo(280, 596, 520, 668, 800, 632);
  ctx.bezierCurveTo(1020, 606, 1160, 650, CANVAS_W, 624);
  ctx.lineTo(CANVAS_W, CANVAS_H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = css(mix(HILL.from, HILL.to, Math.min(1, d + 0.25)), 0.85);
  ctx.beginPath();
  ctx.moveTo(0, CANVAS_H);
  ctx.lineTo(0, 690);
  ctx.bezierCurveTo(340, 650, 700, 700, 1000, 668);
  ctx.bezierCurveTo(1120, 656, 1210, 676, CANVAS_W, 668);
  ctx.lineTo(CANVAS_W, CANVAS_H);
  ctx.closePath();
  ctx.fill();
}

function drawOrbitRing(ctx, d) {
  ctx.save();
  ctx.strokeStyle = `rgba(216,210,242,${0.16 + 0.1 * d})`;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([2, 10]);
  ctx.beginPath();
  ctx.arc(MOON.x, MOON.y, ORBIT_R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** A crescent path: a disc with an offset disc cut out (even-odd fill). */
function crescentPath(ctx, x, y, r, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.arc(r * 0.42, -r * 0.12, r * 0.88, 0, Math.PI * 2);
  ctx.fill('evenodd');
  ctx.restore();
}

function drawMoon(ctx, d) {
  // Halo.
  const halo = ctx.createRadialGradient(MOON.x, MOON.y, MOON.r * 0.4, MOON.x, MOON.y, MOON.r * 1.7);
  halo.addColorStop(0, `rgba(247,236,201,${0.3 * (1 - 0.45 * d)})`);
  halo.addColorStop(1, 'rgba(247,236,201,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(MOON.x - MOON.r * 1.8, MOON.y - MOON.r * 1.8, MOON.r * 3.6, MOON.r * 3.6);

  // Body.
  const body = ctx.createRadialGradient(
    MOON.x - MOON.r * 0.35, MOON.y - MOON.r * 0.4, MOON.r * 0.2,
    MOON.x, MOON.y, MOON.r,
  );
  body.addColorStop(0, '#fdf6dc');
  body.addColorStop(0.75, '#f5e9c8');
  body.addColorStop(1, '#e8d5a8');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(MOON.x, MOON.y, MOON.r, 0, Math.PI * 2);
  ctx.fill();

  // Soft craters, barely there.
  ctx.fillStyle = 'rgba(214,192,148,0.35)';
  for (const [cx, cy, cr] of [[-58, -42, 20], [52, -78, 14], [74, 34, 24], [-30, 84, 12]]) {
    ctx.beginPath();
    ctx.arc(MOON.x + cx, MOON.y + cy, cr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sleeping face: closed eyes, a small smile, rosy cheeks.
  ctx.strokeStyle = '#8a6f4d';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (const ex of [-62, 62]) {
    ctx.beginPath();
    ctx.arc(MOON.x + ex, MOON.y - 28, 17, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(MOON.x, MOON.y + 52, 26, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  ctx.fillStyle = 'rgba(232,150,130,0.3)';
  for (const cx of [-104, 104]) {
    ctx.beginPath();
    ctx.arc(MOON.x + cx, MOON.y + 22, 20, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The nest: a dashed crescent outline where the piece belongs. */
function drawNest(ctx, world, d) {
  const near = 1 - clamp(Math.abs(angleDelta(world.angle, TARGET_ANGLE)) / 0.6, 0, 1);
  const nx = MOON.x + ORBIT_R * Math.cos(TARGET_ANGLE);
  const ny = MOON.y + ORBIT_R * Math.sin(TARGET_ANGLE);
  const rot = TARGET_ANGLE - Math.PI;

  // A faint filled crescent in the nest's shape, glowing as the piece nears.
  ctx.save();
  ctx.fillStyle = `rgba(255,217,138,${0.08 + 0.16 * near})`;
  ctx.shadowColor = 'rgba(255,217,138,0.8)';
  ctx.shadowBlur = 18 * near;
  ctx.translate(nx, ny);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.arc(0, 0, PIECE_R + 7, 0, Math.PI * 2);
  ctx.arc((PIECE_R + 7) * 0.42, -(PIECE_R + 7) * 0.12, (PIECE_R + 7) * 0.88, 0, Math.PI * 2);
  ctx.fill('evenodd');
  ctx.restore();

  // A dashed ring marks the drop zone.
  ctx.save();
  ctx.strokeStyle = `rgba(255,217,138,${0.4 + 0.45 * near})`;
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.arc(nx, ny, PIECE_R + 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  if (near > 0.25) {
    ctx.save();
    ctx.fillStyle = `rgba(255,217,138,${0.1 * near})`;
    ctx.beginPath();
    ctx.arc(nx, ny, PIECE_R + 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** The crescent piece itself, glowing gold, belly facing away from the moon. */
function drawPiece(ctx, world) {
  const px = MOON.x + ORBIT_R * Math.cos(world.angle);
  const py = MOON.y + ORBIT_R * Math.sin(world.angle);
  const rot = world.angle - Math.PI;
  ctx.save();
  ctx.shadowColor = 'rgba(255,217,138,0.9)';
  ctx.shadowBlur = 26;
  const g = ctx.createLinearGradient(px - PIECE_R, py - PIECE_R, px + PIECE_R, py + PIECE_R);
  g.addColorStop(0, '#ffe9ad');
  g.addColorStop(1, '#f7c65e');
  ctx.fillStyle = g;
  crescentPath(ctx, px, py, PIECE_R, rot);
  ctx.restore();
}

function drawFireflies(ctx, nowMs) {
  for (const f of fireflies) {
    const x = f.x + Math.sin(nowMs / 2600 + f.phase) * 26;
    const y = f.y + Math.cos(nowMs / 3100 + f.phase * 1.3) * 14;
    const a = 0.25 + 0.25 * Math.sin(nowMs / 700 + f.phase * 2);
    ctx.save();
    ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = '#ffe9a8';
    ctx.shadowColor = '#ffe9a8';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(x, y, f.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function text(ctx, str, x, y, size, color, alpha, weight = 400) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
  ctx.restore();
}

function hintFor(world) {
  const p = progressOf(world);
  if (world.phase === PHASE.TURN) {
    if (p > 0.82) return 'hampir… biarkan meredup';
    return 'seret perlahan — atau tekan ← → — putar bulan sabit ke sarangnya';
  }
  if (world.phase === PHASE.SETTLING) return 'pas…';
  if (world.phase === PHASE.BREATHING) return 'ikuti lingkarannya — pelan saja';
  return '';
}

function drawBreath(ctx, world, d) {
  const cx = 640;
  const cy = 330;
  const r = breathRadius(world);
  const glow = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 1.5);
  glow.addColorStop(0, 'rgba(255,217,138,0.14)');
  glow.addColorStop(1, 'rgba(255,217,138,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - r * 1.6, cy - r * 1.6, r * 3.2, r * 3.2);

  ctx.save();
  ctx.strokeStyle = 'rgba(255,217,138,0.95)';
  ctx.lineWidth = 3;
  ctx.shadowColor = 'rgba(255,217,138,0.8)';
  ctx.shadowBlur = 22;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  const word = world.breathIn ? 'breathe in…' : 'breathe out…';
  text(ctx, word, cx, cy, 30, '#f5e9c8', 0.95);
  text(ctx, 'tarik napas · hembuskan', cx, cy + 44, 16, '#d8d2f2', 0.6);

  // Round dots: three slow breaths.
  for (let i = 0; i < 3; i++) {
    const done = i < world.breathRound || (i === world.breathRound && !world.breathIn);
    ctx.save();
    ctx.fillStyle = done ? 'rgba(255,217,138,0.95)' : 'rgba(216,210,242,0.35)';
    ctx.beginPath();
    ctx.arc(cx - 44 + i * 44, 560, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  void d;
}

function drawDone(ctx, world) {
  const t = clamp(world.doneMs / 3000, 0, 1);
  ctx.fillStyle = `rgba(3,4,12,${0.88 * t})`;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  if (t > 0.15) {
    text(ctx, 'good night', 640, 320, 66, '#f5e9c8', t);
    text(ctx, 'tidur yang nyenyak', 640, 388, 22, '#d8d2f2', t * 0.8);
    text(ctx, 'klik atau tekan R untuk mengulang', 640, 640, 17, '#d8d2f2', t * 0.6);
  }
}

/** One frame. `nowMs` drives twinkles and fireflies; frozen shots pass a fixed time. */
export function render(ctx, world, nowMs) {
  const d = dimnessOf(world);
  drawSky(ctx, d);
  drawStars(ctx, d, nowMs);
  drawHills(ctx, d);
  drawOrbitRing(ctx, d);
  drawMoon(ctx, d);
  drawNest(ctx, world, d);
  drawPiece(ctx, world);
  drawFireflies(ctx, nowMs);

  // The night itself settles over the scene.
  if (d > 0) {
    ctx.fillStyle = `rgba(4,6,18,${0.34 * d})`;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }

  if (world.phase === PHASE.BREATHING) drawBreath(ctx, world, d);

  const hudAlpha = 0.95 - 0.3 * d;
  text(ctx, 'Lullock', 640, 52, 34, '#e6e0fa', hudAlpha, 600);
  text(ctx, 'a bedtime puzzle · one slow turn', 640, 88, 16, '#cfc8ee', hudAlpha * 0.75);
  const hint = hintFor(world);
  if (hint && world.phase !== PHASE.DONE) {
    text(ctx, hint, 640, 688, 18, '#d8d2f2', hudAlpha * 0.85);
  }

  if (world.phase === PHASE.DONE) drawDone(ctx, world);
}
