# -*- coding: utf-8 -*-
"""Dung thu vien rieng cho bo bai giang Nghe Hai Ha (Hoang De Noi Kinh).

Nguon: sources/neq_raw.json (44 tap da thu thap tu kenh @tinhcongyhct: id,
tieu de, thoi luong, mo ta). Mo ta cua kenh chua **danh sach chuong co
timestamp** -> dung lam chi muc noi dung de tim theo chung benh.

Xuat: data/neq.js = window.HUYET_NEQ
  { lectures:[{n,id,title,topic,dur,chapters:[{s,t}],tags:[]}],
    tc:{id:[{n,s,l}]}, benh:{id:[{n,s,l}]},
    meta:{total, uploaded, channel, built} }
"""
import io
import json
import os
import re
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'sources', 'neq_raw.json')


def fold(t):
    t = str(t or '').replace('đ', 'd').replace('Đ', 'D')
    t = unicodedata.normalize('NFD', t)
    t = ''.join(c for c in t if unicodedata.category(c) != 'Mn')
    t = re.sub(r'[^a-z0-9]+', ' ', t.lower())
    return re.sub(r'\s+', ' ', t).strip()


def load(p):
    s = io.open(os.path.join(ROOT, p), encoding='utf-8').read()
    return json.loads(s[s.find('['):s.rfind(']') + 1])



# ---- tu khoa co dien (Han-Viet) bo sung khi doi chieu ten chuong bai giang
EXTRA = {
    'dau-dau': ['dau thong', 'thong dau', 'dinh dau', 'thien dau', 'dau nua dau', 'huyet vuong'],
    'chong-mat-hoa-mat': ['huyen vung', 'huyen man', 'dau mong', 'vung dau'],
    'mat-ngu': ['bat my', 'that mien', 'khong ngu', 'ngu khong sau'],
    'ho-viem-phe-quan-viem-phoi': ['khai thau', 'khai', 'ho', 'phen'],
    'kho-tho-hen-suyen': ['hao suyen', 'suyen', 'hen suyen', 'khi suyen'],
    'dau-da-day-viem-da-day': ['vi quan thong', 'vi thong', 'vi quang', 'thuong vi'],
    'day-bung-kho-tieu-an-kem': ['bi man', 'thuc tich', 'vi quang'],
    'tao-bon': ['tien bi', 'bi ket', 'tao ket'],
    'tieu-chay-ly': ['tiet ta', 'tieu ta', 'ly tat', 'dia'],
    'sot': ['phat nhiet', 'nhiem', 'trang nhiet', 'nhiet benh'],
    'dau-lung-dau-that-lung': ['yeu thong', 'yeu boi'],
    'dau-co-vai-gay': ['canh thong', 'canh cung', 'kinh canh'],
    'dau-nguc-hoi-hop-tim-dap-nhanh': ['tam quy', 'kinh quy', 'hung ty', 'tam thong'],
    'tieu-kho-bi-tieu': ['long bi', 'tieu tien', 'lam chung'],
    'phu': ['thuy thung', 'phu thung'],
    'vang-da-viem-gan-viem-tui-mat': ['hoang dan', 'dan'],
    'di-tinh-liet-duong': ['di tinh', 'duong nuy', 'duong suy'],
    'roi-loan-kinh-nguyet-vo-kinh': ['nguyet kinh', 'bang lau', 'kinh be'],
    'trinhieu': ['tri', 'trung khong'],
    'tri-sa-truc-trang': ['tri', 'thoat cang'],
    'dau-bung-kinh': ['thong kinh', 'can'],
    'dau-khop': ['ty', 'ty chung', 'phong han thap'],
    'te-bi': ['ty', 'ma moc'],
    'so-mo-tay': [],
    'dong-kinh-co-giat': ['gian', 'kinh quyet', 'co giat'],
    'mat-y-thuc': ['trung phong', 'quy quyet', 'hon mec'],
    'liet-nua-nguoi-trung-phong': ['trung phong', 'ban than bat toai'],
    'dau-day-than-kinh-sinh-ba': ['tam xoa', 'dau mat'],
    'hoi-chung-tien-dinh': ['huyen vung', 'dau mong'],
    'tang-huyet-ap': ['huyen vung', 'can duong'],
    'dai-dam': ['di niem', 'di niao'],
    'sa-tu-cung': ['am dinh', 'khi hu ha huyet'],
    'huyet-ap-thap': ['hu lao'],
    'benh-tri': ['tri sang', 'trung khong'],
}

TS = re.compile(r'^\s*(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(?:[–\-—:|)\]]\s*)?(.+?)\s*$')
DROP = re.compile(r'(bản quyền|khiếu nại|đăng ký kênh|like|chia sẻ video|tịnh công yhct xin|'
                  r'kính mời|hashtag|học hỏi từ cổ nhân|liên hệ|fanpage|zalo)', re.I)


def clean_title(raw):
    """'HOÀNG ĐẾ NỘI KINH – TẬP 14/78 | Linh Lan ... | Nghê Hải Hạ' -> phan noi dung."""
    parts = [p.strip() for p in raw.split('|')]
    keep = []
    for p in parts:
        if re.search(r'TẬP\s*\d+\s*/\s*\d+', p, re.I):
            continue
        if re.search(r'Nghê Hải Hạ|Ni Haixia', p, re.I) and len(p) < 40:
            continue
        if re.search(r'Vietsub|Giảng Giải Dễ Hiểu', p, re.I) and len(p) < 45:
            continue
        keep.append(p)
    out = ' · '.join(keep).strip(' ·')
    return out or parts[0]


