# -*- coding: utf-8 -*-
"""Xep hang huyet cho tung trieu chung / the benh -> data/ranks.js.

Tin hieu (co the giai thich duoc):
  1. chi dinh truc tiep  - van ban chi dinh cua huyet co ten benh/trieu chung
  2. kinh dien            - co trich dan co dien (Tu tong huyet ca...)
  3. vai tro dac biet      - Nguyen / Lac / Khich / Mo / Boi du / Hoi / Bat mach...
  4. vi tri trong nguon   - huyet dung dau cong thuc thuong la chu huyet
  5. do pho quat           - mat do xuat hien trong toan bo phac do cua app
  6. phoi huyet            - duoc cac huyet khac trong cung phac do nho toi
"""
import io
import json
import math
import os
import re
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

SPECIAL = ['Tứ Tổng', 'Tứ tổng', 'Nguyên huyệt', 'Lạc huyệt', 'Khích', 'Mộ huyệt',
           'Bối du', 'Bối huyệt', 'Hội huyệt', 'Bát mạch', 'Giao hội', 'Hạ hợp',
           'Ngũ du', 'Hợp huyệt', 'Thiên ứng', 'Tuần kinh']


def load(p):
    s = io.open(os.path.join(ROOT, p), encoding='utf-8').read()
    return json.loads(s[s.find('['):s.rfind(']') + 1])


def norm(t):
    t = str(t or '').replace('đ', 'd').replace('Đ', 'D')
    t = unicodedata.normalize('NFD', t)
    t = ''.join(c for c in t if unicodedata.category(c) != 'Mn')
    t = t.lower()
    t = re.sub(r'[^a-z0-9 ]+', ' ', t)
    return re.sub(r'\s+', ' ', t).strip()


def join_text(v):
    if v is None:
        return ''
    if isinstance(v, list):
        return ' '.join(join_text(x) for x in v)
    return str(v)


def kws_of(name, extra):
    out = []
    for raw in [name] + list(extra or []):
        n = norm(raw)
        n = re.sub(r'\s*\(.*?\)\s*', ' ', n).strip()
        if len(n) >= 4 and n not in out:
            out.append(n)
    return out


def has_phrase(hay, kw):
    return (' ' + hay + ' ').find(' ' + kw + ' ') >= 0


