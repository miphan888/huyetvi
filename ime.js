/* ============================================================================
   Huyệt Vị — bộ gõ tiếng Việt trong trang (Telex như Unikey, và VNI).
   Gõ không dấu trên mọi ô tìm kiếm → tự thành tiếng Việt có dấu.
   Nút nhỏ trong ô tìm kiếm: Telex → VNI → Tắt (lưu localStorage "huyetvi_ime").
   ============================================================================ */
(function () {
  'use strict';

  var KEY = 'huyetvi_ime';
  var mode = 'telex';
  try {
    var saved = localStorage.getItem(KEY);
    if (saved === 'telex' || saved === 'vni' || saved === 'off') mode = saved;
  } catch (e) {}

  var TELEX_MARK = { s: '\u0301', f: '\u0300', r: '\u0309', x: '\u0303', j: '\u0323' };
  var VNI_MARK = { '1': '\u0301', '2': '\u0300', '3': '\u0309', '4': '\u0303', '5': '\u0323' };
  var VOWELS = 'aăâeêioôơuưyAĂÂEÊIOÔƠUƯY';
  var MODIFIED = 'âêôơưăÂÊÔƠƯĂ';
  var ALL_MARKS = '\u0300\u0301\u0303\u0309\u0323';

  function isVowel(c) { return VOWELS.indexOf(c) >= 0; }
  function hasVowel(s) { for (var i = 0; i < s.length; i++) if (isVowel(s[i])) return true; return false; }
  function isConsonantRun(s) {
    for (var i = 0; i < s.length; i++) {
      if (isVowel(s[i]) || !/[a-zA-Z]/.test(s[i])) return false;
    }
    return true;
  }

  function stripMark(word) {
    return word.normalize('NFD').replace(/[\u0300-\u0301\u0303\u0309\u0323]/g, '').normalize('NFC');
  }

  /* đặt thanh điệu vào đúng nguyên âm */
  function accent(word, mark) {
    if (!word) return word;
    word = stripMark(word);
    var vs = [];
    for (var i = 0; i < word.length; i++) if (isVowel(word[i])) vs.push(i);
    if (!vs.length) return word;
    var skip = {};
    if (word.length > 1 && (word[0] === 'q' || word[0] === 'Q') && (word[1] === 'u' || word[1] === 'U')) skip[1] = 1;
    if (word.length > 1 && (word[0] === 'g' || word[0] === 'G') && (word[1] === 'i' || word[1] === 'I') && vs.length > 1) skip[1] = 1;
    var list = vs.filter(function (j) { return !skip[j]; });
    if (!list.length) list = vs;
    var idx;
    var modified = list.filter(function (j) { return MODIFIED.indexOf(word[j]) >= 0; });
    if (modified.length) {
      idx = modified[modified.length - 1];
    } else if (list.length === 1) {
      idx = list[0];
    } else {
      var lastV = list[list.length - 1];
      var coda = lastV < word.length - 1;
      idx = (list.length >= 3) ? list[1] : (coda ? lastV : list[0]);
    }
    var base = word[idx].normalize('NFD');
    var out = (base + mark).normalize('NFC');
    return word.slice(0, idx) + out + word.slice(idx + 1);
  }

  /* Telex: chuyển phụ âm/nguyên âm (aa→â, aw→ă, ow→ơ, uw→ư, dd→đ, w→ư) */
  function telexLetters(s) {
    var out = '', i = 0, n = s.length;
    while (i < n) {
      var c = s[i], d = s[i + 1] || '';
      var lc = c.toLowerCase(), ld = d.toLowerCase();
      if (lc === 'd' && ld === 'd') { out += (c === 'D' || d === 'D') ? 'Đ' : 'đ'; i += 2; continue; }
      if (lc === 'a' && ld === 'a') { out += (c === 'A') ? 'Â' : 'â'; i += 2; continue; }
      if (lc === 'e' && ld === 'e') { out += (c === 'E') ? 'Ê' : 'ê'; i += 2; continue; }
      if (lc === 'o' && ld === 'o') { out += (c === 'O') ? 'Ô' : 'ô'; i += 2; continue; }
      if (lc === 'a' && ld === 'w') { out += (c === 'A') ? 'Ă' : 'ă'; i += 2; continue; }
      if (lc === 'o' && ld === 'w') { out += (c === 'O') ? 'Ơ' : 'ơ'; i += 2; continue; }
      if (lc === 'u' && ld === 'w') { out += (c === 'U') ? 'Ư' : 'ư'; i += 2; continue; }
      if (lc === 'w') { out += (c === 'W') ? 'Ư' : 'ư'; i += 1; continue; }
      out += c; i += 1;
    }
    return out;
  }

  function telex(raw) {
    if (!raw) return '';
    var s = raw;
    // z = bỏ dấu (và bỏ luôn phím dấu ngay trước nó)
    for (var i = s.length - 1; i >= 0; i--) {
      var ch = s[i].toLowerCase();
      if (ch === 'z' && hasVowel(s.slice(0, i)) && isConsonantRun(s.slice(i + 1))) {
        var head = s.slice(0, i);
        var prev = head.slice(-1).toLowerCase();
        if (TELEX_MARK[prev]) head = head.slice(0, -1);
        return telexLetters(head);
      }
    }
    // phím dấu thanh: s f r x j — đứng sau nguyên âm, sau nó chỉ còn phụ âm
    for (var j = s.length - 1; j >= 0; j--) {
      var k = s[j].toLowerCase();
      if (TELEX_MARK[k] && hasVowel(s.slice(0, j)) && isConsonantRun(s.slice(j + 1))) {
        return accent(telexLetters(s.slice(0, j) + s.slice(j + 1)), TELEX_MARK[k]);
      }
    }
    return telexLetters(s).normalize('NFC');
  }

  /* VNI: 1 sắc · 2 huyền · 3 hỏi · 4 ngã · 5 nặng · 6 â/ê/ô · 7 ơ/ư · 8 ă · 9 đ · 0 bỏ dấu */
  function vni(raw) {
    var out = '', i, c;
    for (i = 0; i < raw.length; i++) {
      c = raw[i];
      if (c >= '1' && c <= '5') { out = accent(out, VNI_MARK[c]); continue; }
      if (c === '0') { out = stripMark(out); continue; }
      if (c === '6') { out = modLast(out, 'a', 'â', 'e', 'ê', 'o', 'ô'); continue; }
      if (c === '7') { out = modLast2(out); continue; }
      if (c === '8') { out = modLast(out, 'a', 'ă'); continue; }
      if (c === '9') { out = modD(out); continue; }
      out += c;
    }
    return out.normalize('NFC');
  }
  function modLast(s, a, ea, b, eb, c2, ec2) {
    for (var i = s.length - 1; i >= 0; i--) {
      var ch = s[i].toLowerCase();
      if (ch === a) return s.slice(0, i) + ea + s.slice(i + 1);
      if (b && ch === b) return s.slice(0, i) + eb + s.slice(i + 1);
      if (c2 && ch === c2) return s.slice(0, i) + ec2 + s.slice(i + 1);
    }
    return s;
  }
  function modLast2(s) {
    for (var i = s.length - 1; i >= 0; i--) {
      var ch = s[i].toLowerCase();
      if (ch === 'o') return s.slice(0, i) + 'ơ' + s.slice(i + 1);
      if (ch === 'u') return s.slice(0, i) + 'ư' + s.slice(i + 1);
      if (ch === 'a') return s.slice(0, i) + 'â' + s.slice(i + 1);
      if (ch === 'e') return s.slice(0, i) + 'ê' + s.slice(i + 1);
    }
    return s;
  }
  function modD(s) {
    for (var i = s.length - 1; i >= 0; i--) {
      if (s[i].toLowerCase() === 'd') return s.slice(0, i) + 'đ' + s.slice(i + 1);
    }
    return s;
  }

  function convert(raw) {
    return mode === 'vni' ? vni(raw) : telex(raw);
  }

  /* --------------------------------------------------------------- gắn vào input */
  var inputs = [];

  function label() {
    return mode === 'telex' ? 'Telex' : mode === 'vni' ? 'VNI' : 'Tắt';
  }

  function paintPills() {
    var pills = document.querySelectorAll('.ime-pill');
    for (var i = 0; i < pills.length; i++) {
      pills[i].textContent = label();
      pills[i].setAttribute('data-m', mode);
      pills[i].title = mode === 'off'
        ? 'Bộ gõ tiếng Việt đang tắt — bấm để bật Telex'
        : 'Bộ gõ tiếng Việt: ' + label() + ' (như Unikey) — bấm để đổi Telex / VNI / Tắt';
      pills[i].setAttribute('aria-label', 'Bộ gõ tiếng Việt: ' + label());
    }
  }

  function setMode(m) {
    mode = m;
    try { localStorage.setItem(KEY, m); } catch (e) {}
    paintPills();
    for (var i = 0; i < inputs.length; i++) { inputs[i].__viraw = ''; inputs[i].__vilen = 0; }
  }

  function cycle() {
    setMode(mode === 'telex' ? 'vni' : mode === 'vni' ? 'off' : 'telex');
  }

  function addPill(input) {
    var host = input.closest('.searchbar') || input.closest('.tb-search') || input.closest('.searchwrap');
    if (!host || host.querySelector('.ime-pill')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'ime-pill';
    b.setAttribute('data-m', mode);
    b.textContent = label();
    b.title = 'Bộ gõ tiếng Việt (Telex – như Unikey)';
    b.setAttribute('aria-label', 'Bộ gõ tiếng Việt');
    b.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
    b.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); cycle(); input.focus(); });
    var go = host.querySelector('.go');
    if (go && go.parentNode === host) host.insertBefore(b, go); else host.appendChild(b);
    paintPills();
  }

  function reset(input) {
    input.__viraw = '';
    input.__vilen = 0;
  }

  function commit(input, raw) {
    var conv = convert(raw);
    var v = input.value;
    var at = input.__viat || 0;
    var next = v.slice(0, at) + conv + v.slice(at + input.__vilen);
    input.__viraw = raw;
    input.__vilen = conv.length;
    input.value = next;
    try { input.setSelectionRange(at + conv.length, at + conv.length); } catch (e) {}
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function onKey(ev) {
    var input = ev.currentTarget;
    if (mode === 'off') return;
    if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.isComposing) return;
    var k = ev.key;
    if (k === undefined) return;

    if (k === 'Backspace') {
      if (input.__viraw) {
        ev.preventDefault();
        if (input.selectionStart !== input.selectionEnd) { reset(input); return; }
        commit(input, input.__viraw.slice(0, -1));
        return;
      }
      reset(input);
      return;
    }
    if (k.length !== 1) {
      if (k !== 'Shift') reset(input);
      return;
    }
    var isLetter = /[a-zA-Z]/.test(k);
    var isDigit = /[0-9]/.test(k);
    if (!isLetter && !(mode === 'vni' && isDigit)) { reset(input); return; }

    // bắt đầu / nối tiếp một "từ"
    if (input.__viraw) {
      if (input.selectionStart !== (input.__viat || 0) + input.__vilen) { reset(input); return; }
    } else {
      if (input.selectionStart !== input.selectionEnd) return;
      input.__viat = input.selectionStart;
      input.__vilen = 0;
    }
    ev.preventDefault();
    commit(input, (input.__viraw || '') + k);
  }

  function attach(input) {
    if (!input || input.__viAttached) return;
    input.__viAttached = true;
    input.__viraw = '';
    input.__vilen = 0;
    input.__viat = 0;
    input.setAttribute('lang', 'vi');
    input.setAttribute('spellcheck', 'false');
    input.addEventListener('keydown', onKey);
    input.addEventListener('blur', function () { reset(input); });
    input.addEventListener('mousedown', function () { reset(input); });
    input.addEventListener('select', function () { reset(input); });
    input.addEventListener('focus', function () { addPill(input); });
    inputs.push(input);
    addPill(input);
  }

  document.addEventListener('focusin', function (ev) {
    var t = ev.target;
    if (!t || !t.tagName) return;
    if (t.tagName === 'INPUT' && (t.type === 'search' || t.classList.contains('bpf'))) attach(t);
  });

  window.VI_IME = {
    attach: attach,
    setMode: setMode,
    cycle: cycle,
    mode: function () { return mode; },
    telex: telex,
    vni: vni,
    convert: convert
  };

  // gắn cho các ô tìm kiếm đã có trong trang
  document.addEventListener('DOMContentLoaded', function () {
    var list = document.querySelectorAll('input[type="search"], input.bpf');
    for (var i = 0; i < list.length; i++) attach(list[i]);
  });
})();