def parse_desc(desc):
    """Tra ve (chapters, tags, intro) tu mo ta video."""
    chapters, tags, intro = [], [], ''
    for line in (desc or '').split('\n'):
        s = line.strip().replace('**', '')
        if not s:
            continue
        m = TS.match(s)
        if m:
            h, mi, se, label = m.group(1), m.group(2), m.group(3), m.group(4)
            sec = int(h) * 3600 + int(mi) * 60 + int(se or 0) if se else int(h) * 60 + int(mi)
            label = re.sub(r'\s+', ' ', label).strip(' -–—')
            if label and 2 < len(label) <= 150:
                chapters.append({'s': sec, 't': label[:120]})
            continue
        for h in re.findall(r'#([\w\u00C0-\u1EF9]+)', s):
            if h.lower() not in [x.lower() for x in tags]:
                tags.append(h)
        if not intro and len(s) > 40 and not DROP.search(s) and not s.startswith('#'):
            intro = re.sub(r'\s+', ' ', s)[:220]
    # bo cac chuong trung lap / khong phai chuong
    seen, out = set(), []
    for c in chapters:
        k = (c['s'], c['t'].lower())
        if k in seen:
            continue
        seen.add(k)
        out.append(c)
    out.sort(key=lambda c: c['s'])
    return out, tags, intro


def main():
    raw = json.load(io.open(SRC, encoding='utf-8'))
    tcs = load('data/trieu-chung.js')
    benhs = load('data/benh.js')

    lectures = []
    for r in raw:
        ch, tags, intro = parse_desc(r.get('desc') or '')
        lectures.append({
            'n': r['n'],
            'id': r['id'],
            'title': clean_title(r['title']),
            'topic': re.sub(r'\s*[–-]\s*', ' – ', clean_title(r['title'])).split(' ·')[0][:110],
            'dur': r.get('dur') or 0,
            'len': r.get('len') or '',
            'chapters': ch,
            'tags': tags[:14],
            'intro': intro,
        })
    lectures.sort(key=lambda x: x['n'])

    # ---- chi muc tim kiem: gop tieu de + chuong + tag
    def blob(L):
        return ' ' + fold(L['title'] + ' ' + ' '.join(c['t'] for c in L['chapters']) + ' ' + ' '.join(L['tags'])) + ' '

    blobs = {L['n']: blob(L) for L in lectures}

    def hits(name, aliases, extra=()):
        keys = []
        for raw0 in [name] + list(aliases or []) + list(extra or []):
            k = re.sub(r'\s*\(.*?\)\s*', ' ', fold(raw0)).strip()
            if len(k) >= 5 and k not in keys:
                keys.append(k)
        out = []
        for L in lectures:
            b = blobs[L['n']]
            best = None
            for k in keys:
                if (' ' + k + ' ') in b:
                    if best is None:
                        best = k
                        break
            if not best:
                continue
            # uu tien muc chuong chua tu khoa
            hit = None
            for c in L['chapters']:
                cb = ' ' + fold(c['t']) + ' '
                if (' ' + best + ' ') in cb:
                    hit = c
                    break
            out.append({'n': L['n'], 's': hit['s'] if hit else 0,
                        'l': (hit['t'] if hit else L['title'])[:100]})
        return out[:8]

    tc_map, benh_map = {}, {}
    for t in tcs:
        h = hits(t['ten'], list(t.get('biet') or []) + list(t.get('items') or []),
                 EXTRA.get(t['id'], []))
        if h:
            tc_map[t['id']] = h
    for b in benhs:
        h = hits(b['ten'], [], EXTRA.get(b['id'], []))
        if h:
            benh_map[b['id']] = h

    out = {
        'lectures': lectures,
        'tc': tc_map,
        'benh': benh_map,
        'meta': {
            'total': 78,
            'uploaded': len(lectures),
            'channel': 'Tịnh Công YHCT',
            'handle': '@tinhcongyhct',
            'playlist': 'PLTxg0jQerVnY',
            'subject': 'Hoàng Đế Nội Kinh — Thầy Nghê Hải Hạ (Vietsub)',
        },
    }
    p = os.path.join(ROOT, 'data', 'neq.js')
    with io.open(p, 'w', encoding='utf-8') as f:
        f.write('window.HUYET_NEQ=')
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
        f.write(';\n')
    nch = sum(len(x['chapters']) for x in lectures)
    print('ghi %s (%.0f KB) | %d tap | %d chuong | tc %d | benh %d' % (
        p, os.path.getsize(p) / 1024.0, len(lectures), nch, len(tc_map), len(benh_map)))

    for L in lectures[:3]:
        print('  T%02d %s | %d chuong | tags %d' % (L['n'], L['title'][:60], len(L['chapters']), len(L['tags'])))
    for k in ['dau-dau', 'mat-ngu', 'dau-da-day-viem-da-day']:
        if k in tc_map:
            print('  tc %-24s -> %s' % (k, ', '.join('T%02d@%d' % (h['n'], h['s']) for h in tc_map[k][:4])))


if __name__ == '__main__':
    main()
