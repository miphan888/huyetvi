# -*- coding: utf-8 -*-
"""OCR ten huyet tren 9 tranh Bo Y te -> vung cham (tieng Viet) trong data/moh.js.

Ten tieng Viet tren tranh bi OCR doc sai dau kha nhieu (vd "Dương bạch" ->
"Duong bach", "Nghinh hương" -> "Nghinll hucmg") nen so khop: chuan hoa khong
dau + difflib, va mot bang OVERRIDE cho nhung nhan da soat tay.
"""
import difflib
import io
import json
import os
import re
import subprocess
import tempfile
import unicodedata

from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OCR = os.path.join(ROOT, 'tools', 'ocr.ps1')
TMP = os.path.join(tempfile.gettempdir(), 'opencode')
SCALE = 3
MIN_RATIO = 0.70

# nhan OCR (da chuan hoa) -> ma huyet; soat tay tren ban in OCR
OVERRIDE = {
    'dau-truoc': {'duong bach': 'GB14', 'toan tnac': 'BL2',
                  'nghinll hucmg': 'LI20', 'thira tucng': 'ST1',
                  'nhan tlung': 'GV26'},
    'dau-ben': {'thai cluctng': 'EX-HN5', 'ho quan': 'ST7', 'thinll hoi': 'GB2'},
    'dau-sau': {'thien till': 'BL10'},
    'nguc-bung': {'ky man': 'LR14', 'khuc cbt': 'CV2', 'tiling ctrc': 'CV12',
                  'dan tiling': 'CV17'},
    'lung-mong': {'hoa lieu': 'BL34', 'hoall idlieu': 'BL34', 'duong quan': 'GV3', 'd qi tlu': 'BL11',
                  'doi chiy': 'GV14', 'trat lliell o': 'BL54'},
    'tay-truoc-trong': {'trung phli': 'LU1', 'gian str': 'PC5', 'doi lang': 'PC7'},
    'chan-truoc-trong': {'tlltrcng hu': 'ST37', 'tlic tam ly': 'ST36',
                         'thai xunc': 'LR3', 'huyet llai': 'SP10'},
    'chan-ben': {},
    'chan-sau-ngoai': {'trat bien': 'BL54', 'thira phil': 'BL36'},
}

# nhan khong xac dinh duoc (bo qua, khong doan bua)
SKIP = {'nlmi man', 'tzung quan', 'ong mon', 'l nr ng cu ng', 'tat nhan',
        't111 r lieu', 'doi chuy', 'coc'}


def load(p):
    s = io.open(os.path.join(ROOT, p), encoding='utf-8').read()
    return json.loads(s[s.find('['):s.rfind(']') + 1])


def norm(t):
    t = t.replace('đ', 'd').replace('Đ', 'D')
    t = unicodedata.normalize('NFD', t)
    t = ''.join(c for c in t if unicodedata.category(c) != 'Mn')
    t = t.lower()
    t = re.sub(r'[^a-z0-9 ]+', ' ', t)
    t = re.sub(r'\s+', ' ', t).strip()
    return re.sub(r'([a-z])\1{2,}', r'\1', t)   # "ll" -> "l" (OCR lap ky tu)


def ocr(path):
    out = os.path.join(TMP, 'moh-out.json')
    subprocess.run(['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', OCR,
                    '-ImagePath', path, '-OutPath', out], check=True, capture_output=True)
    raw = io.open(out, encoding='utf-8').read().strip()
    return json.loads(raw) if raw else []


def main():
    pts = load('data/huyet.js')
    byid = {p['id']: p for p in pts}
    idx = {}
    for p in pts:
        for a in [p['name']] + list(p.get('aliases') or []):
            if not a:
                continue
            n = norm(a)
            if len(n) >= 4:
                idx.setdefault(n, set()).add(p['id'])

    charts = load('data/moh.js')
    total = 0
    for ch in charts:
        path = os.path.join(ROOT, ch['img'])
        im = Image.open(path).convert('L')
        W, H = im.size
        big = im.resize((W * SCALE, H * SCALE), Image.LANCZOS)
        big = big.filter(ImageFilter.UnsharpMask(radius=2, percent=160, threshold=2))
        src = os.path.join(TMP, 'moh-src.png')
        big.save(src)
        lines = ocr(src)
        ov = OVERRIDE.get(ch['k'], {})
        hits, used = [], set()
        print('\n== %s' % ch['k'])
        for ln in lines:
            n = norm(ln['t'])
            if not n or len(n) < 4 or n in used or n in SKIP:
                continue
            code, how = None, ''
            if n in ov:
                code, how = ov[n], 'override'
            else:
                ids = idx.get(n)
                if ids and len(ids) == 1:
                    code, how = list(ids)[0], 'exact'
                else:
                    scored = sorted(((difflib.SequenceMatcher(None, n, k).ratio(), k) for k in idx),
                                    reverse=True)[:2]
                    if scored and scored[0][0] >= MIN_RATIO and (len(scored) == 1 or scored[0][0] - scored[1][0] >= 0.06):
                        cand = idx[scored[1][1]] if False else idx[scored[0][1]]
                        if len(cand) == 1:
                            code, how = list(cand)[0], 'fuzzy %.2f "%s"' % (scored[0][0], scored[0][1])
            if not code:
                print('   ?? %-28r  norm=%r' % (ln['t'], n))
                continue
            used.add(n)
            hits.append({'c': code,
                         'x': round(ln['x'] / SCALE / W, 4), 'y': round(ln['y'] / SCALE / H, 4),
                         'w': round(ln['w'] / SCALE / W, 4), 'h': round(ln['h'] / SCALE / H, 4)})
            print('   %-28r -> %-7s %-16s [%s]' % (ln['t'], code, byid[code]['name'], how))
        ch['h'] = hits
        total += len(hits)

    out = os.path.join(ROOT, 'data', 'moh.js')
    with io.open(out, 'w', encoding='utf-8') as f:
        f.write('window.HUYET_MOH=')
        json.dump(charts, f, ensure_ascii=False, separators=(',', ':'))
        f.write(';\n')
    print('\ntong %d vung cham, %.1f KB' % (total, os.path.getsize(out) / 1024.0))


if __name__ == '__main__':
    main()
