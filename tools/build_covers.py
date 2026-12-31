# -*- coding: utf-8 -*-
"""Cat anh dai dien (cover) cho tung huyet tu anh Atlas NRICM.

Anh Atlas la trang ghep nhieu anh + chu thich. Cach lam:
  1. Tim cac cham danh dau huyet (cham xanh / vang) tren anh.
  2. Lay cua so 4:3 quanh cum cham day nhat -> dung vung huyet, bo chu thich.
  3. Khong tim thay cham -> cat panel lon nhat (theo vet muc).
Luu JPEG nhe: data/img/cover/<CODE>.jpg (rong <= 560px).
"""
import io
import json
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'data', 'img', 'cover')
WORK = 480          # do rong lam viec
ASPECT = 4 / 3.0
PAD = 0.06


def load_points():
    s = io.open(os.path.join(ROOT, 'data', 'huyet.js'), encoding='utf-8').read()
    return json.loads(s[s.find('['):s.rfind(']') + 1])


def marker_mask(a):
    r, g, b = a[:, :, 0], a[:, :, 1], a[:, :, 2]
    mx = a.max(axis=2)
    mn = a.min(axis=2)
    blue = (b > 150) & (b - r > 60) & (b - g > 40)
    yellow = (r > 170) & (g > 150) & (r - b > 70) & (g - b > 60) & (abs(r - g) < 60)
    return (blue | yellow) & (mx - mn > 60)


