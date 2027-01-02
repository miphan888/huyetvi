/* Huyệt Vị — app.js  (vanilla, offline, iPhone-first UI) */
(function () {
  'use strict';

  var P = window.HUYET_POINTS || [];
  var KINH = window.HUYET_KINH || [];
  var BENH = window.HUYET_BENH || [];
  var NHOM = window.HUYET_NHOM || [];
  var TC = window.HUYET_TRIEU_CHUNG || [];
  var META = window.HUYET_META || { counts: {}, nguon: [], phacDo: {} };
  var VIDEO = window.HUYET_VIDEO || {};
  var MEDIA = window.HUYET_MEDIA || { kinh: {} };
var RANKS = window.HUYET_RANKS || { tc: {}, benh: {}, khu: {} };

  // ------------------------------------------------------------------ data maps
  var byId = new Map(), kinhBy = new Map(), benhBy = new Map(), nhomBy = new Map(), tcBy = new Map();
  var PTS_BY_KINH = new Map(), PTS_INDEX_IN_KINH = new Map();
  KINH.forEach(function (k) { kinhBy.set(k.k, k); PTS_BY_KINH.set(k.k, []); });
  P.forEach(function (p) {
    byId.set(p.id, p);
    if (!PTS_BY_KINH.has(p.k)) PTS_BY_KINH.set(p.k, []);
    PTS_BY_KINH.get(p.k).push(p);
  });
  PTS_BY_KINH.forEach(function (arr) { arr.forEach(function (p, i) { PTS_INDEX_IN_KINH.set(p.id, i); }); });
  BENH.forEach(function (b) { benhBy.set(b.id, b); });
  NHOM.forEach(function (n) { nhomBy.set(n.id, n); });
  TC.forEach(function (t) { tcBy.set(t.id, t); });

  var ITEM2TC = new Map();
  TC.forEach(function (t) { t.items.forEach(function (it) { if (!ITEM2TC.has(it)) ITEM2TC.set(it, t.id); }); });
  var TC_BY_POINT = new Map();
  TC.forEach(function (t) { t.huyet.forEach(function (c) { if (!TC_BY_POINT.has(c)) TC_BY_POINT.set(c, []); TC_BY_POINT.get(c).push(t.id); }); });
  var NHOM_BY_POINT = new Map();
  NHOM.forEach(function (n) { n.items.forEach(function (it) { if (!NHOM_BY_POINT.has(it.id)) NHOM_BY_POINT.set(it.id, []); NHOM_BY_POINT.get(it.id).push(n.id); }); });
  var MAIN_BY_POINT = new Map();
  function addMain(c, label, href) {
    if (!byId.has(c)) return;
    if (!MAIN_BY_POINT.has(c)) MAIN_BY_POINT.set(c, []);
    var arr = MAIN_BY_POINT.get(c);
    for (var i = 0; i < arr.length; i++) if (arr[i].h === href) return;
    arr.push({ t: label, h: href });
  }
  Object.keys(RANKS.tc || {}).forEach(function (id) {
    var t = tcBy.get(id), r = RANKS.tc[id];
    if (!t || !r) return;
    (r.m || []).forEach(function (c) { addMain(c, t.ten, '#/trieu-chung/' + id); });
  });
  Object.keys(RANKS.benh || {}).forEach(function (id) {
    var b = benhBy.get(id), r = RANKS.benh[id];
    if (!b || !r) return;
    (r.m || []).forEach(function (c) { addMain(c, b.ten, '#/benh/' + id); });
  });
  var BENH_BY_POINT = new Map();
  BENH.forEach(function (b) {
    b.the.forEach(function (th) {
      th.huyet.forEach(function (c) {
        if (!BENH_BY_POINT.has(c)) BENH_BY_POINT.set(c, []);
        var arr = BENH_BY_POINT.get(c), e = null;
        for (var i = 0; i < arr.length; i++) if (arr[i].id === b.id) { e = arr[i]; break; }
        if (!e) { e = { id: b.id, ten: b.ten, the: [] }; arr.push(e); }
        if (e.the.indexOf(th.ten) < 0) e.the.push(th.ten);
      });
    });
  });

  // ------------------------------------------------------------------ icons
  function svg(d, extra) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || '') + '>' + d + '</svg>';
  }
  var IC = {
    reload: svg('<path d="M20.2 11.6a8.3 8.3 0 1 0-2.5 6.6"/><path d="M20.4 4.8v4.7h-4.7"/>'),
    chev: '<svg class="gch" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5.5 6.5 6.5L9 18.5"/></svg>',
    pchev: '<svg class="pch" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5.5 6.5 6.5L9 18.5"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4.5 7.5 12 15 19.5"/></svg>',
    mark: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="16" cy="16" r="12.5"/><path d="M16 3.5a6.25 6.25 0 0 1 0 12.5 6.25 6.25 0 0 0 0 12.5"/><circle cx="16" cy="9.75" r="2" fill="currentColor" stroke="none"/><circle cx="16" cy="22.25" r="2" fill="currentColor" stroke="none"/></svg>',
    search: svg('<circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="m20 20-3.6-3.6"/>'),
    pin: svg('<path d="M12 21s-6.5-5.6-6.5-10.8a6.5 6.5 0 1 1 13 0C18.5 15.4 12 21 12 21Z"/><circle cx="12" cy="10.2" r="2.2"/>'),
    layers: svg('<path d="m12 3.5 8.5 4.6L12 12.7 3.5 8.1 12 3.5Z"/><path d="m4 12.3 8 4.4 8-4.4"/><path d="m4 16.4 8 4.4 8-4.4"/>'),
    book: svg('<path d="M4.5 5.5A2 2 0 0 1 6.5 3.5H19v14.8H6.5a2 2 0 0 0-2 2V5.5Z"/><path d="M4.5 20.3a2 2 0 0 0 2-2H19"/>'),
    bolt: svg('<path d="M13 2.8 5.2 13.4h5.6l-1 7.8 7.9-10.9h-5.6l.9-7.5Z"/>'),
    pulse: svg('<path d="M12 20.2S3.6 15.3 3.6 9.2A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 8.4 2.6c0 6.1-8.4 11-8.4 11Z"/><path d="M6.5 11.6h3l1.4-2.6 2.2 5 1.4-2.4h3"/>'),
    activity: svg('<path d="M3 12h3.8l2.4-6.4 4.2 12.8 2.4-6.4H21"/>'),
    shield: svg('<path d="M12 3 4.6 5.8v5.5c0 4.6 3 8 7.4 9.2 4.4-1.2 7.4-4.6 7.4-9.2V5.8L12 3Z"/><path d="m8.8 12 2.2 2.2 4.2-4.4"/>'),
    link: svg('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.4 1.4"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.4-1.4"/>'),
    scroll: svg('<path d="M7 3.8h10a2 2 0 0 1 2 2v12.4a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5.8a2 2 0 0 1 2-2Z"/><path d="M8.5 8.4h7M8.5 12h7M8.5 15.6h4"/>'),
    cross: svg('<rect x="4" y="4" width="16" height="16" rx="4.2"/><path d="M12 8.4v7.2M8.4 12h7.2"/>'),
    arrows: svg('<path d="M4 8.2h15M15.6 4.8 19 8.2l-3.4 3.4"/><path d="M20 15.8H5M8.4 12.4 5 15.8l3.4 3.4"/>'),
    doc: svg('<path d="M7 3.5h6.6L18 7.9V19a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19V5a1.5 1.5 0 0 1 1-1.5Z"/><path d="M13.4 3.5V8H18"/><path d="M9 12.4h6M9 15.8h4"/>'),
    star: svg('<path d="m12 3.6 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 17l-5.2 2.7 1-5.8L3.5 9.8l5.9-.9L12 3.6Z"/>'),
    grid: svg('<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>'),
    clipboard: svg('<rect x="5" y="4.6" width="14" height="15.4" rx="3"/><path d="M9 3.6h6v2.8H9z"/><path d="M12 10v5.4M9.3 12.7h5.4"/>'),
    video: svg('<rect x="3" y="5" width="18" height="14" rx="4.2"/><path d="M10 9.1v5.8l5-2.9-5-2.9Z" fill="currentColor" stroke="none"/>'),
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.4v13.2L19 12 8.5 5.4Z" fill="currentColor"/></svg>'
  };

  // ------------------------------------------------------------------ text helpers
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '"' ? '&quot;' : '&#39;';
    });
  }
  function norm(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/đ/g, 'd')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function compact(s) { return norm(s).replace(/ /g, ''); }
  function foldMap(s) {
    s = String(s == null ? '' : s);
    var out = '', map = [];
    for (var i = 0; i < s.length; i++) {
      var ch = s[i].toLowerCase();
      var f = (ch === 'đ' ? 'd' : ch).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      for (var j = 0; j < f.length; j++) {
        var c = f[j];
        if (c >= 'a' && c <= 'z' || c >= '0' && c <= '9') { out += c; map.push(i); }
        else if (out && out[out.length - 1] !== ' ') { out += ' '; map.push(i); }
      }
    }
    while (out && out[out.length - 1] === ' ') { out = out.slice(0, -1); map.pop(); }
    return { out: out, map: map };
  }
  function highlight(text, q) {
    text = String(text == null ? '' : text);
    var nq = norm(q);
    if (!nq) return esc(text);
    var fm = foldMap(text);
    var idx = fm.out.indexOf(nq), len = nq.length;
    if (idx < 0) {
      var tk = nq.split(' ')[0];
      if (tk.length < 2) return esc(text);
      idx = fm.out.indexOf(tk); len = tk.length;
    }
    if (idx < 0) return esc(text);
    var a = fm.map[idx], b = fm.map[idx + len - 1] + 1;
    return esc(text.slice(0, a)) + '<mark>' + esc(text.slice(a, b)) + '</mark>' + esc(text.slice(b));
  }

  // ------------------------------------------------------------------ search index
  var INDEX = [];
  function addKeys(ent, list) { ent.keys = list.filter(function (k) { return k.s; }); INDEX.push(ent); }

  P.forEach(function (p) {
    var kn = kinhBy.get(p.k);
    addKeys({ type: 'huyet', id: p.id, name: p.name, han: p.han, code: p.code, sub: (kn ? kn.ten : '') + (p.hocVi ? ' · ' + p.hocVi : ''), n: p }, [
      { s: norm(p.name), w: 130 },
      { s: compact(p.name), w: 118 },
      { s: norm(p.code), w: 126 },
      { s: norm(p.k + ' ' + p.so), w: 120 },
      { s: norm((p.aliases || []).join(' ')), w: 108 },
      { s: norm(p.pinyin), w: 100 },
      { s: String(p.han || '').toLowerCase(), w: 104, k: 'h' },
      { s: norm([p.hocVi].concat(p.loai || []).join(' ')), w: 56 },
      { s: norm((kn ? kn.ten + ' ' + kn.tenDay + ' ' + kn.coQuan : '')), w: 42 },
      { s: norm(p.vung + ' ' + p.vungGP), w: 30 },
      { s: norm((p.chiDinh || []).join(' ')), w: 27 }
    ]);
  });
  TC.forEach(function (t) {
    addKeys({ type: 'trieu-chung', id: t.id, name: t.ten, sub: t.so + ' huyệt', n: t }, [
      { s: norm(t.ten), w: 138 },
      { s: norm((t.biet || []).join(' ')), w: 104 },
      { s: norm((t.items || []).join(' ')), w: 76 }
    ]);
  });
  BENH.forEach(function (b) {
    addKeys({ type: 'benh', id: b.id, name: b.ten, sub: b.the.length + ' thể · ' + b.huyet.length + ' huyệt', n: b }, [
      { s: norm(b.ten), w: 132 },
      { s: norm(b.the.map(function (t) { return t.ten; }).join(' ')), w: 40 }
    ]);
  });
  NHOM.forEach(function (n) {
    addKeys({ type: 'nhom', id: n.id, name: n.ten, sub: n.items.length + ' huyệt', n: n }, [
      { s: norm(n.ten), w: 126 },
      { s: norm(n.note), w: 44 }
    ]);
  });
  KINH.forEach(function (k) {
    addKeys({ type: 'kinh', id: k.k, name: k.ten, sub: k.tenDay + ' · ' + k.so + ' huyệt', n: k }, [
      { s: norm(k.ten), w: 128 },
      { s: norm(k.tenDay), w: 100 },
      { s: norm(k.coQuan), w: 84 },
      { s: norm(k.k), w: 122 },
      { s: norm(k.k + ' ' + k.coQuan), w: 60 }
    ]);
  });

  // ---- cach viet khac (tieng Anh, viet tat, ten goi khac) + ten kinh tieng Anh
  (function applyAliases() {
    var A = window.HV_ALIAS || {};
    var byType = { 'trieu-chung': A.tc || {}, 'benh': A.benh || {}, 'huyet': A.huyet || {}, 'nhom': A.nhom || {}, 'kinh': A.kinh || {} };
    INDEX.forEach(function (e) {
      var m = byType[e.type] || {};
      var list = m[e.id] || (e.code ? m[e.code] : null) || null;
      var keys = [];
      function addAlias(a) {
        var sN = norm(a);
        if (!sN || sN.length < 3) return;
        keys.push({ s: sN, w: 152, k: 'a', al: a });
        var c = compact(a);
        if (c && c !== sN && c.length >= 5) keys.push({ s: c, w: 148, k: 'a', al: a, cp: 1 });
      }
      (list || []).forEach(addAlias);
      if (e.type === 'huyet' && e.n) {
        var p = e.n, en = (A.kinh || {})[p.k] || [];
        var num = String(p.so == null ? '' : p.so).replace(/^0+/, '');
        en.forEach(function (x) { if (num) addAlias(x + ' ' + num); });
      }
      if (keys.length) {
        e.alias = (list || []).slice();
        e.keys = keys.concat(e.keys);
      }
    });
  })();
  var FUZZY = INDEX.filter(function (e) {
    return e.type === 'huyet' || e.type === 'trieu-chung' || e.type === 'nhom' || e.type === 'benh';
  }).map(function (e) {
    var toks = norm(e.name).split(' ').filter(Boolean);
    (e.alias || []).forEach(function (a) {
      norm(a).split(' ').forEach(function (t) { if (t && toks.indexOf(t) < 0) toks.push(t); });
    });
    return { e: e, toks: toks };
  });

  function editDist(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var m = a.length, n = b.length;
    if (!m) return n; if (!n) return m;
    var prev = new Array(n + 1), cur = new Array(n + 1), i, j;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur[0] = i; var rowMin = cur[0];
      for (j = 1; j <= n; j++) {
        var cost = a[i - 1] === b[j - 1] ? 0 : 1;
        var v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev[j - 2] + 1);
        cur[j] = v; if (v < rowMin) rowMin = v;
      }
      if (rowMin > max) return max + 1;
      var t = prev; prev = cur; cur = t;
    }
    return prev[n];
  }

  function scoreEntity(ent, nq, tokens, raw) {
    var best = 0, i, j;
    ent._m = null;
    var nqc = nq ? nq.replace(/ /g, '') : '';
    function take(v, al) { if (v > best) { best = v; ent._m = al || null; } }
    for (i = 0; i < ent.keys.length; i++) {
      var k = ent.keys[i];
      if (k.k === 'h') {
        if (raw && k.s.indexOf(raw) >= 0) take(k.w * (k.s === raw ? 1 : 0.88), k.al);
        continue;
      }
      if (!nq) continue;
      var s = k.s, f = 0, cand = k.cp ? nqc : nq;
      if (!cand) continue;
      if (s === cand) f = 1;
      else if (s.indexOf(cand) === 0) f = 0.92;
      else if ((' ' + s).indexOf(' ' + cand) >= 0) f = 0.82;
      else if (cand.length >= 3 && s.indexOf(cand) >= 0) f = 0.6;
      if (f) { take(k.w * f, k.al); continue; }
      if (!k.cp && tokens.length > 1) {
        var all = true, sum = 0;
        for (j = 0; j < tokens.length; j++) {
          var t = tokens[j], g = 0;
          if (s === t) g = 1;
          else if (t.length <= 2) { if ((' ' + s + ' ').indexOf(' ' + t + ' ') >= 0) g = 0.9; }
          else if (s.indexOf(t) === 0) g = 0.86;
          else if ((' ' + s).indexOf(' ' + t) >= 0) g = 0.78;
          else if (t.length >= 3 && s.indexOf(t) >= 0) g = 0.55;
          if (!g) { all = false; break; }
          sum += g;
        }
        if (all) take(k.w * 0.7 * (sum / tokens.length), k.al);
      }
    }
    return best;
  }

  function searchAll(q) {
    var nq = norm(q), raw = String(q || '').trim().toLowerCase();
    if (!nq && !raw) return [];
    var tokens = nq ? nq.split(' ').filter(Boolean) : [];
    var out = [];
    for (var i = 0; i < INDEX.length; i++) {
      var e = INDEX[i];
      var sc = scoreEntity(e, nq, tokens, raw);
      if (sc > 0) out.push({ e: e, score: sc, al: e._m });
    }
    var strong = out.filter(function (r) { return r.score >= 60; }).length;
    if (strong < 3 && nq.length >= 4) {
      var seen = new Set(out.map(function (r) { return r.e; }));
      var added = 0;
      for (var f = 0; f < FUZZY.length && added < 4; f++) {
        var ent = FUZZY[f].e;
        if (seen.has(ent)) continue;
        var toks = FUZZY[f].toks, allOk = toks.length > 0, j, k;
        for (j = 0; j < tokens.length; j++) {
          var tk = tokens[j], ok = false;
          var maxD = tk.length >= 7 ? 2 : 1;
          for (k = 0; k < toks.length; k++) {
            if (/^\d+$/.test(tk) && /^\d+$/.test(toks[k]) && tk !== toks[k]) continue;
            if (editDist(tk, toks[k], maxD) <= maxD) { ok = true; break; }
          }
          if (!ok) { allOk = false; break; }
        }
        if (allOk) { out.push({ e: ent, score: 22 }); added++; }
      }
    }
    // go sai mot chut so voi cach viet khac (vd: hypertention -> hypertension)
    if (nq.length >= 6) {
      var seen2 = new Set(out.map(function (r) { return r.e; }));
      var added2 = 0, qc = compact(q);
      for (var x2 = 0; x2 < INDEX.length && added2 < 3; x2++) {
        var e2 = INDEX[x2];
        if (seen2.has(e2) || !e2.alias) continue;
        var ok2 = null, dq = (qc.match(/\d+/g) || []).join('');
        for (var a2 = 0; a2 < e2.alias.length && !ok2; a2++) {
          var raw2 = String(e2.alias[a2]), ca = compact(raw2);
          var da = (ca.match(/\d+/g) || []).join('');
          if (dq && da && dq !== da) continue;          // khac so huyet thi khong phai go sai
          if (ca.length >= 6 && editDist(qc, ca, 2) <= 2) ok2 = raw2;
        }
        if (ok2) { out.push({ e: e2, score: 21, al: ok2 }); seen2.add(e2); added2++; }
      }
    }
    out.sort(function (a, b) { return b.score - a.score || a.e.name.localeCompare(b.e.name, 'vi'); });
    return out;
  }

  function hrefFor(e) {
    if (e.type === 'huyet') return '#/huyet/' + e.id;
    if (e.type === 'trieu-chung') return '#/trieu-chung/' + e.id;
    if (e.type === 'benh') return '#/benh/' + e.id;
    if (e.type === 'nhom') return '#/nhom/' + e.id;
    return '#/kinh/' + e.id;
  }
  var TYPE_LABEL = { 'huyet': 'Huyệt', 'trieu-chung': 'Triệu chứng', 'benh': 'Bệnh · phác đồ', 'nhom': 'Nhóm kinh điển', 'kinh': 'Kinh mạch' };
  var TYPE_MAX = { 'huyet': 6, 'trieu-chung': 3, 'benh': 3, 'nhom': 2, 'kinh': 2 };

  // ------------------------------------------------------------------ suggestions widget
  function buildSug(q) {
    var res = searchAll(q);
    var byType = {};
    res.forEach(function (r) {
      var t = r.e.type;
      if (byType[t] && byType[t].length >= TYPE_MAX[t]) return;
      (byType[t] = byType[t] || []).push(r);
    });
    var secs = [];
    Object.keys(byType).forEach(function (t) { secs.push({ type: t, items: byType[t], top: byType[t][0].score }); });
    secs.sort(function (a, b) { return b.top - a.top; });
    var flat = [], html = '';
    secs.forEach(function (sec) {
      html += '<div class="grp">' + esc(TYPE_LABEL[sec.type]) + '</div>';
      sec.items.forEach(function (r) {
        var e = r.e, idx = flat.length;
        flat.push(r);
        var codeHtml = '';
        if (e.type === 'huyet') codeHtml = '<span class="code">' + esc(e.code) + '</span>';
        else if (e.type === 'kinh') codeHtml = '<span class="code">' + esc(e.id) + '</span>';
        else codeHtml = '<span class="code">' + (e.type === 'trieu-chung' ? 'Rx' : e.type === 'benh' ? 'BYT' : '★') + '</span>';
        var hanHtml = e.type === 'huyet' && e.han ? '<span class="han">' + esc(e.han) + '</span>' : '';
        var cntHtml = e.type === 'huyet' ? '' : '<span class="n">' + esc(e.sub) + '</span>';
        var alHtml = (r.al && norm(r.al) !== norm(e.name) && norm(r.al) !== norm(q)) ? '<span class="alq">' + esc(r.al) + '</span>' : '';
        html += '<button type="button" class="row" data-i="' + idx + '" role="option">' + codeHtml +
          '<span class="t"><b>' + highlight(e.name, q) + '</b>' + (e.type === 'huyet' ? '<span>' + esc(e.sub) + '</span>' : '') + '</span>' +
          hanHtml + alHtml + cntHtml + '</button>';
      });
    });
    if (flat.length) {
      html += '<button type="button" class="row all" data-all="1">Xem tất cả kết quả cho “' + esc(q) + '” →</button>';
      html += '<div class="tip">Chạm để mở · dùng ↑↓ và Enter trên bàn phím</div>';
    } else {
      html += '<div class="empty">Không tìm thấy “' + esc(q) + '”. Thử tên huyệt không dấu (vd: <b>hop coc</b>), mã (vd: <b>LI4</b>), triệu chứng (vd: <b>mat ngu</b>) hoặc tiếng Anh (vd: <b>insomnia</b>, <b>high blood pressure</b>).</div>';
    }
    return { html: html, flat: flat };
  }

  function bindSearch(input, panel, extra) {
    var state = { flat: [], idx: -1 };
    function close() { panel.hidden = true; panel.innerHTML = ''; state.flat = []; state.idx = -1; }
    function syncX() { if (extra && extra.xbtn) extra.xbtn.hidden = !input.value; }
    function paint() {
      syncX();
      var q = input.value.trim();
      if (!q) { close(); return; }
      var r = buildSug(q);
      state.flat = r.flat; state.idx = -1;
      panel.innerHTML = r.html;
      panel.hidden = false;
    }
    function setAct(i) {
      var rows = panel.querySelectorAll('.row[data-i]');
      if (!rows.length) return;
      if (i < 0) i = state.flat.length - 1; if (i >= state.flat.length) i = 0;
      state.idx = i;
      rows.forEach(function (el) { el.classList.toggle('act', +el.getAttribute('data-i') === i); });
      var el = panel.querySelector('.row[data-i="' + i + '"]');
      if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
    }
    function choose(i) {
      var r = state.flat[i];
      if (!r) return;
      var href = hrefFor(r.e);
      close(); input.blur();
      location.hash = href;
    }
    input.addEventListener('input', paint);
    input.addEventListener('focus', function () { if (input.value.trim()) paint(); });
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowDown') { ev.preventDefault(); if (panel.hidden) paint(); setAct(state.idx + 1); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); if (panel.hidden) paint(); setAct(state.idx - 1); }
      else if (ev.key === 'Enter') {
        ev.preventDefault();
        if (!panel.hidden && state.idx >= 0) choose(state.idx);
        else if (!panel.hidden && state.flat.length) choose(0);
        else if (input.value.trim()) { var q = input.value.trim(); close(); input.blur(); location.hash = '#/tim/' + encodeURIComponent(q); }
      } else if (ev.key === 'Escape') { close(); input.blur(); }
    });
    panel.addEventListener('mousedown', function (ev) {
      var row = ev.target.closest('.row'); if (!row) return;
      ev.preventDefault();
      if (row.hasAttribute('data-all')) { var q = input.value.trim(); close(); input.blur(); location.hash = '#/tim/' + encodeURIComponent(q); }
      else choose(+row.getAttribute('data-i'));
    });
    document.addEventListener('click', function (ev) {
      if (!panel.hidden && !panel.contains(ev.target) && ev.target !== input && !(extra && extra.xbtn && ev.target === extra.xbtn)) close();
    });
    if (extra && extra.xbtn) {
      extra.xbtn.addEventListener('click', function () { input.value = ''; syncX(); close(); input.focus(); });
    }
    if (extra && extra.go) {
      extra.go.addEventListener('click', function () {
        var q = input.value.trim(); if (!q) { input.focus(); return; }
        close(); input.blur(); location.hash = '#/tim/' + encodeURIComponent(q);
      });
    }
    return { close: close };
  }

  // ------------------------------------------------------------------ small render helpers
  var app = document.getElementById('app');
  var nav = document.getElementById('nav');
  var deskMq = window.matchMedia('(min-width: 900px)');

  function linkifyCodes(text) {
    text = String(text == null ? '' : text);
    var re = /(EX-[A-Z]{1,2}\d+|[A-Z]{1,2}\d{1,3})/g;
    var out = '', last = 0, m;
    while ((m = re.exec(text))) {
      var token = m[1], id = token.replace(/\s+/g, '');
      if (byId.has(id)) {
        out += esc(text.slice(last, m.index)) + '<a href="#/huyet/' + esc(id) + '">' + esc(token) + '</a>';
        last = m.index + token.length;
      }
    }
    out += esc(text.slice(last));
    return out;
  }
  function paras(text) {
    if (!text) return '';
    return String(text).split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean)
      .map(function (s) { return '<p>' + linkifyCodes(s) + '</p>'; }).join('');
  }
  function chip(href, label, num, cls) {
    return '<a class="chip ' + (cls || '') + '" href="' + esc(href) + '">' + esc(label) + (num != null ? ' <b>' + esc(num) + '</b>' : '') + '</a>';
  }
  function badge(text, cls) { return '<span class="badge ' + (cls || '') + '">' + esc(text) + '</span>'; }
  function codeClass(p) {
    if (p.k === 'EX') return 'ex';
    if (p.k === 'CV' || p.k === 'GV') return 'mid';
    var kn = kinhBy.get(p.k);
    return kn && kn.amDuong === 'dương' ? 'yang' : '';
  }
  function giocShort(g) { return (g || '').split(' (')[0]; }

  function pointItem(p, q, marks) {
    var kn = kinhBy.get(p.k);
    var zz = p.chuTriNgan || (p.chiDinh || []).slice(0, 5).join(', ') || p.chuTri || '';
    var thumbSrc = (p.hinh && p.hinh.nricm) ? p.hinh.nricm : regionThumb(p.id);
    var thumb = thumbSrc
      ? '<span class="pthumb"><img src="' + esc(thumbSrc) + '" alt="" loading="lazy"></span>'
      : '<span class="pthumb ph">' + esc(p.code) + '</span>';
    var meta = [(kn ? kn.ten.replace(/^Kinh /, '') : 'Kỳ huyệt'), p.vung].filter(Boolean).join(' · ');
    var isMain = !!(marks && marks[p.id]);
    return '<a class="pitem' + (isMain ? ' is-main' : '') + '" href="#/huyet/' + esc(p.id) + '">' + thumb +
      '<span class="pmain"><b>' + highlight(p.name, q) + ' <span class="pcode ' + codeClass(p) + '">' + esc(p.code) + '</span>' +
      (isMain ? '<span class="hcm">Chính</span>' : '') + '</b>' +
      '<span class="pmeta">' + esc(meta) + '</span>' +
      (p.viTri ? '<span class="ppos">' + esc(p.viTri.split('. ')[0]) + '</span>' : '') +
      (zz ? '<span class="zz">' + esc(zz) + '</span>' : '') + '</span>' + IC.pchev + '</a>';
  }
  function plist(points, q, marks) {
    if (!points.length) return '<p class="mut">Không có dữ liệu.</p>';
    var list = points.slice();
    if (marks) {
      list.sort(function (a, b) { return (marks[a.id] || 99) - (marks[b.id] || 99); });
    }
    return '<div class="plist">' + list.map(function (p) { return pointItem(p, q, marks); }).join('') + '</div>';
  }
  function nguonLabel(id) {
    return id === 'BYT-5013-2020' ? 'BYT 5013/QĐ-BYT (2020)' : id === 'BYT-3991-2025' ? 'BYT 3991/QĐ-BYT (2025)' : id === 'BYT-486-2026' ? 'BYT 486/QĐ-BYT (2026)' : id;
  }
  function nguonBadge(id) {
    var s = (META.phacDo || {})[id];
    return '<span class="badge blue" title="' + esc(s ? s.title : '') + '">' + esc(nguonLabel(id)) + '</span>';
  }
  function secCard(icon, title, inner, cls, id) {
    if (!inner) return '';
    return '<section class="card ' + (cls || '') + '"' + (id ? ' id="' + esc(id) + '"' : '') +
      '><div class="card-h"><span class="card-ic">' + icon + '</span><h2>' + esc(title) + '</h2></div>' + inner + '</section>';
  }

  // ---- huyet chinh (xep hang theo chi dinh + kinh dien)
  function rankOf(grp, id) { return ((RANKS[grp] || {})[id]) || null; }
  function rankReset() { rankNoteShown = false; }
  function rankMap(rk) {
    var m = {};
    ((rk && rk.m) || []).forEach(function (c, i) { m[c] = i + 1; });
    return m;
  }
  function rankBadge(tag, txt) {
    var t = tag || '';
    if (!t && txt) {
      if (/BYT|phác đồ Bộ Y tế|chủ huyệt/.test(txt)) t = 'BYT';
      else { var mm = /^(\d)\/3/.exec(txt); if (mm) t = mm[1] + '/3'; }
    }
    if (!t) return '';
    if (t === 'BYT') return '<span class="hcs byt">BYT</span>';
    if (/^\d\/3$/.test(t)) return '<span class="hcs n' + t[0] + '">' + t + '</span>';
    return '';
  }
  var rankNoteShown = false;
  function duoWrap(a, b) {
    if (!a && !b) return '';
    if (!b) return a;
    if (!a) return b;
    return '<div class="duo">' + '<div class="duo-a">' + a + '</div>' + b + '</div>';
  }
  function rankBlock(title, rk, sub) {
    if (!rk || !(rk.m || []).length) return '';
    var withNote = !rankNoteShown;
    if (withNote) rankNoteShown = true;
    var w = rk.w || {}, sg = rk.s || {}, hasByt = false;
    rk.m.forEach(function (c) { if (sg[c] === 'BYT' || /BYT|chủ huyệt/.test(w[c] || '')) hasByt = true; });
    return '<section class="hcb"><div class="hcb-h"><b>' + esc(title) + '</b>' +
      (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div><div class="hcg">' +
      rk.m.map(function (c, i) {
        var p = byId.get(c);
        if (!p) return '';
        return '<a class="hcc' + (i === 0 ? ' top' : '') + '" href="#/huyet/' + esc(c) + '">' +
          '<span class="hcr">' + (i + 1) + '</span>' +
          '<span class="hcn"><b>' + esc(p.name) + '</b><span>' + esc(p.code) + '</span></span>' +
          (w[c] ? '<span class="hcw" title="' + esc(w[c]) + '">' + rankBadge(sg[c], w[c]) + esc(w[c]) + '</span>' : '') + '</a>';
      }).join('') + '</div>' +
      (withNote ? '<p class="hcb-n">' + (hasByt
        ? 'Xếp theo văn bản hướng dẫn của Bộ Y tế: huyệt đứng đầu công thức huyệt của thể bệnh.'
        : 'Xếp theo mức đồng thuận của 3 nguồn tra cứu độc lập (Bác sĩ Duy · Việt Minh Dương · Lãn Ông).')
      + '</p>' : '') + '</section>';
  }

  // lightbox
  var lb = document.getElementById('lightbox');
  function openLB(src, alt, cap) {
    lb.querySelector('img').src = src;
    lb.querySelector('img').alt = alt || '';
    document.getElementById('lbCap').textContent = cap || '';
    lb.hidden = false;
  }
  lb.addEventListener('click', function () { lb.hidden = true; lb.querySelector('img').src = ''; });

  // ---- trinh phat video toan man hinh (YouTube nocookie, playsinline)
  var vmodal = document.createElement('div');
  vmodal.className = 'vmodal'; vmodal.id = 'vmodal'; vmodal.hidden = true;
  vmodal.innerHTML =
    '<div class="vplane"><div class="vstage">' +
    '<iframe id="vframe" src="" title="Video hướng dẫn xác định huyệt" ' +
    'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" ' +
    'allowfullscreen playsinline></iframe>' +
    '</div></div>' +
    '<div class="vload" id="vload">Đang tải video…</div>' +
    '<div class="vtop"><b id="vtitle"></b>' +
    '<button type="button" class="vclose" id="vclose" aria-label="Đóng video">' +
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" ' +
    'stroke-width="2.1" stroke-linecap="round"/></svg></button></div>' +
    '<div class="vhint" id="vhint"><svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<rect x="7.4" y="2.6" width="9.2" height="18.8" rx="2.2" fill="none" stroke="currentColor" stroke-width="1.6"/>' +
    '<path d="M10.6 5.1h2.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>' +
    '<path d="M2.6 8.4a6.4 6.4 0 0 0 0 7.2M21.4 8.4a6.4 6.4 0 0 1 0 7.2" fill="none" stroke="currentColor" ' +
    'stroke-width="1.5" stroke-linecap="round"/></svg><span>Xoay ngang điện thoại để xem toàn màn hình</span></div>' +
    '<div class="vfoot"><a class="vlink" id="vlink" href="#" target="_blank" rel="noopener">Mở trên YouTube</a></div>';
  document.body.appendChild(vmodal);

  var vFrame = document.getElementById('vframe');
  var vLoad = document.getElementById('vload');
  var vPushed = false;
  var vLocked = false;

  function vpCoarse() {
    return (window.matchMedia && window.matchMedia('(pointer:coarse)').matches) ||
      ('ontouchstart' in window && window.innerWidth < 1100);
  }
  function vpPortrait() { return window.innerHeight > window.innerWidth; }

  function vpFullscreen() {
    var el = document.documentElement;
    if (!vpCoarse() || !el.requestFullscreen) return;
    el.requestFullscreen({ navigationUI: 'hide' }).catch(function () {});
  }
  function vpLock() {
    var so = screen.orientation;
    if (!so || !so.lock) return;
    try {
      var r = so.lock('landscape');
      if (r && r.then) r.then(function () { vLocked = true; vpSyncRot(); }, function () {});
    } catch (e) {}
  }
  function vpUnlock() {
    var so = screen.orientation;
    if (!so || !so.unlock) return;
    try { so.unlock(); } catch (e) {}
    vLocked = false;
  }
  // iOS khong cho khoa huong: xoay khung hinh 90 do khi may dang cam doc
  var vHintTimer = 0;
  function vpHint() {
    var h = document.getElementById('vhint');
    if (!h) return;
    h.classList.remove('off');
    clearTimeout(vHintTimer);
    vHintTimer = setTimeout(function () { h.classList.add('off'); }, 3800);
  }
  function vpSyncRot() {
    if (vmodal.hidden) return;
    var rot = vpPortrait() && vpCoarse() && !vLocked;
    var was = vmodal.classList.contains('vrot');
    vmodal.classList.toggle('vrot', rot);
    document.documentElement.classList.toggle('vrot-on', rot);
    if (rot && !was) vpHint();
  }

  function openVideo(id, title, start) {
    document.getElementById('vtitle').textContent = title || 'Video hướng dẫn';
    document.getElementById('vlink').href = 'https://www.youtube.com/watch?v=' + encodeURIComponent(id) +
      (start > 0 ? '&t=' + Math.round(start) + 's' : '');
    vLoad.hidden = false;
    vFrame.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) +
      '?autoplay=1&playsinline=1&rel=0&modestbranding=1&fs=1&iv_load_policy=3' +
      (start > 0 ? '&start=' + Math.round(start) : '');
    vmodal.hidden = false;
    document.documentElement.classList.add('vopen');
    if (!vPushed) {
      try { history.pushState({ hvPlayer: 1 }, ''); vPushed = true; } catch (e) {}
    }
    vpFullscreen();
    vpLock();
    vpSyncRot();
  }

  function closeVideo(noHist) {
    if (vmodal.hidden) return;
    vmodal.hidden = true;
    vmodal.classList.remove('vrot');
    document.documentElement.classList.remove('vopen', 'vrot-on');
    vFrame.removeAttribute('src');
    vLoad.hidden = false;
    vpUnlock();
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(function () {});
    }
    if (vPushed) {
      vPushed = false;
      if (!noHist) { try { history.back(); } catch (e) {} }
    }
  }

  vFrame.addEventListener('load', function () { vLoad.hidden = true; });
  document.getElementById('vclose').addEventListener('click', function (ev) {
    ev.stopPropagation();
    closeVideo();
  });
  // bam vung den quanh video (khong phai thanh dieu khien) = dong
  vmodal.addEventListener('click', function (ev) {
    if (ev.target.closest('.vtop') || ev.target.closest('.vfoot') || ev.target.closest('iframe')) return;
    closeVideo();
  });
  window.addEventListener('popstate', function () {
    if (vmodal.hidden) { vPushed = false; return; }
    vPushed = false;
    closeVideo(true);
  });
  window.addEventListener('resize', vpSyncRot);
  window.addEventListener('orientationchange', function () { setTimeout(vpSyncRot, 120); });
  if (window.screen && screen.orientation && screen.orientation.addEventListener) {
    screen.orientation.addEventListener('change', function () { setTimeout(vpSyncRot, 60); });
  }

  function fmtViews(n) {
    n = +n || 0;
    if (!n) return '';
    if (n >= 1e6) return (n / 1e6).toFixed(1).replace('.', ',') + ' Tr lượt xem';
    if (n >= 1e3) return (n / 1e3).toFixed(n >= 1e4 ? 0 : 1).replace('.', ',') + ' N lượt xem';
    return n + ' lượt xem';
  }

  // ------------------------------------------------------------------ nav + theme
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    var mt = document.querySelector('meta[name="theme-color"]');
    if (mt) mt.setAttribute('content', t === 'dark' ? '#0e1216' : '#f3f5f8');
    var b = document.getElementById('themeBtn');
    if (b) b.textContent = t === 'dark' ? '☀' : '☾';
    var bd = document.getElementById('themeBtnD');
    if (bd) bd.textContent = t === 'dark' ? '☀' : '☾';
  }
  function toggleTheme() {
    var cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(cur);
    try { localStorage.setItem('huyetvi_theme', cur); } catch (e) {}
  }
  var savedTheme = 'light';
  try { savedTheme = localStorage.getItem('huyetvi_theme') || 'light'; } catch (e) {}
  applyTheme(savedTheme);

  var reloading = false;
  function hardRefresh(btn) {
    if (reloading) return;
    reloading = true;
    var b1 = btn || document.getElementById('refreshBtn') || document.getElementById('refreshBtnD');
    if (b1) { b1.classList.add('spin'); b1.disabled = true; }
    var go = function () {
      if (!reloading) return;
      reloading = false;
      try {
        location.replace(location.pathname + '?r=' + Date.now() + (location.hash || ''));
      } catch (e) { location.reload(); }
    };
    var jobs = [];
    try {
      if (window.caches && caches.keys) {
        jobs.push(caches.keys().then(function (ks) {
          return Promise.all(ks.map(function (k) { return caches.delete(k); }));
        }));
      }
    } catch (e) {}
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
        jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) {
          return Promise.all(rs.map(function (r) { return r.update(); }));
        }));
      }
    } catch (e) {}
    if (jobs.length) { Promise.all(jobs).then(go, go); } else { go(); }
    setTimeout(go, 1400);
  }

  var navDepth = 0;
  function setNav(mode, title) {
    var html = '';
    if (mode === 'home' || mode === 'brand') {
      html = '<a class="nav-brand" href="#/"><img class="nav-emblem" src="icons/logo-emblem.png" alt="" width="38" height="38">' +
        '<span class="nb"><b>Huyệt <i>Vị</i></b><small>TRA CỨU ĐÔNG Y</small></span></a><span class="nav-sp"></span>';
    } else {
      html = '<button class="nav-back" id="navBack" type="button" aria-label="Quay lại">' + IC.back + '</button><div class="nav-title">' + esc(title || '') + '</div>';
    }
    html += '<button class="nav-btn" id="refreshBtn" type="button" aria-label="Tải lại ứng dụng" title="Tải lại">' + IC.reload + '</button>';
    html += '<button class="nav-btn" id="themeBtn" type="button" aria-label="Đổi giao diện sáng tối">' + (document.documentElement.getAttribute('data-theme') === 'dark' ? '☀' : '☾') + '</button>';
    nav.innerHTML = html;
    document.getElementById('refreshBtn').addEventListener('click', function () { hardRefresh(this); });
    document.getElementById('themeBtn').addEventListener('click', toggleTheme);
    var bb = document.getElementById('navBack');
    if (bb) bb.addEventListener('click', function () {
      if (navDepth > 0) history.back(); else location.hash = '#/';
    });
  }

  function scrollTopNow() {
    try { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); } catch (e) { window.scrollTo(0, 0); }
  }

  // ------------------------------------------------------------------ views
  function statPill(icon, num, label) {
    return '<span class="pill">' + icon + '<b>' + esc(num) + '</b> ' + esc(label) + '</span>';
  }
  function secHead(title, href, more) {
    return '<div class="shead"><h2>' + esc(title) + '</h2>' +
      (href ? '<a class="more" href="' + esc(href) + '">' + esc(more || 'Xem tất cả') + ' →</a>' : '') + '</div>';
  }

  function viewHome() {
    setNav('home');
    var c = META.counts || {};
    var html = '<div class="page home">';

    // ---- hero (khung giấy + tìm kiếm + thẻ nhanh)
    var fast = [['hợp cốc', 'hợp cốc'], ['LI4', 'LI4'], ['túc tam lý', 'túc tam lý'], ['mất ngủ', 'mất ngủ'], ['đau cổ vai gáy', 'đau cổ vai gáy']];
    html += '<section class="home-hero">' +
      '<h1>Tra cứu <em>Huyệt Vị</em></h1>' +
      '<p>Từ điển huyệt đạo Đông y · Chi tiết, rõ ràng, tra cứu trong một chạm</p>' +
      '<div class="searchbox" id="bigSearch"><div class="searchbar">' + IC.search +
      '<input id="qBig" type="search" placeholder="Tìm huyệt, mã, bệnh… (English OK: headache, insomnia)" autocomplete="off" spellcheck="false" enterkeyhint="search" aria-label="Tìm kiếm huyệt vị">' +
      '<button class="xbtn" id="qBigX" type="button" hidden aria-label="Xoá">x</button>' +
      '<button class="go" id="qBigGo" type="button">Tìm</button></div>' +
      '<div class="sug" id="sugBig" hidden></div></div>' +
      '<div class="hints"><span class="hlab">Phổ biến:</span>' +
      fast.map(function (h) { return '<button type="button" class="hq" data-q="' + esc(h[1]) + '">' + esc(h[0]) + '</button>'; }).join('') +
      '</div></section>';

    // ---- số liệu
    html += '<div class="statsline">' +
      statPill(IC.pin, c.huyet, 'huyệt') +
      statPill(IC.activity, c.kinh, 'kinh mạch') +
      statPill(IC.cross, c.benh, 'phác đồ') +
      statPill(IC.grid, c.trieuChung, 'triệu chứng') + '</div>';

    // ---- bản đồ theo bộ phận
    html += secHead('Bản đồ theo bộ phận', '#/bo-phan', 'Mở bản đồ');
    html += '<div class="bpgrid">' + REGIONS.map(function (r) {
      return '<a class="bpc" href="#/bo-phan/' + esc(r.k) + '">' +
        '<span class="bpci"><img src="' + esc(regionThumbImg(r.k)) + '" alt="" loading="lazy"></span>' +
        '<span class="bpct"><b>' + esc(r.ten) + '</b><span>' + r.pts.length + ' huyệt</span></span></a>';
    }).join('') + '</div>';

    // ---- banner video thay day benh
    html += '<a class="vhb" href="#/video">' +
      '<span class="vhb-i"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.4" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M9.8 7.9v8.2l6.6-4.1z" fill="currentColor"/></svg></span>' +
      '<span class="vhb-t"><b>Video chữa bệnh</b><span>Thầy Lý Phước Lộc &amp; thầy Đỗ Đức Ngọc · ' +
      (window.HUYET_TEACHERS ? window.HUYET_TEACHERS.videos.length : 0) + ' bài giảng</span></span>' +
      '<span class="vhb-c">Xem</span></a>';

    // ---- triệu chứng
    html += secHead('Triệu chứng phổ biến', '#/trieu-chung', 'Tất cả ' + TC.length);
    html += '<div class="tcg">' + TC.slice(0, 6).map(function (t) {
      return '<a class="tcc" href="#/trieu-chung/' + esc(t.id) + '"><span class="tci">' + IC.pulse + '</span>' +
        '<b>' + esc(t.ten) + '</b><span>' + t.so + ' huyệt</span></a>';
    }).join('') + '</div>';

    // ---- kinh mạch
    html += secHead('14 Đường kinh mạch', '#/kinh', 'Tất cả');
    html += '<div class="kng">' + KINH.map(function (k) {
      return '<a class="knc" href="#/kinh/' + esc(k.k) + '"><span class="kni">' + IC.activity + '</span>' +
        '<b>' + esc(k.ten.replace(/^Kinh /, '')) + '</b><span>' + esc(k.so) + ' huyệt</span></a>';
    }).join('') + '</div>';

    // ---- bệnh & phác đồ
    html += secHead('Bệnh & Phác đồ', '#/benh', 'Xem thêm');
    html += '<div class="bng">' + BENH.slice(0, 6).map(function (b) {
      return '<a class="bnc" href="#/benh/' + esc(b.id) + '"><span class="bni">' + IC.clipboard + '</span>' +
        '<span class="bnt"><b>' + esc(b.ten) + '</b><span>Phác đồ ' + b.huyet.length + ' huyệt</span></span></a>';
    }).join('') + '</div>';

    // ---- huyệt đặc hiệu
    var SPECIAL = ['LI4', 'ST36', 'PC6', 'SP6'].map(function (id) { return byId.get(id); }).filter(Boolean);
    if (SPECIAL.length) {
      html += secHead('Huyệt đặc hiệu khuyên dùng', '#/nhom', 'Nhóm kinh điển');
      html += '<div class="spg">' + SPECIAL.map(function (p) {
        return '<a class="spc" href="#/huyet/' + esc(p.id) + '"><b>' + esc(p.name) + ' <span>(' + esc(p.code) + ')</span></b>' +
          '<span>' + esc(p.chuTriNgan || (p.chiDinh || []).slice(0, 4).join(', ')) + '</span></a>';
      }).join('') + '</div>';
    }

    // footnote
    var ng = (META.nguon || []).map(function (x) { return '<a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.ten.split('-')[0].trim()) + '</a>'; }).join(' · ');
    html += '<div class="foot"><b>Nguồn dữ liệu:</b> ' + ng + '.<br>Thông tin phục vụ tra cứu, học tập - không thay thế khám, chẩn đoán và chỉ định của bác sĩ. Không tự châm cứu tại nhà.</div>';
    html += '</div>';
    app.innerHTML = html;

    var qBig = document.getElementById('qBig');
    bindSearch(qBig, document.getElementById('sugBig'), { xbtn: document.getElementById('qBigX'), go: document.getElementById('qBigGo') });
    app.querySelectorAll('.hints .hq').forEach(function (b) {
      b.addEventListener('click', function (ev) {
        ev.stopPropagation();
        qBig.value = b.getAttribute('data-q');
        qBig.dispatchEvent(new Event('input'));
        qBig.focus();
      });
    });
    return true;
  }

  function viewHuyetList() {
    setNav('brand');
    var html = '<div class="page listpage huyetpage">' +
      '<header class="lp-head"><span class="lp-k">Từ điển huyệt</span>' +
      '<h1>' + P.length + ' huyệt</h1>' +
      '<p>' + (META.counts.kinhHuyet || 361) + ' kinh huyệt · ' + (META.counts.kyHuyet || 13) + ' kỳ huyệt · ' + KINH.length + ' đường kinh</p>' +
      '<div class="lp-tools"><div class="searchbar">' + IC.search +
      '<input id="fq" type="search" placeholder="Tìm tên huyệt, ký hiệu (LI4, ST36)…" autocomplete="off" spellcheck="false" aria-label="Tìm huyệt">' +
      '<button class="xbtn" id="fqx" type="button" hidden aria-label="Xoá">×</button></div>' +
      '<b class="lp-count" id="fc"></b></div>' +
      '<div class="chiprow" id="fkinh"><button class="chip on" data-k="" type="button">Tất cả (' + P.length + ')</button>' +
      KINH.map(function (k) { return '<button class="chip" data-k="' + esc(k.k) + '" type="button">' + esc(k.ten.replace(/^Kinh /, '')) + ' <b>' + esc(k.so) + '</b></button>'; }).join('') +
      '</div></header>' +
      '<div id="fl"></div><div class="azrail" id="azRail" hidden></div></div>';
    app.innerHTML = html;
    var fq = document.getElementById('fq'), fqx = document.getElementById('fqx');
    var fc = document.getElementById('fc'), fl = document.getElementById('fl');
    var rail = document.getElementById('azRail');
    var curK = '';

    function card(p) {
      var kn = kinhBy.get(p.k) || {};
      var cov = coverOf(p.id) || ((p.hinh && p.hinh.nricm) || '');
      var meta = [(kn.ten ? kn.ten.replace(/^Kinh /, '') : 'Kỳ huyệt'), p.vung].filter(Boolean).join(' · ');
      return '<a class="hcard" href="#/huyet/' + esc(p.id) + '">' +
        '<span class="hc-th">' + (cov ? '<img src="' + esc(cov) + '" alt="" loading="lazy">' : '<span class="hc-ph">' + esc(p.code) + '</span>') + '</span>' +
        '<span class="hc-t"><span class="hc-l1"><b>' + esc(p.name) + '</b><i class="pcode ' + codeClass(p) + '">' + esc(p.code) + '</i></span>' +
        '<span class="hc-m">' + esc(meta) + '</span>' +
        '<span class="hc-z">' + esc(p.chuTriNgan || '') + '</span></span>' +
        IC.pchev + '</a>';
    }
    function draw() {
      var q = fq.value.trim(), nq = norm(q), cq = compact(q);
      fqx.hidden = !q;
      var rows = P.filter(function (p) {
        if (curK && p.k !== curK) return false;
        if (!nq) return true;
        var hay = norm(p.name + ' ' + p.code + ' ' + (p.aliases || []).join(' ') + ' ' + p.pinyin + ' ' + p.hocVi + ' ' + (p.loai || []).join(' ') + ' ' + p.chuTriNgan + ' ' + (p.chiDinh || []).join(' '));
        if (hay.indexOf(nq) >= 0) return true;
        if (cq && compact(p.name).indexOf(cq) >= 0) return true;
        if (q && p.han && p.han.indexOf(q) >= 0) return true;
        return false;
      });
      fc.textContent = rows.length + ' / ' + P.length + ' huyệt';
      var groups = {}, letters = [];
      rows.forEach(function (p) {
        var L = baseLetter(p.name);
        if (!groups[L]) { groups[L] = []; letters.push(L); }
        groups[L].push(p);
      });
      letters.sort(function (a, b) { return a.localeCompare(b, 'en'); });
      var out = '';
      letters.forEach(function (L) {
        out += '<section class="azg" id="az-' + esc(L) + '"><div class="azh"><b>' + esc(L) + '</b>' +
          '<span>' + groups[L].length + ' huyệt</span></div><div class="hgrid">' +
          groups[L].map(card).join('') + '</div></section>';
      });
      fl.innerHTML = out || '<p class="mut">Không có huyệt phù hợp.</p>';
      rail.innerHTML = letters.map(function (L) { return '<button type="button" data-l="' + esc(L) + '">' + esc(L) + '</button>'; }).join('');
      rail.hidden = letters.length < 4;
      rail.querySelectorAll('button').forEach(function (b) {
        b.addEventListener('click', function () {
          var t = document.getElementById('az-' + b.getAttribute('data-l'));
          if (t) t.scrollIntoView({ block: 'start', behavior: 'smooth' });
        });
      });
    }
    fq.addEventListener('input', draw);
    fqx.addEventListener('click', function () { fq.value = ''; draw(); fq.focus(); });
    app.querySelectorAll('#fkinh .chip').forEach(function (c) {
      c.addEventListener('click', function () {
        curK = c.getAttribute('data-k');
        app.querySelectorAll('#fkinh .chip').forEach(function (x) { x.classList.toggle('on', x === c); });
        draw();
      });
    });
    draw();
  }
  function viewPoint(id) {
    var p = byId.get(id);
    if (!p) return notFound(id);
    var kn = kinhBy.get(p.k) || {};
    var pts = PTS_BY_KINH.get(p.k) || [];
    var idx = PTS_INDEX_IN_KINH.get(p.id) || 0;
    setNav('sub', p.code + ' · ' + p.name);

    var aside = '', main = '';

    // ---- tranh huyet vi Bo Y te (tieng Viet) neu huyet co tren tranh
    var mh = mohFor(p.id);
    if (mh) {
      aside += '<section class="card pt-moh"><div class="card-h"><span class="card-ic">' + IC.pin + '</span><h2>Tranh huyệt vị (Bộ Y tế)</h2></div>' +
        '<div class="bpmapimg" id="ptMohBox"><img id="ptMohImg" src="' + esc(mh.chart.img) + '" alt="' + esc(mh.chart.ten) + '" loading="lazy">' +
        '<span class="bphot sel static" style="' + hotBox(mh.hot) + '"></span></div></section>';
    }

    // ---- gallery (aside)
    var imgs = [];
    if (p.hinh && p.hinh.nricm) imgs.push({ src: p.hinh.nricm, label: 'Atlas NRICM 2020', cap: p.hinh.caption || (p.name + ' · ' + p.code + ' · NRICM 2020') });
    if (p.hinh && p.hinh.lanong) imgs.push({ src: p.hinh.lanong, label: 'Sơ đồ Lãn Ông', cap: 'Hình định vị ' + p.name + ' · ' + p.code + ' · Lãn Ông Bí Pháp' });
    if (imgs.length) {
      aside += '<div class="gallery"><div class="gscroll" id="gscroll">' + imgs.map(function (im, i) {
        return '<figure class="gshot"><div class="gimg" data-i="' + i + '"><img src="' + esc(im.src) + '" alt="' + esc('Hình định vị ' + p.name) + '" loading="' + (i === 0 ? 'eager' : 'lazy') + '"></div><figcaption>' + esc(im.cap) + '</figcaption></figure>';
      }).join('') + '</div>' +
        (imgs.length > 1 ? '<div class="gdots" id="gdots">' + imgs.map(function (_, i) { return '<i class="' + (i === 0 ? 'on' : '') + '"></i>'; }).join('') + '</div>' : '') + '</div>';
    }

    // ---- ảnh nguồn: sơ đồ đường kinh của kinh chứa huyệt
    var kinhImg = (MEDIA.kinhVn || {})[p.k] || '';
    var kinhCo = (MEDIA.kinh || {})[p.k] || '';
    if (kinhImg || kinhCo) {
      aside += '<section class="card pt-kinhmap"><div class="card-h"><span class="card-ic">' + IC.activity + '</span><h2>Sơ đồ đường kinh</h2></div>' +
        '<div class="chartbox" id="ptKinhBox"><img id="ptKinhImg" src="' + esc(kinhImg || kinhCo) + '" alt="' + esc('Sơ đồ đường kinh ' + (kn.ten || '')) + '" loading="lazy"></div>' +
        '<div class="note">' + esc(kn.ten || '') + ' — <a href="#/kinh/' + esc(p.k) + '">xem cả kinh</a>. Chạm vào ảnh để phóng to.</div></section>';
    }

    // ---- video hướng dẫn xác định (YouTube) (aside)
    var vids = VIDEO[p.id] || [];
    if (vids.length) {
      var vv = '<div class="vidlist">' + vids.map(function (v) {
        return '<button type="button" class="vid" data-vid="' + esc(v.id) + '" data-vt="' + esc(v.t) + '">' +
          '<span class="vthumb"><img src="https://i.ytimg.com/vi/' + esc(v.id) + '/mqdefault.jpg" alt="" loading="lazy">' +
          '<span class="vplay">' + IC.play + '</span>' + (v.len ? '<span class="vlen">' + esc(v.len) + '</span>' : '') + '</span>' +
          '<span class="vmeta"><b>' + esc(v.t) + '</b><span>' + esc([v.ch, fmtViews(v.views)].filter(Boolean).join(' · ')) + '</span></span></button>';
      }).join('') + '</div>' +
      '<div class="note">Video tham khảo tự động từ YouTube — nội dung do kênh đăng tải. Chạm để xem ngay trong ứng dụng hoặc mở trên YouTube.</div>';
      aside += secCard(IC.video, 'Video hướng dẫn xác định', vv);
    }

    // ---- quick facts (aside)
    var facts = '<dl>' +
      '<dt>Mã huyệt</dt><dd>' + esc(p.code) + '</dd>' +
      (kn.k ? '<dt>Kinh mạch</dt><dd><a href="#/kinh/' + esc(kn.k) + '">' + esc(kn.ten) + '</a></dd>' : '') +
      (p.k !== 'EX' && p.so ? '<dt>Thứ tự</dt><dd>' + esc(p.so) + ' / ' + esc(pts.length || kn.so || '') + '</dd>' : '') +
      (p.vung ? '<dt>Vùng cơ thể</dt><dd>' + esc(p.vung) + '</dd>' : '') +
      (p.gio ? '<dt>Giờ vượng</dt><dd>' + esc(p.gio) + '</dd>' : '') +
      (p.nguHanh ? '<dt>Ngũ hành</dt><dd>' + esc(p.nguHanh) + '</dd>' : '') +
      (p.kinhDien ? '<dt>Kinh điển gốc</dt><dd>' + esc(p.kinhDien) + '</dd>' : '') +
      '</dl>';
    aside += '<section class="card facts"><div class="card-h"><span class="card-ic">' + IC.grid + '</span><h2>Thông tin nhanh</h2></div>' + facts + '</section>';
    aside += '@@TOC@@';

    // ---- related: nhóm kinh điển / triệu chứng / bệnh (aside)
    var nh = NHOM_BY_POINT.get(p.id) || [];
    if (nh.length) {
      aside += secCard(IC.star, 'Nhóm kinh điển', '<div class="chips">' + nh.map(function (id) {
        var n = nhomBy.get(id); return n ? chip('#/nhom/' + id, n.ten, n.items.length, 'soft') : '';
      }).join('') + '</div>');
    }
    var tcs = TC_BY_POINT.get(p.id) || [];
    if (tcs.length) {
      var shown = tcs.slice(0, 12);
      aside += secCard(IC.pulse, 'Nhóm triệu chứng liên quan', '<div class="chips">' +
        shown.map(function (id) { var t = tcBy.get(id); return t ? chip('#/trieu-chung/' + id, t.ten, t.so, 'soft') : ''; }).join('') +
        (tcs.length > shown.length ? '<span class="chip soft">+' + (tcs.length - shown.length) + ' nhóm khác</span>' : '') + '</div>');
    }
    var mains = MAIN_BY_POINT.get(p.id) || [];
    if (mains.length) {
      var mShow = mains.slice(0, 10);
      aside += secCard(IC.star, 'Huyệt chính cho', '<div class="chips">' +
        mShow.map(function (x) { return chip(x.h, x.t, null, 'soft gold'); }).join('') +
        (mains.length > mShow.length ? '<span class="chip soft">+' + (mains.length - mShow.length) + ' chứng khác</span>' : '') +
        '</div>');
    }
    var rel = BENH_BY_POINT.get(p.id) || [];
    if (rel.length) {
      aside += secCard(IC.cross, 'Bệnh & phác đồ Bộ Y tế', '<div class="chips">' + rel.map(function (b) {
        return chip('#/benh/' + b.id, b.ten, b.the.length + ' thể', 'soft blue');
      }).join('') + '</div>');
    }

    // ---- main text cards (thu tu moi: vi tri -> chu tri -> cong nang -> ...)
    var toc = [];
    function S(key, icon, title, html, cls) {
      if (!html) return '';
      var sid = 'sec-' + key;
      toc.push({ id: sid, t: title });
      return secCard(icon, title, html, cls, sid);
    }
    var main = '';

    // 01. vị trí & cách xác định
    var vi = '';
    if (p.viTri) vi += '<div class="subh">Vị trí (chuẩn WHO)</div><p>' + linkifyCodes(p.viTri) + '</p>';
    if (p.viTriThem && norm(p.viTriThem) !== norm(p.viTri)) vi += '<div class="subh">Cách xác định &amp; mẹo lấy huyệt</div><p>' + linkifyCodes(p.viTriThem) + '</p>';
    if (p.viTriLanong && norm(p.viTriLanong) !== norm(p.viTri)) vi += '<div class="subh">Mô tả ngắn</div><p>' + linkifyCodes(p.viTriLanong) + '</p>';
    if (p.cotDo) vi += '<div class="subh">Chuẩn cốt độ (thốn)</div><p>' + esc(p.cotDo) + '</p>';
    main += S('vi-tri', IC.pin, 'Vị trí & cách xác định', vi);

    // 02. chủ trị & chỉ định (đưa lên ngay dưới vị trí)
    var ct = '';
    if (p.chuTri) ct += '<div class="subh">Chủ trị lâm sàng</div><p>' + linkifyCodes(p.chuTri) + '</p>';
    if (p.chuTriLanong) ct += '<div class="subh">Chủ trị (Lãn Ông)</div><p>' + linkifyCodes(p.chuTriLanong) + '</p>';
    if (p.chuTriNgan) ct += '<div class="subh">Chỉ định theo nguồn đối chiếu</div><p>' + linkifyCodes(p.chuTriNgan) + '</p>';
    if ((p.chiDinh || []).length) {
      ct += '<div class="subh">Chỉ định theo triệu chứng (' + p.chiDinh.length + ') — chạm để xem nhóm huyệt</div><div class="chips">' +
        p.chiDinh.map(function (it) {
          var tid = ITEM2TC.get(it) || '';
          return tid ? chip('#/trieu-chung/' + tid, it, null, 'soft') : '<span class="chip soft">' + esc(it) + '</span>';
        }).join('') + '</div>';
    }
    main += S('chu-tri', IC.pulse, 'Chủ trị & chỉ định', ct);

    // 03. công năng
    var cn = (p.congNang || []).length ? '<ul>' + p.congNang.map(function (x) { return '<li>' + linkifyCodes(x) + '</li>'; }).join('') + '</ul>' : '';
    main += S('cong-nang', IC.bolt, 'Công năng', cn);

    // 04. giải phẫu
    var gp = '';
    if (p.giaiPhau) gp += '<p>' + linkifyCodes(p.giaiPhau) + '</p>';
    if (p.giaiPhauLanong && norm(p.giaiPhauLanong) !== norm(p.giaiPhau)) gp += '<div class="subh">Giải phẫu dưới da (Lãn Ông)</div><p>' + esc(p.giaiPhauLanong) + '</p>';
    main += S('giai-phau', IC.layers, 'Giải phẫu', gp);

    // 05. kỹ thuật
    var kt = '';
    if ((p.kyThuat || []).length) kt += '<ul>' + p.kyThuat.map(function (x) { return '<li>' + linkifyCodes(x) + '</li>'; }).join('') + '</ul>';
    if (p.kyThuatVmd) kt += '<div class="subh">Kỹ thuật &amp; lưu ý (Việt Minh Đường)</div><p>' + linkifyCodes(p.kyThuatVmd) + '</p>';
    if (p.kyThuatLanong) kt += '<div class="subh">Kỹ thuật (Lãn Ông)</div><p>' + esc(p.kyThuatLanong) + '</p>';
    main += S('ky-thuat', IC.activity, 'Kỹ thuật châm cứu & cứu ngải', kt);

    // 06. an toàn
    var at = (p.anToan || []).length ? '<ul>' + p.anToan.map(function (x) { return '<li>' + linkifyCodes(x) + '</li>'; }).join('') + '</ul>' : '';
    main += S('an-toan', IC.shield, 'Lưu ý an toàn', at, 'warn');

    // 07. phối huyệt
    main += S('phoi-huyet', IC.link, 'Phối huyệt cổ phương', p.phoiHuyet ? paras(p.phoiHuyet) : '');

    // 08. khảo chứng
    var kc = '';
    if (p.khaoChung) kc += paras(p.khaoChung);
    if ((p.coDien || []).length) {
      kc += '<div class="subh">Trích dẫn kinh điển</div>';
      p.coDien.forEach(function (c) {
        kc += '<div class="quote">' +
          (c.original ? '<div class="orig">' + esc(c.original) + '</div>' : '') +
          (c.hanViet ? '<div class="hv">' + esc(c.hanViet) + '</div>' : '') +
          (c.meaning ? '<div class="mn">' + esc(c.meaning) + '</div>' : '') +
          (c.source ? '<div class="src">' + esc(c.source) + '</div>' : '') + '</div>';
      });
    }
    main += S('khao-chung', IC.scroll, 'Khảo chứng & kinh điển', kc);

    // 09. giải nghĩa tên
    main += S('ten-huyet', IC.book, 'Giải nghĩa tên huyệt', p.tenY ? '<p>' + linkifyCodes(p.tenY) + '</p>' : '');

    // 10. nguồn
    var ng = '';
    if (p.loTrinh) ng += '<div class="subh">Lộ trình kinh mạch</div><p>' + esc(p.loTrinh) + '</p>';
    if ((p.nguon || []).length) ng += '<div class="subh">Nguồn dữ liệu</div><div class="chips">' + p.nguon.map(function (x) {
      var m = { bacsiduy: 'BS Lê Trọng Duy · bacsiduy.vn', vmd: 'Việt Minh Đường', lanong: 'Lãn Ông Bí Pháp' };
      return '<span class="chip soft">' + esc(m[x] || x) + '</span>';
    }).join('') + '</div>';
    if ((p.refs || []).length) {
      ng += '<div class="subh">Tham chiếu</div><ul>' + p.refs.map(function (r) {
        return '<li>' + (r.u ? '<a href="' + esc(r.u) + '" target="_blank" rel="noopener">' + esc(r.t || r.u) + '</a>' : esc(r.t)) + '</li>';
      }).join('') + '</ul>';
    }
    main += S('nguon', IC.doc, 'Nguồn & tham chiếu', ng);

    // pager (prev/next in kinh)
    if (pts.length > 1) {
      var prev = idx > 0 ? pts[idx - 1] : null, next = idx < pts.length - 1 ? pts[idx + 1] : null;
      main += '<div class="pager">' +
        (prev ? '<a class="prev" href="#/huyet/' + esc(prev.id) + '"><span>← Huyệt trước</span><b>' + esc(prev.code + ' · ' + prev.name) + '</b></a>' : '<a class="ghost" href="#/"></a>') +
        (next ? '<a class="next" href="#/huyet/' + esc(next.id) + '"><span>Huyệt tiếp theo →</span><b>' + esc(next.code + ' · ' + next.name) + '</b></a>' : '<a class="ghost" href="#/"></a>') +
        '</div>';
    }

    // ---- hero
    var hero = '<section class="pt-hero">' +
      '<div class="pt-kicker"><span class="pt-code">' + esc(p.code) + '</span>' +
      (kn.k ? '<a class="chip" href="#/kinh/' + esc(kn.k) + '">' + esc(kn.ten) + ' · ' + esc(kn.so) + '</a>' : '') + '</div>' +
      '<h1>' + esc(p.name) + '</h1>' +
      '<div class="pt-sub">' + (p.han ? '<span class="han">' + esc(p.han) + '</span>' : '') + (p.pinyin ? '<i>' + esc(p.pinyin) + '</i>' : '') + '</div>' +
      '<div class="pt-tags">' +
      (p.vung ? badge(p.vung) : (p.vungGP ? badge(p.vungGP) : '')) +
      (p.hocVi ? badge(p.hocVi, 'gold') : (p.loai || []).map(function (x) { return badge(x, 'gold'); }).join('')) +
      (p.gio ? badge(giocShort(p.gio), 'jade') : '') +
      (p.nguHanh ? badge(p.nguHanh) : '') +
      '</div></section>';

    var tocHtml = '';
    if (toc.length >= 3) {
      tocHtml = '<nav class="card pt-toc" aria-label="Mục lục trang"><div class="card-h"><span class="card-ic">' + IC.book + '</span>' +
        '<h2>Trong trang này</h2></div><ol>' + toc.map(function (x) {
          return '<li><a href="#' + esc(x.id) + '" data-toc="' + esc(x.id) + '">' + esc(x.t) + '</a></li>';
        }).join('') + '</ol></nav>';
    }
    aside = aside.replace('@@TOC@@', tocHtml);

    app.innerHTML = '<div class="page ptpage"><div class="pt">' + hero +
      '<div class="pt-body"><aside class="pt-aside">' + aside + '</aside><div class="pt-main">' + main + '</div></div>' +
      '</div></div>';

    // muc luc: to sang muc dang doc
    if (toc.length >= 3 && window.IntersectionObserver) {
      var links = {};
      app.querySelectorAll('.pt-toc a[data-toc]').forEach(function (l) { links[l.getAttribute('data-toc')] = l; });
      var io = new IntersectionObserver(function (ents) {
        ents.forEach(function (en) {
          if (!en.isIntersecting) return;
          Object.keys(links).forEach(function (k) { links[k].classList.toggle('on', k === en.target.id); });
        });
      }, { rootMargin: '-96px 0px -68% 0px', threshold: 0 });
      app.querySelectorAll('.pt-main .card[id]').forEach(function (el) { io.observe(el); });
      if (toc[0] && links[toc[0].id]) links[toc[0].id].classList.add('on');
    }

    // video buttons -> player modal
    app.querySelectorAll('.vid').forEach(function (b) {
      b.__bound = 1;
      b.addEventListener('click', function () { openVideo(b.getAttribute('data-vid'), b.getAttribute('data-vt')); });
    });

    // gallery behaviour
    if (imgs.length) {
      var pmBox = document.getElementById('ptMohBox');
    if (pmBox) {
      var pmImg = document.getElementById('ptMohImg');
      pmBox.addEventListener('click', function () { if (pmImg.naturalWidth) openLB(pmImg.src, pmImg.alt, pmImg.alt); });
    }
    var pkBox = document.getElementById('ptKinhBox');
    if (pkBox) {
      var pkImg = document.getElementById('ptKinhImg');
      pkBox.addEventListener('click', function () { if (pkImg.naturalWidth) openLB(pkImg.src, pkImg.alt, pkImg.alt); });
    }
    var scroller = document.getElementById('gscroll');
      var imgsEls = scroller.querySelectorAll('.gimg');
      imgsEls.forEach(function (box) {
        var im = box.querySelector('img');
        im.addEventListener('error', function () { box.style.display = 'none'; });
        box.addEventListener('click', function () { if (im.naturalWidth) openLB(im.src, im.alt, (imgs[+box.getAttribute('data-i')] || {}).cap || ''); });
      });
      if (imgs.length > 1) {
        var dots = document.getElementById('gdots');
        scroller.addEventListener('scroll', function () {
          var i = Math.round(scroller.scrollLeft / Math.max(1, scroller.clientWidth + 10));
          dots.querySelectorAll('i').forEach(function (d, k) { d.classList.toggle('on', k === i); });
        }, { passive: true });
      }
    }
    return true;
  }

  function kinhTile(k) {
    var cls = k.k === 'EX' ? 'extra' : (k.k === 'CV' || k.k === 'GV') ? 'violet' : (k.amDuong === 'dương' ? 'yang' : '');
    return '<a class="tile ' + cls + '" href="#/kinh/' + esc(k.k) + '">' +
      '<span class="tk">' + esc(k.k) + '</span>' +
      '<h3>' + esc(k.ten) + '</h3>' +
      '<div class="ts">' + esc(k.tenDay) + '</div>' +
      '<div class="tm"><span class="tdot"></span><b>' + esc(k.so) + ' huyệt</b>' + (k.gio ? ' · ' + esc(giocShort(k.gio)) : '') + '</div></a>';
  }

  function viewKinhList() {
    setNav('brand');
    var html = '<div class="page listpage">' +
      '<header class="lp-head"><span class="lp-k">Kinh mạch</span>' +
      '<h1>14 đường kinh</h1>' +
      '<p>12 kinh chính · Nhâm mạch · Đốc mạch · kỳ huyệt</p></header>' +
      '<div class="kggrid">' + KINH.map(function (k) {
        var has = !!(MEDIA.kinhVn || {})[k.k];
        var chart = has ? 'data/img/kinhvn-cover/' + k.k + '.jpg' : '';
        return '<a class="kgcard' + (k.k === 'EX' ? ' ex' : '') + '" href="#/kinh/' + esc(k.k) + '">' +
          '<span class="kg-img">' + (chart ? '<img src="' + esc(chart) + '" alt="" loading="lazy">' : '<span class="kg-ph">' + esc(k.k) + '</span>') + '</span>' +
          '<span class="kg-t"><i>' + esc(k.k) + '</i><b>' + esc(k.ten.replace(/^Kinh /, '')) + '</b>' +
          '<span class="kg-d">' + esc(k.tenDay) + '</span></span>' +
          '<span class="kg-m">' + esc(k.so) + ' huyệt' + (k.gio ? ' · ' + esc(giocShort(k.gio)) : '') + '</span></a>';
      }).join('') + '</div></div>';
    app.innerHTML = html;
  }
  function viewKinh(k) {
    var kn = kinhBy.get(k);
    if (!kn) return notFound('Không tìm thấy kinh ' + k);
    setNav('sub', kn.ten);
    var pts = PTS_BY_KINH.get(k) || [];
    var chartVn = (MEDIA.kinhVn || {})[k] || '';
    var chart = (MEDIA.kinh || {})[k] || '';
    var html = '<div class="page kinhpage"><div class="kinh-top">' +
      '<section class="pt-hero"><div class="pt-kicker"><span class="pt-code">' + esc(kn.k) + '</span>' +
      (kn.coQuan ? '<span class="chip">' + esc(kn.coQuan) + '</span>' : '') + '</div>' +
      '<h1>' + esc(kn.ten) + '</h1><div class="pt-sub"><i>' + esc(kn.tenDay) + '</i></div>' +
      '<div class="pt-tags">' + badge(kn.so + ' huyệt', 'jade') +
      (kn.amDuong ? badge('Thuộc ' + kn.amDuong + ' · ' + kn.tayChan) : '') +
      (kn.gio ? badge(kn.gio, 'gold') : '') + '</div></section>';
    if (chartVn) {
      html += '<section class="card kinh-chart kinh-chart-vn"><div class="card-h"><span class="card-ic">' + IC.activity + '</span><h2>Sơ đồ đường kinh</h2></div>' +
        '<div class="chartbox" id="chartBox"><img id="kinhChart" src="' + esc(chartVn) + '" alt="' + esc('Sơ đồ đường kinh ' + kn.ten) + '" loading="lazy"></div>' +
        '</section>';
    }
    if (chart) {
      html += '<section class="card kinh-chart kinh-chart-co"><div class="card-h"><span class="card-ic">' + IC.book + '</span><h2>Cổ đồ đường kinh</h2></div>' +
        '<div class="chartbox" id="chartBox2"><img id="kinhChart2" src="' + esc(chart) + '" alt="' + esc('Cổ đồ ' + kn.ten) + '" loading="lazy"></div>' +
        '</section>';
    }
    if (pts.length && pts[0].loTrinh) {
      html += '<section class="card kinh-route"><div class="card-h"><span class="card-ic">' + IC.activity + '</span><h2>Lộ trình kinh mạch</h2></div><p>' + esc(pts[0].loTrinh) + '</p></section>';
    }
    html += '</div>';
    html += '<div class="shead"><h2>Danh sách huyệt</h2><p>' + esc(pts.length) + ' huyệt theo thứ tự</p></div>' + plist(pts, '') + '</div>';
    app.innerHTML = html;
    [['kinhChart', 'chartBox', 'Sơ đồ đường kinh ' + kn.ten], ['kinhChart2', 'chartBox2', 'Cổ đồ ' + kn.tenDay + ' — Việt Minh Đường']].forEach(function (t) {
      var ci = document.getElementById(t[0]);
      if (!ci) return;
      var box = document.getElementById(t[1]);
      ci.addEventListener('error', function () { box.style.display = 'none'; });
      box.addEventListener('click', function () { if (ci.naturalWidth) openLB(ci.src, ci.alt, t[2]); });
    });
  }

  function viewTcList() {
    setNav('brand');
    var html = '<div class="page listpage">' +
      '<header class="lp-head"><span class="lp-k">Triệu chứng</span>' +
      '<h1>Tra theo triệu chứng</h1>' +
      '<p>' + TC.length + ' nhóm · gộp từ ' + (META.counts.trieuChungGoc || 141) + ' mục chỉ định trong dữ liệu nguồn</p>' +
      '<div class="lp-tools"><div class="searchbar">' + IC.search +
      '<input id="tq" type="search" placeholder="Lọc triệu chứng (đau đầu, mất ngủ…)" autocomplete="off" spellcheck="false" aria-label="Lọc triệu chứng">' +
      '<button class="xbtn" id="tqx" type="button" hidden aria-label="Xoá">×</button></div>' +
      '<b class="lp-count" id="tcount"></b></div></header>' +
      '<div class="tgrid" id="tl"></div></div>';
    app.innerHTML = html;
    var tq = document.getElementById('tq'), tqx = document.getElementById('tqx');
    var tl = document.getElementById('tl'), tcount = document.getElementById('tcount');

    var usedCov = {};
    function card(t) {
      var pl = plateFor('tc', t.id);
      var sub = (t.biet || []).slice(0, 3).join(' · ') || (t.items || []).slice(0, 3).join(' · ');
      var mn = mainNames('tc', t.id, 3);
      return '<a class="tcard" href="#/trieu-chung/' + esc(t.id) + '">' +
        '<span class="tc-img' + (pl.plate ? ' plate' : '') + '">' +
        (pl.src ? '<img src="' + esc(pl.src) + '" alt="" loading="lazy" style="object-position:' + esc(pl.pos) + '">' : '<span class="tc-ph">' + esc(t.ten.charAt(0)) + '</span>') +
        (pl.reg ? '<span class="tc-reg">' + esc(regionShort(pl.reg)) + '</span>' : '') +
        '<span class="tc-n">' + t.so + ' huyệt</span></span>' +
        '<span class="tc-b"><b>' + esc(t.ten) + '</b>' +
        (sub ? '<span class="tc-a">' + esc(sub) + '</span>' : '') +
        (mn.length ? '<span class="tc-m">' + esc(mn.join(' · ')) + '</span>' : '') +
        '</span></a>';
    }
    function draw() {
      var nq = norm(tq.value.trim());
      tqx.hidden = !nq;
      var rows = TC.filter(function (t) {
        if (!nq) return true;
        return norm(t.ten + ' ' + (t.biet || []).join(' ') + ' ' + (t.items || []).join(' ') + ' ' + mainNames('tc', t.id, 5).join(' ')).indexOf(nq) >= 0;
      });
      tcount.textContent = rows.length + ' / ' + TC.length + ' nhóm';
      usedCov = {};
      tl.innerHTML = rows.map(card).join('') || '<p class="mut">Không có nhóm phù hợp.</p>';
    }
    tq.addEventListener('input', draw);
    tqx.addEventListener('click', function () { tq.value = ''; draw(); tq.focus(); });
    draw();
  }
  function viewTc(id) {
    var t = tcBy.get(id);
    if (!t) return notFound(id);
    setNav('sub', t.ten);
    var pts = t.huyet.map(function (c) { return byId.get(c); }).filter(Boolean);
    var rk = rankOf('tc', id);
    var html = '<div class="page textpage">' +
      '<section class="pt-hero"><div class="pt-kicker"><span class="pt-code">' + esc(t.so) + ' huyệt</span>' +
      (t.biet || []).map(function (b) { return '<span class="chip">' + esc(b) + '</span>'; }).join('') + '</div>' +
      '<h1>' + esc(t.ten) + '</h1></section>' +
      duoWrap(rankBlock('Huyệt chính', rk, 'theo chỉ định & kinh điển'), lecturePanel('tc', id, t.ten, t.biet)) +
      '<div style="height:12px"></div>' +
      secCard(IC.pulse, 'Chỉ định gốc trong dữ liệu', '<div class="chips">' + t.items.map(function (it) { return '<span class="chip soft">' + esc(it) + '</span>'; }).join('') + '</div>' +
        '<div class="note">Danh sách huyệt bên dưới gồm mọi huyệt có ít nhất một trong các chỉ định trên trong hồ sơ nguồn (Bác sĩ Lê Trọng Duy – đối chiếu WHO/KMCRIC/NRICM và phác đồ Bộ Y tế).</div>');
    if ((t.benh || []).length) {
      html += '<div style="height:12px"></div>' + secCard(IC.cross, 'Bệnh & phác đồ liên quan', '<div class="chips">' +
        t.benh.map(function (bid) { var b = benhBy.get(bid); return b ? chip('#/benh/' + bid, b.ten, b.huyet.length + ' huyệt', 'soft blue') : ''; }).join('') + '</div>');
    }
    html += '<div class="shead"><h2>Huyệt chủ trị</h2><p>' + esc(pts.length) + ' huyệt</p></div>' + plist(pts, '', rankMap(rk)) + '</div>';
    app.innerHTML = html;
  }

  function viewBenhList() {
    setNav('brand');
    var theN = BENH.reduce(function (s, b) { return s + b.the.length; }, 0);
    var html = '<div class="page listpage">' +
      '<header class="lp-head"><span class="lp-k">Bệnh &amp; phác đồ</span>' +
      '<h1>Phác đồ Bộ Y tế</h1>' +
      '<p>' + BENH.length + ' bệnh · ' + theN + ' thể bệnh · ' + BENH.reduce(function (s, b) { return s + b.huyet.length; }, 0) + ' lượt huyệt</p>' +
      '<div class="lp-tools"><div class="searchbar">' + IC.search +
      '<input id="bq" type="search" placeholder="Lọc theo tên bệnh hoặc thể bệnh…" autocomplete="off" spellcheck="false" aria-label="Lọc bệnh">' +
      '<button class="xbtn" id="bqx" type="button" hidden aria-label="Xoá">×</button></div>' +
      '<b class="lp-count" id="bcount"></b></div></header>' +
      '<div class="tgrid" id="bl"></div></div>';
    app.innerHTML = html;
    var bq = document.getElementById('bq'), bqx = document.getElementById('bqx');
    var bl = document.getElementById('bl'), bcount = document.getElementById('bcount');

    var usedCov = {};
    function card(b) {
      var pl = plateFor('benh', b.id);
      return '<a class="tcard bcard" href="#/benh/' + esc(b.id) + '">' +
        '<span class="tc-img' + (pl.plate ? ' plate' : '') + '">' +
        (pl.src ? '<img src="' + esc(pl.src) + '" alt="" loading="lazy" style="object-position:' + esc(pl.pos) + '">' : '<span class="tc-ph">' + esc(b.ten.charAt(0)) + '</span>') +
        (pl.reg ? '<span class="tc-reg">' + esc(regionShort(pl.reg)) + '</span>' : '') +
        '<span class="tc-n">' + b.the.length + ' thể</span></span>' +
        '<span class="tc-b"><b>' + esc(b.ten) + '</b>' +
        '<span class="tc-a">' + b.nguon.map(nguonLabel).join(' · ') + '</span>' +
        '<span class="tc-m">' + b.huyet.length + ' huyệt · ' + esc(mainNames('benh', b.id, 3).join(' · ')) + '</span>' +
        '</span></a>';
    }
    function draw() {
      var nq = norm(bq.value.trim());
      bqx.hidden = !nq;
      var rows = BENH.filter(function (b) {
        if (!nq) return true;
        return norm(b.ten + ' ' + b.the.map(function (t) { return t.ten; }).join(' ')).indexOf(nq) >= 0;
      });
      bcount.textContent = rows.length + ' / ' + BENH.length + ' bệnh';
      usedCov = {};
      bl.innerHTML = rows.map(card).join('') || '<p class="mut">Không có bệnh phù hợp.</p>';
    }
    bq.addEventListener('input', draw);
    bqx.addEventListener('click', function () { bq.value = ''; draw(); bq.focus(); });
    draw();
  }
  function viewBenh(id) {
    var b = benhBy.get(id);
    if (!b) return notFound(id);
    setNav('sub', b.ten);
    var html = '<div class="page textpage">' +
      '<section class="pt-hero"><div class="pt-kicker">' + b.nguon.map(nguonBadge).join('') + '</div>' +
      '<h1>' + esc(b.ten) + '</h1>' +
      '<div class="pt-tags">' + badge(b.the.length + ' thể', 'jade') + badge(b.huyet.length + ' huyệt') + '</div></section>' +
      '<div style="height:12px"></div>' +
      secCard(IC.doc, 'Phạm vi trích dẫn', '<p class="small" style="font-size:13.5px">Các đoạn dưới đây là phần nêu huyệt trong hướng dẫn chẩn đoán – điều trị của Bộ Y tế (điều trị không dùng thuốc) theo từng thể bệnh; giữ nguyên ngữ cảnh và điều kiện gia giảm của nguồn. Chạm mã huyệt để mở hồ sơ huyệt.</p>') +
      '<div style="height:12px"></div>';
    var rk = rankOf('benh', id);
    var rkThe = (rk && rk.the) || [];
    if (rk) html += duoWrap(rankBlock('Huyệt chính của phác đồ', rk, b.the.length + ' thể'), lecturePanel('benh', id, b.ten, [])) + '<div style="height:12px"></div>';
    b.the.forEach(function (th) {
      html += '<div class="the"><h3>' + esc(th.ten === 'Chung' ? 'Phác đồ chung' : th.ten) + '</h3>' +
        (b.the.length > 1 ? rankBlock('Huyệt chính thể này', rkThe[b.the.indexOf(th)] || null, '') : '') +
        '<div class="chips">' + th.huyet.filter(function (c) { return !rankMap(rkThe[b.the.indexOf(th)])[c]; }).map(function (c) {
          var p = byId.get(c);
          return p ? '<a class="chip soft blue" href="#/huyet/' + esc(c) + '">' + esc(p.name) + ' <b>' + esc(c) + '</b></a>' : '';
        }).join('') + '</div>';
      th.items.forEach(function (it) {
        html += (it.boiCanh ? '<div class="ctx">' + esc(it.boiCanh) + '</div>' : '') +
          '<div class="trich">' + linkifyCodes(it.trich) + '</div>' +
          '<div class="ref">' + esc([it.id, it.viTri].filter(Boolean).join(' · ')) + '</div>' +
          (it.ghiChu || []).map(function (g) { return '<div class="ednote">Ghi chú: ' + esc(g) + '</div>'; }).join('');
      });
      html += '</div><div style="height:12px"></div>';
    });
    html += '</div>';
    app.innerHTML = html;
  }

  function viewNhomList() {
    setNav('brand');
    var html = '<div class="page listpage">' +
      '<header class="lp-head"><span class="lp-k">Nhóm kinh điển</span>' +
      '<h1>Bộ huyệt đặc biệt</h1>' +
      '<p>' + NHOM.length + ' nhóm · theo học thuyết kinh điển và bộ huyệt chuyên trị</p></header>' +
      '<div class="nggrid">' + NHOM.map(function (n) {
        var covs = n.items.map(function (it) { return { id: it.id, l: coverLum(it.id) }; })
          .filter(function (x) { return coverOf(x.id); })
          .sort(function (a, b) { return (b.l >= 95 ? 1 : 0) - (a.l >= 95 ? 1 : 0) || b.l - a.l; })
          .slice(0, 3).map(function (x) { return coverOf(x.id); });
        var fan = covs.length
          ? '<span class="ng-fan">' + covs.map(function (src, i) {
            return '<img class="f' + i + '" src="' + esc(src) + '" alt="" loading="lazy">';
          }).join('') + '</span>'
          : '<span class="ng-fan ph">' + IC.star + '</span>';
        return '<a class="ngcard" href="#/nhom/' + esc(n.id) + '">' + fan +
          '<span class="ng-b"><b>' + esc(n.ten) + '</b>' +
          '<span class="ng-d">' + esc(n.note || '') + '</span>' +
          '<span class="ng-m">' + n.items.length + ' huyệt</span></span></a>';
      }).join('') + '</div></div>';
    app.innerHTML = html;
  }
  function viewNhom(id) {
    var n = nhomBy.get(id);
    if (!n) return notFound(id);
    setNav('sub', n.ten);
    var items = n.items.map(function (it) {
      var p = byId.get(it.id) || {};
      var cov = coverOf(it.id) || ((p.hinh && p.hinh.nricm) || '');
      return '<a class="pitem" href="#/huyet/' + esc(it.id) + '">' +
        '<span class="pthumb">' + (cov ? '<img src="' + esc(cov) + '" alt="" loading="lazy">' : '<span class="pcode ' + codeClass(p) + '">' + esc(it.id) + '</span>') + '</span>' +
        '<span class="pmain"><b>' + esc(p.name || it.id) + ' <span class="pcode ' + codeClass(p) + '">' + esc(it.id) + '</span>' +
        (p.han ? ' <small>' + esc(p.han) + '</small>' : '') + '</b>' +
        '<span>' + esc([(kinhBy.get(p.k) || {}).ten, it.hocVi].filter(Boolean).join(' · ')) + '</span>' +
        (it.desc ? '<span class="zz">' + esc(it.desc) + '</span>' : '') + '</span>' + IC.pchev + '</a>';
    }).join('');
    var fan = n.items.slice(0, 3).map(function (it) { return coverOf(it.id); }).filter(Boolean);
    app.innerHTML = '<div class="page textpage">' +
      '<section class="pt-hero nh-hero"><div class="nh-hero-t"><div class="pt-kicker">' +
      badge(n.items.length + ' huyệt', n.kind === 'tham-khao' ? 'gold' : 'jade') + badge(n.kind === 'tham-khao' ? 'Nhóm tham khảo' : 'Huyệt kinh điển') + '</div>' +
      '<h1>' + esc(n.ten) + '</h1></div>' +
      (fan.length ? '<span class="ng-fan lg">' + fan.map(function (src, i) {
        return '<img class="f' + i + '" src="' + esc(src) + '" alt="" loading="lazy">';
      }).join('') + '</span>' : '') + '</section>' +
      '<div style="height:12px"></div>' +
      secCard(IC.star, 'Giới thiệu', '<p>' + esc(n.note) + '</p>') +
      '<div class="shead"><h2>Danh sách huyệt</h2></div><div class="plist">' + items + '</div></div>';
  }

  function viewSearch(q) {
    setNav('sub', 'Tìm kiếm');
    var res = searchAll(q);
    var groups = {};
    res.forEach(function (r) { (groups[r.e.type] = groups[r.e.type] || []).push(r); });
    var html = '<div class="page textpage"><div class="phead"><h1>Tìm kiếm</h1><p>' + esc(res.length + ' kết quả cho “' + q + '”') + '</p></div>';
    var order = ['huyet', 'trieu-chung', 'benh', 'nhom', 'kinh'];
    order.forEach(function (t) {
      var arr = groups[t]; if (!arr || !arr.length) return;
      html += '<div class="shead"><h2>' + esc(TYPE_LABEL[t]) + '</h2><p>' + arr.length + ' kết quả</p></div>';
      if (t === 'huyet') {
        html += plist(arr.map(function (r) { return r.e.n; }), q);
      } else if (t === 'trieu-chung') {
        html += '<div class="group">' + arr.map(function (r) {
          return '<a class="grow" href="#/trieu-chung/' + esc(r.e.id) + '"><span class="gi">' + esc(r.e.n.so) + '</span><span class="gt"><b>' + esc(r.e.name) + '</b><span>' + esc((r.e.n.biet || []).slice(0, 4).join(' · ')) + (r.al ? ' · khớp “' + esc(r.al) + '”' : '') + '</span></span>' + IC.chev + '</a>';
        }).join('') + '</div>';
      } else if (t === 'benh') {
        html += '<div class="group">' + arr.map(function (r) {
          var b = r.e.n;
          return '<a class="grow" href="#/benh/' + esc(b.id) + '"><span class="gi blue">' + IC.clipboard + '</span><span class="gt"><b>' + esc(b.ten) + '</b><span>' + esc(b.nguon.map(nguonLabel).join(' · ') + ' · ' + b.the.length + ' thể') + '</span></span><span class="gv">' + esc(b.huyet.length) + ' huyệt</span>' + IC.chev + '</a>';
        }).join('') + '</div>';
      } else if (t === 'nhom') {
        html += '<div class="group">' + arr.map(function (r) {
          var n = r.e.n;
          return '<a class="grow" href="#/nhom/' + esc(n.id) + '"><span class="gi violet">' + IC.star + '</span><span class="gt"><b>' + esc(n.ten) + '</b><span>' + esc(n.note) + '</span></span><span class="gv">' + esc(n.items.length) + ' huyệt</span>' + IC.chev + '</a>';
        }).join('') + '</div>';
      } else {
        html += '<div class="tiles">' + arr.map(function (r) { return kinhTile(r.e.n); }).join('') + '</div>';
      }
    });
    if (!res.length) {
      html += '<div class="group" style="margin-top:14px"><div class="gh">Không tìm thấy kết quả</div><div style="padding:4px 14px 14px;font-size:13.5px;color:var(--ink3);line-height:1.6">Thử tên huyệt không dấu (vd: <b>hop coc</b>, <b>tuc tam ly</b>), mã huyệt (vd: <b>LI4</b>, <b>ST36</b>), tên triệu chứng (vd: <b>mat ngu</b>) hoặc tên bệnh (vd: <b>tang huyet ap</b>).</div></div>';
    }
    html += '</div>';
    app.innerHTML = html;
  }

  function notFound(msg) {
    setNav('sub', 'Không tìm thấy');
    app.innerHTML = '<div class="page textpage"><div class="group" style="margin-top:14px"><div class="gh">Không tìm thấy</div><div style="padding:4px 14px 16px;font-size:14px;color:var(--ink3)">' + esc(msg || 'Nội dung không tồn tại.') + '</div></div>' +
      '<div style="margin-top:14px">' + '<a class="chip soft" href="#/">← Về trang chính</a></div></div>';
  }

  // ------------------------------------------------------- bản đồ theo bộ phận
  var REGIONS = window.HUYET_REGIONS || [];
  var KINH_ORD = {};
  KINH.forEach(function (k, i) { KINH_ORD[k.k] = i; });

  var PLATES = window.HUYET_PLATES || [];
  var MOH = window.HUYET_MOH || [];
  var REGION_OF_POINT = {};
  REGIONS.forEach(function (r) { r.pts.forEach(function (c) { REGION_OF_POINT[c] = r.k; }); });

  function regionPlates(k) {
    var out = [];
    for (var i = 0; i < PLATES.length; i++) {
      var pl = PLATES[i];
      if (pl.rg && pl.rg[k]) out.push(pl);
    }
    function hits(kk, pl) {
      var n = 0;
      for (var j = 0; j < pl.h.length; j++) if (REGION_OF_POINT[pl.h[j].c] === kk) n++;
      return n;
    }
    out.sort(function (a, b) {
      return (hits(k, b) - hits(k, a)) || (b.rg[k] - a.rg[k]) || (b.h.length - a.h.length);
    });
    return out;
  }
  function regionThumbImg(k) {
    var pls = regionPlates(k);
    return pls.length ? 'data/img/nricm/' + pls[0].f : '';
  }
  function regionThumb(code) {
    var k = REGION_OF_POINT[code];
    return k ? regionThumbImg(k) : '';
  }
  function mohCharts(k) {
    return MOH.filter(function (c) { return (c.rg || []).indexOf(k) >= 0; });
  }
  function mohFor(code) {
    for (var i = 0; i < MOH.length; i++) {
      for (var j = 0; j < MOH[i].h.length; j++) {
        if (MOH[i].h[j].c === code) return { chart: MOH[i], hot: MOH[i].h[j] };
      }
    }
    return null;
  }
  function hotButtons(list) {
    return list.filter(function (h) { return byId.get(h.c); }).map(function (h) {
      var pp = byId.get(h.c) || {};
      return '<button type="button" class="bphot" data-c="' + esc(h.c) + '" title="' + esc((pp.name || h.c) + ' · ' + h.c) +
        '" aria-label="' + esc(pp.name || h.c) + '" style="left:' + (h.x * 100).toFixed(2) + '%;top:' + (h.y * 100).toFixed(2) +
        '%;width:' + (h.w * 100).toFixed(2) + '%;height:' + (h.h * 100).toFixed(2) + '%"></button>';
    }).join('');
  }
  function hotBox(h) {
    return 'left:' + (h.x * 100).toFixed(2) + '%;top:' + (h.y * 100).toFixed(2) + '%;width:' +
      (h.w * 100).toFixed(2) + '%;height:' + (h.h * 100).toFixed(2) + '%';
  }
  var COVER = window.HUYET_COVERS || {};
  function coverOf(id) { return COVER[id] != null ? 'data/img/cover/' + id + '.jpg' : ''; }
  function coverLum(id) { return COVER[id] == null ? 255 : COVER[id]; }
  function coverFor(p) { return p ? (coverOf(p.id) || ((p.hinh && p.hinh.nricm) || '')) : ''; }
  function pickCover(grp, id, used) {
    var r = rankOf(grp, id);
    var cands = (((r && r.m) || [])).map(function (c) { return byId.get(c); }).filter(Boolean);
    var best = null, bestScore = -1e9;
    cands.forEach(function (p, i) {
      if (!coverOf(p.id)) return;
      var lum = coverLum(p.id);
      var sc = (cands.length - i) * 5 + (lum >= 92 ? 2 : (lum < 55 ? -5 : 0)) + (used && used[p.id] ? -10 : 0);
      if (sc > bestScore) { bestScore = sc; best = p; }
    });
    if (best && used) used[best.id] = 1;
    return best;
  }
  function mainPointOf(grp, id) {
    var r = rankOf(grp, id);
    if (!r || !r.m || !r.m.length) return null;
    return byId.get(r.m[0]) || null;
  }
  function mainNames(grp, id, n) {
    var r = rankOf(grp, id);
    return ((r && r.m) || []).slice(0, n || 3).map(function (c) {
      var p = byId.get(c);
      return p ? p.name : '';
    }).filter(Boolean);
  }
  function hashStr(t) {
    var h = 0;
    for (var i = 0; i < t.length; i++) { h = (h * 31 + t.charCodeAt(i)) % 100003; }
    return h;
  }
  function regionShort(k) {
    var r = regionBy(k);
    return r ? String(r.ten).replace(/\s*\(.*$/, '') : '';
  }
  var COND_REGION = window.HUYET_COND_REGION || { tc: {}, benh: {} };
  function plateFor(grp, id) {
    var fixed = ((COND_REGION[grp] || {})[id]) || '';
    if (fixed) {
      var fch = mohCharts(fixed);
      var hf = hashStr(id);
      if (fch.length) {
        var f = fch[hf % fch.length];
        return { src: f.img, plate: true, reg: fixed,
                 pos: (42 + (hf % 3) * 8) + '% ' + (38 + (hf % 4) * 6) + '%' };
      }
      var fc = regionCoverImg(fixed);
      if (fc) return { src: fc, plate: false, reg: fixed, pos: '50% 42%' };
    }
    var rk = rankOf(grp, id);
    var codes = (rk && rk.m) || [];
    var cnt = {}, best = '', bestN = 0;
    codes.forEach(function (c) {
      var reg = REGION_OF_POINT[c];
      if (!reg) return;
      cnt[reg] = (cnt[reg] || 0) + 1;
      if (cnt[reg] > bestN) { bestN = cnt[reg]; best = reg; }
    });
    if (!best) {
      var p = mainPointOf(grp, id);
      best = p ? (REGION_OF_POINT[p.id] || '') : '';
    }
    var chs = best ? mohCharts(best) : [];
    var h = hashStr(id);
    if (chs.length) {
      var ch = chs[h % chs.length];
      return { src: ch.img, plate: true, reg: best,
               pos: (46 + (h % 4) * 3) + '% ' + (32 + (h % 3) * 9) + '%' };
    }
    var cov = regionCoverImg(best) || coverFor(pickCover(grp, id));
    return { src: cov || '', plate: false, reg: best, pos: '50% 42%' };
  }
  function baseLetter(t) {
    var n = norm(t || '');
    return (n.charAt(0) || '#').toUpperCase();
  }
  function regionCoverImg(k) {
    var cs = mohCharts(k);
    if (cs.length) return cs[0].img;
    var pls = regionPlates(k);
    return pls.length ? 'data/img/nricm/' + pls[0].f : '';
  }
  function regionKinhList(r) {
    var out = [], seen = {};
    r.pts.forEach(function (c) {
      var p = byId.get(c);
      if (!p) return;
      if (!seen[p.k]) {
        seen[p.k] = { k: p.k, ten: (kinhBy.get(p.k) || {}).ten || p.k, n: 0 };
        out.push(seen[p.k]);
      }
      seen[p.k].n++;
    });
    out.sort(function (a, b) {
      var ka = KINH_ORD[a.k] == null ? 99 : KINH_ORD[a.k];
      var kb = KINH_ORD[b.k] == null ? 99 : KINH_ORD[b.k];
      return ka - kb;
    });
    return out;
  }
  function hotCodes(hot) {
    var out = [], seen = {};
    (hot || []).forEach(function (h) {
      if (byId.get(h.c) && !seen[h.c]) { seen[h.c] = 1; out.push(h.c); }
    });
    return out;
  }
  function shortChart(t) {
    return (t || '').replace(/^Huyệt vùng /, '').replace(/^Huyệt /, '');
  }
  function regionBy(k) {
    for (var i = 0; i < REGIONS.length; i++) if (REGIONS[i].k === k) return REGIONS[i];
    return null;
  }
  function regionPoints(r) {
    return r.pts.map(function (c) { return byId.get(c); }).filter(Boolean).sort(function (a, b) {
      var ka = KINH_ORD[a.k] == null ? 99 : KINH_ORD[a.k];
      var kb = KINH_ORD[b.k] == null ? 99 : KINH_ORD[b.k];
      return (ka - kb) || (a.so - b.so);
    });
  }
  function viewBoPhanList() {
    setNav('brand');
    var FRONT = ['dau-mat', 'nguc-bung', 'tay-truoc', 'chan-truoc', 'ban-chan'];
    var BACK = ['dinh-dau', 'lung', 'tay-sau', 'chan-trong'];
    var html = '<div class="page bppage bpidx">' +
      '<header class="bp-hero bpi-head"><div class="bp-hero-t"><span class="bp-kicker">Bản đồ huyệt vị</span>' +
      '<h1>Chọn vùng cơ thể</h1>' +
      '<p>Chín vùng cơ thể theo tranh huyệt vị châm cứu của Bộ Y tế</p></div>' +
      '<div class="bp-facts"><span><b>' + REGIONS.length + '</b>vùng</span><span><b>' + P.length + '</b>huyệt</span>' +
      '<span><b>' + (window.HUYET_MOH ? window.HUYET_MOH.length : 0) + '</b>tranh Bộ Y tế</span></div></header>' +
      '<div class="segwrap"><div class="seg" id="bpSeg">' +
      '<button type="button" class="on" data-f="front">Mặt trước</button>' +
      '<button type="button" data-f="back">Mặt sau</button></div></div>' +
      '<div class="bpigrid" id="bpList"></div></div>';
    app.innerHTML = html;
    var list = document.getElementById('bpList');

    function card(r) {
      var cs = mohCharts(r.k);
      var pls = regionPlates(r.k);
      var cover = regionCoverImg(r.k);
      var names = cs.length ? hotCodes(cs[0].h).slice(0, 3).map(function (c) { return byId.get(c).name; }) : [];
      return '<a class="bpic" href="#/bo-phan/' + esc(r.k) + '">' +
        '<span class="bpic-img">' + (cover ? '<img src="' + esc(cover) + '" alt="" loading="lazy">' : '') +
        '<span class="bpic-tag">' + (cs.length ? cs.length + ' tranh' : 'Atlas') + '</span></span>' +
        '<span class="bpic-body"><b>' + esc(r.ten) + '</b>' +
        '<span class="bpic-sub">' + esc(r.sub) + '</span>' +
        '<span class="bpic-meta">' + r.pts.length + ' huyệt</span>' +
        (names.length ? '<span class="bpic-pts">' + names.map(esc).join(' · ') + ' …</span>' : '') +
        '</span></a>';
    }
    function paint(face) {
      var keys = face === 'back' ? BACK : FRONT;
      list.innerHTML = keys.map(function (k) { var r = regionBy(k); return r ? card(r) : ''; }).join('');
    }
    paint('front');
    app.querySelectorAll('#bpSeg button').forEach(function (b) {
      b.addEventListener('click', function () {
        app.querySelectorAll('#bpSeg button').forEach(function (x) { x.classList.toggle('on', x === b); });
        paint(b.getAttribute('data-f'));
      });
    });
  }

  function bpPanelHtml(p) {
    if (!p) return '';
    var kn = kinhBy.get(p.k) || {};
    return '<div class="bpp-head"><span class="pcode ' + codeClass(p) + '">' + esc(p.code) + '</span>' +
      '<span class="bpp-k">' + esc(kn.ten || '') + '</span></div>' +
      '<h3>' + esc(p.name) + (p.han ? ' <small>' + esc(p.han) + '</small>' : '') + '</h3>' +
      '<div class="bpp-sub">' + esc([p.pinyin, p.vung].filter(Boolean).join(' · ')) + '</div>' +
      '<div class="bpp-row"><b>Vị trí</b><p>' + esc(p.viTri || p.viTriThem || '') + '</p></div>' +
      '<div class="bpp-row"><b>Chủ trị</b><p>' + esc(p.chuTriNgan || (p.chiDinh || []).join(', ')) + '</p></div>' +
      '<a class="bpp-open" href="#/huyet/' + esc(p.id) + '">Mở trang huyệt ' + esc(p.code) + ' →</a>';
  }

  function viewBoPhan(k) {
    var r = regionBy(k);
    if (!r) return notFound('Không có bộ phận "' + k + '"');
    setNav('sub', r.ten);
    var pts = regionPoints(r);
    var pls = regionPlates(k);
    var charts = mohCharts(k);
    var kinhs = regionKinhList(r);

    var items = charts.length
      ? charts.map(function (c) { return { src: c.img, alt: c.ten, hot: c.h, kind: 'moh', name: c.ten }; })
      : pls.map(function (p) { return { src: 'data/img/nricm/' + p.f, alt: 'Ảnh Atlas vùng ' + r.ten, hot: p.h, kind: 'atlas', name: 'Ảnh ' + (pls.indexOf(p) + 1) }; });

    var html = '<div class="page bppage">' +
      '<header class="bp-hero"><div class="bp-hero-t"><span class="bp-kicker">Bản đồ huyệt vị</span>' +
      '<h1>' + esc(r.ten) + '</h1><p>' + esc(r.sub) + '</p></div>' +
      '<div class="bp-facts">' +
      '<span><b>' + pts.length + '</b>huyệt</span>' +
      '<span><b>' + items.length + '</b>' + (charts.length ? 'tranh Bộ Y tế' : 'tranh Atlas') + '</span>' +
      '<span><b>' + kinhs.length + '</b>kinh mạch</span>' +
      '</div></header>' +
      '<div class="bp-tabs">' + REGIONS.map(function (x) {
        return '<a class="bp-tab' + (x.k === r.k ? ' on' : '') + '" href="#/bo-phan/' + esc(x.k) + '">' + esc(x.ten) + '</a>';
      }).join('') + '</div>' +
      '<div class="bp-wrap"><section class="card bp-main">' +
      '<div class="bp-main-h"><div class="bp-switch" id="bpPlates"></div>' +
      '<button type="button" class="bp-zoom" id="bpZoom">Phóng to</button></div>' +
      '<div class="bpmapimg" id="bpMap"></div></section>' +
      '<aside class="card bp-panel" id="bpPanel"></aside></div>';

    if (charts.length && pls.length) {
      html += '<details class="card bp-atlas" id="bpAtlas"><summary>Ảnh Atlas NRICM 2020 (nguồn gốc, chữ Hán) · ' +
        pls.length + ' tấm ảnh</summary><div class="bpmapimg" id="bpAtlasMap"></div></details>';
    }

    html += '<div class="shead"><h2>Huyệt trong vùng</h2><p>' + pts.length + ' huyệt</p></div>' +
      '<div class="bp-kf" id="bpKf"></div><div id="bpPlist"></div>';
    app.innerHTML = html;

    var box = document.getElementById('bpMap');
    var panel = document.getElementById('bpPanel');
    var strip = document.getElementById('bpPlates');
    var zoom = document.getElementById('bpZoom');
    var cur = 0;

    function fitBox(el) {
      var im = el.querySelector('img');
      if (!im || !im.naturalWidth) return;
      var cap = Math.min(window.innerHeight * 0.74, 820);
      var w = Math.min(cap * im.naturalWidth / im.naturalHeight, Math.max(im.naturalWidth, 660));
      var avail = el.parentNode.clientWidth || w;
      el.style.maxWidth = Math.round(Math.min(w, avail)) + 'px';
      el.style.margin = '0 auto';
    }
    function paintMap(el, it) {
      el.innerHTML = '<img src="' + esc(it.src) + '" alt="' + esc(it.alt) + '" draggable="false">' + hotButtons(it.hot);
      var im = el.querySelector('img');
      if (im) { if (im.complete) fitBox(el); else im.addEventListener('load', function () { fitBox(el); }); }
    }
    function topRows() {
      var list = (RANKS.khu || {})[k] || [];
      var rows = list.map(function (x) { return { c: x.c, n: x.n || 0 }; })
        .filter(function (x) { return byId.get(x.c); });
      if (!rows.length) rows = pts.slice(0, 8).map(function (p) { return { c: p.id, n: 0 }; });
      return rows;
    }
    function topHtml() {
      var rows = topRows();
      return '<div class="bp-legend-h"><b>Huyệt trọng tâm</b><i>' + rows.length + '</i></div>' +
        '<div class="bp-tops">' + rows.map(function (x, i) {
          var p = byId.get(x.c);
          return '<button type="button" class="bpt" data-c="' + esc(x.c) + '">' +
            '<span class="bptn">' + (i + 1) + '</span>' +
            '<span class="bptt"><b>' + esc(p.name) + '</b><span>' + esc(p.code) +
            (x.n ? ' · ' + x.n + ' chứng' : '') + '</span></span>' + IC.pchev + '</button>';
        }).join('') + '</div>' +
        '<div class="bp-toph">Số chứng – bệnh mà huyệt này là chủ huyệt, cộng vai trò kinh điển.</div>';
    }
    function markSel(code) {
      Array.prototype.forEach.call(document.querySelectorAll('#bpMap .bphot.sel, #bpAtlasMap .bphot.sel'), function (b) {
        b.classList.remove('sel');
      });
      if (code) {
        Array.prototype.forEach.call(document.querySelectorAll('.bphot[data-c="' + code + '"]'), function (b) {
          if (b.closest('#bpMap') || b.closest('#bpAtlasMap')) b.classList.add('sel');
        });
      }
      Array.prototype.forEach.call(panel.querySelectorAll('.bpt'), function (b) {
        b.classList.toggle('on', b.getAttribute('data-c') === code);
      });
    }
    function paint(i) {
      cur = i;
      var it = items[i];
      if (!it) return;
      paintMap(box, it);
      panel.innerHTML = topHtml();
      if (strip) Array.prototype.forEach.call(strip.children, function (b, j) { b.classList.toggle('on', j === i); });
    }
    function showChip(code) {
      markSel(code);
      var p = byId.get(code);
      if (!p) return;
      if (window.matchMedia('(max-width: 899px)').matches) { openBpSheet(p); return; }
      panel.innerHTML = '<button type="button" class="bp-back" id="bpBack">Danh sách huyệt</button>' + bpPanelHtml(p);
      var back = document.getElementById('bpBack');
      if (back) back.addEventListener('click', function () { panel.innerHTML = topHtml(); markSel(null); });
    }

    if (strip) {
      if (items.length === 1) {
        var only = items[0];
        strip.classList.add('one');
        strip.innerHTML = '<span class="bps on static">' + esc(shortChart(only.name)) +
          '<i>' + hotCodes(only.hot).length + '</i></span>';
      } else {
        strip.innerHTML = items.map(function (it, i) {
          var n = hotCodes(it.hot).length;
          return '<button type="button" class="bps' + (i === 0 ? ' on' : '') + '" data-i="' + i + '" title="' + esc(it.alt) + '">' +
            esc(shortChart(it.name)) + (n ? '<i>' + n + '</i>' : '') + '</button>';
        }).join('');
        strip.addEventListener('click', function (ev) {
          var b = ev.target.closest ? ev.target.closest('.bps') : null;
          if (b) paint(+b.getAttribute('data-i'));
        });
      }
    }
    paint(0);

    function bindMap(el) {
      if (!el) return;
      el.addEventListener('click', function (ev) {
        var b = ev.target.closest ? ev.target.closest('.bphot') : null;
        if (b) { ev.preventDefault(); showChip(b.getAttribute('data-c')); }
      });
    }
    bindMap(box);
    panel.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('.bpt') : null;
      if (b) { ev.preventDefault(); showChip(b.getAttribute('data-c')); }
    });

    // --- anh Atlas goc (thu gon)
    var atlas = document.getElementById('bpAtlas');
    if (atlas) {
      var amap = document.getElementById('bpAtlasMap');
      bindMap(amap);
      var aswitch = null;
      if (pls.length > 1) {
        aswitch = document.createElement('div');
        aswitch.className = 'bp-switch sm';
        aswitch.innerHTML = pls.map(function (p, i) {
          return '<button type="button" class="bps' + (i === 0 ? ' on' : '') + '" data-i="' + i + '" title="' + esc(p.rg[k] + ' huyệt vùng này') + '">' +
            'Ảnh ' + (i + 1) + '<i>' + p.rg[k] + '</i></button>';
        }).join('');
        amap.parentNode.insertBefore(aswitch, amap);
      }
      var paintPlate = function (i) {
        var p = pls[i];
        if (!p) return;
        paintMap(amap, { src: 'data/img/nricm/' + p.f, alt: 'Ảnh Atlas vùng ' + r.ten, hot: p.h, kind: 'atlas' });
        if (aswitch) Array.prototype.forEach.call(aswitch.children, function (b, j) { b.classList.toggle('on', j === i); });
      };
      if (aswitch) {
        aswitch.addEventListener('click', function (ev) {
          var b = ev.target.closest ? ev.target.closest('.bps') : null;
          if (b) paintPlate(+b.getAttribute('data-i'));
        });
      }
      paintPlate(0);
    }

    // --- loc theo kinh + danh sach huyet
    var kf = document.getElementById('bpKf');
    var plistEl = document.getElementById('bpPlist');
    var curK = '';
    function paintList() {
      var list = curK ? pts.filter(function (p) { return p.k === curK; }) : pts;
      plistEl.innerHTML = plist(list, '');
      Array.prototype.forEach.call(kf.children, function (b) {
        b.classList.toggle('on', (b.getAttribute('data-k') || '') === curK);
      });
    }
    if (kinhs.length > 1) {
      kf.innerHTML = '<button type="button" class="bpk on" data-k="">Tất cả<i>' + pts.length + '</i></button>' +
        kinhs.map(function (x) {
          return '<button type="button" class="bpk" data-k="' + esc(x.k) + '">' + esc(x.ten.replace(/^Kinh /, '')) + '<i>' + x.n + '</i></button>';
        }).join('');
      kf.addEventListener('click', function (ev) {
        var b = ev.target.closest ? ev.target.closest('.bpk') : null;
        if (!b) return;
        curK = b.getAttribute('data-k') || '';
        paintList();
      });
    }
    paintList();

    var tabOn = document.querySelector('.bp-tabs .bp-tab.on');
    if (tabOn && tabOn.scrollIntoView) {
      try { tabOn.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' }); } catch (e) {}
    }
    if (zoom) zoom.addEventListener('click', function () {
      var img = box.querySelector('img');
      if (img) openLB(img.getAttribute('src'), img.alt, img.alt);
    });
  }

  // --- sheet chi tiet huyet (mobile)
  var bpSheet = null;
  function ensureBpSheet() {
    if (bpSheet) return bpSheet;
    bpSheet = document.createElement('div');
    bpSheet.className = 'bpsheet';
    bpSheet.id = 'bpSheet';
    bpSheet.hidden = true;
    bpSheet.innerHTML = '<div class="bpsheet-bg" data-x="1"></div><div class="bpsheet-in" role="dialog" aria-modal="true" aria-label="Chi tiết huyệt">' +
      '<span class="bpsheet-grip"></span>' +
      '<button type="button" class="bpsheet-x" id="bpSheetX" aria-label="Đóng">×</button>' +
      '<div id="bpSheetBody"></div></div>';
    document.body.appendChild(bpSheet);
    bpSheet.addEventListener('click', function (ev) {
      if (ev.target.getAttribute('data-x') === '1' || ev.target.id === 'bpSheetX') closeBpSheet();
    });
    return bpSheet;
  }
  function openBpSheet(p) {
    var el = ensureBpSheet();
    var body = el.querySelector('#bpSheetBody');
    body.innerHTML = '<div class="bpsheet-inner">' + bpPanelHtml(p) + '</div>';
    el.hidden = false;
    document.body.classList.add('bpsheet-open');
    body.scrollTop = 0;
  }
  function closeBpSheet() {
    if (!bpSheet) return;
    bpSheet.hidden = true;
    document.body.classList.remove('bpsheet-open');
  }

  // ------------------------------------------------------- video thay day benh
  var TEACH = window.HUYET_TEACHERS || { teachers: [], topics: [], videos: [] };
  var V_BY = {};
  TEACH.teachers.forEach(function (t) { V_BY[t.k] = t; });
  var V_TOPIC = {};
  TEACH.topics.forEach(function (t) { V_TOPIC[t.k] = t; });

  // ------------------------------------ thư viện riêng: Nghê Hải Hạ (Nội Kinh)
  var NEQ = window.HUYET_NEQ || { lectures: [], tc: {}, benh: {}, meta: {} };
  // ---- gop ban day du 78 tap (Co Y Ky): cung ban cat, thuyet minh tieng Viet
  (function mergePlus() {
    var P = (window.HUYET_NEQ_PLUS || {}).coyky;
    if (!P || !P.items || !P.items.length) return;
    NEQ.meta = NEQ.meta || {};
    NEQ.meta.full = P.items.length;
    NEQ.meta.fullChannel = P.channel || 'Cổ Y Ký';
    NEQ.meta.fullPlaylist = P.playlist || '';
    var by = {};
    NEQ.lectures.forEach(function (L) { by[L.n] = L; });
    P.items.forEach(function (c) {
      var L = by[c.n];
      if (L) { L.alt = c.id; L.altLen = c.len; return; }
      var nn = c.n < 10 ? '0' + c.n : '' + c.n;
      NEQ.lectures.push({
        n: c.n, id: c.id, title: 'Hoàng Đế Nội Kinh – Bài ' + nn,
        chapters: [], dur: c.dur || 0, len: c.len || '', tags: [],
        src: 'coyky', channel: NEQ.meta.fullChannel
      });
    });
    NEQ.lectures.sort(function (a, b) { return a.n - b.n; });
  })();
  var N_BY = {};
  NEQ.lectures.forEach(function (L) { N_BY[L.n] = L; });
  var NS = { q: '', open: {}, topic: '' };
  var DTERM = window.HUYET_DTERM || { map: {}, cancer: [] };

  function nTime(sec) {
    sec = Math.max(0, +sec || 0);
    var m = Math.floor(sec / 60), x = sec % 60;
    return m + ':' + (x < 10 ? '0' : '') + x;
  }
  function nPlay(L, sec) {
    if (!L) return;
    openVideo(L.id, 'TẬP ' + L.n + '/' + (NEQ.meta.total || 78) + ' · ' + L.title, sec || 0);
  }
  function wordHit(hay, q) {
    var esc2 = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp('(^|[^a-z0-9])' + esc2 + '([^a-z0-9]|$)').test(hay);
  }
  function nPhraseHits(phrase) {
    var q = vfold(phrase || '').trim();
    if (q.length < 3) return [];
    var rows = [];
    NEQ.lectures.forEach(function (L) {
      var tb = vfold(L.title);
      (L.chapters || []).forEach(function (c) {
        if (wordHit(vfold(c.t), q)) rows.push({ L: L, c: c, sc: q.length + 40 });
      });
      if (wordHit(tb, q)) rows.push({ L: L, c: null, sc: q.length + 20 });
    });
    return rows;
  }
  function nGroup(rows, limit) {
    var by = {};
    rows.forEach(function (r) {
      var g = by[r.L.n] || (by[r.L.n] = { L: r.L, hits: [], sc: 0 });
      g.sc += r.sc;
      if (r.c && !g.hits.some(function (x) { return x.s === r.c.s; })) g.hits.push(r.c);
    });
    var out = Object.keys(by).map(function (k) { return by[k]; });
    out.forEach(function (g) { g.hits.sort(function (a, b) { return (a.s || 0) - (b.s || 0); }); });
    out.sort(function (a, b) { return b.hits.length - a.hits.length || b.sc - a.sc || a.L.n - b.L.n; });
    return out.slice(0, limit || 20);
  }
  var NTOPICS = {
    cancer: { label: 'Ung bướu · u nang · ung thư', terms: DTERM.cancer, tops: ['ung thu', 'u xo'],
      kw: ['ung thu', 'buou', 'u nang', 'khoi u', 'nhung nham', 'u xo', 'hach'] },
    uxo: { label: 'U xơ · nang phụ khoa', terms: ['trung ha', 'thach ha', 'sung nhim', 'nham mach', 'am dinh'],
      tops: ['u xo'], kw: ['u xo', 'nang', 'tu cung', 'buong trung', 'phu khoa'] },
    giap: { label: 'Tuyến giáp · anh lựu', terms: ['anh luu'], tops: ['tuyen giap'],
      kw: ['buou co', 'tuyen giap', 'giap', 'buou'] },
    tyvi: { label: 'Dạ dày · tỳ vị', terms: ['vi quang', 'ty vi', 'au thuc', 'vi nghich'], tops: ['da day'],
      kw: ['bao tu', 'da day', 'tua bao tu', 'viem loet'] },
    phe: { label: 'Phế · ho hen suyễn', terms: ['khai', 'suyen', 'phe', 'khi nghich'], tops: ['ho – hen'],
      kw: ['ho', 'hen', 'suyen', 'phoi', 'kho tho'] }
  };
  function nTopicVideos(key) {
    var cfg = NTOPICS[key];
    if (!cfg) return [];
    var keys = [];
    (TEACH.topics || []).forEach(function (t) {
      var n = vfold((t && t.ten) || '');
      cfg.tops.forEach(function (want) { if (n.indexOf(vfold(want)) >= 0 && keys.indexOf(t.k) < 0) keys.push(t.k); });
    });
    var kws = (cfg.kw || []).map(vfold);
    var out = (TEACH.videos || []).filter(function (v) {
      return (v.tp || []).some(function (k) { return keys.indexOf(k) >= 0; });
    });
    out.forEach(function (v) {
      var pos = 99;
      (v.tp || []).forEach(function (k, i) { if (keys.indexOf(k) >= 0 && i < pos) pos = i; });
      var tb = vfold(v.t);
      var th = 0;
      kws.forEach(function (w) { if (w.length >= 3 && wordHit(tb, w)) th = 1; });
      v._s = th * 120 - pos * 14 - (v.tp || []).length * 4 + Math.min(9, Math.log(1 + (v.views || 0)) / 2.2);
    });
    out.sort(function (a, b) { return b._s - a._s; });
    return out.slice(0, 12);
  }
  function nTopicHtml(key) {
    var cfg = NTOPICS[key];
    if (!cfg) return '';
    var rows = [];
    (cfg.terms || []).forEach(function (t) { rows = rows.concat(nPhraseHits(t)); });
    var grp = nGroup(rows, 12);
    var vids = nTopicVideos(key);
    var html = '<div class="ntopich"><b>' + esc(cfg.label) + '</b><span>' + grp.length + ' bài giảng Nội kinh · ' +
      vids.length + ' video của 2 thầy</span><button type="button" class="ntopicx" data-ntopic="">Xoá lọc</button></div>';
    html += '<div class="ntsec"><h3>Nghê Hải Hạ · Hoàng Đế Nội Kinh</h3>';
    html += grp.length ? grp.map(function (h) { return nqResHtml(h); }).join('') :
      '<p class="ntnone">Mục lục 44 tập hiện có chưa nhắc tới nhóm bệnh này. Nội kinh bàn khối u bằng thuật ngữ cổ ' +
      '(nham, trưng hà, tích tụ, thạch hà…) ở các thiên Phúc Trung Luận, Kỳ Bệnh Luận, Thủy Trướng, Ung Nhọt — ' +
      'những thiên này nằm trong các tập 45–78 mà kênh chưa đăng.</p>';
    html += '</div>';
    if (vids.length) {
      html += '<div class="ntsec"><h3>Thầy Lý Phước Lộc · Thầy Đỗ Đức Ngọc</h3><div class="vids ntg">' +
        vids.map(function (v) {
          return '<button type="button" class="vcard vid" data-vid="' + esc(v.id) + '" data-vt="' + esc(v.t) + '">' +
            '<span class="vthumb"><img src="https://i.ytimg.com/vi/' + esc(v.id) + '/mqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer">' +
            '<span class="vplay">' + IC.play + '</span>' + (v.len ? '<span class="vlen">' + esc(v.len) + '</span>' : '') + '</span>' +
            '<span class="vmeta"><b>' + esc(v.t) + '</b><i>' + esc([vTeacher(v), v.len, v.views ? fmtViews(v.views) : ''].filter(Boolean).join(' · ')) + '</i></span>' +
            '</button>';
        }).join('') + '</div></div>';
    }
    return html;
  }
  function nSearch(q) {
    var toks = vfold(q).split(' ').filter(Boolean);
    if (!toks.length) return [];
    var out = [];
    NEQ.lectures.forEach(function (L) {
      var hits = [], tagHit = false;
      var tb = vfold(L.title);
      var titleHit = toks.every(function (t) { return tb.indexOf(t) >= 0; });
      (L.chapters || []).forEach(function (c) {
        var cb = vfold(c.t);
        if (toks.every(function (t) { return cb.indexOf(t) >= 0; })) hits.push(c);
      });
      if (!hits.length && !titleHit) {
        var gb = vfold((L.tags || []).join(' '));
        tagHit = toks.every(function (t) { return gb.indexOf(t) >= 0; });
      }
      if (hits.length || titleHit || tagHit) {
        out.push({ L: L, hits: hits.slice(0, 5), n: hits.length * 2 + (titleHit ? 4 : 0) + (tagHit ? 1 : 0) });
      }
    });
    out.sort(function (a, b) { return b.n - a.n || a.L.n - b.L.n; });
    return out;
  }
  var TAG_JUNK = /^(thaynghehaiha|nihaixia|tinhcongyhct|baigianghoangdenoikinh|yohoccotruyen|yhoccotruyen|y học cổ truyền|dongy|trungy)$/i;
  function tagLabel(t) {
    if (!t || TAG_JUNK.test(t)) return '';
    return t.replace(/([a-zà-ỹ])([A-ZÀ-Ỹ])/g, '$1 $2');
  }
  function chapterRow(L, c) {
    return '<button type="button" class="neqch" data-neq-ch="' + L.n + '" data-s="' + (c.s || 0) + '">' +
      '<i>' + nTime(c.s) + '</i><span>' + esc(c.t) + '</span></button>';
  }
  function chapterList(L) {
    if (!L.chapters.length) {
      var q = encodeURIComponent('Nghê Hải Hạ ' + L.title);
      var msg = L.src === 'coyky'
        ? 'Tập này lấy từ bản đầy đủ 78 tập của kênh ' + esc(NEQ.meta.fullChannel || 'Cổ Y Ký') + ' (cùng bản cắt, thuyết minh tiếng Việt) — kênh không đăng mục lục.'
        : 'Kênh chưa đăng mục lục cho tập này (phần mô tả chỉ có lời giới thiệu chung).';
      return '<p class="nq-none">' + msg + '</p>' +
        '<div class="nq-foot"><button type="button" class="nq-cta" data-neq-play="' + L.n + '">Xem bài giảng</button>' +
        (L.src === 'coyky' ? '' : '<a class="nq-alt" href="https://www.youtube.com/results?search_query=' + q + '" target="_blank" rel="noopener">Tìm bản có mục lục</a>') + '</div>';
    }
    return '<div class="nq-tl">' + L.chapters.map(function (c) { return chapterRow(L, c); }).join('') + '</div>' +
      '<div class="nq-foot"><button type="button" class="nq-cta" data-neq-play="' + L.n + '">Xem từ đầu</button>' +
      '<span class="nq-hint">Chạm một mốc thời gian để mở đúng đoạn</span></div>';
  }
  function neqCard(L) {
    var open = !!NS.open[L.n];
    var ch = L.chapters.length;
    return '<article class="nq' + (open ? ' is-open' : '') + '">' +
      '<button type="button" class="nq-top" data-neq-open="' + L.n + '">' +
      '<span class="nq-cover">' +
      '<img src="https://i.ytimg.com/vi/' + esc(L.id) + '/hqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer">' +
      '<span class="nq-shade"></span>' +
      (L.len ? '<span class="nq-len">' + esc(L.len) + '</span>' : '') +
      '<span class="nq-play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.6 7.4v9.2l7.6-4.6z" fill="currentColor"/></svg></span>' +
      '</span>' +
      '<span class="nq-body"><b>' + esc(L.title) + '</b>' +
      '<span class="nq-meta"><b>TẬP ' + L.n + '</b><i>·</i>' +
      (ch ? ch + ' mục lục' : 'chưa có mục lục') +
      (L.src === 'coyky' ? '<i>·</i>' + esc(NEQ.meta.fullChannel || 'Cổ Y Ký') : '') +
      '</span></span>' +
      '<span class="nq-chev">' + IC.chev + '</span>' +
      '</button>' +
      (open ? '<div class="nq-ch">' + chapterList(L) + '</div>' : '') +
      '</article>';
  }
  function neqToggle(card, n) {
    var L = N_BY[n];
    if (!L || !card) return;
    var box = card.querySelector('.nq-ch');
    if (box) {
      box.parentNode.removeChild(box);
      card.classList.remove('is-open');
      NS.open[n] = false;
      return;
    }
    var d = document.createElement('div');
    d.className = 'nq-ch';
    d.innerHTML = chapterList(L);
    card.appendChild(d);
    card.classList.add('is-open');
    NS.open[n] = true;
  }
  function nqResHtml(h) {
    var L = h.L;
    return '<div class="nqres">' +
      '<button type="button" class="nqres-h" data-neq-open="' + L.n + '">' +
      '<span class="nqres-ep">TẬP ' + L.n + '</span><span class="nqres-t">' + esc(L.title) + '</span>' +
      '<span class="nqres-n">' + h.hits.length + '/' + L.chapters.length + '</span></button>' +
      '<div class="nq-tl">' + (h.hits.length ? h.hits.map(function (c) { return chapterRow(L, c); }).join('') :
        '<p class="nq-none">Khớp ở tiêu đề bài giảng.</p>') + '</div></div>';
  }
  function paintNeq() {
    var list = document.getElementById('nList');
    var res = document.getElementById('nRes');
    var cnt = document.getElementById('nCount');
    if (!list) return;
    var q = NS.q.trim();
    if (!q && NS.topic) {
      list.hidden = true;
      if (res) {
        res.hidden = false;
        res.innerHTML = nTopicHtml(NS.topic);
        var cfg = NTOPICS[NS.topic] || {};
        if (cnt) cnt.textContent = (cfg.label || 'Chủ đề');
      }
      return;
    }
    if (!q) {
      if (res) { res.hidden = true; res.innerHTML = ''; }
      NS.topic = '';
      list.hidden = false;
      list.innerHTML = NEQ.lectures.map(neqCard).join('');
      if (cnt) cnt.textContent = NEQ.lectures.length + ' tập đã đăng';
      return;
    }
    var hits = nSearch(q);
    list.hidden = true;
    if (res) {
      res.hidden = false;
      res.innerHTML = hits.length ? hits.slice(0, 20).map(nqResHtml).join('') : '<div class="vempty"><b>Không thấy mục lục nào khớp “' + esc(q) + '”</b>' +
        '<span>Thử từ khoá khác: hàn nhiệt, mạch tượng, ngược, tý chứng, ngũ tạng…</span></div>';
      if (cnt) cnt.textContent = hits.length + ' bài giảng khớp';
    }
  }
  function neqHero() {
    var m = NEQ.meta || {};
    var ch = NEQ.lectures.reduce(function (a, L) { return a + L.chapters.length; }, 0);
    var withCh = NEQ.lectures.filter(function (L) { return L.chapters.length > 0; }).length;
    var mins = Math.round(NEQ.lectures.reduce(function (a, L) { return a + (L.dur || 0); }, 0) / 60);
    return '<section class="neqhero">' +
      '<div class="nh-k"><span class="nh-dot"></span>Thư viện riêng · Hoàng Đế Nội Kinh</div>' +
      '<h1>Nghê Hải Hạ <em>倪海厦</em></h1>' +
      '<p class="nh-sub">Bộ bài giảng Nội Kinh của thầy, bản Vietsub của kênh ' + esc(m.channel || 'Tịnh Công YHCT') +
      ' — tách riêng khỏi thư viện chung, tìm được theo mục lục bài giảng.</p>' +
      '<div class="nh-stats"><span><b>' + NEQ.lectures.length + '</b>/' + (m.total || 78) + ' tập</span>' +
      '<span><b>' + withCh + '</b> tập có mục lục · ' + ch + ' mốc giờ</span>' +
      '<span><b>' + mins + '</b> phút</span></div>' +
      (NEQ.meta.fullPlaylist ? '<a class="nh-more" href="' + esc(NEQ.meta.fullPlaylist) + '" target="_blank" rel="noopener">Playlist đầy đủ 78 tập · ' + esc(NEQ.meta.fullChannel || 'Cổ Y Ký') + '…</a>' : '') +
      '<div class="vsearch nsearch">' +
      '<svg class="vs-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="m20 20-3.6-3.6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
      '<input id="nq" type="search" autocomplete="off" spellcheck="false" placeholder="Tìm trong mục lục: đau đầu, hàn nhiệt, mạch tượng, ngũ tạng…" aria-label="Tìm trong bài giảng" value="' + esc(NS.q) + '">' +
      '<button type="button" class="vs-go" id="nqGo" aria-label="Tìm"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
      '</div>' +
      '<div class="ntopics"><span>Nhóm bệnh:</span>' +
      [['cancer', 'Ung bướu · u nang'], ['uxo', 'U xơ – phụ khoa'], ['giap', 'Tuyến giáp'], ['tyvi', 'Dạ dày · tỳ vị'], ['phe', 'Phế · ho hen']].map(function (x) {
        return '<button type="button" class="ntopicp" data-ntopic="' + x[0] + '">' + esc(x[1]) + '</button>';
      }).join('') +
      '</div></section>';
  }
  function viewNeq(arg) {
    setNav('brand');
    var openN = +arg;
    if (openN && N_BY[openN]) NS.open[openN] = true;
    app.innerHTML = '<div class="page videopage neqpage">' + neqHero() +
      '<div class="vbar nbar"><span id="nCount"></span>' +
      '<a class="nback" href="#/video">Thư viện chung</a></div>' +
      '<div class="nres" id="nRes" hidden></div>' +
      '<div class="nqgrid" id="nList"></div></div>';
    paintNeq();
    var q = document.getElementById('nq');
    if (q) {
      var tmr = 0;
      q.addEventListener('input', function () {
        clearTimeout(tmr);
        tmr = setTimeout(function () { NS.q = q.value; paintNeq(); }, 140);
      });
      q.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape') { q.value = ''; NS.q = ''; paintNeq(); q.blur(); }
      });
      if (NS.q) q.focus();
    }
  }
  function neqBand() {
    if (!NEQ.lectures.length) return '';
    var ch = NEQ.lectures.reduce(function (a, L) { return a + L.chapters.length; }, 0);
    return '<a class="neqband" href="#/video/neq">' +
      '<span class="nb-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M4 5.4c2.6-1 5.4-1 8 .6 2.6-1.6 5.4-1.6 8-.6v12.6c-2.6-1-5.4-1-8 .6-2.6-1.6-5.4-1.6-8-.6z"/><path d="M12 6v13"/></svg></span>' +
      '<span class="nb-t"><i>Thư viện riêng · Nội kinh</i><b>Nghê Hải Hạ — Hoàng Đế Nội Kinh</b>' +
      '<span>' + NEQ.lectures.length + '/' + (NEQ.meta.total || 78) + ' tập · ' + ch + ' mục lục có mốc thời gian · Vietsub</span></span>' +
      '<span class="nb-go">Mở thư viện' + IC.chev + '</span></a>';
  }
  var ALLOW1 = { nham: 1, suyen: 1, nac: 1, sot: 1, buou: 1, ho: 1 };
  var GENERIC = { 'ty vi': 1, 'can': 1, 'phe': 1, 'than': 1, 'kinh': 1, 'huyet': 1, 'vi': 1, 'ty': 1, 'tam': 1, 'khai': 1, 'khi': 1, 'can dam': 1, 'than khi': 1, 'kinh can': 1 };
  var NEG = {
    'dau dau': 'goi|khuyu|co|tay|chan|lung|vai|gay|mat|rang|bung|hong',
    'dau bung': 'kinh',
    'dau co': 'tay|chan|khuyu'
  };
  function syl(p) { return p ? p.split(' ').length : 0; }
  function phrasesOf(id, ten, aliases) {
    var out = [], seen = {};
    function add(x, src) {
      var p = vfold(x || '').replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
      if (!p || p.length < 3 || seen[p]) return;
      var n = syl(p);
      if (n < 2 && !ALLOW1[p]) return;
      seen[p] = 1;
      out.push({ p: p, w: n, src: src });
    }
    String(ten || '').split(/[,;/]/).forEach(function (x, i) { add(x, i === 0 ? 'main' : 'ten'); });
    (aliases || []).forEach(function (x) { add(x, 'alias'); });
    ((DTERM.map || {})[id] || []).forEach(function (x) { add(x, 'cls'); });
    ((DTERM.video || {})[id] || []).forEach(function (x) { add(x, 'vid'); });
    ((DTERM.skip || {})[id] || []).forEach(function (x) {
      var p = vfold(x || '').trim();
      out = out.filter(function (o) { return o.p !== p; });
    });
    out.sort(function (a, b) { return b.w - a.w; });
    return out;
  }
  function negHit(hay, p) {
    var n = NEG[p];
    if (!n) return false;
    var e = p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp('(^|[^a-z0-9])' + e + '\\s+(?:' + n + ')([^a-z0-9]|$)').test(hay);
  }
  function scoreText(text, phrases) {
    var hay = vfold(text || '');
    var best = null;
    phrases.forEach(function (ph) {
      if (!wordHit(hay, ph.p)) return;
      if (negHit(hay, ph.p)) return;
      var sc = 16 + (ph.w - 1) * 12 + (ph.src === 'main' ? 18 : ph.src === 'ten' ? 8 : ph.src === 'alias' || ph.src === 'vid' ? 5 : 0);
      if (!best || sc > best.sc) best = { sc: sc, why: ph.p };
    });
    return best;
  }
  function relWhy(id) {
    var t = (window.HUYET_TRIEU_CHUNG || []).filter(function (x) { return x.id === id; })[0] ||
      (window.HUYET_BENH || []).filter(function (x) { return x.id === id; })[0];
    if (!t) return [];
    var phrases = phrasesOf(id, t.ten, t.biet || []);
    var out = [];
    TEACH.videos.forEach(function (v) {
      var bb = scoreText(v.t, phrases);
      if (bb) out.push({ t: v.t.slice(0, 60), why: bb.why, sc: bb.sc });
    });
    return out.slice(0, 12);
  }
  window.__rel = { why: relWhy, phrases: phrasesOf };
  window.__search = function (q) {
    return searchAll(q).slice(0, 8).map(function (r) {
      return { type: r.e.type, id: r.e.id, name: r.e.name, score: Math.round(r.score), al: r.al || null };
    });
  };
  function teacherVideoHits(ten, aliases, id) {
    var phrases = phrasesOf(id, ten, aliases);
    if (!phrases.length) return [];
    var out = [];
    TEACH.videos.forEach(function (v) {
      var t = vfold(v.t);
      var b = scoreText(t, phrases);
      if (!b) return;
      var at = t.indexOf(b.why);
      var commasAll = (v.t.match(/[,;\u2013|-]/g) || []).length;
      if (commasAll > 4 && at > 30) return;   // tieu de liet ke nhieu benh, tu khoa nam sau
      if (at > 40 && t.length > 60) return;    // tieu de dai, tu khoa nam sau nua -> nhieu kha nang liet ke
      if (ALLOW1[b.why]) {
        var commas0 = (v.t.match(/[,;\u2013|-]/g) || []).length;
        if (at > 30 || commas0 > 4) return;
      }
      var sc = b.sc - Math.min(18, Math.max(0, Math.floor(at / 12)) * 3) -
        Math.min(10, Math.floor(t.length / 30) * 2) -
        Math.min(9, ((v.t.match(/[,;\u2013|-]/g) || []).length) * 2) -
        Math.min(6, Math.max(0, ((v.tp || []).length) - 3) * 2) -
        (/ai phan tich|phe binh/.test(t) ? 6 : 0);
      out.push({ v: v, s: sc });
    });
    out.sort(function (a, b) { return b.s - a.s; });
    var seen = {};
    return out.filter(function (x) { return x.s >= 14; })
      .map(function (x) { return x.v; })
      .filter(function (v) { if (seen[v.id]) return false; seen[v.id] = 1; return true; })
      .slice(0, 4);
  }
  function lecturePanel(grp, id, ten, aliases) {
    var phrases = phrasesOf(id, ten, aliases);
    var mapped = (NEQ[grp] || {})[id] || [];
    var rows = [], seenKey = {};
    function push(r) {
      var k = r.L.n + '|' + (r.c ? r.c.s : 't');
      if (seenKey[k]) return;
      seenKey[k] = 1;
      rows.push(r);
    }
    if (phrases.length) {
      // cum tu cang pho bien trong kho thi cang it gia tri phan biet
      var df = {};
      phrases.forEach(function (ph) {
        var n = 0;
        NEQ.lectures.forEach(function (L) {
          (L.chapters || []).forEach(function (c) { if (wordHit(vfold(c.t), ph.p)) n++; });
        });
        df[ph.p] = n;
      });
      function penal(b) { return b.sc - Math.min(26, Math.max(0, (df[b.why] || 0) - 6) * 2); }
      NEQ.lectures.forEach(function (L) {
        var any = false;
        (L.chapters || []).forEach(function (c) {
          var b = scoreText(c.t, phrases);
          if (!b) return;
          any = true;
          if (!GENERIC[b.why]) push({ L: L, c: c, sc: penal(b), why: b.why });
        });
        if (!any) {
          var bt = scoreText(L.title, phrases);
          if (bt && !GENERIC[bt.why]) push({ L: L, c: null, sc: penal(bt) - 4, why: bt.why });
        }
      });
    }
    // muc da gan tay cho dung chung benh luon dung dau
    mapped.forEach(function (m) {
      var L = N_BY[m.n];
      if (L) push({ L: L, c: { s: m.s || 0, t: m.l }, sc: 999, why: '' });
    });
    rows = rows.filter(function (r) { return r.sc >= 12; });   // duoi nguong = cum tu qua pho bien
    rows.sort(function (a, b) {
      return b.sc - a.sc || a.L.n - b.L.n || (((a.c && a.c.s) || 0) - ((b.c && b.c.s) || 0));
    });
    // moi cum tu chi giu toi da 2 muc de danh cho nhieu khia canh khac nhau
    var whyN = {}, keep = [];
    rows.forEach(function (r) {
      var k = r.why || '_';
      whyN[k] = (whyN[k] || 0) + 1;
      if (whyN[k] <= 2) keep.push(r);
    });
    rows = keep.slice(0, 6);
    var vids = teacherVideoHits(ten, aliases, id);
    if (!rows.length && !vids.length) return '';
    var inner = '';
    if (rows.length) {
      inner += '<div class="duo-sub">Ngh\u00ea H\u1ea3i H\u1ea1 \u00b7 Ho\u00e0ng \u0110\u1ebf N\u1ed9i Kinh</div><div class="neqchips">' +
        rows.map(function (r) {
          var s0 = r.c ? (r.c.s || 0) : 0;
          return '<button type="button" class="neqchip" data-neq-ch="' + r.L.n + '" data-s="' + s0 + '">' +
            '<b>T' + r.L.n + '</b><span>' + esc(r.c ? r.c.t : r.L.title) + (s0 ? ' \u00b7 ' + nTime(s0) : '') +
            (r.why ? '<em>\u00b7 ' + esc(r.why) + '</em>' : '') + '</span></button>';
        }).join('') + '</div>';
    }
    if (vids.length) {
      inner += '<div class="duo-sub">Th\u1ea7y L\u00fd Ph\u01b0\u1edbc L\u1ed9c \u00b7 Th\u1ea7y \u0110\u1ed7 \u0110\u1ee9c Ng\u1ecdc</div><div class="duo-vids">' +
        vids.map(function (v) {
          return '<button type="button" class="duo-vid vid" data-vid="' + esc(v.id) + '" data-vt="' + esc(v.t) + '">' +
            '<span class="dv-th"><img src="https://i.ytimg.com/vi/' + esc(v.id) + '/mqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer"></span>' +
            '<span class="dv-t"><b>' + esc(v.t) + '</b><i>' + esc([vTeacher(v), v.len].filter(Boolean).join(' \u00b7 ')) + '</i></span>' +
            '</button>';
        }).join('') + '</div>';
    }
    return '<section class="card duo-b"><div class="card-h"><span class="card-ic">' + IC.play + '</span>' +
      '<h2>B\u00e0i gi\u1ea3ng li\u00ean quan</h2></div>' + inner +
      '<p class="neqnote">Ch\u1ec9 hi\u1ec7n m\u1ee5c kh\u1edbp \u0111\u00fang c\u1ee5m t\u1eeb b\u1ec7nh (t\u1eeb 2 \u00e2m ti\u1ebft tr\u1edf l\u00ean) \u2014 ch\u1ea1m \u0111\u1ec3 m\u1edf \u0111\u00fang \u0111o\u1ea1n / video.</p></section>';
  }
  function neqBlock(grp, id) {
    var arr = (NEQ[grp] || {})[id];
    if (!arr || !arr.length) return '';
    var chips = arr.map(function (h) {
      var L = N_BY[h.n];
      if (!L) return '';
      return '<button type="button" class="neqchip" data-neq-ch="' + h.n + '" data-s="' + (h.s || 0) + '">' +
        '<b>T' + h.n + '</b><span>' + esc(h.l) + (h.s ? ' · ' + nTime(h.s) : '') + '</span></button>';
    }).join('');
    return '<div style="height:12px"></div>' +
      '<section class="card"><div class="card-h"><span class="card-ic">' + IC.video + '</span>' +
      '<h2>Bài giảng Nghê Hải Hạ</h2></div><div class="neqchips">' + chips + '</div>' +
      '<p class="neqnote">Mục lục bài giảng Hoàng Đế Nội Kinh (bản Vietsub) nhắc tới chứng bệnh này — chạm để mở đúng đoạn.</p></section>';
  }
  document.addEventListener('click', function (ev) {
    var vb = ev.target && ev.target.closest ? ev.target.closest('[data-vid]') : null;
    if (vb) {
      if (!vb.__bound) openVideo(vb.getAttribute('data-vid'), vb.getAttribute('data-vt'));
      return;
    }
    var nt = ev.target && ev.target.closest ? ev.target.closest('[data-ntopic]') : null;
    if (nt) {
      NS.topic = nt.getAttribute('data-ntopic') || '';
      NS.q = '';
      var qi = document.getElementById('nq');
      if (qi) qi.value = '';
      paintNeq();
      var rs = document.getElementById('nRes');
      if (rs && rs.innerHTML) rs.scrollIntoView({ block: 'start', behavior: 'smooth' });
      return;
    }
    var tc = ev.target && ev.target.closest ? ev.target.closest('[data-toc]') : null;
    if (tc) {
      ev.preventDefault();
      var target = document.getElementById(tc.getAttribute('data-toc'));
      if (target) target.scrollIntoView({ block: 'start', behavior: 'smooth' });
      return;
    }
    var t = ev.target && ev.target.closest ? ev.target : null;
    if (!t) return;
    var chip = t.closest('.neqchip,.neqch');
    if (chip) {
      ev.preventDefault();
      var Lc = N_BY[+chip.getAttribute('data-neq-ch')];
      if (Lc) nPlay(Lc, +chip.getAttribute('data-s'));
      return;
    }
    var op = t.closest('[data-neq-open]');
    if (op) {
      var n = +op.getAttribute('data-neq-open');
      if (op.classList.contains('nres-h')) { nPlay(N_BY[n], 0); return; }
      neqToggle(op.closest('.nq'), n);
      return;
    }
    var pl = t.closest('[data-neq-play]');
    if (pl) { nPlay(N_BY[+pl.getAttribute('data-neq-play')], 0); }
  });

  function vfold(t) {
    t = (t || '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
    t = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return t.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function fmtViews(n) {
    if (!n) return '';
    if (n >= 1000000) return (n / 1000000).toFixed(1).replace('.', ',') + ' Tr';
    if (n >= 1000) return Math.round(n / 1000) + ' N';
    return String(n);
  }
  function vTeacher(v) { return V_BY[v.by] ? V_BY[v.by].ten.replace(/^Thầy /, '') : ''; }

  var VS = { q: '', by: '', tp: '', n: 24 };

  function viewVideo(arg) {
    setNav('brand');
    if (arg) {
      if (V_BY[arg]) { VS.by = arg; VS.tp = ''; }
      else if (V_TOPIC[arg]) { VS.tp = arg; VS.by = ''; }
    }
    var total = TEACH.videos.length;
    var html = '<div class="page videopage">' +
      '<section class="vhero">' +
      '<div class="vhero-k">Thư viện video chữa bệnh</div>' +
      '<h1>Bài giảng của <em>thầy Lý Phước Lộc</em> và <em>thầy Đỗ Đức Ngọc</em></h1>' +
      '<p>' + total + ' video · ' + TEACH.topics.length + ' chủ đề bệnh · lọc và tìm tức thì</p>' +
      '<div class="vsearch">' +
      '<svg class="vs-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="m20 20-3.6-3.6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
      '<input id="vq" type="search" autocomplete="off" spellcheck="false" placeholder="Tìm bệnh, triệu chứng hoặc tên bài giảng…" aria-label="Tìm video" value="' + esc(VS.q) + '">' +
      '<button type="button" class="vs-go" id="vqGo" aria-label="Tìm"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
      '<div class="vsug" id="vSug" hidden></div>' +
      '</div>' +
      '<div class="vtchips" id="vBy">' + teacherChips() + '</div>' +
      '</section>' + neqBand() +
      '<div class="vtopic" id="vTp">' + topicChips() + '</div>' +
      '<div class="vbar"><span id="vCount"></span><button type="button" class="vclear" id="vClear" hidden>Xoá lọc</button></div>' +
      '<div class="vgrid" id="vGrid"></div>' +
      '<div class="vmore"><button type="button" id="vMore" class="btn2" hidden>Xem thêm</button></div>' +
      '</div>';
    app.innerHTML = html;

    var input = document.getElementById('vq');
    var sug = document.getElementById('vSug');
    var grid = document.getElementById('vGrid');
    var countEl = document.getElementById('vCount');
    var clearBtn = document.getElementById('vClear');
    var moreBtn = document.getElementById('vMore');

    function teacherChips() {
      var out = '<button type="button" class="vchip' + (VS.by ? '' : ' on') + '" data-by="">Tất cả <i>' + total + '</i></button>';
      TEACH.teachers.forEach(function (t) {
        var n = TEACH.videos.filter(function (v) { return v.by === t.k; }).length;
        out += '<button type="button" class="vchip' + (VS.by === t.k ? ' on' : '') + '" data-by="' + esc(t.k) + '">' +
          esc(t.ten.replace(/^Thầy /, 'Thầy ')) + ' <i>' + n + '</i></button>';
      });
      return out;
    }
    function topicChips() {
      var out = '<button type="button" class="vchip sm' + (VS.tp ? '' : ' on') + '" data-tp="">Mọi chủ đề</button>';
      TEACH.topics.forEach(function (t) {
        out += '<button type="button" class="vchip sm' + (VS.tp === t.k ? ' on' : '') + '" data-tp="' + esc(t.k) + '">' +
          esc(t.ten) + ' <i>' + t.n + '</i></button>';
      });
      return out;
    }
    function filtered() {
      var f = vfold(VS.q);
      return TEACH.videos.filter(function (v) {
        if (VS.by && v.by !== VS.by) return false;
        if (VS.tp && v.tp.indexOf(VS.tp) < 0) return false;
        if (f && vfold(v.t).indexOf(f) < 0 && vfold(v.ch).indexOf(f) < 0) return false;
        return true;
      });
    }
    function card(v) {
      var tags = v.tp.slice(0, 2).map(function (k) {
        return V_TOPIC[k] ? '<span class="vtag">' + esc(V_TOPIC[k].ten) + '</span>' : '';
      }).join('');
      var key = V_TOPIC[v.tp[0]] ? V_TOPIC[v.tp[0]].ten : '';
      return '<button type="button" class="vcard" data-vid="' + esc(v.id) + '" data-vt="' + esc(v.t) + '" data-vk="' + esc(key) + '">' +
        '<span class="vthumb"><img src="https://i.ytimg.com/vi/' + esc(v.id) + '/mqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer">' +
        (v.len ? '<span class="vlen">' + esc(v.len) + '</span>' : '') +
        '<span class="vplay"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="rgba(255,255,255,.92)"/><path d="M9.8 7.6v8.8l7-4.4z" fill="#0b3a2e"/></svg></span></span>' +
        '<span class="vbody"><b>' + esc(v.t) + '</b>' +
        '<span class="vsub by-' + esc(v.by) + '">' + esc(vTeacher(v)) + (v.views ? ' · ' + fmtViews(v.views) + ' lượt xem' : '') + '</span>' +
        (tags ? '<span class="vtags">' + tags + '</span>' : '') +
        '</span></button>';
    }
    function paint() {
      var list = filtered();
      var shown = list.slice(0, VS.n);
      grid.innerHTML = shown.length ? shown.map(card).join('') :
        '<div class="vempty"><b>Không tìm thấy video phù hợp</b><span>Thử từ khoá khác, hoặc bỏ bộ lọc.</span></div>';
      countEl.textContent = list.length + ' video' + (VS.by || VS.tp || VS.q ? ' phù hợp' : '');
      clearBtn.hidden = !(VS.by || VS.tp || VS.q);
      moreBtn.hidden = list.length <= VS.n;
      Array.prototype.forEach.call(document.querySelectorAll('#vBy .vchip'), function (b) {
        b.classList.toggle('on', (b.getAttribute('data-by') || '') === VS.by);
      });
      Array.prototype.forEach.call(document.querySelectorAll('#vTp .vchip'), function (b) {
        b.classList.toggle('on', (b.getAttribute('data-tp') || '') === VS.tp);
      });
    }

    // ---- goi y tim kiem
    function suggest(q) {
      var f = vfold(q), out = [];
      if (!f) return out;
      TEACH.teachers.forEach(function (t) {
        if (vfold(t.ten).indexOf(f) >= 0) out.push({ k: 'by:' + t.k, label: t.ten, sub: 'Thầy thuốc', badge: 'THẦY' });
      });
      TEACH.topics.forEach(function (t) {
        if (vfold(t.ten).indexOf(f) >= 0) out.push({ k: 'tp:' + t.k, label: t.ten, sub: t.n + ' video', badge: 'CHỦ ĐỀ' });
      });
      var n = 0;
      TEACH.videos.forEach(function (v) {
        if (n >= 6) return;
        if (vfold(v.t).indexOf(f) >= 0) { out.push({ k: 'vid:' + v.id, label: v.t, sub: vTeacher(v) + (v.len ? ' · ' + v.len : ''), badge: 'VIDEO', vid: v }); n++; }
      });
      return out.slice(0, 9);
    }
    function paintSug(q) {
      var list = suggest(q);
      if (!list.length) { sug.hidden = true; sug.innerHTML = ''; return; }
      sug.innerHTML = list.map(function (r, i) {
        return '<button type="button" class="vs-row' + (i === 0 ? ' on' : '') + '" data-k="' + esc(r.k) + '">' +
          '<span class="vs-b">' + esc(r.badge) + '</span><span class="vs-t"><b>' + esc(r.label) + '</b><em>' + esc(r.sub) + '</em></span></button>';
      }).join('');
      sug.hidden = false;
    }
    function choose(k) {
      sug.hidden = true;
      if (k.indexOf('by:') === 0) { VS.by = k.slice(3); VS.tp = ''; VS.q = ''; input.value = ''; }
      else if (k.indexOf('tp:') === 0) { VS.tp = k.slice(3); VS.by = ''; VS.q = ''; input.value = ''; }
      else if (k.indexOf('vid:') === 0) {
        var id = k.slice(4);
        var v = TEACH.videos.filter(function (x) { return x.id === id; })[0];
        if (v) openVideo(v.id, v.t);
        return;
      }
      VS.n = 24;
      paint();
      grid.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }

    input.addEventListener('input', function () {
      VS.q = input.value.trim();
      VS.n = 24;
      paintSug(VS.q);
      paint();
    });
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        var first = sug.querySelector('.vs-row');
        if (first && !sug.hidden) choose(first.getAttribute('data-k'));
        else { sug.hidden = true; }
      } else if (ev.key === 'Escape') { sug.hidden = true; }
    });
    sug.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('.vs-row') : null;
      if (b) { ev.preventDefault(); choose(b.getAttribute('data-k')); }
    });
    document.getElementById('vqGo').addEventListener('click', function () {
      var first = sug.querySelector('.vs-row');
      if (first && !sug.hidden) choose(first.getAttribute('data-k'));
      else { sug.hidden = true; paint(); }
    });
    document.getElementById('vBy').addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('.vchip') : null;
      if (!b) return;
      VS.by = b.getAttribute('data-by') || '';
      VS.n = 24;
      paint();
    });
    document.getElementById('vTp').addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('.vchip') : null;
      if (!b) return;
      var k = b.getAttribute('data-tp') || '';
      VS.tp = VS.tp === k ? '' : k;
      VS.n = 24;
      paint();
      revealChip();
    });
    clearBtn.addEventListener('click', function () {
      VS = { q: '', by: '', tp: '', n: 24 };
      input.value = '';
      sug.hidden = true;
      paint();
    });
    moreBtn.addEventListener('click', function () { VS.n += 24; paint(); });
    function revealChip() {
      var on = document.querySelector('#vTp .vchip.on');
      if (on && on.scrollIntoView) {
        try { on.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' }); } catch (e) {}
      }
    }
    grid.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('.vcard') : null;
      if (b) { b.__bound = 1; openVideo(b.getAttribute('data-vid'), b.getAttribute('data-vt')); }
    });
    document.addEventListener('click', function (ev) {
      if (sug.hidden) return;
      if (ev.target === input || sug.contains(ev.target)) return;
      sug.hidden = true;
    });
    window.addEventListener('scroll', function () {
      if (!document.body.contains(sug)) return;
      if (!sug.hidden) sug.hidden = true;
    }, { passive: true });
    paint();
    revealChip();
  }

  // ------------------------------------------------------------------ router
  var barBinding = null;
  function route() {
    rankReset();
    var h = location.hash.replace(/^#\/?/, '');
    var qi = h.indexOf('?'); if (qi >= 0) h = h.slice(0, qi);
    var parts = h.split('/');
    var sec = decodeURIComponent(parts[0] || '');
    var id = parts[1] != null ? decodeURIComponent(parts.slice(1).join('/')) : '';

    if (sec === '') viewHome();
    else if (sec === 'huyet' && !id) viewHuyetList();
    else if (sec === 'huyet') viewPoint(id);
    else if (sec === 'kinh' && !id) viewKinhList();
    else if (sec === 'kinh') viewKinh(id);
    else if (sec === 'trieu-chung' && !id) viewTcList();
    else if (sec === 'trieu-chung') viewTc(id);
    else if (sec === 'benh' && !id) viewBenhList();
    else if (sec === 'benh') viewBenh(id);
    else if (sec === 'nhom' && !id) viewNhomList();
    else if (sec === 'nhom') viewNhom(id);
    else if (sec === 'bo-phan' && !id) viewBoPhanList();
    else if (sec === 'bo-phan') viewBoPhan(id);
    else if (sec === 'video' && id === 'neq') viewNeq('');
    else if (sec === 'video' && id.indexOf('neq/') === 0) viewNeq(id.slice(4));
    else if (sec === 'video') viewVideo(id);
    else if (sec === 'tim') viewSearch(id);
    else notFound('Đường dẫn không hợp lệ.');

    var tabKey = sec === '' || sec === 'tim' ? 'home' : sec;
    document.querySelectorAll('#tabbar .tab, #tbTabs a').forEach(function (a) {
      var on = a.getAttribute('data-tab') === tabKey;
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (barBinding) barBinding.close();
    scrollTopNow();
  }

  window.addEventListener('hashchange', function () { navDepth++; route(); });

  // nav bottom hairline on scroll
  function onScroll() {
    var y = window.scrollY || document.documentElement.scrollTop || 0;
    nav.classList.toggle('scrolled', y > 4);
    var tb = document.getElementById('topbar');
    if (tb) tb.classList.toggle('scrolled', y > 4);
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  // keyboard shortcut: "/" goes home and focuses search
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') {
      if (bpSheet && !bpSheet.hidden) { closeBpSheet(); return; }
      if (!vmodal.hidden) { closeVideo(); return; }
      if (!lb.hidden) { lb.hidden = true; lb.querySelector('img').src = ''; return; }
    }
    if (ev.key === '/' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      var t = ev.target, tag = (t.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || (t && t.isContentEditable)) return;
      ev.preventDefault();
      function focusBig() { var qb = document.getElementById('qBig'); if (qb) { qb.focus(); qb.select(); } }
      if (location.hash === '' || location.hash === '#/') { if (deskMq.matches) app.scrollTop = 0; window.scrollTo(0, 0); focusBig(); }
      else { location.hash = '#/'; setTimeout(focusBig, 60); }
    }
  });

  // service worker (http/https only — skip file://)
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (r) { try { r.update(); } catch (e) {} }).catch(function () {}); });
  }

  var qBarEl = document.getElementById('qBar');
  if (qBarEl) barBinding = bindSearch(qBarEl, document.getElementById('sugBar'));
  var rbd = document.getElementById('refreshBtnD');
  if (rbd) rbd.addEventListener('click', function () { hardRefresh(this); });
  var tbd = document.getElementById('themeBtnD');
  if (tbd) tbd.addEventListener('click', toggleTheme);

  route();
  onScroll();

  // test hooks
  window.__HV = { search: searchAll, norm: norm, P: P, byId: byId, regions: REGIONS, plates: PLATES };
  if (window.VI_IME) { document.querySelectorAll('input[type="search"], input.bpf').forEach(function (i) { window.VI_IME.attach(i); }); }
})();

  // ------------------------------------------------------------------ add to home screen
  (function () {
    var SS = 'huyetvi_a2hs_snooze';
    var el = null, tip = null, sheet = null, tipTimer = null;

    function standalone() {
      try {
        if (window.navigator.standalone === true) return true;
        if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
        if (window.matchMedia && window.matchMedia('(display-mode: fullscreen)').matches) return true;
        if (window.matchMedia && window.matchMedia('(display-mode: minimal-ui)').matches) return true;
      } catch (e) {}
      return document.referrer.indexOf('android-app://') === 0;
    }
    function isMobile() {
      var coarse = false;
      try { coarse = window.matchMedia('(pointer: coarse)').matches; } catch (e) {}
      return coarse || window.innerWidth < 900 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    }
    function snoozed() {
      try { return sessionStorage.getItem(SS) === '1'; } catch (e) { return false; }
    }
    function isIOS() {
      if (/iPhone|iPad|iPod/i.test(navigator.userAgent)) return true;
      return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
    }

    function build() {
      el = document.createElement('button');
      el.type = 'button';
      el.className = 'a2hs';
      el.id = 'a2hs';
      el.hidden = true;
      el.setAttribute('aria-label', 'Thêm Huyệt Vị vào màn hình chính');
      el.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10.6 12 4l8 6.6V19a1.6 1.6 0 0 1-1.6 1.6h-3.2v-6h-6.4v6H5.6A1.6 1.6 0 0 1 4 19z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>' +
        '<span class="a2hs-plus" aria-hidden="true">+</span>';
      document.body.appendChild(el);

      tip = document.createElement('span');
      tip.className = 'a2hs-tip';
      tip.textContent = 'Thêm vào màn hình chính';
      tip.hidden = true;
      document.body.appendChild(tip);

      el.addEventListener('click', onClick);
    }

    function placeTip() {
      if (!el || !tip) return;
      var r = el.getBoundingClientRect();
      tip.style.top = Math.round(r.top + r.height / 2 - 15) + 'px';
      tip.style.right = Math.round(window.innerWidth - r.left + 10) + 'px';
    }
    function showTip(ms) {
      if (!tip || tip.hidden === false) return;
      placeTip();
      tip.hidden = false;
      clearTimeout(tipTimer);
      tipTimer = setTimeout(function () { tip.hidden = true; }, ms || 4200);
    }

    function show() {
      if (!el) build();
      if (standalone() || snoozed() || !isMobile()) { hide(); return; }
      el.hidden = false;
      if (!sessionStorage.getItem('huyetvi_a2hs_seen')) {
        try { sessionStorage.setItem('huyetvi_a2hs_seen', '1'); } catch (e) {}
        setTimeout(function () { showTip(4600); }, 1200);
      }
    }
    function hide() {
      if (el) el.hidden = true;
      if (tip) tip.hidden = true;
    }

    var SHARE_IC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2v10.2M12 3.2 8.4 6.9M12 3.2l3.6 3.7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.4 10.4H5.2A1.4 1.4 0 0 0 3.8 11.8v7.6a1.4 1.4 0 0 0 1.4 1.4h13.6a1.4 1.4 0 0 0 1.4-1.4v-7.6a1.4 1.4 0 0 0-1.4-1.4h-1.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
    function iosBrowser() {
      var ua = navigator.userAgent;
      if (/CriOS/i.test(ua)) return 'Chrome';
      if (/FxiOS/i.test(ua)) return 'Firefox';
      if (/EdgiOS/i.test(ua)) return 'Edge';
      if (/OPiOS/i.test(ua)) return 'Opera';
      return 'Safari';
    }
    function sheetHtml() {
      var ios = isIOS();
      var br = ios ? iosBrowser() : '';
      var safari = ios && br === 'Safari';
      var steps;
      if (safari) {
        steps = ['<b>Nhấn nút Chia sẻ</b> <span class="a2hs-ic">' + SHARE_IC + '</span> ở thanh dưới Safari.',
                 'Chọn <b>Thêm vào Màn hình chính</b>.',
                 'Nhấn <b>Thêm</b> ở góc phải — biểu tượng Huyệt Vị sẽ nằm trên màn hình.'];
      } else if (ios) {
        steps = ['Đang mở bằng <b>' + br + '</b> — chỉ <b>Safari</b> mới thêm được vào màn hình chính trên iPhone.',
                 'Bấm <b>Sao chép liên kết</b>, dán sang Safari rồi mở.',
                 'Trong Safari: <b>Chia sẻ</b> <span class="a2hs-ic">' + SHARE_IC + '</span> → <b>Thêm vào Màn hình chính</b> → <b>Thêm</b>.'];
      } else {
        steps = ['<b>Mở menu ⋮</b> của trình duyệt (góc phải trên).',
                 'Chọn <b>Thêm vào màn hình chính</b> hoặc <b>Cài đặt ứng dụng</b>.',
                 'Nhấn <b>Thêm / Cài đặt</b> — Huyệt Vị sẽ mở toàn màn hình như một app.'];
      }
      return '<div class="a2hs-bg" data-x="1"></div><div class="a2hs-in" role="dialog" aria-modal="true" aria-label="Thêm vào màn hình chính">' +
        '<span class="a2hs-grip"></span>' +
        '<button type="button" class="a2hs-x" id="a2hsX" aria-label="Đóng">×</button>' +
        '<div class="a2hs-hd"><span class="a2hs-em"><img src="icons/logo-emblem.png" alt=""></span>' +
        '<div><b>Thêm vào màn hình chính</b><span>Mở Huyệt Vị toàn màn hình, không cần trình duyệt.</span></div></div>' +
        '<ol class="a2hs-steps">' + steps.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ol>' +
        (ios ? '<p class="a2hs-note">Apple không cho trang web tự thêm vào màn hình chính (không có cách nào gọi thẳng) — chỉ cần làm 1 lần, sau đó mở từ biểu tượng.</p>' : '') +
        '<div class="a2hs-acts">' +
        (ios && !safari ? '<button type="button" class="a2hs-copy" id="a2hsCopy">Sao chép liên kết</button>' : '') +
        '<button type="button" class="a2hs-skip" id="a2hsSkip">Để sau</button>' +
        '<button type="button" class="a2hs-ok" id="a2hsOk">Đã hiểu</button></div></div>';
    }
    function copyLink(btn) {
      var url = location.href.split('#')[0];
      function done() {
        btn.textContent = 'Đã sao chép ✓';
        btn.classList.add('ok');
        setTimeout(function () { btn.textContent = 'Sao chép liên kết'; btn.classList.remove('ok'); }, 2200);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done, fallback);
      } else fallback();
      function fallback() {
        var t = document.createElement('textarea');
        t.value = url; t.style.position = 'fixed'; t.style.opacity = '0';
        document.body.appendChild(t); t.select();
        try { document.execCommand('copy'); done(); } catch (e) { btn.textContent = url; }
        document.body.removeChild(t);
      }
    }
    function openSheet() {
      if (!sheet) {
        sheet = document.createElement('div');
        sheet.className = 'a2hs-sheet';
        sheet.id = 'a2hsSheet';
        sheet.hidden = true;
        document.body.appendChild(sheet);
        sheet.addEventListener('click', function (ev) {
          var t = ev.target;
          if (t.getAttribute('data-x') === '1' || t.id === 'a2hsX' || t.id === 'a2hsOk') closeSheet();
          if (t.id === 'a2hsSkip') snooze();
          if (t.id === 'a2hsCopy') copyLink(t);
        });
      }
      sheet.innerHTML = sheetHtml();
      sheet.hidden = false;
      document.body.classList.add('a2hs-open');
    }
    function closeSheet() {
      if (!sheet) return;
      sheet.hidden = true;
      document.body.classList.remove('a2hs-open');
    }
    function snooze() {
      try { sessionStorage.setItem(SS, '1'); } catch (e) {}
      closeSheet();
      hide();
    }

    function onClick() {
      if (tip) tip.hidden = true;
      var ev = window.__a2hsEvt;
      if (ev && typeof ev.prompt === 'function') {
        window.__a2hsEvt = null;
        ev.prompt();
        if (ev.userChoice && ev.userChoice.then) {
          ev.userChoice.then(function (r) {
            if (r && r.outcome === 'accepted') hide();
          });
        }
        return;
      }
      openSheet();
    }

    window.addEventListener('a2hs-available', show);
    window.addEventListener('a2hs-installed', function () { hide(); closeSheet(); });
    window.addEventListener('resize', function () {
      if (!el || el.hidden) return;
      if (standalone() || !isMobile()) hide(); else if (tip && !tip.hidden) placeTip();
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && sheet && !sheet.hidden) closeSheet();
    });
    try {
      var mq = window.matchMedia('(display-mode: standalone)');
      if (mq && mq.addEventListener) mq.addEventListener('change', function (e) { if (e.matches) hide(); });
    } catch (e) {}

    window.__a2hs = { show: show, hide: hide, standalone: standalone, isMobile: isMobile, open: openSheet };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show);
    else show();
  })();
