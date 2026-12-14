/**
 * Проверка аудио Bible Brain на живом API, без телефона.
 * Ключ берётся из переменной EXPO_PUBLIC_BIBLE_BRAIN_KEY или из файла .env в корне проекта.
 * Запуск: node scripts/bible-brain-check.ts
 * Показывает, какие записи нашлись для Синодального, НРП и KJV, есть ли у них разметка стихов,
 * и сырые ответы API (если формат отличается от ожидаемого, это видно здесь).
 */
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const core = await import(new URL('../src/audio/bibleBrainCore.ts', import.meta.url).href);

function readKey(): string {
  const fromEnv = (process.env.EXPO_PUBLIC_BIBLE_BRAIN_KEY ?? '').trim();
  if (fromEnv) return fromEnv;
  const envFile = join(root, '.env');
  if (existsSync(envFile)) {
    const m = readFileSync(envFile, 'utf8').match(/^EXPO_PUBLIC_BIBLE_BRAIN_KEY=(.*)$/m);
    if (m) return m[1].trim().replace(/^["']|["']$/g, '');
  }
  return '';
}

const key = readKey();
if (!key) {
  console.error('Нет ключа: добавь EXPO_PUBLIC_BIBLE_BRAIN_KEY=... в файл .env');
  process.exit(2);
}

async function get(path: string, query: Record<string, string> = {}): Promise<unknown> {
  const res = await fetch(core.bbUrl(path, key, query));
  const text = await res.text();
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status} ${text.slice(0, 300)}`);
  return JSON.parse(text);
}

const short = (v: unknown) => JSON.stringify(v).replace(new RegExp(key, 'g'), '<key>').slice(0, 600);

let failed = false;
for (const kind of ['ru-synodal', 'ru-nrt', 'en-kjv'] as const) {
  const language = core.kindLanguage(kind);
  const json = await get('/bibles', { language_code: language, media: 'audio', limit: '100' });
  const bibles = core.parseBibles(json);
  console.log(`\n=== ${kind}: Библий с аудио на языке ${language}: ${bibles.length}`);
  if (!bibles.length) console.log('сырой ответ:', short(json));
  for (const b of bibles) console.log(`  ${b.abbr} | ${b.name} | ${b.filesets.map((f: { id: string; type: string; size: string }) => `${f.id}(${f.type},${f.size})`).join(' ')}`);
  for (const [bookNr, chapter] of [[1, 1], [43, 3]] as const) {
    const fs = core.pickFileset(bibles, kind, bookNr);
    const book = core.usfmOf(bookNr);
    console.log(`  -> ${book} ${chapter}: выбран набор ${fs ?? 'НЕТ'}`);
    if (!fs) {
      failed = true;
      continue;
    }
    const a = await get(`/bibles/filesets/${fs}/${book}/${chapter}`);
    const audio = core.parseChapterAudio(a);
    console.log(`     аудио: ${audio ? `${new URL(audio.url).host}, длительность ${audio.duration ?? '?'} c` : 'НЕ РАЗОБРАНО'}`);
    if (!audio) {
      failed = true;
      console.log('     сырой ответ:', short(a));
    }
    try {
      const tsJson = await get(`/timestamps/${fs}/${book}/${chapter}`);
      const ts = core.parseTimestamps(tsJson);
      console.log(`     разметка стихов: ${ts.length ? `${ts.length} шт., первые: ${ts.slice(0, 3).map((t: { verse: number; start: number }) => `${t.verse}@${t.start}`).join(' ')}` : 'нет (будет приблизительная)'}`);
      if (!ts.length) console.log('     сырой ответ:', short(tsJson));
    } catch (e) {
      console.log('     разметка стихов: ошибка', String(e).slice(0, 200));
    }
  }
}
process.exit(failed ? 1 : 0);
