/* relabel_maps.js — Vietnamese labels for every acupoint map (build-time, Playwright/Chrome).
   Input : sources/maps_raw.json (sanitized vmd SVGs, code labels) + sources/merged.json (names)
   Output: data/maps.js  window.HUYET_MAPS={CODE:"<svg…>"}
   Runs the label placement in the browser so text widths/heights are the real measured getBBox() values. */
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
  const page = await browser.newPage({ viewport: { width: 500, height: 700 } });
  await page.setContent('<!doctype html><html><body style="margin:0"><div id="w" style="width:420px;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',system-ui,sans-serif"></div></body></html>');
  await page.evaluate(({ pts, PAL }) => { window.__PTS = pts; window.__PAL = PAL; }, { pts, PAL });
  await page.addScriptTag({ content: 'window.__RAW=' + JSON.stringify(raw) + ';' });

  const result = await page.evaluate(() => {
    const NS = 'http://www.w3.org/2000/svg';
    const wrap = document.getElementById('w');
    const SLACK = 1.06; // font differences between Segoe UI / SF Pro
    const PAD = 1.2;
    const out = { maps: {}, stats: { maps: 0, callouts: 0, overlaps: 0 } };

    function inter(a, b) { return !(a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1]); }
    function inflate(r, d) { return [r[0] - d, r[1] - d, r[2] + d, r[3] + d]; }

    for (const code of Object.keys(window.__RAW)) {
      wrap.innerHTML = window.__RAW[code];
      const svg = wrap.querySelector('svg');
      svg.style.width = '420px'; svg.style.height = '455px'; svg.style.display = 'block';
      const anchors = Array.from(svg.querySelectorAll('a[href^="#/huyet/"]'));
      const FS = anchors.length > 55 ? 6.8 : 7.4;
      const Halo = 2.4;

      // ---- gather labels, strip code texts, rewrite titles
      const labels = [];
      for (const a of anchors) {
        const c = a.getAttribute('href').split('/').pop();
        const circle = a.querySelector('circle');
        if (!circle) continue;
        const cx = parseFloat(circle.getAttribute('cx')), cy = parseFloat(circle.getAttribute('cy'));
        const info = window.__PTS[c] || { name: c, k: 'EX' };
        const titleEl = a.querySelector('title');
        if (titleEl) titleEl.textContent = c + ' · ' + info.name + ' — chạm để mở hồ sơ';
        const txt = a.querySelector('text');
        if (txt) txt.remove();
        labels.push({ code: c, name: info.name, cx, cy, k: info.k });
      }

      // ---- obstacles: every non-label text bbox (title, legend, region notes, pin label), pin dot, pin label rect, dots
      const obst = [];
      for (const t of svg.querySelectorAll('text')) {
        if (t.closest('g.vnl')) continue;
        try { const bb = t.getBBox(); obst.push([bb.x - 1, bb.y - 1, bb.x + bb.width + 1, bb.y + bb.height + 1]); } catch (e) {}
      }
      const pin = svg.querySelector('circle[fill="#dc2626"]');
      if (pin) { const cx = parseFloat(pin.getAttribute('cx')), cy = parseFloat(pin.getAttribute('cy')); obst.push([cx - 13, cy - 13, cx + 13, cy + 13]); }
      for (const rc of svg.querySelectorAll('rect[fill="#7f1d1d"]')) {
        const x = parseFloat(rc.getAttribute('x')), y = parseFloat(rc.getAttribute('y')), w = parseFloat(rc.getAttribute('width')), h = parseFloat(rc.getAttribute('height'));
        obst.push([x - 2, y - 2, x + w + 2, y + h + 2]);
      }
      for (const l of labels) obst.push([l.cx - 6.6, l.cy - 6.6, l.cx + 6.6, l.cy + 6.6]);
      // viewport frame borders (keep 3px inside the dashed frame)
      const B = [8, 8, 412, 447];

      // ---- measure text boxes for both anchor sides
      const meas = { start: null, end: null };
      for (const side of ['start', 'end']) {
        const t = document.createElementNS(NS, 'text');
        t.setAttribute('text-anchor', side === 'end' ? 'end' : 'start');
        t.setAttribute('font-size', FS); t.setAttribute('font-weight', '700');
        t.setAttribute('x', '0'); t.setAttribute('y', '0');
        t.textContent = 'Thượng Liêm Hợp Cốc';
        svg.appendChild(t);
        const bb = t.getBBox();
        t.remove();
        // relative box per side (use a common width for measuring offsets; width scales linearly)
        meas[side] = { x: bb.x, y: bb.y, h: bb.height };
      }

      // measure each label width (single text element reused)
      const meter = document.createElementNS(NS, 'text');
      meter.setAttribute('font-size', FS); meter.setAttribute('font-weight', '700'); meter.setAttribute('x', '0'); meter.setAttribute('y', '0');
      svg.appendChild(meter);
      for (const l of labels) {
        meter.textContent = l.name;
        meter.setAttribute('text-anchor', 'start');
        l.w = meter.getBBox().width * SLACK + PAD;
        meter.setAttribute('text-anchor', 'end');
        l.wEnd = Math.abs(meter.getBBox().x) * SLACK + PAD;
      }
      meter.remove();
      const topY = Math.min(meas.start.y, meas.end.y), botOff = Math.max(meas.start.y + meas.start.h, meas.end.y + meas.end.h);

      function rectFor(x, y, l, anchor) {
        const w = anchor === 'end' ? l.wEnd : l.w;
        const x0 = anchor === 'end' ? x - w : x;
        return [x0, y + topY, x0 + w, y + botOff];
      }
      const placed = [];
      function fits(r) {
        if (r[0] < B[0] || r[2] > B[2] || r[1] < B[1] || r[3] > B[3]) return { ok: false, why: 'bounds' };
        for (const o of obst) if (inter(r, o)) return { ok: false, why: 'obst' };
        for (const p of placed) if (inter(r, inflate(p, 1.0))) return { ok: false, why: 'label' };
        return { ok: true };
      }

      labels.sort((a, b) => (a.cy - b.cy) || (a.cx - b.cx));
      const placedLabels = [];
      for (const l of labels) {
        const cx = l.cx, cy = l.cy;
        const cands = [];
        const dys = [2.6, -4.5, 9.8, -11.5, 16, -18, 22, 28];
        for (const dx of [8, 14]) for (const dy of dys) { cands.push([cx + dx, cy + dy, 'start']); cands.push([cx - dx, cy + dy, 'end']); }
        let chosen = null;
        for (const [x, y, anc] of cands) {
          const r = rectFor(x, y, l, anc);
          if (fits(r).ok) { chosen = { x, y, anc, rect: r, lead: null }; break; }
        }
        if (!chosen) {
          // external callout: outer margin + leader line
          const side = cx < 210 ? 'L' : 'R';
          const x = side === 'L' ? 10 : 410, anc = side === 'L' ? 'start' : 'end';
          for (let k = 0; k < 26 && !chosen; k++) {
            for (const sgn of (k ? [1, -1] : [1])) {
              const y = cy + sgn * k * (FS + 3.4);
              const r = rectFor(x, y, l, anc);
              if (fits(r).ok) {
                const ymid = (r[1] + r[3]) / 2;
                const lead = side === 'L' ? [cx - 6, cy, r[2] + 2, ymid] : [cx + 6, cy, r[0] - 2, ymid];
                chosen = { x, y, anc, rect: r, lead };
                out.stats.callouts++;
                break;
              }
            }
          }
        }
        if (!chosen) {
          // last resort: accept overlap on the right
          const r = rectFor(cx + 8, cy + 2.6, l, 'start');
          chosen = { x: cx + 8, y: cy + 2.6, anc: 'start', rect: r, lead: null };
          out.stats.overlaps++;
        }
        if (code === 'LI4') { out.dbg = out.dbg || []; out.dbg.push([l.code, l.name, l.cx, l.cy, chosen.anc, Math.round(chosen.x), Math.round(chosen.y), chosen.lead ? 'lead' : 'local']); }
        placed.push(chosen.rect);
        placedLabels.push(Object.assign({}, l, chosen));
      }

      // ---- append labels group
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'vnl');
      for (const l of placedLabels) {
        if (l.lead) {
          const ln = document.createElementNS(NS, 'line');
          ln.setAttribute('x1', l.lead[0].toFixed(1)); ln.setAttribute('y1', l.lead[1].toFixed(1));
          ln.setAttribute('x2', l.lead[2].toFixed(1)); ln.setAttribute('y2', l.lead[3].toFixed(1));
          ln.setAttribute('stroke', '#94a3b8'); ln.setAttribute('stroke-width', '0.7'); ln.setAttribute('stroke-dasharray', '2 2');
          g.appendChild(ln);
        }
        const a = document.createElementNS(NS, 'a');
        a.setAttribute('href', '#/huyet/' + l.code);
        const t = document.createElementNS(NS, 'text');
        t.setAttribute('x', l.x.toFixed(1)); t.setAttribute('y', l.y.toFixed(1));
        t.setAttribute('text-anchor', l.anc);
        t.setAttribute('font-size', FS.toFixed(1)); t.setAttribute('font-weight', '700');
        t.setAttribute('fill', window.__PAL[l.k] || '#475569');
        t.setAttribute('stroke', '#fffdf8'); t.setAttribute('stroke-width', String(Halo));
        t.setAttribute('stroke-linejoin', 'round'); t.setAttribute('paint-order', 'stroke');
        t.setAttribute('style', 'cursor:pointer');
        t.textContent = l.name;
        a.appendChild(t); g.appendChild(a);
      }
      svg.appendChild(g);
      const ser = new XMLSerializer().serializeToString(svg).replace(/ xmlns="http:\/\/www\.w3\.org\/2000\/svg"/, '');
      out.maps[code] = ser;
      out.stats.maps++;
    }
    return out;
  });

  fs.writeFileSync(OUT, 'window.HUYET_MAPS=' + JSON.stringify(result.maps) + ';\n', 'utf8');
  console.log(JSON.stringify((result.dbg||[]).map(x=>x.join('|')))); console.log('maps', result.stats.maps, 'callouts', result.stats.callouts, 'fallback-overlaps', result.stats.overlaps, 'size', (fs.statSync(OUT).size / 1e6).toFixed(2), 'MB');
  await browser.close();
})();
