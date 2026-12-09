import { HotspotId } from './hotspots';

// Classic pentatonic / major holiday chime frequencies (Hz)
const CELESTA_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];

// Delicate Music Box melody: "Jingle Bells" chorus + "We Wish You a Merry Christmas" phrase
// [frequencyHz (0 = rest), durationBeats]
const MUSIC_BOX_MELODY: [number, number][] = [
  // Jingle Bells chorus
  [659.25, 1], [659.25, 1], [659.25, 2],
  [659.25, 1], [659.25, 1], [659.25, 2],
  [659.25, 1], [783.99, 1], [523.25, 1.5], [587.33, 0.5],
  [659.25, 3], [0, 1],
  [698.46, 1], [698.46, 1], [698.46, 1.5], [698.46, 0.5],
  [698.46, 1], [659.25, 1], [659.25, 1], [659.25, 1],
  [659.25, 1], [587.33, 1], [587.33, 1], [659.25, 1],
  [587.33, 2], [783.99, 2],
  // Second half
  [659.25, 1], [659.25, 1], [659.25, 2],
  [659.25, 1], [659.25, 1], [659.25, 2],
  [659.25, 1], [783.99, 1], [523.25, 1.5], [587.33, 0.5],
  [659.25, 3], [0, 1],
  [698.46, 1], [698.46, 1], [698.46, 1.5], [698.46, 0.5],
  [698.46, 1], [659.25, 1], [659.25, 1], [659.25, 1],
  [783.99, 1], [783.99, 1], [698.46, 1], [587.33, 1],
  [523.25, 3], [0, 1],
];

