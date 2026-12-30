# -*- coding: utf-8 -*-
"""Toạ độ điểm chạm trên ảnh minh hoạ vùng (do người dùng thiết kế).

Quy trình: phóng 6x ảnh vùng -> OCR (Windows.Media.Ocr qua tools/ocr.ps1) -> khớp
tên nhãn (bỏ dấu, chịu lỗi OCR) với tên huyệt của vùng -> xuất data/hotspots.js

    window.HUYET_HOT = { "dau-mat": [{c:"LI4", x,y,w,h}, ...] }   // tỉ lệ 0..1 của ảnh
"""
import io, json, os, subprocess, sys, tempfile
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BP = os.path.join(ROOT, 'images', 'bp')
OCR = os.path.join(ROOT, 'tools', 'ocr.ps1')
OUT = os.path.join(ROOT, 'data', 'hotspots.js')
SCALE = 6


def rd(p):
    return io.open(p, encoding='utf-8').read()


def points():
    s = rd(os.path.join(ROOT, 'data', 'huyet.js'))
    return json.loads(s[s.find('['):s.rfind(']') + 1])


def regions():
    s = rd(os.path.join(ROOT, 'data', 'regions.js'))
    return json.loads(s[s.find('['):s.rfind(']') + 1])


def norm(t):
    t = t.lower().replace('đ', 'd')
    out = []
    for ch in t:
        d = __import__('unicodedata').normalize('NFD', ch)
        base = ''.join(c for c in d if not __import__('unicodedata').combining(c))
        out.append(base)
    t = ''.join(out)
    t = ''.join(ch if ('a' <= ch <= 'z' or ch == ' ') else ' ' for ch in t)
    return ' '.join(t.split())


def lev(a, b):
    if a == b:
        return 0
    if not a:
        return len(b)
    if not b:
        return len(a)
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]


def ratio(a, b):
    if not a or not b:
        return 0.0
    return 1.0 - lev(a, b) / max(len(a), len(b))


def ocr(path):
    tmp = os.path.join(tempfile.gettempdir(), 'opencode', 'ocr-out.json')
    subprocess.run(['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', OCR,
                    '-ImagePath', path, '-OutPath', tmp], check=True, capture_output=True)
    raw = io.open(tmp, encoding='utf-8').read().strip()
    return json.loads(raw) if raw else []



# nhãn OCR đọc sai hoàn toàn -> mã huyệt (soát tay từ sources/_hot_left.txt)
OVERRIDE = {
    'dau-mat': {'ttbqch': 'ST2'},
    'tay-truoc': {'kh ng t i': 'LU6', 'thong ij': 'HT5', 'gian sir': 'PC5', 'oqi ling': 'PC7', 'khuyet': 'LU7'},
    'tay-sau': {'ng ql quan': 'TE5', 'hqpc c': 'LI4'},
    'chan-truoc': {'he cv hu': 'ST39', 'thuqng cv hv': 'ST37'},
    'chan-trong': {'tic ngu': 'LR10'},
    'ban-chan': {'dei den': 'LR1', 'than mech': 'BL62', 'giai khe': 'ST41'},
}

def main():
    P = {p['id']: p for p in points()}
    REG = regions()
    only = sys.argv[1] if len(sys.argv) > 1 else ''
    result = {}
    total_hit = total_labels = 0

    for r in REG:
        if only and r['k'] != only:
            if os.path.exists(OUT):
                prev = json.loads(rd(OUT).split('=', 1)[1].rstrip(';\n'))
                result[r['k']] = prev.get(r['k'], [])
            continue
        img = os.path.join(BP, r['k'] + '.jpg')
        im = Image.open(img)
        W, H = im.size
        big = im.convert('L').resize((W * SCALE, H * SCALE), Image.LANCZOS)
        big = big.filter(ImageFilter.UnsharpMask(radius=3, percent=180, threshold=2))
        tmp = os.path.join(tempfile.gettempdir(), 'opencode', 'ocr-src.png')
        big.save(tmp)
        lines = ocr(tmp)

        cand = []
        for pt in P.values():
            cand.append((pt['id'], norm(pt['name']), 1 if pt['id'] in r['pts'] else 0))
        ov = OVERRIDE.get(r['k'], {})
        scored = []
        for li, ln in enumerate(lines):
            t = norm(ln['t'])
            if len(t) < 3:
                continue
            if t in ov:
                scored.append((2.0, li, ov[t], t, ''))
                continue
            for code, nm, inreg in cand:
                if t == nm:
                    base = 1.0
                elif len(t) >= 5 and len(nm) >= 5 and (t.startswith(nm) or nm.startswith(t)):
                    base = 0.9
                else:
                    base = max(ratio(t, nm), ratio(t.replace(' ', ''), nm.replace(' ', '')))
                # huyệt ngoài vùng phải khớp chắc hơn (tránh nhãn cụt)
                if base < (0.86 if not inreg else 0.78):
                    continue
                scored.append((round(base + 0.06 * inreg, 4), li, code, t, nm))
        scored.sort(reverse=True)
        used_l, used_c, hits = set(), set(), []
        for s, li, code, t, nm in scored:
            if li in used_l or code in used_c:
                continue
            used_l.add(li)
            used_c.add(code)
            ln = lines[li]
            hits.append({'c': code, 'x': round(ln['x'] / SCALE / W, 4), 'y': round(ln['y'] / SCALE / H, 4),
                         'w': round(ln['w'] / SCALE / W, 4), 'h': round(ln['h'] / SCALE / H, 4),
                         '_t': t, '_s': round(s, 2)})
        result[r['k']] = hits
        total_hit += len(hits)
        total_labels += len(lines)
        print('%-11s labels=%-3d matched=%-3d / %d points' % (r['k'], len(lines), len(hits), len(r['pts'])))
        for h in hits:
            print('     %-8s %-22s %s' % (h['c'], h['_t'], h['_s']))

    clean = {k: [{kk: vv for kk, vv in h.items() if not kk.startswith('_')} for h in v] for k, v in result.items()}
    with io.open(OUT, 'w', encoding='utf-8') as f:
        f.write('window.HUYET_HOT=')
        json.dump(clean, f, ensure_ascii=False, separators=(',', ':'))
        f.write(';\n')
    print('\ntotal matched %d / %d labels; file %.1f KB' % (total_hit, total_labels, os.path.getsize(OUT) / 1024.0))


if __name__ == '__main__':
    main()
