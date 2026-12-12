import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
import { convertGetBible, isBibleData } from './convert';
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
  const res = await fetch(translationUrl(info.id));
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = convertGetBible(await res.json());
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
