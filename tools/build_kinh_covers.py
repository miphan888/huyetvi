# -*- coding: utf-8 -*-
"""Cat anh bia 14 duong kinh: chi giu phan hinh ve (bo cot chu va tieu de do).

  data/img/kinhvn/<K>.jpg -> data/img/kinhvn-cover/<K>.jpg
"""
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'data', 'img', 'kinhvn')
OUT = os.path.join(ROOT, 'data', 'img', 'kinhvn-cover')
WORK = 600


def runs(profile, min_gap):
    out, start = [], None
    for i, v in enumerate(profile):
        if v and start is None:
            start = i
        elif not v and start is not None:
            out.append([start, i])
            start = None
    if start is not None:
        out.append([start, len(profile)])
    merged = []
    for r in out:
        if merged and r[0] - merged[-1][1] < min_gap:
            merged[-1][1] = r[1]
        else:
            merged.append(r)
    return merged


def main():
    os.makedirs(OUT, exist_ok=True)
    for f in sorted(os.listdir(SRC)):
        if not f.lower().endswith('.jpg'):
            continue
        im = Image.open(os.path.join(SRC, f)).convert('RGB')
        W, H = im.size
        small = im.resize((WORK, max(1, round(H * WORK / W))), Image.BILINEAR)
        a = np.asarray(small).astype(np.int16)
        r, g, b = a[:, :, 0], a[:, :, 1], a[:, :, 2]
        dark = a.max(axis=2) < 235
        red = (r > 130) & (r - g > 45) & (r - b > 45)
        ink = dark & ~red
        sh, sw = ink.shape
        cols = runs(ink.mean(axis=0) > 0.012, max(2, int(sw * 0.015)))
        if not cols:
            crop = im
        else:
            c0, c1 = max(cols, key=lambda t: int(ink[:, t[0]:t[1]].sum()))
            rows = runs(ink[:, c0:c1].mean(axis=1) > 0.012, max(2, int(sh * 0.02)))
            r0, r1 = max(rows, key=lambda t: t[1] - t[0]) if rows else (0, sh)
            pad = int(min(c1 - c0, r1 - r0) * 0.05)
            sx, sy = W / float(sw), H / float(sh)
            box = (max(0, int((c0 - pad) * sx)), max(0, int((r0 - pad) * sy)),
                   min(W, int((c1 + pad) * sx)), min(H, int((r1 + pad) * sy)))
            crop = im.crop(box)
        if crop.width > 640:
            crop = crop.resize((640, max(1, round(crop.height * 640 / crop.width))), Image.LANCZOS)
        crop.save(os.path.join(OUT, f), 'JPEG', quality=86, optimize=True)
    total = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
    print('kinh cover: %d, %.2f MB' % (len(os.listdir(OUT)), total / 1048576.0))


if __name__ == '__main__':
    main()
