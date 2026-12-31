# -*- coding: utf-8 -*-
"""Xep hang huyet CHINH dua tren du lieu nguon (thay cho doan doan).

Hai duong:
  A. BENH / PHAC DO  -> doc lai van ban goc BYT trong `benh.js` (truong `trich`):
     huyet duoc liet ke theo dung thu tu trong huong dan, nhom dau (truoc cac
     tu dieu kien "neu / them / hoac / khi") la CHU HUYET, phan sau la phoi.
  B. TRIEU CHUNG -> bo phieu dong thuan 3 nguon doc lap (bacsiduy, Viet Minh
     Duong, Lan Ong): huyet nao duoc >=2/3 nguon ghi chi dinh do thi la chinh.

Ket qua: data/ranks.js (giu dinh dang cu, them `s` = nhan nguon cho tung
chu huyet de UI in ra).
"""
import io
import json
import math
import os
import re
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

COND_MARK = ['neu', 'them', 'hoac', 'khi', 'gia giam', 'tuy chung', 'nhu']
SPECIAL = ['Tu Tong', 'Tu tong', 'Nguyen huyet', 'Lac huyet', 'Khich', 'Mo huyet',
           'Boi du', 'Boi huyet', 'Hoi huyet', 'Bat mach', 'Giao hoi', 'Ha hop',
           'Ngu du', 'Hop huyet', 'Thien ung', 'Tuan kinh']


def load(p):
    s = io.open(os.path.join(ROOT, p), encoding='utf-8').read()
    return json.loads(s[s.find('['):s.rfind(']') + 1])


def fold(t):
    t = str(t or '').replace('đ', 'd').replace('Đ', 'D')
    t = unicodedata.normalize('NFD', t)
    t = ''.join(c for c in t if unicodedata.category(c) != 'Mn')
    t = t.lower()
    t = re.sub(r'[^a-z0-9]+', ' ', t)
    return re.sub(r'\s+', ' ', t).strip()


def join_text(v):
    if v is None:
        return ''
    if isinstance(v, list):
        return ' '.join(join_text(x) for x in v)
    if isinstance(v, dict):
        return ' '.join(join_text(x) for x in v.values())
    return str(v)


# ------------------------------------------------------------------ matcher
def matcher_for(codes, byid):
    """(folded_name -> id) cho dung cac huyet cua dieu kien, dai truoc."""
    names = {}
    for c in codes:
        p = byid.get(c)
        if not p:
            continue
        for a in [p['name']] + list(p.get('aliases') or []):
            f = fold(a)
            if len(f) >= 4 and f not in names:
                names[f] = c
    return sorted(names.items(), key=lambda kv: -len(kv[0]))


def find_ordered(text, pairs):
    """Cac huyet xuat hien trong text theo thu tu, khong chong lan."""
    t = ' ' + fold(text) + ' '
    taken = [False] * len(t)
    hits = []
    for name, cid in pairs:
        start = 0
        while True:
            i = t.find(' ' + name + ' ', start)
            if i < 0:
                break
            a, b = i + 1, i + 1 + len(name)
            if not any(taken[a:b]):
                for k in range(a, b):
                    taken[k] = True
                hits.append((a, cid))
            start = i + 1
    hits.sort()
    return hits


def segment_of(pos, marks):
    return sum(1 for m in marks if m < pos)


def item_weight(boi_canh):
    b = fold(boi_canh)
    w = 1.0
    if 'phac do huyet chung' in b:
        w = 1.35
    elif 'toan than' in b:
        w = 1.2
    elif 'tai cho' in b:
        w = 1.1
    if any(k in b for k in ('liet mat', 'liet tay', 'liet chi', 'that ngon',
                            'chi tren', 'chi duoi', 'tai cho')):
        w = min(w, 0.85)
    if 'thuy cham' in b:
        return 0.55
    if 'dien cham' in b:
        return min(w, 0.9)
    if 'cham' in b:
        return w
    if 'cuu' in b:
        return w * 0.7
    if 'xoa bop' in b or 'bam huyet' in b or 'day' in b:
        return w * 0.6
    return w * 0.5


