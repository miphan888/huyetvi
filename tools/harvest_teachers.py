# -*- coding: utf-8 -*-
"""Tong hop video chua benh cua thay Ly Phuoc Loc va thay Do Duc Ngoc.

Quet YouTube theo ten 2 thay + chu de benh, loc video dung nguoi day, gan chu de
va ghi ra data/teachers.js (window.HUYET_TEACHERS).
"""
import json
import os
import re
import sys
import unicodedata
from concurrent.futures import ThreadPoolExecutor, as_completed

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from harvest_youtube import search  # noqa: E402

OUT = os.path.join(ROOT, 'data', 'teachers.js')

TEACHERS = [
    {'k': 'loc', 'ten': 'Thầy Lý Phước Lộc', 'sub': 'Lý thuyết & phác đồ chữa bệnh'},
    {'k': 'ngoc', 'ten': 'Thầy Đỗ Đức Ngọc', 'sub': 'Khí công Y đạo · Âm dương ngũ hành'},
]

# chu de (k, nhan, tu khoa da bo dau)
TOPICS = [
    ('dau-dau', 'Đau đầu', ['đau đầu', 'nhức đầu', 'đau nửa đầu', 'migraine']),
    ('mat-ngu', 'Mất ngủ', ['mất ngủ', 'khó ngủ', 'ngủ không được', 'ngủ ít', 'chứng mất ngủ']),
    ('huyet-ap', 'Huyết áp', ['huyết áp', 'áp huyết', 'máu cao', 'máu thấp', 'cao huyết áp', 'hạ huyết áp']),
    ('tieu-duong', 'Tiểu đường', ['tiểu đường', 'đường huyết', 'insulin']),
    ('tim', 'Tim mạch', ['tim mạch', 'nhồi máu', 'mạch vành', 'đau tim', 'suy tim', 'đau ngực', 'tim to', 'hở van tim']),
    ('vai-gay', 'Vai – gáy', ['vai gáy', 'cổ vai', 'cứng cổ', 'cứng vai', 'đốt sống cổ', 'thoái hóa đốt sống cổ', 'cứng gáy']),
    ('dau-lung', 'Đau lưng – cột sống', ['đau lưng', 'cột sống', 'thoát vị', 'đĩa đệm', 'thần kinh tọa', 'đau mông', 'vẹo lưng']),
    ('dau-goi', 'Đau gối – khớp', ['đau gối', 'khớp gối', 'thoái hóa khớp', 'đau khớp', 'khớp háng', 'đau vai', 'cứng khớp', 'sưng khớp']),
    ('da-day', 'Dạ dày – bao tử', ['dạ dày', 'bao tử', 'trào ngược', 'ợ hơi', 'viêm hang vị', 'loét dạ dày', 'đau bao tử', 'viêm dạ dày']),
    ('dai-trang', 'Đại tràng – tiêu hoá', ['đại tràng', 'táo bón', 'tiêu chảy', 'đường ruột', 'ruột kích thích', 'đầy hơi', 'khó tiêu', 'lỵ']),
    ('gan', 'Gan – mật', ['gan', 'xơ gan', 'viêm gan', 'men gan', 'sỏi mật', 'túi mật', 'gan nhiễm mỡ']),
    ('than', 'Thận – tiết niệu', ['thận', 'sỏi thận', 'lọc thận', 'suy thận', 'bàng quang', 'tiểu buốt', 'sỏi bàng quang']),
    ('mat', 'Mắt', ['mắt mờ', 'thị lực', 'cườm', 'khô mắt', 'mộng thịt', 'đau mắt', 'mắt', 'nhìn mờ', 'lên mộng']),
    ('tai', 'Tai – ù tai', ['ù tai', 'nghe kém', 'chảy tai', 've tai', 'tai', 'điếc']),
    ('xoang', 'Xoang – mũi', ['xoang', 'nghẹt mũi', 'chảy mũi', 'viêm mũi', 'sổ mũi', 'mất mùi']),
    ('ho', 'Ho – hen – phổi', ['ho khan', 'ho đờm', 'ho ', ' ho', 'hen', 'phế quản', 'phổi', 'khó thở', 'tràn dịch', 'viêm phổi', 'ho ra máu']),
    ('rang', 'Răng – lợi', ['răng', 'lợi', 'nha chu', 'đau răng', 'sâu răng']),
    ('tri', 'Trĩ', ['bệnh trĩ', 'trĩ nội', 'trĩ ngoại', 'sa trực tràng', 'trĩ']),
    ('tuyen-giap', 'Tuyến giáp', ['tuyến giáp', 'thyroid', 'basedow', 'cường giáp', 'suy giáp', 'bướu cổ']),
    ('tien-liet', 'Tiền liệt tuyến', ['tiền liệt', 'phì đại tuyến tiền liệt', 'ung thư tiền liệt']),
    ('u-xo', 'U xơ – phụ khoa', ['u xơ', 'tử cung', 'kinh nguyệt', 'buồng trứng', 'vô sinh', 'rong kinh', 'u nang', 'đa nang', 'sa tử cung']),
    ('ung-thu', 'Ung thư', ['ung thư', 'u vú', 'khối u', 'tế bào ung thư', 'u não', 'u gan']),
    ('gut', 'Gút', ['gút', 'gout', 'acid uric', 'axit uric']),
    ('mo-mau', 'Mỡ máu', ['mỡ máu', 'nhiễm mỡ', 'cholesterol', 'cao mỡ', 'máu nhiễm mỡ']),
    ('beo-phi', 'Béo phì – giảm cân', ['béo phì', 'giảm cân', 'thừa cân', 'béo bụng']),
    ('tram-cam', 'Trầm cảm – lo âu', ['trầm cảm', 'lo âu', 'căng thẳng', 'stress', 'hoảng loạn', 'buồn bã']),
    ('te-tay', 'Tê tay – chuột rút', ['tê tay', 'tê chân', 'tê bì', 'chuột rút', 'tê ngón', 'tê nửa người', 'tê rần']),
    ('tinh-mach', 'Tĩnh mạch', ['tĩnh mạch', 'trướng tĩnh mạch', 'suy van', 'giãn mạch']),
    ('tieu-dem', 'Tiểu đêm – tiểu són', ['tiểu đêm', 'tiểu són', 'bí tiểu', 'tiểu nhiều', 'tiểu không tự chủ', 'đái dầm']),
    ('dot-quy', 'Đột quỵ – tai biến', ['đột quỵ', 'tai biến', 'nhồi máu não', 'xuất huyết não', 'di chứng']),
    ('tri-nho', 'Trí nhớ – thần kinh', ['trí nhớ', 'sa sút trí tuệ', 'alzheimer', 'parkinson', 'run tay', 'động kinh', 'đau thần kinh']),
    ('da-lieu', 'Da liễu', ['chàm', 'eczema', 'vẩy nến', 'mụn', 'ngứa', 'lang ben', 'dị ứng', 'mề đay', 'zona']),
    ('co-the', 'Cơ thể – toàn thân', ['suy nhược', 'mệt mỏi', 'chóng mặt', 'đau mình', 'cảm cúm', 'cảm mạo', 'sốt', 'hoa mắt']),
    ('ly-thuyet', 'Lý thuyết – âm dương', ['lý thuyết', 'âm dương', 'ngũ hành', 'đường sinh mệnh', 'tạng phủ', 'kinh lạc', 'khí công', 'huyết khí', 'y đạo']),
    ('bai-tap', 'Bài tập – động tác', ['bài tập', 'thể dục', 'vỗ', 'vuốt', 'chà', 'xoa', 'bấm', 'dẫn kinh', 'thái cực', 'dưỡng sinh', 'động công', 'tĩnh công']),
]

