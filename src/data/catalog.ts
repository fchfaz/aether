import type { EqualizerBand, EqualizerPreset } from '../types/music';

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