def clusters(ys, xs, cell):
    """Gom diem thanh cum theo luoi o vuong."""
    if len(ys) == 0:
        return []
    grid = {}
    for y, x in zip(ys, xs):
        key = (y // cell, x // cell)
        grid.setdefault(key, []).append((y, x))
    out = []
    for pts in grid.values():
        arr = np.array(pts)
        out.append((len(pts), arr[:, 1].mean(), arr[:, 0].mean()))
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    pts = load_points()
    used_marker = 0
    LUM = {}
    for p in pts:
        code = p['id']
        src = ((p.get('hinh') or {}).get('nricm') or '')
        if not src:
            continue
        path = os.path.join(ROOT, src.replace('/', os.sep))
        if not os.path.exists(path):
            continue
        try:
            im = Image.open(path).convert('RGB')
        except Exception:
            continue
        W, H = im.size
        small = im.resize((WORK, max(1, round(H * WORK / W))), Image.BILINEAR)
        a = np.asarray(small).astype(np.int16)
        sh, sw = a.shape[0], a.shape[1]

        sat = a.max(axis=2) - a.min(axis=2)
        m = marker_mask(a)
        ys, xs = np.nonzero(m)
        win_w = int(sw * 0.52)
        win_h = int(win_w / ASPECT)
        if win_h > sh:
            win_h = sh
            win_w = int(win_h * ASPECT)
        cx, cy = sw / 2.0, sh / 2.0
        best = None
        if len(xs) >= 4:
            for cnt, mx, my in sorted(clusters(ys, xs, max(8, win_w // 6)), key=lambda t: -t[0])[:6]:
                x0 = min(max(0, mx - win_w / 2), sw - win_w)
                y0 = min(max(0, my - win_h / 2), sh - win_h)
                # dem lai so cham trong cua so
                inside = ((xs >= x0) & (xs < x0 + win_w) & (ys >= y0) & (ys < y0 + win_h)).sum()
                if best is None or inside > best[0]:
                    best = (inside, x0, y0)
        if best and best[0] >= 3:
            x0, y0 = best[1], best[2]
            used_marker += 1
        else:
            # fallback: khung noi dung lon nhat
            dark = a.max(axis=2) < 238
            colp = dark.mean(axis=0) > 0.02
            runs, st = [], None
            for i, v in enumerate(colp):
                if v and st is None:
                    st = i
                elif not v and st is not None:
                    runs.append((st, i))
                    st = None
            if st is not None:
                runs.append((st, sw))
            bestc = max(runs, key=lambda r: r[1] - r[0]) if runs else (0, sw)
            c0, c1 = bestc
            rows = dark[:, c0:c1].mean(axis=1) > 0.02
            rr, st = [], None
            for i, v in enumerate(rows):
                if v and st is None:
                    st = i
                elif not v and st is not None:
                    rr.append((st, i))
                    st = None
            if st is not None:
                rr.append((st, sh))
            r0, r1 = max(rr, key=lambda r: r[1] - r[0]) if rr else (0, sh)
            w = c1 - c0
            h = r1 - r0
            if c1 - c0 < win_w:
                w = min(sw, win_w)
                c0 = min(max(0, (c0 + c1 - w) // 2), sw - w)
                c1 = c0 + w
            if h < win_h:
                h = min(sh, win_h)
                r0 = min(max(0, (r0 + r1 - h) // 2), sh - h)
                r1 = r0 + h
            x0 = y0 = None
            x0, y0 = c0, r0
            win_w, win_h = c1 - c0, r1 - r0

        # cat bot chu thich (Figure N) va bam sat vung anh trong cua so
        x0, y0 = int(x0), int(y0)
        win_w, win_h = int(win_w), int(win_h)
        win_h = int(win_h * 0.90)
        sub = sat[y0:y0 + win_h, x0:x0 + win_w]
        if sub.size:
            cf = (sub > 18).mean(axis=0) > 0.25
            rf = (sub > 18).mean(axis=1) > 0.25
            ci = np.nonzero(cf)[0]
            ri = np.nonzero(rf)[0]
            if len(ci) > 8 and len(ri) > 8:
                px_ = int(win_w * 0.04)
                py_ = int(win_h * 0.04)
                nx0 = x0 + max(0, ci[0] - px_)
                nx1 = x0 + min(win_w, ci[-1] + px_)
                ny0 = y0 + max(0, ri[0] - py_)
                ny1 = y0 + min(win_h, ri[-1] + py_)
                if (nx1 - nx0) > win_w * 0.5 and (ny1 - ny0) > win_h * 0.5:
                    x0, y0, win_w, win_h = nx0, ny0, nx1 - nx0, ny1 - ny0
        # giu ti le 4:3
        if win_w / max(1, win_h) < ASPECT:
            nw = int(win_h * ASPECT)
            if nw <= sw:
                x0 = min(max(0, x0 - (nw - win_w) // 2), sw - nw)
                win_w = nw
        else:
            nh = int(win_w / ASPECT)
            if nh <= sh:
                y0 = min(max(0, y0 - (nh - win_h) // 2), sh - nh)
                win_h = nh

        sx, sy = W / float(sw), H / float(sh)
        box = (int(x0 * sx), int(y0 * sy), int((x0 + win_w) * sx), int((y0 + win_h) * sy))
        crop = im.crop(box)
        if crop.width > 480:
            crop = crop.resize((480, max(1, round(crop.height * 480 / crop.width))), Image.LANCZOS)
        crop.save(os.path.join(OUT, code + '.jpg'), 'JPEG', quality=80, optimize=True)
        g = crop.convert('L').resize((32, 32), Image.BILINEAR)
        px = list(g.getdata())
        lum = int(sum(px) / len(px))
        LUM[code] = lum

    with io.open(os.path.join(ROOT, 'data', 'covers.js'), 'w', encoding='utf-8') as f:
        f.write('window.HUYET_COVERS=')
        json.dump(LUM, f, ensure_ascii=False, separators=(',', ':'), sort_keys=True)
        f.write(';\n')
    files = [f for f in os.listdir(OUT) if f.endswith('.jpg')]
    total = sum(os.path.getsize(os.path.join(OUT, f)) for f in files)
    print('cover: %d anh (%.0f%% theo cham), %.1f MB' % (len(files), 100.0 * used_marker / max(1, len(files)), total / 1048576.0))


if __name__ == '__main__':
    main()
