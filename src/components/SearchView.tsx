import React, { useMemo, useState } from 'react';
import { ArrowLeft, Heart, Plus, Search, Upload, X } from 'lucide-react';
import type { Playlist, Track } from '../types/music';
import { filterTracks, formatTime } from '../utils/playerLogic';
import { TrackArtwork } from './TrackArtwork';

interface SearchViewProps {
  tracks: Track[];
  playlists: Playlist[];
  currentTrackId: string | null;
  isPlaying: boolean;
  favoriteIds: Set<string>;
  onSelectTrack: (trackId: string) => void;
  onToggleFavorite: (trackId: string) => void;
  onAddToPlaylist: (playlistId: string, trackId: string) => void;
  onOpenLibraryCollection: (collectionId: string) => void;
  onTriggerImport: () => void;
}

interface BrowseCategory {
  id: string;
  label: string;
  query: string;
  accentClass: string;
  coverUrl: string | null;
}

const CATEGORY_ACCENTS = [
  'from-[#1B2B3A] to-[#0D131C]',
  'from-[#1F2532] to-[#0E1118]',
  'from-[#17282E] to-[#0B1216]',
  'from-[#1A202C] to-[#0B0E14]',
  'from-[#23202E] to-[#0F0E15]',
  'from-[#132535] to-[#090F17]',
];

export const SearchView: React.FC<SearchViewProps> = ({
  tracks,
  playlists,
  currentTrackId,
  isPlaying,
  favoriteIds,
  onSelectTrack,
  onToggleFavorite,
  onAddToPlaylist,
  onOpenLibraryCollection,
  onTriggerImport,
}) => {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<BrowseCategory | null>(null);
  const [playlistMenuTrackId, setPlaylistMenuTrackId] = useState<string | null>(null);

  const categories: BrowseCategory[] = useMemo(() => {
    const byGenre = new Map<string, Track>();
    for (const track of tracks) {
      const label = track.genre.trim() || 'Local Audio';
      if (!byGenre.has(label)) {
        byGenre.set(label, track);
      }
    }
    return Array.from(byGenre.entries()).map(([label, sample], index) => ({
      id: `genre-${index}-${label.toLowerCase()}`,
      label,
      query: label,
      accentClass: CATEGORY_ACCENTS[index % CATEGORY_ACCENTS.length],
      coverUrl: sample.coverUrl,
    }));
  }, [tracks]);

  const effectiveQuery = activeCategory ? activeCategory.query : query;
  const isSearching = effectiveQuery.trim().length > 0;

  const matchedTracks = useMemo(
    () =>
      isSearching
        ? filterTracks(tracks, effectiveQuery, 'all', favoriteIds)
        : [],
    [tracks, effectiveQuery, isSearching, favoriteIds]
  );

  const matchedPlaylists = useMemo(() => {
    const q = effectiveQuery.trim().toLowerCase();
    if (!q) return [];
    return playlists.filter((pl) => pl.name.toLowerCase().includes(q));
  }, [playlists, effectiveQuery]);

  return (
    <div className="space-y-6 pb-6">
      {/* Search Bar */}
      <section aria-label="Search Music">
        <h1 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-slate-50">
          Search
        </h1>

        <div className="relative mt-4">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setActiveCategory(null);
              setQuery(e.target.value);
            }}
            placeholder="What do you want to listen to?"
            aria-label="What do you want to listen to?"
            className="h-12 w-full rounded-full border border-white/12 bg-[#0E1016]/80 pl-12 pr-12 text-sm sm:text-base text-slate-100 placeholder:text-slate-400 backdrop-blur-xl focus:border-[#38BDF8]/70 focus:outline-none"
          />
          {(query || activeCategory) && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setActiveCategory(null);
              }}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-slate-400 hover:text-slate-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </section>

      {!isSearching ? (
        /* Browse Categories Grid */
        <section aria-label="Browse All">
          <h2 className="font-display text-base sm:text-lg font-semibold text-slate-200">
            Browse all
          </h2>

          {categories.length === 0 ? (
            <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border border-white/[0.09] bg-[#0E1016]/72 px-6 py-12 text-center backdrop-blur-xl">
              <p className="text-sm font-medium text-slate-200">
                No audio tracks to search yet
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-400">
                Import MP3, WAV, FLAC, or M4A files to browse and search your offline library.
              </p>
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
                className="mt-5 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg bg-[#38BDF8] px-4 py-2 text-xs font-semibold text-[#090A0D] transition-colors hover:bg-[#7DD3FC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>Import Audio</span>
              </label>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`group relative flex h-28 sm:h-32 overflow-hidden rounded-xl border border-white/[0.09] bg-gradient-to-br ${cat.accentClass} p-4 text-left transition-transform duration-150 hover:scale-[1.01] hover:border-[#38BDF8]/40 focus-visible:outline-2 focus-visible:outline-[#38BDF8]`}
                >
                  <span className="relative z-10 font-display text-base sm:text-lg font-semibold text-slate-100">
                    {cat.label}
                  </span>

                  {cat.coverUrl && (
                    <img
                      src={cat.coverUrl}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      className="pointer-events-none absolute -bottom-3 -right-3 h-20 w-20 rotate-[18deg] rounded-lg object-cover opacity-80 shadow-lg transition-transform duration-200 group-hover:rotate-[12deg] group-hover:scale-105"
                    />
                  )}
                </button>
              ))}
            </div>
          )}
        </section>
      ) : (
        /* Search Results */
        <section
          aria-label="Search Results"
          className="rounded-2xl border border-white/[0.09] bg-[#0E1016]/75 p-5 sm:p-6 backdrop-blur-xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-4">
            <div className="flex items-center gap-2">
              {activeCategory && (
                <button
                  type="button"
                  onClick={() => setActiveCategory(null)}
                  aria-label="Back to browse categories"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-300 hover:bg-white/[0.06] hover:text-white"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-100">
                  {activeCategory ? activeCategory.label : 'Search Results'}
                </h2>
                <p className="text-xs text-slate-400">
                  {matchedTracks.length}{' '}
                  {matchedTracks.length === 1 ? 'track' : 'tracks'} found
                </p>
              </div>
            </div>
          </div>

          {matchedPlaylists.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-medium text-slate-400">Playlists</p>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {matchedPlaylists.map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => onOpenLibraryCollection(pl.id)}
                    className="flex min-h-[52px] items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 py-2 text-left hover:bg-white/[0.08]"
                  >
                    <span className="truncate text-sm font-medium text-slate-100">
                      {pl.name}
                    </span>
                    <span className="text-xs text-slate-400 shrink-0">
                      {pl.trackIds.length} tracks
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-4 divide-y divide-white/[0.06]">
            {matchedTracks.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-sm font-medium text-slate-300">
                  No results for &ldquo;{effectiveQuery}&rdquo;
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Check the spelling or browse another genre above.
                </p>
              </div>
            ) : (
              matchedTracks.map((track) => {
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
                          {track.artist} · {track.genre}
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
      )}
    </div>
  );
};
