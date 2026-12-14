import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Minimize2 } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { EqualizerView } from './components/EqualizerView';
import { FullscreenBackdrop } from './components/FullscreenBackdrop';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { LibraryView } from './components/LibraryView';
import { MiniPlayerStrip } from './components/MiniPlayerStrip';
import { MobileBottomNav } from './components/MobileBottomNav';
import { NowPlayingStage } from './components/NowPlayingStage';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SearchView } from './components/SearchView';
import { SpotifyPlayerBar } from './components/SpotifyPlayerBar';
import { TrackArtwork } from './components/TrackArtwork';
import { EQ_PRESETS } from './data/catalog';
import { AetherAudioEngine } from './services/audioEngine';
import {
  deleteLocalTrack,
  getAllLocalTracks,
  loadPreferences,
  saveLocalTrack,
  savePreferences,
} from './services/localAudioStore';
import type {
  AppView,
  Playlist,
  RepeatMode,
  Track,
} from './types/music';
import {
  AUDIO_FILE_INPUT_ACCEPT,
  addTrackToPlaylist,
  clampEqGain,
  createPlaylistEntry,
  filterValidTrackIds,
  getNextTrackIndex,
  getPrevTrackIndex,
  inferAudioMimeType,
  isSupportedAudioFile,
  recordRecentTrack,
  removeTrackFromPlaylist,
} from './utils/playerLogic';

function readAudioDuration(blob: Blob): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const probe = new Audio();
    probe.preload = 'metadata';
    let settled = false;

    const finish = (seconds: number) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timerId);
      probe.onloadedmetadata = null;
      probe.onerror = null;
      probe.removeAttribute('src');
      URL.revokeObjectURL(url);
      resolve(Math.max(1, seconds));
    };

    const timerId = window.setTimeout(() => finish(180), 1200);

    probe.onloadedmetadata = () => {
      const dur = Number.isFinite(probe.duration) ? Math.round(probe.duration) : 180;
      finish(dur);
    };
    probe.onerror = () => finish(180);
    probe.src = url;
  });
}

