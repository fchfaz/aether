import { DEFAULT_EQ_BANDS } from '../data/catalog';
import type { Track } from '../types/music';
import { SILENT_WAV_DATA_URI, isEqFlat } from '../utils/playerLogic';

export interface AudioEngineCallbacks {
  onTimeUpdate?: (time: number, duration: number) => void;
  onEnded?: () => void;
  onPlayStateChange?: (isPlaying: boolean) => void;
  onNextTrack?: () => void;
  onPrevTrack?: () => void;
}

export class AetherAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private eqFilters: BiquadFilterNode[] = [];

  // Native <audio> element (never hijacked by createMediaElementSource)
  // Ensures uninterrupted background/home-screen/lock-screen playback on mobile & desktop
  private directAudioEl: HTMLAudioElement | null = null;
  // EQ-routed <audio> element used only when custom EQ bands are non-flat
  private eqAudioEl: HTMLAudioElement | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;

  private usingEqGraph = false;
  private eqSuspendedInBackground = false;
  private audioUnlocked = false;
  private internalTransition = false;
  private suppressedPauses = new WeakMap<HTMLAudioElement, number>();
  private disposed = false;

  private objectUrls = new Map<string, string>();
  private currentMediaUrl: string | null = null;
  private loadToken = 0;

  private currentTrack: Track | null = null;
  private isPlaying = false;
  private lastPositionSyncMs = 0;

  private volume = 0.78;
  private eqGains: number[] = DEFAULT_EQ_BANDS.map((b) => b.gain);

  private onTimeUpdate?: (time: number, duration: number) => void;
  private onEnded?: () => void;
  private onPlayStateChange?: (isPlaying: boolean) => void;
  private onNextTrack?: () => void;
  private onPrevTrack?: () => void;

  private visibilityListenerAttached = false;
  private mediaSessionHandlersAttached = false;

  private handleVisibilityChange = (): void => {
    if (typeof document === 'undefined' || this.disposed) return;

    if (document.hidden) {
      if (!this.isPlaying) return;
      if (this.usingEqGraph && this.ctx && this.ctx.state !== 'running') {
        void this.ctx.resume().catch(() => {});
        window.setTimeout(() => {
          if (
            !this.disposed &&
            this.isPlaying &&
            this.usingEqGraph &&
            this.ctx &&
            this.ctx.state !== 'running' &&
            document.hidden
          ) {
            this.eqSuspendedInBackground = true;
            void this.switchAudioRoute(false);
          }
        }, 180);
      }
      this.updateMediaSessionPlaybackState('playing');
      this.updateMediaSessionPosition(true);
    } else {
      if (this.isPlaying && this.eqSuspendedInBackground && !isEqFlat(this.eqGains)) {
        this.eqSuspendedInBackground = false;
        void this.switchAudioRoute(true);
      } else if (this.isPlaying && this.usingEqGraph && this.ctx?.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
    }
  };

  public setCallbacks(callbacks: AudioEngineCallbacks): void {
    this.disposed = false;
    this.onTimeUpdate = callbacks.onTimeUpdate;
    this.onEnded = callbacks.onEnded;
    this.onPlayStateChange = callbacks.onPlayStateChange;
    this.onNextTrack = callbacks.onNextTrack;
    this.onPrevTrack = callbacks.onPrevTrack;

    this.attachVisibilityListener();
    this.ensureMediaSessionHandlers();
  }

  private attachVisibilityListener(): void {
    if (typeof document === 'undefined' || this.visibilityListenerAttached) return;
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.visibilityListenerAttached = true;
  }

  public hasTrackLoaded(trackId?: string): boolean {
    if (!this.currentTrack) return false;
    return trackId ? this.currentTrack.id === trackId : true;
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

  private configureAudioElement(el: HTMLAudioElement, isEqEl: boolean): void {
    el.preload = 'auto';
    el.setAttribute('playsinline', '');
    el.setAttribute('webkit-playsinline', '');
    if (!isEqEl) {
      el.volume = this.volume;
    }

    el.addEventListener('loadedmetadata', () => {
      if (this.disposed || this.internalTransition) return;
      const activeEl = this.getActiveAudioEl();
      if (activeEl !== el || !this.currentTrack) return;
      if (Number.isFinite(el.duration) && el.duration > 0) {
        this.onTimeUpdate?.(el.currentTime, el.duration);
        this.updateMediaSessionPosition(true);
      }
    });

    el.addEventListener('timeupdate', () => {
      if (this.disposed || this.internalTransition) return;
      const activeEl = this.getActiveAudioEl();
      if (activeEl !== el || !this.currentTrack) return;

      const dur =
        Number.isFinite(el.duration) && el.duration > 0
          ? el.duration
          : this.currentTrack.duration;
      this.onTimeUpdate?.(el.currentTime, dur);
      this.updateMediaSessionPosition(false);
    });

    el.addEventListener('ended', () => {
      if (this.disposed || this.internalTransition) return;
      const activeEl = this.getActiveAudioEl();
      if (activeEl !== el || !this.currentTrack) return;

      this.isPlaying = false;
      this.updateMediaSessionPlaybackState('paused');
      this.onEnded?.();
    });

    el.addEventListener('play', () => {
      if (this.disposed || this.internalTransition) return;
      if (this.getActiveAudioEl() !== el) return;
      if (!this.isPlaying) {
        this.isPlaying = true;
        this.onPlayStateChange?.(true);
      }
      this.updateMediaSessionPlaybackState('playing');
      this.updateMediaSessionPosition(true);
    });

    el.addEventListener('pause', () => {
      const suppressed = this.suppressedPauses.get(el) ?? 0;
      if (suppressed > 0) {
        this.suppressedPauses.set(el, suppressed - 1);
        return;
      }
      if (this.disposed || this.internalTransition) return;
      if (!el.paused) return;
      if (this.getActiveAudioEl() !== el) return;
      if (el.ended) return;
      if (this.isPlaying) {
        this.isPlaying = false;
        this.onPlayStateChange?.(false);
      }
      this.updateMediaSessionPlaybackState('paused');
      this.updateMediaSessionPosition(true);
    });
  }

  private internalPause(el: HTMLAudioElement | null): void {
    if (!el || el.paused) return;
    this.suppressedPauses.set(el, (this.suppressedPauses.get(el) ?? 0) + 1);
    el.pause();
  }

  private seekWhenReady(el: HTMLAudioElement, seconds: number): void {
    if (seconds <= 0) return;
    if (el.readyState >= 1) {
      el.currentTime = seconds;
      return;
    }
    const onMeta = () => {
      el.removeEventListener('loadedmetadata', onMeta);
      if (!this.disposed && el.src === this.currentMediaUrl) {
        el.currentTime = seconds;
      }
    };
    el.addEventListener('loadedmetadata', onMeta);
  }

  private ensureDirectAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.directAudioEl) {
      this.directAudioEl = new Audio();
      this.configureAudioElement(this.directAudioEl, false);
    }
    return this.directAudioEl;
  }

  private ensureEqAudioGraph(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;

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

      for (let i = 0; i < this.eqFilters.length - 1; i++) {
        this.eqFilters[i].connect(this.eqFilters[i + 1]);
      }
      this.eqFilters[this.eqFilters.length - 1].connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.ctx.addEventListener('statechange', () => {
        if (this.disposed || !this.ctx || !this.isPlaying || !this.usingEqGraph) return;
        if (this.ctx.state !== 'running') {
          void this.ctx.resume().catch(() => {});
          if (typeof document !== 'undefined' && document.hidden) {
            this.eqSuspendedInBackground = true;
            void this.switchAudioRoute(false);
          }
        }
      });
    }

    if (!this.eqAudioEl) {
      this.eqAudioEl = new Audio();
      this.configureAudioElement(this.eqAudioEl, true);
    }

    if (this.ctx && this.eqFilters.length > 0 && !this.mediaSource && this.eqAudioEl) {
      try {
        this.mediaSource = this.ctx.createMediaElementSource(this.eqAudioEl);
        this.mediaSource.connect(this.eqFilters[0]);
      } catch {
        // Ignore if already connected
      }
    }
  }

  private getActiveAudioEl(): HTMLAudioElement | null {
    return this.usingEqGraph ? this.eqAudioEl : this.directAudioEl;
  }

  private getCurrentTime(): number {
    const active = this.getActiveAudioEl();
    return active ? active.currentTime : 0;
  }

  private async switchAudioRoute(useEq: boolean): Promise<void> {
    if (!this.currentMediaUrl || this.usingEqGraph === useEq) {
      return;
    }

    const prevEl = this.getActiveAudioEl();
    const currentPos = prevEl ? prevEl.currentTime : 0;
    const wasPlaying = this.isPlaying;

    this.internalTransition = true;
    try {
      this.internalPause(prevEl);

      if (useEq) {
        this.ensureEqAudioGraph();
        if (this.ctx && this.ctx.state === 'suspended') {
          try {
            await this.ctx.resume();
          } catch {
            // Fall back to direct audio if context cannot resume
          }
        }
        if (!this.eqAudioEl || (this.ctx && this.ctx.state !== 'running')) {
          this.usingEqGraph = false;
          const direct = this.ensureDirectAudio();
          if (direct && wasPlaying) {
            await direct.play().catch(() => {});
          }
          return;
        }
        this.usingEqGraph = true;
        if (this.eqAudioEl.src !== this.currentMediaUrl) {
          this.eqAudioEl.src = this.currentMediaUrl;
        }
        this.seekWhenReady(this.eqAudioEl, currentPos);
        if (wasPlaying) {
          await this.eqAudioEl.play();
        }
      } else {
        const direct = this.ensureDirectAudio();
        this.usingEqGraph = false;
        if (!direct) return;
        direct.volume = this.volume;
        if (direct.src !== this.currentMediaUrl) {
          direct.src = this.currentMediaUrl;
        }
        this.seekWhenReady(direct, currentPos);
        if (wasPlaying) {
          await direct.play();
        }
      }
    } catch {
      // Safety fallback to direct native audio
      this.usingEqGraph = false;
      const direct = this.ensureDirectAudio();
      if (direct && this.currentMediaUrl) {
        if (direct.src !== this.currentMediaUrl) {
          direct.src = this.currentMediaUrl;
        }
        this.seekWhenReady(direct, currentPos);
        if (wasPlaying) {
          await direct.play().catch(() => {});
        }
      }
    } finally {
      this.internalTransition = false;
    }
  }

  private unlockDirectAudioSynchronously(): void {
    if (this.audioUnlocked) return;
    const direct = this.ensureDirectAudio();
    if (!direct) return;
    try {
      this.internalTransition = true;
      direct.src = SILENT_WAV_DATA_URI;
      const playPromise = direct.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            this.audioUnlocked = true;
          })
          .catch(() => {});
      }
    } catch {
      // Ignore unlock failure in restricted environments
    } finally {
      this.internalTransition = false;
    }
  }

  public async loadTrack(track: Track, autoPlay: boolean): Promise<void> {
    this.disposed = false;
    const token = ++this.loadToken;

    this.attachVisibilityListener();
    this.ensureMediaSessionHandlers();

    this.internalTransition = true;
    if (this.directAudioEl) {
      this.internalPause(this.directAudioEl);
      this.directAudioEl.currentTime = 0;
    }
    if (this.eqAudioEl) {
      this.internalPause(this.eqAudioEl);
      this.eqAudioEl.currentTime = 0;
    }
    this.internalTransition = false;

    this.currentTrack = track;
    this.eqSuspendedInBackground = false;
    this.onTimeUpdate?.(0, track.duration);
    this.updateMediaSession(track);

    if (autoPlay) {
      this.unlockDirectAudioSynchronously();
    }

    const resolvedUrl = this.objectUrls.get(track.id) ?? null;

    if (token !== this.loadToken || this.disposed) {
      return;
    }

    this.currentMediaUrl = resolvedUrl;

    if (!resolvedUrl) {
      this.isPlaying = false;
      this.onPlayStateChange?.(false);
      this.updateMediaSessionPlaybackState('none');
      return;
    }

    const shouldUseEq =
      !isEqFlat(this.eqGains) && !(typeof document !== 'undefined' && document.hidden);
    this.usingEqGraph = shouldUseEq;

    if (shouldUseEq) {
      this.ensureEqAudioGraph();
    }
    const direct = this.ensureDirectAudio();
    if (direct) {
      direct.src = resolvedUrl;
      direct.load();
    }
    if (this.eqAudioEl) {
      this.eqAudioEl.src = resolvedUrl;
      this.eqAudioEl.load();
    }

    if (autoPlay) {
      await this.play();
    } else {
      this.isPlaying = false;
      this.updateMediaSessionPlaybackState('paused');
      this.updateMediaSessionPosition(true);
    }
  }

  public unloadTrack(): void {
    this.loadToken++;
    this.isPlaying = false;
    this.currentTrack = null;
    this.currentMediaUrl = null;
    this.eqSuspendedInBackground = false;

    this.internalTransition = true;
    if (this.directAudioEl) {
      this.internalPause(this.directAudioEl);
      this.directAudioEl.removeAttribute('src');
      this.directAudioEl.load();
    }
    if (this.eqAudioEl) {
      this.internalPause(this.eqAudioEl);
      this.eqAudioEl.removeAttribute('src');
      this.eqAudioEl.load();
    }
    this.internalTransition = false;

    this.updateMediaSession(null);
    this.updateMediaSessionPlaybackState('none');
  }

  public async play(): Promise<void> {
    if (!this.currentTrack || !this.currentMediaUrl || this.disposed) return;

    const shouldUseEq =
      !isEqFlat(this.eqGains) && !(typeof document !== 'undefined' && document.hidden);
    this.usingEqGraph = shouldUseEq;

    if (this.usingEqGraph) {
      this.ensureEqAudioGraph();
      if (this.ctx && this.ctx.state === 'suspended') {
        try {
          await this.ctx.resume();
        } catch {
          // Fall back if resume blocked
        }
      }
      if (this.eqAudioEl) {
        if (this.eqAudioEl.src !== this.currentMediaUrl) {
          this.eqAudioEl.src = this.currentMediaUrl;
          this.eqAudioEl.load();
        }
        try {
          this.isPlaying = true;
          await this.eqAudioEl.play();
          this.audioUnlocked = true;
          this.updateMediaSessionPlaybackState('playing');
          this.updateMediaSessionPosition(true);
          return;
        } catch {
          // Fall back to direct audio element
          this.usingEqGraph = false;
        }
      }
    }

    const direct = this.ensureDirectAudio();
    if (direct) {
      direct.volume = this.volume;
      if (direct.src !== this.currentMediaUrl) {
        direct.src = this.currentMediaUrl;
        direct.load();
      }
      try {
        this.isPlaying = true;
        await direct.play();
        this.audioUnlocked = true;
      } catch {
        this.isPlaying = false;
        this.onPlayStateChange?.(false);
        this.updateMediaSessionPlaybackState('paused');
        return;
      }
    }

    this.updateMediaSessionPlaybackState('playing');
    this.updateMediaSessionPosition(true);
  }

  public pause(): void {
    this.isPlaying = false;

    this.internalTransition = true;
    this.internalPause(this.directAudioEl);
    this.internalPause(this.eqAudioEl);
    this.internalTransition = false;

    this.updateMediaSessionPlaybackState('paused');
    this.updateMediaSessionPosition(true);
  }

  public seek(seconds: number): void {
    if (!this.currentTrack) return;
    const clamped = Math.max(0, Math.min(seconds, this.currentTrack.duration));

    const active = this.getActiveAudioEl();
    if (active) {
      active.currentTime = clamped;
    }
    this.onTimeUpdate?.(clamped, this.currentTrack.duration);
    this.updateMediaSessionPosition(true);
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.directAudioEl) {
      this.directAudioEl.volume = this.volume;
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
    }
  }

  public setEqGain(index: number, gainDb: number): void {
    this.eqGains[index] = gainDb;
    const filter = this.eqFilters[index];
    if (filter && this.ctx) {
      filter.gain.setTargetAtTime(gainDb, this.ctx.currentTime, 0.03);
    }
    const shouldUseEq = !isEqFlat(this.eqGains);
    if (this.currentMediaUrl && shouldUseEq !== this.usingEqGraph) {
      void this.switchAudioRoute(shouldUseEq);
    }
  }

  public setAllEqGains(gains: number[]): void {
    gains.forEach((g, idx) => {
      this.eqGains[idx] = g;
      const filter = this.eqFilters[idx];
      if (filter && this.ctx) {
        filter.gain.setTargetAtTime(g, this.ctx.currentTime, 0.03);
      }
    });
    const shouldUseEq = !isEqFlat(this.eqGains);
    if (this.currentMediaUrl && shouldUseEq !== this.usingEqGraph) {
      void this.switchAudioRoute(shouldUseEq);
    }
  }

  private ensureMediaSessionHandlers(): void {
    if (
      typeof navigator === 'undefined' ||
      !('mediaSession' in navigator) ||
      this.mediaSessionHandlersAttached
    ) {
      return;
    }

    const ms = navigator.mediaSession;
    const safeSetHandler = (
      action: MediaSessionAction,
      handler: MediaSessionActionHandler | null
    ) => {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        // Some browsers do not support all MediaSession actions
      }
    };

    safeSetHandler('play', () => {
      void this.play();
      this.onPlayStateChange?.(true);
    });
    safeSetHandler('pause', () => {
      this.pause();
      this.onPlayStateChange?.(false);
    });
    safeSetHandler('previoustrack', () => {
      this.onPrevTrack?.();
    });
    safeSetHandler('nexttrack', () => {
      this.onNextTrack?.();
    });
    safeSetHandler('seekto', (details) => {
      if (typeof details.seekTime === 'number') {
        this.seek(details.seekTime);
      }
    });
    safeSetHandler('seekbackward', (details) => {
      const offset = details.seekOffset ?? 10;
      this.seek(Math.max(0, this.getCurrentTime() - offset));
    });
    safeSetHandler('seekforward', (details) => {
      const offset = details.seekOffset ?? 10;
      this.seek(this.getCurrentTime() + offset);
    });

    this.mediaSessionHandlersAttached = true;
  }

  private updateMediaSession(track: Track | null): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      if (!track) {
        navigator.mediaSession.metadata = null;
        return;
      }
      let artwork: MediaImage[] = [];
      if (track.coverUrl) {
        const resolvedCover =
          typeof window !== 'undefined'
            ? new URL(track.coverUrl, window.location.origin).href
            : track.coverUrl;
        artwork = [{ src: resolvedCover, sizes: '512x512', type: 'image/jpeg' }];
      }
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
        album: track.album,
        artwork,
      });
    } catch {
      // Ignore MediaMetadata errors in unsupported browsers
    }
  }

  private updateMediaSessionPlaybackState(state: MediaSessionPlaybackState): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.playbackState = state;
    } catch {
      // Ignore playbackState errors
    }
  }

  private updateMediaSessionPosition(force: boolean): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    if (typeof navigator.mediaSession.setPositionState !== 'function') return;
    if (!this.currentTrack) return;

    const nowMs = Date.now();
    if (!force && nowMs - this.lastPositionSyncMs < 1000) return;
    this.lastPositionSyncMs = nowMs;

    const active = this.getActiveAudioEl();
    const dur =
      active && Number.isFinite(active.duration) && active.duration > 0
        ? active.duration
        : this.currentTrack.duration;
    const pos = Math.max(0, Math.min(this.getCurrentTime(), dur));

    if (!Number.isFinite(dur) || dur <= 0) return;
    try {
      navigator.mediaSession.setPositionState({
        duration: dur,
        playbackRate: 1,
        position: pos,
      });
    } catch {
      // Ignore setPositionState errors
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.loadToken++;
    this.isPlaying = false;

    if (typeof document !== 'undefined' && this.visibilityListenerAttached) {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
      this.visibilityListenerAttached = false;
    }

    this.internalTransition = true;
    if (this.directAudioEl) {
      this.directAudioEl.pause();
      this.directAudioEl.removeAttribute('src');
      this.directAudioEl = null;
    }
    if (this.eqAudioEl) {
      this.eqAudioEl.pause();
      this.eqAudioEl.removeAttribute('src');
      this.eqAudioEl = null;
    }
    this.internalTransition = false;

    this.mediaSource = null;
    this.eqFilters = [];
    this.masterGain = null;
    this.currentMediaUrl = null;
    this.usingEqGraph = false;
    this.audioUnlocked = false;
    this.mediaSessionHandlersAttached = false;

    this.objectUrls.forEach((url) => URL.revokeObjectURL(url));
    this.objectUrls.clear();

    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
