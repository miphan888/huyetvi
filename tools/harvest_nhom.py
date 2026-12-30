# -*- coding: utf-8 -*-
"""Download the 10 Viet Minh Duong special-group pages (?nhom=...) -> sources/vmd-nhom/."""
import os, re, json, time, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "sources")
OUT = os.path.join(SRC, "vmd-nhom")
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
NHOM = ["tu_tong", "ngu_du", "nguyen_lac", "khich_huyet", "du_mo", "ha_hop", "bat_hoi", "bat_mach", "mat_ngu", "xuong_khop"]


def fetch(url, timeout=45):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def main():
    os.makedirs(OUT, exist_ok=True)
    for n in NHOM:
        p = os.path.join(OUT, n + ".html")
        if os.path.exists(p) and os.path.getsize(p) > 20000:
            print(n, "cached", os.path.getsize(p))
            continue
        for attempt in range(3):
            try:
                data = fetch("https://vietminhduong.com/huyet-mach.php?nhom=" + n)
                open(p, "wb").write(data)
                print(n, len(data))
                break
            except Exception as e:  # noqa
                print(n, "ERR", e)
                time.sleep(2)


if __name__ == "__main__":
    main()
