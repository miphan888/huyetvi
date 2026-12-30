# -*- coding: utf-8 -*-
"""Parse the cached Viet Minh Duong point pages into structured JSON.

Output: sources/parsed_vmd.json  (list of records)
"""
import os, re, json, html, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "sources")
VMD = os.path.join(SRC, "vmd")
OUT = os.path.join(SRC, "parsed_vmd.json")


def clean(s):
    if not s:
        return ""
    s = re.sub(r"(?is)<(script|style|svg|noscript|template)[^>]*>.*?</\1>", " ", s)
    s = re.sub(r"(?i)<br\s*/?>", "\n", s)
    s = re.sub(r"(?i)</(p|div|li|h[1-6]|tr|table|section|header|aside|blockquote)>", "\n", s)
    s = re.sub(r"(?i)</t[dh]>", " ", s)
    s = re.sub(r"<[^>]+>", "", s)
    s = html.unescape(s)
    s = s.replace("\u00a0", " ")
    s = re.sub(r"[ \t]+", " ", s)
    s = re.sub(r"[ ]*\n[ ]*", "\n", s)
    s = re.sub(r"\n{2,}", "\n", s)
    return s.strip()


def strip_emoji(s):
    if not s:
        return ""
    s = re.sub(r"[\U0001F000-\U0001FAFF\u2600-\u27BF\u2B00-\u2BFF\uFE0F\u200D]+", " ", s)
    return re.sub(r"\s+", " ", s).strip(" :.\u2022-–—")


def section_map(prose_html):
    """Split the h3-headed prose into {normalised title: text}."""
    parts = re.split(r"(?i)<h3[^>]*>(.*?)</h3>", prose_html, flags=re.S)
    out = {}
    if len(parts) < 3:
        return out
    # parts: [lead, h1, body1, h2, body2, ...]
    for i in range(1, len(parts), 2):
        head = strip_emoji(clean(parts[i]))
        body = clean(parts[i + 1]) if i + 1 < len(parts) else ""
        out[head] = body
    return out


def pick(secs, *keys):
    for k, v in secs.items():
        kl = k.lower()
        for key in keys:
            if key in kl:
                return v
    return ""


def grab(pattern, text, flags=re.S):
    m = re.search(pattern, text, flags)
    if not m:
        return ""
    return m.group(1) if m.groups() else m.group(0)


