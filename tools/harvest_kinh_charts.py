# -*- coding: utf-8 -*-
"""Download the 14 classic meridian charts (cổ đồ, chữ Hán) AND the 14 Vietnamese-labelled
meridian diagrams (sơ đồ đường kinh tiếng Việt).

Outputs:
  data/img/kinh/<K>.jpg    cổ đồ 720x1080 (vietminhduong.com)
  data/img/kinhvn/<K>.jpg  sơ đồ đường kinh tiếng Việt (~900 px, iteracarevn.com, 12/2024)
  data/media.js            window.HUYET_MEDIA = {kinh:{K:path}, kinhVn:{K:path}}
"""
import os, json, urllib.request, io as _io
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "img", "kinh")
OUTVN = os.path.join(ROOT, "data", "img", "kinhvn")
MEDIA = os.path.join(ROOT, "data", "media.js")
BASE = "https://vietminhduong.com/assets/img/kinhmach/"
BASEVN = "https://iteracarevn.com/wp-content/uploads/2024/12/"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
MAP = {
    "LU": "phe_kinh.jpg", "LI": "daitruong_kinh.jpg", "ST": "vi_kinh.jpg", "SP": "ty_kinh.jpg",
    "HT": "tam_kinh.jpg", "SI": "tieutruong_kinh.jpg", "BL": "bangquang_kinh.jpg", "KI": "than_kinh.jpg",
    "PC": "tambao_kinh.jpg", "TE": "tamtieu_kinh.jpg", "GB": "dom_kinh.jpg", "LR": "can_kinh.jpg",
    "CV": "nham_mach.jpg", "GV": "doc_mach.jpg",
}
# sơ đồ đường kinh tiếng Việt (12 đường kinh + Nhâm mạch + Đốc mạch)
KINHVN = {
    "LU": "duong-kinh-phe.jpg", "LI": "duong-kinh-dai-truong.jpg", "ST": "duong-kinh-vi.jpg", "SP": "duong-kinh-ty.jpg",
    "HT": "duong-kinh-tam.jpg", "SI": "duong-kinh-tieu-truong.jpg", "BL": "duong-kinh-bang-quang.jpg", "KI": "duong-kinh-than.jpg",
    "PC": "duong-kinh-tam-bao.jpg", "TE": "duong-kinh-tam-tieu.jpg", "GB": "duong-kinh-dom.jpg", "LR": "duong-kinh-can.jpg",
    "CV": "mach-nham.jpg", "GV": "mach-doc.jpg",
}


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    return urllib.request.urlopen(req, timeout=45).read()


def main():
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(OUTVN, exist_ok=True)
    out, outvn = {}, {}
    for k, fn in MAP.items():
        dst = os.path.join(OUT, k + ".jpg")
        if not os.path.exists(dst) or os.path.getsize(dst) < 20000:
            im = Image.open(_io.BytesIO(fetch(BASE + fn))).convert("RGB")
            w = 720
            im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            im.save(dst, "JPEG", quality=84, optimize=True, progressive=True)
            print("cổ đồ", k, fn, os.path.getsize(dst))
        out[k] = "data/img/kinh/%s.jpg" % k

    for k, fn in KINHVN.items():
        dst = os.path.join(OUTVN, k + ".jpg")
        if not os.path.exists(dst) or os.path.getsize(dst) < 15000:
            data = fetch(BASEVN + fn)
            im = Image.open(_io.BytesIO(data)).convert("RGB")
            # keep the original resolution (already ~900 px, ~40-60 KB); just re-save optimised
            im.save(dst, "JPEG", quality=88, optimize=True, progressive=True)
            print("sơ đồ VN", k, fn, os.path.getsize(dst), "%dx%d" % im.size)
        outvn[k] = "data/img/kinhvn/%s.jpg" % k

    with open(MEDIA, "w", encoding="utf-8") as f:
        f.write("window.HUYET_MEDIA=%s;\n" % json.dumps({"kinh": out, "kinhVn": outvn}, ensure_ascii=False, separators=(",", ":")))
    tot = sum(os.path.getsize(os.path.join(d, f)) for d in (OUT, OUTVN) for f in os.listdir(d))
    print("media.js written; kinh %d + kinhVn %d; total %.1f MB" % (len(out), len(outvn), tot / 1e6))


if __name__ == "__main__":
    main()
