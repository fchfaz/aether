import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AUDIO_FILE_INPUT_ACCEPT,
  SILENT_WAV_DATA_URI,
  addTrackToPlaylist,
  clampEqGain,
  createPlaylistEntry,
  filterTracks,
  filterValidTrackIds,
  formatTime,
  getNextTrackIndex,
  getPrevTrackIndex,
  inferAudioMimeType,
  isEqFlat,
  isSupportedAudioFile,
  recordRecentTrack,
  removeTrackFromPlaylist,
} from './playerLogic';
import type { Playlist, Track } from '../types/music';

const sampleTracks: Track[] = [
  {
    id: 't1',
    title: 'Night Drive',
    artist: 'Local Archive',
    album: 'Device Storage',
    genre: 'Ambient',
    year: 2026,
    duration: 210,
    coverUrl: null,
    sourceType: 'local',
    audioFormat: 'MP3',
  },
  {
    id: 't2',
    title: 'Lunar Resonance',
    artist: 'Local Archive',
    album: 'Device Storage',
    genre: 'Minimal',
    year: 2026,
    duration: 185,
    coverUrl: null,
    sourceType: 'local',
    audioFormat: 'WAV',
  },
  {
    id: 't3',
    title: 'Field Recording 04',
    artist: 'Local Archive',
    album: 'Imports',
    genre: 'Electronic',
    year: 2026,
    duration: 140,
    coverUrl: null,
    sourceType: 'local',
    audioFormat: 'FLAC',
  },
];

test('formatTime formats valid, zero, and invalid inputs cleanly', () => {
  assert.equal(formatTime(0), '00:00');
  assert.equal(formatTime(65), '01:05');
  assert.equal(formatTime(210.9), '03:30');
  assert.equal(formatTime(-5), '00:00');
  assert.equal(formatTime(Number.NaN), '00:00');
});

test('getNextTrackIndex handles repeat off, all, one, and shuffle', () => {
  assert.equal(getNextTrackIndex(0, 3, 'off', false), 1);
  assert.equal(getNextTrackIndex(2, 3, 'off', false), -1);
  assert.equal(getNextTrackIndex(2, 3, 'all', false), 0);
  assert.equal(getNextTrackIndex(1, 3, 'one', false), 1);
  // Shuffle avoids repeating current index when total > 1
  assert.equal(getNextTrackIndex(1, 3, 'off', true, () => 0.4), 2);
  assert.equal(getNextTrackIndex(0, 1, 'off', true, () => 0.1), -1);
});

test('getPrevTrackIndex restarts after 3s or navigates backward', () => {
  assert.deepEqual(getPrevTrackIndex(1, 3, 5.2, 'off'), {
    index: 1,
    restartCurrent: true,
  });
  assert.deepEqual(getPrevTrackIndex(1, 3, 1.5, 'off'), {
    index: 0,
    restartCurrent: false,
  });
  assert.deepEqual(getPrevTrackIndex(0, 3, 1.0, 'all'), {
    index: 2,
    restartCurrent: false,
  });
  assert.deepEqual(getPrevTrackIndex(0, 3, 1.0, 'off'), {
    index: 0,
    restartCurrent: true,
  });
});

test('filterTracks filters by query, favorites, and local source', () => {
  const favorites = new Set(['t2']);
  assert.equal(filterTracks(sampleTracks, '', 'all', favorites).length, 3);
  assert.deepEqual(
    filterTracks(sampleTracks, 'lunar', 'all', favorites).map((t) => t.id),
    ['t2']
  );
  assert.deepEqual(
    filterTracks(sampleTracks, '', 'favorites', favorites).map((t) => t.id),
    ['t2']
  );
  assert.deepEqual(
    filterTracks(sampleTracks, '', 'local', favorites).map((t) => t.id),
    ['t1', 't2', 't3']
  );
});

test('filterValidTrackIds removes stale or deleted track IDs', () => {
  const valid = new Set(['local-1', 'local-2']);
  assert.deepEqual(
    filterValidTrackIds(['aether-monolith-echo', 'local-1', 'deleted', 'local-2'], valid),
    ['local-1', 'local-2']
  );
});

test('clampEqGain clamps and rounds to 0.5 dB steps', () => {
  assert.equal(clampEqGain(18), 12);
  assert.equal(clampEqGain(-20), -12);
  assert.equal(clampEqGain(3.3), 3.5);
  assert.equal(clampEqGain(Number.NaN), 0);
});

test('playlist helpers add, deduplicate, and remove tracks', () => {
  const initial: Playlist[] = [createPlaylistEntry('Focus', ['t1'], 'pl-1', 100)];
  const added = addTrackToPlaylist(initial, 'pl-1', 't2');
  assert.deepEqual(added[0].trackIds, ['t1', 't2']);

  const deduped = addTrackToPlaylist(added, 'pl-1', 't2');
  assert.deepEqual(deduped[0].trackIds, ['t1', 't2']);

  const removed = removeTrackFromPlaylist(deduped, 'pl-1', 't1');
  assert.deepEqual(removed[0].trackIds, ['t2']);
});

test('recordRecentTrack prepends track, deduplicates, and caps length', () => {
  const initial = ['t1', 't2', 't3'];
  assert.deepEqual(recordRecentTrack(initial, 't2', 6), ['t2', 't1', 't3']);
  assert.deepEqual(recordRecentTrack(['t1', 't2', 't3'], 't4', 3), ['t4', 't1', 't2']);
});

test('isEqFlat detects flat vs customized EQ bands', () => {
  assert.equal(isEqFlat([0, 0, 0, 0, 0]), true);
  assert.equal(isEqFlat([0, 0, 0.01, 0, 0]), true);
  assert.equal(isEqFlat([3.5, 0, 0, 0, 0]), false);
});

test('SILENT_WAV_DATA_URI decodes to valid RIFF WAVE header', () => {
  const base64 = SILENT_WAV_DATA_URI.replace('data:audio/wav;base64,', '');
  const bytes = Buffer.from(base64, 'base64');
  assert.equal(bytes.subarray(0, 4).toString('ascii'), 'RIFF');
  assert.equal(bytes.subarray(8, 12).toString('ascii'), 'WAVE');
});

test('isSupportedAudioFile accepts iPadOS MP3s with empty or generic MIME types', () => {
  assert.equal(isSupportedAudioFile({ name: 'track.mp3', type: '' }), true);
  assert.equal(isSupportedAudioFile({ name: 'SONG.MP3', type: 'application/octet-stream' }), true);
  assert.equal(isSupportedAudioFile({ name: 'voice.m4a', type: 'video/mp4' }), true);
  assert.equal(isSupportedAudioFile({ name: 'audio-no-ext', type: 'audio/mpeg' }), true);
  assert.equal(isSupportedAudioFile({ name: 'notes.pdf', type: 'application/pdf' }), false);
  assert.equal(AUDIO_FILE_INPUT_ACCEPT.includes('.mp3'), true);
  assert.equal(AUDIO_FILE_INPUT_ACCEPT.includes('audio/mpeg'), true);
});

test('inferAudioMimeType resolves fallback MIME types for iPadOS files', () => {
  assert.equal(inferAudioMimeType({ name: 'demo.mp3', type: '' }), 'audio/mpeg');
  assert.equal(inferAudioMimeType({ name: 'demo.m4a', type: 'video/mp4' }), 'audio/mp4');
  assert.equal(inferAudioMimeType({ name: 'demo.wav', type: 'audio/wav' }), 'audio/wav');
});