LOC_CH = {'loan nguyen', 'manh tien le', 'dienchan tube', 'suc khoe cho moi nha',
          'quanghung', 'xuxixuxa123', 'co the tu chua lanh', 'khoa k chau'}
NGOC_CH = {'do duc ngoc', 'khi cong y dao - thay do duc ngoc', 'khi cong y dao - do duc ngoc',
           'vie health (dong y khi cong)', 'anhtruong', 'thu vien hoang kim',
           'luong son thuy', 'hocphat de thay doi', 'meo vat vn', 'bac si kieu hai'}

BASE_QUERIES = {
    'loc': ['Lý Phước Lộc', 'thầy Lý Phước Lộc chữa bệnh', 'LPL chữa bệnh', 'Lý Phước Lộc DVD',
            'Lý Phước Lộc lý thuyết', 'Lý Phước Lộc hướng dẫn'],
    'ngoc': ['Đỗ Đức Ngọc', 'thầy Đỗ Đức Ngọc chữa bệnh', 'Khí Công Y Đạo', 'KCYD Đỗ Đức Ngọc',
             'Đỗ Đức Ngọc âm dương', 'Đỗ Đức Ngọc khí công', 'Đỗ Đức Ngọc áp huyết'],
}

TOPIC_QUERIES = [
    'đau đầu', 'mất ngủ', 'huyết áp', 'tiểu đường', 'tim', 'vai gáy', 'đau lưng', 'đau gối',
    'dạ dày', 'trào ngược', 'đại tràng', 'táo bón', 'gan', 'thận', 'sỏi thận', 'mắt', 'ù tai',
    'xoang', 'ho', 'hen', 'phổi', 'răng', 'trĩ', 'tuyến giáp', 'tiền liệt tuyến', 'u xơ tử cung',
    'kinh nguyệt', 'ung thư', 'gút', 'mỡ máu', 'béo phì', 'trầm cảm', 'tê tay', 'tĩnh mạch',
    'tiểu đêm', 'đột quỵ', 'chàm', 'đau khớp', 'suy nhược', 'chóng mặt',
]


