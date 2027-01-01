# -*- coding: utf-8 -*-
"""Doc HTML kenh YouTube da luu -> liet ke video (ytInitialData)."""
import io
import json
import re
import sys

P = r'C:\Users\miphan\.local\share\opencode\tool-output\tool_2ced4f56a001wsktmTv0hpFo3n'
s = io.open(P, encoding='utf-8', errors='ignore').read()
m = re.search(r'var ytInitialData\s*=\s*(\{.*?\});</script>', s, re.S)
if not m:
    m = re.search(r'ytInitialData"\]\s*=\s*(\{.*?\});', s, re.S)
print('found:', bool(m))
d = json.loads(m.group(1))
io.open(r'C:\Users\miphan\Nova\huyet-vi\sources\yt_channel.json', 'w', encoding='utf-8').write(json.dumps(d, ensure_ascii=False))


def walk(o, hits):
    if isinstance(o, dict):
        if 'videoRenderer' in o:
            hits.append(o['videoRenderer'])
        if 'gridVideoRenderer' in o:
            hits.append(o['gridVideoRenderer'])
        if 'richItemRenderer' in o:
            c = o['richItemRenderer'].get('content') or {}
            if 'videoRenderer' in c:
                hits.append(c['videoRenderer'])
        for v in o.values():
            walk(v, hits)
    elif isinstance(o, list):
        for v in o:
            walk(v, hits)


def txt(x):
    if not x:
        return ''
    if isinstance(x, str):
        return x
    if 'simpleText' in x:
        return x['simpleText']
    if 'runs' in x:
        return ''.join(r.get('text', '') for r in x['runs'])
    return ''


hits = []
walk(d, hits)
seen, rows = set(), []
for v in hits:
    vid = v.get('videoId')
    if not vid or vid in seen:
        continue
    seen.add(vid)
    rows.append({
        'id': vid,
        'title': txt(v.get('title')),
        'len': txt(v.get('lengthText')),
        'views': txt(v.get('viewCountText')),
        'pub': txt(v.get('publishedTimeText')),
    })
print('videos on page:', len(rows))
for r in rows[:5]:
    print(' ', r['id'], r['len'], '|', r['title'][:70])
# continuation token
toks = re.findall(r'"continuationCommand":\{"token":"([^"]+)"', json.dumps(d))
print('continuations:', len(toks), toks[0][:40] if toks else '')
io.open(r'C:\Users\miphan\Nova\huyet-vi\sources\yt_page1.json', 'w', encoding='utf-8').write(
    json.dumps(rows, ensure_ascii=False, indent=1))
# tên kênh
ch = re.search(r'"channelMetadataRenderer":\{"title":"([^"]+)"', json.dumps(d))
print('channel:', ch.group(1) if ch else '?')
print('subs/banner keys:', [k for k in d.keys()][:6])
