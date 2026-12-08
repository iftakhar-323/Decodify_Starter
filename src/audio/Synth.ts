import { bus } from '@/core/EventBus';
import { settings } from '@/systems/Settings';
import type { SfxName } from '@/types';

type ThemeName = 'default' | 'core';

class SynthEngine {
  private ctx: AudioContext | null = null;
  private unlocked = false;
  private musicGain: GainNode | null = null;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private musicStep = 0;
  private theme: ThemeName = 'default';
  private paused = false;
  private lastCoinAt = 0;
  private coinPitch = 0;
  private unsub: (() => void) | null = null;

  mount(): void {
    if (this.unsub) return;
    this.unsub = bus.on('sfx', ({ name }) => this.playSfx(name));
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this.unlock, { once: false });
      window.addEventListener('pointerdown', this.unlock, { once: false });
    }
  }

  destroy(): void {
    this.unsub?.();
    this.unsub = null;
    this.stopMusic();
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this.unlock);
      window.removeEventListener('pointerdown', this.unlock);
    }
    void this.ctx?.close();
    this.ctx = null;
  }

  setTheme(theme: string | undefined): void {
    this.theme = theme === 'core' ? 'core' : 'default';
    if (this.musicTimer) this.startMusic();
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    if (this.musicGain) {
      this.musicGain.gain.value = this.musicLevel();
    }
  }

  private musicLevel(): number {
    if (settings.get('muted')) return 0;
    return this.paused ? 0.09 : 0.18;
  }

  private unlock = (): void => {
    if (this.unlocked) return;
    try {
      const Ctx =
        typeof window !== 'undefined'
          ? (window.AudioContext ??
            (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)
          : undefined;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicLevel();
      this.musicGain.connect(this.ctx.destination);
      this.unlocked = true;
      this.startMusic();
    } catch {
      // audio unavailable
    }
  };

  private ensureCtx(): AudioContext | null {
    if (!this.unlocked) this.unlock();
    return this.ctx;
  }

  private playSfx(name: SfxName): void {
    if (settings.get('muted')) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const env = ctx.createGain();
    env.connect(ctx.destination);
    env.gain.setValueAtTime(0.0001, now);

    const osc = ctx.createOscillator();
    osc.connect(env);

    // The victory jingle has three notes, so it needs a longer envelope.
    const end = now + (name === 'win' ? 0.45 : 0.18);
    env.gain.exponentialRampToValueAtTime(0.22, now + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, end);

    switch (name) {
      case 'jump':
        osc.type = 'square';
        osc.frequency.setValueAtTime(280, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.08);
        break;
      case 'coin': {
        const t = performance.now();
        if (t - this.lastCoinAt < 600) this.coinPitch += 1;
        else this.coinPitch = 0;
        this.lastCoinAt = t;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(880 + this.coinPitch * 90, now);
        break;
      }
      case 'stomp':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(120, now);
        osc.frequency.exponentialRampToValueAtTime(60, now + 0.1);
        break;
      case 'hurt':
        osc.type = 'square';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.14);
        break;
      case 'spring':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.exponentialRampToValueAtTime(640, now + 0.12);
        break;
      case 'hack':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(1040, now + 0.1);
        break;
      case 'error':
        osc.type = 'square';
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.setValueAtTime(120, now + 0.07);
        break;
      case 'checkpoint':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(660, now + 0.08);
        break;
      case 'win': {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523, now);
        osc.frequency.setValueAtTime(784, now + 0.1);
        osc.frequency.setValueAtTime(1046, now + 0.2);
        break;
      }
    }

    osc.start(now);
    osc.stop(end + 0.02);
  }

  private startMusic(): void {
    this.stopMusic();
    const ctx = this.ensureCtx();
    if (!ctx || !this.musicGain) return;

    const bass = [65.41, 0, 73.42, 0, 82.41, 0, 73.42, 0];
    const arp = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 392.0];
    const interval = this.theme === 'core' ? 180 : 260;

    this.musicTimer = setInterval(() => {
      if (settings.get('muted')) return;
      const c = this.ctx;
      if (!c || !this.musicGain) return;
      const step = this.musicStep % 8;
      this.musicStep += 1;
      const now = c.currentTime;
      const play = (freq: number, type: OscillatorType, level: number, dur: number) => {
        if (freq <= 0) return;
        const env = c.createGain();
        env.connect(this.musicGain!);
        env.gain.setValueAtTime(0.0001, now);
        env.gain.exponentialRampToValueAtTime(level, now + 0.01);
        env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        const o = c.createOscillator();
        o.type = type;
        o.frequency.setValueAtTime(freq, now);
        o.connect(env);
        o.start(now);
        o.stop(now + dur + 0.02);
      };
      play(bass[step] ?? 0, 'sine', 0.12, 0.14);
      play(arp[step] ?? 0, 'triangle', 0.06, 0.12);
      this.musicGain.gain.value = this.musicLevel();
    }, interval);
  }

  private stopMusic(): void {
    if (this.musicTimer) clearInterval(this.musicTimer);
    this.musicTimer = null;
  }
}

export const synth = new SynthEngine();
