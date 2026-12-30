# -*- coding: utf-8 -*-
"""Search YouTube for "cách xác định huyệt" videos for every point.

Reads sources/merged.json (points), queries YouTube's public results page
(ytInitialData), keeps candidate videos and writes sources/youtube.json
({code: [{id, t, ch, len, views, q}]}). Re-runs resume: points already in the
file are skipped unless --force. Extra queries run only while a point has no
good match.
"""
import os, re, json, time, sys, unicodedata, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "sources")
OUT = os.path.join(SRC, "youtube.json")
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"


def fold(s):
    s = (s or "").replace("đ", "d").replace("Đ", "D")
    s = unicodedata.normalize("NFD", s)
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"\s+", " ", s.lower())


def fetch(url, timeout=30):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "vi-VN,vi;q=0.9,en;q=0.7", "Cookie": "CONSENT=YES+cb; SOCS=CAI"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8", "replace")


def walk_videos(o):
    if isinstance(o, dict):
        if "videoRenderer" in o:
            yield o["videoRenderer"]
        for v in o.values():
            yield from walk_videos(v)
    elif isinstance(o, list):
        for v in o:
            yield from walk_videos(v)


def parse_views(txt):
    d = re.sub(r"[^0-9]", "", txt or "")
    return int(d) if d else 0


def search(query, max_n=14):
    url = "https://www.youtube.com/results?search_query=" + urllib.parse.quote(query) + "&hl=vi&gl=VN"
    h = fetch(url)
    m = re.search(r"var ytInitialData\s*=\s*(\{.*?\});</script>", h, re.S) or re.search(r'ytInitialData"\]\s*=\s*(\{.*?\});', h, re.S)
    if not m:
        return []
    data = json.loads(m.group(1))
    out, seen = [], set()
    for vr in walk_videos(data):
        vid = vr.get("videoId")
        if not vid or vid in seen:
            continue
        seen.add(vid)
        title = "".join(r.get("text", "") for r in vr.get("title", {}).get("runs", []))
        ch = "".join(r.get("text", "") for r in (vr.get("ownerText") or {}).get("runs", []))
        ln = (vr.get("lengthText") or {}).get("simpleText", "")
        vw = parse_views((vr.get("viewCountText") or {}).get("simpleText", "") or (vr.get("shortViewCountText") or {}).get("simpleText", ""))
        out.append({"id": vid, "t": title.strip(), "ch": ch.strip(), "len": ln, "views": vw})
        if len(out) >= max_n:
            break
    return out


WORD_RE = re.compile(r"[a-z0-9]+")
CODE_RE = re.compile(r"\b(EX-[A-Z]{1,2}\d+|[A-Z]{1,2})\s?(-)?\s?(\d{1,3})\b")


def score(v, p):
    """Relevance of a candidate video title for point p."""
    t = fold(v["t"])
    name = fold(p["name"])
    code = fold(p["code"]).replace(" ", "")
    pinyin = fold(p.get("pinyin") or "")
    toks = [x for x in name.split(" ") if x]
    s = 0
    tcompact = t.replace(" ", "").replace(".", "").replace("-", "")
    phrase = bool(name and name in t)
    codehit = bool(code and code in tcompact)
    pyhit = bool(pinyin and len(pinyin) >= 4 and pinyin in tcompact)
    if phrase:
        s += 60
    if codehit:
        s += 35
    if pyhit:
        s += 26
    if not (phrase or codehit or pyhit):
        return -1
    kw = ["huyet", "huyệt", "acupoint", "cham cuu", "bam huyet", "xac dinh", "vi tri", "location", "cach lay", "cach xac dinh", "huong dan", "diem huyet"]
    tl = fold(v["t"])
    hit = sum(1 for k in kw if fold(k) in tl)
    s += min(30, hit * 12)
    # mentions some other code?
    for m in CODE_RE.finditer(v["t"].upper()):
        c = (m.group(1) + (m.group(3) or "")).replace(" ", "")
        if c and c != p["code"].upper() and c.startswith(("LU", "LI", "ST", "SP", "HT", "SI", "BL", "KI", "PC", "TE", "GB", "LR", "CV", "GV", "EX")):
            if not ("EX" in c and p["code"].upper().startswith("EX")):
                s -= 18
            break
    # views & duration
    s += min(12, (v["views"] or 0) ** 0.25)  # ~ log-ish
    mm = re.match(r"^(\d+):(\d+)(?::(\d+))?$", v.get("len") or "")
    if mm:
        secs = int(mm.group(1)) * 60 + int(mm.group(2)) if not mm.group(3) else int(mm.group(1)) * 3600 + int(mm.group(2)) * 60 + int(mm.group(3))
        if 20 <= secs <= 15 * 60:
            s += 6
        elif secs > 30 * 60:
            s -= 6
        elif secs < 15:
            s -= 6
    return s


def good(cands, p, need=2):
    picked = sorted([(score(c, p), c) for c in cands], key=lambda x: -x[0])
    picked = [c for sc, c in picked if sc >= 55]
    return picked


def job(p):
    code = p["code"]
    name = p["name"]
    cn = code.lower()
    queries = [
        "huyệt %s %s cách xác định" % (name, code),
        "huyệt %s vị trí cách lấy huyệt" % name,
        ("%s %s acupoint location" % (code, p.get("pinyin") or "")).strip(),
        "huyệt %s" % name,
        ("%s %s acupoint" % ((p.get("pinyin") or ""), code)).strip(),
    ]
    allv, seen = [], set()
    for qi, q in enumerate(queries):
        try:
            res = retry_search(q)
        except Exception as e:  # noqa
            res = []
        for v in res:
            if v["id"] in seen:
                continue
            seen.add(v["id"])
            v["q"] = qi
            allv.append(v)
        if len(good(allv, p)) >= 2 and qi == 0:
            break
        if len(good(allv, p)) >= 1 and qi >= 1:
            break
    return code, allv


def retry_search(q):
    last = None
    for attempt in range(3):
        try:
            return search(q)
        except Exception as e:  # noqa
            last = e
            time.sleep(2 + attempt * 3)
    raise last


def main():
    force = "--force" in sys.argv
    merged = json.load(open(os.path.join(SRC, "merged.json"), encoding="utf-8"))
    pts = merged["points"]
    try:
        cache = json.load(open(OUT, encoding="utf-8"))
    except Exception:
        cache = {}
    if "--fill" in sys.argv:
        todo = [p for p in pts if len(good(cache.get(p["code"]) or [], p)) == 0]
        # merge new candidates into the existing cache instead of replacing it
        for p in todo:
            cache.pop(p["code"], None)
    else:
        todo = [p for p in pts if force or p["code"] not in cache]
    print("points", len(pts), "cached", len(cache), "todo", len(todo), flush=True)

    done = 0
    with ThreadPoolExecutor(max_workers=3) as ex:
        futs = {ex.submit(job, p): p for p in todo}
        for f in as_completed(futs):
            p = futs[f]
            try:
                code, videos = f.result()
                cache[code] = videos
            except Exception as e:  # noqa
                print("ERR", p["code"], e, flush=True)
            done += 1
            if done % 20 == 0:
                json.dump(cache, open(OUT, "w", encoding="utf-8"), ensure_ascii=False)
                print(done, "/", len(todo), flush=True)
    json.dump(cache, open(OUT, "w", encoding="utf-8"), ensure_ascii=False)
    print("saved", OUT, len(cache))


if __name__ == "__main__":
    main()
