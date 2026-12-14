import type { LibraryFilter, Playlist, RepeatMode, Track } from '../types/music';

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return '00:00';
  }
  const totalSeconds = Math.floor(seconds);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getNextTrackIndex(
  currentIndex: number,
  total: number,
  repeat: RepeatMode,
  shuffle: boolean,
  randomFn: () => number = Math.random
): number {
  if (total <= 0) return -1;
  if (repeat === 'one') return Math.max(0, Math.min(currentIndex, total - 1));

  if (shuffle && total > 1) {
    let next = Math.floor(randomFn() * total);
    if (next === currentIndex) {
      next = (currentIndex + 1) % total;
    }
    return next;
  }

  const nextIndex = currentIndex + 1;
  if (nextIndex >= total) {
    return repeat === 'all' ? 0 : -1;
  }
  return nextIndex;
}

export function getPrevTrackIndex(
  currentIndex: number,
  total: number,
  currentTime: number,
  repeat: RepeatMode
): { index: number; restartCurrent: boolean } {
  if (total <= 0) return { index: -1, restartCurrent: false };
  if (currentTime > 3) {
    return { index: currentIndex, restartCurrent: true };
  }
  if (currentIndex <= 0) {
    return repeat === 'all'
      ? { index: total - 1, restartCurrent: false }
      : { index: 0, restartCurrent: true };
  }
  return { index: currentIndex - 1, restartCurrent: false };
}

export function filterTracks(
  tracks: Track[],
  query: string,
  filter: LibraryFilter,
  favoriteIds: Set<string>
): Track[] {
  const normalized = query.trim().toLowerCase();

  return tracks.filter((track) => {
    if (filter === 'favorites' && !favoriteIds.has(track.id)) return false;
    if (filter === 'local' && track.sourceType !== 'local') return false;

    if (!normalized) return true;
    return (
      track.title.toLowerCase().includes(normalized) ||
      track.artist.toLowerCase().includes(normalized) ||
      track.album.toLowerCase().includes(normalized) ||
      track.genre.toLowerCase().includes(normalized)
    );
  });
}

export function clampEqGain(gainDb: number): number {
  if (!Number.isFinite(gainDb)) return 0;
  return Math.max(-12, Math.min(12, Math.round(gainDb * 2) / 2));
}

export function createPlaylistEntry(
  name: string,
  trackIds: string[] = [],
  id: string = `pl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  createdAt: number = Date.now()
): Playlist {
  const cleanName = name.trim() || 'Untitled Mix';
  return {
    id,
    name: cleanName,
    trackIds: Array.from(new Set(trackIds)),
    createdAt,
  };
}

export function addTrackToPlaylist(
  playlists: Playlist[],
  playlistId: string,
  trackId: string
): Playlist[] {
  return playlists.map((playlist) => {
    if (playlist.id !== playlistId) return playlist;
    if (playlist.trackIds.includes(trackId)) return playlist;
    return {
      ...playlist,
      trackIds: [...playlist.trackIds, trackId],
    };
  });
}

export function removeTrackFromPlaylist(
  playlists: Playlist[],
  playlistId: string,
  trackId: string
): Playlist[] {
  return playlists.map((playlist) => {
    if (playlist.id !== playlistId) return playlist;
    return {
      ...playlist,
      trackIds: playlist.trackIds.filter((id) => id !== trackId),
    };
  });
}

export function recordRecentTrack(
  recentIds: string[],
  trackId: string,
  limit = 6
): string[] {
  const filtered = recentIds.filter((id) => id !== trackId);
  return [trackId, ...filtered].slice(0, Math.max(1, limit));
}

export const AUDIO_FILE_INPUT_ACCEPT =
  '.mp3,.wav,.m4a,.aac,.flac,.ogg,.opus,.weba,.aiff,.caf,audio/mpeg,audio/mp3,audio/mp4,audio/x-m4a,audio/aac,audio/wav,audio/x-wav,audio/flac,audio/ogg,audio/*';

const AUDIO_EXTENSION_RE =
  /\.(mp3|wav|ogg|flac|m4a|aac|opus|weba|webm|mpeg|mpga|aif|aiff|caf)$/i;

export function isSupportedAudioFile(file: {
  name: string;
  type?: string;
}): boolean {
  const type = (file.type ?? '').toLowerCase();
  if (type.startsWith('audio/')) return true;
  // iPadOS / iOS Files app sometimes reports empty MIME, octet-stream, or video/mp4 for .m4a
  return AUDIO_EXTENSION_RE.test(file.name.trim());
}

export function inferAudioMimeType(file: {
  name: string;
  type?: string;
}): string {
  const rawType = (file.type ?? '').trim();
  if (rawType.startsWith('audio/')) return rawType;
  const ext = file.name.trim().split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'mp3':
    case 'mpeg':
    case 'mpga':
      return 'audio/mpeg';
    case 'm4a':
    case 'aac':
      return 'audio/mp4';
    case 'wav':
      return 'audio/wav';
    case 'flac':
      return 'audio/flac';
    case 'ogg':
    case 'opus':
      return 'audio/ogg';
    case 'weba':
    case 'webm':
      return 'audio/webm';
    case 'aif':
    case 'aiff':
      return 'audio/aiff';
    default:
      return rawType || 'audio/mpeg';
  }
}

/**
 * 0.05s silent PCM WAV data URI used to synchronously unlock HTMLAudioElement
 * within a user-gesture call stack on strict mobile browsers (iOS Safari)
 * before async IndexedDB reads complete.
 */
export const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAAAAAAA';

export function isEqFlat(gains: readonly number[]): boolean {
  return gains.every((g) => Math.abs(g) < 0.05);
}

export function filterValidTrackIds(
  ids: readonly string[],
  validTrackIds: ReadonlySet<string>
): string[] {
  return ids.filter((id) => validTrackIds.has(id));
}
