export class SoundSynth {
  private ctx: AudioContext | null = null;
  muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(freq: number, endFreq: number, duration: number, type: OscillatorType, gainVal: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch {
      // ignore audio context errors in headless environments
    }
  }

  playSlash(): void {
    const pitch = 0.92 + Math.random() * 0.16;
    this.playTone(440 * pitch, 140 * pitch, 0.09, 'sawtooth', 0.06);
  }

  playHit(isCrit = false): void {
    const pitch = 0.92 + Math.random() * 0.16;
    this.playTone(isCrit ? 320 * pitch : 210 * pitch, 75, 0.12, 'square', isCrit ? 0.09 : 0.06);
  }

  playKill(): void {
    this.playTone(360, 620, 0.14, 'triangle', 0.08);
  }

  playPickup(): void {
    this.playTone(540, 880, 0.1, 'sine', 0.06);
  }

  playForge(ok: boolean): void {
    if (ok) {
      this.playTone(440, 880, 0.18, 'triangle', 0.08);
    } else {
      this.playTone(220, 110, 0.16, 'sawtooth', 0.07);
    }
  }

  playHeal(): void {
    this.playTone(390, 740, 0.18, 'sine', 0.07);
  }

  playChat(): void {
    this.playTone(620, 780, 0.07, 'sine', 0.04);
  }
}
