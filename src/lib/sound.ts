// Playful Web Audio API sound effects synthesizer — zero external audio files required.

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === "undefined") return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = "triangle",
    volume = 0.14,
    startOffset = 0,
    endFreq?: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoiseBurst(duration = 0.08, volume = 0.07, filterFreq = 1800, startOffset = 0) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + startOffset;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(filterFreq, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    source.start(now);
  }

  click() {
    this.playTone(540, 0.06, "sine", 0.11, 0, 740);
  }

  selectCategory() {
    this.playTone(520, 0.08, "triangle", 0.14, 0, 780);
    this.playTone(780, 0.12, "sine", 0.11, 0.05, 1040);
  }

  shuffle() {
    for (let i = 0; i < 6; i += 1) {
      this.playNoiseBurst(0.055, 0.06, 1500 + i * 250, i * 0.065);
      this.playTone(220 + i * 35, 0.04, "triangle", 0.05, i * 0.065);
    }
  }

  flip() {
    this.playNoiseBurst(0.06, 0.055, 2400, 0);
    this.playTone(360, 0.075, "sine", 0.09, 0, 620);
  }

  countdownTick(num: number) {
    if (num > 0) {
      this.playTone(440 + (3 - num) * 90, 0.11, "triangle", 0.15, 0, 400 + (3 - num) * 90);
    } else {
      // Reveal pop!
      this.playTone(660, 0.16, "sawtooth", 0.09, 0, 1180);
      this.playTone(880, 0.18, "sine", 0.13, 0.03, 1320);
    }
  }

  winRound() {
    // Cheerful comic bell triad
    this.playTone(523.25, 0.12, "triangle", 0.15, 0);
    this.playTone(659.25, 0.12, "triangle", 0.15, 0.08);
    this.playTone(783.99, 0.18, "triangle", 0.16, 0.16);
    this.playTone(1046.5, 0.34, "sine", 0.15, 0.24);
  }

  loseRound() {
    this.playTone(392, 0.16, "triangle", 0.12, 0, 349);
    this.playTone(311, 0.28, "sawtooth", 0.06, 0.14, 220);
  }

  tieRound() {
    this.playTone(440, 0.12, "square", 0.06, 0);
    this.playTone(440, 0.12, "square", 0.06, 0.15);
    this.playTone(554.37, 0.22, "triangle", 0.11, 0.3);
  }

  collectCards() {
    for (let i = 0; i < 4; i += 1) {
      this.playTone(480 + i * 110, 0.08, "sine", 0.08, i * 0.055, 620 + i * 110);
    }
  }

  elimination() {
    this.playTone(300, 0.18, "sawtooth", 0.08, 0, 160);
    this.playTone(180, 0.32, "triangle", 0.11, 0.15, 85);
  }

  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
    const times = [0, 0.11, 0.22, 0.34, 0.5, 0.62, 0.78];
    notes.forEach((n, idx) => {
      this.playTone(n, idx === notes.length - 1 ? 0.65 : 0.18, "triangle", 0.16, times[idx]);
      if (idx === notes.length - 1) {
        this.playTone(n / 2, 0.65, "sine", 0.11, times[idx]);
      }
    });
  }
}

export const sound = new SoundEngine();
