# -*- coding: utf-8 -*-
"""Pick the best YouTube "cách xác định huyệt" video(s) per point.

Input : sources/youtube.json (candidates from harvest_youtube.py) + sources/merged.json
Output: data/video.js  -> window.HUYET_VIDEO = { code: [{id,t,ch,len,views}] }
"""
import os, sys, json, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "sources")
sys.path.insert(0, os.path.join(ROOT, "tools"))
import harvest_youtube as H  # score(), fold()

MAX_PER_POINT = 3
MIN_SCORE = 55


def title_key(t):
    return re.sub(r"[^a-z0-9]+", "", H.fold(t))[:48]


def main():
    merged = json.load(open(os.path.join(SRC, "merged.json"), encoding="utf-8"))
    cand = json.load(open(os.path.join(SRC, "youtube.json"), encoding="utf-8"))
    out = {}
    report = []
    for p in merged["points"]:
        code = p["code"]
        vs = cand.get(code) or []
        scored = []
        for v in vs:
            sc = H.score(v, p)
            if sc >= MIN_SCORE:
                scored.append((sc, v))
        scored.sort(key=lambda x: -x[0])
        picked, seen_t, seen_id = [], set(), set()
        for sc, v in scored:
            k = title_key(v["t"])
            if v["id"] in seen_id or k in seen_t:
                continue
            seen_id.add(v["id"])
            seen_t.add(k)
            picked.append({"id": v["id"], "t": v["t"], "ch": v.get("ch", ""), "len": v.get("len", ""), "views": v.get("views", 0), "sc": sc})
            if len(picked) >= MAX_PER_POINT:
                break
        if picked:
            out[code] = [{"id": x["id"], "t": x["t"], "ch": x["ch"], "len": x["len"], "views": x["views"]} for x in picked]
        report.append((code, p["name"], len(vs), [x["sc"] for x in picked], picked[0]["t"] if picked else ""))

    with open(os.path.join(ROOT, "data", "video.js"), "w", encoding="utf-8") as f:
        f.write("window.HUYET_VIDEO=%s;\n" % json.dumps(out, ensure_ascii=False, separators=(",", ":")))

    n_pts = len(merged["points"])
    with_v = len(out)
    with open(os.path.join(SRC, "videos_report.txt"), "w", encoding="utf-8") as f:
        f.write("points %d, with video %d, without %d\n" % (n_pts, with_v, n_pts - with_v))
        f.write("videos total %d\n\n" % sum(len(v) for v in out.values()))
        for code, name, nc, scs, t0 in report:
            f.write("%-8s %-22s cand=%2d pick=%s %s\n" % (code, name, nc, scs, t0[:90]))
    print("points", n_pts, "with video", with_v, "without", n_pts - with_v, "total videos", sum(len(v) for v in out.values()))
    print("missing:", [r[0] for r in report if not r[3]][:40])


if __name__ == "__main__":
    main()
