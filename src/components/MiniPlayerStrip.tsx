import React from 'react';
import { Disc3, Heart, Pause, Play } from 'lucide-react';
import { motion } from 'motion/react';
import type { Track } from '../types/music';

interface MiniPlayerStripProps {
  track: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  isFavorite: boolean;
  onTogglePlay: () => void;
  onToggleFavorite: (trackId: string) => void;
  onOpenPlayer: () => void;
}

export const MiniPlayerStrip: React.FC<MiniPlayerStripProps> = ({
  track,
  isPlaying,
  currentTime,
  duration,
  isFavorite,
  onTogglePlay,
  onToggleFavorite,
  onOpenPlayer,
}) => {
  if (!track) return null;

  const safeDuration = Math.max(1, duration || track.duration || 1);
  const progressPct = Math.min(100, Math.max(0, (currentTime / safeDuration) * 100));

  return (
    <motion.div
      aria-label="Minimized Playback"
      initial={{ opacity: 0, y: 20, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.96 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className="fixed bottom-[64px] left-2 right-2 z-30 overflow-hidden rounded-lg border border-white/[0.1] bg-[#121620]/95 shadow-xl backdrop-blur-xl md:hidden"
    >
      <div className="flex h-14 items-center justify-between gap-2 px-2">
        <button
          type="button"
          onClick={onOpenPlayer}
          aria-label={`Expand player for ${track.title}`}
          className="flex min-h-[48px] min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-[#38BDF8] rounded"
        >
          {track.coverUrl ? (
            <img
              src={track.coverUrl}
              alt={`${track.title} album cover`}
              referrerPolicy="no-referrer"
              className="h-10 w-10 shrink-0 rounded object-cover"
            />
          ) : (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-[#181C26]">
              <Disc3 className="h-5 w-5 text-[#38BDF8]" aria-hidden="true" />
            </span>
          )}

          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold text-slate-100">
              {track.title}
            </p>
            <p className="truncate text-xs text-slate-400">
              {track.artist}
            </p>
          </div>
        </button>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onToggleFavorite(track.id)}
            aria-label={
              isFavorite
                ? `Remove ${track.title} from favorites`
                : `Add ${track.title} to favorites`
            }
            aria-pressed={isFavorite}
            className={`inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-[#38BDF8] ${
              isFavorite ? 'text-[#38BDF8]' : 'text-slate-300'
            }`}
          >
            <Heart
              className={`h-5 w-5 ${isFavorite ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause current track' : 'Play current track'}
            className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg text-slate-100 transition-colors hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
          >
            {isPlaying ? (
              <Pause className="h-5 w-5 fill-current" aria-hidden="true" />
            ) : (
              <Play className="h-5 w-5 translate-x-0.5 fill-current" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Subtle progress line along bottom edge */}
      <div className="h-[2px] w-full bg-white/10">
        <div
          className="h-full bg-[#38BDF8] transition-[width] duration-150"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </motion.div>
  );
};
