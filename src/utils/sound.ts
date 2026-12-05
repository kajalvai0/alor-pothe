// Synthesized Web Audio API chimes (zero external MP3 dependencies)

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq: number, startOffset: number, duration: number, type: OscillatorType, volume: number) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playCorrectChime(enabled: boolean) {
  if (!enabled) return;
  try {
    playTone(523.25, 0, 0.22, 'sine', 0.12); // C5
    playTone(659.25, 0.08, 0.26, 'sine', 0.12); // E5
    playTone(783.99, 0.16, 0.35, 'triangle', 0.09); // G5
  } catch {
    // Ignore audio errors on restricted devices
  }
}

export function playIncorrectTone(enabled: boolean) {
  if (!enabled) return;
  try {
    playTone(293.66, 0, 0.22, 'sine', 0.1); // D4
    playTone(246.94, 0.11, 0.3, 'sine', 0.09); // B3
  } catch {
    // Ignore audio errors
  }
}

export function playCompletionFanfare(enabled: boolean) {
  if (!enabled) return;
  try {
    playTone(523.25, 0, 0.24, 'sine', 0.1);
    playTone(659.25, 0.1, 0.24, 'sine', 0.1);
    playTone(783.99, 0.2, 0.28, 'sine', 0.1);
    playTone(1046.5, 0.32, 0.55, 'triangle', 0.11);
  } catch {
    // Ignore audio errors
  }
}
