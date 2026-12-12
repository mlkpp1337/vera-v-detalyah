"""Конвертирует переводы getBible (api.getbible.net/v2/<id>.json) в компактный формат приложения.

Запуск:  python scripts/build_bible.py <папка_с_исходниками> assets/bible synodal kjv
Исходник ожидается как <папка>/gb_<id>.json (скачать: curl -L -o gb_synodal.json https://api.getbible.net/v2/synodal.json).

Формат выхода (<id>.bjson, это JSON):
{ "id", "name", "lang", "license",
  "books": [ { "nr": int, "name": str, "chapters": [ [ [verseNr, "text"], ... ], ... ] } ] }
Порядок книг сохраняется как в источнике (для синодального — русский порядок, с неканоническими книгами).
"""
import json
import os
import re
import sys

WS = re.compile(r'\s+')


def clean(text: str) -> str:
    text = text.replace('¶', '')
    return WS.sub(' ', text).strip()


def convert(src_path: str, out_path: str) -> dict:
    with open(src_path, encoding='utf-8-sig') as f:
        src = json.load(f)
    books = []
    verses_total = 0
    for b in src['books']:
        chapters = []
        for ch in sorted(b['chapters'], key=lambda c: c['chapter']):
            vs = [[v['verse'], clean(v['text'])] for v in sorted(ch['verses'], key=lambda v: v['verse'])]
            vs = [v for v in vs if v[1]]
            verses_total += len(vs)
            chapters.append(vs)
        # главы в источнике идут с 1 без пропусков — проверяем, чтобы индекс = номер главы - 1
        nums = [c['chapter'] for c in b['chapters']]
        assert nums == list(range(1, len(nums) + 1)), f"gap in chapters of {b['name']}: {nums[:5]}"
        books.append({'nr': b['nr'], 'name': b['name'].strip(), 'chapters': chapters})
    out = {
        'id': src['abbreviation'],
        'name': src['translation'],
        'lang': src['lang'],
        'license': src.get('distribution_license') or src.get('distribution_lcsh') or '',
        'books': books,
    }
    with open(out_path, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    return {'books': len(books), 'chapters': sum(len(b['chapters']) for b in books), 'verses': verses_total}


def main() -> None:
    src_dir, out_dir, *ids = sys.argv[1:]
    os.makedirs(out_dir, exist_ok=True)
    for tid in ids:
        out = os.path.join(out_dir, f'{tid}.bjson')
        stats = convert(os.path.join(src_dir, f'gb_{tid}.json'), out)
        print(tid, stats, f'{os.path.getsize(out) / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
