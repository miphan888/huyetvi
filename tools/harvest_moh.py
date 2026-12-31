# -*- coding: utf-8 -*-
"""Tai 9 tranh huyet vi cham cuu theo Bo Y te (Benh vien Nguyen Tri Phuong).

Ra: data/img/moh/<key>.jpg + data/moh.js (danh sach tranh: key, tieu de, vung).
"""
import io
import json
import os
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUTDIR = os.path.join(ROOT, 'data', 'img', 'moh')
BASE = 'https://bvnguyentriphuong.com.vn/uploads/112023/images/'

CHARTS = [
    ('dau-truoc', 'HUYỆT-VÙNG-ĐẦU-MẶT-TRƯỚC.jpg', 'Huyệt vùng đầu (mặt trước)', ['dau-mat']),
    ('dau-ben', 'HUYỆT-VÙNG-ĐẦU-MẶT-BÊN.jpg', 'Huyệt vùng đầu (mặt bên)', ['dau-mat', 'dinh-dau']),
    ('dau-sau', 'HUYỆT-VÙNG-ĐẦU-MẶT-SAU.jpg', 'Huyệt vùng đầu (mặt sau)', ['dinh-dau']),
    ('nguc-bung', 'HUYỆT-VÙNG-NGỰC-BỤNG.jpg', 'Huyệt vùng ngực – bụng', ['nguc-bung']),
    ('lung-mong', 'HUYỆT-VÙNG-LƯNG-MÔNG.jpg', 'Huyệt vùng lưng – mông', ['lung']),
    ('tay-truoc-trong', 'HUYỆT-VÙNG-TAY-MẶT-TRƯỚC-TRONG.jpg', 'Huyệt vùng tay (mặt trước trong)', ['tay-truoc']),
    ('chan-truoc-trong', 'HUYỆT-VÙNG-CHÂN-MẶT-TRƯỚC-TRONG.jpg', 'Huyệt vùng chân (mặt trước trong)', ['chan-truoc', 'chan-trong']),
    ('chan-ben', 'HUYỆT-VÙNG-CHÂN-MẶT-BÊN.jpg', 'Huyệt vùng chân (mặt bên)', ['chan-truoc', 'chan-trong', 'ban-chan']),
    ('chan-sau-ngoai', 'HUYỆT-VÙNG-CHÂN-MẶT-SAU-NGOÀI.jpg', 'Huyệt vùng chân (mặt sau ngoài)', ['chan-trong', 'chan-truoc']),
]


def main():
    os.makedirs(OUTDIR, exist_ok=True)
    meta = []
    for key, fname, title, regions in CHARTS:
        url = BASE + urllib.parse.quote(fname)
        dst = os.path.join(OUTDIR, key + '.jpg')
        if not os.path.exists(dst):
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=60) as r, open(dst, 'wb') as f:
                f.write(r.read())
        meta.append({'k': key, 'img': 'data/img/moh/' + key + '.jpg', 'ten': title,
                     'rg': regions, 'h': []})
        print('%-18s %6d B  %s' % (key, os.path.getsize(dst), title))

    out = os.path.join(ROOT, 'data', 'moh.js')
    with io.open(out, 'w', encoding='utf-8') as f:
        f.write('window.HUYET_MOH=')
        json.dump(meta, f, ensure_ascii=False, separators=(',', ':'))
        f.write(';\n')
    print('-> data/moh.js (%d tranh)' % len(meta))


if __name__ == '__main__':
    main()
