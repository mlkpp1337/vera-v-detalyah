/**
 * Bible Brain (Faith Comes By Hearing, Digital Bible Platform v4): поиск аудиозаписи главы и разметки стихов.
 * Чистая логика без React Native, чтобы её можно было проверить скриптом scripts/bible-brain-check.ts на живом API.
 *
 * Формат API взят из публичных примеров DBP v4 и НЕ сверен со спецификацией (open-api-4.json не скачался):
 *   база https://4.dbt.io/api, параметры key=<ключ>&v=4;
 *   GET /bibles?language_code=rus            → data[]: { abbr, name, vname, filesets: { [bucket]: [{ id, type, size }] } }
 *   GET /bibles/filesets/{id}/{BOOK}/{ch}    → data[]: { path, duration?, verse_start?, ... }
 *   GET /timestamps/{id}/{BOOK}/{ch}         → data[]: { verse_start, timestamp }
 * Разбор ниже терпим к другим именам полей и всё проверяет; scripts/bible-brain-check.ts показывает реальные ответы.
 */

export const BB_BASE = 'https://4.dbt.io/api';

/** Какую запись искать для перевода приложения. null — для этого перевода аудио нет. */
export type AudioKind = 'ru-synodal' | 'ru-nrt' | 'en-kjv';

export function audioKindFor(translationId: string, translationName: string, lang: string): AudioKind | null {
  const id = translationId.toLowerCase();
  if (id === 'synodal' || /синодальн/i.test(translationName)) return 'ru-synodal';
  if (/nrt|нрп/i.test(id) || /новый русский перевод|new russian/i.test(translationName)) return 'ru-nrt';
  if (id === 'kjv' || /king james/i.test(translationName)) return 'en-kjv';
  void lang;
  return null;
}

/** Как узнать нужную Библию в каталоге Bible Brain: язык и признаки в названии или сокращении. */
const KIND_MATCH: Record<AudioKind, { language: string; test: (b: { abbr: string; name: string }) => boolean }> = {
  'ru-synodal': { language: 'rus', test: (b) => /synod|синод/i.test(`${b.abbr} ${b.name}`) },
  'ru-nrt': { language: 'rus', test: (b) => /\bNRT\b|new russian|новый русский/i.test(`${b.abbr} ${b.name}`) },
  'en-kjv': { language: 'eng', test: (b) => /\bKJV\b|king james/i.test(`${b.abbr} ${b.name}`) && !/new king|nkjv/i.test(`${b.abbr} ${b.name}`) },
};

export const kindLanguage = (k: AudioKind) => KIND_MATCH[k].language;

export type BbFileset = { id: string; type: string; size: string };
export type BbBible = { abbr: string; name: string; filesets: BbFileset[] };

const str = (v: unknown) => (typeof v === 'string' ? v : '');

/** Ответ /bibles → список Библий с аудионаборами. Всё, что не похоже на ожидаемое, отбрасывается. */
export function parseBibles(json: unknown): BbBible[] {
  const data = (json as { data?: unknown })?.data;
  if (!Array.isArray(data)) return [];
  const out: BbBible[] = [];
  for (const raw of data) {
    if (!raw || typeof raw !== 'object') continue;
    const r = raw as Record<string, unknown>;
    const abbr = str(r.abbr) || str(r.id);
    const name = [str(r.name), str(r.vname)].filter(Boolean).join(' / ');
    const groups = r.filesets && typeof r.filesets === 'object' ? Object.values(r.filesets as Record<string, unknown>) : [];
    const filesets: BbFileset[] = [];
    for (const g of groups) {
      if (!Array.isArray(g)) continue;
      for (const f of g) {
        const fo = f as Record<string, unknown>;
        if (str(fo.id)) filesets.push({ id: str(fo.id), type: str(fo.type), size: str(fo.size) });
      }
    }
    if (abbr) out.push({ abbr, name, filesets });
  }
  return out;
}

/** Части Библии, которые покрывает набор: C — вся, NT/N — Новый Завет, OT/O — Ветхий. */
function covers(f: BbFileset, testament: 'OT' | 'NT'): boolean {
  const s = f.size.toUpperCase();
  if (s === 'C') return true;
  if (s) return s.startsWith(testament) || s === testament[0] || s.startsWith(`${testament}P`);
  // Размер не указан: смотрим на 7-й символ id (C/N/O) — только как запасной вариант.
  const c = f.id.charAt(6).toUpperCase();
  return c === 'C' || c === testament[0];
}

/** Обычное mp3-аудио (DA), не видео и не поток. Без драматизации (1) предпочтительнее: так читают один голос и текст ближе. */
function audioScore(f: BbFileset): number {
  const t = f.type.toLowerCase();
  if (t && t !== 'audio' && t !== 'audio_drama') return -1;
  if (/opus|webm|aac/i.test(f.id)) return -1;
  let score = 10;
  if (t === 'audio') score += 5;
  if (/1DA$/i.test(f.id)) score += 2;
  if (f.size.toUpperCase() === 'C') score += 1;
  return score;
}

