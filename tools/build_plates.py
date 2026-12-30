# -*- coding: utf-8 -*-
"""Dung data/plates.js tu 97 anh Atlas NRICM 2020 (Bo Y te).

Moi anh dung chung cho nhieu huyet (dedupe theo noi dung). OCR nhan ma huyet
in tren anh (BL11, LI4, ST36...) theo tung o 3x de tao vung cham dung vi tri
nguon ve. Nhan OCR hay doc sai chu <-> so (LI1 -> L15, KI22 -> 1<122) nen
so sanh qua norm_code().
"""
import hashlib
import io
import json
import os
import re
import subprocess
import tempfile

from PIL import Image, ImageFilter, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NRI = os.path.join(ROOT, 'data', 'img', 'nricm')
OCR = os.path.join(ROOT, 'tools', 'ocr.ps1')
OUT = os.path.join(ROOT, 'data', 'plates.js')
TMP = os.path.join(tempfile.gettempdir(), 'opencode')
SCALE = 3
TILES = 2          # chia anh thanh 2x2 o, moi o phong 3x

CONFUSE = str.maketrans({
    'I': 'i', 'L': 'i', '1': 'i', 'l': 'i', '|': 'i', '7': 'i',
    '0': 'o', 'O': 'o', 'Q': 'o',
    '5': 's', 'S': 's',
    '8': '8', 'B': '8',
    '6': '6', 'G': '6',
    '2': 'z', 'Z': 'z',
    'K': 'k', '<': 'k',
    '4': '4', 'A': '4',
})


def norm_code(s):
    return s.upper().translate(CONFUSE)


def load(p):
    s = io.open(os.path.join(ROOT, p), encoding='utf-8').read()
    return json.loads(s[s.find('['):s.rfind(']') + 1])


def ocr(path):
    out = os.path.join(TMP, 'pl-out.json')
    subprocess.run(['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', OCR,
                    '-ImagePath', path, '-OutPath', out], check=True, capture_output=True)
    raw = io.open(out, encoding='utf-8').read().strip()
    return json.loads(raw) if raw else []


def scan(path, x0, y0, tw, th, W, H, codes, scale=None):
    """OCR mot o (x0,y0,tw,th trong anh goc) -> hotspot toa do chuan hoa."""
    scale = scale or SCALE
    img = Image.open(path).convert('L').crop((x0, y0, x0 + tw, y0 + th))
    hits = []
    for mode in ('norm', 'inv'):
        big = img.resize((img.width * scale, img.height * scale), Image.LANCZOS)
        big = big.filter(ImageFilter.UnsharpMask(radius=2, percent=170, threshold=2))
        if mode == 'inv':
            big = ImageOps.invert(big)
        src = os.path.join(TMP, 'pl-src.png')
        big.save(src)
        found = []
        for ln in ocr(src):
            t = re.sub(r'\s+', '', ln['t']).upper()
            if len(t) < 3:
                continue
            nt = norm_code(t)
            m = [c for c in codes if norm_code(c) in nt]
            if len(m) != 1:
                continue
            found.append({
                'c': m[0],
                'x': round((x0 + ln['x'] / scale) / W, 4),
                'y': round((y0 + ln['y'] / scale) / H, 4),
                'w': round(ln['w'] / scale / W, 4),
                'h': round(ln['h'] / scale / H, 4),
            })
        if found:
            hits += found
            break
    return hits


def main():
    os.makedirs(TMP, exist_ok=True)
    pts = load('data/huyet.js')
    regions = load('data/regions.js')
    reg_of = {c: r['k'] for r in regions for c in r['pts']}

    by_hash = {}
    for p in pts:
        im = (p.get('hinh') or {}).get('nricm', '')
        if not im:
            continue
        path = os.path.join(ROOT, im)
        h = hashlib.md5(open(path, 'rb').read()).hexdigest()
        e = by_hash.setdefault(h, {'f': os.path.basename(im), 'p': []})
        e['p'].append(p['id'])

    plates = []
    for h, e in by_hash.items():
        e['p'].sort()
        codes = set(e['p'])
        rg = {}
        for c in e['p']:
            k = reg_of.get(c)
            if k:
                rg[k] = rg.get(k, 0) + 1
        item = {'f': e['f'], 'p': e['p'], 'rg': rg, 'h': []}
        if e['f'].lower().endswith('.svg'):
            plates.append(item)
            continue

        path = os.path.join(NRI, e['f'])
        W, H = Image.open(path).size
        raw_hits = []
        for ty in range(TILES):
            for tx in range(TILES):
                ow, oh = int(W * 0.12), int(H * 0.12)      # chong lan 12%
                x0 = max(0, int(W * tx / TILES) - (ow if tx else 0))
                y0 = max(0, int(H * ty / TILES) - (oh if ty else 0))
                x1 = min(W, int(W * (tx + 1) / TILES) + (ow if tx < TILES - 1 else 0))
                y1 = min(H, int(H * (ty + 1) / TILES) + (oh if ty < TILES - 1 else 0))
                raw_hits += scan(path, x0, y0, x1 - x0, y1 - y0, W, H, codes)
        if not raw_hits:
            # ca tam anh: vai nhan chi doc duoc khi thay toan bo dong
            raw_hits += scan(path, 0, 0, W, H, W, H, codes)
        if not raw_hits:
            raw_hits += scan(path, 0, 0, W, H, W, H, codes, scale=2)

        # gop: cung ma + hop trung nhau -> giu 1; toi da 3 hop/ma
        kept = []
        for hit in raw_hits:
            cx, cy = hit['x'] + hit['w'] / 2, hit['y'] + hit['h'] / 2
            dup = False
            for k in kept:
                if k['c'] != hit['c']:
                    continue
                kx, ky = k['x'] + k['w'] / 2, k['y'] + k['h'] / 2
                if abs(cx - kx) < 0.02 and abs(cy - ky) < 0.015:
                    dup = True
                    break
            if not dup:
                kept.append(hit)
        per = {}
        final = []
        for hit in kept:
            n = per.get(hit['c'], 0)
            if n >= 3:
                continue
            per[hit['c']] = n + 1
            final.append(hit)
        item['h'] = final
        plates.append(item)
        print('%-12s %2d huyet, %2d nhan (%d ma)' % (e['f'], len(e['p']), len(final), len(per)))

    plates.sort(key=lambda x: (-len(x['h']), -len(x['p'])))
    with io.open(OUT, 'w', encoding='utf-8') as f:
        f.write('window.HUYET_PLATES=')
        json.dump(plates, f, ensure_ascii=False, separators=(',', ':'))
        f.write(';\n')
    mapped = len({h['c'] for x in plates for h in x['h']})
    print('\nplates %d, hotspots %d, huyet co nhan %d, %.1f KB' % (
        len(plates), sum(len(x['h']) for x in plates), mapped, os.path.getsize(OUT) / 1024.0))
    nohot = [x['f'] for x in plates if not x['h']]
    print('plates without labels: %d %s' % (len(nohot), nohot[:8]))


if __name__ == '__main__':
    main()
