# -*- coding: utf-8 -*-
"""Download the Viet Minh Duong point pages (huyet-mach.php?huyet=<slug>).

Cache dir: sources/vmd/<slug>.html . Re-runs only fetch what is missing or tiny.
Usage: python tools/harvest_vmd.py [--force]
"""
import os, re, sys, time, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor, as_completed

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "sources")
OUT = os.path.join(SRC, "vmd")
LIST = os.path.join(SRC, "vmd-list.html")
BASE = "https://vietminhduong.com/huyet-mach.php?huyet="
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
MIN = 8000


def fetch(url, timeout=45):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "vi,en;q=0.7"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def main():
    force = "--force" in sys.argv
    os.makedirs(OUT, exist_ok=True)
    if not os.path.exists(LIST) or os.path.getsize(LIST) < 100000:
        open(LIST, "wb").write(fetch("https://vietminhduong.com/huyet-mach.php"))
    t = open(LIST, "rb").read().decode("utf-8", "replace")
    slugs = []
    for s in re.findall(r"\?huyet=([a-zA-Z0-9\-]+)", t):
        if s not in slugs:
            slugs.append(s)
    print("slugs:", len(slugs))

    todo = []
    for s in slugs:
        p = os.path.join(OUT, s + ".html")
        if force or not os.path.exists(p) or os.path.getsize(p) < MIN:
            todo.append(s)
    print("to fetch:", len(todo))

    def job(s):
        url = BASE + s
        last = None
        for attempt in range(4):
            try:
                data = fetch(url)
                if len(data) >= MIN:
                    open(os.path.join(OUT, s + ".html"), "wb").write(data)
                    return s, len(data), None
                last = "short %d" % len(data)
            except Exception as e:  # noqa
                last = str(e)
            time.sleep(1.2 + attempt * 1.5)
        return s, 0, last

    ok = 0
    bad = []
    with ThreadPoolExecutor(max_workers=5) as ex:
        futs = [ex.submit(job, s) for s in todo]
        for i, f in enumerate(as_completed(futs), 1):
            s, n, err = f.result()
            if err:
                bad.append((s, err))
            else:
                ok += 1
            if i % 40 == 0:
                print(i, "/", len(todo), "ok", ok, "bad", len(bad), flush=True)
    print("done ok", ok, "bad", len(bad))
    for b in bad[:30]:
        print("BAD", b)


if __name__ == "__main__":
    main()
