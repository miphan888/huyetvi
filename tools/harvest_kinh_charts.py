# -*- coding: utf-8 -*-
"""Download the classic meridian charts (cổ đồ) from vietminhduong.com and write
data/img/kinh/<K>.jpg + data/media.js (window.HUYET_MEDIA = {kinh:{K:"data/img/kinh/K.jpg"}}).
"""
import os, json, urllib.request, io as _io
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "img", "kinh")
MEDIA = os.path.join(ROOT, "data", "media.js")
BASE = "https://vietminhduong.com/assets/img/kinhmach/"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
MAP = {
    "LU": "phe_kinh.jpg", "LI": "daitruong_kinh.jpg", "ST": "vi_kinh.jpg", "SP": "ty_kinh.jpg",
    "HT": "tam_kinh.jpg", "SI": "tieutruong_kinh.jpg", "BL": "bangquang_kinh.jpg", "KI": "than_kinh.jpg",
    "PC": "tambao_kinh.jpg", "TE": "tamtieu_kinh.jpg", "GB": "dom_kinh.jpg", "LR": "can_kinh.jpg",
    "CV": "nham_mach.jpg", "GV": "doc_mach.jpg",
}


def main():
    os.makedirs(OUT, exist_ok=True)
    out = {}
    for k, fn in MAP.items():
        dst = os.path.join(OUT, k + ".jpg")
        if not os.path.exists(dst) or os.path.getsize(dst) < 20000:
            req = urllib.request.Request(BASE + fn, headers={"User-Agent": UA})
            data = urllib.request.urlopen(req, timeout=45).read()
            im = Image.open(_io.BytesIO(data)).convert("RGB")
            w = 720
            h = round(im.height * w / im.width)
            im = im.resize((w, h), Image.LANCZOS)
            im.save(dst, "JPEG", quality=84, optimize=True, progressive=True)
            print("saved", k, fn, os.path.getsize(dst), "%dx%d" % (w, h))
        out[k] = "data/img/kinh/%s.jpg" % k
    with open(MEDIA, "w", encoding="utf-8") as f:
        f.write("window.HUYET_MEDIA=%s;\n" % json.dumps({"kinh": out}, ensure_ascii=False, separators=(",", ":")))
    print("media.js written; total %.1f MB" % (sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT)) / 1e6))


if __name__ == "__main__":
    main()
