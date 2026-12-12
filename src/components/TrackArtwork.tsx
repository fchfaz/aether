import React, { useState } from 'react';
import { Disc3 } from 'lucide-react';

interface TrackArtworkProps {
  coverUrl: string | null;
  title: string;
  size?: 'sm' | 'md' | 'lg';
  isPlaying?: boolean;
}

export const TrackArtwork: React.FC<TrackArtworkProps> = ({
  coverUrl,
  title,
  size = 'lg',
  isPlaying = false,
}) => {
  const [hasError, setHasError] = useState(false);

  const sizeClasses =
    size === 'sm'
      ? 'h-12 w-12 md:h-10 md:w-10 rounded'
      : size === 'md'
        ? 'h-14 w-14 rounded'
        : 'aspect-square w-full max-w-[340px] rounded-lg';

  if (!coverUrl || hasError) {
    return (
      <div
        className={`${sizeClasses} relative flex items-center justify-center overflow-hidden border border-white/10 bg-gradient-to-br from-[#161922] via-[#0F1117] to-[#090A0D] shrink-0`}
        aria-label={`${title} artwork`}
      >
        <div
          className={`flex items-center justify-center rounded-full border border-[#38BDF8]/30 ${
            size === 'sm' ? 'h-7 w-7' : size === 'md' ? 'h-10 w-10' : 'h-32 w-32'
          }`}
        >
          <Disc3
            className={`${
              size === 'sm' ? 'h-4 w-4' : size === 'md' ? 'h-5 w-5' : 'h-10 w-10'
            } text-[#38BDF8]/80 ${isPlaying ? 'animate-spin' : ''}`}
            style={{ animationDuration: '12s' }}
            aria-hidden="true"
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`${sizeClasses} relative overflow-hidden border border-white/10 bg-[#111319] shrink-0`}
    >
      <img
        src={coverUrl}
        alt={`${title} album cover`}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="h-full w-full object-cover"
      />
    </div>
  );
};
