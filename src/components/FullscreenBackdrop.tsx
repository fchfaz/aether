import React, { useState } from 'react';

interface FullscreenBackdropProps {
  coverUrl: string | null;
  title: string;
  isFullscreen?: boolean;
  isMobileFullscreen?: boolean;
}

export const FullscreenBackdrop: React.FC<FullscreenBackdropProps> = ({
  coverUrl,
  title,
  isFullscreen = false,
  isMobileFullscreen = false,
}) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const hasValidCover = Boolean(coverUrl) && failedUrl !== coverUrl;

  const fadeMask =
    'radial-gradient(ellipse 78% 74% at 50% 47%, rgba(0,0,0,1) 32%, rgba(0,0,0,0.52) 68%, rgba(0,0,0,0) 100%)';

  // Cover art only renders in true fullscreen playback (desktop fullscreen or mobile player view).
  // All navbar menus (Home, Search, Library, Equalizer, and desktop docked player) use the deep immersive obsidian backdrop.
  const coverVisibilityClass = isFullscreen
    ? 'opacity-100'
    : isMobileFullscreen
      ? 'opacity-100 md:opacity-0 md:pointer-events-none'
      : 'opacity-0 pointer-events-none';

  return (
    <div
      aria-hidden="true"
      data-testid="fullscreen-cover-backdrop"
      data-cover-visible={isFullscreen || isMobileFullscreen ? 'true' : 'false'}
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#06070B]"
    >
      {/* Deep Immersive Futuristic Dark Canvas for Navbar Menus */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 85% 55% at 50% -8%, rgba(56, 189, 248, 0.085) 0%, rgba(15, 23, 42, 0.35) 45%, rgba(6, 7, 11, 0) 78%), radial-gradient(circle at 85% 88%, rgba(30, 58, 138, 0.12) 0%, rgba(6, 7, 11, 0) 58%), linear-gradient(180deg, #07090F 0%, #050609 55%, #040508 100%)',
        }}
      />

      {/* Fullscreen Music Cover Layer (only shown in fullscreen playback UI) */}
      <div
        className={`absolute inset-0 transition-all duration-500 ease-out ${coverVisibilityClass}`}
      >
        {hasValidCover && coverUrl ? (
          <img
            key={coverUrl}
            src={coverUrl}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setFailedUrl(coverUrl)}
            style={{
              WebkitMaskImage: fadeMask,
              maskImage: fadeMask,
            }}
            className={`h-full w-full object-cover object-center opacity-85 transition-transform duration-700 ease-out ${
              isFullscreen || isMobileFullscreen ? 'scale-[1.01]' : 'scale-105'
            }`}
          />
        ) : (
          <div
            aria-label={title}
            className="h-full w-full bg-[radial-gradient(ellipse_at_center,_rgba(56,189,248,0.16),_rgba(6,7,11,0.96)_72%)]"
          />
        )}

        {/* Subtle edge scrims so fullscreen controls remain crisp over bright cover art */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#06070B]/55 via-transparent to-[#06070B]/88" />
      </div>
    </div>
  );
};
