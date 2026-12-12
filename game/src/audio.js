// Synthesized sound only: WebAudio beeps and crackles, no audio files, no network.
let audioContext = null;
let muted = false;

export function ensureAudio() {
  if (typeof window === 'undefined') return null;
  if (!audioContext) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audioContext = new Ctor();
  }
  if (audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

export function toggleMuted() {
  muted = !muted;
  return muted;
}

export function isMuted() { return muted; }

function tone(freq, duration, type, gainValue, when) {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.value = freq;
  const start = ctx.currentTime + (when || 0);
  gain.gain.setValueAtTime(gainValue || 0.08, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration);
}

export function playCardSound() { tone(520, 0.12, 'triangle', 0.09, 0); tone(780, 0.1, 'triangle', 0.06, 0.05); }
export function playHitSound() { tone(140, 0.16, 'sawtooth', 0.1, 0); tone(90, 0.2, 'square', 0.06, 0.02); }
export function playBlockSound() { tone(300, 0.12, 'sine', 0.09, 0); }
export function playGoldSound() { tone(880, 0.09, 'sine', 0.07, 0); tone(1320, 0.12, 'sine', 0.07, 0.07); }
export function playTurnSound() { tone(440, 0.08, 'triangle', 0.06, 0); tone(660, 0.1, 'triangle', 0.06, 0.06); }
export function playRewardSound() { tone(660, 0.1, 'sine', 0.07, 0); tone(880, 0.14, 'sine', 0.07, 0.08); }
export function playVictorySound() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.09, i * 0.12)); }
export function playDefeatSound() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.25, 'sine', 0.08, i * 0.14)); }
