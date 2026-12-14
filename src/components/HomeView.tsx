import React, { useState } from 'react';
import { Heart, Music, Pause, Play, Plus, Upload } from 'lucide-react';
import type { Playlist, Track } from '../types/music';
import { formatTime } from '../utils/playerLogic';
import { TrackArtwork } from './TrackArtwork';

interface HomeViewProps {
  recentTracks: Track[];
  newMusicTracks: Track[];
  currentTrackId: string | null;
  isPlaying: boolean;
  favoriteIds: Set<string>;
  playlists: Playlist[];
  onSelectTrack: (trackId: string) => void;
  onTogglePlay: () => void;
  onToggleFavorite: (trackId: string) => void;
  onAddToPlaylist: (playlistId: string, trackId: string) => void;
  onTriggerImport: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  recentTracks,
  newMusicTracks,
  currentTrackId,
  isPlaying,
  favoriteIds,
  playlists,
  onSelectTrack,
  onTogglePlay,
  onToggleFavorite,
  onAddToPlaylist,
  onTriggerImport,
}) => {
  const [playlistMenuTrackId, setPlaylistMenuTrackId] = useState<string | null>(null);

  return (
    <div className="space-y-8 pb-6">
      {/* Recent Playback: Grid Menu */}
      <section aria-label="Recent Playback">
        <div className="flex items-baseline justify-between">
          <h1 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-slate-50">
            Recent Playback
          </h1>
        </div>

        {recentTracks.length === 0 ? (
          <div className="mt-4 flex flex-col items-start justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#0E1016]/70 p-5 sm:flex-row sm:items-center sm:p-6 backdrop-blur-xl">
            <div className="flex items-center gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-[#38BDF8]">
                <Music className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-medium text-slate-100">
                  No music imported yet
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  Import MP3, WAV, FLAC, or M4A audio files for offline playback.
                </p>
              </div>
            </div>

            <label
              htmlFor="aether-audio-file-input"
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onTriggerImport();
                }
              }}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg bg-[#38BDF8] px-4 py-2 text-xs font-semibold text-[#090A0D] transition-colors hover:bg-[#7DD3FC] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>Import Audio</span>
            </label>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
            {recentTracks.map((track) => {
              const isCurrent = track.id === currentTrackId;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => {
                    if (isCurrent) {
                      onTogglePlay();
                    } else {
                      onSelectTrack(track.id);
                    }
                  }}
                  aria-label={
                    isCurrent && isPlaying
                      ? `Pause ${track.title}`
                      : `Play ${track.title} by ${track.artist}`
                  }
                  className={`group flex min-h-[64px] items-center gap-3 overflow-hidden rounded-xl border text-left transition-colors backdrop-blur-xl focus-visible:outline-2 focus-visible:outline-[#38BDF8] ${
                    isCurrent
                      ? 'border-[#38BDF8]/40 bg-[#38BDF8]/[0.14]'
                      : 'border-white/[0.08] bg-[#0E1016]/70 hover:bg-white/[0.1]'
                  }`}
                >
                  <div className="h-16 w-16 shrink-0 overflow-hidden bg-[#111319]">
                    {track.coverUrl ? (
                      <img
                        src={track.coverUrl}
                        alt={`${track.title} cover`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-[#151822]">
                        <Play className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 pr-2">
                    <p
                      className={`truncate text-sm font-medium ${
                        isCurrent ? 'text-[#38BDF8]' : 'text-slate-100'
                      }`}
                    >
                      {track.title}
                    </p>
                    <p className="truncate text-xs text-slate-400">
                      {track.artist}
                    </p>
                  </div>

                  <span
                    aria-hidden="true"
                    className={`mr-3 hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#38BDF8] text-[#090A0D] transition-opacity sm:flex ${
                      isCurrent && isPlaying
                        ? 'opacity-100'
                        : 'opacity-0 group-hover:opacity-100'
                    }`}
                  >
                    {isCurrent && isPlaying ? (
                      <Pause className="h-3.5 w-3.5 fill-current" />
                    ) : (
                      <Play className="h-3.5 w-3.5 translate-x-0.5 fill-current" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* New Music: List */}
      <section
        aria-label="New Music"
        className="rounded-2xl border border-white/[0.09] bg-[#0E1016]/72 p-5 sm:p-6 backdrop-blur-xl"
      >
        <div className="flex items-baseline justify-between">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-100">
              New Music
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Imported audio stored offline on this device
            </p>
          </div>
          <span className="text-xs text-slate-400 whitespace-nowrap shrink-0">
            {newMusicTracks.length}{' '}
            {newMusicTracks.length === 1 ? 'track' : 'tracks'}
          </span>
        </div>

        <div className="mt-4 divide-y divide-white/[0.06]">
          {newMusicTracks.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-slate-300">
                Your track list is empty
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Imported tracks will appear here and persist offline.
              </p>
            </div>
          ) : (
            newMusicTracks.map((track, index) => {
            const isCurrent = track.id === currentTrackId;
            const isFav = favoriteIds.has(track.id);
            const showMenu = playlistMenuTrackId === track.id;

            return (
              <div
                key={track.id}
                className={`relative flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors ${
                  isCurrent ? 'bg-[#38BDF8]/[0.08]' : 'hover:bg-white/[0.04]'
                }`}
              >
                <span className="hidden w-6 text-center font-mono text-xs tabular-nums text-slate-500 sm:inline-block">
                  {String(index + 1).padStart(2, '0')}
                </span>

                <button
                  type="button"
                  onClick={() => onSelectTrack(track.id)}
                  aria-label={`Play ${track.title} by ${track.artist}`}
                  className="flex min-h-[56px] min-w-0 flex-1 items-center gap-3 text-left rounded-md focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
                >
                  <TrackArtwork
                    coverUrl={track.coverUrl}
                    title={track.title}
                    size="sm"
                    isPlaying={isCurrent && isPlaying}
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate text-[15px] sm:text-base font-semibold ${
                        isCurrent ? 'text-[#38BDF8]' : 'text-slate-100'
                      }`}
                    >
                      {track.title}
                    </p>
                    <p className="truncate text-[13px] sm:text-sm text-slate-400">
                      {track.artist} · {track.album} · {track.genre}
                    </p>
                  </div>
                </button>

                <span className="hidden font-mono text-xs tabular-nums text-slate-400 sm:inline-block">
                  {formatTime(track.duration)}
                </span>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(track.id)}
                    aria-label={
                      isFav
                        ? `Remove ${track.title} from favorites`
                        : `Favorite ${track.title}`
                    }
                    aria-pressed={isFav}
                    className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-[#38BDF8] ${
                      isFav
                        ? 'text-[#38BDF8]'
                        : 'text-slate-400 hover:bg-white/[0.05] hover:text-slate-100'
                    }`}
                  >
                    <Heart
                      className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`}
                      aria-hidden="true"
                    />
                  </button>

                  {playlists.length > 0 && (
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() =>
                          setPlaylistMenuTrackId(showMenu ? null : track.id)
                        }
                        aria-label={`Add ${track.title} to playlist`}
                        aria-expanded={showMenu}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/[0.05] hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>

                      {showMenu && (
                        <div className="absolute right-0 top-11 z-30 w-44 rounded-xl border border-white/12 bg-[#161922] p-1.5 shadow-xl">
                          <p className="px-2.5 py-1 text-[11px] font-medium text-slate-400">
                            Add to playlist
                          </p>
                          {playlists.map((pl) => (
                            <button
                              key={pl.id}
                              type="button"
                              onClick={() => {
                                onAddToPlaylist(pl.id, track.id);
                                setPlaylistMenuTrackId(null);
                              }}
                              className="flex min-h-[38px] w-full items-center rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-200 hover:bg-white/[0.07] truncate"
                            >
                              {pl.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })
          )}
        </div>
      </section>
    </div>
  );
};
