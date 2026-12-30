# -*- coding: utf-8 -*-
"""Extract the Viet Minh Duong per-point interactive SVG map from the cached
sources/vmd/*.html pages and write data/maps.js (window.HUYET_MAPS = {CODE: "<svg…>"}).

The map shows the current point pinned + the neighbouring point codes; the
original <a href="/huyet-mach.php?huyet=slug"> links are rewritten to
#/huyet/<CODE> so they navigate inside this app.
"""
import os, re, json

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "sources")
VMD = os.path.join(SRC, "vmd")
OUT = os.path.join(SRC, "maps_raw.json")  # raw sanitized SVGs (codes as labels); relabel_maps.py -> data/maps.js


def main():
    parsed = json.load(open(os.path.join(SRC, "parsed_vmd.json"), encoding="utf-8"))
    slug2code = {r["slug"]: r["code"] for r in parsed if r.get("slug") and r.get("code")}
    codes = {r["code"] for r in parsed if r.get("code")}

    maps, missing = {}, []
    for fn in sorted(os.listdir(VMD)):
        if not fn.endswith(".html"):
            continue
        slug = fn[:-5]
        t = open(os.path.join(VMD, fn), "rb").read().decode("utf-8", "replace")
        m = re.search(r'<svg[^>]*aria-label="Sơ đồ định vị huyệt[^"]*"[^>]*>.*?</svg>', t, re.S)
        if not m:
            i = t.find("Bản Đồ Định Vị Giải Phẫu Tương Tác")
            if i > 0:
                m = re.search(r"<svg.*?</svg>", t[i:i + 80000], re.S)
        if not m:
            missing.append(slug)
            continue
        svg = m.group(0)
        code = slug2code.get(slug)
        if not code:
            continue
        if code in maps:
            continue

        svg = re.sub(r"(?is)<script[^>]*>.*?</script>", "", svg)
        svg = re.sub(r'\son[a-z]+\s*=\s*"[^"]*"', "", svg)

        def fix(mo):
            attrs, inner = mo.group(1), mo.group(2)
            sm = re.search(r"huyet=([a-zA-Z0-9\-]+)", attrs)
            c = slug2code.get(sm.group(1)) if sm else None
            if c and c in codes:
                return '<a href="#/huyet/%s">%s</a>' % (c, inner)
            return inner

        svg = re.sub(r'(?is)<a\s([^>]*?)>(.*?)</a>', fix, svg)
        # unique gradient id per point (the page embeds exactly one map, but keep it clean)
        svg = svg.replace("vmdPinGlow", "vmdPinGlow_" + code.replace("-", ""))
        # drop the fixed width/max-width style of the source; our CSS sizes it
        svg = re.sub(r'(<svg[^>]*?)\sstyle="[^"]*"', r"\1", svg, count=1)
        svg = svg.replace("<svg ", '<svg class="vmdmap" ', 1)
        svg = re.sub(r"\s*\n\s*", " ", svg).strip()
        svg = re.sub(r">\s+<", "><", svg)
        maps[code] = svg

    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(maps, f, ensure_ascii=False)
    print("maps:", len(maps), "missing pages:", len(missing), missing[:10])
    print("size: %.2f MB" % (os.path.getsize(OUT) / 1e6))
    # coverage against merged points
    merged = json.load(open(os.path.join(SRC, "merged.json"), encoding="utf-8"))
    have = [p["code"] for p in merged["points"] if p["code"] not in maps]
    print("points without map:", len(have), have[:20])


if __name__ == "__main__":
    main()