def rank_disease(b, byid):
    """Xep hang theo van ban BYT: tra ve (mains, others, why, label)."""
    score, order, label, cnt0 = {}, {}, {}, {}
    seen = set()
    for th in b['the']:
        for it in th.get('items') or []:
            body = (it.get('trich') or '').strip() or (it.get('boiCanh') or '')
            key = fold((it.get('boiCanh') or '') + '|' + body)
            if key in seen:
                continue
            seen.add(key)
            pairs = matcher_for(th['huyet'], byid)
            hits = find_ordered(body, pairs)
            if not hits:
                continue
            folded = ' ' + fold(body) + ' '
            marks = []
            for w in COND_MARK:
                for m in re.finditer(r' ' + w + r' ', folded):
                    marks.append(m.start())
            marks.sort()
            w = item_weight(it.get('boiCanh'))
            seg0 = [cid for pos, cid in hits if segment_of(pos, marks) == 0]
            for pos, cid in hits:
                seg = segment_of(pos, marks)
                add = w * (1.0 if seg == 0 else 0.5 / seg)
                if seg == 0 and cid in seg0:
                    add += w * 0.45 * (1.0 - seg0.index(cid) / max(1, len(seg0)))
                    cnt0[cid] = cnt0.get(cid, 0) + 1
                score[cid] = max(score.get(cid, 0.0), add)
                if cid not in order:
                    order[cid] = (th['ten'], it.get('viTri') or '', it.get('id') or '')
                if seg == 0 and cid not in label:
                    label[cid] = th['ten']
    if not score:
        return None, None, None, None
    total = {c: score[c] + 0.28 * math.log(1 + cnt0.get(c, 0), 2) for c in score}
    ranked = sorted(total, key=lambda c: (-total[c], order.get(c, ('', '', ''))[2]))
    top = total[ranked[0]]
    mains = [c for c in ranked if total[c] >= max(0.8, top * 0.55)][:5]
    others = [c for c in ranked if c not in mains]
    why = {}
    def the_name(x):
        x = re.sub(r'^\s*\d+\s*[.)]\s*', '', str(x or ''))
        x = re.sub(r'^\s*Th[ểe]\s+', '', x, flags=re.I).strip()
        return (x[:1].upper() + x[1:]) if x else 'chung'

    src = {}
    for c in mains:
        th_ten, vi_tri, _ = order[c]
        seg0 = bool(label.get(c))
        bits = ['chủ huyệt' if seg0 else 'phối hợp',
                'thể ' + the_name(label.get(c) or th_ten)]
        if vi_tri:
            bits.append(vi_tri)
        why[c] = ' · '.join(bits)
        src[c] = 'BYT'
    return mains, others, why, src


def rank_symptom(t, byid, src_text, breadth, benh_mains=None):
    codes = [c for c in t['huyet'] if c in byid]
    for c in (benh_mains or {}):
        if c in byid and c not in codes:
            codes.append(c)
    kws = []
    for raw in [t['ten']] + list(t.get('biet') or []) + list(t.get('items') or []):
        f = re.sub(r'\s*\(.*?\)\s*', ' ', fold(raw)).strip()
        if len(f) >= 4 and f not in kws:
            kws.append(f)
    mx = max([breadth.get(c, 1) for c in codes] or [1]) or 1
    rows = []
    for c in codes:
        votes, which, vw = 0, [], 0.0
        for sname, txt in src_text.get(c, {}).items():
            body = ' ' + txt + ' '
            if any((' ' + k + ' ') in body for k in kws):
                votes += 1
                vw += 1.0
                which.append(sname)
        p = byid[c]
        hv = fold(join_text(p.get('hocVi')) + ' ' + join_text(p.get('loai')))
        cd = bool(p.get('coDien'))
        special = any(fold(k) in hv for k in SPECIAL)
        sc = vw * 3.0 + (1.2 if cd else 0) + (0.7 if special else 0) + 0.5 * math.log(1 + breadth.get(c, 1), 2)
        proto = (benh_mains or {}).get(c, 0.0)
        sc += proto * 4.0
        rows.append({'c': c, 'v': votes, 'vw': vw, 's': sc, 'which': which,
                     'cd': cd, 'sp': special, 'p': proto})
    rows.sort(key=lambda r: (-r['s'], -r['v']))
    if not rows:
        return None
    top = rows[0]['s']
    proto = sorted([r for r in rows if r['p'] > 0], key=lambda r: -r['p'])
    mains = proto[:5]
    if len(mains) < 5:
        extra = [r for r in rows if r['p'] <= 0 and r['vw'] >= 1.7]
        mains += [r for r in extra if r not in mains][:5 - len(mains)]
    if len(mains) < 3:
        extra = [r for r in rows if r not in mains and r['vw'] >= 1.2 and r['cd']]
        mains += [r for r in extra][:5 - len(mains)]
    if len(mains) < 3:
        mains += [r for r in rows if r not in mains][:3 - len(mains)]
    mset = {r['c'] for r in mains}
    why, src = {}, {}
    for r in mains:
        bits = []
        if r['p']:
            bits.append('phác đồ Bộ Y tế')
        if r['v']:
            bits.append('%d/3 nguồn chỉ định' % r['v'])
            if r['vw'] >= 2.5:
                bits.append('chỉ định chính')
        if r['cd']:
            bits.append('Kinh điển')
        if r['sp']:
            bits.append('Huyệt đặc biệt')
        nb = breadth.get(r['c'], 0)
        if nb >= 8:
            bits.append('%d phác đồ' % nb)
        why[r['c']] = ' · '.join(bits[:3])
        src[r['c']] = ('BYT' if r['p'] else '') or ('%d/3' % r['v'] if r['v'] else '')
    return {'m': [r['c'] for r in mains],
            'o': [r['c'] for r in rows if r['c'] not in mset],
            'w': why, 's': src, 'v': {r['c']: r['v'] for r in mains}}