def parse_page(fn):
    raw = open(fn, "rb").read().decode("utf-8", "replace")
    rec = {"slug": os.path.splitext(os.path.basename(fn))[0]}

    rec["code"] = strip_emoji(clean(grab(r'class="vmd-tag vmd-tag-pro"[^>]*>(.*?)</span>', raw))).upper()
    rec["meridianTag"] = clean(grab(r'class="vmd-tag vmd-tag-svg"[^>]*>(.*?)</a>', raw))
    rec["hocVi"] = clean(grab(r'class="vmd-tag vmd-tag-free"[^>]*>(.*?)</span>', raw))
    t = grab(r'<h2 class="vmd-wiki-title">(.*?)</h2>', raw)
    if t:
        han = clean(grab(r'<span class="hannom-interactive"[^>]*>(.*?)</span>', t))
        name = clean(re.sub(r'(?is)<span[^>]*>.*?</span>', ' ', t))
        name = re.sub(r'^Huy\u1ec7t\s+', '', name).strip()
        rec["name"] = name
        rec["han"] = han
    else:
        rec["name"] = ""
        rec["han"] = ""

    # infobox
    box = {}
    for th, td in re.findall(r'(?is)<tr>\s*<th[^>]*>(.*?)</th>\s*<td[^>]*>(.*?)</td>\s*</tr>', raw):
        box[strip_emoji(clean(th))] = clean(td)
    rec["infobox"] = box
    rec["duongKinh"] = box.get("Đường kinh", "")
    rec["nguHanh"] = box.get("Ngũ hành", "")
    rec["gioVuong"] = box.get("Giờ vượng", "")
    rec["hocViHuyet"] = box.get("Học vị huyệt", "")
    rec["vungGiaiPhau"] = box.get("Vùng giải phẫu", "")
    rec["kinhDienGoc"] = box.get("Kinh điển gốc", "")

    # cun line  (<div class="vmd-wiki-visual-foot"> 📏 <strong>Chuẩn Cốt Độ (Thốn):</strong> ... </div>)
    m = re.search(r'Chu[ẩâ]n C[ốo]t Đ[ộo]\s*\(Th[ốo]n\)\s*:?\s*(?:</strong>)?(.*?)</div>', raw, re.S)
    rec["chuanCotDo"] = clean(m.group(1)) if m else ""
    if rec["chuanCotDo"].startswith("<"):
        rec["chuanCotDo"] = clean(rec["chuanCotDo"])
    # leading emoji on prose fields
    for k in ("viTri", "phoiHuyet", "giaiNghia", "congNang", "chuTri", "kyThuat", "khaoChung", "chuanCotDo"):
        if rec.get(k):
            rec[k] = re.sub(r"^[\s📍🔗📏⚠️✅☸️🔍]+", "", rec[k]).strip()

    # clock line before prose
    m = re.search(r'(Gi[ờo]\s+\w+\s*\([0-9:–\- ]+\)\s*[•·].*?)</', raw)
    if m and not rec.get("gioVuong"):
        rec["gioVuong"] = clean(m.group(1))

    # prose block
    pm = re.search(r'(?is)<div class="hannom-interactive vmd-wiki-prose">(.*?)</div>\s*(?:<!--|<section|<div class="vmd-wiki-rel|<div class="card)', raw)
    prose = pm.group(1) if pm else ""
    if not prose:
        i = raw.find("1. Giải Nghĩa")
        j = raw.find('<aside', i)
        if i > 0:
            prose = raw[max(0, i - 500): j if j > 0 else i + 40000]
    secs = section_map(prose)
    rec["sections"] = secs
    rec["giaiNghia"] = pick(secs, "giải nghĩa", "giai nghia")
    rec["viTri"] = pick(secs, "vị trí", "vi tri")
    rec["congNang"] = pick(secs, "công năng", "cong nang")
    rec["chuTri"] = pick(secs, "chủ trị", "chu tri")
    rec["phoiHuyet"] = pick(secs, "phối huyệt", "phoi huyet")
    rec["kyThuat"] = pick(secs, "kỹ thuật", "ky thuat")
    rec["khaoChung"] = pick(secs, "khảo chứng", "khao chung")

    # section 7 structured key-values (strong labels)
    kc = {}
    if rec["khaoChung"]:
        # re-extract from raw html of section 7 to get <strong>label:</strong> value pairs
        pass
    rec["khaoChungKV"] = kc

    # breadcrumb name
    m = re.search(r'<strong>([^<]+)</strong>\s*</nav>', raw)
    rec["crumb"] = clean(m.group(1)) if m else ""

    # title tag
    rec["titleTag"] = clean(grab(r"<title>(.*?)</title>", raw))
    return rec


def main():
    files = sorted(os.listdir(VMD))
    recs = []
    empty = []
    for i, fn in enumerate(files):
        if not fn.endswith(".html"):
            continue
        r = parse_page(os.path.join(VMD, fn))
        recs.append(r)
        if not r["code"] or not r["name"] or not r["chuTri"]:
            empty.append((fn, bool(r["code"]), bool(r["name"]), len(r["sections"]), bool(r["chuTri"])))
    json.dump(recs, open(OUT, "w", encoding="utf-8"), ensure_ascii=False)
    print("parsed", len(recs), "->", OUT)
    print("incomplete:", len(empty))
    for e in empty[:40]:
        print("  ", e)
    # quick stats
    from collections import Counter
    c = Counter(bool(r["viTri"]) + bool(r["congNang"]) + bool(r["chuTri"]) + bool(r["phoiHuyet"]) + bool(r["kyThuat"]) + bool(r["khaoChung"]) + bool(r["giaiNghia"]) for r in recs)
    print("field count distribution:", dict(c))
    # show one
    r = [x for x in recs if x["code"] == "LI4"][0]
    print(json.dumps({k: (v[:200] if isinstance(v, str) else v) for k, v in r.items() if k not in ("sections",)}, ensure_ascii=False, indent=1)[:2500])


if __name__ == "__main__":
    main()
