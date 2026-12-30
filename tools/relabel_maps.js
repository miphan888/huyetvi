/* relabel_maps.js — Vietnamese labels for every acupoint map (build-time, Playwright/Chrome).
   Input : sources/maps_raw.json (sanitized vmd SVGs, code labels) + sources/merged.json (names)
   Output: data/maps.js  window.HUYET_MAPS={CODE:"<svg…>"}

   Rules
   - The base figure, dots, red pin and the "CODE • Tên" label of the current point stay as the source.
   - Each neighbour keeps its source code label by default; where a Vietnamese name fits cleanly next to
     the dot it replaces the code (measured getBBox, greedy placement, zero overlaps, no leader lines).
   - On maps with <= 60 points every label tries the Vietnamese name; on dense trunk/back maps
     (>= 61 labels, and >= 46 for non-current kinhs) only the CURRENT kinh's points get Vietnamese
     names, the other kinhs keep the small source codes. Tooltips always carry "CODE · Tên tiếng Việt". */
const path = require('path');
const fs = require('fs');
const { chromium } = require('C:/Users/miphan/Nova/connector-search/node_modules/playwright');

const ROOT = path.resolve(__dirname, '..');
const RAW = path.join(ROOT, 'sources', 'maps_raw.json');
const MERGED = path.join(ROOT, 'sources', 'merged.json');
const OUT = path.join(ROOT, 'data', 'maps.js');

const PAL = { LU: '#0e7490', LI: '#b45309', ST: '#be185d', SP: '#6d28d9', HT: '#dc2626', SI: '#c2410c', BL: '#0369a1', KI: '#4338ca', PC: '#9f1239', TE: '#7c3aed', GB: '#15803d', LR: '#0f766e', CV: '#9a3412', GV: '#1d4ed8', EX: '#475569' };