# Trieu chung -> benh BYT tuong ung (soat tay theo ten va noi dung).
SYM2BENH = {
    'dau-lung-dau-that-lung': ['dau-cot-song-that-lung'],
    'dau-co-vai-gay': ['hoi-chung-co-vai-canh-tay'],
    'mat-ngu': ['roi-loan-giac-ngu'],
    'dau-da-day-viem-da-day': ['viem-da-day-va-ta-trang'],
    'day-bung-kho-tieu-an-kem': ['viem-da-day-va-ta-trang'],
    'tao-bon': ['tao-bon'],
    'dai-dam': ['dai-dam'],
    'tang-huyet-ap': ['tang-huyet-ap-vo-can'],
    'may-day-cham': ['may-day'],
    'nghet-mui-viem-mui-viem-xoang': ['viem-mui-van-mach-viem-mui-di-ung'],
    'liet-mat': ['benh-day-than-kinh-mat'],
    'dau-goi': ['thoai-hoa-khop-goi'],
    'ho-viem-phe-quan-viem-phoi': ['benh-phoi-tac-nghen-man-tinh-copd'],
    'tri-sa-truc-trang': ['benh-tri'],
    'tieu-kho-bi-tieu': ['bi-dai-co-nang'],
    'chong-mat-hoa-mat': ['hoi-chung-tien-dinh'],
    'liet-nua-nguoi-trung-phong': ['nhoi-mau-nao'],
    'soi-tiet-nieu': ['soi-tiet-nieu'],
    'phi-dai-tuyen-tien-liet': ['phi-dai-lanh-tinh-tuyen-tien-liet'],
    'hoi-chung-ruot-kich-thich': ['hoi-chung-ruot-kich-thich'],
    'trao-nguoc-da-day-thuc-quan': ['trao-nguoc-da-day-thuc-quan'],
    'viem-khop-dang-thap': ['viem-khop-dang-thap'],
    'loang-xuong': ['loang-xuong'],
    'roi-loan-chuyen-hoa-lipoprotein': ['roi-loan-chuyen-hoa-lipoprotein-va-tinh-trang-tang-lipid-mau-khac'],
    'sot': ['cam-mao'],
}


def build_src_text():
    """Van ban chi dinh tung huyet theo 3 nguon doc lap."""
    out = {}
    # 1. bacsiduy
    try:
        idx = json.load(io.open(os.path.join(ROOT, 'sources', 'bacsiduy', 'acu-index.json'), encoding='utf-8'))
        for r in idx:
            out.setdefault(r['code'], {})['BS'] = fold(r.get('keywords') or '')
    except Exception as e:
        print('  ! bacsiduy:', e)
    # 2. Viet Minh Duong
    try:
        for r in load('sources/parsed_vmd.json'):
            code = r.get('code')
            if not code:
                continue
            secs = r.get('sections') or {}
            chu = ' '.join(v for k, v in secs.items() if 'Chủ Trị' in str(k) or 'Chu Tri' in str(k))
            txt = join_text(r.get('chuTri')) + ' ' + join_text(r.get('congNang')) + ' ' + chu
            out.setdefault(code, {})['VMD'] = fold(txt)
    except Exception as e:
        print('  ! vmd:', e)
    # 3. Lan Ong
    try:
        for r in load('sources/parsed_lanong.json'):
            code = r.get('code')
            if not code:
                continue
            txt = join_text(r.get('tacDung')) + ' ' + join_text(r.get('desc'))
            out.setdefault(code, {})['LNH'] = fold(txt)
    except Exception as e:
        print('  ! lanong:', e)
    return out


