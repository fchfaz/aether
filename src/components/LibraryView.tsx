import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  FolderOpen,
  Heart,
  ListMusic,
  Play,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { Playlist, Track } from '../types/music';
import { formatTime } from '../utils/playerLogic';
import { TrackArtwork } from './TrackArtwork';

type CollectionTab = 'all' | 'playlists' | 'liked' | 'local';

interface LibraryViewProps {
  tracks: Track[];
  playlists: Playlist[];
  favoriteIds: Set<string>;
  currentTrackId: string | null;
  isPlaying: boolean;
  selectedCollectionId: string | null;
  onSelectCollection: (id: string | null) => void;
  onSelectTrack: (trackId: string) => void;
  onToggleFavorite: (trackId: string) => void;
  onCreatePlaylist: (name: string) => void;
  onDeletePlaylist: (playlistId: string) => void;
  onAddToPlaylist: (playlistId: string, trackId: string) => void;
  onRemoveFromPlaylist: (playlistId: string, trackId: string) => void;
  onDeleteLocalTrack: (trackId: string) => void;
  onImportFiles: (files: FileList | File[] | null) => void;
  onTriggerImport: () => void;
}

const COLLECTION_TABS: Array<{ id: CollectionTab; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'playlists', label: 'Playlists' },
  { id: 'liked', label: 'Liked Songs' },
  { id: 'local', label: 'Local Files' },
];

