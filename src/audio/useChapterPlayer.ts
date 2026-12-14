import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { type ChapterAudio, loadChapterAudio, NoAudioError } from './bibleBrain';
import { type AudioKind, estimateTimes, startOf, verseAt } from './bibleBrainCore';

export const RATES = [0.75, 1, 1.25, 1.5, 2] as const;

type Args = {
  kind: AudioKind | null;
  bookNr: number | null;
  chapter: number;
  verses: [number, string][];
  /** «Бытие 1» и название перевода — для экрана блокировки. */
  title: string;
  subtitle: string;
  /** Глава дочитана: экран переходит к следующей, плеер продолжит с её начала. */
  onChapterEnd: () => void;
};

export type PlayerError = 'none' | 'network';

let modeSet = false;

/** Аудио главы из Bible Brain: воспроизведение, скорость, переходы по стихам и номер звучащего стиха. */
export function useChapterPlayer({ kind, bookNr, chapter, verses, title, subtitle, onChapterEnd }: Args) {
  const player = useAudioPlayer(null, { updateInterval: 250 });
  const status = useAudioPlayerStatus(player);
  const [open, setOpen] = useState(false);
  const [audio, setAudio] = useState<ChapterAudio | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<PlayerError | null>(null);
  const [rate, setRate] = useState<number>(1);
  // Что сделать, когда запись главы загрузится: начать с этого стиха (0 — с начала) и сразу играть.
  const pending = useRef<{ verse: number; play: boolean } | null>(null);
  const endRef = useRef(onChapterEnd);
  endRef.current = onChapterEnd;

  const chapterKey = kind && bookNr ? `${kind}|${bookNr}|${chapter}` : null;

  useEffect(() => {
    if (!open || !chapterKey || !kind || !bookNr) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setAudio(null);
    if (!pending.current) pending.current = { verse: 0, play: false };
    loadChapterAudio(kind, bookNr, chapter, verses)
      .then((a) => {
        if (cancelled) return;
        setAudio(a);
        player.replace({ uri: a.url });
      })
      .catch((e) => {
        if (cancelled) return;
        console.warn('[audio]', e);
        setError(e instanceof NoAudioError ? 'none' : 'network');
        pending.current = null;
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
    // verses меняются вместе с главой; отдельно от неё перезагружать запись не нужно.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, chapterKey]);

  // Без точной разметки делим запись по длине стихов, когда стала известна её длительность.
  const times = useMemo(() => {
    if (!audio) return [];
    if (audio.times.length) return audio.times;
    return status.duration > 0 ? estimateTimes(verses, status.duration) : [];
  }, [audio, status.duration, verses]);

  useEffect(() => {
    const p = pending.current;
    if (!audio || !status.isLoaded || !p) return;
    pending.current = null;
    player.setPlaybackRate(rate);
    const at = p.verse ? startOf(times, p.verse) : 0;
    player.seekTo(at ?? 0).catch(() => undefined);
    if (p.play) player.play();
    player.setActiveForLockScreen(true, { title, artist: subtitle, albumTitle: 'Bible Brain' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audio, status.isLoaded, times]);

  useEffect(() => {
    if (open && status.didJustFinish) {
      pending.current = { verse: 0, play: true };
      endRef.current();
    }
  }, [open, status.didJustFinish]);

  const currentVerse = open && audio && status.isLoaded ? verseAt(times, status.currentTime) : 0;

  const ensureMode = () => {
    if (modeSet) return;
    modeSet = true;
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' }).catch(() => {
      modeSet = false;
    });
  };

  /** Включить плеер; с номером стиха — играть с него. */
  const start = useCallback(
    (verse = 0) => {
      ensureMode();
      if (open && audio && status.isLoaded) {
        const at = verse ? startOf(times, verse) : null;
        if (at !== null) player.seekTo(at).catch(() => undefined);
        player.play();
        return;
      }
      pending.current = { verse, play: true };
      setOpen(true);
    },
    [open, audio, status.isLoaded, times, player],
  );

  const toggle = useCallback(() => {
    if (!status.isLoaded) return;
    if (status.playing) player.pause();
    else player.play();
  }, [player, status.isLoaded, status.playing]);

  const stepVerse = useCallback(
    (delta: number) => {
      if (!times.length) return;
      const idx = Math.max(0, times.findIndex((v) => v.verse === currentVerse));
      const next = times[Math.min(times.length - 1, Math.max(0, (currentVerse ? idx : -1) + delta))];
      if (next) player.seekTo(next.start).catch(() => undefined);
    },
    [times, currentVerse, player],
  );

  const cycleRate = useCallback(() => {
    const i = RATES.indexOf(rate as (typeof RATES)[number]);
    const next = RATES[(i + 1) % RATES.length];
    setRate(next);
    player.setPlaybackRate(next);
  }, [rate, player]);

  const close = useCallback(() => {
    player.pause();
    player.setActiveForLockScreen(false);
    pending.current = null;
    setOpen(false);
    setAudio(null);
    setError(null);
  }, [player]);

  return {
    open,
    loading: loading || (open && !!audio && !status.isLoaded),
    error,
    playing: status.playing,
    rate,
    currentVerse,
    approx: audio?.approx ?? false,
    start,
    toggle,
    prevVerse: () => stepVerse(-1),
    nextVerse: () => stepVerse(1),
    cycleRate,
    close,
  };
}
