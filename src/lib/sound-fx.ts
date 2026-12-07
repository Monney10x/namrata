// Lightweight Web Audio API sound effects (soft water bubbles + tactile UI clicks)
// Zero external audio files required; respects browser autoplay & mute toggle.

let audioCtx: AudioContext | null = null;
let soundEnabled = true;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!soundEnabled) return null;
  if (!audioCtx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => undefined);
  }
  return audioCtx;
}

export function isSoundEnabled(): boolean {
  if (typeof window === "undefined") return soundEnabled;
  try {
    const saved = localStorage.getItem("namrata-sound");
    if (saved === "off") soundEnabled = false;
    else if (saved === "on") soundEnabled = true;
  } catch {
    // Ignore storage access errors
  }
  return soundEnabled;
}

export function setSoundEnabled(next: boolean): void {
  soundEnabled = next;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem("namrata-sound", next ? "on" : "off");
    } catch {
      // Ignore storage access errors
    }
  }
}

export function unlockSound(): boolean {
  const ctx = getCtx();
  return Boolean(ctx);
}

/** Realistic soft water bubble "bloop" */
export function playBubbleSound(pitchScale = 1): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    const startFreq = 360 * pitchScale;
    const endFreq = 860 * pitchScale;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.09);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.12);
  } catch {
    // Ignore Web Audio errors safely
  }
}

/** Gentle multi-bubble ripple used when loader appears / fish swims */
export function playWaterRipple(): void {
  if (!soundEnabled) return;
  playBubbleSound(0.9);
  if (typeof window !== "undefined") {
    window.setTimeout(() => playBubbleSound(1.22), 110);
    window.setTimeout(() => playBubbleSound(1.48), 230);
  }
}

/** Subtle crisp tap sound for buttons, FAQs, tabs, and cards */
export function playTapSound(): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.045);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.055);
  } catch {
    // Ignore
  }
}

/** Warm ascending two-note chime for seat enquiry submission */
export function playSuccessChime(): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5 -> E5 -> G5
    notes.forEach((freq, i) => {
      const t = now + i * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.06, t + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      osc.stop(t + 0.3);
    });
  } catch {
    // Ignore
  }
}
