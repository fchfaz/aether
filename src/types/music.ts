export type RepeatMode = 'off' | 'all' | 'one';

export type AppView = 'home' | 'search' | 'library' | 'player' | 'equalizer';

export type LibraryFilter = 'all' | 'favorites' | 'local';

export type SynthTimbre =
  | 'monolith'
  | 'titanium'
  | 'prism'
  | 'lunar'
  | 'kinetic'
  | 'orbital';

export interface SynthProfile {
  bpm: number;
  rootHz: number;
  intervals: number[];
  progression: number[][];
  timbre: SynthTimbre;
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  year: number;
  duration: number;
  coverUrl: string | null;
  sourceType: 'synth' | 'local';
  audioFormat: string;
  synthProfile?: SynthProfile;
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
