# -*- coding: utf-8 -*-
"""Build data/regions.js — 9 body-part maps (bản đồ huyệt theo bộ phận).

Source: sources/maps_raw.json (per-point SVG drawn by Việt Minh Đường). Every map
variant of one region contains the same anatomy + the same set of clickable
neighbours; the point itself is drawn as the red "active pin". For a region map we
keep one variant, turn that pin into a normal clickable anchor, and drop the glow.

Output: window.HUYET_REGIONS = [{k,ten,tenFull,sub,part,svg,pts:[CODE,...]}]
"""
import json, io, os, re, html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'sources', 'maps_raw.json')
PTS = os.path.join(ROOT, 'data', 'huyet.js')
OUT = os.path.join(ROOT, 'data', 'regions.js')

REGION_DEFS = [
    dict(match='Đầu, Mặt & Ngũ Quan', key='dau-mat', part='Đầu & mặt',
         ten='Đầu – mặt (chính diện)', sub='Ngũ quan: mắt, mũi, miệng, tai'),
    dict(match='Đỉnh Đầu, Sau Tai & Cổ Gáy', key='dinh-dau', part='Đầu & mặt',
         ten='Đỉnh đầu – sau tai – gáy', sub='Đốc mạch, Bàng quang, Đởm vùng chẩm'),
    dict(match='Ngực, Thượng Vị & Bụng Dưới', key='nguc-bung', part='Thân trước',
         ten='Ngực – thượng vị – bụng dưới', sub='Nhâm – Vị – Thận – Tỳ'),
    dict(match='Lưng, Cột Sống & Hệ Bối Du', key='lung', part='Thân sau',
         ten='Lưng – cột sống – bối du', sub='Đốc mạch & hệ huyệt Bối du'),
    dict(match='Mặt Trước Cánh Tay, Cẳng Tay & Cổ Tay', key='tay-truoc', part='Tay',
         ten='Cánh tay – cổ tay (mặt trước)', sub='Ba kinh âm tay: Phế, Tâm, Tâm bào'),
    dict(match='Mu Bàn Tay & Mặt Ngoài Cẳng Tay', key='tay-sau', part='Tay',
         ten='Bàn tay – cẳng tay (mu, ngoài)', sub='Ba kinh dương tay: Đại trường, Tiểu trường, Tam tiêu'),
    dict(match='Đùi, Đầu Gối & Mặt Trước – Ngoài Cẳng Chân', key='chan-truoc', part='Chân',
         ten='Đùi – gối – cẳng chân (trước, ngoài)', sub='Vị – Đởm – Bàng quang'),
    dict(match='Mặt Trong Đùi, Cẳng Chân & Mắt Cá Trong', key='chan-trong', part='Chân',
         ten='Mặt trong đùi – cẳng chân', sub='Tỳ – Can – Thận'),
    dict(match='Mu Bàn Chân & Gan Bàn Chân', key='ban-chan', part='Chân',
         ten='Bàn chân (mu & gan bàn chân)', sub='Thái xung – Dũng tuyền – Bát phong'),
]


def title(s):
    m = re.search(r'<text x="210" y="26"[^>]*>(.*?)</text>', s, re.S)
    return html.unescape(re.sub('<[^>]+>', '', m.group(1))).strip() if m else ''


def anchors(s):
    return re.findall(r'#/huyet/([A-Za-z0-9\-]+)', s)


def main():
    raw = json.load(io.open(RAW, encoding='utf-8'))
    ptsjs = io.open(PTS, encoding='utf-8').read()
    pts = json.loads(ptsjs[ptsjs.find('['):ptsjs.rfind(']') + 1])
    name = {p['id']: p['name'] for p in pts}

    by_title = {}
    for code, svg in raw.items():
        by_title.setdefault(title(svg), []).append(code)

    out = []
    for d in REGION_DEFS:
        hits = [t for t in by_title if d['match'] in t]
        assert len(hits) == 1, (d['match'], hits)
        t = hits[0]
        members = sorted(by_title[t])
        # representative: the variant that also exposes the most anchors (all equal)
        rep = max(members, key=lambda c: len(set(anchors(raw[c]))))
        svg = raw[rep]

        # 1) drop the "active pin" glow gradient defs
        svg = re.sub(r'<defs>\s*<radialGradient id="vmdPinGlow_[^"]+".*?</defs>', '', svg, flags=re.S)
        # 2) replace the active pin block by a normal clickable anchor for `rep`
        m = re.search(r'<!-- Active Selected Acupoint Pin -->\s*'
                      r'<circle cx="([\d.]+)" cy="([\d.]+)" r="22"[^/]*/>.*?(?=</svg>)', svg, re.S)
        assert m, 'pin not found for ' + rep
        cx, cy = m.group(1), m.group(2)
        nm = name.get(rep, rep)
        anchor = ('<a href="#/huyet/%s"><g style="cursor:pointer;"><title>%s – %s — Bấm để xem vị trí, công dụng và mở trang huyệt</title>'
                  '<circle cx="%s" cy="%s" r="5.2" fill="#0f766e" stroke="#fff" stroke-width="1.6"/>'
                  '<text x="%.1f" y="%.1f" font-size="9.5" font-weight="700" fill="#134e4a">%s</text></g></a>'
                  % (rep, rep, html.escape(nm), cx, cy, float(cx) + 8.0, float(cy) + 3.5, rep))
        svg = svg[:m.start()] + anchor + svg[m.end():]
        # 3) aria-label + drop build-only inline size
        svg = re.sub(r'aria-label="[^"]*"', 'aria-label="Bản đồ huyệt – %s"' % html.escape(t), svg, count=1)
        svg = re.sub(r'\sstyle="(?:width|height)[^"]*"', '', svg)

        codes = sorted(set(anchors(svg)))
        out.append(dict(k=d['key'], ten=d['ten'], tenFull=t, sub=d['sub'], part=d['part'],
                        svg=svg, pts=codes))
        print('%-12s %-42s %3d anchors  %6.1f KB' % (d['key'], d['ten'], len(codes), len(svg) / 1024.0))

    with io.open(OUT, 'w', encoding='utf-8') as f:
        f.write('window.HUYET_REGIONS=')
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
        f.write(';\n')
    total = sum(len(r['svg']) for r in out)
    print('regions:', len(out), 'points covered:', len({c for r in out for c in r['pts']}), 'size %.1f KB' % (total / 1024.0))


if __name__ == '__main__':
    main()
