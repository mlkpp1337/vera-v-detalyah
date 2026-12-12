import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
import { convertBolls, convertGetBible, isBibleData } from './convert';
import type { BibleData, TranslationInfo } from './types';

/** Встроенные переводы (общественное достояние), работают без интернета. Файлы собирает scripts/build_bible.py. */
const BUNDLED: (TranslationInfo & { module: number })[] = [
  {
    id: 'synodal',
    name: 'Синодальный перевод (1876)',
    lang: 'ru',
    language: 'Русский',
    license: 'Public Domain',
    bundled: true,
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    module: require('../../assets/bible/synodal.bjson'),
  },
  {
    id: 'kjv',
    name: 'King James Version',
    lang: 'en',
    language: 'English',
    license: 'Public Domain',
    bundled: true,
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    module: require('../../assets/bible/kjv.bjson'),
  },
];

const CATALOG_URL = 'https://api.getbible.net/v2/translations.json';
const translationUrl = (id: string) => `https://api.getbible.net/v2/${encodeURIComponent(id)}.json`;
const ID_RE = /^[a-z0-9_-]{1,40}$/i;

/** Русские переводы с bolls.life (у getBible из русских свободен только синодальный). Скачиваются по запросу пользователя. */
const BOLLS_LANGS_URL = 'https://bolls.life/static/bolls/app/views/languages.json';
const BOLLS_PREFIX = 'bolls-';
const BOLLS_CODE_RE = /^[A-Z0-9]{2,12}$/;
const bollsTextUrl = (code: string) => `https://bolls.life/static/translations/${code}.json`;
const bollsBooksUrl = (code: string) => `https://bolls.life/get-books/${code}/`;
const BOLLS_LICENSE = '© правообладатели перевода; текст — bolls.life';

type BollsLanguage = { language?: string; translations?: { short_name?: string; full_name?: string }[] };

async function fetchBollsRussian(): Promise<TranslationInfo[]> {
  const res = await fetch(BOLLS_LANGS_URL);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const langs = (await res.json()) as BollsLanguage[];
  const ru = langs.filter((l) => /русск|russian/i.test(l.language ?? ''));
  return ru
    .flatMap((l) => l.translations ?? [])
    .filter((x) => x.short_name && BOLLS_CODE_RE.test(x.short_name) && x.short_name !== 'SYNOD')
    .map((x) => ({
      id: BOLLS_PREFIX + x.short_name,
      name: (x.full_name ?? x.short_name ?? '').trim(),
      lang: 'ru',
      language: 'Русский',
      license: BOLLS_LICENSE,
      bundled: false,
    }));
}

const dir = () => new Directory(Paths.document, 'bible');
const fileFor = (id: string) => new File(dir(), `${id}.bjson`);
const metaFile = () => new File(dir(), 'installed.json');

const memory = new Map<string, BibleData>();

export function bundledTranslations(): TranslationInfo[] {
  return BUNDLED.map(({ module: _m, ...info }) => info);
}

export function readInstalledMeta(): TranslationInfo[] {
  try {
    const f = metaFile();
    if (!f.exists) return [];
    const parsed: unknown = JSON.parse(f.textSync());
    return Array.isArray(parsed) ? (parsed as TranslationInfo[]).filter((t) => ID_RE.test(t.id) && fileFor(t.id).exists) : [];
  } catch {
    return [];
  }
}

function writeInstalledMeta(list: TranslationInfo[]) {
  const d = dir();
  if (!d.exists) d.create({ intermediates: true, idempotent: true });
  const f = metaFile();
  if (!f.exists) f.create();
  f.write(JSON.stringify(list));
}

export function installedTranslations(): TranslationInfo[] {
  return [...bundledTranslations(), ...readInstalledMeta()];
}

export async function loadBible(id: string): Promise<BibleData> {
  const cached = memory.get(id);
  if (cached) return cached;
  let text: string;
  const bundled = BUNDLED.find((b) => b.id === id);
  if (bundled) {
    const asset = Asset.fromModule(bundled.module);
    await asset.downloadAsync();
    if (!asset.localUri) throw new Error('asset not available');
    text = await new File(asset.localUri).text();
  } else {
    if (!ID_RE.test(id)) throw new Error('bad id');
    const f = fileFor(id);
    if (!f.exists) throw new Error('translation not installed');
    text = await f.text();
  }
  const data: unknown = JSON.parse(text);
  if (!isBibleData(data)) throw new Error('corrupted translation');
  memory.set(id, data);
  return data;
}

type CatalogEntry = {
  translation?: string;
  abbreviation?: string;
  lang?: string;
  language?: string;
  distribution_license?: string;
};

/** Каталог getBible: только переводы со свободной лицензией (Public Domain / Creative Commons). */
export async function fetchCatalog(): Promise<TranslationInfo[]> {
  // Один источник недоступен — показываем то, что пришло из другого.
  const [gb, bolls] = await Promise.allSettled([fetchGetBibleCatalog(), fetchBollsRussian()]);
  if (gb.status === 'rejected' && bolls.status === 'rejected') throw gb.reason;
  const list = [...(bolls.status === 'fulfilled' ? bolls.value : []), ...(gb.status === 'fulfilled' ? gb.value : [])];
  return list.sort((a, b) => a.language.localeCompare(b.language) || a.name.localeCompare(b.name));
}

async function fetchGetBibleCatalog(): Promise<TranslationInfo[]> {
  const res = await fetch(CATALOG_URL);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = (await res.json()) as Record<string, CatalogEntry>;
  const bundledIds = new Set(BUNDLED.map((b) => b.id));
  return Object.entries(json)
    .filter(([id, v]) => {
      const lic = (v.distribution_license ?? '').toLowerCase();
      return ID_RE.test(id) && !bundledIds.has(id) && (lic.includes('public domain') || lic.includes('creative commons'));
    })
    .map(([id, v]) => ({
      id,
      name: v.translation ?? id,
      lang: v.lang ?? '',
      language: v.language ?? '',
      license: v.distribution_license ?? '',
      bundled: false,
    }))
    .sort((a, b) => a.language.localeCompare(b.language) || a.name.localeCompare(b.name));
}

export async function downloadTranslation(info: TranslationInfo): Promise<void> {
  if (!ID_RE.test(info.id)) throw new Error('bad id');
  let data: BibleData;
  if (info.id.startsWith(BOLLS_PREFIX)) {
    const code = info.id.slice(BOLLS_PREFIX.length);
    if (!BOLLS_CODE_RE.test(code)) throw new Error('bad id');
    const [tr, br] = await Promise.all([fetch(bollsTextUrl(code)), fetch(bollsBooksUrl(code))]);
    if (!tr.ok || !br.ok) throw new Error(`HTTP ${tr.status}/${br.status}`);
    data = convertBolls(await tr.json(), await br.json(), { id: info.id, name: info.name, license: info.license });
  } else {
    const res = await fetch(translationUrl(info.id));
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    data = convertGetBible(await res.json());
  }
  const d = dir();
  if (!d.exists) d.create({ intermediates: true, idempotent: true });
  const f = fileFor(info.id);
  if (!f.exists) f.create();
  f.write(JSON.stringify(data));
  memory.set(info.id, data);
  writeInstalledMeta([...readInstalledMeta().filter((t) => t.id !== info.id), { ...info, bundled: false }]);
}

export function deleteTranslation(id: string): void {
  if (BUNDLED.some((b) => b.id === id) || !ID_RE.test(id)) return;
  const f = fileFor(id);
  if (f.exists) f.delete();
  memory.delete(id);
  writeInstalledMeta(readInstalledMeta().filter((t) => t.id !== id));
}
