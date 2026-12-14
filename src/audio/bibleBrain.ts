import AsyncStorage from '@react-native-async-storage/async-storage';
import { config } from '../config';
import {
  type AudioKind,
  bbUrl,
  type BbBible,
  estimateTimes,
  kindLanguage,
  parseBibles,
  parseChapterAudio,
  parseTimestamps,
  pickFileset,
  usfmOf,
  type VerseTime,
} from './bibleBrainCore';

export const audioAvailable = () => config.bibleBrainKey.length > 0;

const CATALOG_TTL = 7 * 24 * 3600 * 1000;
const TIMEOUT_MS = 15000;

async function getJson(url: string): Promise<unknown> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`Bible Brain HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

const memCatalog = new Map<string, BbBible[]>();

/** Каталог Библий языка с их аудионаборами. Хранится неделю, чтобы не спрашивать API при каждой главе. */
async function catalog(language: string): Promise<BbBible[]> {
  const cached = memCatalog.get(language);
  if (cached) return cached;
  const key = `bb_catalog_${language}`;
  try {
    const raw = await AsyncStorage.getItem(key);
    if (raw) {
      const v = JSON.parse(raw) as { at: number; bibles: BbBible[] };
      if (Date.now() - v.at < CATALOG_TTL && Array.isArray(v.bibles) && v.bibles.length) {
        memCatalog.set(language, v.bibles);
        return v.bibles;
      }
    }
  } catch {
    // повреждённый кэш: просто загрузим заново
  }
  const all: BbBible[] = [];
  for (let page = 1; page <= 5; page++) {
    const json = await getJson(bbUrl('/bibles', config.bibleBrainKey, { language_code: language, media: 'audio', limit: '100', page: String(page) }));
    const list = parseBibles(json);
    all.push(...list);
    if (list.length < 100) break;
  }
  memCatalog.set(language, all);
  AsyncStorage.setItem(key, JSON.stringify({ at: Date.now(), bibles: all })).catch(() => undefined);
  return all;
}

export type ChapterAudio = {
  url: string;
  times: VerseTime[];
  /** true — разметки нет, начало стихов посчитано по длине текста. */
  approx: boolean;
  filesetId: string;
};

export class NoAudioError extends Error {}

/** Аудио главы и начало каждого стиха. `verses` нужны только для приблизительной разметки, если точной нет. */
export async function loadChapterAudio(kind: AudioKind, bookNr: number, chapter: number, verses: [number, string][]): Promise<ChapterAudio> {
  const book = usfmOf(bookNr);
  if (!book) throw new NoAudioError('book');
  const filesetId = pickFileset(await catalog(kindLanguage(kind)), kind, bookNr);
  if (!filesetId) throw new NoAudioError('fileset');
  const audio = parseChapterAudio(await getJson(bbUrl(`/bibles/filesets/${encodeURIComponent(filesetId)}/${book}/${chapter}`, config.bibleBrainKey)));
  if (!audio) throw new NoAudioError('chapter');
  let times: VerseTime[] = [];
  try {
    times = parseTimestamps(await getJson(bbUrl(`/timestamps/${encodeURIComponent(filesetId)}/${book}/${chapter}`, config.bibleBrainKey)));
  } catch {
    times = [];
  }
  if (times.length >= 2) return { url: audio.url, times, approx: false, filesetId };
  return { url: audio.url, times: audio.duration ? estimateTimes(verses, audio.duration) : [], approx: true, filesetId };
}
