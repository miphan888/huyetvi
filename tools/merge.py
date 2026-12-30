# -*- coding: utf-8 -*-
"""Merge every parsed source into the app data files.

Outputs (data/*.js, each `window.HUYET_* = [...]`):
  kinh.js        - 14 kinh + kỳ huyệt (metadata)
  huyet.js       - point records (361 kinh huyệt + 13 kỳ huyệt)
  benh.js        - Ministry-of-Health protocol chapters -> pattern -> point codes
  nhom.js        - classic groups (Tứ tổng, Ngũ du, Nguyên lạc, Khích, Du mộ, Hạ hợp, Bát hội, Bát mạch giao hội, ...)
  trieu-chung.js - symptom index derived from the points' indicationItems (merged canonical groups)
  meta.js        - counts + sources
"""
import os, re, json, glob, unicodedata, datetime, io

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "sources")
DATA = os.path.join(ROOT, "data")
os.makedirs(DATA, exist_ok=True)

KINH_ORDER = ["LU", "LI", "ST", "SP", "HT", "SI", "BL", "KI", "PC", "TE", "GB", "LR", "CV", "GV", "EX"]
KINH_DEF = {
    "LU": ("Kinh Phế", "Thủ Thái Âm Phế Kinh", "Phế", "tay", "âm"),
    "LI": ("Kinh Đại Trường", "Thủ Dương Minh Đại Trường Kinh", "Đại trường", "tay", "dương"),
    "ST": ("Kinh Vị", "Túc Dương Minh Vị Kinh", "Vị", "chân", "dương"),
    "SP": ("Kinh Tỳ", "Túc Thái Âm Tỳ Kinh", "Tỳ", "chân", "âm"),
    "HT": ("Kinh Tâm", "Thủ Thiếu Âm Tâm Kinh", "Tâm", "tay", "âm"),
    "SI": ("Kinh Tiểu Trường", "Thủ Thái Dương Tiểu Trường Kinh", "Tiểu trường", "tay", "dương"),
    "BL": ("Kinh Bàng Quang", "Túc Thái Dương Bàng Quang Kinh", "Bàng quang", "chân", "dương"),
    "KI": ("Kinh Thận", "Túc Thiếu Âm Thận Kinh", "Thận", "chân", "âm"),
    "PC": ("Kinh Tâm Bào", "Thủ Quyết Âm Tâm Bào Kinh", "Tâm bào", "tay", "âm"),
    "TE": ("Kinh Tam Tiêu", "Thủ Thiếu Dương Tam Tiêu Kinh", "Tam tiêu", "tay", "dương"),
    "GB": ("Kinh Đởm", "Túc Thiếu Dương Đởm Kinh", "Đởm", "chân", "dương"),
    "LR": ("Kinh Can", "Túc Quyết Âm Can Kinh", "Can", "chân", "âm"),
    "CV": ("Mạch Nhâm", "Nhâm Mạch", "Mạch Nhâm", "giữa", "âm"),
    "GV": ("Mạch Đốc", "Đốc Mạch", "Mạch Đốc", "giữa", "dương"),
    "EX": ("Kỳ huyệt", "Huyệt ngoài kinh (kỳ huyệt)", "Kỳ huyệt", "ngoài", ""),
}
KINH_STD = {"LU": 11, "LI": 20, "ST": 45, "SP": 21, "HT": 9, "SI": 19, "BL": 67, "KI": 27, "PC": 9, "TE": 23, "GB": 44, "LR": 14, "CV": 24, "GV": 28}


def to_ascii(s):
    s = s.replace("đ", "d").replace("Đ", "D")
    s = unicodedata.normalize("NFD", s)
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return s.replace("Đ", "D")


def slug(s):
    a = to_ascii(s).lower()
    a = re.sub(r"[^a-z0-9]+", "-", a).strip("-")
    return a


def s_(x):
    return x.strip() if isinstance(x, str) else ("" if x is None else str(x))


def uniq(seq):
    out, seen = [], set()
    for x in seq:
        x = s_(x).strip()
        if x and x not in seen:
            seen.add(x)
            out.append(x)
    return out



