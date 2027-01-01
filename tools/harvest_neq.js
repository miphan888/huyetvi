// Thu thap bo bai giang Nghe Hai Ha (Hoang De Noi Kinh) tu kenh @tinhcongyhct
// -> sources/neq_raw.json  (roi chay: python tools/build_neq.py  ->  data/neq.js)
//
//   node tools/harvest_neq.js
//
// Can Playwright + Chrome that (duong dan duoi day la ban da cai tren may nay).
// - Lay danh sach video tu tab /videos cua kenh (ytInitialData + continuation).
// - Voi tung tap: mo trang watch, doc ytInitialPlayerResponse (thoi luong, mo ta).
//   Mo ta cua kenh chua MUC LUC co moc thoi gian -> do la nguon tim kiem noi dung.
// - Luu y: phu de tieng Viet cua kenh la auto-generated (kind=asr); YouTube tra
//   200 nhung body rong (thieu PO token) nen KHONG tai duoc transcript tu day.
//   Muon tim trong loi giang thi phai co .srt (nguoi dung tai) hoac dang nhap.
const { chromium } = require('C:/Users/miphan/Nova/connector-search/node_modules/playwright');
const fs = require('fs');
const path = require('path');

const CHANNEL = 'https://www.youtube.com/@tinhcongyhct/videos?hl=vi';
const OUT = path.join(__dirname, '..', 'sources', 'neq_raw.json');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 1000 }, locale: 'vi-VN' });
  await ctx.addCookies([
    { name: 'CONSENT', value: 'YES+1', domain: '.youtube.com', path: '/' },
    { name: 'SOCS', value: 'CAI', domain: '.youtube.com', path: '/' },
  ]);
  const page = await ctx.newPage();
  await page.goto(CHANNEL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(2500);

  const items = await page.evaluate(() => {
    const out = [], seen = new Set();
    function txt(x) {
      if (!x) return '';
      if (typeof x === 'string') return x;
      if (x.simpleText) return x.simpleText;
      if (x.content) return txt(x.content);
      if (x.runs) return x.runs.map(r => r.text || '').join('');
      return '';
    }
    (function walk(o) {
      if (!o || typeof o !== 'object') return;
      if (Array.isArray(o)) { o.forEach(walk); return; }
      if (o.lockupViewModel) {
        const l = o.lockupViewModel, id = l.contentId;
        if (id && /^[\w-]{11}$/.test(id) && !seen.has(id)) {
          seen.add(id);
          const md = (l.metadata || {}).lockupMetadataViewModel || {};
          const len = (JSON.stringify(l).match(/"text":"(\d{1,2}:\d{2}(?::\d{2})?)"/) || [])[1] || '';
          out.push({ id, title: txt(md.title), len });
        }
      }
      if (o.videoRenderer && o.videoRenderer.videoId && !seen.has(o.videoRenderer.videoId)) {
        const v = o.videoRenderer;
        seen.add(v.videoId);
        out.push({ id: v.videoId, title: txt(v.title), len: txt(v.lengthText) });
      }
      for (const k in o) walk(o[k]);
    })(window.ytInitialData || {});
    return out;
  });

  const eps = items.filter(v => /TẬP\s*\d+\s*\/\s*78/i.test(v.title))
    .map(v => ({ ...v, n: +(/TẬP\s*(\d+)/i.exec(v.title) || [])[1] }))
    .sort((a, b) => a.n - b.n);
  console.log('kenh: ' + items.length + ' video | tap Noi kinh: ' + eps.length);

  const rows = [];
  for (let i = 0; i < eps.length; i++) {
    const ep = eps[i];
    try {
      await page.goto('https://www.youtube.com/watch?v=' + ep.id + '&hl=vi', { waitUntil: 'domcontentloaded', timeout: 45000 });
      await page.waitForTimeout(2200);
      const r = await page.evaluate(() => {
        const pr = window.ytInitialPlayerResponse || {};
        const vd = pr.videoDetails || {};
        return { dur: +vd.lengthSeconds || 0, desc: vd.shortDescription || '' };
      });
      rows.push({ n: ep.n, id: ep.id, title: ep.title, len: ep.len, dur: r.dur, desc: r.desc });
      console.log((i + 1) + '/' + eps.length + ' tap ' + ep.n + ' ok');
    } catch (e) {
      rows.push({ n: ep.n, id: ep.id, title: ep.title, len: ep.len, dur: 0, desc: '' });
      console.log((i + 1) + '/' + eps.length + ' tap ' + ep.n + ' ERR ' + e.message.slice(0, 50));
    }
    if (i % 5 === 0) fs.writeFileSync(OUT, JSON.stringify(rows), 'utf8');
  }
  fs.writeFileSync(OUT, JSON.stringify(rows), 'utf8');
  console.log('ghi ' + OUT + ' (' + rows.length + ' tap)');
  await browser.close();
})();
