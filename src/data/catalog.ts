import type { EqualizerBand, EqualizerPreset, Track } from '../types/music';

export const CURATED_TRACKS: Track[] = [
  {
    id: 'aether-monolith-echo',
    title: 'Monolith Echo',
    artist: 'Kaelen Voss',
    album: 'Quiet Structures',
    genre: 'Ambient',
    year: 2026,
    duration: 214,
    coverUrl: '/src/assets/images/cover_monolith_echo_1797092202049.jpg',
    sourceType: 'synth',
    audioFormat: '24-Bit Synth',
    synthProfile: {
      bpm: 76,
      rootHz: 110.0, // A2
      intervals: [0, 3, 7, 10, 14, 15],
      progression: [
        [0, 7, 10, 14],
        [-2, 5, 10, 14],
        [-4, 3, 7, 12],
        [-5, 2, 7, 10],
      ],
      timbre: 'monolith',
    },
  },
  {
    id: 'aether-titanium-drift',
    title: 'Titanium Drift',
    artist: 'Maren Lindqvist',
    album: 'Anodized',
    genre: 'Electronic',
    year: 2026,
    duration: 196,
    coverUrl: '/src/assets/images/cover_titanium_drift_1797092203377.jpg',
    sourceType: 'synth',
    audioFormat: '24-Bit Synth',
    synthProfile: {
      bpm: 92,
      rootHz: 130.81, // C3
      intervals: [0, 2, 7, 9, 12, 14],
      progression: [
        [0, 7, 12, 14],
        [-3, 4, 9, 12],
        [-5, 2, 7, 11],
        [-7, 0, 7, 9],
      ],
      timbre: 'titanium',
    },
  },
  {
    id: 'aether-glass-horizon',
    title: 'Glass Horizon',
    artist: 'Hana Kurosawa',
    album: 'Refractions',
    genre: 'Minimal',
    year: 2026,
    duration: 228,
    coverUrl: '/src/assets/images/cover_glass_horizon_1797092202411.jpg',
    sourceType: 'synth',
    audioFormat: '24-Bit Synth',
    synthProfile: {
      bpm: 84,
      rootHz: 146.83, // D3
      intervals: [0, 4, 7, 11, 14, 19],
      progression: [
        [0, 7, 11, 14],
        [-5, 2, 7, 11],
        [-3, 4, 7, 12],
        [-7, 0, 4, 11],
      ],
      timbre: 'prism',
    },
  },
  {
    id: 'aether-lunar-resonance',
    title: 'Lunar Resonance',
    artist: 'Sora Takahashi',
    album: 'Basalt Studies',
    genre: 'Deep Focus',
    year: 2026,
    duration: 242,
    coverUrl: '/src/assets/images/cover_lunar_resonance_1797092203247.jpg',
    sourceType: 'synth',
    audioFormat: '24-Bit Synth',
    synthProfile: {
      bpm: 68,
      rootHz: 98.0, // G2
      intervals: [0, 3, 7, 10, 12, 17],
      progression: [
        [0, 7, 10, 15],
        [-2, 5, 10, 14],
        [-5, 3, 7, 12],
        [-7, 2, 7, 10],
      ],
      timbre: 'lunar',
    },
  },
  {
    id: 'aether-kinetic-silence',
    title: 'Kinetic Silence',
    artist: 'Julien Moreau',
    album: 'Zero Mass',
    genre: 'IDM',
    year: 2026,
    duration: 184,
    coverUrl: '/src/assets/images/cover_kinetic_silence_1797092203324.jpg',
    sourceType: 'synth',
    audioFormat: '24-Bit Synth',
    synthProfile: {
      bpm: 108,
      rootHz: 164.81, // E3
      intervals: [0, 2, 3, 7, 10, 14],
      progression: [
        [0, 7, 10, 14],
        [-4, 3, 7, 11],
        [-2, 5, 9, 12],
        [-5, 2, 7, 10],
      ],
      timbre: 'kinetic',
    },
  },
  {
    id: 'aether-orbital-dawn',
    title: 'Orbital Dawn',
    artist: 'Elara Vance',
    album: 'Aphelion',
    genre: 'Space Ambient',
    year: 2026,
    duration: 256,
    coverUrl: '/src/assets/images/cover_orbital_dawn_1797092204098.jpg',
    sourceType: 'synth',
    audioFormat: '24-Bit Synth',
    synthProfile: {
      bpm: 72,
      rootHz: 123.47, // B2
      intervals: [0, 4, 7, 9, 14, 16],
      progression: [
        [0, 7, 11, 16],
        [-3, 4, 9, 14],
        [-5, 2, 7, 11],
        [-8, 0, 4, 9],
      ],
      timbre: 'orbital',
    },
  },
];

export const DEFAULT_EQ_BANDS: EqualizerBand[] = [
  { frequency: 60, label: '60 Hz', gain: 0 },
  { frequency: 230, label: '230 Hz', gain: 0 },
  { frequency: 910, label: '910 Hz', gain: 0 },
  { frequency: 3600, label: '3.6 kHz', gain: 0 },
  { frequency: 14000, label: '14 kHz', gain: 0 },
];

export const EQ_PRESETS: EqualizerPreset[] = [
  { id: 'flat', name: 'Flat Reference', gains: [0, 0, 0, 0, 0] },
  { id: 'sub-bass', name: 'Sub Bass', gains: [5.5, 3, 0, 1, 2] },
  { id: 'vocal', name: 'Vocal Clarity', gains: [-1.5, 0.5, 3.5, 4, 1.5] },
  { id: 'studio', name: 'Studio Bright', gains: [1.5, 0, 1.5, 3.5, 5] },
  { id: 'late-night', name: 'Late Night', gains: [3.5, 1.5, -1, 1.5, -2] },
];
