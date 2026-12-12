import { DEFAULT_EQ_BANDS } from '../data/catalog';
import type { SynthProfile, Track } from '../types/music';

function midiToHz(rootHz: number, semitones: number): number {
  return rootHz * Math.pow(2, semitones / 12);
}

export class AetherAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private eqFilters: BiquadFilterNode[] = [];

  private audioEl: HTMLAudioElement | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;
  private objectUrls = new Map<string, string>();

  private currentTrack: Track | null = null;
  private isPlaying = false;
  private synthElapsed = 0;
  private lastTickMs = 0;
  private synthStepIndex = 0;
  private synthTimer: number | null = null;
  private progressTimer: number | null = null;

  private volume = 0.78;
  private muted = false;
  private eqGains: number[] = DEFAULT_EQ_BANDS.map((b) => b.gain);

  private onTimeUpdate?: (time: number, duration: number) => void;
  private onEnded?: () => void;

  public setCallbacks(callbacks: {
    onTimeUpdate?: (time: number, duration: number) => void;
    onEnded?: () => void;
  }): void {
    this.onTimeUpdate = callbacks.onTimeUpdate;
    this.onEnded = callbacks.onEnded;
  }

  public registerLocalBlob(trackId: string, blob: Blob): string {
    const existing = this.objectUrls.get(trackId);
    if (existing) return existing;
    const url = URL.createObjectURL(blob);
    this.objectUrls.set(trackId, url);
    return url;
  }

  public revokeLocalBlob(trackId: string): void {
    const url = this.objectUrls.get(trackId);
    if (url) {
      URL.revokeObjectURL(url);
      this.objectUrls.delete(trackId);
    }
  }

  private ensureAudioGraph(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.82;

      this.eqFilters = DEFAULT_EQ_BANDS.map((band, index) => {
        const filter = this.ctx!.createBiquadFilter();
        if (index === 0) filter.type = 'lowshelf';
        else if (index === DEFAULT_EQ_BANDS.length - 1) filter.type = 'highshelf';
        else filter.type = 'peaking';
        filter.frequency.value = band.frequency;
        filter.Q.value = 1.1;
        filter.gain.value = this.eqGains[index] ?? 0;
        return filter;
      });

      // Chain: eq[0] -> eq[1] -> ... -> masterGain -> analyser -> destination
      for (let i = 0; i < this.eqFilters.length - 1; i++) {
        this.eqFilters[i].connect(this.eqFilters[i + 1]);
      }
      this.eqFilters[this.eqFilters.length - 1].connect(this.masterGain);
      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }

    if (!this.audioEl) {
      this.audioEl = new Audio();
      this.audioEl.crossOrigin = 'anonymous';
      this.audioEl.preload = 'auto';
      this.audioEl.addEventListener('timeupdate', () => {
        if (this.currentTrack?.sourceType === 'local' && this.audioEl) {
          const dur = Number.isFinite(this.audioEl.duration)
            ? this.audioEl.duration
            : this.currentTrack.duration;
          this.onTimeUpdate?.(this.audioEl.currentTime, dur);
        }
      });
      this.audioEl.addEventListener('ended', () => {
        if (this.currentTrack?.sourceType === 'local') {
          this.isPlaying = false;
          this.onEnded?.();
        }
      });

      if (this.ctx && this.eqFilters.length > 0 && !this.mediaSource) {
        try {
          this.mediaSource = this.ctx.createMediaElementSource(this.audioEl);
          this.mediaSource.connect(this.eqFilters[0]);
        } catch {
          // Ignore if already connected
        }
      }
    }
  }

  private stopSynthTimers(): void {
    if (this.synthTimer !== null) {
      window.clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
    if (this.progressTimer !== null) {
      window.clearInterval(this.progressTimer);
      this.progressTimer = null;
    }
  }

  public async loadTrack(track: Track, autoPlay: boolean): Promise<void> {
    this.stopSynthTimers();
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
    }

    this.currentTrack = track;
    this.synthElapsed = 0;
    this.synthStepIndex = 0;
    this.onTimeUpdate?.(0, track.duration);

    if (track.sourceType === 'local') {
      this.ensureAudioGraph();
      const url = this.objectUrls.get(track.id);
      if (this.audioEl && url) {
        this.audioEl.src = url;
        this.audioEl.load();
      }
    }

    if (autoPlay) {
      await this.play();
    } else {
      this.isPlaying = false;
    }

    this.updateMediaSession(track);
  }

  public async play(): Promise<void> {
    if (!this.currentTrack) return;
    this.ensureAudioGraph();
    if (this.ctx && this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        // Autoplay or headless audio context restriction
      }
    }

    this.isPlaying = true;
    if (this.currentTrack.sourceType === 'local') {
      if (this.audioEl) {
        try {
          await this.audioEl.play();
        } catch {
          // Ignore play interruption
        }
      }
    } else {
      this.startSynthLoop();
    }
  }

  public pause(): void {
    this.isPlaying = false;
    this.stopSynthTimers();
    if (this.currentTrack?.sourceType === 'local' && this.audioEl) {
      this.audioEl.pause();
    }
  }

  public seek(seconds: number): void {
    if (!this.currentTrack) return;
    const clamped = Math.max(0, Math.min(seconds, this.currentTrack.duration));

    if (this.currentTrack.sourceType === 'local' && this.audioEl) {
      this.audioEl.currentTime = clamped;
      this.onTimeUpdate?.(clamped, this.currentTrack.duration);
    } else {
      this.synthElapsed = clamped;
      this.synthStepIndex = Math.floor(clamped * 2);
      this.onTimeUpdate?.(clamped, this.currentTrack.duration);
    }
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.02
      );
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.02
      );
    }
  }

  public setEqGain(index: number, gainDb: number): void {
    this.eqGains[index] = gainDb;
    const filter = this.eqFilters[index];
    if (filter && this.ctx) {
      filter.gain.setTargetAtTime(gainDb, this.ctx.currentTime, 0.03);
    }
  }

  public setAllEqGains(gains: number[]): void {
    gains.forEach((g, idx) => this.setEqGain(idx, g));
  }

  public getFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser || !this.isPlaying) return false;
    this.analyser.getByteFrequencyData(target);
    // Check if analyser returned non-zero signal
    for (let i = 0; i < target.length; i++) {
      if (target[i] > 0) return true;
    }
    return false;
  }

  private startSynthLoop(): void {
    this.stopSynthTimers();
    const profile = this.currentTrack?.synthProfile;
    if (!profile) return;

    this.lastTickMs = performance.now();
    const stepMs = (60 / profile.bpm / 2) * 1000; // Eighth-note pulse

    // Trigger immediate opening note so user hears audio & sees FFT instantly
    this.triggerSynthStep(profile, this.synthStepIndex++);

    this.synthTimer = window.setInterval(() => {
      if (!this.isPlaying || !this.currentTrack?.synthProfile) return;
      this.triggerSynthStep(this.currentTrack.synthProfile, this.synthStepIndex++);
    }, stepMs);

    this.progressTimer = window.setInterval(() => {
      if (!this.isPlaying || !this.currentTrack) return;
      const now = performance.now();
      const deltaSec = Math.min(0.5, (now - this.lastTickMs) / 1000);
      this.lastTickMs = now;
      this.synthElapsed += deltaSec;

      if (this.synthElapsed >= this.currentTrack.duration) {
        this.synthElapsed = this.currentTrack.duration;
        this.onTimeUpdate?.(this.synthElapsed, this.currentTrack.duration);
        this.isPlaying = false;
        this.stopSynthTimers();
        this.onEnded?.();
        return;
      }

      this.onTimeUpdate?.(this.synthElapsed, this.currentTrack.duration);
    }, 100);
  }

  private triggerSynthStep(profile: SynthProfile, step: number): void {
    if (!this.ctx || !this.eqFilters.length || this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const stepDuration = 60 / profile.bpm / 2;
    const chordIdx = Math.floor(step / 8) % profile.progression.length;
    const chord = profile.progression[chordIdx];

    // Pad chord on every 8th step (downbeat of bar)
    if (step % 8 === 0) {
      chord.forEach((semi, idx) => {
        const osc = this.ctx!.createOscillator();
        const filter = this.ctx!.createBiquadFilter();
        const env = this.ctx!.createGain();

        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(midiToHz(profile.rootHz, semi), now);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(
          profile.timbre === 'prism' || profile.timbre === 'orbital' ? 1400 : 880,
          now
        );

        const peak = idx === 0 ? 0.16 : 0.085;
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(peak, now + 0.45);
        env.gain.exponentialRampToValueAtTime(0.0001, now + stepDuration * 7.6);

        osc.connect(filter);
        filter.connect(env);
        env.connect(this.eqFilters[0]);

        osc.start(now);
        osc.stop(now + stepDuration * 7.8);
      });
    }

    // Sub-bass pulse on steps 0 and 4
    if (step % 4 === 0) {
      const subOsc = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(midiToHz(profile.rootHz * 0.5, chord[0]), now);

      subGain.gain.setValueAtTime(0.0001, now);
      subGain.gain.linearRampToValueAtTime(0.22, now + 0.04);
      subGain.gain.exponentialRampToValueAtTime(0.0001, now + stepDuration * 3.4);

      subOsc.connect(subGain);
      subGain.connect(this.eqFilters[0]);
      subOsc.start(now);
      subOsc.stop(now + stepDuration * 3.5);
    }

    // Delicate arpeggio plucks
    const arpPattern = [0, 2, 1, 3, 2, 3, 1, 2];
    const shouldPluck =
      profile.timbre === 'kinetic' || profile.timbre === 'titanium'
        ? step % 1 === 0
        : step % 2 === 0;

    if (shouldPluck) {
      const noteSemi =
        chord[arpPattern[step % arpPattern.length] % chord.length] + 12;
      const pluckOsc = this.ctx.createOscillator();
      const pluckFilter = this.ctx.createBiquadFilter();
      const pluckGain = this.ctx.createGain();

      pluckOsc.type = profile.timbre === 'kinetic' ? 'sawtooth' : 'triangle';
      pluckOsc.frequency.setValueAtTime(midiToHz(profile.rootHz, noteSemi), now);

      pluckFilter.type = 'lowpass';
      pluckFilter.frequency.setValueAtTime(2200, now);
      pluckFilter.frequency.exponentialRampToValueAtTime(420, now + stepDuration * 1.4);

      pluckGain.gain.setValueAtTime(0.0001, now);
      pluckGain.gain.linearRampToValueAtTime(0.07, now + 0.015);
      pluckGain.gain.exponentialRampToValueAtTime(0.0001, now + stepDuration * 1.6);

      pluckOsc.connect(pluckFilter);
      pluckFilter.connect(pluckGain);
      pluckGain.connect(this.eqFilters[0]);

      pluckOsc.start(now);
      pluckOsc.stop(now + stepDuration * 1.7);
    }
  }

  private updateMediaSession(track: Track): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
        album: track.album,
        artwork: track.coverUrl
          ? [{ src: track.coverUrl, sizes: '512x512', type: 'image/jpeg' }]
          : [],
      });
    } catch {
      // Ignore MediaMetadata errors in unsupported browsers
    }
  }

  public dispose(): void {
    this.stopSynthTimers();
    this.objectUrls.forEach((url) => URL.revokeObjectURL(url));
    this.objectUrls.clear();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
