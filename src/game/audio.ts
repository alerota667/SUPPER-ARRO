const MUTE_STORAGE_KEY = 'super_pixa_muted';

class RetroAudioSynth {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private unlocked: boolean = false;

  constructor() {
    try {
      const saved = localStorage.getItem(MUTE_STORAGE_KEY);
      if (saved === 'true') {
        this.muted = true;
      }
    } catch {
      this.muted = false;
    }
  }

  private getOrCreateContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }

    return this.ctx;
  }

  public unlock(): void {
    const ctx = this.getOrCreateContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    if (!this.unlocked) {
      try {
        const buffer = ctx.createBuffer(1, 1, 22050);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start(0);
        this.unlocked = true;
      } catch {
        // Ignore unlock errors on restricted browsers
      }
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    const ctx = this.getOrCreateContext();
    if (!ctx) return null;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    return ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (!mute) {
      this.unlock();
    }
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, String(mute));
    } catch {
      // Ignore storage failures
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'square',
    volume: number = 0.12,
    delay: number = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, freqEnd),
        now + duration
      );
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playJump(isSuper: boolean): void {
    if (isSuper) {
      this.playTone(220, 560, 0.16, 'square', 0.1);
    } else {
      this.playTone(300, 680, 0.13, 'square', 0.1);
    }
  }

  public playCoin(): void {
    this.playTone(987.77, 987.77, 0.06, 'square', 0.1, 0);
    this.playTone(1318.51, 1318.51, 0.2, 'square', 0.1, 0.06);
  }

  public playBump(): void {
    this.playTone(140, 75, 0.09, 'triangle', 0.16);
  }

  public playBreakBrick(): void {
    this.playTone(260, 90, 0.07, 'sawtooth', 0.12, 0);
    this.playTone(190, 65, 0.09, 'sawtooth', 0.1, 0.04);
  }

  public playPowerUpSpawn(): void {
    const notes = [330, 392, 494, 659];
    notes.forEach((n, idx) => {
      this.playTone(n, n, 0.06, 'triangle', 0.12, idx * 0.05);
    });
  }

  public playPowerUpCollect(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.02, 0.07, 'square', 0.1, idx * 0.055);
    });
  }

  public playOneUp(): void {
    const notes = [329.63, 392, 659.25, 523.25, 587.33, 783.99];
    notes.forEach((n, idx) => {
      this.playTone(n, n, 0.08, 'square', 0.1, idx * 0.07);
    });
  }

  public playStomp(): void {
    this.playTone(420, 140, 0.1, 'triangle', 0.18);
  }

  public playKick(): void {
    this.playTone(320, 520, 0.08, 'square', 0.11);
  }

  public playHurt(): void {
    this.playTone(360, 120, 0.16, 'sawtooth', 0.13, 0);
    this.playTone(240, 90, 0.18, 'sawtooth', 0.12, 0.1);
  }

  public playCheckpoint(): void {
    this.playTone(587.33, 587.33, 0.08, 'triangle', 0.13, 0);
    this.playTone(880, 880, 0.18, 'triangle', 0.14, 0.08);
  }

  public playFlagpole(): void {
    const notes = [784, 740, 698, 659, 587, 523];
    notes.forEach((n, idx) => {
      this.playTone(n, n, 0.07, 'square', 0.09, idx * 0.06);
    });
  }

  public playLevelClear(): void {
    const fanfare = [
      { f: 523.25, d: 0.1, t: 0 },
      { f: 659.25, d: 0.1, t: 0.11 },
      { f: 783.99, d: 0.1, t: 0.22 },
      { f: 1046.5, d: 0.26, t: 0.34 },
      { f: 783.99, d: 0.1, t: 0.62 },
      { f: 1046.5, d: 0.38, t: 0.74 },
    ];
    fanfare.forEach((n) => {
      this.playTone(n.f, n.f, n.d, 'square', 0.1, n.t);
    });
  }

  public playGameOver(): void {
    const notes = [
      { f: 392, d: 0.16, t: 0 },
      { f: 349.23, d: 0.16, t: 0.18 },
      { f: 329.63, d: 0.16, t: 0.36 },
      { f: 261.63, d: 0.42, t: 0.56 },
    ];
    notes.forEach((n) => {
      this.playTone(n.f, n.f * 0.96, n.d, 'triangle', 0.15, n.t);
    });
  }

  public playVictory(): void {
    const notes = [
      { f: 523.25, d: 0.11, t: 0 },
      { f: 659.25, d: 0.11, t: 0.12 },
      { f: 783.99, d: 0.11, t: 0.24 },
      { f: 1046.5, d: 0.16, t: 0.36 },
      { f: 987.77, d: 0.11, t: 0.54 },
      { f: 1046.5, d: 0.11, t: 0.66 },
      { f: 1318.51, d: 0.45, t: 0.78 },
    ];
    notes.forEach((n) => {
      this.playTone(n.f, n.f, n.d, 'square', 0.11, n.t);
    });
  }
}

export const retroAudio = new RetroAudioSynth();
