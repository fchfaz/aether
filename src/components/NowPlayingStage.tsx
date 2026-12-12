import React from 'react';
import {
  ChevronDown,
  Heart,
  Maximize2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
} from 'lucide-react';
import type { RepeatMode, Track } from '../types/music';
import { formatTime } from '../utils/playerLogic';
import { TrackArtwork } from './TrackArtwork';

interface NowPlayingStageProps {
  track: Track | null;
  upNextTracks: Track[];
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  shuffle: boolean;
  repeat: RepeatMode;
  isFavorite: boolean;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (seconds: number) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleFavorite: (trackId: string) => void;
  onSelectTrack: (trackId: string) => void;
  onOpenEqualizer: () => void;
  onOpenFullscreen: () => void;
  onMinimizeMobile: () => void;
}

export const NowPlayingStage: React.FC<NowPlayingStageProps> = ({
  track,
  upNextTracks,
  isPlaying,
  currentTime,
  duration,
  shuffle,
  repeat,
  isFavorite,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
  onToggleShuffle,
  onCycleRepeat,
  onToggleFavorite,
  onSelectTrack,
  onOpenEqualizer,
  onOpenFullscreen,
  onMinimizeMobile,
}) => {
  if (!track) {
    return (
      <section className="flex flex-col items-center justify-center p-10 text-center">
        <p className="font-display text-lg font-medium text-slate-200">
          No track selected
        </p>
        <p className="mt-2 text-sm text-slate-400">
          Select a track from the library or import local audio files to start listening.
        </p>
      </section>
    );
  }

  const safeDuration = Math.max(1, duration || track.duration || 1);
  const progressPct = Math.min(100, Math.max(0, (currentTime / safeDuration) * 100));

  return (
    <section
      aria-label="Now Playing"
      className="flex min-h-[calc(100dvh-2rem)] md:min-h-0 md:h-full flex-col justify-between px-2 pt-2 pb-4 md:p-6"
    >
      {/* Mobile Top Minimize Bar (no Aether logo or Import Audio in fullscreen playback) */}
      <div className="flex items-center justify-between md:hidden">
        <button
          type="button"
          onClick={onMinimizeMobile}
          aria-label="Minimize player"
          className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full text-slate-200 hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
        >
          <ChevronDown className="h-6 w-6" aria-hidden="true" />
        </button>
        <span className="text-xs font-medium text-slate-300 truncate max-w-[200px]">
          {track.album}
        </span>
        <div className="h-11 w-11 shrink-0" aria-hidden="true" />
      </div>

      {/* Mobile Visual Breathing Space for Fullscreen Background Cover */}
      <div className="min-h-[260px] flex-1 md:hidden" aria-hidden="true" />

      {/* Desktop Hero Presentation */}
      <div className="hidden md:flex md:flex-row md:items-end md:gap-8">
        <div className="w-[250px] lg:w-[270px] shrink-0">
          <TrackArtwork
            coverUrl={track.coverUrl}
            title={track.title}
            size="lg"
            isPlaying={isPlaying}
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-col items-start text-left">
          <p className="text-xs font-medium tracking-wider text-[#38BDF8]">
            {isPlaying ? 'Now Playing' : 'Ready'}
          </p>
          <h1 className="mt-2 font-display text-3xl lg:text-4xl font-semibold tracking-tight text-slate-50 text-balance">
            {track.title}
          </h1>
          <p className="mt-1.5 text-base text-slate-300 truncate max-w-full">
            {track.artist}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span>{track.album}</span>
            <span aria-hidden="true">·</span>
            <span>{track.genre}</span>
            <span aria-hidden="true">·</span>
            <span>{track.audioFormat}</span>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onToggleFavorite(track.id)}
              aria-label={
                isFavorite
                  ? `Remove ${track.title} from favorites`
                  : `Add ${track.title} to favorites`
              }
              aria-pressed={isFavorite}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8] whitespace-nowrap shrink-0 ${
                isFavorite
                  ? 'border-[#38BDF8]/40 bg-[#38BDF8]/10 text-[#38BDF8]'
                  : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
              }`}
            >
              <Heart
                className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
              <span>{isFavorite ? 'Favorited' : 'Favorite'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenEqualizer}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-white/[0.08] hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8] whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="h-4 w-4 text-slate-400" aria-hidden="true" />
              <span>Equalizer</span>
            </button>

            <button
              type="button"
              onClick={onOpenFullscreen}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-white/[0.08] hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8] whitespace-nowrap shrink-0"
            >
              <Maximize2 className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
              <span>Fullscreen</span>
            </button>
          </div>
        </div>
      </div>

      {/* Desktop Up Next Queue Strip */}
      <div className="hidden md:block mt-8 border-t border-white/[0.07] pt-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-medium tracking-wider text-slate-400">
            Up Next
          </h2>
          <span className="text-xs text-slate-400">
            {upNextTracks.length} {upNextTracks.length === 1 ? 'track' : 'tracks'} queued
          </span>
        </div>

        <div className="mt-3 divide-y divide-white/[0.06]">
          {upNextTracks.map((nextTrack, idx) => (
            <button
              key={nextTrack.id}
              type="button"
              onClick={() => onSelectTrack(nextTrack.id)}
              className="flex min-h-[52px] w-full items-center justify-between gap-4 rounded-lg px-2 py-2 text-left transition-colors hover:bg-white/[0.05] focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="w-5 text-center font-mono text-xs tabular-nums text-slate-400">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <TrackArtwork
                  coverUrl={nextTrack.coverUrl}
                  title={nextTrack.title}
                  size="sm"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-100">
                    {nextTrack.title}
                  </p>
                  <p className="truncate text-xs text-slate-400">
                    {nextTrack.artist} · {nextTrack.genre}
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs tabular-nums text-slate-400 shrink-0">
                {formatTime(nextTrack.duration)}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Mobile Spotify Canvas-Style Lower Overlay Controls (no volume bar) */}
      <div className="flex flex-col gap-4 py-2 md:hidden">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 text-left">
            <h1 className="font-display text-[22px] sm:text-2xl font-bold tracking-tight text-slate-50 truncate">
              {track.title}
            </h1>
            <p className="mt-0.5 text-sm text-slate-300 truncate">
              {track.artist} · {track.album}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onToggleFavorite(track.id)}
            aria-label={
              isFavorite
                ? `Remove ${track.title} from favorites`
                : `Add ${track.title} to favorites`
            }
            aria-pressed={isFavorite}
            className={`inline-flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-[#38BDF8] ${
              isFavorite
                ? 'text-[#38BDF8]'
                : 'text-slate-300 hover:bg-white/[0.06] hover:text-slate-100'
            }`}
          >
            <Heart
              className={`h-6 w-6 ${isFavorite ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>

        <div>
          <div className="relative flex h-10 items-center">
            <div className="pointer-events-none h-1 w-full overflow-hidden rounded-full bg-slate-400/25">
              <div
                className="h-full bg-[#38BDF8]"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={safeDuration}
              step={0.5}
              value={Math.min(currentTime, safeDuration)}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="Seek track position"
              className="aether-slider absolute inset-0 h-10 w-full bg-transparent"
            />
          </div>
          <div className="flex items-center justify-between font-mono text-xs tabular-nums text-slate-300">
            <span data-testid="mobile-track-elapsed">{formatTime(currentTime)}</span>
            <span data-testid="mobile-track-duration">{formatTime(safeDuration)}</span>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onToggleShuffle}
            aria-label={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
            aria-pressed={shuffle}
            className={`inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-[#38BDF8] ${
              shuffle
                ? 'bg-[#38BDF8]/15 text-[#38BDF8]'
                : 'text-slate-300 hover:bg-white/[0.05] hover:text-slate-100'
            }`}
          >
            <Shuffle className="h-5 w-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onPrev}
            aria-label="Previous track"
            className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg text-slate-100 transition-colors hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
          >
            <SkipBack className="h-6 w-6 fill-current" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause playback' : 'Start playback'}
            className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#38BDF8] text-[#090A0D] transition-transform duration-150 hover:bg-[#7DD3FC] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
          >
            {isPlaying ? (
              <Pause className="h-7 w-7 fill-current" aria-hidden="true" />
            ) : (
              <Play className="h-7 w-7 translate-x-0.5 fill-current" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            aria-label="Next track"
            className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg text-slate-100 transition-colors hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
          >
            <SkipForward className="h-6 w-6 fill-current" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onCycleRepeat}
            aria-label={`Repeat mode: ${repeat}`}
            className={`inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-[#38BDF8] ${
              repeat !== 'off'
                ? 'bg-[#38BDF8]/15 text-[#38BDF8]'
                : 'text-slate-300 hover:bg-white/[0.05] hover:text-slate-100'
            }`}
          >
            {repeat === 'one' ? (
              <Repeat1 className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Repeat className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </section>
  );
};