export default function App() {
  const engineRef = useRef<AetherAudioEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new AetherAudioEngine();
  }
  const engine = engineRef.current;

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [activeView, setActiveView] = useState<AppView>('home');
  const [previousView, setPreviousView] = useState<AppView>('home');
  const [localTracks, setLocalTracks] = useState<Track[]>([]);
  const [currentTrackId, setCurrentTrackId] = useState<string | null>(null);
  const [recentTrackIds, setRecentTrackIds] = useState<string[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('all');

  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(() => new Set());
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(null);

  const [eqGains, setEqGains] = useState<[number, number, number, number, number]>([
    0, 0, 0, 0, 0,
  ]);
  const [activePresetId, setActivePresetId] = useState('flat');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const allTracks = localTracks;

  const currentTrack = useMemo(
    () => allTracks.find((t) => t.id === currentTrackId) ?? allTracks[0] ?? null,
    [allTracks, currentTrackId]
  );

  const recentTracks = useMemo(() => {
    const trackMap = new Map(allTracks.map((t) => [t.id, t]));
    const resolved = recentTrackIds
      .map((id) => trackMap.get(id))
      .filter((t): t is Track => Boolean(t));
    if (resolved.length > 0) return resolved.slice(0, 6);
    return allTracks.slice(0, 6);
  }, [allTracks, recentTrackIds]);

  const upNextTracks = useMemo(() => {
    if (allTracks.length <= 1) return [];
    const currentIdx = allTracks.findIndex((t) => t.id === currentTrack?.id);
    const startIdx = currentIdx === -1 ? 0 : currentIdx;
    const result: Track[] = [];
    const count = Math.min(3, allTracks.length - 1);
    for (let offset = 1; offset <= count; offset++) {
      result.push(allTracks[(startIdx + offset) % allTracks.length]);
    }
    return result;
  }, [allTracks, currentTrack]);

  // Refs for callbacks inside audioEngine events
  const stateRef = useRef({
    allTracks,
    currentTrackId,
    repeat,
    shuffle,
    currentTime,
  });
  useEffect(() => {
    stateRef.current = {
      allTracks,
      currentTrackId,
      repeat,
      shuffle,
      currentTime,
    };
  }, [allTracks, currentTrackId, repeat, shuffle, currentTime]);

  const playTrackById = useCallback(
    async (trackId: string, autoPlay = true) => {
      const target = stateRef.current.allTracks.find((t) => t.id === trackId);
      if (!target) return;
      setCurrentTrackId(target.id);
      setRecentTrackIds((prev) => recordRecentTrack(prev, target.id, 6));
      setCurrentTime(0);
      setDuration(target.duration);
      setIsPlaying(autoPlay);
      await engine.loadTrack(target, autoPlay);
    },
    [engine]
  );

  const handleNext = useCallback(() => {
    const { allTracks: tracksList, currentTrackId: activeId, repeat: rep, shuffle: shuf } =
      stateRef.current;
    const currentIdx = tracksList.findIndex((t) => t.id === activeId);
    const nextIdx = getNextTrackIndex(currentIdx, tracksList.length, rep, shuf);
    if (nextIdx === -1) {
      engine.pause();
      setIsPlaying(false);
      return;
    }
    void playTrackById(tracksList[nextIdx].id, true);
  }, [engine, playTrackById]);

  const handlePrev = useCallback(() => {
    const {
      allTracks: tracksList,
      currentTrackId: activeId,
      repeat: rep,
      currentTime: elapsed,
    } = stateRef.current;
    const currentIdx = tracksList.findIndex((t) => t.id === activeId);
    const { index, restartCurrent } = getPrevTrackIndex(
      currentIdx,
      tracksList.length,
      elapsed,
      rep
    );
    if (index === -1) return;
    if (restartCurrent) {
      engine.seek(0);
      setCurrentTime(0);
    } else {
      void playTrackById(tracksList[index].id, true);
    }
  }, [engine, playTrackById]);

  // Initialize audio engine & load IndexedDB state
  useEffect(() => {
    let mounted = true;

    engine.setCallbacks({
      onTimeUpdate: (time, dur) => {
        if (!mounted) return;
        setCurrentTime(time);
        setDuration(dur);
      },
      onEnded: () => {
        if (!mounted) return;
        handleNext();
      },
      onPlayStateChange: (playing) => {
        if (!mounted) return;
        setIsPlaying(playing);
      },
      onNextTrack: () => {
        if (!mounted) return;
        handleNext();
      },
      onPrevTrack: () => {
        if (!mounted) return;
        handlePrev();
      },
    });

    const bootstrap = async () => {
      const [storedLocals, prefs] = await Promise.all([
        getAllLocalTracks(),
        loadPreferences(),
      ]);

      if (!mounted) return;

      const loadedTracks = storedLocals.map((item) => item.track);
      const validIds = new Set(loadedTracks.map((t) => t.id));

      if (storedLocals.length > 0) {
        storedLocals.forEach(({ track, blob }) => {
          engine.registerLocalBlob(track.id, blob);
        });
        setLocalTracks(loadedTracks);
      }

      if (prefs.favorites) {
        setFavoriteIds(new Set(filterValidTrackIds(prefs.favorites, validIds)));
      }
      if (prefs.playlists && prefs.playlists.length > 0) {
        const cleanedPlaylists = prefs.playlists
          .map((pl) => ({
            ...pl,
            trackIds: filterValidTrackIds(pl.trackIds, validIds),
          }))
          .filter((pl) => !(pl.id === 'pl-deep-orbit' && pl.trackIds.length === 0));
        setPlaylists(cleanedPlaylists);
      }

      const validRecents = prefs.recentTrackIds
        ? filterValidTrackIds(prefs.recentTrackIds, validIds)
        : [];
      setRecentTrackIds(validRecents);

      if (prefs.eqGains && prefs.eqGains.length === 5) {
        setEqGains(prefs.eqGains);
        engine.setAllEqGains(prefs.eqGains);
      }
      if (prefs.activePresetId) {
        setActivePresetId(prefs.activePresetId);
      }

      engine.setVolume(0.78);
      if (loadedTracks.length > 0 && !engine.hasTrackLoaded()) {
        const initialTrack =
          loadedTracks.find((t) => t.id === validRecents[0]) ?? loadedTracks[0];
        setCurrentTrackId(initialTrack.id);
        setDuration(initialTrack.duration);
        await engine.loadTrack(initialTrack, false);
      }
      setHydrated(true);
    };

    void bootstrap();

    return () => {
      mounted = false;
      engine.dispose();
    };
  }, [engine, handleNext, handlePrev]);

  // Persist user preferences cleanly
  useEffect(() => {
    if (!hydrated) return;
    void savePreferences({
      favorites: Array.from(favoriteIds),
      playlists,
      recentTrackIds,
      eqGains,
      activePresetId,
      volume: 0.78,
    });
  }, [hydrated, favoriteIds, playlists, recentTrackIds, eqGains, activePresetId]);

  const handleTogglePlay = useCallback(async () => {
    if (!currentTrack) return;
    if (isPlaying) {
      engine.pause();
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
      if (!engine.hasTrackLoaded(currentTrack.id)) {
        await engine.loadTrack(currentTrack, true);
      } else {
        await engine.play();
      }
    }
  }, [currentTrack, engine, isPlaying]);

  // Global keyboard shortcuts (Spacebar play/pause, Left/Right seek, Escape exits fullscreen)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.code === 'Space') {
        e.preventDefault();
        void handleTogglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        engine.seek(stateRef.current.currentTime + 5);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        engine.seek(Math.max(0, stateRef.current.currentTime - 5));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [engine, handleTogglePlay, isFullscreen]);

  const handleSeek = (seconds: number) => {
    engine.seek(seconds);
    setCurrentTime(seconds);
  };

  const handleCycleRepeat = () => {
    setRepeat((prev) =>
      prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'
    );
  };

  const handleToggleFavorite = (trackId: string) => {
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (next.has(trackId)) next.delete(trackId);
      else next.add(trackId);
      return next;
    });
  };

  const handleImportFiles = async (files: FileList | File[] | null) => {
    const pickedFiles = files ? Array.from(files) : [];
    if (pickedFiles.length === 0) return;
    const imported: Track[] = [];

    for (const file of pickedFiles) {
      if (!isSupportedAudioFile(file)) {
        continue;
      }

      const mimeType = inferAudioMimeType(file);
      let standaloneBlob: Blob = file;
      try {
        const buffer = await file.arrayBuffer();
        standaloneBlob = new Blob([buffer], { type: mimeType });
      } catch {
        // Fallback to raw File reference if arrayBuffer() is unavailable
      }

      const trackDuration = await readAudioDuration(standaloneBlob);
      const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
      const ext = file.name.split('.').pop()?.toUpperCase() || 'AUDIO';

      const track: Track = {
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: cleanName || 'Imported Track',
        artist: 'Local Archive',
        album: 'Device Storage',
        genre: 'Local Audio',
        year: new Date().getFullYear(),
        duration: trackDuration,
        coverUrl: null,
        sourceType: 'local',
        audioFormat: ext,
      };

      engine.registerLocalBlob(track.id, standaloneBlob);
      try {
        await saveLocalTrack(track, standaloneBlob);
      } catch {
        // Continue in-memory playback even if IndexedDB storage quota/private mode blocks persistence
      }
      imported.push(track);
    }

    if (imported.length > 0) {
      setLocalTracks((prev) => [...imported, ...prev]);
      setCurrentTrackId(imported[0].id);
      setRecentTrackIds((prev) => recordRecentTrack(prev, imported[0].id, 6));
      setDuration(imported[0].duration);
      setCurrentTime(0);
      setIsPlaying(true);
      await engine.loadTrack(imported[0], true);
    }
  };

  const handleDeleteLocalTrack = async (trackId: string) => {
    try {
      await deleteLocalTrack(trackId);
    } catch {
      // Ignore IndexedDB delete error if already missing
    }
    engine.revokeLocalBlob(trackId);
    const remaining = localTracks.filter((t) => t.id !== trackId);
    setLocalTracks(remaining);
    setRecentTrackIds((prev) => prev.filter((id) => id !== trackId));
    setFavoriteIds((prev) => {
      if (!prev.has(trackId)) return prev;
      const next = new Set(prev);
      next.delete(trackId);
      return next;
    });
    setPlaylists((prev) =>
      prev.map((pl) => ({
        ...pl,
        trackIds: pl.trackIds.filter((id) => id !== trackId),
      }))
    );

    if (currentTrackId === trackId) {
      if (remaining.length > 0) {
        const nextTrack = remaining[0];
        setCurrentTrackId(nextTrack.id);
        setCurrentTime(0);
        setDuration(nextTrack.duration);
        setIsPlaying(false);
        await engine.loadTrack(nextTrack, false);
      } else {
        engine.unloadTrack();
        setCurrentTrackId(null);
        setCurrentTime(0);
        setDuration(0);
        setIsPlaying(false);
        setIsFullscreen(false);
      }
    }
  };

  const handleEqBandChange = (bandIndex: number, gainDb: number) => {
    const clamped = clampEqGain(gainDb);
    setEqGains((prev) => {
      const next = [...prev] as [number, number, number, number, number];
      next[bandIndex] = clamped;
      return next;
    });
    setActivePresetId('custom');
    engine.setEqGain(bandIndex, clamped);
  };

  const handleSelectEqPreset = (presetId: string) => {
    const preset = EQ_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const nextGains = [...preset.gains] as [number, number, number, number, number];
    setEqGains(nextGains);
    setActivePresetId(preset.id);
    engine.setAllEqGains(nextGains);
  };

  const isMobileFullscreenPlayer = activeView === 'player';

  return (
    <MotionConfig reducedMotion="user">
    <div
      className="relative min-h-screen md:h-screen md:overflow-hidden bg-[#090A0D] text-slate-100 flex flex-col"
      data-playing={isPlaying ? 'true' : 'false'}
      data-fullscreen={isFullscreen ? 'true' : 'false'}
    >
      <FullscreenBackdrop
        coverUrl={currentTrack?.coverUrl ?? null}
        title={currentTrack?.title ?? 'Aether'}
        isFullscreen={isFullscreen}
        isMobileFullscreen={isMobileFullscreenPlayer}
      />

      {!isFullscreen && activeView === 'equalizer' && (
        <header className="relative z-30 bg-transparent">
          <div className="mx-auto flex h-16 max-w-7xl items-center px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() =>
                setActiveView(previousView === 'equalizer' ? 'home' : previousView)
              }
              aria-label="Back"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/12 bg-white/[0.05] text-slate-200 transition-colors hover:bg-white/[0.1] hover:text-white focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </header>
      )}

      {!isFullscreen && activeView !== 'equalizer' && (
        <div
          className={
            isMobileFullscreenPlayer || activeView === 'search'
              ? 'hidden md:block'
              : ''
          }
        >
          <Header
            activeView={activeView}
            onSelectView={(view) => {
              if (view === 'equalizer') {
                setPreviousView(activeView);
              }
              setActiveView(view);
              setIsFullscreen(false);
              if (view !== 'library') {
                setSelectedCollectionId(null);
              }
            }}
          />
        </div>
      )}

      <input
        id="aether-audio-file-input"
        ref={fileInputRef}
        type="file"
        accept={AUDIO_FILE_INPUT_ACCEPT}
        multiple
        className="sr-only"
        aria-label="Import local audio files"
        onChange={(e) => {
          const picked = e.target.files ? Array.from(e.target.files) : [];
          e.target.value = '';
          if (picked.length > 0) {
            void handleImportFiles(picked);
          }
        }}
      />

      <main
        className={`relative z-10 w-full flex-1 md:overflow-y-auto pt-4 md:px-6 lg:px-8 lg:py-8 ${
          isMobileFullscreenPlayer
            ? 'px-6 pb-4'
            : isFullscreen
              ? 'px-4 pb-4'
              : 'px-4 pb-36 md:pb-8'
        }`}
      >
        <div className="mx-auto max-w-7xl h-full">
          <AnimatePresence mode="wait" initial={false}>
            {isFullscreen && currentTrack ? (
              <motion.section
                key="desktop-fullscreen-player"
                aria-label="Fullscreen Now Playing"
                initial={{ opacity: 0, scale: 0.96, y: 24 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 20 }}
                transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                className="hidden md:flex h-full flex-col justify-between py-2"
              >
                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => setIsFullscreen(false)}
                    aria-label="Exit fullscreen cover view"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/15 bg-[#090A0D]/60 px-4 py-2 text-xs font-medium text-slate-100 backdrop-blur-md transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
                  >
                    <Minimize2 className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
                    <span>Exit Fullscreen</span>
                  </button>
                </div>

                <div className="flex items-end gap-6 pb-4">
                  <TrackArtwork
                    coverUrl={currentTrack.coverUrl}
                    title={currentTrack.title}
                    size="md"
                    isPlaying={isPlaying}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-medium tracking-wider text-[#38BDF8]">
                      {isPlaying ? 'Now Playing' : 'Paused'}
                    </p>
                    <h1 className="mt-1 font-display text-4xl font-semibold tracking-tight text-white text-balance">
                      {currentTrack.title}
                    </h1>
                    <p className="mt-1 text-base text-slate-200">
                      {currentTrack.artist} · {currentTrack.album}
                    </p>
                  </div>
                </div>
              </motion.section>
            ) : (
              <motion.div
                key={activeView === 'player' ? 'mobile-fullscreen-player' : 'browse-shell'}
                initial={
                  activeView === 'player'
                    ? { opacity: 0, y: 40, scale: 0.98 }
                    : { opacity: 0, y: 10 }
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={
                  activeView === 'player'
                    ? { opacity: 0, y: 40, scale: 0.98 }
                    : { opacity: 0, y: 8 }
                }
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="h-full"
              >
                {activeView === 'home' && (
                  <HomeView
                    recentTracks={recentTracks}
                    newMusicTracks={allTracks}
                    currentTrackId={currentTrack?.id ?? null}
                    isPlaying={isPlaying}
                    favoriteIds={favoriteIds}
                    playlists={playlists}
                    onSelectTrack={(id) => void playTrackById(id, true)}
                    onTogglePlay={() => void handleTogglePlay()}
                    onToggleFavorite={handleToggleFavorite}
                    onAddToPlaylist={(plId, trkId) =>
                      setPlaylists((prev) => addTrackToPlaylist(prev, plId, trkId))
                    }
                    onTriggerImport={() => fileInputRef.current?.click()}
                  />
                )}

                {activeView === 'search' && (
                  <SearchView
                    tracks={allTracks}
                    playlists={playlists}
                    currentTrackId={currentTrack?.id ?? null}
                    isPlaying={isPlaying}
                    favoriteIds={favoriteIds}
                    onSelectTrack={(id) => void playTrackById(id, true)}
                    onToggleFavorite={handleToggleFavorite}
                    onAddToPlaylist={(plId, trkId) =>
                      setPlaylists((prev) => addTrackToPlaylist(prev, plId, trkId))
                    }
                    onOpenLibraryCollection={(colId) => {
                      setSelectedCollectionId(colId);
                      setActiveView('library');
                    }}
                    onTriggerImport={() => fileInputRef.current?.click()}
                  />
                )}

                {activeView === 'library' && (
                  <LibraryView
                    tracks={allTracks}
                    playlists={playlists}
                    favoriteIds={favoriteIds}
                    currentTrackId={currentTrack?.id ?? null}
                    isPlaying={isPlaying}
                    selectedCollectionId={selectedCollectionId}
                    onSelectCollection={setSelectedCollectionId}
                    onSelectTrack={(id) => void playTrackById(id, true)}
                    onToggleFavorite={handleToggleFavorite}
                    onCreatePlaylist={(name) =>
                      setPlaylists((prev) => [...prev, createPlaylistEntry(name)])
                    }
                    onDeletePlaylist={(id) => {
                      setPlaylists((prev) => prev.filter((p) => p.id !== id));
                      if (selectedCollectionId === id) {
                        setSelectedCollectionId(null);
                      }
                    }}
                    onAddToPlaylist={(plId, trkId) =>
                      setPlaylists((prev) => addTrackToPlaylist(prev, plId, trkId))
                    }
                    onRemoveFromPlaylist={(plId, trkId) =>
                      setPlaylists((prev) => removeTrackFromPlaylist(prev, plId, trkId))
                    }
                    onDeleteLocalTrack={(id) => void handleDeleteLocalTrack(id)}
                    onImportFiles={(files) => void handleImportFiles(files)}
                    onTriggerImport={() => fileInputRef.current?.click()}
                  />
                )}

                {activeView === 'player' && (
                  <div className="mx-auto max-w-4xl h-full">
                    <NowPlayingStage
                      track={currentTrack}
                      upNextTracks={upNextTracks}
                      isPlaying={isPlaying}
                      currentTime={currentTime}
                      duration={duration}
                      shuffle={shuffle}
                      repeat={repeat}
                      isFavorite={currentTrack ? favoriteIds.has(currentTrack.id) : false}
                      onTogglePlay={() => void handleTogglePlay()}
                      onNext={handleNext}
                      onPrev={handlePrev}
                      onSeek={handleSeek}
                      onToggleShuffle={() => setShuffle((s) => !s)}
                      onCycleRepeat={handleCycleRepeat}
                      onToggleFavorite={handleToggleFavorite}
                      onSelectTrack={(id) => void playTrackById(id, true)}
                      onOpenEqualizer={() => {
                        setPreviousView('player');
                        setActiveView('equalizer');
                      }}
                      onOpenFullscreen={() => setIsFullscreen(true)}
                      onMinimizeMobile={() => setActiveView('home')}
                    />
                  </div>
                )}

                {activeView === 'equalizer' && (
                  <div className="mx-auto max-w-4xl">
                    <EqualizerView
                      gains={eqGains}
                      activePresetId={activePresetId}
                      onGainChange={handleEqBandChange}
                      onSelectPreset={handleSelectEqPreset}
                      onReset={() => handleSelectEqPreset('flat')}
                    />
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      <AnimatePresence>
        {!isFullscreen && !isMobileFullscreenPlayer && (
          <MiniPlayerStrip
            key="mobile-mini-player"
            track={currentTrack}
            isPlaying={isPlaying}
            currentTime={currentTime}
            duration={duration}
            isFavorite={currentTrack ? favoriteIds.has(currentTrack.id) : false}
            onTogglePlay={() => void handleTogglePlay()}
            onToggleFavorite={handleToggleFavorite}
            onOpenPlayer={() => setActiveView('player')}
          />
        )}
      </AnimatePresence>

      <SpotifyPlayerBar
        track={currentTrack}
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        shuffle={shuffle}
        repeat={repeat}
        isFavorite={currentTrack ? favoriteIds.has(currentTrack.id) : false}
        activeView={activeView}
        isFullscreen={isFullscreen}
        onTogglePlay={() => void handleTogglePlay()}
        onNext={handleNext}
        onPrev={handlePrev}
        onSeek={handleSeek}
        onToggleShuffle={() => setShuffle((s) => !s)}
        onCycleRepeat={handleCycleRepeat}
        onToggleFavorite={handleToggleFavorite}
        onSelectView={(view) => {
          if (view === 'equalizer' && activeView !== 'equalizer') {
            setPreviousView(activeView);
          }
          setActiveView(view);
          setIsFullscreen(false);
        }}
        onToggleFullscreen={() => setIsFullscreen((f) => !f)}
      />

      {!isFullscreen && !isMobileFullscreenPlayer && (
        <MobileBottomNav
          activeView={activeView}
          onSelectView={(view) => {
            setActiveView(view);
            setIsFullscreen(false);
            if (view !== 'library') {
              setSelectedCollectionId(null);
            }
          }}
        />
      )}

      <OfflineIndicator />
    </div>
    </MotionConfig>
  );
}
