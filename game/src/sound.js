// Lullock sound: one soft pad that quiets as the night deepens, plus a
// single gentle chime when the piece settles. Web Audio starts only after
// a gesture, so a silent first paint (or a headless screenshot) never errors.

import { PAD } from './config.js';
import { PHASE } from './world.js';

export function createSound() {
  let ctx = null;
  let padGain = null;
  let chimed = false;

  /** Build the pad on the first gesture; safe to call any number of times. */
  function unlock() {
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume();
      return;
    }
    try {
      const AudioCtx = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioCtx) return;
      ctx = new AudioCtx();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = PAD.lowpassHz;
      padGain = ctx.createGain();
      padGain.gain.value = 0;
      filter.connect(padGain);
      padGain.connect(ctx.destination);
      for (const freq of [PAD.freqA, PAD.freqB]) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        osc.detune.value = (freq === PAD.freqA ? -1 : 1) * PAD.detuneCents;
        osc.connect(filter);
        osc.start();
      }
      // Fade the pad in slowly: nothing here should startle.
      padGain.gain.linearRampToValueAtTime(PAD.baseGain, ctx.currentTime + 2.5);
    } catch {
      ctx = null;
      padGain = null;
    }
  }

  /** Follow the session: quieter as it dims, a whisper while breathing. */
  function update(dimness, phase) {
    if (!ctx || !padGain) return;
    try {
      let level = PAD.baseGain * (1 - (1 - PAD.quietAtNight) * dimness);
      if (phase === PHASE.BREATHING || phase === PHASE.DONE) level *= PAD.breathGain;
      padGain.gain.setTargetAtTime(level, ctx.currentTime, 0.8);
    } catch {
      // A pad that cannot be steered is left alone; the game plays on silent.
    }
  }

  /** One soft chime, once, when the piece settles into the nest. */
  function chime() {
    if (!ctx || chimed) return;
    chimed = true;
    try {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 880;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 2.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 2.4);
    } catch {
      // Silence is always an acceptable fallback.
    }
  }

  return { unlock, update, chime };
}