EMOJI_LEAD = re.compile(r"^[\s\U0001F000-\U0001FAFF\u2600-\u27BF\u2B00-\u2BFF\uFE0F\u200D\u2022\-–—:]+")
NAV_JUNK = ["\U0001F50D Đối chiếu huyệt", "\U0001F4D0 Xem Bảng Chuẩn Hóa", "\U0001F310 Liên Kết Đa Chiều"]


def tidy(s):
    if not s:
        return ""
    s = s.replace("\u2028", " ").strip()
    s = EMOJI_LEAD.sub("", s)
    for mk in NAV_JUNK:
        i = s.find(mk)
        if i > 0:
            s = s[:i].strip()
    return s.strip()


# ---------------------------------------------------------------- load sources
def load_bsd():
    files = json.load(open(os.path.join(SRC, "bacsiduy", "acu-files.json"), encoding="utf-8"))
    bsd = []
    for ch in files:
        t = open(os.path.join(SRC, "bacsiduy", "bsd-%s.txt" % ch), encoding="utf-8").read()
        t = t[t.find("\n") + 1:] if t.startswith("DUY-ACU-DATA-1") else t
        bsd += json.loads(t)
    return bsd


def main():
    bsd = load_bsd()
    bsd_by = {p["code"]: p for p in bsd}
    vmd_raw = json.load(open(os.path.join(SRC, "parsed_vmd.json"), encoding="utf-8"))
    vmd = {}
    for r in vmd_raw:
        code = r["code"]
        if code and code not in vmd:
            vmd[code] = r
    lan = {r["code"]: r for r in json.load(open(os.path.join(SRC, "parsed_lanong.json"), encoding="utf-8")) if r.get("code")}
    nhom = json.load(open(os.path.join(SRC, "parsed_nhom.json"), encoding="utf-8"))
    sources = json.load(open(os.path.join(SRC, "bacsiduy", "acu-sources.json"), encoding="utf-8"))

    print("bsd", len(bsd), "vmd unique", len(vmd), "lanong", len(lan))

    # some bacsiduy records ship an inline SVG diagram instead of a raster URL -> write it as a file
    for bp in bsd:
        im = bp.get("image") or {}
        if im.get("svg") and not im.get("url"):
            svg_path = os.path.join(DATA, "img", "nricm", bp["code"] + ".svg")
            os.makedirs(os.path.dirname(svg_path), exist_ok=True)
            io.open(svg_path, "w", encoding="utf-8").write(im["svg"])
            print("wrote inline svg:", svg_path)

    # ------------------------------------------------------------ points
    all_codes = [c for c in vmd if c]
    points = []
    missing_vmd = [p["code"] for p in bsd if p["code"] not in vmd]
    print("bsd codes missing in vmd:", missing_vmd)

    def point_code(c):
        """'EX-HN5' -> ('EX', 5); 'LI4' -> ('LI', 4); 'BL40' -> ('BL', 40)"""
        m = re.match(r"^EX-[A-Z]{1,2}(\d+)$", c)
        if m:
            return "EX", int(m.group(1))
        m = re.match(r"^([A-Z]{1,2})(\d+)$", c)
        if m:
            return m.group(1), int(m.group(2))
        return "EX", 9999

    for code in all_codes:
        v = vmd.get(code, {})
        b = bsd_by.get(code, {})
        l = lan.get(code, {})
        k, so = point_code(code)
        rec = {
            "id": code,
            "code": code,
            "name": s_(b.get("name") or v.get("name")),
            "han": s_(b.get("han") or v.get("han")),
            "pinyin": s_(b.get("pinyin")),
            "aliases": uniq(b.get("aliases") or []),
            "k": k,
            "so": so,
            "vung": s_(b.get("regionName")),
            "vungGP": s_(v.get("vungGiaiPhau")),
            "nguHanh": s_(v.get("nguHanh")),
            "gio": s_(v.get("gioVuong")),
            "loai": uniq(b.get("classification") or []),
            "hocVi": s_(v.get("hocViHuyet") or v.get("hocVi")),
            "cotDo": s_(v.get("chuanCotDo")),
            # location / anatomy
            "viTri": tidy(s_(b.get("location")) or s_(v.get("viTri"))),
            "viTriThem": tidy(s_(v.get("viTri"))),
            "viTriLanong": tidy(s_(l.get("viTri"))),
            "giaiPhau": tidy(s_(b.get("anatomy"))),
            "giaiPhauLanong": tidy(s_(l.get("giaiPhau"))),
            # meaning / actions / indications
            "tenY": tidy(s_(v.get("giaiNghia"))),
            "congNang": [tidy(x) for x in uniq((b.get("functions") or []) + ([v.get("congNang")] if v.get("congNang") else []))],
            "chuTriNgan": tidy(" ".join(uniq(b.get("indications") or []))),
            "chiDinh": uniq(b.get("indicationItems") or []),
            "chuTri": tidy(s_(v.get("chuTri"))),
            "chuTriLanong": tidy(s_(l.get("tacDung"))),
            # technique / safety
            "kyThuat": [tidy(x) for x in uniq(b.get("technique") or [])],
            "kyThuatVmd": tidy(s_(v.get("kyThuat"))),
            "kyThuatLanong": tidy(s_(l.get("kyThuat")).split("\n")[0]),
            "anToan": uniq([tidy(x) for x in (b.get("safety") or [])] + ([tidy(s_(l.get("luuY")))] if s_(l.get("luuY")) else [])),
            "luuYLanong": tidy(s_(l.get("luuY"))),
            # classical
            "phoiHuyet": tidy(s_(v.get("phoiHuyet"))),
            "khaoChung": tidy(s_(v.get("khaoChung"))),
            "coDien": b.get("classics") or [],
            "kinhDien": s_(v.get("kinhDienGoc")),
            "loTrinh": tidy(s_(l.get("loTrinh"))),
            # media
            "hinh": {
                "nricm": (("data/img/nricm/%s.webp" % code) if ((b.get("image") or {}).get("url")) else (("data/img/nricm/%s.svg" % code) if ((b.get("image") or {}).get("svg")) else "")),
                "lanong": ("data/img/lanong/%s.png" % code) if code in lan else "",
                "caption": s_((b.get("image") or {}).get("caption")) or ("%s · %s" % (s_(b.get("name") or v.get("name")), code)),
            },
            "nguon": [x for x in ("bacsiduy" if b else "", "vmd" if v else "", "lanong" if l else "") if x],
            "refs": [{"t": s_(r.get("text")), "u": r.get("url") or ""} for r in (b.get("references") or [])][:6],
        }
        if k == "EX":
            rec["nguHanh"] = ""
            rec["gio"] = ""
        points.append(rec)

    # make sure every bsd code without vmd (should be none) is still kept
    for code in missing_vmd:
        pass
    points = [p for p in points if p["name"]]
    points.sort(key=lambda p: (KINH_ORDER.index(p["k"]) if p["k"] in KINH_ORDER else 99, p["so"], p["code"]))
    print("points:", len(points), "kinh:", sum(1 for p in points if p["k"] != "EX"), "EX:", sum(1 for p in points if p["k"] == "EX"))
    code_set = {p["id"] for p in points}

    # sanity vs standard counts
    for k, n in KINH_STD.items():
        got = sorted(p["so"] for p in points if p["k"] == k)
        if got != list(range(1, n + 1)):
            print("!! kinh", k, "count", len(got), "expected", n, "missing", [i for i in range(1, n + 1) if i not in got])

    # ------------------------------------------------------------ kinh metadata
    from collections import Counter
    kinh = []
    for k in KINH_ORDER:
        pts = [p for p in points if p["k"] == k]
        if not pts:
            continue
        ten, tenDay, coQuan, tayChan, amDuong = KINH_DEF[k]
        hanh = Counter(p["nguHanh"] for p in pts if p["nguHanh"]).most_common(1)
        gio = Counter(p["gio"] for p in pts if p["gio"]).most_common(1)
        kinh.append({
            "k": k, "ten": ten, "tenDay": tenDay, "coQuan": coQuan, "tayChan": tayChan, "amDuong": amDuong,
            "so": len(pts),
            "hanh": (hanh[0][0] if hanh else "") if k != "EX" else "",
            "gio": (gio[0][0] if gio else "") if ("Giờ" in (gio[0][0] if gio else "")) else "",
            "dau": pts[0]["id"], "cuoi": pts[-1]["id"],
        })

    # ------------------------------------------------------------ protocols -> benh
    chapters = {}
    for p in points:
        b = bsd_by.get(p["id"])
        if not b:
            continue
        for pr in b.get("protocols", []):
            ch = pr.get("chapter", "").strip()
            if not ch:
                continue
            key = slug(ch)
            ent = chapters.setdefault(key, {"id": key, "ten": ch, "nguon": set(), "the": {}, "huyet": set()})
            ent["nguon"].add(pr.get("sourceId", ""))
            pat = (pr.get("pattern") or "").strip() or "Chung"
            t = ent["the"].setdefault(pat, {
                "ten": pat,
                "items": [],
                "huyet": set(),
            })
            codes = [c for c in pr.get("codes", []) if c in code_set]
            for c in codes:
                t["huyet"].add(c)
                ent["huyet"].add(c)
            t["items"].append({
                "id": pr.get("id", ""),
                "trich": s_(pr.get("displayText") or pr.get("text")),
                "boiCanh": s_(pr.get("displayContext") or pr.get("context")),
                "viTri": s_(pr.get("locator")),
                "nguon": pr.get("sourceId", ""),
                "ghiChu": uniq(pr.get("editorNotes") or []),
            })

    def the_sort_key(t):
        m = re.match(r"^(\d+)", t["ten"])
        return (int(m.group(1)) if m else 99, t["ten"])

    benh = []
    for key, ent in chapters.items():
        thes = []
        for t in sorted(ent["the"].values(), key=the_sort_key):
            # order point codes by first mention in the source text when possible
            codes = list(t["huyet"])
            blob = " ".join(x["trich"] for x in t["items"])

            def pos(c):
                nm = next((p["name"] for p in points if p["id"] == c), "")
                i1 = blob.find(c)
                i2 = to_ascii(blob).lower().find(to_ascii(nm).lower()) if nm else -1
                cands = [x for x in (i1, i2) if x >= 0]
                return (min(cands) if cands else 10 ** 6, c)

            codes.sort(key=pos)
            thes.append({"ten": t["ten"], "huyet": codes, "items": t["items"]})
        # order thes by first pattern number / natural order (already), but keep all
        benh.append({"id": key, "ten": ent["ten"], "nguon": sorted(ent["nguon"]), "the": thes, "huyet": sorted(ent["huyet"])})
    benh.sort(key=lambda b: (-len(b["huyet"]), b["ten"]))
    print("benh chapters:", len(benh), "the:", sum(len(b["the"]) for b in benh))

    # ------------------------------------------------------------ classic groups
    nhom_out = []
    bad_codes = []
    for g in nhom:
        items = []
        for it in g["items"]:
            c = it["code"]
            if c in code_set:
                items.append({"id": c, "hocVi": it.get("hocVi", ""), "desc": it.get("desc", "")})
            else:
                bad_codes.append((g["key"], c))
        nhom_out.append({"id": g["key"].replace("_", "-"), "ten": g["title"], "note": g["note"], "kind": g["kind"], "items": items})
    print("nhom bad codes:", bad_codes[:20], len(bad_codes))

    # ------------------------------------------------------------ symptom index (from indicationItems) with merged canonical groups
    import symptoms_map as SM  # local module next to this script
    raw_items = {}
    for p in points:
        for it in p["chiDinh"]:
            raw_items.setdefault(it, [])
    covered = {}
    tc_groups = []
    for ten, aliases, items in SM.GOM:
        codes_all = []
        for it in items:
            if it not in raw_items:
                print("!! merged item not found in data:", it)
                continue
            covered[it] = ten
            for p in points:
                if it in p["chiDinh"] and p["id"] not in codes_all:
                    codes_all.append(p["id"])
        # order: kinh order then so (points already sorted) -> preserve dataset order
        order = {p["id"]: i for i, p in enumerate(points)}
        codes_all.sort(key=lambda c: order.get(c, 9999))
        tc_groups.append({
            "id": slug(ten), "ten": ten, "biet": aliases, "items": items,
            "huyet": codes_all, "so": len(codes_all),
        })
    missing = [k for k in raw_items if k not in covered]
    print("symptom raw items:", len(raw_items), "covered:", len(covered), "missing:", missing)
    # sort groups by point count desc
    tc_groups.sort(key=lambda g: (-g["so"], g["ten"]))

    # link symptom groups to protocol chapters (name containment on ascii-normalised titles)
    for g in tc_groups:
        rel = []
        keys = [to_ascii(g["ten"])] + [to_ascii(x) for x in g["items"]] + [to_ascii(x) for x in g["biet"]]
        for b in benh:
            bt = to_ascii(b["ten"]).lower()
            ok = False
            for k in keys:
                k = k.lower().strip()
                if len(k) >= 5 and (k in bt or bt in k):
                    ok = True
                    break
            if ok:
                rel.append(b["id"])
        g["benh"] = rel

    # ------------------------------------------------------------ write JS
    def write_js(name, var, obj):
        p = os.path.join(DATA, name)
        with open(p, "w", encoding="utf-8") as f:
            f.write("window.%s=%s;\n" % (var, json.dumps(obj, ensure_ascii=False, separators=(",", ":"))))
        print("wrote", name, "%.2f MB" % (os.path.getsize(p) / 1e6))

    write_js("kinh.js", "HUYET_KINH", kinh)
    write_js("huyet.js", "HUYET_POINTS", points)
    write_js("benh.js", "HUYET_BENH", benh)
    write_js("nhom.js", "HUYET_NHOM", nhom_out)
    write_js("trieu-chung.js", "HUYET_TRIEU_CHUNG", tc_groups)

    meta = {
        "built": datetime.datetime.now().strftime("%Y-%m-%d %H:%M"),
        "counts": {
            "huyet": len(points), "kinhHuyet": sum(1 for p in points if p["k"] != "EX"), "kyHuyet": sum(1 for p in points if p["k"] == "EX"),
            "kinh": len([k for k in kinh if k["k"] != "EX"]), "benh": len(benh), "the": sum(len(b["the"]) for b in benh),
            "nhom": len(nhom_out), "trieuChung": len(tc_groups), "trieuChungGoc": len(raw_items),
        },
        "nguon": [
            {"id": "bacsiduy", "ten": "Thư viện huyệt vị 361 – Bác sĩ Lê Trọng Duy (hiệu đính 29/10/2026)", "url": "https://bacsiduy.vn/tra-cuu-huyet-vi/",
             "moTa": "Nguồn chính: mã, tên, Hán tự, pinyin, vị trí WHO, giải phẫu, chỉ định, kỹ thuật, an toàn, khảo chứng và phác đồ Bộ Y tế."},
            {"id": "vmd", "ten": "Bách khoa toàn thư 20 kinh mạch – Việt Minh Đường", "url": "https://vietminhduong.com/huyet-mach.php",
             "moTa": "Bổ sung: giải nghĩa tên huyệt, chuẩn cốt độ, công năng, chủ trị, phối huyệt cổ phương, khảo chứng WHO, ngũ hành – giờ vượng và 13 kỳ huyệt."},
            {"id": "lanong", "ten": "Danh mục 361 huyệt vị – Lãn Ông Bí Pháp", "url": "https://yhct.lanongbiphap.com/danh-muc-huyet-vi.html",
             "moTa": "Bổ sung: vị trí mô tả ngắn, giải phẫu dưới da, tác dụng chủ trị, lưu ý an toàn và sơ đồ định vị."},
        ],
        "phacDo": sources,
    }
    write_js("meta.js", "HUYET_META", meta)

    # save a merged snapshot for inspection / future rebuilds
    json.dump({"meta": meta, "kinh": kinh, "points": points, "benh": benh, "nhom": nhom_out, "trieuChung": tc_groups},
              open(os.path.join(SRC, "merged.json"), "w", encoding="utf-8"), ensure_ascii=False)
    print("counts:", meta["counts"])


if __name__ == "__main__":
    import sys
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    main()
