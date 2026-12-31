# -*- coding: utf-8 -*-
"""Sua vai nhan bi OCR gan sai ma (da soat tay tren ban in).

  lung-mong : nhan "Hoan khieu" bi gan BL34 (Ha lieu) -> GB30
  nguc-bung : nhan "Trung cuc" bi gan CV12 (Trung quan) -> CV3
"""
import io
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

FIX = [
    ('lung-mong', 'BL34', 'GB30', 0.14, 0.82),
    ('nguc-bung', 'CV12', 'CV3', 0.87, 0.83),
]


def main():
    p = os.path.join(ROOT, 'data', 'moh.js')
    s = io.open(p, encoding='utf-8').read()
    charts = json.loads(s[s.find('['):s.rfind(']') + 1])
    for ck, frm, to, ax, ay in FIX:
        ch = [c for c in charts if c['k'] == ck][0]
        best, bd = None, 9
        for h in ch['h']:
            if h['c'] != frm:
                continue
            cx, cy = h['x'] + h['w'] / 2, h['y'] + h['h'] / 2
            d = abs(cx - ax) + abs(cy - ay)
            if d < bd:
                best, bd = h, d
        if not best:
            print('  ! khong thay %s trong %s' % (frm, ck))
            continue
        print('  %-10s %s -> %s  (o giua %.2f,%.2f, d=%.2f)' % (ck, frm, to, best['x'] + best['w'] / 2,
                                                              best['y'] + best['h'] / 2, bd))
        best['c'] = to
    with io.open(p, 'w', encoding='utf-8') as f:
        f.write('window.HUYET_MOH=')
        json.dump(charts, f, ensure_ascii=False, separators=(',', ':'))
        f.write(';\n')
    tot = sum(len(c['h']) for c in charts)
    print('ghi %s, %d vung cham' % (p, tot))


if __name__ == '__main__':
    main()
