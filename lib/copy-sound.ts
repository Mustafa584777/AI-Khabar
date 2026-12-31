let sharedAudioCtx: AudioContext | null = null;
let lastPlayedAt = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Plays a crisp, subtle tactile click + upward micro-pop chime (~85ms)
 * via the Web Audio API. Zero external audio downloads and zero SEO impact.
 */
export function playCopySound(): void {
  try {
    const nowMs = Date.now();
    if (nowMs - lastPlayedAt < 45) return;
    lastPlayedAt = nowMs;

    const ctx = getAudioContext();
    if (!ctx) return;

    const t = ctx.currentTime;

    // Layer 1: soft mechanical keyswitch snap (12ms bandpass-filtered noise)
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * 0.014));
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2800, t);
    filter.Q.setValueAtTime(2.2, t);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.065, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.014);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(t);
    noise.stop(t + 0.015);

    // Layer 2: warm uplifting micro-pop confirmation tone (920Hz -> 1380Hz, ~75ms)
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, t + 0.006);
    osc.frequency.exponentialRampToValueAtTime(1380, t + 0.048);

    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(0.0001, t);
    oscGain.gain.linearRampToValueAtTime(0.085, t + 0.012);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.082);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(t + 0.004);
    osc.stop(t + 0.088);
  } catch {
    // Ignore audio errors on restricted devices or autoplay-blocked environments
  }
}