export const LibraryView: React.FC<LibraryViewProps> = ({
  tracks,
  playlists,
  favoriteIds,
  currentTrackId,
  isPlaying,
  selectedCollectionId,
  onSelectCollection,
  onSelectTrack,
  onToggleFavorite,
  onCreatePlaylist,
  onDeletePlaylist,
  onAddToPlaylist,
  onRemoveFromPlaylist,
  onDeleteLocalTrack,
  onImportFiles,
  onTriggerImport,
}) => {
  const [activeTab, setActiveTab] = useState<CollectionTab>('all');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const trackMap = useMemo(() => new Map(tracks.map((t) => [t.id, t])), [tracks]);
  const likedTracks = useMemo(
    () => tracks.filter((t) => favoriteIds.has(t.id)),
    [tracks, favoriteIds]
  );
  const localTracks = useMemo(
    () => tracks.filter((t) => t.sourceType === 'local'),
    [tracks]
  );

  const selectedPlaylist = useMemo(
    () => playlists.find((p) => p.id === selectedCollectionId) ?? null,
    [playlists, selectedCollectionId]
  );

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPlaylistName.trim();
    if (!trimmed) {
      setFormError('Enter a playlist name.');
      return;
    }
    setFormError(null);
    onCreatePlaylist(trimmed);
    setNewPlaylistName('');
    setShowCreateForm(false);
  };

  // Detail View for Liked Songs, Local Files, or a Playlist
  if (selectedCollectionId) {
    const isLiked = selectedCollectionId === 'liked';
    const isLocal = selectedCollectionId === 'local';

    const detailTitle = isLiked
      ? 'Liked Songs'
      : isLocal
        ? 'Local Files'
        : selectedPlaylist?.name ?? 'Playlist';

    const detailTracks = isLiked
      ? likedTracks
      : isLocal
        ? localTracks
        : (selectedPlaylist?.trackIds ?? [])
            .map((id) => trackMap.get(id))
            .filter((t): t is Track => Boolean(t));

    const availableToAdd = selectedPlaylist
      ? tracks.filter((t) => !selectedPlaylist.trackIds.includes(t.id))
      : [];

    return (
      <section
        aria-label={detailTitle}
        className="rounded-2xl border border-white/[0.09] bg-[#0E1016]/75 p-5 sm:p-7 backdrop-blur-xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] pb-5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onSelectCollection(null)}
              aria-label="Back to Your Library"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-200 hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-semibold text-slate-50">
                {detailTitle}
              </h1>
              <p className="mt-0.5 text-xs text-slate-400">
                {detailTracks.length}{' '}
                {detailTracks.length === 1 ? 'track' : 'tracks'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isLocal && (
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
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-white/12 bg-white/[0.05] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.09] focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
              >
                <Upload className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
                <span>Add Local Audio</span>
              </label>
            )}

            {detailTracks.length > 0 && (
              <button
                type="button"
                onClick={() => onSelectTrack(detailTracks[0].id)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#38BDF8] px-4 py-2 text-xs font-semibold text-[#090A0D] transition-colors hover:bg-[#7DD3FC]"
              >
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>Play All</span>
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 divide-y divide-white/[0.06]">
          {detailTracks.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-slate-300">
                {isLocal
                  ? 'No local audio files imported yet'
                  : isLiked
                    ? 'No liked songs yet'
                    : 'This playlist is empty'}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {isLocal
                  ? 'Import MP3, WAV, FLAC, or M4A files to store them offline.'
                  : 'Heart any track or add tracks from your library.'}
              </p>
            </div>
          ) : (
            detailTracks.map((track) => {
              const isCurrent = track.id === currentTrackId;
              const isFav = favoriteIds.has(track.id);
              return (
                <div
                  key={track.id}
                  className={`flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors ${
                    isCurrent ? 'bg-[#38BDF8]/[0.08]' : 'hover:bg-white/[0.04]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectTrack(track.id)}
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

                  <button
                    type="button"
                    onClick={() => onToggleFavorite(track.id)}
                    aria-label={
                      isFav
                        ? `Remove ${track.title} from favorites`
                        : `Favorite ${track.title}`
                    }
                    className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg ${
                      isFav ? 'text-[#38BDF8]' : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    <Heart
                      className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`}
                      aria-hidden="true"
                    />
                  </button>

                  {selectedPlaylist && (
                    <button
                      type="button"
                      onClick={() =>
                        onRemoveFromPlaylist(selectedPlaylist.id, track.id)
                      }
                      aria-label={`Remove ${track.title} from ${selectedPlaylist.name}`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-400 hover:text-slate-100"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}

                  {isLocal && track.sourceType === 'local' && (
                    <button
                      type="button"
                      onClick={() => onDeleteLocalTrack(track.id)}
                      aria-label={`Delete local track ${track.title}`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-400 hover:bg-red-500/10 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>

        {selectedPlaylist && availableToAdd.length > 0 && (
          <div className="mt-6 border-t border-white/[0.07] pt-5">
            <p className="text-xs font-medium text-slate-400">
              Recommended to add to {selectedPlaylist.name}
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {availableToAdd.slice(0, 6).map((track) => (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => onAddToPlaylist(selectedPlaylist.id, track.id)}
                  className="flex min-h-[44px] items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-left text-xs text-slate-200 hover:border-[#38BDF8]/40 hover:bg-white/[0.07]"
                >
                  <span className="truncate">{track.title}</span>
                  <Plus className="h-3.5 w-3.5 text-[#38BDF8] shrink-0" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
    );
  }

  // Main Spotify Collection View
  return (
    <section
      aria-label="Your Library"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        onImportFiles(e.dataTransfer.files);
      }}
      className={`space-y-6 rounded-2xl border p-5 sm:p-7 backdrop-blur-xl transition-colors ${
        isDragging
          ? 'border-[#38BDF8] bg-[#131823]/85'
          : 'border-white/[0.09] bg-[#0E1016]/72'
      }`}
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-slate-50">
            Your Library
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCreateForm((s) => !s)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#38BDF8] px-3.5 py-2 text-xs font-semibold text-[#090A0D] transition-colors hover:bg-[#7DD3FC] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create Playlist</span>
          </button>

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
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-[#38BDF8]/40 hover:bg-white/[0.08] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
          >
            <Upload className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
            <span>Import Audio</span>
          </label>
        </div>
      </div>

      {/* Create Playlist Inline Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateSubmit}
          className="rounded-xl border border-white/10 bg-[#090A0D]/70 p-4"
        >
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={newPlaylistName}
              onChange={(e) => {
                setNewPlaylistName(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="Playlist name..."
              aria-label="New playlist name"
              className="min-h-[44px] flex-1 rounded-lg border border-white/12 bg-[#0E1016] px-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-[#38BDF8]/60 focus:outline-none"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="min-h-[44px] rounded-lg bg-[#38BDF8] px-4 py-2 text-xs font-semibold text-[#090A0D] hover:bg-[#7DD3FC]"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCreateForm(false);
                  setFormError(null);
                }}
                className="min-h-[44px] rounded-lg border border-white/10 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/[0.06]"
              >
                Cancel
              </button>
            </div>
          </div>
          {formError && (
            <p role="alert" className="mt-2 text-xs text-red-400">
              {formError}
            </p>
          )}
        </form>
      )}

      {/* Filter Tabs */}
      <div
        role="tablist"
        aria-label="Library collections"
        className="flex flex-wrap items-center gap-1.5"
      >
        {COLLECTION_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[38px] rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#38BDF8] ${
                active
                  ? 'border-[#38BDF8]/50 bg-[#38BDF8]/15 text-[#38BDF8]'
                  : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Collection Cards Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(activeTab === 'all' || activeTab === 'liked') && (
          <button
            type="button"
            onClick={() => onSelectCollection('liked')}
            className="flex min-h-[124px] flex-col justify-between rounded-xl border border-[#38BDF8]/30 bg-gradient-to-br from-[#16293D] via-[#0F1824] to-[#0B0E14] p-5 text-left transition-colors hover:border-[#38BDF8]/60 focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#38BDF8]/20 text-[#38BDF8]">
                <Heart className="h-5 w-5 fill-current" aria-hidden="true" />
              </span>
              <span className="text-xs font-mono tabular-nums text-slate-300">
                {likedTracks.length} songs
              </span>
            </div>
            <div>
              <p className="font-display text-lg font-semibold text-slate-50">
                Liked Songs
              </p>
              <p className="text-xs text-slate-300">
                Auto-curated favorites collection
              </p>
            </div>
          </button>
        )}

        {(activeTab === 'all' || activeTab === 'local') && (
          <button
            type="button"
            onClick={() => onSelectCollection('local')}
            className="flex min-h-[124px] flex-col justify-between rounded-xl border border-white/[0.09] bg-white/[0.04] p-5 text-left transition-colors hover:border-white/20 hover:bg-white/[0.07] focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/[0.07] text-[#38BDF8]">
                <FolderOpen className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-xs font-mono tabular-nums text-slate-400">
                {localTracks.length} files
              </span>
            </div>
            <div>
              <p className="font-display text-lg font-semibold text-slate-100">
                Local Files
              </p>
              <p className="text-xs text-slate-400">
                Imported MP3, WAV, FLAC &amp; M4A
              </p>
            </div>
          </button>
        )}

        {(activeTab === 'all' || activeTab === 'playlists') &&
          playlists.map((pl) => {
            const firstTrack = pl.trackIds
              .map((id) => trackMap.get(id))
              .find((t): t is Track => Boolean(t));

            return (
              <div
                key={pl.id}
                className="group relative flex min-h-[124px] flex-col justify-between rounded-xl border border-white/[0.09] bg-white/[0.04] p-5 transition-colors hover:border-white/20 hover:bg-white/[0.07]"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectCollection(pl.id)}
                    aria-label={`Open playlist ${pl.name}`}
                    className="flex min-h-[44px] items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-[#38BDF8] rounded-md"
                  >
                    {firstTrack?.coverUrl ? (
                      <img
                        src={firstTrack.coverUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="h-11 w-11 rounded-lg object-cover"
                      />
                    ) : (
                      <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-white/[0.07] text-slate-300">
                        <ListMusic className="h-5 w-5" aria-hidden="true" />
                      </span>
                    )}
                    <div>
                      <p className="font-display text-base font-semibold text-slate-100">
                        {pl.name}
                      </p>
                      <p className="text-xs text-slate-400">
                        Playlist · {pl.trackIds.length}{' '}
                        {pl.trackIds.length === 1 ? 'track' : 'tracks'}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeletePlaylist(pl.id)}
                    aria-label={`Delete playlist ${pl.name}`}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-500 hover:bg-red-500/10 hover:text-red-400 focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectCollection(pl.id)}
                  className="mt-3 text-left text-xs font-medium text-[#38BDF8] hover:underline"
                >
                  Open collection
                </button>
              </div>
            );
          })}
      </div>
    </section>
  );
};