def main():
    pts = load('data/huyet.js')
    tcs = load('data/trieu-chung.js')
    benhs = load('data/benh.js')
    old = None
    try:
        s = io.open(os.path.join(ROOT, 'data', 'ranks.js'), encoding='utf-8').read()
        old = json.loads(s[s.find('{'):s.rfind('}') + 1])
    except Exception:
        pass
    byid = {p['id']: p for p in pts}

    breadth = {}
    for t in tcs:
        for c in t['huyet']:
            breadth[c] = breadth.get(c, 0) + 1
    for b in benhs:
        for th in b['the']:
            for c in th['huyet']:
                breadth[c] = breadth.get(c, 0) + 1

    src_text = build_src_text()
    print('nguon: BS %d huyet, VMD %d, LNH %d' % (
        sum(1 for v in src_text.values() if 'BS' in v),
        sum(1 for v in src_text.values() if 'VMD' in v),
        sum(1 for v in src_text.values() if 'LNH' in v)))

    out = {'tc': {}, 'benh': {}, 'khu': {}}

    # mains theo phac do BYT cho tung benh (dung lai cho trieu chung lien ket)
    benh_mains, benh_res = {}, {}
    for b in benhs:
        mains, others, why, tag = rank_disease(b, byid)
        if not mains:
            continue
        benh_res[b['id']] = (mains, others, why, tag)
        n = len(mains)
        for i, c in enumerate(mains):
            benh_mains.setdefault(c, 0.0)
            benh_mains[c] += 1.0 - 0.12 * i

    for t in tcs:
        linked = {}
        src_b = SYM2BENH.get(t['id'])
        if src_b is None:
            src_b = t.get('benh') or []
        for bid in src_b:
            if bid in benh_res:
                for i, c in enumerate(benh_res[bid][0]):
                    linked[c] = (linked.get(c) or 0.0) + 1.0 - 0.12 * i
        r = rank_symptom(t, byid, src_text, breadth, linked)
        if r:
            out['tc'][t['id']] = r

    for b in benhs:
        if b['id'] in benh_res:
            mains, others, why, tsrc = benh_res[b['id']]
        else:
            mains = others = why = tsrc = None
        if not mains:
            if old and b['id'] in (old.get('benh') or {}):
                out['benh'][b['id']] = old['benh'][b['id']]
            continue
        variants = []
        for th in b['the']:
            sub = {'the': [th], 'id': b['id'], 'the_name': th['ten']}
            m2, o2, w2, s2 = rank_disease({'the': [th]}, byid)
            variants.append({'m': m2 or [], 'o': o2 or [], 'w': w2 or {}, 's': s2 or {}})
        out['benh'][b['id']] = {'m': mains, 'o': others, 'w': why, 's': tsrc or {}, 'the': variants}

    # trọng tâm vùng: theo số lần là chủ huyệt + kinh điển
    main_count = {}
    for grp in ('tc', 'benh'):
        for r in out[grp].values():
            for c in r.get('m') or []:
                main_count[c] = main_count.get(c, 0) + 1
            for th in (r.get('the') or []):
                for c in th.get('m') or []:
                    main_count[c] = main_count.get(c, 0) + 1
    regions = load('data/regions.js')
    for reg in regions:
        rows = []
        for c in reg['pts']:
            p = byid.get(c)
            if not p:
                continue
            hv = fold(join_text(p.get('hocVi')) + ' ' + join_text(p.get('loai')))
            sc = main_count.get(c, 0) * 1.0
            sc += 1.4 if (p.get('coDien') or []) else 0
            sc += 1.0 if any(fold(k) in hv for k in SPECIAL) else 0
            sc += 0.25 * math.log(1 + breadth.get(c, 1), 2)
            rows.append((sc, c))
        rows.sort(key=lambda x: (-x[0], x[1]))
        out['khu'][reg['k']] = [{'c': c, 'n': main_count.get(c, 0),
                                 'g': 1 if (byid[c].get('coDien') or []) else 0}
                                for _, c in rows[:8]]

    p = os.path.join(ROOT, 'data', 'ranks.js')
    with io.open(p, 'w', encoding='utf-8') as f:
        f.write('window.HUYET_RANKS=')
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
        f.write(';\n')
    print('ghi %s, %.1f KB' % (p, os.path.getsize(p) / 1024.0))

    for cid in ['cam-mao', 'hoi-chung-tien-dinh', 'viem-da-day-va-ta-trang', 'dau-cot-song-that-lung']:
        r = out['benh'].get(cid)
        if r:
            print('%-30s MAIN %s' % (cid, ', '.join('%s(%s)' % (byid[c]['name'], c) for c in r['m'])))
            for c in r['m'][:2]:
                print('      · %s: %s' % (byid[c]['name'], r['w'].get(c, '')))
    for cid in ['dau-dau', 'mat-ngu', 'dau-da-day-viem-da-day', 'ho-viem-phe-quan-viem-phoi']:
        r = out['tc'].get(cid)
        if r:
            print('%-30s MAIN %s' % (cid, ', '.join('%s(%s)' % (byid[c]['name'], c) for c in r['m'])))
            print('      why: %s' % ' | '.join(r['w'][c] for c in r['m'][:3]))


if __name__ == '__main__':
    main()
