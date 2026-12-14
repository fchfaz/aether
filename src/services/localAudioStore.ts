import type { Playlist, Track } from '../types/music';

const DB_NAME = 'aether_audio_db';
const DB_VERSION = 1;
const STORE_TRACKS = 'local_tracks';
const STORE_STATE = 'player_state';

export interface StoredLocalTrack {
  track: Track;
  blob: Blob;
}

export interface PersistedPreferences {
  favorites: string[];
  playlists: Playlist[];
  recentTrackIds?: string[];
  eqGains: [number, number, number, number, number];
  activePresetId: string;
  volume: number;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_TRACKS)) {
        db.createObjectStore(STORE_TRACKS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_STATE)) {
        db.createObjectStore(STORE_STATE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveLocalTrack(track: Track, blob: Blob): Promise<void> {
  const mimeType = blob.type || 'audio/mpeg';
  const data = await blob.arrayBuffer();
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_TRACKS, 'readwrite');
    tx.objectStore(STORE_TRACKS).put({ id: track.id, track, data, mimeType });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getAllLocalTracks(): Promise<StoredLocalTrack[]> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_TRACKS, 'readonly');
      const req = tx.objectStore(STORE_TRACKS).getAll();
      req.onsuccess = () => {
        const items = (req.result || []) as Array<{
          id: string;
          track: Track;
          blob?: Blob;
          data?: ArrayBuffer;
          mimeType?: string;
        }>;
        const resolved: StoredLocalTrack[] = [];
        for (const item of items) {
          if (item.data instanceof ArrayBuffer) {
            resolved.push({
              track: item.track,
              blob: new Blob([item.data], { type: item.mimeType || 'audio/mpeg' }),
            });
          } else if (item.blob) {
            resolved.push({ track: item.track, blob: item.blob });
          }
        }
        resolve(resolved);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function deleteLocalTrack(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_TRACKS, 'readwrite');
    tx.objectStore(STORE_TRACKS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function savePreferences(prefs: PersistedPreferences): Promise<void> {
  try {
    localStorage.setItem('aether_prefs_v1', JSON.stringify(prefs));
  } catch {
    // Ignore storage quota issues
  }
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_STATE, 'readwrite');
      tx.objectStore(STORE_STATE).put(prefs, 'preferences');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Fallback to localStorage already succeeded
  }
}

export async function loadPreferences(): Promise<Partial<PersistedPreferences>> {
  try {
    const db = await openDB();
    const fromIdb = await new Promise<Partial<PersistedPreferences> | null>((resolve) => {
      const tx = db.transaction(STORE_STATE, 'readonly');
      const req = tx.objectStore(STORE_STATE).get('preferences');
      req.onsuccess = () => resolve((req.result as Partial<PersistedPreferences>) ?? null);
      req.onerror = () => resolve(null);
    });
    if (fromIdb) return fromIdb;
  } catch {
    // Fallback below
  }

  try {
    const raw = localStorage.getItem('aether_prefs_v1');
    if (raw) return JSON.parse(raw) as Partial<PersistedPreferences>;
  } catch {
    // Ignore malformed JSON
  }
  return {};
}
