# -*- coding: utf-8 -*-
"""Parse the cached Lan Ong Bi Phap point pages -> sources/parsed_lanong.json

Code is derived from the hero badge (#<order>/<total> • Kinh <Ten>) mapped to the
standard meridian prefix, so the record can be joined with the other sources.
"""
import os, re, json, html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "sources")
LANONG = os.path.join(SRC, "lanong")
OUT = os.path.join(SRC, "parsed_lanong.json")

KINH = {
    "Phế": "LU", "Đại Trường": "LI", "Vị": "ST", "Tỳ": "SP", "Tâm": "HT",
    "Tiểu Trường": "SI", "Bàng Quang": "BL", "Thận": "KI", "Tâm Bào": "PC",
    "Tam Tiêu": "TE", "Đởm": "GB", "Can": "LR", "Mạch Nhâm": "CV", "Nhâm": "CV",
    "Mạch Đốc": "GV", "Đốc": "GV",
}


def clean(s):
    if not s:
        return ""
    s = re.sub(r"(?is)<(script|style|svg|noscript|template)[^>]*>.*?</\1>", " ", s)
    s = re.sub(r"(?i)<br\s*/?>", "\n", s)
    s = re.sub(r"(?i)</(p|div|li|h[1-6]|tr|table|section|header|aside|blockquote)>", "\n", s)
    s = re.sub(r"<[^>]+>", "", s)
    s = html.unescape(s).replace("\u00a0", " ")
    s = re.sub(r"[ \t]+", " ", s)
    s = re.sub(r"[ ]*\n[ ]*", "\n", s)
    s = re.sub(r"\n{2,}", "\n", s)
    return s.strip()


def grab(pat, t, flags=re.S):
    m = re.search(pat, t, flags)
    return clean(m.group(1)) if m else ""


def parse(fn):
    raw = open(fn, "rb").read().decode("utf-8", "replace")
    rec = {"slug": os.path.splitext(os.path.basename(fn))[0]}

    badge = clean(grab(r'<span class="hero-badge">(.*?)</span>', raw))
    rec["badge"] = badge
    m = re.search(r"#(\d+)\s*/\s*(\d+)\s*[•·]\s*(?:Kinh|Mạch)?\s*(.*)", badge)
    if m:
        rec["order"] = int(m.group(1))
        rec["total"] = int(m.group(2))
        rec["kinhText"] = m.group(3).strip()
    else:
        rec["order"], rec["total"], rec["kinhText"] = None, None, ""
    prefix = ""
    for name in sorted(KINH, key=len, reverse=True):
        code = KINH[name]
        if rec["kinhText"].startswith(name):
            prefix = code
            break
    rec["prefix"] = prefix
    rec["code"] = (prefix + str(rec["order"])) if (prefix and rec["order"]) else ""

    rec["name"] = re.sub(r"^Huyệt\s+", "", clean(grab(r'<h1 class="hero-title">(.*?)</h1>', raw)))
    sub = grab(r'<p class="hero-sub">(.*?)</p>', raw)
    rec["heroSub"] = sub.replace("\n", " ")
    rec["titleTag"] = clean(grab(r"<title>(.*?)</title>", raw))
    rec["desc"] = clean(grab(r'<meta name="description" content="(.*?)"', raw, re.S)).replace("\n", " ")

    # sections by card title
    secs = {}
    for title, body in re.findall(r'(?is)<h2 class="card-title">(.*?)</h2>(.*?)(?=<h2 class="card-title">|<footer|</main>)', raw):
        secs[clean(title)] = clean(body)
    rec["sections"] = secs

    def sec(*keys):
        for key in keys:
            for k, v in secs.items():
                if key.lower() in k.lower():
                    return v
        return ""

    rec["viTri"] = sec("Cách Lấy", "Vị Trí &", "Vị Trí")
    rec["viTri"] = re.sub(r"^Vị trí:\s*", "", rec["viTri"])
    rec["giaiPhau"] = re.sub(r"^Giải phẫu:\s*", "", sec("Giải Phẫu"))
    rec["tacDung"] = sec("Tác Dụng")
    rec["kyThuat"] = sec("Phương Pháp")
    # warning box
    rec["luuY"] = clean(grab(r'<div class="warning-box">(.*?)</div>', raw))
    rec["luuY"] = re.sub(r"^[^:]{0,60}:\s*", "", rec["luuY"])
    # some pages repeat the warning box; keep the first sentence block only
    mm = re.search(r"(.*?)\s*⚠?\s*Lưu ý an toàn:", rec["luuY"])
    if mm:
        rec["luuY"] = mm.group(1).strip()
    rec["loTrinh"] = clean(grab(r"<strong>Lộ trình kinh mạch:</strong>\s*(.*?)</div>", raw))
    rec["img"] = clean(grab(r'<img src="([^"]+)" alt="Sơ đồ định vị', raw))
    if rec["img"].startswith("../"):
        rec["imgUrl"] = "https://yhct.lanongbiphap.com/" + rec["img"][3:]
    else:
        rec["imgUrl"] = ""
    return rec


def main():
    recs, bad = [], []
    for fn in sorted(os.listdir(LANONG)):
        if not fn.endswith(".html"):
            continue
        r = parse(os.path.join(LANONG, fn))
        recs.append(r)
        if not r["code"] or not r["name"]:
            bad.append((fn, r["badge"], r["name"], r["prefix"], r["order"]))
    json.dump(recs, open(OUT, "w", encoding="utf-8"), ensure_ascii=False)
    print("parsed", len(recs), "->", OUT)
    print("no code/name:", len(bad))
    for b in bad[:20]:
        print("  ", b)
    from collections import Counter
    c = Counter(r["code"] for r in recs if r["code"])
    print("dupe codes:", {k: v for k, v in c.items() if v > 1})
    print("has viTri", sum(1 for r in recs if r["viTri"]), "tacDung", sum(1 for r in recs if r["tacDung"]),
          "kyThuat", sum(1 for r in recs if r["kyThuat"]), "luuY", sum(1 for r in recs if r["luuY"]),
          "loTrinh", sum(1 for r in recs if r["loTrinh"]), "imgUrl", sum(1 for r in recs if r["imgUrl"]))


if __name__ == "__main__":
    main()
