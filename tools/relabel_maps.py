# -*- coding: utf-8 -*-
"""Rebuild data/maps.js with VIETNAMESE labels for every neighbour acupoint.

Input : sources/maps_raw.json (sanitized vmd SVGs, codes as labels — harvest_vmd_maps.py)
        sources/merged.json (Vietnamese names)
Output: data/maps.js  window.HUYET_MAPS = {CODE: "<svg…>"}

The base figure, dots and the red pin/label of the current point stay exactly as
the source draws them; only the little code texts (LI1, TE5 …) are re-placed as
Vietnamese names (colour by kinh) with white halos, greedy collision avoidance
around dots / pin / other texts, and the original anchor links kept.
"""
import os, re, json, math

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "sources")
RAW = os.path.join(SRC, "maps_raw.json")
OUT = os.path.join(ROOT, "data", "maps.js")

PAL = {'LU': '#0e7490', 'LI': '#b45309', 'ST': '#be185d', 'SP': '#6d28d9', 'HT': '#dc2626', 'SI': '#c2410c',
       'BL': '#0369a1', 'KI': '#4338ca', 'PC': '#9f1239', 'TE': '#7c3aed', 'GB': '#15803d', 'LR': '#0f766e',
       'CV': '#9a3412', 'GV': '#1d4ed8', 'EX': '#475569'}

ANCHOR = re.compile(r'<a href="#/huyet/([A-Z0-9\-]+)"><g style="cursor:pointer;"><title>[^<]*</title><circle ([^>]*?)/><text [^>]*>[^<]*</text></g></a>')
CIRCLE = re.compile(r'cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"')
TEXT = re.compile(r'<text ([^>]*)>([^<]*)</text>')


def text_width(s, fs):
    w = 0.0
    for ch in s:
        if ch == ' ':
            w += 0.30 * fs
        elif ch.isupper():
            w += 0.64 * fs
        elif ch in 'iljIl1|.,:;':
            w += 0.30 * fs
        else:
            w += 0.53 * fs
    return w + 2.0


def inter(a, b):
    return not (a[2] <= b[0] or b[2] <= a[0] or a[3] <= b[1] or b[3] <= a[1])


def inflate(r, d):
    return (r[0] - d, r[1] - d, r[2] + d, r[3] + d)


def parse_attr(attrs, name):
    m = re.search(name + r'="([^"]*)"', attrs)
    return m.group(1) if m else ''


