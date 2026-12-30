# -*- coding: utf-8 -*-
"""Tách asset từ bộ thiết kế mới của người dùng (IMG_3038 logo, IMG_3040 poster 9 vùng).

Ra:
  icons/logo-emblem.png    emblem tròn (nền trong suốt) 512px
  icons/apple-touch-icon.png / icon-180 / 192 / 512 / 1024
  images/bp/<key>.png      9 ảnh minh hoạ vùng (nền trắng), ~340px
"""
import os
from PIL import Image, ImageDraw, ImageFilter

REF = os.path.join(os.environ['TEMP'], 'opencode', 'hv8-ref')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ICONS = os.path.join(ROOT, 'icons')
BP = os.path.join(ROOT, 'images', 'bp')
os.makedirs(BP, exist_ok=True)


def white_bbox(im, box, thr=246):
    """bbox của vùng không-trắng trong box (ảnh RGB)."""
    sub = im.crop(box).convert('RGB')
    w, h = sub.size
    px = sub.load()
    minx, miny, maxx, maxy = w, h, -1, -1
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            if r < thr or g < thr or b < thr:
                if x < minx: minx = x
                if y < miny: miny = y
                if x > maxx: maxx = x
                if y > maxy: maxy = y
    if maxx < 0:
        return None
    return (box[0] + minx, box[1] + miny, box[0] + maxx + 1, box[1] + maxy + 1)


def emblem():
    src = Image.open(os.path.join(REF, 'IMG_3038.jpeg')).convert('RGB')
    bb = white_bbox(src, (0, 0, src.width, 400))
    print('emblem bbox', bb, 'size', bb[2] - bb[0], bb[3] - bb[1])
    im = src.crop(bb)
    # vuông hoá
    s = max(im.size)
    sq = Image.new('RGB', (s, s), (255, 255, 255))
    sq.paste(im, ((s - im.width) // 2, (s - im.height) // 2))
    sq = sq.resize((1024, 1024), Image.LANCZOS)
    # mask tròn (thu 1.5% để bỏ viền trắng JPEG)
    mask = Image.new('L', (1024, 1024), 0)
    d = ImageDraw.Draw(mask)
    d.ellipse((12, 12, 1012, 1012), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(1.2))
    out = sq.convert('RGBA')
    out.putalpha(mask)
    out.save(os.path.join(ICONS, 'logo-emblem.png'))
    out.resize((512, 512), Image.LANCZOS).save(os.path.join(ICONS, 'logo-512.png'))
    for name, size in [('apple-touch-icon.png', 180), ('icon-180.png', 180), ('icon-192.png', 192),
                       ('icon-512.png', 512), ('icon-1024.png', 1024)]:
        # icon PWA: emblem trên nền kem
        base = Image.new('RGB', (size, size), (251, 247, 238))
        e = out.resize((int(size * 0.86), int(size * 0.86)), Image.LANCZOS)
        base.paste(e, ((size - e.width) // 2, (size - e.height) // 2), e)
        base.save(os.path.join(ICONS, name))
    print('icons written')


CELLS = [
    ('dau-mat',    (18, 128, 288, 462)),
    ('dinh-dau',   (292, 128, 560, 462)),
    ('nguc-bung',  (562, 128, 842, 462)),
    ('lung',       (18, 466, 288, 792)),
    ('tay-truoc',  (292, 466, 560, 792)),
    ('tay-sau',    (562, 466, 842, 792)),
    ('chan-truoc', (18, 796, 288, 1122)),
    ('chan-trong', (292, 796, 560, 1122)),
    ('ban-chan',   (562, 796, 842, 1122)),
]


def inner_of(cell):
    return (cell[0] + 5, cell[1] + 50, cell[2] - 5, cell[3] - 8)


def bodyparts():
    src = Image.open(os.path.join(REF, 'IMG_3040.jpeg')).convert('RGB')
    print('poster size', src.size)
    for key, cell in CELLS:
        inner = inner_of(cell)
        bb = white_bbox(src, inner)
        if not bb:
            print('!! empty', key)
            continue
        pad = 4
        bb = (max(inner[0], bb[0] - pad), max(inner[1], bb[1] - pad),
              min(inner[2], bb[2] + pad), min(inner[3], bb[3] + pad))
        im = src.crop(bb)
        # nền trắng sạch + vuông 4:3
        w, h = im.size
        canvas = Image.new('RGB', (int(h * 1.16) if h * 1.16 > w else w, int(h)), (255, 255, 255))
        x = (canvas.width - w) // 2
        canvas.paste(im, (x, 0))
        target_h = 300
        canvas = canvas.resize((round(canvas.width * target_h / canvas.height), target_h), Image.LANCZOS)
        canvas.save(os.path.join(BP, key + '.png'), optimize=True)
        print('%-11s crop=%s -> %dx%d %d B' % (key, bb, canvas.width, canvas.height,
                                               os.path.getsize(os.path.join(BP, key + '.png'))))


if __name__ == '__main__':
    emblem()
    bodyparts()
