// CPR metronome: a click at 110 beats per minute (the recommended range for
// chest compressions is 100-120). Uses Web Audio's clock so the beat stays
// steady even when the UI thread is busy.

export const BPM = 110;
const INTERVAL = 60 / BPM;

let ctx = null;
let timer = null;
let nextAt = 0;
let onBeat = null;

/** Call from a tap so the browser lets audio start later. */
export function unlockAudio() {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  } catch { /* audio is optional */ }
}

function click(at) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.value = 920;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(0.35, at + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.09);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + 0.1);
}

export function startBeat(cb) {
  stopBeat();
  onBeat = cb;
  unlockAudio();
  const sound = Boolean(ctx);
  nextAt = sound ? ctx.currentTime + 0.1 : performance.now() / 1000 + 0.1;
  const now = () => (sound ? ctx.currentTime : performance.now() / 1000);
  timer = setInterval(() => {
    while (nextAt < now() + 0.15) {
      if (sound) click(nextAt);
      const delay = Math.max(0, (nextAt - now()) * 1000);
      setTimeout(() => onBeat?.(), delay);
      nextAt += INTERVAL;
    }
  }, 40);
}

export function stopBeat() {
  clearInterval(timer);
  timer = null;
  onBeat = null;
}
