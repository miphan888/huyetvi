# -*- coding: utf-8 -*-
"""Download the point images (NRICM atlas webp from bacsiduy, lanong png) into data/img/.

Output:
  data/img/nricm/<CODE>.webp   (361 kinh huyet)
  data/img/lanong/<CODE>.png   (355 huyet)
"""
import os, json, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "sources")
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"


def fetch(url, timeout=40):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def run_jobs(jobs, label):
    todo = [(name, url) for name, url in jobs if url and not (os.path.exists(name) and os.path.getsize(name) > 800)]
    print(label, "total", len(jobs), "todo", len(todo), flush=True)

    def job(item):
        name, url = item
        last = None
        for attempt in range(4):
            try:
                data = fetch(url)
                if len(data) > 800:
                    os.makedirs(os.path.dirname(name), exist_ok=True)
                    open(name, "wb").write(data)
                    return name, len(data), None
                last = "short %d" % len(data)
            except Exception as e:  # noqa
                last = str(e)
            time.sleep(1.0 + attempt * 1.5)
        return name, 0, last

    ok, bad = 0, []
    with ThreadPoolExecutor(max_workers=6) as ex:
        for f in as_completed([ex.submit(job, it) for it in todo]):
            n, size, err = f.result()
            if err:
                bad.append((os.path.basename(n), err))
            else:
                ok += 1
    print(label, "ok", ok, "bad", len(bad), bad[:10], flush=True)


def main():
    files = json.load(open(os.path.join(SRC, "bacsiduy", "acu-files.json"), encoding="utf-8"))
    bsd = []
    for ch in files:
        t = open(os.path.join(SRC, "bacsiduy", "bsd-%s.txt" % ch), encoding="utf-8").read()
        t = t[t.find("\n") + 1:] if t.startswith("DUY-ACU-DATA-1") else t
        bsd += json.loads(t)
    jobs = []
    for p in bsd:
        img = p.get("image") or {}
        url = img.get("url") or ""
        jobs.append((os.path.join(ROOT, "data", "img", "nricm", p["code"] + ".webp"), url))
    run_jobs(jobs, "nricm")

    lan = json.load(open(os.path.join(SRC, "parsed_lanong.json"), encoding="utf-8"))
    jobs = [(os.path.join(ROOT, "data", "img", "lanong", r["code"] + ".png"), r.get("imgUrl", "")) for r in lan if r.get("code")]
    run_jobs(jobs, "lanong")


if __name__ == "__main__":
    main()