def main():
    pts = load('data/huyet.js')
    tcs = load('data/trieu-chung.js')
    benhs = load('data/benh.js')
    byid = {p['id']: p for p in pts}

    ptext = {}
    phv = {}
    for p in pts:
        ptext[p['id']] = norm(join_text([p.get('chiDinh'), p.get('chuTriNgan'), p.get('chuTri'),
                                         p.get('congNang'), p.get('chuTriLanong'), p.get('aliases')]))
        phv[p['id']] = norm(join_text(p.get('phoiHuyet')))

    # mat do xuat hien trong toan bo dieu kien
    conds = []
    for t in tcs:
        conds.append(('tc', t['id'], t['ten'], t.get('biet'), t.get('items'), t['huyet']))
    for b in benhs:
        for i, th in enumerate(b['the']):
            conds.append(('benh', b['id'] + '#' + str(i), b['ten'] + ' - ' + th['ten'],
                          None, th.get('items'), th['huyet']))
    breadth = {}
    for _, _, _, _, _, hs in conds:
        for c in hs:
            breadth[c] = breadth.get(c, 0) + 1

    def rank(cid, name, extra, huyet):
        kws = kws_of(name, extra)
        label = {}
        for raw in [name] + list(extra or []):
            n = re.sub(r'\s*\(.*?\)\s*', ' ', norm(raw)).strip()
            if len(n) >= 4 and n not in label:
                label[n] = str(raw).strip()
        rows = []
        n = max(1, len(huyet))
        for i, c in enumerate(huyet):
            p = byid.get(c)
            if not p:
                continue
            s = 0.0
            why = []
            hits = [k for k in kws if has_phrase(ptext[c], k)]
            if hits:
                s += 5.0 + 0.4 * min(3, len(hits) - 1)
                why.append('Chỉ định: ' + label.get(hits[0], hits[0]))
            cd = p.get('coDien') or []
            if cd:
                s += 1.0 + 0.35 * min(3, len(cd))
                if any('Tứ tổng' in join_text(x.get('source')) or 'Tứ tổng' in join_text(x.get('hanViet'))
                       for x in cd):
                    s += 0.7
                    why.append('Tứ tổng huyệt')
                else:
                    why.append('Kinh điển')
            hv = join_text(p.get('hocVi')) + ' ' + join_text(p.get('loai'))
            hit_special = [k for k in SPECIAL if k in hv]
            if hit_special:
                s += 0.8
                tag = hit_special[0].replace('huyệt', '').replace('Tứ tổng', 'Tứ tổng').strip().capitalize()
                if not any(tag.lower() in w.lower() for w in why):
                    why.append(tag)
            s += 0.5 * math.log(1 + breadth.get(c, 1), 2)
            pairs = sum(1 for o in huyet if o != c and has_phrase(phv.get(o, ''), norm(p['name'])))
            s += 0.3 * min(4, pairs)
            rows.append({'c': c, 's': round(s, 2), 'why': why,
                         'direct': bool(hits), 'classic': bool(cd) or bool(hit_special)})
        rows.sort(key=lambda r: -r['s'])
        if not rows:
            return None
        top = rows[0]['s']
        main_ids, seen = [], set()
        for r in rows:
            if len(main_ids) >= 5:
                break
            if (r['direct'] or r['classic']) and r['s'] >= max(6.0, top * 0.70):
                main_ids.append(r['c'])
                seen.add(r['c'])
        if not main_ids:
            main_ids = [r['c'] for r in rows[:3]]
            seen = set(main_ids)
        why = {}
        for r in rows:
            if r['c'] not in seen:
                continue
            uniq = []
            for w in r['why']:
                if not any(w.lower() in u.lower() or u.lower() in w.lower() for u in uniq):
                    uniq.append(w)
            why[r['c']] = ' · '.join(uniq[:3])
        for c in main_ids:
            nb = breadth.get(c, 0)
            if nb >= 8:
                why[c] = (why.get(c, '') + ' · ' + str(nb) + ' phác đồ').strip(' ·')
        other = [r['c'] for r in rows if r['c'] not in seen]
        return {'m': main_ids, 'o': other, 'w': why}

    out = {'tc': {}, 'benh': {}, 'khu': {}}
    for t in tcs:
        r = rank(t['id'], t['ten'], list(t.get('biet') or []) + list(t.get('items') or []), t['huyet'])
        if r:
            out['tc'][t['id']] = r

    for b in benhs:
        variants = []
        for i, th in enumerate(b['the']):
            r = rank(b['id'], b['ten'] + ' ' + th['ten'],
                     list(th.get('items') or []) + [b['ten']], th['huyet'])
            variants.append(r or {'m': [], 'o': [], 'w': {}})
        r = rank(b['id'], b['ten'], [th['ten'] for th in b['the']], b['huyet'])
        if r:
            cnt, merged = {}, {}
            for th in variants:
                for c in th['m']:
                    cnt[c] = cnt.get(c, 0) + 1
                    if c not in merged and th['w'].get(c):
                        merged[c] = th['w'][c]
            order = sorted(cnt, key=lambda c: (-cnt[c], variants[0]['m'].index(c) if c in variants[0]['m'] else 9))
            r['m'] = order[:4]
            r['w'] = {c: merged.get(c, '') for c in r['m'] if merged.get(c)}
            r['o'] = [c for c in r['o'] if c not in r['m']]
            r['the'] = variants
            out['benh'][b['id']] = r

    # huyet trong tam cua tung vung co the: dem so dieu kien ma huyet la chu huyet
    main_count = {}
    for grp in ('tc', 'benh'):
        for r in out[grp].values():
            for c in r['m']:
                main_count[c] = main_count.get(c, 0) + 1
            for th in (r.get('the') or []):
                for c in th['m']:
                    main_count[c] = main_count.get(c, 0) + 1
    try:
        regions = load('data/regions.js')
    except Exception:
        regions = []
    for reg in regions:
        rows = []
        for c in reg['pts']:
            p = byid.get(c)
            if not p:
                continue
            hv = join_text(p.get('hocVi')) + ' ' + join_text(p.get('loai'))
            sc = main_count.get(c, 0) * 1.0
            sc += 1.4 if (p.get('coDien') or []) else 0
            sc += 1.0 if any(k in hv for k in SPECIAL) else 0
            sc += 0.25 * math.log(1 + breadth.get(c, 1), 2)
            rows.append((sc, c))
        rows.sort(key=lambda x: (-x[0], x[1]))
        out['khu'][reg['k']] = [{'c': c, 'n': main_count.get(c, 0),
                                 'g': 1 if (byid[c].get('coDien') or []) else 0}
                                for _, c in rows[:8]]

    path = os.path.join(ROOT, 'data', 'ranks.js')
    with io.open(path, 'w', encoding='utf-8') as f:
        f.write('window.HUYET_RANKS=')
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
        f.write(';\n')
    print('ghi %s, %.1f KB' % (path, os.path.getsize(path) / 1024.0))

    for cid in ['dau-dau', 'mat-ngu', 'dau-lung-dau-that-lung', 'dau-da-day-viem-da-day',
                'ho-viem-phe-quan-viem-phoi', 'tieu-chay-ly', 'dau-co-vai-gay', 'tang-huyet-ap']:
        r = out['tc'].get(cid)
        if r:
            print('\n%-14s MAIN %s' % (cid, ', '.join('%s(%s)' % (byid[c]['name'], c) for c in r['m'])))
            print('   next: %s' % ', '.join(byid[c]['name'] for c in r['o'][:6]))


if __name__ == '__main__':
    main()
