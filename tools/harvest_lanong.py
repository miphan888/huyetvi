# -*- coding: utf-8 -*-
"""Download the Lan Ong Bi Phap point pages (361 pages) into sources/lanong/<slug>.html."""
import os, re, sys, time, urllib.request
from collections import Counter
from concurrent.futures import ThreadPoolExecutor, as_completed

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "sources")
OUT = os.path.join(SRC, "lanong")
LIST = os.path.join(SRC, "lanong-list.html")
BASE = "https://yhct.lanongbiphap.com/huyet-vi/"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
MIN = 8000


def fetch(url, timeout=45):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "vi,en;q=0.7"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def main():
    force = "--force" in sys.argv
    os.makedirs(OUT, exist_ok=True)
    t = open(LIST, "rb").read().decode("utf-8", "replace")
    slugs = re.findall(r"\./huyet-vi/([a-z0-9\-]+)\.html", t)
    dup = {k: v for k, v in Counter(slugs).items() if v > 1}
    uniq = list(dict.fromkeys(slugs))
    print("links", len(slugs), "unique", len(uniq), "dups", dup)

    todo = []
    for s in uniq:
        p = os.path.join(OUT, s + ".html")
        if force or not os.path.exists(p) or os.path.getsize(p) < MIN:
            todo.append(s)
    print("to fetch", len(todo))

    def job(s):
        last = None
        for attempt in range(4):
            try:
                data = fetch(BASE + s + ".html")
                if len(data) >= MIN:
                    open(os.path.join(OUT, s + ".html"), "wb").write(data)
                    return s, len(data), None
                last = "short %d" % len(data)
            except Exception as e:  # noqa
                last = str(e)
            time.sleep(1.2 + attempt * 1.5)
        return s, 0, last

    ok, bad = 0, []
    with ThreadPoolExecutor(max_workers=5) as ex:
        futs = [ex.submit(job, s) for s in todo]
        for i, f in enumerate(as_completed(futs), 1):
            s, n, err = f.result()
            if err:
                bad.append((s, err))
            else:
                ok += 1
            if i % 60 == 0:
                print(i, "/", len(todo), "ok", ok, "bad", len(bad), flush=True)
    print("done ok", ok, "bad", len(bad))
    for b in bad[:30]:
        print("BAD", b)


if __name__ == "__main__":
    main()