def relabel(code, svg, pts):
    labels = []
    for m in ANCHOR.finditer(svg):
        c = m.group(1)
        cm = CIRCLE.search(m.group(2))
        if not cm:
            continue
        cx, cy = float(cm.group(1)), float(cm.group(2))
        nm = (pts.get(c) or {}).get('name') or c
        k = (pts.get(c) or {}).get('k') or 'EX'
        labels.append({'code': c, 'name': nm, 'cx': cx, 'cy': cy, 'k': k})
    if not labels:
        return svg

    # --- fixed obstacles: title band, legend band, pin + pin label rect, other texts, dots
    obst = [(0, 0, 420, 34), (0, 431, 420, 455)]
    pin = re.search(r'<circle cx="([\d.]+)" cy="([\d.]+)" r="6\.5" fill="#dc2626"', svg)
    if pin:
        px, py = float(pin.group(1)), float(pin.group(2))
        obst.append((px - 13, py - 13, px + 13, py + 13))
    for rm in re.finditer(r'<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"[^>]*fill="#7f1d1d"', svg):
        x, y, w, h = map(float, rm.groups())
        obst.append((x - 2, y - 2, x + w + 2, y + h + 2))
    # other (non-anchor) texts besides title/legend/pin label
    body = ANCHOR.sub('', svg)
    for tm in TEXT.finditer(body):
        attrs, txt = tm.group(1), tm.group(2)
        if 'fill="#fde68a"' in attrs:
            continue
        y = float(parse_attr(attrs, 'y') or 0)
        x = float(parse_attr(attrs, 'x') or 0)
        fs = float(parse_attr(attrs, 'font-size') or 10)
        if y < 34 or y > 431:
            continue
        w = text_width(txt, fs)
        anc = parse_attr(attrs, 'text-anchor') or 'start'
        x0 = x - w / 2 if anc == 'middle' else (x - w if anc == 'end' else x)
        obst.append((x0 - 1, y - fs * 0.95, x0 + w + 1, y + fs * 0.3))

    for lb in labels:
        obst.append((lb['cx'] - 6.5, lb['cy'] - 6.5, lb['cx'] + 6.5, lb['cy'] + 6.5))

    dense = len(labels) > 55
    FS = 6.9 if dense else 7.5
    placed = []
    out_labels = []

    def rect_for(x, y, w, anchor):
        if anchor == 'end':
            return (x - w, y - FS * 0.95, x, y + FS * 0.28)
        return (x, y - FS * 0.95, x + w, y + FS * 0.28)

    def fits(r):
        if r[0] < 4 or r[2] > 416 or r[1] < 34 or r[3] > 431:
            return False
        for o in obst:
            if inter(r, o):
                return False
        for p in placed:
            if inter(r, inflate(p, 1.0)):
                return False
        return True

    labels.sort(key=lambda l: (l['cy'], l['cx']))
    for lb in labels:
        nm = lb['name']
        w = text_width(nm, FS)
        cx, cy = lb['cx'], lb['cy']
        # candidate (x, y, anchor, leader)
        cands = []
        # right / left at several vertical nudges
        for dy in (2.8, -4.5, 9.5, -11, 15, -17, 21, 26):
            cands.append((cx + 8, cy + dy, 'start', False))
            cands.append((cx - 8, cy + dy, 'end', False))
        chosen = None
        for x, y, anc, lead in cands:
            r = rect_for(x, y, w, anc)
            if fits(r):
                chosen = (x, y, anc, lead, r)
                break
        if chosen is None:
            # external callout: stack in the outer margin with a leader line
            side = 'L' if cx < 210 else 'R'
            for k in range(0, 22):
                for sgn in ((1, -1) if k else (1,)):
                    y = cy + sgn * k * (FS + 3.2)
                    if side == 'L':
                        x, anc = 10, 'start'
                    else:
                        x, anc = 410, 'end'
                    r = rect_for(x, y, w, anc)
                    if fits(r):
                        # leader from dot to the nearest label edge
                        if side == 'L':
                            lx0, lx1 = cx - 6, r[0]
                        else:
                            lx0, lx1 = cx + 6, r[2]
                        chosen = (x, y, anc, (lx0, cy, lx1, y - FS * 0.32), r)
                        break
                if chosen:
                    break
        if chosen is None:
            # last resort: right of the dot, accepted with possible overlap
            x, y, anc = cx + 8, cy + 2.8, 'start'
            chosen = (x, y, anc, False, rect_for(x, y, w, anc))
        x, y, anc, lead, r = chosen
        placed.append(r)
        out_labels.append({'code': lb['code'], 'name': nm, 'x': x, 'y': y, 'anchor': anc, 'color': PAL.get(lb['k'], '#475569'), 'lead': lead})

    # --- rebuild: strip old anchor texts, rewrite titles
    def fix_anchor(m):
        c = m.group(1)
        circle = m.group(2)
        nm = (pts.get(c) or {}).get('name') or c
        return '<a href="#/huyet/%s"><g style="cursor:pointer;"><title>%s · %s — chạm để mở hồ sơ</title><circle %s/></g></a>' % (c, c, nm, circle)

    svg2 = ANCHOR.sub(fix_anchor, svg)

    # --- labels group (each label is its own link, drawn above everything)
    parts = ['<g class="vnl">']
    for lb in out_labels:
        if lb['lead']:
            lx0, ly0, lx1, ly1 = lb['lead']
            parts.append('<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="#94a3b8" stroke-width="0.7" stroke-dasharray="2 2"/>' % (lx0, ly0, lx1, ly1))
        parts.append('<a href="#/huyet/%s"><text x="%.1f" y="%.1f" text-anchor="%s" font-size="%s" font-weight="700" fill="%s" stroke="#fffdf8" stroke-width="2.4" stroke-linejoin="round" paint-order="stroke" style="cursor:pointer">%s</text></a>'
                     % (lb['code'], lb['x'], lb['y'], lb['anchor'], ('%.1f' % FS), lb['color'], lb['name'].replace('&', '&amp;')))
    parts.append('</g>')
    svg2 = svg2.replace('</svg>', ''.join(parts) + '</svg>')
    return svg2


def main():
    raw = json.load(open(RAW, encoding="utf-8"))
    merged = json.load(open(os.path.join(SRC, "merged.json"), encoding="utf-8"))
    pts = {p["code"]: p for p in merged["points"]}
    out = {}
    for code, svg in raw.items():
        out[code] = relabel(code, svg, pts)
    with open(OUT, "w", encoding="utf-8") as f:
        f.write("window.HUYET_MAPS=%s;\n" % json.dumps(out, ensure_ascii=False, separators=(",", ":")))
    print("relabelled maps:", len(out), "size %.2f MB" % (os.path.getsize(OUT) / 1e6))


if __name__ == "__main__":
    main()