(async () => {
  const raw = JSON.parse(fs.readFileSync(RAW, 'utf8'));
  const merged = JSON.parse(fs.readFileSync(MERGED, 'utf8'));
  const pts = {};
  for (const p of merged.points) pts[p.code] = { name: p.name, k: p.k };

  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 600, height: 800 } });
  await page.setContent('<!doctype html><html><body style="margin:0"><div id="w" style="width:420px;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',system-ui,sans-serif"></div></body></html>');
  await page.evaluate(({ pts, PAL }) => { window.__PTS = pts; window.__PAL = PAL; }, { pts, PAL });
  await page.addScriptTag({ content: 'window.__RAW=' + JSON.stringify(raw) + ';' });

  const result = await page.evaluate(() => {
    const NS = 'http://www.w3.org/2000/svg';
    const wrap = document.getElementById('w');
    const SLACK = 1.07, PAD = 1.4;
    const out = { maps: {}, stats: { maps: 0, vn: 0, code: 0, mapsAllVn: 0, mapsMixed: 0 } };
    const inter = (a, b) => !(a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1]);
    const inflate = (r, d) => [r[0] - d, r[1] - d, r[2] + d, r[3] + d];

    for (const code of Object.keys(window.__RAW)) {
      wrap.innerHTML = window.__RAW[code];
      const svg = wrap.querySelector('svg');
      svg.style.width = '420px'; svg.style.height = '455px'; svg.style.display = 'block';
      const anchors = Array.from(svg.querySelectorAll('a[href^="#/huyet/"]'));
      const nAll = anchors.length;
      const curK = (window.__PTS[code] || {}).k || '';
      const FS = nAll >= 61 ? 7.3 : (nAll >= 46 ? 6.9 : 7.4);

      // ---- anchors: rewrite tooltips, decide who may be relabelled in Vietnamese
      const items = [];
      for (const a of anchors) {
        const c = a.getAttribute('href').split('/').pop();
        const circle = a.querySelector('circle');
        if (!circle) continue;
        const cx = parseFloat(circle.getAttribute('cx')), cy = parseFloat(circle.getAttribute('cy'));
        const info = window.__PTS[c] || { name: c, k: 'EX' };
        const titleEl = a.querySelector('title');
        if (titleEl) titleEl.textContent = c + ' · ' + info.name + ' — chạm để mở hồ sơ';
        const textEl = a.querySelector('text');
        const mayVn = (nAll < 61) || (info.k === curK);
        items.push({ code: c, name: info.name, cx, cy, k: info.k, anchorEl: a, textEl, mayVn, vn: false });
      }

      // ---- long static texts: squeeze into the 420 frame
      for (const t of svg.querySelectorAll('text')) {
        if (t.closest('a')) continue;
        try {
          const bb = t.getBBox();
          if (bb.width > 408) { t.setAttribute('textLength', '404'); t.setAttribute('lengthAdjust', 'spacingAndGlyphs'); }
        } catch (e) {}
      }

      // ---- base obstacles (non-anchor texts, pin, pin label rect, all dot circles)
      const obst = [];
      for (const t of svg.querySelectorAll('text')) {
        if (t.closest('a') || t.closest('g.vnl')) continue;
        try { const bb = t.getBBox(); if (bb.width > 0) obst.push([bb.x - 1, bb.y - 1, bb.x + bb.width + 1, bb.y + bb.height + 1]); } catch (e) {}
      }
      const pin = svg.querySelector('circle[fill="#dc2626"]');
      if (pin) { const px = parseFloat(pin.getAttribute('cx')), py = parseFloat(pin.getAttribute('cy')); obst.push([px - 13, py - 13, px + 13, py + 13]); }
      for (const rc of svg.querySelectorAll('rect[fill="#7f1d1d"]')) {
        const x = parseFloat(rc.getAttribute('x')), y = parseFloat(rc.getAttribute('y')), w = parseFloat(rc.getAttribute('width')), h = parseFloat(rc.getAttribute('height'));
        obst.push([x - 2, y - 2, x + w + 2, y + h + 2]);
      }
      for (const it of items) obst.push([it.cx - 6.6, it.cy - 6.6, it.cx + 6.6, it.cy + 6.6]);
      const B = [8, 8, 412, 447];

      // ---- text metrics (real getBBox)
      const meas = {};
      for (const side of ['start', 'end']) {
        const t = document.createElementNS(NS, 'text');
        t.setAttribute('text-anchor', side === 'end' ? 'end' : 'start');
        t.setAttribute('font-size', FS); t.setAttribute('font-weight', '700');
        t.setAttribute('x', '0'); t.setAttribute('y', '0'); t.textContent = 'Thượng Liêm Hợp Cốc';
        svg.appendChild(t); const bb = t.getBBox(); t.remove();
        meas[side] = { y: bb.y, h: bb.height };
      }
      const FSC = 8.3; // small source-style code label
      const meter = document.createElementNS(NS, 'text');
      meter.setAttribute('font-weight', '700'); meter.setAttribute('x', '0'); meter.setAttribute('y', '0');
      svg.appendChild(meter);
      for (const it of items) {
        meter.setAttribute('font-size', FS); meter.textContent = it.name;
        meter.setAttribute('text-anchor', 'start'); it.w = meter.getBBox().width * SLACK + PAD;
        meter.setAttribute('text-anchor', 'end'); it.wEnd = Math.abs(meter.getBBox().x) * SLACK + PAD;
        meter.setAttribute('font-size', FSC); meter.textContent = it.code;
        meter.setAttribute('text-anchor', 'start'); it.cw = meter.getBBox().width * SLACK + PAD;
        meter.setAttribute('text-anchor', 'end'); it.cwEnd = Math.abs(meter.getBBox().x) * SLACK + PAD;
      }
      meter.remove();
      const topY = Math.min(meas.start.y, meas.end.y), botOff = Math.max(meas.start.y + meas.start.h, meas.end.y + meas.end.h);
      const rectFor = (x, y, it, anchor, codeLabel) => {
        const w = codeLabel ? (anchor === 'end' ? it.cwEnd : it.cw) : (anchor === 'end' ? it.wEnd : it.w);
        const x0 = anchor === 'end' ? x - w : x;
        return [x0, y + topY, x0 + w, y + botOff];
      };
      const placed = [];
      const fits = (r) => {
        if (r[0] < B[0] || r[2] > B[2] || r[1] < B[1] || r[3] > B[3]) return false;
        for (const o of obst) if (inter(r, o)) return false;
        for (const p of placed) if (inter(r, inflate(p, 1.0))) return false;
        return true;
      };

      // ---- place labels (top to bottom): Vietnamese name first when allowed, else / fallback the code
      const ordered = items.slice().sort((a, b) => (a.cy - b.cy) || (a.cx - b.cx));
      const labelItems = [];
      for (const it of ordered) {
        const cx = it.cx, cy = it.cy;
        const dys = [2.6, -4.5, 9.6, -11, 15, -16.5, 20.5, -22, 26, -27.5, 31, -32];
        let chosen = null;
        const tryKind = (codeLabel) => {
          for (const dx of [8, 13, 18]) {
            for (const dy of dys) {
              for (const side of ['start', 'end']) {
                const x = side === 'start' ? cx + dx : cx - dx;
                const r = rectFor(x, cy + dy, it, side, codeLabel);
                if (fits(r)) { chosen = { x, y: cy + dy, anc: side, rect: r, codeLabel }; return true; }
              }
            }
          }
          return false;
        };
        if (it.mayVn && tryKind(false)) { /* Vietnamese name placed */ }
        else if (!tryKind(true)) { chosen = null; }
        if (chosen) {
          placed.push(chosen.rect);
          it.kind = chosen.codeLabel ? 'code' : 'vn';
          it.x = chosen.x; it.y = chosen.y; it.anc = chosen.anc;
          if (it.textEl) it.textEl.remove();
          labelItems.push(it);
        } else if (it.textEl) {
          it.textEl.remove(); // no room: dot stays, tooltip carries the Vietnamese name
        }
      }

      // ---- append the label group (links preserved)
      const vn = items.filter(x => x.kind === 'vn');
      if (labelItems.length) {
        const g = document.createElementNS(NS, 'g');
        g.setAttribute('class', 'vnl');
        for (const it of labelItems) {
          const a = document.createElementNS(NS, 'a');
          a.setAttribute('href', '#/huyet/' + it.code);
          const t = document.createElementNS(NS, 'text');
          t.setAttribute('x', it.x.toFixed(1)); t.setAttribute('y', it.y.toFixed(1));
          t.setAttribute('text-anchor', it.anc);
          t.setAttribute('font-size', (it.kind === 'code' ? FSC : FS).toFixed(1)); t.setAttribute('font-weight', '700');
          t.setAttribute('fill', it.kind === 'code' ? '#0f766e' : (window.__PAL[it.k] || '#475569'));
          t.setAttribute('stroke', '#fffdf8'); t.setAttribute('stroke-width', it.kind === 'code' ? '2' : '2.4');
          t.setAttribute('stroke-linejoin', 'round'); t.setAttribute('paint-order', 'stroke');
          t.setAttribute('style', 'cursor:pointer');
          t.textContent = it.kind === 'code' ? it.code : it.name;
          if (it.kind === 'code') t.setAttribute('class', 'cl');
          a.appendChild(t); g.appendChild(a);
        }
        svg.appendChild(g);
      }
      out.stats.vn += vn.length;
      out.stats.code += labelItems.filter(x => x.kind === 'code').length;
      out.stats.none = (out.stats.none || 0) + (items.length - labelItems.length);
      if (vn.length === items.length) out.stats.mapsAllVn++; else out.stats.mapsMixed++;
      out.perMap = out.perMap || {};
      out.perMap[code] = { n: items.length, vn: vn.length };
      svg.removeAttribute('style'); // don't pers\u00edst the 420x455 build-time sizing (CSS sizes the svg)
      out.maps[code] = new XMLSerializer().serializeToString(svg).replace(/ xmlns="http:\/\/www\.w3\.org\/2000\/svg"/, '');
      out.stats.maps++;
    }
    return out;
  });

  fs.writeFileSync(OUT, 'window.HUYET_MAPS=' + JSON.stringify(result.maps) + ';\n', 'utf8');
  const pm = Object.entries(result.perMap || {}).map(([c, v]) => [c, v.n, v.vn]);
  console.log('maps', result.stats.maps, '| Vietnamese names placed', result.stats.vn, '| small code labels', result.stats.code, '| unlabelled dots', result.stats.none,
    '| maps all-Vietnamese', result.stats.mapsAllVn, '| mixed', result.stats.mapsMixed, '| size', (fs.statSync(OUT).size / 1e6).toFixed(2), 'MB');
  console.log('fewest vn share', JSON.stringify(pm.filter(x => x[1] > 8).sort((a, b) => (a[2] / a[1]) - (b[2] / b[1])).slice(0, 8).map(x => [x[0], x[2] + '/' + x[1]])));
  await browser.close();
})();
