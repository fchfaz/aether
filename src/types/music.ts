export type RepeatMode = 'off' | 'all' | 'one';

export type AppView = 'home' | 'search' | 'library' | 'player' | 'equalizer';

export type LibraryFilter = 'all' | 'favorites' | 'local';

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  year: number;
  duration: number;
  coverUrl: string | null;
  sourceType: 'local';
  audioFormat: string;
}

export interface Playlist {
  id: string;
  name: string;
  trackIds: string[];
  createdAt: number;
}

export interface EqualizerBand {
  frequency: number;
  label: string;
  gain: number;
}

export interface EqualizerPreset {
  id: string;
  name: string;
  gains: [number, number, number, number, number];
}
