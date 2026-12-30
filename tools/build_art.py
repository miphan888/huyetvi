# -*- coding: utf-8 -*-
"""Tach asset tu bo thiet ke cua nguoi dung (IMG_3038 logo).

Ra:
  icons/logo-emblem.png    emblem tron (nen trong suot) 1024px
  icons/logo-512.png
  icons/apple-touch-icon.png / icon-180 / 192 / 512 / 1024

Anh minh hoa 9 vung (poster IMG_3040) da bo - vi tri huyet tren do sai, thay
bang anh Atlas NRICM 2020 (xem tools/build_plates.py).
"""
import os

from PIL import Image, ImageDraw, ImageFilter

REF = os.path.join(os.environ['TEMP'], 'opencode', 'hv8-ref')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ICONS = os.path.join(ROOT, 'icons')


def white_bbox(im, box, thr=246):
    """bbox cua vung khong-trang trong box (anh RGB)."""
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
    s = max(im.size)
    sq = Image.new('RGB', (s, s), (255, 255, 255))
    sq.paste(im, ((s - im.width) // 2, (s - im.height) // 2))
    sq = sq.resize((1024, 1024), Image.LANCZOS)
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
        base = Image.new('RGB', (size, size), (251, 247, 238))
        e = out.resize((int(size * 0.86), int(size * 0.86)), Image.LANCZOS)
        base.paste(e, ((size - e.width) // 2, (size - e.height) // 2), e)
        base.save(os.path.join(ICONS, name))
    print('icons written')


if __name__ == '__main__':
    emblem()
