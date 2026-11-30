// sound.js: felt-soft chimes synthesised with Web Audio. No audio files.
// Nothing is created or played until the visitor turns sound on.
let ctx = null;
let out = null;
let enabled = false;

export const isOn = () => enabled;

export function setEnabled(on) {
  enabled = Boolean(on);
  if (enabled && !ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      enabled = false;
      return false;
    }
    ctx = new AudioCtx();
    out = ctx.createGain();
    out.gain.value = 0.2;
    const soften = ctx.createBiquadFilter();
    soften.type = 'lowpass';
    soften.frequency.value = 4200;
    out.connect(soften);
    soften.connect(ctx.destination);
  }
  if (ctx && enabled && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return enabled;
}

const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

function bell(midi, delay, length = 1.3, volume = 0.55) {
  const start = ctx.currentTime + delay + 0.02;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, start);
  env.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, start + length);
  env.connect(out);
  for (const [ratio, amp] of [[1, 1], [2, 0.3], [3.01, 0.12], [4.2, 0.05]]) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = hz(midi) * ratio;
    const partial = ctx.createGain();
    partial.gain.value = amp;
    osc.connect(partial);
    partial.connect(env);
    osc.start(start);
    osc.stop(start + length + 0.05);
  }
}

/** Play a list of MIDI notes as a little tune. */
export function tune(notes, gap = 0.17, volume = 0.5) {
  if (!enabled || !ctx) return;
  notes.forEach((note, i) => bell(note, i * gap, 1.2, volume));
}

export function blip(note, volume = 0.35) {
  tune([note], 0, volume);
}

/** Two soft low notes for the cocoon. */
export function hum(root) {
  if (!enabled || !ctx) return;
  bell(root - 12, 0, 2.2, 0.35);
  bell(root - 5, 0.5, 2.2, 0.28);
}

/** Rising sparkle for the night garden. */
export function sparkle() {
  tune([84, 88, 91, 96, 100], 0.07, 0.3);
}