def fold(s):
    s = (s or '').replace('đ', 'd').replace('Đ', 'D')
    s = unicodedata.normalize('NFD', s)
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return re.sub(r'\s+', ' ', s.lower()).strip()


def parse_views(txt):
    d = re.sub(r'[^0-9]', '', txt or '')
    return int(d) if d else 0


def teacher_of(title, ch, hint):
    t = fold(title)
    c = fold(ch)
    if 'ly phuoc loc' in t or re.search(r'\blpl\b', t) or 'thay loc' in t:
        return 'loc'
    if 'do duc ngoc' in t or 'khi cong y dao' in t or 'kcyd' in t:
        return 'ngoc'
    if c in LOC_CH and hint == 'loc':
        return 'loc'
    if c in NGOC_CH and hint == 'ngoc':
        return 'ngoc'
    return None


def topics_of(title):
    t = (title or '').lower()
    out = []
    for k, _, kws in TOPICS:
        for kw in kws:
            kw = kw.strip().lower()
            if not kw:
                continue
            pat = r'(?<![\wÀ-ỹ])' + re.escape(kw) + r'(?![\wÀ-ỹ])'
            if re.search(pat, t):
                out.append(k)
                break
    return out


def job(args):
    teacher, q = args
    try:
        res = search(q, max_n=18)
    except Exception as e:  # noqa
        return teacher, q, []
    return teacher, q, res


def main():
    tasks = []
    for k, qs in BASE_QUERIES.items():
        tasks += [(k, q) for q in qs]
    for topic in TOPIC_QUERIES:
        tasks.append(('loc', '%s thầy Lý Phước Lộc' % topic))
        tasks.append(('ngoc', '%s thầy Đỗ Đức Ngọc' % topic))
    print('queries', len(tasks), flush=True)

    found = {}
    done = 0
    with ThreadPoolExecutor(max_workers=3) as ex:
        futs = [ex.submit(job, t) for t in tasks]
        for f in as_completed(futs):
            hint, q, res = f.result()
            done += 1
            for v in res:
                by = teacher_of(v['t'], v['ch'], hint)
                if not by:
                    continue
                rec = found.get(v['id'])
                if rec:
                    if by not in rec['by']:
                        rec['by'].append(by)
                    continue
                found[v['id']] = {
                    'id': v['id'], 't': v['t'], 'ch': v['ch'], 'len': v['len'],
                    'views': v['views'], 'by': [by], 'tp': topics_of(v['t']),
                }
            if done % 20 == 0:
                print(done, '/', len(tasks), 'videos', len(found), flush=True)

    vids = sorted(found.values(), key=lambda x: -(x['views'] or 0))
    for v in vids:
        if len(v['by']) == 1:
            v['by'] = v['by'][0]
    # thong ke chu de
    counts = {}
    for v in vids:
        for by in ([v['by']] if isinstance(v['by'], str) else v['by']):
            for k in v['tp']:
                counts.setdefault(k, {}).setdefault(by, 0)
                counts[k][by] += 1
    topics = [{'k': k, 'ten': ten, 'n': sum(counts.get(k, {}).values()),
               'loc': counts.get(k, {}).get('loc', 0), 'ngoc': counts.get(k, {}).get('ngoc', 0)}
              for k, ten, _ in TOPICS if counts.get(k)]
    topics.sort(key=lambda x: -x['n'])

    data = {'teachers': TEACHERS, 'topics': topics, 'videos': vids}
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('window.HUYET_TEACHERS=')
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
        f.write(';\n')
    print('videos', len(vids), 'topics', len(topics), 'size %.1f KB' % (os.path.getsize(OUT) / 1024))
    noloc = sum(1 for v in vids if not v['tp'])
    print('khong gan duoc chu de:', noloc)


if __name__ == '__main__':
    main()
