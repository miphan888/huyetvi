/* Huyệt Vị – app.js  (vanilla, offline) */
(function () {
  'use strict';

  var P = window.HUYET_POINTS || [];
  var KINH = window.HUYET_KINH || [];
  var BENH = window.HUYET_BENH || [];
  var NHOM = window.HUYET_NHOM || [];
  var TC = window.HUYET_TRIEU_CHUNG || [];
  var META = window.HUYET_META || { counts: {}, nguon: [], phacDo: {} };

  var byId = new Map();
  var kinhBy = new Map();
  var benhBy = new Map();
  var nhomBy = new Map();
  var tcBy = new Map();
  var PTS_BY_KINH = new Map();
  var PTS_INDEX_IN_KINH = new Map();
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

  // ---- reverse maps -------------------------------------------------------
  var ITEM2TC = new Map();
  TC.forEach(function (t) { t.items.forEach(function (it) { if (!ITEM2TC.has(it)) ITEM2TC.set(it, t.id); }); });

  var TC_BY_POINT = new Map();
  TC.forEach(function (t) {
    t.huyet.forEach(function (c) {
      if (!TC_BY_POINT.has(c)) TC_BY_POINT.set(c, []);
      TC_BY_POINT.get(c).push(t.id);
    });
  });

  var NHOM_BY_POINT = new Map();
  NHOM.forEach(function (n) {
    n.items.forEach(function (it) {
      if (!NHOM_BY_POINT.has(it.id)) NHOM_BY_POINT.set(it.id, []);
      NHOM_BY_POINT.get(it.id).push(n.id);
    });
  });

  var BENH_BY_POINT = new Map();
  BENH.forEach(function (b) {
    b.the.forEach(function (th) {
      th.huyet.forEach(function (c) {
        if (!BENH_BY_POINT.has(c)) BENH_BY_POINT.set(c, []);
        var arr = BENH_BY_POINT.get(c);
        var e = null;
        for (var i = 0; i < arr.length; i++) if (arr[i].id === b.id) { e = arr[i]; break; }
        if (!e) { e = { id: b.id, ten: b.ten, the: [] }; arr.push(e); }
        if (e.the.indexOf(th.ten) < 0) e.the.push(th.ten);
      });
    });
  });

  // ---- text helpers -------------------------------------------------------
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

  // ---- search index -------------------------------------------------------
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

  // fuzzy subset: primary names only
  var FUZZY = INDEX.filter(function (e) { return e.type === 'huyet' || e.type === 'trieu-chung' || e.type === 'nhom'; })
    .map(function (e) { return { e: e, toks: norm(e.name).split(' ').filter(Boolean) }; });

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
    for (i = 0; i < ent.keys.length; i++) {
      var k = ent.keys[i];
      if (k.k === 'h') {
        if (raw && k.s.indexOf(raw) >= 0) best = Math.max(best, k.w * (k.s === raw ? 1 : 0.88));
        continue;
      }
      if (!nq) continue;
      var s = k.s, f = 0;
      if (s === nq) f = 1;
      else if (s.indexOf(nq) === 0) f = 0.9;
      else if ((' ' + s).indexOf(' ' + nq) >= 0) f = 0.8;
      else if (nq.length >= 3 && s.indexOf(nq) >= 0) f = 0.6;
      if (f) { best = Math.max(best, k.w * f); continue; }
      if (tokens.length > 1) {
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
        if (all) best = Math.max(best, k.w * 0.7 * (sum / tokens.length));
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
      if (sc > 0) out.push({ e: e, score: sc });
    }
    // fuzzy fallback for typo tolerance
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
            if (editDist(tk, toks[k], maxD) <= maxD) { ok = true; break; }
          }
          if (!ok) { allOk = false; break; }
        }
        if (allOk) { out.push({ e: ent, score: 22 }); added++; }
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

  // ---- suggestion widget --------------------------------------------------
  function buildSug(q) {
    var res = searchAll(q);
    var byType = {};
    res.forEach(function (r) {
      var t = r.e.type;
      if (byType[t] && byType[t].length >= TYPE_MAX[t]) return;
      (byType[t] = byType[t] || []).push(r);
    });
    var secs = [];
    Object.keys(byType).forEach(function (t) {
      secs.push({ type: t, items: byType[t], top: byType[t][0].score });
    });
    secs.sort(function (a, b) { return b.top - a.top; });
    var flat = [];
    var html = '';
    secs.forEach(function (sec) {
      html += '<div class="grp">' + esc(TYPE_LABEL[sec.type]) + '</div>';
      sec.items.forEach(function (r) {
        var e = r.e, idx = flat.length;
        flat.push(r);
        var codeHtml = '';
        if (e.type === 'huyet') codeHtml = '<span class="code">' + esc(e.code) + '</span>';
        else if (e.type === 'kinh') codeHtml = '<span class="code">' + esc(e.id) + '</span>';
        else {
          var tcChar = e.type === 'trieu-chung' ? 'Rx' : e.type === 'benh' ? 'BYT' : '★';
          codeHtml = '<span class="code">' + tcChar + '</span>';
        }
        var hanHtml = e.type === 'huyet' && e.han ? '<span class="han">' + esc(e.han) + '</span>' : '';
        var cntHtml = e.type === 'huyet' ? '' : '<span class="n">' + esc(e.sub) + '</span>';
        html += '<button type="button" class="row" data-i="' + idx + '" role="option">' + codeHtml +
          '<span class="t"><b>' + highlight(e.name, q) + '</b>' + (e.type === 'huyet' ? '<span>' + esc(e.sub) + '</span>' : '') + '</span>' +
          hanHtml + cntHtml + '</button>';
      });
    });
    if (flat.length) {
      html += '<button type="button" class="row all" data-all="1">Xem tất cả kết quả cho “' + esc(q) + '” →</button>';
      html += '<div class="tip">↑↓ chọn · Enter mở · Esc đóng</div>';
    } else {
      html += '<div class="empty">Không tìm thấy “' + esc(q) + '”. Thử tên huyệt không dấu (vd: <b>hop coc</b>), mã (vd: <b>LI4</b>) hoặc triệu chứng (vd: <b>mat ngu</b>).</div>';
    }
    return { html: html, flat: flat };
  }

  function bindSearch(input, panel, onPick) {
    var state = { flat: [], idx: -1 };
    function close() { panel.hidden = true; panel.innerHTML = ''; state.flat = []; state.idx = -1; }
    function paint() {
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
      close();
      input.blur();
      if (onPick) onPick(); else location.hash = href;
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
      if (!panel.hidden && !panel.contains(ev.target) && ev.target !== input) close();
    });
    return { close: close };
  }

  // ---- DOM helpers --------------------------------------------------------
  var app = document.getElementById('app');

  function linkifyCodes(text) {
    text = String(text == null ? '' : text);
    var re = /(EX-[A-Z]{1,2}\d+|[A-Z]{1,2}\d{1,3})/g;
    var out = '', last = 0, m;
    while ((m = re.exec(text))) {
      var token = m[1];
      var id = token.replace(/\s+/g, '');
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
  function panel(ic, title, inner, cls) {
    if (!inner) return '';
    return '<section class="panel ' + (cls || '') + '"><h2><span class="ic">' + esc(ic) + '</span>' + esc(title) + '</h2>' + inner + '</section>';
  }
  function chip(href, label, num, cls) {
    return '<a class="chip ' + (cls || '') + '" href="' + esc(href) + '">' + esc(label) + (num != null ? ' <b>' + esc(num) + '</b>' : '') + '</a>';
  }
  function badge(text, cls) { return '<span class="badge ' + (cls || '') + '">' + esc(text) + '</span>'; }

  function pointRow(p, q) {
    var kn = kinhBy.get(p.k);
    var zz = p.chuTriNgan || (p.chiDinh || []).slice(0, 6).join(', ') || p.chuTri || '';
    return '<a class="prow" href="#/huyet/' + esc(p.id) + '">' +
      '<span class="code">' + esc(p.code) + '</span>' +
      '<span class="nm">' + highlight(p.name, q) + (p.han ? '<small class="han">' + esc(p.han) + '</small>' : '') + '</span>' +
      '<span class="kk">' + esc(kn ? kn.ten : '') + '</span>' +
      '<span class="vv">' + esc(p.vung || p.vungGP || '') + '</span>' +
      '<span class="zz">' + esc(zz) + '</span></a>';
  }
  function plist(points, q) {
    if (!points.length) return '<p class="mut">Không có dữ liệu.</p>';
    return '<div class="plist">' + points.map(function (p) { return pointRow(p, q); }).join('') + '</div>';
  }

  function nguonBadge(id) {
    var s = (META.phacDo || {})[id];
    var label = id === 'BYT-5013-2020' ? 'BYT 5013/QĐ-BYT (2020)' : id === 'BYT-3991-2025' ? 'BYT 3991/QĐ-BYT (2025)' : id === 'BYT-486-2026' ? 'BYT 486/QĐ-BYT (2026)' : id;
    return '<span class="badge blue" title="' + esc(s ? s.title : '') + '">' + esc(label) + '</span>';
  }

  // ---- lightbox -----------------------------------------------------------
  var lb = document.getElementById('lightbox');
  function openLB(src, alt) {
    lb.querySelector('img').src = src;
    lb.querySelector('img').alt = alt || '';
    lb.hidden = false;
  }
  lb.addEventListener('click', function () { lb.hidden = true; lb.querySelector('img').src = ''; });

  // ---- views --------------------------------------------------------------
  function viewHome() {
    var c = META.counts || {};
    var topTc = TC.slice(0, 14);
    var topBenh = BENH.slice(0, 9);
    var html = '';
    html += '<section class="hero">' +
      '<div class="kicker">Từ điển huyệt đạo · Y học cổ truyền</div>' +
      '<h1>Tra cứu <em>huyệt vị</em> Đông y</h1>' +
      '<p class="sub">Toàn bộ ' + (c.kinhHuyet || 361) + ' kinh huyệt và ' + (c.kyHuyet || 13) + ' kỳ huyệt: vị trí, giải phẫu, chủ trị, kỹ thuật châm cứu, phối huyệt cổ phương, phác đồ Bộ Y tế và nhóm huyệt theo triệu chứng bệnh.</p>' +
      '<div class="bigsearch" id="bigSearch">' +
      '<input id="qBig" type="search" placeholder="Gõ tên huyệt, mã huyệt, triệu chứng hoặc bệnh…" autocomplete="off" spellcheck="false" aria-label="Tìm kiếm huyệt vị">' +
      '<button class="go" type="button" aria-label="Tìm"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="m20 20-3.8-3.8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>' +
      '<div class="sug" id="sugBig" hidden></div></div>' +
      '<div class="hint"><span>Ví dụ: <b>hợp cốc</b></span><span><b>LI4</b></span><span><b>túc tam lý</b></span><span><b>mất ngủ</b></span><span><b>đau cổ vai gáy</b></span><span><b>tăng huyết áp</b></span><span>Gõ không dấu vẫn tìm được</span></div>' +
      '<div class="stats">' +
      '<span class="stat"><b>' + esc(c.huyet) + '</b> huyệt</span>' +
      '<span class="stat"><b>' + esc(c.kinhHuyet) + '</b> kinh huyệt</span>' +
      '<span class="stat"><b>' + esc(c.kyHuyet) + '</b> kỳ huyệt</span>' +
      '<span class="stat"><b>' + esc(c.kinh) + '</b> kinh mạch</span>' +
      '<span class="stat"><b>' + esc(c.benh) + '</b> bệnh · phác đồ</span>' +
      '<span class="stat"><b>' + esc(c.trieuChung) + '</b> nhóm triệu chứng</span>' +
      '<span class="stat"><b>' + esc(c.nhom) + '</b> nhóm kinh điển</span>' +
      '</div></section>';

    html += '<div class="wrap">';
    // symptoms
    html += '<section class="sec"><div class="sec-h"><h2>Triệu chứng &amp; nhóm huyệt</h2><p>Huyệt chủ trị theo chỉ định ghi trong dữ liệu</p><a class="more" href="#/trieu-chung">Xem tất cả ' + TC.length + ' nhóm →</a></div><div class="chips">' +
      topTc.map(function (t) { return chip('#/trieu-chung/' + t.id, t.ten, t.so); }).join('') + '</div></section>';

    // kinh
    html += '<section class="sec"><div class="sec-h"><h2>Kinh mạch</h2><p>12 kinh chính · Nhâm mạch · Đốc mạch · Kỳ huyệt</p></div><div class="grid g-kinh">';
    KINH.forEach(function (k) {
      html += '<a class="card kinh-card' + (k.k === 'EX' ? ' extra' : '') + '" href="#/kinh/' + esc(k.k) + '">' +
        '<h3><span class="k">' + esc(k.k) + '</span> ' + esc(k.ten) + '</h3>' +
        '<div class="sub">' + esc(k.tenDay) + '</div>' +
        '<div class="row">' + badge(k.so + ' huyệt', 'jade') + (k.gio ? badge(k.gio) : '') + '</div>' +
        (k.hanh && k.k !== 'EX' ? '<div class="line">' + esc(k.hanh) + '</div>' : '') + '</a>';
    });
    html += '</div></section>';

    // benh
    html += '<section class="sec"><div class="sec-h"><h2>Bệnh &amp; phác đồ Bộ Y tế</h2><p>Huyệt theo thể bệnh trong hướng dẫn chẩn đoán – điều trị YHCT</p><a class="more" href="#/benh">Xem tất cả ' + BENH.length + ' bệnh →</a></div><div class="grid g-cards">';
    topBenh.forEach(function (b) {
      html += '<a class="card" href="#/benh/' + esc(b.id) + '"><h3>' + esc(b.ten) + '</h3>' +
        '<div class="row">' + b.nguon.map(nguonBadge).join(' ') + badge(b.the.length + ' thể') + badge(b.huyet.length + ' huyệt', 'jade') + '</div></a>';
    });
    html += '</div></section>';

    // nhom
    html += '<section class="sec"><div class="sec-h"><h2>Nhóm huyệt kinh điển</h2><p>Ngũ du · Nguyên – Lạc · Khích · Du – Mộ · Hạ hợp · Bát hội · Bát mạch giao hội</p></div><div class="grid g-cards">';
    NHOM.forEach(function (n) {
      html += '<a class="card" href="#/nhom/' + esc(n.id) + '"><h3>' + esc(n.ten) + '</h3><div class="sub">' + esc(n.note) + '</div>' +
        '<div class="row">' + badge(n.items.length + ' huyệt', n.kind === 'tham-khao' ? 'gold' : 'jade') + '</div></a>';
    });
    html += '</div></section></div>';

    app.innerHTML = html;

    var bs = bindSearch(document.getElementById('qBig'), document.getElementById('sugBig'));
    var go = document.querySelector('#bigSearch .go');
    go.addEventListener('click', function () {
      var q = document.getElementById('qBig').value.trim();
      if (q) location.hash = '#/tim/' + encodeURIComponent(q);
    });
    return true;
  }

  function viewHuyetList() {
    var vungs = [];
    var seen = {};
    P.forEach(function (p) { var v = p.vung || ''; if (v && !seen[v]) { seen[v] = 1; vungs.push(v); } });
    var html = '<div class="wrap">' +
      '<div class="crumb"><a href="#/">Huyệt Vị</a><i>›</i><span>Danh sách huyệt</span></div>' +
      '<div class="sec-h"><h2 style="font-size:26px">Toàn bộ huyệt vị</h2><p>' + P.length + ' huyệt gồm ' + (META.counts.kinhHuyet || 361) + ' kinh huyệt và ' + (META.counts.kyHuyet || 13) + ' kỳ huyệt</p></div>' +
      '<div class="tool">' +
      '<input id="fq" type="search" placeholder="Lọc theo tên, mã, Hán tự, chủ trị…" autocomplete="off">' +
      '<select id="fk"><option value="">Tất cả kinh mạch</option>' + KINH.map(function (k) { return '<option value="' + esc(k.k) + '">' + esc(k.ten + ' (' + k.so + ')') + '</option>'; }).join('') + '</select>' +
      '<select id="fv"><option value="">Tất cả vùng</option>' + vungs.map(function (v) { return '<option value="' + esc(v) + '">' + esc(v) + '</option>'; }).join('') + '</select>' +
      '<span class="count" id="fc"></span></div>' +
      '<div id="fl" style="padding-bottom:40px"></div></div>';
    app.innerHTML = html;
    var fq = document.getElementById('fq'), fk = document.getElementById('fk'), fv = document.getElementById('fv');
    function draw() {
      var q = fq.value.trim(), k = fk.value, v = fv.value;
      var nq = norm(q), cq = compact(q);
      var rows = P.filter(function (p) {
        if (k && p.k !== k) return false;
        if (v && (p.vung || '') !== v) return false;
        if (!nq) return true;
        var hay = norm(p.name + ' ' + p.code + ' ' + (p.aliases || []).join(' ') + ' ' + p.pinyin + ' ' + p.hocVi + ' ' + (p.loai || []).join(' ') + ' ' + p.chuTriNgan + ' ' + (p.chiDinh || []).join(' ') + ' ' + (p.chiDinh || []).join(' '));
        if (hay.indexOf(nq) >= 0) return true;
        if (cq && compact(p.name).indexOf(cq) >= 0) return true;
        if (q && p.han && p.han.indexOf(q) >= 0) return true;
        return false;
      });
      document.getElementById('fc').textContent = rows.length + ' / ' + P.length + ' huyệt';
      document.getElementById('fl').innerHTML = plist(rows, q);
    }
    fq.addEventListener('input', draw);
    fk.addEventListener('change', draw);
    fv.addEventListener('change', draw);
    if (location.hash.indexOf('?') >= 0) { /* noop */ }
    draw();
  }

  function viewPoint(id) {
    var p = byId.get(id);
    if (!p) return notFound('Không tìm thấy huyệt ' + id);
    var kn = kinhBy.get(p.k) || {};
    var pts = PTS_BY_KINH.get(p.k) || [];
    var idx = PTS_INDEX_IN_KINH.get(p.id) || 0;

    var head = '<div class="crumb"><a href="#/">Huyệt Vị</a><i>›</i>' +
      (kn.k ? '<a href="#/kinh/' + esc(kn.k) + '">' + esc(kn.ten) + '</a><i>›</i>' : '') + '<span>' + esc(p.code + ' · ' + p.name) + '</span></div>' +
      '<div class="pt-head"><span class="code">' + esc(p.code) + '</span><h1>' + esc(p.name) + '</h1>' +
      (p.han ? '<span class="han">' + esc(p.han) + '</span>' : '') +
      (p.pinyin ? '<span class="py">' + esc(p.pinyin) + '</span>' : '') + '</div>' +
      '<div class="pt-meta">' +
      (kn.k ? chip('#/kinh/' + kn.k, kn.ten, kn.so + ' huyệt', 'jade') : '') +
      (p.vung ? badge(p.vung) : (p.vungGP ? badge(p.vungGP) : '')) +
      (p.hocVi ? badge(p.hocVi, 'gold') : (p.loai || []).map(function (x) { return badge(x, 'gold'); }).join('')) +
      (p.gio ? badge(p.gio) : '') +
      (p.nguHanh ? badge(p.nguHanh) : '') +
      '</div>';

    var main = '';
    // 1. Vị trí
    var vi = '';
    if (p.viTri) vi += '<div class="sub-h">Vị trí (chuẩn WHO)</div><p>' + linkifyCodes(p.viTri) + '</p>';
    if (p.viTriThem && norm(p.viTriThem) !== norm(p.viTri)) vi += '<div class="sub-h">Cách xác định &amp; mẹo lấy huyệt</div><p>' + linkifyCodes(p.viTriThem) + '</p>';
    if (p.viTriLanong && norm(p.viTriLanong) !== norm(p.viTri)) vi += '<div class="sub-h">Mô tả ngắn</div><p>' + linkifyCodes(p.viTriLanong) + '</p>';
    if (p.cotDo) vi += '<div class="sub-h">Chuẩn cốt độ (thốn)</div><p>' + esc(p.cotDo) + '</p>';
    main += panel('1', 'Vị trí & cách xác định', vi);

    // 2. Giải phẫu
    var gp = '';
    if (p.giaiPhau) gp += '<p>' + linkifyCodes(p.giaiPhau) + '</p>';
    if (p.giaiPhauLanong && norm(p.giaiPhauLanong) !== norm(p.giaiPhau)) gp += '<div class="sub-h">Giải phẫu dưới da (Lãn Ông)</div><p>' + esc(p.giaiPhauLanong) + '</p>';
    main += panel('2', 'Giải phẫu', gp);

    // 3. Giải nghĩa tên
    main += panel('3', 'Giải nghĩa tên huyệt', p.tenY ? '<p>' + linkifyCodes(p.tenY) + '</p>' : '');

    // 4. Công năng
    var cn = '';
    if ((p.congNang || []).length) cn += '<ul>' + p.congNang.map(function (x) { return '<li>' + linkifyCodes(x) + '</li>'; }).join('') + '</ul>';
    main += panel('4', 'Công năng', cn);

    // 5. Chủ trị
    var ct = '';
    if (p.chuTri) ct += '<div class="sub-h">Chủ trị lâm sàng</div><p>' + linkifyCodes(p.chuTri) + '</p>';
    if (p.chuTriLanong) ct += '<div class="sub-h">Chủ trị (Lãn Ông)</div><p>' + linkifyCodes(p.chuTriLanong) + '</p>';
    if (p.chuTriNgan) ct += '<div class="sub-h">Chỉ định theo nguồn đối chiếu</div><p>' + linkifyCodes(p.chuTriNgan) + '</p>';
    if ((p.chiDinh || []).length) {
      ct += '<div class="sub-h">Chỉ định theo triệu chứng (' + p.chiDinh.length + ') — bấm để xem nhóm huyệt</div><div class="chips">' +
        p.chiDinh.map(function (it) {
          var tid = ITEM2TC.get(it) || '';
          return tid ? chip('#/trieu-chung/' + tid, it) : '<span class="chip">' + esc(it) + '</span>';
        }).join('') + '</div>';
    }
    main += panel('5', 'Chủ trị & chỉ định', ct);

    // 6. Kỹ thuật
    var kt = '';
    if ((p.kyThuat || []).length) kt += '<ul>' + p.kyThuat.map(function (x) { return '<li>' + linkifyCodes(x) + '</li>'; }).join('') + '</ul>';
    if (p.kyThuatVmd) kt += '<div class="sub-h">Kỹ thuật &amp; lưu ý (Việt Minh Đường)</div><p>' + linkifyCodes(p.kyThuatVmd) + '</p>';
    if (p.kyThuatLanong) kt += '<div class="sub-h">Kỹ thuật (Lãn Ông)</div><p>' + esc(p.kyThuatLanong) + '</p>';
    main += panel('6', 'Kỹ thuật châm cứu & cứu ngải', kt);

    // safety
    var at = '';
    if ((p.anToan || []).length) at += '<ul>' + p.anToan.map(function (x) { return '<li>' + linkifyCodes(x) + '</li>'; }).join('') + '</ul>';
    main += panel('!', 'Lưu ý an toàn', at, 'alert');

    // 7. Phối huyệt
    main += panel('7', 'Phối huyệt cổ phương', p.phoiHuyet ? paras(p.phoiHuyet) : '');

    // 8. Khảo chứng
    var kc = '';
    if (p.khaoChung) kc += paras(p.khaoChung);
    if ((p.coDien || []).length) {
      kc += '<div class="sub-h">Trích dẫn kinh điển</div>';
      p.coDien.forEach(function (c) {
        kc += '<div class="quote">' +
          (c.original ? '<div class="orig">' + esc(c.original) + '</div>' : '') +
          (c.hanViet ? '<div class="hv">' + esc(c.hanViet) + '</div>' : '') +
          (c.meaning ? '<div class="mn">' + esc(c.meaning) + '</div>' : '') +
          (c.source ? '<div class="src">' + esc(c.source) + '</div>' : '') + '</div>';
      });
    }
    main += panel('8', 'Khảo chứng & kinh điển', kc);

    // 9. Bệnh phác đồ liên quan
    var rel = BENH_BY_POINT.get(p.id) || [];
    if (rel.length) {
      var rb = '<div class="chips" style="margin-bottom:6px">' + rel.map(function (b) {
        return chip('#/benh/' + b.id, b.ten, b.the.length + ' thể', 'blue');
      }).join('') + '</div>';
      main += panel('+', 'Bệnh & phác đồ Bộ Y tế có dùng huyệt này', rb);
    }

    // 10. Lân cận
    var from = Math.max(0, idx - 4), to = Math.min(pts.length, idx + 5);
    var near = '';
    if (pts.length > 1) {
      near += '<div class="chips">';
      near += idx > 0 ? '<a class="chip" href="#/huyet/' + esc(pts[idx - 1].id) + '">← ' + esc(pts[idx - 1].code + ' ' + pts[idx - 1].name) + '</a>' : '';
      for (var i = from; i < to; i++) {
        if (i === idx) continue;
        near += '<a class="chip" href="#/huyet/' + esc(pts[i].id) + '">' + esc(pts[i].code + ' ' + pts[i].name) + '</a>';
      }
      near += idx < pts.length - 1 ? '<a class="chip" href="#/huyet/' + esc(pts[idx + 1].id) + '">' + esc(pts[idx + 1].code + ' ' + pts[idx + 1].name) + ' →</a>' : '';
      near += '</div>';
    }
    main += panel('↔', 'Lân cận trên đường kinh', near);

    // 11. Nguồn
    var ng = '';
    if (p.loTrinh) ng += '<div class="sub-h">Lộ trình kinh mạch</div><p>' + esc(p.loTrinh) + '</p>';
    if ((p.nguon || []).length) ng += '<div class="sub-h">Nguồn dữ liệu</div><div class="chips">' + p.nguon.map(function (s) {
      var m = { bacsiduy: 'BS Lê Trọng Duy · bacsiduy.vn', vmd: 'Việt Minh Đường', lanong: 'Lãn Ông Bí Pháp' };
      return '<span class="chip">' + esc(m[s] || s) + '</span>';
    }).join('') + '</div>';
    if ((p.refs || []).length) {
      ng += '<div class="sub-h">Tham chiếu</div><ul>' + p.refs.map(function (r) {
        return '<li>' + (r.u ? '<a href="' + esc(r.u) + '" target="_blank" rel="noopener">' + esc(r.t || r.u) + '</a>' : esc(r.t)) + '</li>';
      }).join('') + '</ul>';
    }
    main += panel('§', 'Nguồn & tham chiếu', ng);

    // aside
    var imgs = [];
    if (p.hinh && p.hinh.nricm) imgs.push({ src: p.hinh.nricm, label: 'Atlas NRICM', cap: p.hinh.caption || p.name });
    if (p.hinh && p.hinh.lanong) imgs.push({ src: p.hinh.lanong, label: 'Sơ đồ Lãn Ông', cap: 'Hình định vị ' + p.name + ' · ' + p.code });
    var aside = '';
    if (imgs.length) {
      aside += '<section class="panel imgcard"><div class="imgtabs">' + imgs.map(function (im, i) {
        return '<button type="button" data-img="' + i + '" class="' + (i === 0 ? 'on' : '') + '">' + esc(im.label) + '</button>';
      }).join('') + '</div><div class="imgbox" id="imgBox"><img id="ptImg" src="' + esc(imgs[0].src) + '" alt="Hình định vị ' + esc(p.name) + '" loading="lazy"></div><div class="imgcap" id="imgCap">' + esc(imgs[0].cap) + '</div></section>';
    }
    var facts = '<dl class="kv">' +
      '<dt>Mã huyệt</dt><dd><b>' + esc(p.code) + '</b></dd>' +
      (kn.k ? '<dt>Kinh mạch</dt><dd><a href="#/kinh/' + esc(kn.k) + '">' + esc(kn.ten) + '</a></dd>' : '') +
      (p.k !== 'EX' && p.so ? '<dt>Thứ tự</dt><dd>' + esc(p.so + ' / ' + (pts.length || kn.so || '')) + '</dd>' : '') +
      (p.vung ? '<dt>Vùng</dt><dd>' + esc(p.vung) + '</dd>' : '') +
      (p.gio ? '<dt>Giờ vượng</dt><dd>' + esc(p.gio) + '</dd>' : '') +
      (p.nguHanh ? '<dt>Ngũ hành</dt><dd>' + esc(p.nguHanh) + '</dd>' : '') +
      (p.kinhDien ? '<dt>Kinh điển gốc</dt><dd>' + esc(p.kinhDien) + '</dd>' : '') +
      '</dl>';
    aside += '<section class="panel"><h2><span class="ic">i</span>Thông tin nhanh</h2>' + facts + '</section>';

    // same kinh list
    if (pts.length > 1) {
      aside += '<section class="panel"><h2><span class="ic">≡</span>' + esc(kn.ten || 'Cùng kinh') + '</h2><div class="minilist" style="max-height:300px;overflow:auto">' +
        pts.map(function (x) {
          return '<a href="#/huyet/' + esc(x.id) + '" class="' + (x.id === p.id ? 'on' : '') + '"><span class="code">' + esc(x.code) + '</span><span>' + esc(x.name) + '</span><span class="han">' + esc(x.han || '') + '</span></a>';
        }).join('') + '</div></section>';
    }
    // nhom
    var nh = NHOM_BY_POINT.get(p.id) || [];
    if (nh.length) {
      aside += '<section class="panel"><h2><span class="ic">★</span>Nhóm kinh điển</h2><div class="chips">' + nh.map(function (id) {
        var n = nhomBy.get(id); return n ? chip('#/nhom/' + id, n.ten) : '';
      }).join('') + '</div></section>';
    }
    // related symptoms
    var tcs = TC_BY_POINT.get(p.id) || [];
    if (tcs.length) {
      var shown = tcs.slice(0, 14);
      aside += '<section class="panel"><h2><span class="ic">Rx</span>Nhóm triệu chứng liên quan</h2><div class="chips">' +
        shown.map(function (id) { var t = tcBy.get(id); return t ? chip('#/trieu-chung/' + id, t.ten, t.so) : ''; }).join('') +
        (tcs.length > shown.length ? '<span class="chip mut">+' + (tcs.length - shown.length) + ' nhóm khác</span>' : '') + '</div></section>';
    }

    app.innerHTML = '<div class="wrap">' + head + '<div class="pt-grid"><div class="pt-main">' + main + '</div><aside class="pt-aside">' + aside + '</aside></div></div>';

    // image behaviour
    if (imgs.length) {
      var imgEl = document.getElementById('ptImg'), capEl = document.getElementById('imgCap'), box = document.getElementById('imgBox');
      imgs.forEach(function (im, i) {
        var b = app.querySelector('.imgtabs [data-img="' + i + '"]');
        b.addEventListener('click', function () {
          app.querySelectorAll('.imgtabs button').forEach(function (x) { x.classList.toggle('on', x === b); });
          imgEl.src = im.src; imgEl.alt = 'Hình định vị ' + p.name; capEl.textContent = im.cap || '';
        });
      });
      imgEl.addEventListener('error', function () { box.style.display = 'none'; });
      box.addEventListener('click', function () { if (imgEl.naturalWidth) openLB(imgEl.src, imgEl.alt); });
    }
    return true;
  }

  function viewKinhList() {
    var html = '<div class="wrap"><div class="crumb"><a href="#/">Huyệt Vị</a><i>›</i><span>Kinh mạch</span></div>' +
      '<div class="sec-h"><h2 style="font-size:26px">14 kinh mạch &amp; kỳ huyệt</h2><p>12 kinh chính, Nhâm mạch, Đốc mạch và huyệt ngoài kinh</p></div>' +
      '<div class="grid g-kinh" style="padding-bottom:40px">';
    KINH.forEach(function (k) {
      html += '<a class="card kinh-card' + (k.k === 'EX' ? ' extra' : '') + '" href="#/kinh/' + esc(k.k) + '">' +
        '<h3><span class="k">' + esc(k.k) + '</span> ' + esc(k.ten) + '</h3>' +
        '<div class="sub">' + esc(k.tenDay) + '</div>' +
        '<div class="row">' + badge(k.so + ' huyệt', 'jade') + (k.gio ? badge(k.gio) : '') + (k.amDuong ? badge(k.tayChan + ' · ' + k.amDuong) : '') + '</div>' +
        (k.hanh && k.k !== 'EX' ? '<div class="line">' + esc(k.hanh) + '</div>' : '') + '</a>';
    });
    html += '</div></div>';
    app.innerHTML = html;
  }

  function viewKinh(k) {
    var kn = kinhBy.get(k);
    if (!kn) return notFound('Không tìm thấy kinh ' + k);
    var pts = PTS_BY_KINH.get(k) || [];
    var html = '<div class="wrap"><div class="crumb"><a href="#/">Huyệt Vị</a><i>›</i><a href="#/kinh">Kinh mạch</a><i>›</i><span>' + esc(kn.ten) + '</span></div>' +
      '<div class="pt-head"><span class="code">' + esc(kn.k) + '</span><h1>' + esc(kn.ten) + '</h1><span class="py">' + esc(kn.tenDay) + '</span></div>' +
      '<div class="pt-meta">' + badge(kn.so + ' huyệt', 'jade') + (kn.coQuan ? badge('Tạng phủ: ' + kn.coQuan) : '') +
      (kn.amDuong ? badge('Thuộc ' + kn.amDuong + ' · ' + kn.tayChan) : '') + (kn.gio ? badge(kn.gio, 'gold') : '') + '</div>';
    if (pts.length && pts[0].loTrinh) {
      html += '<section class="panel"><h2><span class="ic">∿</span>Lộ trình kinh mạch</h2><p>' + esc(pts[0].loTrinh) + '</p></section>';
    }
    html += '<div class="sec-h" style="margin-top:8px"><h2 style="font-size:20px">Danh sách huyệt theo thứ tự</h2></div>' +
      '<div style="padding-bottom:40px">' + plist(pts, '') + '</div></div>';
    app.innerHTML = html;
  }

  function viewTcList() {
    var html = '<div class="wrap"><div class="crumb"><a href="#/">Huyệt Vị</a><i>›</i><span>Triệu chứng</span></div>' +
      '<div class="sec-h"><h2 style="font-size:26px">Nhóm huyệt theo triệu chứng</h2><p>' + TC.length + ' nhóm · gộp từ ' + (META.counts.trieuChungGoc || 141) + ' mục chỉ định trong dữ liệu nguồn</p></div>' +
      '<div class="tool"><input id="tq" type="search" placeholder="Lọc triệu chứng…" autocomplete="off"><span class="count" id="tcount"></span></div>' +
      '<div class="tcgrid" id="tl" style="padding-bottom:40px"></div></div>';
    app.innerHTML = html;
    var tq = document.getElementById('tq');
    function draw() {
      var nq = norm(tq.value.trim());
      var rows = TC.filter(function (t) {
        if (!nq) return true;
        return norm(t.ten + ' ' + (t.biet || []).join(' ') + ' ' + (t.items || []).join(' ')).indexOf(nq) >= 0;
      });
      document.getElementById('tcount').textContent = rows.length + ' / ' + TC.length + ' nhóm';
      document.getElementById('tl').innerHTML = rows.map(function (t) {
        return '<a class="tcitem" href="#/trieu-chung/' + esc(t.id) + '"><span class="dot"></span><span class="t">' + esc(t.ten) + '</span><span class="n">' + esc(t.so) + ' huyệt</span></a>';
      }).join('') || '<p class="mut">Không có nhóm phù hợp.</p>';
    }
    tq.addEventListener('input', draw);
    draw();
  }

  function viewTc(id) {
    var t = tcBy.get(id);
    if (!t) return notFound('Không tìm thấy nhóm triệu chứng ' + id);
    var pts = t.huyet.map(function (c) { return byId.get(c); }).filter(Boolean);
    var html = '<div class="wrap"><div class="crumb"><a href="#/">Huyệt Vị</a><i>›</i><a href="#/trieu-chung">Triệu chứng</a><i>›</i><span>' + esc(t.ten) + '</span></div>' +
      '<div class="pt-head"><h1>' + esc(t.ten) + '</h1></div>' +
      '<div class="pt-meta">' + badge(t.so + ' huyệt', 'jade') + (t.biet || []).map(function (b) { return badge(b); }).join('') + '</div>';
    html += '<section class="panel"><h2><span class="ic">Rx</span>Chỉ định gốc trong dữ liệu</h2><div class="chips">' +
      t.items.map(function (it) { return '<span class="chip">' + esc(it) + '</span>'; }).join('') + '</div>' +
      '<div class="note">Danh sách huyệt bên dưới gồm mọi huyệt có ít nhất một trong các chỉ định trên trong hồ sơ nguồn (Bác sĩ Lê Trọng Duy – đối chiếu WHO/KMCRIC/NRICM và phác đồ Bộ Y tế).</div></section>';
    if ((t.benh || []).length) {
      html += '<section class="panel"><h2><span class="ic">+</span>Bệnh &amp; phác đồ liên quan</h2><div class="chips">' +
        t.benh.map(function (bid) { var b = benhBy.get(bid); return b ? chip('#/benh/' + bid, b.ten, b.huyet.length + ' huyệt', 'blue') : ''; }).join('') + '</div></section>';
    }
    html += '<div class="sec-h" style="margin-top:8px"><h2 style="font-size:20px">Huyệt chủ trị</h2><p>' + pts.length + ' huyệt</p></div>' +
      '<div style="padding-bottom:40px">' + plist(pts, '') + '</div></div>';
    app.innerHTML = html;
  }

  function viewBenhList() {
    var html = '<div class="wrap"><div class="crumb"><a href="#/">Huyệt Vị</a><i>›</i><span>Bệnh &amp; phác đồ</span></div>' +
      '<div class="sec-h"><h2 style="font-size:26px">Bệnh &amp; phác đồ Bộ Y tế</h2><p>' + BENH.length + ' bệnh · ' + sum(BENH.map(function (b) { return b.the.length; })) + ' thể bệnh</p></div>' +
      '<div class="tool"><input id="bq" type="search" placeholder="Lọc theo tên bệnh hoặc thể bệnh…" autocomplete="off"><span class="count" id="bcount"></span></div>' +
      '<div class="grid g-cards" id="bl" style="padding-bottom:40px"></div></div>';
    app.innerHTML = html;
    var bq = document.getElementById('bq');
    function draw() {
      var nq = norm(bq.value.trim());
      var rows = BENH.filter(function (b) {
        if (!nq) return true;
        return norm(b.ten + ' ' + b.the.map(function (t) { return t.ten; }).join(' ')).indexOf(nq) >= 0;
      });
      document.getElementById('bcount').textContent = rows.length + ' / ' + BENH.length + ' bệnh';
      document.getElementById('bl').innerHTML = rows.map(function (b) {
        return '<a class="card" href="#/benh/' + esc(b.id) + '"><h3>' + esc(b.ten) + '</h3>' +
          '<div class="row">' + b.nguon.map(nguonBadge).join(' ') + badge(b.the.length + ' thể') + badge(b.huyet.length + ' huyệt', 'jade') + '</div>' +
          '<div class="line">' + esc(b.the.map(function (t) { return t.ten.replace(/^\d+\.\s*/, ''); }).join(' · ')) + '</div></a>';
      }).join('') || '<p class="mut">Không có bệnh phù hợp.</p>';
    }
    bq.addEventListener('input', draw);
    draw();
  }
  function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }

  function viewBenh(id) {
    var b = benhBy.get(id);
    if (!b) return notFound('Không tìm thấy bệnh ' + id);
    var html = '<div class="wrap narrow"><div class="crumb"><a href="#/">Huyệt Vị</a><i>›</i><a href="#/benh">Bệnh &amp; phác đồ</a><i>›</i><span>' + esc(b.ten) + '</span></div>' +
      '<div class="pt-head"><h1>' + esc(b.ten) + '</h1></div>' +
      '<div class="pt-meta">' + b.nguon.map(nguonBadge).join(' ') + badge(b.the.length + ' thể', 'jade') + badge(b.huyet.length + ' huyệt') + '</div>' +
      '<section class="panel"><h2><span class="ic">i</span>Phạm vi trích dẫn</h2><p class="small">Các đoạn dưới đây là phần nêu huyệt trong hướng dẫn chẩn đoán – điều trị của Bộ Y tế (điều trị không dùng thuốc) theo từng thể bệnh; giữ nguyên ngữ cảnh và điều kiện gia giảm của nguồn. Bấm mã huyệt để mở hồ sơ huyệt.</p></section>';
    b.the.forEach(function (th, i) {
      html += '<div class="the"><h3>' + esc(th.ten === 'Chung' ? 'Phác đồ chung' : th.ten) + '</h3>' +
        '<div class="chips" style="margin:8px 0 4px">' + th.huyet.map(function (c) {
          var p = byId.get(c);
          return p ? '<a class="chip" href="#/huyet/' + esc(c) + '">' + esc(p.name) + ' <b>' + esc(c) + '</b></a>' : '';
        }).join('') + '</div>';
      th.items.forEach(function (it) {
        html += (it.boiCanh ? '<div class="ctx">' + esc(it.boiCanh) + '</div>' : '') +
          '<div class="trich">' + linkifyCodes(it.trich) + '</div>' +
          '<div class="ref">' + esc([it.id, it.viTri].filter(Boolean).join(' · ')) + '</div>' +
          (it.ghiChu || []).map(function (g) { return '<div class="ednote">Ghi chú: ' + esc(g) + '</div>'; }).join('');
      });
      html += '</div>';
    });
    html += '<div style="height:30px"></div></div>';
    app.innerHTML = html;
  }

  function viewNhomList() {
    var html = '<div class="wrap"><div class="crumb"><a href="#/">Huyệt Vị</a><i>›</i><span>Nhóm kinh điển</span></div>' +
      '<div class="sec-h"><h2 style="font-size:26px">Nhóm huyệt kinh điển</h2><p>Bộ huyệt đặc biệt theo học thuyết kinh điển (Tứ tổng, Ngũ du, Nguyên lạc, Khích, Du – Mộ, Hạ hợp, Bát hội, Bát mạch giao hội…)</p></div>' +
      '<div class="grid g-cards" style="padding-bottom:40px">' + NHOM.map(function (n) {
        return '<a class="card" href="#/nhom/' + esc(n.id) + '"><h3>' + esc(n.ten) + '</h3><div class="sub">' + esc(n.note) + '</div>' +
          '<div class="row">' + badge(n.items.length + ' huyệt', n.kind === 'tham-khao' ? 'gold' : 'jade') + '</div></a>';
      }).join('') + '</div></div>';
    app.innerHTML = html;
  }

  function viewNhom(id) {
    var n = nhomBy.get(id);
    if (!n) return notFound('Không tìm thấy nhóm ' + id);
    var html = '<div class="wrap"><div class="crumb"><a href="#/">Huyệt Vị</a><i>›</i><a href="#/nhom">Nhóm kinh điển</a><i>›</i><span>' + esc(n.ten) + '</span></div>' +
      '<div class="pt-head"><h1>' + esc(n.ten) + '</h1></div>' +
      '<div class="pt-meta">' + badge(n.items.length + ' huyệt', n.kind === 'tham-khao' ? 'gold' : 'jade') + badge(n.kind === 'tham-khao' ? 'Nhóm tham khảo' : 'Huyệt kinh điển') + '</div>' +
      '<section class="panel"><p>' + esc(n.note) + '</p></section>' +
      '<div class="plist" style="margin-bottom:40px">' + n.items.map(function (it) {
        var p = byId.get(it.id) || {};
        return '<a class="prow" href="#/huyet/' + esc(it.id) + '">' +
          '<span class="code">' + esc(it.id) + '</span>' +
          '<span class="nm">' + esc(p.name || it.id) + (p.han ? '<small class="han">' + esc(p.han) + '</small>' : '') + '</span>' +
          '<span class="kk">' + esc((kinhBy.get(p.k) || {}).ten || '') + '</span>' +
          '<span class="vv">' + esc(it.hocVi || '') + '</span>' +
          '<span class="zz">' + esc(it.desc || '') + '</span></a>';
      }).join('') + '</div></div>';
    app.innerHTML = html;
  }

  function viewSearch(q) {
    var res = searchAll(q);
    var groups = {};
    res.forEach(function (r) { (groups[r.e.type] = groups[r.e.type] || []).push(r); });
    var html = '<div class="wrap"><div class="crumb"><a href="#/">Huyệt Vị</a><i>›</i><span>Tìm kiếm</span></div>' +
      '<div class="pt-head"><h1>Kết quả cho “' + esc(q) + '”</h1></div>' +
      '<div class="pt-meta">' + badge(res.length + ' kết quả', 'jade') + '</div>';
    var order = ['huyet', 'trieu-chung', 'benh', 'nhom', 'kinh'];
    order.forEach(function (t) {
      var arr = groups[t]; if (!arr || !arr.length) return;
      html += '<section class="sec" style="padding-top:6px"><div class="sec-h"><h2 style="font-size:20px">' + esc(TYPE_LABEL[t]) + '</h2><p>' + arr.length + ' kết quả</p></div>';
      if (t === 'huyet') {
        html += plist(arr.map(function (r) { return r.e.n; }), q);
      } else if (t === 'trieu-chung') {
        html += '<div class="tcgrid">' + arr.map(function (r) { return '<a class="tcitem" href="#/trieu-chung/' + esc(r.e.id) + '"><span class="dot"></span><span class="t">' + esc(r.e.name) + '</span><span class="n">' + esc(r.e.sub) + '</span></a>'; }).join('') + '</div>';
      } else {
        html += '<div class="grid g-cards">';
        if (t === 'benh') {
          arr.forEach(function (r) {
            var b = r.e.n;
            html += '<a class="card" href="#/benh/' + esc(b.id) + '"><h3>' + esc(b.ten) + '</h3><div class="row">' + b.nguon.map(nguonBadge).join(' ') + badge(b.the.length + ' thể') + badge(b.huyet.length + ' huyệt', 'jade') + '</div></a>';
          });
        } else {
          arr.forEach(function (r) {
            html += '<a class="card" href="' + hrefFor(r.e) + '"><h3>' + esc(r.e.name) + '</h3><div class="sub">' + esc(r.e.sub || '') + '</div></a>';
          });
        }
        html += '</div>';
      }
      html += '</section>';
    });
    if (!res.length) {
      html += '<section class="panel"><p>Không tìm thấy kết quả cho “' + esc(q) + '”.</p><p class="note">Thử tên huyệt không dấu (vd: <b>hop coc</b>, <b>tuc tam ly</b>), mã huyệt (vd: <b>LI4</b>, <b>ST36</b>), tên triệu chứng (vd: <b>mat ngu</b>) hoặc tên bệnh (vd: <b>tang huyet ap</b>).</p></section>';
    }
    html += '<div style="height:40px"></div></div>';
    app.innerHTML = html;
  }

  function notFound(msg) {
    app.innerHTML = '<div class="wrap narrow"><div class="panel" style="margin-top:30px"><h2 style="font-size:20px">Không tìm thấy</h2><p>' + esc(msg) + '</p><p><a href="#/">← Về trang chính</a></p></div></div>';
  }

  // ---- router -------------------------------------------------------------
  var barBinding = null;

  function route() {
    var h = location.hash.replace(/^#\/?/, '');
    var qi = h.indexOf('?'); if (qi >= 0) h = h.slice(0, qi);
    var parts = h.split('/');
    var sec = decodeURIComponent(parts[0] || '');
    var id = parts[1] != null ? decodeURIComponent(parts.slice(1).join('/')) : '';
    var ok = true;

    if (sec === '' ) ok = viewHome();
    else if (sec === 'huyet' && !id) viewHuyetList();
    else if (sec === 'huyet') ok = viewPoint(id);
    else if (sec === 'kinh' && !id) viewKinhList();
    else if (sec === 'kinh') ok = viewKinh(id);
    else if (sec === 'trieu-chung' && !id) viewTcList();
    else if (sec === 'trieu-chung') ok = viewTc(id);
    else if (sec === 'benh' && !id) viewBenhList();
    else if (sec === 'benh') ok = viewBenh(id);
    else if (sec === 'nhom' && !id) viewNhomList();
    else if (sec === 'nhom') ok = viewNhom(id);
    else if (sec === 'tim') viewSearch(id);
    else notFound('Đường dẫn không hợp lệ.');

    // top-level tab highlight
    var tabKey = sec === 'huyet' || sec === 'tim' ? 'huyet' : sec;
    document.querySelectorAll('.tabs a').forEach(function (a) {
      a.classList.toggle('on', a.getAttribute('data-tab') === tabKey);
    });
    if (sec !== '') window.scrollTo(0, 0);
    if (barBinding) barBinding.close();
  }

  // ---- boot ---------------------------------------------------------------
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    var b = document.getElementById('themeBtn');
    if (b) b.textContent = t === 'dark' ? '☀' : '☾';
  }
  var savedTheme = 'light';
  try { savedTheme = localStorage.getItem('huyetvi_theme') || 'light'; } catch (e) {}
  applyTheme(savedTheme);
  document.getElementById('themeBtn').addEventListener('click', function () {
    var cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(cur);
    try { localStorage.setItem('huyetvi_theme', cur); } catch (e) {}
  });

  // footer
  (function () {
    var c = META.counts || {};
    var ng = (META.nguon || []).map(function (s) { return '<span><b>' + esc(s.ten.split('–')[0].trim()) + '</b> – <a href="' + esc(s.url) + '" target="_blank" rel="noopener">nguồn</a></span>'; }).join('');
    document.getElementById('foot').innerHTML =
      '<div><b>Huyệt Vị</b> · ' + esc(c.huyet) + ' huyệt (' + esc(c.kinhHuyet) + ' kinh huyệt + ' + esc(c.kyHuyet) + ' kỳ huyệt) · ' + esc(c.benh) + ' bệnh/' + esc(c.the) + ' thể · ' + esc(c.trieuChung) + ' nhóm triệu chứng · ' + esc(c.nhom) + ' nhóm kinh điển · dữ liệu dựng ' + esc(META.built || '') + '</div>' +
      '<div>' + ng + '</div>' +
      '<div>Thông tin phục vụ tra cứu, học tập — không thay thế việc khám, chẩn đoán và chỉ định của bác sĩ. Không tự châm cứu tại nhà.</div>';
  })();

  barBinding = bindSearch(document.getElementById('qBar'), document.getElementById('sugBar'));

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && !lb.hidden) { lb.hidden = true; lb.querySelector('img').src = ''; return; }
    if (ev.key === '/' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      var t = ev.target, tag = (t.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || (t && t.isContentEditable)) return;
      var qb = document.getElementById('qBar');
      if (qb) { ev.preventDefault(); qb.focus(); qb.select(); }
    }
  });

  window.addEventListener('hashchange', route);
  route();

  // test hooks
  window.__HV = { search: searchAll, norm: norm, P: P, byId: byId };
})();
