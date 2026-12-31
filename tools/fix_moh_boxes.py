# -*- coding: utf-8 -*-
"""Noi hop nhan tren tranh Bo Y te cho phu het chu in (ca dau/duoi).

Hop do OCR dong tra ve chi phu phan than chu (bo dau va duoi), nen khi bam vao
ten in tren tranh thi vung cham bi lech. Noi deu moi hop:
  * ngang: +5% moi ben
  * doc:   -0.18h o tren, +0.22h o duoi
Khong do vet muc (de tranh dinh nhan ben canh), khong doi mapping.
"""
import io
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UP = 0.18
DOWN = 0.22
SIDE = 0.05


def load():
    s = io.open(os.path.join(ROOT, 'data', 'moh.js'), encoding='utf-8').read()
    return json.loads(s[s.find('['):s.rfind(']') + 1])


def main():
    charts = load()
    n = 0
    for ch in charts:
        for h in ch['h']:
            w, hh = h['w'], h['h']
            x0 = max(0.0, h['x'] - w * SIDE)
            x1 = min(1.0, h['x'] + w * (1 + SIDE))
            y0 = max(0.0, h['y'] - hh * UP)
            y1 = min(1.0, h['y'] + hh * (1 + DOWN))
            h['x'] = round(x0, 4)
            h['y'] = round(y0, 4)
            h['w'] = round(x1 - x0, 4)
            h['h'] = round(y1 - y0, 4)
            n += 1
    out = os.path.join(ROOT, 'data', 'moh.js')
    with io.open(out, 'w', encoding='utf-8') as f:
        f.write('window.HUYET_MOH=')
        json.dump(charts, f, ensure_ascii=False, separators=(',', ':'))
        f.write(';\n')
    print('noi %d hop, %.1f KB' % (n, os.path.getsize(out) / 1024.0))


if __name__ == '__main__':
    main()
