import React from 'react';
import {
  Disc3,
  Heart,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
} from 'lucide-react';
import type { AppView, RepeatMode, Track } from '../types/music';
import { formatTime } from '../utils/playerLogic';
import { TrackArtwork } from './TrackArtwork';

interface SpotifyPlayerBarProps {
  track: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  shuffle: boolean;
  repeat: RepeatMode;
  isFavorite: boolean;
  activeView: AppView;
  isFullscreen: boolean;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (seconds: number) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleFavorite: (trackId: string) => void;
  onSelectView: (view: AppView) => void;
  onToggleFullscreen: () => void;
}

export const SpotifyPlayerBar: React.FC<SpotifyPlayerBarProps> = ({
  track,
  isPlaying,
  currentTime,
  duration,
  shuffle,
  repeat,
  isFavorite,
  activeView,
  isFullscreen,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
  onToggleShuffle,
  onCycleRepeat,
  onToggleFavorite,
  onSelectView,
  onToggleFullscreen,
}) => {
  if (!track) return null;

  const safeDuration = Math.max(1, duration || track.duration || 1);
  const progressPct = Math.min(100, Math.max(0, (currentTime / safeDuration) * 100));

  return (
    <footer
      aria-label="Playback Controls"
      className="relative z-20 hidden md:block shrink-0 bg-transparent"
    >
      <div className="mx-auto grid h-20 max-w-7xl grid-cols-12 items-center gap-4 px-6 lg:px-8">
        {/* Left Zone: Track Info & Favorite */}
        <div className="col-span-4 flex min-w-0 items-center gap-3.5">
          <button
            type="button"
            onClick={() => onSelectView(activeView === 'player' ? 'home' : 'player')}
            aria-label={`Open Now Playing for ${track.title}`}
            className="flex min-w-0 items-center gap-3.5 text-left rounded-lg p-1 -ml-1 transition-colors hover:bg-white/[0.05] focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
          >
            <TrackArtwork
              coverUrl={track.coverUrl}
              title={track.title}
              size="md"
              isPlaying={isPlaying}
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-100">
                {track.title}
              </p>
              <p className="truncate text-xs text-slate-400">
                {track.artist}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onToggleFavorite(track.id)}
            aria-label={
              isFavorite
                ? `Remove ${track.title} from favorites`
                : `Add ${track.title} to favorites`
            }
            aria-pressed={isFavorite}
            className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-[#38BDF8] ${
              isFavorite
                ? 'text-[#38BDF8]'
                : 'text-slate-400 hover:bg-white/[0.05] hover:text-slate-100'
            }`}
          >
            <Heart
              className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Center Zone: Transport Controls + Inline Seek Timeline */}
        <div className="col-span-5 flex flex-col items-center justify-center gap-1.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleShuffle}
              aria-label={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
              aria-pressed={shuffle}
              className={`inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-[#38BDF8] ${
                shuffle
                  ? 'text-[#38BDF8] bg-[#38BDF8]/10'
                  : 'text-slate-400 hover:bg-white/[0.05] hover:text-slate-100'
              }`}
            >
              <Shuffle className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onPrev}
              aria-label="Previous track"
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-200 transition-colors hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
            >
              <SkipBack className="h-4 w-4 fill-current" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause playback' : 'Start playback'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#38BDF8] text-[#090A0D] transition-transform duration-150 hover:scale-105 hover:bg-[#7DD3FC] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
              ) : (
                <Play className="h-4 w-4 translate-x-0.5 fill-current" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              aria-label="Next track"
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-200 transition-colors hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
            >
              <SkipForward className="h-4 w-4 fill-current" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onCycleRepeat}
              aria-label={`Repeat mode: ${repeat}`}
              className={`inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-[#38BDF8] ${
                repeat !== 'off'
                  ? 'text-[#38BDF8] bg-[#38BDF8]/10'
                  : 'text-slate-400 hover:bg-white/[0.05] hover:text-slate-100'
              }`}
            >
              {repeat === 'one' ? (
                <Repeat1 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Repeat className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="flex w-full max-w-[540px] items-center gap-2.5">
            <span
              data-testid="track-elapsed"
              className="w-10 text-right font-mono text-[11px] tabular-nums text-slate-400"
            >
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={safeDuration}
              step={0.5}
              value={Math.min(currentTime, safeDuration)}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="Seek track position"
              className="aether-slider flex-1"
              style={{
                background: `linear-gradient(to right, #38BDF8 ${progressPct}%, rgba(148,163,184,0.22) ${progressPct}%)`,
                height: '4px',
                borderRadius: '9999px',
              }}
            />
            <span
              data-testid="track-duration"
              className="w-10 font-mono text-[11px] tabular-nums text-slate-400"
            >
              {formatTime(safeDuration)}
            </span>
          </div>
        </div>

        {/* Right Zone: Now Playing, Equalizer, Fullscreen (no volume bar) */}
        <div className="col-span-3 flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => onSelectView(activeView === 'player' ? 'home' : 'player')}
            aria-label="Toggle Now Playing view"
            aria-pressed={activeView === 'player'}
            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-[#38BDF8] ${
              activeView === 'player'
                ? 'bg-[#38BDF8]/15 text-[#38BDF8]'
                : 'text-slate-400 hover:bg-white/[0.05] hover:text-slate-100'
            }`}
          >
            <Disc3 className="h-4 w-4" aria-hidden="true" />
          </button>

          {!isFullscreen && (
            <button
              type="button"
              onClick={() => onSelectView(activeView === 'equalizer' ? 'home' : 'equalizer')}
              aria-label="Toggle Equalizer view"
              aria-pressed={activeView === 'equalizer'}
              className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-[#38BDF8] ${
                activeView === 'equalizer'
                  ? 'bg-[#38BDF8]/15 text-[#38BDF8]'
                  : 'text-slate-400 hover:bg-white/[0.05] hover:text-slate-100'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen cover view' : 'Open fullscreen cover view'}
            aria-pressed={isFullscreen}
            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-[#38BDF8] ${
              isFullscreen
                ? 'bg-[#38BDF8]/15 text-[#38BDF8]'
                : 'text-slate-400 hover:bg-white/[0.05] hover:text-slate-100'
            }`}
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </footer>
  );
};