export class HolidayAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  public muted = false;
  public musicPlaying = false;

  private musicTimer: number | null = null;
  private melodyIndex = 0;
  private onBeatCallback: (() => void) | null = null;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.45;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 0.5;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.45, this.ctx.currentTime, 0.04);
    }
  }

  public setOnBeat(cb: (() => void) | null): void {
    this.onBeatCallback = cb;
  }

  public toggleMusicBox(shouldPlay: boolean): void {
    this.musicPlaying = shouldPlay;
    if (this.musicTimer !== null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
    if (!shouldPlay) return;

    this.ensureContext();
    this.scheduleNextMusicNote();
  }

  private scheduleNextMusicNote(): void {
    if (!this.musicPlaying) return;
    const [freq, beats] = MUSIC_BOX_MELODY[this.melodyIndex];
    this.melodyIndex = (this.melodyIndex + 1) % MUSIC_BOX_MELODY.length;

    if (freq > 0) {
      this.playMusicBoxTone(freq, 0.2);
      // Warm gentle lower-octave accompaniment on downbeats
      if (beats >= 1.5) {
        this.playMusicBoxTone(freq * 0.5, 0.09);
      }
      this.onBeatCallback?.();
    }

    const beatMs = 310;
    this.musicTimer = window.setTimeout(() => {
      this.scheduleNextMusicNote();
    }, beats * beatMs);
  }

  private playMusicBoxTone(freq: number, volume: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    const overtoneGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2.0, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);

    overtoneGain.gain.setValueAtTime(0.0001, now);
    overtoneGain.gain.exponentialRampToValueAtTime(volume * 0.22, now + 0.008);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 1.2);
    overtone.stop(now + 0.45);
  }

  public playHotspotSound(id: HotspotId, baubleIndex: number | null): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    switch (id) {
      case 'bells':
        this.playJingleBells();
        break;
      case 'nutcracker':
        this.playSnareMarch();
        break;
      case 'baubles': {
        const note = CELESTA_SCALE[(baubleIndex ?? 0) % CELESTA_SCALE.length];
        this.playGlassChime(note);
        break;
      }
      case 'snowman':
        this.playSnowmanChime();
        break;
      case 'gifts':
        this.playHarpArpeggio([523.25, 659.25, 783.99, 1046.5]);
        break;
      case 'gingerbread_house':
        this.playWarmChord();
        break;
      case 'banner':
        this.playCelebrationFanfare();
        break;
      case 'candycane':
        this.playMusicBoxTone(987.77, 0.25);
        window.setTimeout(() => this.playMusicBoxTone(1174.66, 0.22), 95);
        break;
      case 'gingerbread_man':
        this.playWoodPop(587.33);
        window.setTimeout(() => this.playWoodPop(783.99), 90);
        break;
      case 'gingerbread_star':
        this.playHarpArpeggio([783.99, 987.77, 1174.66, 1567.98]);
        break;
      case 'stocking':
        this.playWoodPop(523.25);
        window.setTimeout(() => this.playMusicBoxTone(659.25, 0.22), 85);
        break;
    }
  }

  public playCelebrationFanfare(): void {
    this.playHarpArpeggio([523.25, 659.25, 783.99, 1046.5, 1318.5]);
    window.setTimeout(() => this.playJingleBells(), 140);
  }

  private playGlassChime(freq: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const ratios = [1, 2.756, 5.404];
    const amps = [0.24, 0.08, 0.03];
    const decays = [1.4, 0.65, 0.3];

    ratios.forEach((ratio, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * ratio, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(amps[i], now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + decays[i]);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + decays[i] + 0.05);
    });
  }

  private playJingleBells(): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;
    // Two rapid brass bell strikes + bright metallic shimmer
    const strikes = [0, 0.13];
    strikes.forEach((offset, idx) => {
      const t = ctx.currentTime + offset;
      const base = idx === 0 ? 1174.66 : 1318.51;
      [1, 2.02, 3.01].forEach((r, hi) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(base * r, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.18 / (hi + 1), t + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9 / (hi + 1));
        osc.connect(gain);
        gain.connect(this.masterGain!);
        osc.start(t);
        osc.stop(t + 1.0);
      });

      // Sleigh-bell high metallic noise shimmer
      if (this.noiseBuffer) {
        const noise = ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 6800;
        filter.Q.value = 5.5;
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.0001, t);
        nGain.gain.exponentialRampToValueAtTime(0.12, t + 0.01);
        nGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(this.masterGain!);
        noise.start(t);
        noise.stop(t + 0.25);
      }
    });
  }

  private playSnareMarch(): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;
    // Crisp Nutcracker toy-soldier cadence: rat-a-tat!
    const hits = [0, 0.095, 0.19, 0.34];
    const accents = [0.75, 0.55, 0.7, 1.0];

    hits.forEach((offset, i) => {
      const t = ctx.currentTime + offset;
      const amp = accents[i];

      // Drum head tone
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(215, t);
      osc.frequency.exponentialRampToValueAtTime(118, t + 0.075);
      oscGain.gain.setValueAtTime(0.28 * amp, t);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      osc.connect(oscGain);
      oscGain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.13);

      // Snare wire rattle
      if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 1400;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.22 * amp, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
        src.connect(hp);
        hp.connect(g);
        g.connect(this.masterGain!);
        src.start(t);
        src.stop(t + 0.14);
      }
    });
  }

  private playSnowmanChime(): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;
    this.playMusicBoxTone(659.25, 0.24);
    window.setTimeout(() => this.playMusicBoxTone(880.0, 0.24), 105);

    // Soft snow flurry whoosh
    if (this.noiseBuffer) {
      const t = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1800, t);
      bp.frequency.exponentialRampToValueAtTime(900, t + 0.26);
      bp.Q.value = 1.6;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.08, t + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      src.start(t);
      src.stop(t + 0.3);
    }
  }

  private playHarpArpeggio(notes: number[]): void {
    notes.forEach((freq, i) => {
      window.setTimeout(() => {
        this.playMusicBoxTone(freq, 0.22);
      }, i * 68);
    });
  }

  private playWarmChord(): void {
    [392.0, 493.88, 587.33, 783.99].forEach((freq, i) => {
      window.setTimeout(() => this.playMusicBoxTone(freq, 0.16), i * 55);
    });
  }

  private playWoodPop(freq: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.92, t);
    osc.frequency.exponentialRampToValueAtTime(freq, t + 0.025);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.28, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.26);
  }

  public dispose(): void {
    this.toggleMusicBox(false);
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
