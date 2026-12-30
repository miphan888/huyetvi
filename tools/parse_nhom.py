# -*- coding: utf-8 -*-
"""Parse the 10 cached Viet Minh Duong group pages -> sources/parsed_nhom.json"""
import os, re, json, html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "sources")
IN = os.path.join(SRC, "vmd-nhom")
OUT = os.path.join(SRC, "parsed_nhom.json")

TITLES = {
    "tu_tong": ("Lục tổng / Tứ tổng huyệt", "Bộ huyệt tổng chỉ huy – kinh điển «Tứ tổng huyệt» (Hợp Cốc, Ủy Trung, Liệt Khuyết, Túc Tam Lý) và Lục tổng (thêm Nội Quan, Thái Xung)", "kinh-dien"),
    "ngu_du": ("Ngũ du huyệt", "60 huyệt Ngũ du (Tỉnh – Huỳnh – Du – Kinh – Hợp) trên 12 kinh chính, phân bổ/tả theo Ngũ hành", "kinh-dien"),
    "nguyen_lac": ("Nguyên huyệt – Lạc huyệt", "12 Nguyên huyệt và 15 Lạc huyệt (kể cả Đại bao của Tỳ)", "kinh-dien"),
    "khich_huyet": ("Khích huyệt", "16 Khích huyệt – nơi khí huyết tụ sâu, dùng trong bệnh cấp và bệnh huyết", "kinh-dien"),
    "du_mo": ("Bối du – Mộ huyệt", "12 Bối du huyệt (Du huyệt của tạng phủ) và 12 Mộ huyệt (nơi tạng phủ tụ khí)", "kinh-dien"),
    "ha_hop": ("Hạ hợp huyệt", "6 Hạ hợp huyệt của lục phủ (Vị, Đại trường, Tiểu trường, Tam tiêu, Bàng quang, Đởm)", "kinh-dien"),
    "bat_hoi": ("Bát hội huyệt", "8 Hội huyệt (hội của tạng, phủ, khí, huyết, gân, mạch, xương, tủy)", "kinh-dien"),
    "bat_mach": ("Bát mạch giao hội", "8 mạch kỳ kinh và các huyệt giao hội chủ chốt", "kinh-dien"),
    "mat_ngu": ("Huyệt trị mất ngủ", "Nhóm huyệt thường dùng cho chứng mất ngủ, khó ngủ, ngủ không sâu (nhóm tham khảo của Việt Minh Đường)", "tham-khao"),
    "xuong_khop": ("Cổ vai gáy & cột sống", "Nhóm huyệt vùng cổ – vai – gáy và cột sống (nhóm tham khảo của Việt Minh Đường)", "tham-khao"),
}


def clean(s):
    s = re.sub(r"(?is)<(script|style|svg|noscript)[^>]*>.*?</\1>", " ", s)
    s = re.sub(r"(?i)<br\s*/?>", " ", s)
    s = re.sub(r"<[^>]+>", " ", s)
    s = html.unescape(s).replace("\u00a0", " ")
    return re.sub(r"\s+", " ", s).strip()


def parse(fn, key):
    t = open(fn, "rb").read().decode("utf-8", "replace")
    i = t.find("Kết Quả Tra Cứu Huyệt Đạo")
    seg = t[i:] if i > 0 else t
    m = re.search(r"\((\d+)\s*huy[ệê]t\)", clean(seg[:400]))
    declared = int(m.group(1)) if m else None
    cards = re.findall(r'(?is)<div class="vmd-card">(.*?)<div style="margin-top:12px;[^"]*">', seg)
    items = []
    for c in cards:
        code = clean(re.search(r'vmd-tag-pro">(.*?)</span>', c, re.S).group(1)).upper() if re.search(r'vmd-tag-pro">(.*?)</span>', c, re.S) else ""
        h3 = re.search(r"(?is)<h3>(.*?)</h3>", c)
        name = ""
        slug = ""
        if h3:
            hm = re.search(r'href="[^"]*huyet=([a-zA-Z0-9\-]+)"', h3.group(1))
            slug = hm.group(1) if hm else ""
            nm = re.sub(r"(?is)<span[^>]*>.*?</span>", "", h3.group(1))
            name = clean(nm)
            name = re.sub(r"^Huy[ệê]t\s+", "", name).strip()
        # classification line: div before <p>
        hm2 = re.search(r"(?is)</h3>\s*<div[^>]*>(.*?)</div>", c)
        hocVi = clean(hm2.group(1)) if hm2 else ""
        pm = re.search(r"(?is)<p[^>]*>(.*?)</p>", c)
        desc = clean(pm.group(1)) if pm else ""
        if code:
            items.append({"code": code, "name": name, "slug": slug, "hocVi": hocVi, "desc": desc.rstrip("… ")})
    title, note, kind = TITLES.get(key, (key, "", "kinh-dien"))
    return {"key": key, "title": title, "note": note, "kind": kind, "declared": declared, "items": items}


def main():
    out = []
    for key in TITLES:
        fn = os.path.join(IN, key + ".html")
        if not os.path.exists(fn):
            print("missing", key)
            continue
        g = parse(fn, key)
        out.append(g)
        print("%-12s declared=%s parsed=%d" % (key, g["declared"], len(g["items"])))
    json.dump(out, open(OUT, "w", encoding="utf-8"), ensure_ascii=False)
    print("->", OUT)


if __name__ == "__main__":
    main()