/** Выбирает аудионабор для книги (по номеру 1–66) среди Библий каталога. null — подходящего нет. */
export function pickFileset(bibles: BbBible[], kind: AudioKind, bookNr: number): string | null {
  const testament = bookNr <= 39 ? 'OT' : 'NT';
  const match = KIND_MATCH[kind];
  let best: { id: string; score: number } | null = null;
  for (const b of bibles) {
    if (!match.test(b)) continue;
    for (const f of b.filesets) {
      if (!covers(f, testament)) continue;
      const score = audioScore(f);
      if (score > (best?.score ?? 0)) best = { id: f.id, score };
    }
  }
  return best?.id ?? null;
}

/** Ответ /bibles/filesets/{id}/{book}/{chapter} → ссылка на mp3 главы. */
export function parseChapterAudio(json: unknown): { url: string; duration: number | null } | null {
  const data = (json as { data?: unknown })?.data;
  const rows = Array.isArray(data) ? data : data ? [data] : [];
  for (const raw of rows) {
    const r = raw as Record<string, unknown>;
    const url = str(r.path) || str(r.url);
    if (/^https:\/\//.test(url)) {
      const d = Number(r.duration);
      return { url, duration: Number.isFinite(d) && d > 0 ? d : null };
    }
  }
  return null;
}

export type VerseTime = { verse: number; start: number };

/** Ответ /timestamps/... → начало каждого стиха в секундах, по возрастанию. Пустой список — разметки нет. */
export function parseTimestamps(json: unknown): VerseTime[] {
  const data = (json as { data?: unknown })?.data;
  if (!Array.isArray(data)) return [];
  const out: VerseTime[] = [];
  for (const raw of data) {
    const r = raw as Record<string, unknown>;
    const verse = Number(r.verse_start ?? r.verse ?? r.verse_id);
    const start = Number(r.timestamp ?? r.time ?? r.start);
    if (Number.isInteger(verse) && verse > 0 && verse < 200 && Number.isFinite(start) && start >= 0 && start < 36000)
      out.push({ verse, start });
  }
  out.sort((a, b) => a.start - b.start || a.verse - b.verse);
  // Один стих — одно время: оставляем первое появление.
  const seen = new Set<number>();
  return out.filter((v) => (seen.has(v.verse) ? false : (seen.add(v.verse), true)));
}

/**
 * Если у записи нет разметки, делим длительность главы пропорционально длине стихов.
 * Это приблизительно (перед главой бывает вступление с названием книги), поэтому помечается как approx.
 */
export function estimateTimes(verses: [number, string][], duration: number, intro = 0): VerseTime[] {
  const total = verses.reduce((n, [, t]) => n + Math.max(1, t.length), 0);
  if (!total || !(duration > intro)) return [];
  const span = duration - intro;
  let acc = 0;
  return verses.map(([verse, t]) => {
    const start = intro + (acc / total) * span;
    acc += Math.max(1, t.length);
    return { verse, start };
  });
}

/** Какой стих звучит в момент `time`. 0 — ещё вступление до первого стиха. */
export function verseAt(times: VerseTime[], time: number): number {
  let lo = 0;
  let hi = times.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (times[mid].start <= time + 0.05) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return found < 0 ? 0 : times[found].verse;
}

export function startOf(times: VerseTime[], verse: number): number | null {
  const t = times.find((v) => v.verse === verse);
  return t ? t.start : null;
}

/** Коды книг USFM, которые использует Bible Brain, по номерам 1–66 (порядок getBible совпадает с протестантским каноном). */
export const USFM = [
  'GEN', 'EXO', 'LEV', 'NUM', 'DEU', 'JOS', 'JDG', 'RUT', '1SA', '2SA', '1KI', '2KI', '1CH', '2CH', 'EZR', 'NEH', 'EST', 'JOB',
  'PSA', 'PRO', 'ECC', 'SNG', 'ISA', 'JER', 'LAM', 'EZK', 'DAN', 'HOS', 'JOL', 'AMO', 'OBA', 'JON', 'MIC', 'NAM', 'HAB', 'ZEP',
  'HAG', 'ZEC', 'MAL', 'MAT', 'MRK', 'LUK', 'JHN', 'ACT', 'ROM', '1CO', '2CO', 'GAL', 'EPH', 'PHP', 'COL', '1TH', '2TH', '1TI',
  '2TI', 'TIT', 'PHM', 'HEB', 'JAS', '1PE', '2PE', '1JN', '2JN', '3JN', 'JUD', 'REV',
] as const;

export const usfmOf = (bookNr: number): string | null => USFM[bookNr - 1] ?? null;

export const bbUrl = (path: string, key: string, query: Record<string, string> = {}) => {
  const q = new URLSearchParams({ ...query, key, v: '4' });
  return `${BB_BASE}${path}?${q.toString()}`;
};
