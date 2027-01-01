'use strict';
let ED_FS = 13, LH = 20, PADT = 10, ED_GW = 46, PADL = 60;
const KINDC = { col: 'C', table: 'T', alias: 'A', fn: 'ƒ', kw: 'K', snip: 'S' };
const ORDER = { col: 0, alias: 1, table: 2, fn: 3, kw: 4, snip: 5 };
const ORDER_T = { table: 0, alias: 1, col: 2, fn: 3, kw: 4, snip: 5 };
const PAIRS = { '(': ')', '[': ']', "'": "'", '"': '"' };
const CLOSERS = new Set([')', ']', "'", '"']);
let _cw = 0;

function setEditorMetrics(fs) {
  ED_FS = clamp(fs, 11, 20);
  LH = Math.round(ED_FS * 1.54);
  _cw = 0;
  const r = document.documentElement.style;
  r.setProperty('--edfs', ED_FS + 'px');
  r.setProperty('--edlh', LH + 'px');
}

function charW(el) {
  if (_cw) return _cw;
  const s = document.createElement('span');
  s.style.cssText = `position:absolute;visibility:hidden;white-space:pre;font:${ED_FS}px/${LH}px var(--mono)`;
  s.textContent = 'M'.repeat(100); el.appendChild(s);
  const w = s.getBoundingClientRect().width / 100; s.remove();
  if (w > 3) { _cw = w; return w; }
  return ED_FS * 0.6;
}

function viMsg(m, cols) {
  let x, r = m;
  if (LANG_KIND === 'duckdb') {
    if ((x = /syntax error at or near "([^"]*)"/i.exec(m))) { r = `Lỗi cú pháp gần "${x[1]}"`; const k = /^[A-Za-z]+$/.test(x[1]) ? nearest(x[1], KWUP) : null; if (k) r += `. Có phải ${k}?`; }
    else if ((x = /Table with name ([^\s]+) does not exist/i.exec(m))) { r = `Không có bảng "${x[1]}"`; const s = nearest(x[1], schema.map(t => t.name)); if (s) r += `. Có phải "${s}"?`; }
    else if ((x = /Referenced column "([^"]+)" not found/i.exec(m))) { r = `Không có cột "${x[1]}"`; const s = nearest(x[1], cols); if (s) r += `. Có phải "${s}"?`; }
    else if ((x = /Table with name "([^"]+)" already exists/i.exec(m))) r = `Bảng "${x[1]}" đã tồn tại`;
    return r;
  }
  if (LANG_KIND === 'mysql') {
    if ((x = /Table does not exist:\s*(\S+)/i.exec(m))) { r = `Không có bảng "${x[1]}"`; const s = nearest(x[1], schema.map(t => t.name)); if (s) r += `. Có phải "${s}"?`; }
    else if (/Parse error on line/i.test(m)) r = 'Lỗi cú pháp SQL: ' + m.replace(/\n[\s\S]*/, '');
    return r;
  }
  if (PGMODE) {
    if ((x = /syntax error at or near "([^"]*)"/.exec(m))) { r = `Lỗi cú pháp gần "${x[1]}"`; const k = /^[A-Za-z]+$/.test(x[1]) ? nearest(x[1], KWUP) : null; if (k) r += `. Có phải ý bạn là ${k}?`; }
    else if (/syntax error at end of input/.test(m)) r = 'Câu lệnh chưa hoàn chỉnh (thiếu phần cuối, hoặc thiếu ngoặc/nháy đóng)';
    else if ((x = /relation "([^"]+)" does not exist/.exec(m))) { r = `Không có bảng "${x[1]}"`; const s = nearest(x[1], schema.map(t => t.name)); if (s) r += `. Có phải "${s}"?`; }
    else if ((x = /column (?:"([^"]+)"|(\S+)) does not exist/.exec(m))) { const nm = x[1] || x[2]; r = `Không có cột "${nm}"`; const s = nearest(nm.split('.').pop(), cols); if (s) r += `. Có phải "${s}"?`; }
    else if ((x = /column reference "([^"]+)" is ambiguous/.exec(m))) r = `Tên cột "${x[1]}" không rõ ràng (nhiều bảng cùng có), hãy ghi bảng.cột`;
    else if ((x = /relation "([^"]+)" already exists/.exec(m))) r = `"${x[1]}" đã tồn tại`;
    else if ((x = /function (.+) does not exist/.exec(m))) {
      if (/^round\(double precision/i.test(x[1])) r = 'PostgreSQL không hỗ trợ ROUND(double precision, n). Hãy ép kiểu ::numeric trước: ROUND(gia_tri::numeric, 2)';
      else { r = `Không có hàm ${x[1]}`; const fs = nearest(x[1].split('(')[0], FUNCS); if (fs) r += `. Có phải ${fs}?`; else if (/^st_/i.test(x[1]) && !GISON) r += ' (hãy dùng database loại PostgreSQL + PostGIS)'; }
    }
    else if ((x = /type "([^"]+)" does not exist/.exec(m))) { r = `Không có kiểu dữ liệu "${x[1]}"`; if (/^geo(metry|graphy)$/i.test(x[1]) && !GISON) r += ' (cần database PostgreSQL + PostGIS)'; }
    else if (/mixed SRID geometries/i.test(m)) r = 'Hai hình học khác hệ tọa độ (SRID). Dùng ST_Transform(geom, cùng_srid) hoặc ép cùng ::geography';
    else if (/TopologyException|GeometryException|Self-intersection/i.test(m)) r = 'Lỗi hình học (đa giác tự cắt hoặc topology không hợp lệ). Kiểm tra bằng ST_IsValidReason(geom) và sửa bằng ST_MakeValid(geom)';
    else if (/only lon\/lat coordinate systems/i.test(m)) r = 'Kiểu GEOGRAPHY chỉ dùng cho hệ độ WGS84 (SRID 4326). Hãy ST_Transform(geom, 4326)::geography trước';
    else if (/geometry requires more points|must contain at least/i.test(m)) r = 'Hình học thiếu điểm hoặc đa giác chưa khép vòng (điểm đầu phải trùng điểm cuối)';
    else if ((x = /column "([^"]+)" must appear in the GROUP BY clause/i.exec(m))) r = `Cột "${x[1]}" chưa có trong GROUP BY hoặc hàm tổng hợp (SUM/COUNT/MAX...)`;
    else if (/division by zero/i.test(m)) r = 'Lỗi chia cho 0! Hãy bọc mẫu số bằng NULLIF(mau_so, 0)';
    else if ((x = /operator does not exist:\s*(.+)/i.exec(m))) r = `Lệch kiểu toán tử (${x[1]}). Hãy ép kiểu bằng ::int, ::numeric hoặc ::text`;
    else if (/equality operator for type json/i.test(m)) r = 'Không thể DISTINCT / GROUP BY trực tiếp cột JSON. Dùng JSONB hoặc ép ::text';
    else if ((x = /cannot cast type (.+) to (.+)/i.exec(m))) r = `Không thể ép kiểu trực tiếp từ ${x[1]} sang ${x[2]}. Thử ép trung gian qua ::text hoặc hàm ST_*`;
    else if ((x = /invalid input syntax for type ([^:]+):?\s*(.*)/i.exec(m))) r = `Giá trị không hợp lệ cho kiểu ${x[1]} ${x[2] || ''}`.trim();
    else if (/unterminated (quoted|dollar)/.test(m)) r = 'Chuỗi chưa được đóng nháy';
    return r;
  }
  if ((x = /near "([^"]*)": syntax error/.exec(m))) {
    r = x[1] ? `Lỗi cú pháp gần "${x[1]}"` : 'Lỗi cú pháp: câu lệnh bị cắt ngang ở cuối';
    const k = /^[A-Za-z]+$/.test(x[1]) ? nearest(x[1], KWUP) : null;
    if (k) r += `. Có phải ý bạn là ${k}?`;
  } else if (/incomplete input/.test(m)) r = 'Câu lệnh chưa hoàn chỉnh (thiếu phần cuối, hoặc thiếu ngoặc/nháy đóng)';
  else if ((x = /no such table: (.+)/.exec(m))) { r = `Không có bảng "${x[1]}"`; const s = nearest(x[1], schema.map(t => t.name)); if (s) r += `. Có phải "${s}"?`; }
  else if ((x = /no such column: (.+)/.exec(m))) { r = `Không có cột "${x[1]}"`; const s = nearest(x[1].split('.').pop(), cols); if (s) r += `. Có phải "${s}"?`; }
  else if ((x = /ambiguous column name: (.+)/.exec(m))) r = `Tên cột "${x[1]}" không rõ ràng (nhiều bảng cùng có), hãy ghi bảng.cột`;
  else if ((x = /(?:table|index|view) (.+) already exists/.exec(m))) r = `"${x[1]}" đã tồn tại`;
  else if ((x = /unrecognized token: (.+)/.exec(m))) r = `Ký tự/chuỗi không hợp lệ: ${x[1]}`;
  else if ((x = /no such function: (.+)/.exec(m))) r = `Không có hàm "${x[1]}"`;
  else if ((x = /table (.+) has no column named (.+)/.exec(m))) r = `Bảng ${x[1]} không có cột "${x[2]}"`;
  return r;
}

function makeEditor(host, { placeholder, onRun, onRunStmt, name }) {
  host.classList.add('edwrap');
  host.innerHTML =
    '<div class="ed">' +
      '<div class="actline" aria-hidden="true"></div>' +
      '<div class="gut" aria-hidden="true"></div>' +
      '<pre class="mk" aria-hidden="true"></pre>' +
      '<pre class="hl" aria-hidden="true"></pre>' +
      '<pre class="gh" aria-hidden="true"></pre>' +
      '<pre class="dg" aria-hidden="true"></pre>' +
      '<textarea wrap="off" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" enterkeyhint="enter" inputmode="text" aria-label="Trình soạn thảo SQL"></textarea>' +
      '<div class="ac" hidden></div>' +
      '<div class="sig" hidden></div>' +
      '<div class="tip" hidden></div>' +
      '<div class="edruler" aria-hidden="true"></div>' +
      '<div class="edfind" hidden>' +
        '<div class="frow">' +
          '<button class="tog f-togrep" title="Mở rộng Thay thế (Ctrl+H)">▸</button>' +
          '<input class="f-q" placeholder="Tìm..." aria-label="Tìm trong editor">' +
          '<span class="fcnt">0/0</span>' +
          '<button class="tog f-case" title="Phân biệt HOA/thường">Aa</button>' +
          '<button class="tog f-word" title="Khớp nguyên từ">ab</button>' +
          '<button class="tog f-re" title="Biểu thức chính quy (Regex)">.*</button>' +
          '<button class="icon f-prev" title="Kết quả trước (Shift+Enter)">' + ic('up') + '</button>' +
          '<button class="icon f-next" title="Kết quả sau (Enter)">' + ic('down') + '</button>' +
          '<button class="icon f-close" title="Đóng (Esc)">' + ic('x') + '</button>' +
        '</div>' +
        '<div class="frow f-rrow" hidden>' +
          '<input class="f-r" placeholder="Thay thế bằng..." aria-label="Chuỗi thay thế">' +
          '<button class="sm f-one" title="Thay kết quả hiện tại">Thay</button>' +
          '<button class="sm f-all" title="Thay toàn bộ">Tất cả</button>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="mob-sqlkeys" role="toolbar" aria-label="Phím SQL nhanh"></div>' +
    '<button class="prob" hidden></button>';

  const edEl = host.firstChild, prob = host.lastChild;
  const qkEl = host.querySelector('.mob-sqlkeys');
  if (qkEl) {
    const MOB_KEYS = [
      ['▶', '__RUN__', 'Chạy SQL', 'qk-run'],
      ['↶', '__UNDO__', 'Hoàn tác', 'qk-act'],
      ['⇥', '  ', 'Thụt dòng', 'qk-act'],
      ['()', '()', 'Ngoặc tròn', 'qk-sym', -1],
      ["''", "''", 'Nháy đơn', 'qk-sym', -1],
      [',', ',', 'Dấu phẩy', 'qk-sym'],
      ['.', '.', 'Dấu chấm', 'qk-sym'],
      ['_', '_', 'Gạch dưới', 'qk-sym'],
      [';', ';', 'Chấm phẩy', 'qk-sym'],
      ['*', '*', 'Sao', 'qk-sym'],
      ['=', ' = ', 'Bằng', 'qk-sym'],
      ['!=', ' != ', 'Khác', 'qk-sym'],
      ['::', '::', 'Ép kiểu PG', 'qk-sym'],
      ['%', '%', 'Phần trăm', 'qk-sym'],
      ['--', '-- ', 'Ghi chú', 'qk-sym'],
      ['SELECT', 'SELECT ', '', 'qk-kw'],
      ['FROM', 'FROM ', '', 'qk-kw'],
      ['WHERE', 'WHERE ', '', 'qk-kw'],
      ['JOIN', 'JOIN ', '', 'qk-kw'],
      ['ON', 'ON ', '', 'qk-kw'],
      ['AND', 'AND ', '', 'qk-kw'],
      ['OR', 'OR ', '', 'qk-kw'],
      ['GROUP BY', 'GROUP BY ', '', 'qk-kw'],
      ['ORDER BY', 'ORDER BY ', '', 'qk-kw'],
      ['HAVING', 'HAVING ', '', 'qk-kw'],
      ['LIMIT', 'LIMIT ', '', 'qk-kw'],
      ['AS', 'AS ', '', 'qk-kw'],
      ['WITH', 'WITH ', '', 'qk-kw'],
      ['IS NULL', 'IS NULL', '', 'qk-kw'],
      ['CASE', 'CASE WHEN  THEN  ELSE  END', '', 'qk-kw', -16],
      ['ST_', 'ST_', 'Hàm PostGIS', 'qk-kw']
    ];
    qkEl.innerHTML = MOB_KEYS.map(([lbl, ins, tipTxt, cls], i) =>
      `<button type="button" class="${cls}" data-qk="${i}" aria-label="${esc(tipTxt || lbl)}">${esc(lbl)}</button>`
    ).join('');
    let lastQkTs = 0;
    const handleQk = e => {
      const b = e.target.closest('button[data-qk]'); if (!b) return;
      e.preventDefault();
      const now = Date.now();
      if (e.type === 'mousedown' && now - lastQkTs < 350) return;
      lastQkTs = now;
      const item = MOB_KEYS[+b.dataset.qk]; if (!item) return;
      const val = item[1], move = item[4] || 0;
      if (val === '__RUN__') { ta.blur(); onRun(); return; }
      if (val === '__UNDO__') { ta.focus(); try { document.execCommand('undo'); } catch (_) {} schedPaint(); schedDiag(); return; }
      const s = ta.selectionStart, en = ta.selectionEnd;
      if ((val === '()' || val === "''") && s !== en) {
        const sel = ta.value.slice(s, en);
        put(val[0] + sel + val[1], s, en);
        ta.setSelectionRange(s + 1, en + 1);
      } else {
        put(val, s, en);
        if (move < 0) {
          const p = ta.selectionStart + move;
          ta.setSelectionRange(p, p);
        }
      }
      schedPaint(); schedDiag(); notifyStatus(); updateSigHelp();
    };
    qkEl.addEventListener('pointerdown', handleQk);
    qkEl.addEventListener('mousedown', handleQk);
  }
  const [actline, gut, mk, pre, gh, dg, ta, acEl, sigEl, tip, ruler, findEl] = edEl.children;
  const fQ = $('.f-q', findEl), fR = $('.f-r', findEl), fRow = $('.f-rrow', findEl), fCnt = $('.fcnt', findEl);
  const fTog = $('.f-togrep', findEl), fCase = $('.f-case', findEl), fWord = $('.f-word', findEl), fRe = $('.f-re', findEl);

  ta.placeholder = placeholder;
  let raf = 0, diags = [], gutKey = '', dgTimer = 0, suppress = false, wrapped = false;
  let matches = [], mIdx = -1, fOpts = { icase: true, word: false, re: false };
  let lsVal = null, lsArr = [0], lastHlVal = null, lastHlSv = -1, lastHlLv = -1, lastActTop = '';
  let cteVal = null, cteLv = -1, cteMapCache = new Map(), lastErMap = new Map();
  let selfDraftVal = null, selfDraftLv = -1, selfDrafts = [], peerDraftVal = null, peerDraftLv = -1, peerDrafts = [];
  let diagCache = new Map(), diagCacheKey = '';
  const ac = { open: false, items: [], sel: 0, from: 0, ghost: null };
  const ed = { ta, name: name || 'SQL', onChange: null, onSave: null, onStatus: null, onDiags: null };

  const lineStarts = v => {
    if (v === lsVal) return lsArr;
    const a = [0];
    for (let i = v.indexOf('\n'); i >= 0; i = v.indexOf('\n', i + 1)) a.push(i + 1);
    lsVal = v; lsArr = a;
    return a;
  };
  const getCteLines = v => {
    const lv = typeof LANG_VER !== 'undefined' ? LANG_VER : 0;
    if (v === cteVal && lv === cteLv) return cteMapCache;
    const m = new Map();
    if (typeof extractCTEsDetailed === 'function' && v.length <= 120000 && /\bwith\b/i.test(v)) {
      for (const c of extractCTEsDetailed(v)) m.set(c.line, c.name);
    }
    cteVal = v; cteLv = lv; cteMapCache = m;
    return m;
  };
  const lineOf = (st, off) => { let lo = 0, hi = st.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (st[mid] <= off) lo = mid; else hi = mid - 1; } return lo; };
  const gutWidth = lines => lines >= 10000 ? 62 : lines >= 1000 ? 54 : 46;

  function sync() {
    pre.scrollTop = mk.scrollTop = gh.scrollTop = dg.scrollTop = gut.scrollTop = ta.scrollTop;
    pre.scrollLeft = mk.scrollLeft = gh.scrollLeft = dg.scrollLeft = ta.scrollLeft;
    paintActiveLine();
  }

  function caretXY(pos) {
    const v = ta.value, st = lineStarts(v), line = lineOf(st, pos); let col = 0;
    for (const ch of v.slice(st[line], pos)) col += ch === '\t' ? 2 - (col % 2) : 1;
    const gw = gutWidth(st.length);
    return { x: gw + 14 + col * charW(edEl) - ta.scrollLeft, y: PADT + (line + 1) * LH - ta.scrollTop };
  }

  function cursorPos() {
    const v = ta.value, st = lineStarts(v), pos = ta.selectionStart, ln = lineOf(st, pos);
    let col = 1;
    for (const ch of v.slice(st[ln], pos)) col += ch === '\t' ? 2 - ((col - 1) % 2) : 1;
    return { line: ln + 1, col, sel: Math.abs(ta.selectionEnd - ta.selectionStart), lines: st.length };
  }

  function paintActiveLine() {
    if (wrapped) { actline.hidden = true; lastActTop = ''; return; }
    const v = ta.value, st = lineStarts(v), ln = lineOf(st, ta.selectionStart);
    const top = (PADT + ln * LH - ta.scrollTop) + 'px';
    actline.hidden = false;
    if (top !== lastActTop) { actline.style.top = top; lastActTop = top; }
  }

  /* ----- tìm cặp ngoặc khớp ----- */
  function findMatchingBracket() {
    const v = ta.value, pos = ta.selectionStart;
    if (pos !== ta.selectionEnd || v.length > 150000) return null;
    const b = blankLit(v);
    let idx = -1;
    const isBr = c => c === '(' || c === ')' || c === '[' || c === ']';
    if (pos > 0 && isBr(b[pos - 1])) idx = pos - 1;
    else if (pos < v.length && isBr(b[pos])) idx = pos;
    if (idx < 0) return null;
    const ch = b[idx];
    const open = ch === '(' || ch === '[';
    const pair = ch === '(' ? ')' : ch === ')' ? '(' : ch === '[' ? ']' : '[';
    let depth = 0;
    if (open) {
      for (let i = idx; i < b.length; i++) {
        if (b[i] === ch) depth++;
        else if (b[i] === pair && --depth === 0) return [idx, i];
      }
    } else {
      for (let i = idx; i >= 0; i--) {
        if (b[i] === ch) depth++;
        else if (b[i] === pair && --depth === 0) return [i, idx];
      }
    }
    return null;
  }

  /* ----- tìm kiếm & highlight matches + brackets ----- */
  function computeMatches() {
    if (findEl.hidden || !fQ.value) { matches = []; mIdx = -1; fCnt.textContent = '0/0'; return; }
    const v = ta.value, q = fQ.value;
    const out = [];
    try {
      let flags = fOpts.icase ? 'gi' : 'g';
      let pat = fOpts.re ? q : q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (fOpts.word) pat = `\\b(?:${pat})\\b`;
      const re = new RegExp(pat, flags);
      let m;
      while ((m = re.exec(v))) {
        if (!m[0].length) { re.lastIndex++; continue; }
        out.push([m.index, m.index + m[0].length]);
        if (out.length >= 2000) break;
      }
    } catch (e) {
      matches = []; mIdx = -1; fCnt.textContent = 'Lỗi'; return;
    }
    matches = out;
    if (!out.length) mIdx = -1;
    else if (mIdx < 0 || mIdx >= out.length) {
      const cur = ta.selectionStart;
      mIdx = Math.max(0, out.findIndex(x => x[0] >= cur));
    }
    fCnt.textContent = out.length ? `${mIdx + 1}/${out.length}` : '0/0';
  }

  function paintMk() {
    const v = ta.value;
    if (v.length > 150000) { mk.innerHTML = ''; return; }
    const spans = [];
    const br = findMatchingBracket();
    if (br) {
      spans.push({ from: br[0], to: br[0] + 1, cls: 'br' });
      spans.push({ from: br[1], to: br[1] + 1, cls: 'br' });
    }
    matches.forEach(([a, b], i) => spans.push({ from: a, to: b, cls: i === mIdx ? 'cur' : '' }));
    if (!spans.length) { mk.innerHTML = ''; paintRuler(); return; }
    spans.sort((a, b) => a.from - b.from);
    let h = '', p = 0;
    for (const sp of spans) {
      if (sp.from < p) continue;
      h += esc(v.slice(p, sp.from)) + `<mark${sp.cls ? ' class="' + sp.cls + '"' : ''}>` + esc(v.slice(sp.from, sp.to)) + '</mark>';
      p = sp.to;
    }
    mk.innerHTML = h + esc(v.slice(p)) + '\n ';
    paintRuler();
  }

  /* ----- vẽ gutter, syntax, diagnostics ----- */
  function paintGutter(st, er) {
    const ln = lineOf(st, ta.selectionStart) + 1;
    const gw = gutWidth(st.length);
    if (gw !== ED_GW) {
      ED_GW = gw; PADL = gw + 14;
      edEl.style.setProperty('--edgw', gw + 'px');
    }
    const cteLines = getCteLines(ta.value);
    const key = st.length + '|' + ln + '|' + [...er].join(',') + '|' + [...cteLines].join(',');
    if (key === gutKey) return;
    gutKey = key;
    let g = '';
    for (let i = 1; i <= st.length; i++) {
      const cteBtn = cteLines.has(i) ? `<button type="button" class="gut-cte" data-cte="${esc(cteLines.get(i))}" title="Chạy thử riêng CTE '${esc(cteLines.get(i))}'">▶</button>` : '';
      if (er.has(i)) g += `${cteBtn}<b class="${er.get(i)}">${i}</b>\n`;
      else if (i === ln) g += `${cteBtn}<span class="cur">${i}</span>\n`;
      else g += `${cteBtn}${i}\n`;
    }
    gut.innerHTML = g;
  }

  function paintRuler() {
    if (!ruler) return;
    const v = ta.value, st = lineStarts(v), tot = Math.max(1, st.length);
    let h = '';
    for (const [a] of matches.slice(0, 300)) {
      const ln = lineOf(st, a), pct = ((ln + 0.5) / tot) * 100;
      h += `<i class="rm" style="top:${pct.toFixed(2)}%" data-ln="${ln + 1}"></i>`;
    }
    for (const d of diags) {
      const ln = lineOf(st, d.from), pct = ((ln + 0.5) / tot) * 100;
      h += `<i class="${d.level === 'warn' ? 'rw' : 're'}" style="top:${pct.toFixed(2)}%" data-ln="${ln + 1}"></i>`;
    }
    ruler.innerHTML = h;
  }
  ruler.onclick = e => {
    const it = e.target.closest('i[data-ln]');
    if (it) ed.goToLine(+it.dataset.ln);
    else {
      const r = ruler.getBoundingClientRect(), tot = lineStarts(ta.value).length;
      ed.goToLine(Math.max(1, Math.round(((e.clientY - r.top) / Math.max(1, r.height)) * tot)));
    }
  };

  function paintDg() {
    const v = ta.value, st = lineStarts(v); let h = '', p = 0;
    const rs = diags.filter(d => d.from < v.length).sort((a, b) => a.from - b.from), er = new Map();
    for (const d of rs) {
      const ln = lineOf(st, d.from) + 1; if (er.get(ln) !== 'e') er.set(ln, d.level === 'warn' ? 'w' : 'e');
      if (d.from < p) continue;
      const to = Math.min(Math.max(d.to, d.from + 1), v.length);
      h += esc(v.slice(p, d.from)) + `<u class="${d.level === 'warn' ? 'w' : 'e'}">` + esc(v.slice(d.from, to)) + '</u>'; p = to;
    }
    dg.innerHTML = h + esc(v.slice(p)) + '\n ';
    lastErMap = er;
    paintGutter(st, er);
    paintRuler();
    if (rs.length) {
      const d = rs.find(x => x.level !== 'warn') || rs[0], ln = lineOf(st, d.from), nerr = rs.filter(x => x.level !== 'warn').length, nw = rs.length - nerr;
      prob.hidden = false; prob.className = 'prob' + (d.level === 'warn' ? ' warn' : '');
      prob.innerHTML = `${ic('warn')}<span>Dòng ${ln + 1}, cột ${d.from - st[ln] + 1}: ${esc(d.msg)}</span><em>${nerr ? nerr + ' lỗi' : ''}${nerr && nw ? ' · ' : ''}${nw ? nw + ' cảnh báo' : ''}</em>`;
      prob._d = d;
    } else prob.hidden = true;
  }

  const paint = () => {
    raf = 0;
    const v = ta.value, sv = typeof schemaVer !== 'undefined' ? schemaVer : 0, lv = typeof LANG_VER !== 'undefined' ? LANG_VER : 0;
    computeMatches();
    if (v !== lastHlVal || sv !== lastHlSv || lv !== lastHlLv) {
      pre.innerHTML = hl(v) + '\n ';
      lastHlVal = v; lastHlSv = sv; lastHlLv = lv;
    }
    paintMk(); paintDg(); sync();
  };
  const schedPaint = () => { if (!raf) raf = requestAnimationFrame(paint); };

  /* ----- kiểm tra lỗi (như VSCode) ----- */
  let diagTok = 0;
  const lastNon = t => { const n = t.trimEnd().length; return [Math.max(0, n - 1), n]; };
  async function locate(err, s) {
    const t = blankLit(s.text), msg = err.message; let m, r = null;
    if (err.pos != null) {
      if (/at end of input/.test(msg)) r = lastNon(t);
      else { const tk = /^("[^"]*"|\w+|\S)/.exec(s.text.slice(err.pos)); r = [err.pos, err.pos + (tk ? tk[0].length : 1)]; }
    } else {
      const word = (w, from = 0) => {
        const re = new RegExp('(^|[^\\w])(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![\\w])', 'i'), x = re.exec(t.slice(from));
        return x ? [from + x.index + x[1].length, from + x.index + x[1].length + x[2].length] : null;
      };
      if ((m = /near "([^"]*)"/.exec(msg))) {
        const tok = m[1];
        if (!tok) r = lastNon(t);
        else {
          let i = t.indexOf(tok), first = null;
          while (i >= 0) {
            if (!/\w/.test(tok[0]) || !/\w/.test(t[i - 1] || ' ')) {
              first = first || [i, i + tok.length];
              const e2 = await ENG.validate(t.slice(0, i + tok.length));
              if (e2 && e2.message.includes('near "' + tok + '"')) { r = [i, i + tok.length]; break; }
            }
            i = t.indexOf(tok, i + 1);
          }
          r = r || first;
        }
      } else if (/incomplete input/.test(msg)) r = lastNon(t);
      else if ((m = /no such (?:table|column|index|view|function|trigger): (.+)/.exec(msg))) r = word(m[1].split('.').pop().replace(/^"|"$/g, '')) || word(m[1]);
      else if ((m = /table .+ has no column named (.+)/.exec(msg))) r = word(m[1]);
      else if ((m = /ambiguous column name: (.+)/.exec(msg))) r = word(m[1].split('.').pop());
      else if ((m = /unrecognized token: "?([^"]*)"?/.exec(msg))) { const i = t.indexOf(m[1]); if (i >= 0) r = [i, i + m[1].length]; }
      else if ((m = /(?:table|index|view) (.+) already exists/.exec(msg))) r = word(m[1].replace(/^"|"$/g, ''));
    }
    if (!r) { const lead = t.length - t.trimStart().length, w = /^\w+/.exec(t.slice(lead)); r = [lead, lead + (w ? w[0].length : 1)]; }
    return [s.start + r[0], s.start + r[1]];
  }
  async function runDiag() {
    if (!ENG || !ENG.ready) return;
    const my = ++diagTok, v = ta.value;
    if (v.length > 120000) { diags = []; paintDg(); if (ed.onDiags) ed.onDiags(); return; }
    ed.diagBusy = true;
    const stms = splitStatements(v).filter(s => blankLit(s.text).trim());
    const hasDDL = stms.some(s => /^\s*(?:create|drop|alter)\b/i.test(blankLit(s.text)));
    const semantic = PGMODE || LANG_KIND === 'duckdb' || LANG_KIND === 'mysql' ? /does not exist|already exists|not found/i : /no such (table|column|index|view|trigger)|already exists|has no column named|no such savepoint|cannot (start|commit|rollback)/i;
    const sv = typeof schemaVer !== 'undefined' ? schemaVer : 0;
    const lv = typeof LANG_VER !== 'undefined' ? LANG_VER : 0;
    const curKey = `${sv}|${lv}|${ENG.kind}|${hasDDL ? 1 : 0}`;
    if (curKey !== diagCacheKey) { diagCache.clear(); diagCacheKey = curKey; }
    const out = [];
    try {
      for (const s of stms.slice(0, PGMODE ? 150 : 400)) {
        if (diagCache.has(s.text)) {
          const cached = diagCache.get(s.text);
          if (cached) out.push({ from: s.start + cached.relFrom, to: s.start + cached.relTo, msg: cached.msg, raw: cached.raw });
          if (out.length >= 20) break;
          continue;
        }
        const e = await ENG.validate(s.text); if (my !== diagTok) return;
        if (!e || (hasDDL && semantic.test(e.message))) {
          if (diagCache.size >= 200) diagCache.delete(diagCache.keys().next().value);
          diagCache.set(s.text, null);
          continue;
        }
        const refs = parseTables(s.text), cols = (refs.length ? refs.flatMap(r => r.table.cols) : schema.flatMap(t => t.cols)).map(c => c.n);
        const [from, to] = await locate(e, s); if (my !== diagTok) return;
        const entry = { relFrom: from - s.start, relTo: to - s.start, msg: viMsg(e.message, cols), raw: e.message };
        if (diagCache.size >= 200) diagCache.delete(diagCache.keys().next().value);
        diagCache.set(s.text, entry);
        out.push({ from, to, msg: entry.msg, raw: entry.raw });
        if (out.length >= 20) break;
      }
    } catch (err) { return; }
    if (GISON) for (const s of stms) for (const w of gisLint(s.text)) out.push({ ...w, from: s.start + w.from, to: s.start + w.to });
    if (typeof deLint === 'function') for (const s of stms) for (const w of deLint(s.text)) out.push({ ...w, from: s.start + w.from, to: s.start + w.to });
    diags = out; paintDg();
    if (ed.onDiags) ed.onDiags();
  }
  const schedDiag = () => { clearTimeout(dgTimer); dgTimer = setTimeout(() => idle(runDiag), 320); };

  /* ----- gợi ý & signature help như VSCode ----- */
  const score = (label, w) => {
    if (!w) return 5;
    const l = label.toLowerCase(), x = w.toLowerCase();
    if (label.startsWith(w)) return 0; if (l.startsWith(x)) return 1; if (l.includes('_' + x)) return 2; if (l.includes(x)) return 3;
    let i = 0; for (const ch of l) { if (ch === x[i]) i++; if (i === x.length) return 4; }
    return -1;
  };
  const colsOf = (m, tag) => (m.cols || []).map(c => ({ label: c.n, kind: 'col', detail: tag + (c.t ? ' · ' + c.t : '') + (c.pk ? ' · PK' : '') }));
  const peerEditorText = () => {
    if (typeof editors === 'undefined') return '';
    return Object.values(editors).map(ed => ed && ed.ta && ed.ta !== ta ? ed.ta.value : '').filter(Boolean).join('\n;\n');
  };
  const tablesList = (local) => {
    const out = [], seen = new Set();
    const pushTbl = (m, detail, boost = 0) => {
      if (!m || !m.name) return;
      const lc = m.name.toLowerCase();
      if (seen.has(lc)) return;
      seen.add(lc);
      out.push({ label: m.name, kind: 'table', detail, _boost: boost });
    };
    if (local) {
      local.ctes.forEach(m => pushTbl(m, 'CTE · ' + (m.cols.length ? m.cols.length + ' cột' : 'tạm'), 0.6));
      local.all.filter(m => m.draft).forEach(m => pushTbl(m, (m.type === 'view' ? 'view tạm · ' : 'bảng tạm · ') + m.cols.length + ' cột', 0.3));
    }
    schema.forEach(m => pushTbl(m, m.type === 'view' ? 'view' : m.cols.length + ' cột'));
    return out;
  };
  function joinHints(refs) {
    if (refs.length < 2) return [];
    const out = [], seen = new Set();
    const aliasOf = r => r.alias || ident(r.table.name);
    for (let i = 0; i < refs.length; i++) {
      for (let j = i + 1; j < refs.length; j++) {
        const a = refs[i], b = refs[j], alA = aliasOf(a), alB = aliasOf(b);
        const addCond = (c1, c2, note) => {
          const expr = `${alA}.${ident(c1)} = ${alB}.${ident(c2)}`;
          if (!seen.has(expr)) { seen.add(expr); out.push({ label: expr, kind: 'snip', detail: note, ins: expr }); }
        };
        (a.table.fks || []).forEach(f => { if (f.refTable.toLowerCase() === b.table.name.toLowerCase()) addCond(f.col, f.refCol, 'khóa ngoại (FK)'); });
        (b.table.fks || []).forEach(f => { if (f.refTable.toLowerCase() === a.table.name.toLowerCase()) addCond(f.refCol, f.col, 'khóa ngoại (FK)'); });
        // Gợi ý theo tên cột *_id hoặc trùng tên
        for (const ca of a.table.cols) {
          for (const cb of b.table.cols) {
            if (ca.n.toLowerCase() === cb.n.toLowerCase() && (ca.pk || cb.pk || /_id$/i.test(ca.n))) addCond(ca.n, cb.n, 'cùng tên cột');
            else if (ca.n.toLowerCase() === b.table.name.toLowerCase() + '_id' && cb.pk) addCond(ca.n, cb.n, 'suy luận FK');
            else if (cb.n.toLowerCase() === a.table.name.toLowerCase() + '_id' && ca.pk) addCond(ca.n, cb.n, 'suy luận FK');
          }
        }
      }
    }
    return out;
  }
  const getLocalTables = (stmText, v) => {
    const lv = typeof LANG_VER !== 'undefined' ? LANG_VER : 0;
    if (v !== selfDraftVal || lv !== selfDraftLv) {
      selfDrafts = typeof extractDraftTables === 'function' ? extractDraftTables(v) : [];
      selfDraftVal = v; selfDraftLv = lv;
    }
    const peer = peerEditorText();
    if (peer !== peerDraftVal || lv !== peerDraftLv) {
      peerDrafts = typeof extractDraftTables === 'function' ? extractDraftTables(peer) : [];
      peerDraftVal = peer; peerDraftLv = lv;
    }
    const map = new Map();
    peerDrafts.forEach(tbl => map.set(tbl.name.toLowerCase(), tbl));
    selfDrafts.forEach(tbl => map.set(tbl.name.toLowerCase(), tbl));
    const ctes = typeof extractCTEs === 'function' ? extractCTEs(blankLit(stmText || ''), map) : new Map();
    ctes.forEach((val, k) => map.set(k, val));
    return { ctes: [...ctes.values()], all: [...map.values()], map };
  };
  function candidates(v, pos, word) {
    const stm = statementAt(v, pos), wstart = pos - word.length;
    const local = getLocalTables(stm.text, v);
    const headB = blankLit(v.slice(stm.start, wstart)), refs = parseTables(stm.text, local.map);
    if (v[wstart - 1] === '.') {
      const qm = /("[^"]+"|`[^`]+`|\[[^\]]+\]|[A-Za-z_]\w*)\.$/.exec(headB.slice(-80)); if (!qm) return null;
      const qn = unqIdent(qm[1]).toLowerCase();
      const ref = refs.find(r => r.alias && r.alias.toLowerCase() === qn) || refs.find(r => r.table.name.toLowerCase() === qn);
      const tbl = ref ? ref.table : lookupTableByName(qn, local.map);
      return { items: tbl ? colsOf(tbl, tbl.name) : [], wstart, order: ORDER };
    }
    if (/\b(?:from|join|into|update|table|view|truncate|describe|desc)(?:\s+if\s+(?:not\s+)?exists)?\s+$/i.test(headB)
      || /\bfrom\s+(?:"[^"]+"|`[^`]+`|[A-Za-z_]\w*)(?:\s+(?:as\s+)?[A-Za-z_]\w*)?(?:\s*,\s*(?:"[^"]+"|`[^`]+`|[A-Za-z_]\w*)(?:\s+(?:as\s+)?[A-Za-z_]\w*)?)*\s*,\s*$/i.test(headB)) {
      return { items: tablesList(local), wstart, order: ORDER_T };
    }
    const ins = /\binto\s+("[^"]+"|`[^`]+`|\w+)\s*\([^)]*$/i.exec(headB);
    if (ins) { const tb = lookupTableByName(ins[1], local.map); if (tb) return { items: colsOf(tb, tb.name), wstart, order: ORDER }; }
    let items = [];
    // Ngữ cảnh JOIN ... ON: ưu tiên gợi ý điều kiện ghép khóa ngoại / cột khớp
    if (/\bon\s*$/i.test(headB)) items.push(...joinHints(refs));
    // Ngữ cảnh ORDER BY / GROUP BY / HAVING / QUALIFY: gợi ý thêm bí danh cột từ SELECT
    if (/\b(?:order\s+by|group\s+by|having|qualify)\b[^;()]*$/i.test(headB)) {
      extractSelectAliases(stm.text).forEach(a => items.push({ label: a.n, kind: 'col', detail: 'bí danh cột (SELECT)' }));
    }
    // Ngữ cảnh WHERE / HAVING: thêm toán tử nhanh
    if (/\b(?:where|and|or|having)\s+(?:[A-Za-z_]\w*\.)?[A-Za-z_]\w*\s*$/i.test(headB)) {
      ['IS NULL', 'IS NOT NULL', "LIKE '%$0%'", 'IN ($0)', 'BETWEEN $0 AND '].forEach(op => items.push({ label: op.replace(/\$0/g, ''), kind: 'snip', detail: 'điều kiện lọc', ins: op }));
    }
    if (refs.length) refs.forEach(r => { items.push(...colsOf(r.table, r.alias || r.table.name)); items.push({ label: r.alias || r.table.name, kind: 'alias', detail: r.alias ? 'bí danh của ' + r.table.name : (r.table.cte ? 'CTE' : r.table.draft ? 'bảng tạm' : 'bảng') }); });
    else { local.all.forEach(m => items.push(...colsOf(m, m.name))); schema.forEach(m => items.push(...colsOf(m, m.name))); }
    items.push(...tablesList(local));
    FUNCS.forEach(f => items.push({ label: f, kind: 'fn', detail: FUNC_DOC_LC[f.toLowerCase()] || 'hàm', ins: f + '(' }));
    KWUP.forEach(k => items.push({ label: k, kind: 'kw', detail: 'từ khóa' }));
    SNIPS.forEach(s => items.push({ label: s.label, kind: 'snip', detail: s.detail, ins: s.ins }));
    return { items, wstart, order: ORDER };
  }
  function updateSigHelp() {
    if (wrapped || ac.open || ta.selectionStart !== ta.selectionEnd) { sigEl.hidden = true; return; }
    const v = ta.value, pos = ta.selectionStart, stm = statementAt(v, pos);
    const slice = blankLit(v.slice(stm.start, pos));
    let depth = 0, openAt = -1;
    for (let i = slice.length - 1; i >= 0; i--) {
      if (slice[i] === ')') depth++;
      else if (slice[i] === '(') { if (depth === 0) { openAt = i; break; } depth--; }
    }
    if (openAt < 0) { sigEl.hidden = true; return; }
    const fm = /([A-Za-z_][A-Za-z0-9_]*)\s*$/.exec(slice.slice(0, openAt));
    const doc = fm && FUNC_DOC_LC[fm[1].toLowerCase()];
    if (!doc) { sigEl.hidden = true; return; }
    sigEl.innerHTML = `<b>${esc(fm[1])}</b> · ${esc(doc)}`;
    sigEl.hidden = false;
    const p = caretXY(pos);
    sigEl.style.left = clamp(p.x, 6, Math.max(6, edEl.clientWidth - 360)) + 'px';
    sigEl.style.top = (p.y - LH - 30 > 0 ? p.y - LH - 30 : p.y + 4) + 'px';
  }
  function hlMatch(label, word) {
    if (!word) return esc(label);
    const i = label.toLowerCase().indexOf(word.toLowerCase());
    if (i < 0) return esc(label);
    return esc(label.slice(0, i)) + '<span class="achl">' + esc(label.slice(i, i + word.length)) + '</span>' + esc(label.slice(i + word.length));
  }
  function paintGhost() {
    const v = ta.value, pos = ta.selectionStart;
    if (wrapped || !ac.open || !ac.items.length || ta.selectionStart !== ta.selectionEnd || (pos < v.length && v[pos] !== '\n')) {
      ac.ghost = null; if (gh) gh.innerHTML = ''; return;
    }
    const it = ac.items[ac.sel], word = v.slice(ac.from, pos);
    const full = it.ins && !it.ins.includes('\n') && !it.ins.includes('$0') ? it.ins : it.label;
    if (word && !full.toLowerCase().startsWith(word.toLowerCase())) { ac.ghost = null; if (gh) gh.innerHTML = ''; return; }
    const suffix = full.slice(word.length);
    if (!suffix) { ac.ghost = null; if (gh) gh.innerHTML = ''; return; }
    ac.ghost = { from: ac.from, text: full };
    if (gh) gh.innerHTML = esc(v.slice(0, pos)) + '<span class="ghost-txt">' + esc(suffix) + '</span>' + esc(v.slice(pos)) + '\n ';
  }
  function closeAc() { ac.open = false; ac.ghost = null; acEl.hidden = true; if (gh) gh.innerHTML = ''; }
  function suggest(manual, typed) {
    if (!ENG || !ENG.ready || ta.selectionStart !== ta.selectionEnd) return closeAc();
    const v = ta.value, pos = ta.selectionStart;
    const word = (/[A-Za-z_][A-Za-z0-9_]*$/.exec(v.slice(Math.max(0, pos - 60), pos)) || [''])[0];
    if (inLiteral(v, pos)) return closeAc();
    const afterDot = v[pos - word.length - 1] === '.';
    if (!word && !manual && !afterDot) {
      const head = blankLit(v.slice(statementAt(v, pos).start, pos));
      if (!(typed === ' ' && /\b(?:from|join|into|update|table|view|truncate|describe|desc|on)\s$/i.test(head))) return closeAc();
    }
    const c = candidates(v, pos, word); if (!c) return closeAc();
    const seen = new Set(), list = [];
    for (const it of c.items) {
      const k = it.kind + '|' + it.label + '|' + it.detail; if (seen.has(k)) continue; seen.add(k);
      const s = score(it.label, word); if (s < 0) continue;
      list.push({ it, r: s * 10 + c.order[it.kind] - (it._boost || 0) });
    }
    list.sort((a, b) => a.r - b.r || a.it.label.length - b.it.label.length);
    const items = list.slice(0, 40).map(x => x.it);
    if (!items.length || (items.length === 1 && items[0].label === word)) return closeAc();
    ac.items = items; ac.sel = 0; ac.from = c.wstart; ac.open = true; sigEl.hidden = true;
    acEl.innerHTML = items.map((it, i) => `<div class="it${i ? '' : ' on'}" data-i="${i}"><span class="k k-${it.kind}">${KINDC[it.kind]}</span><b>${hlMatch(it.label, word)}</b><em>${esc(it.detail || '')}</em></div>`).join('');
    acEl.classList.toggle('wide', items.some(i => i.kind === 'fn' && (i.detail || '').length > 30));
    acEl.hidden = false; acEl.scrollTop = 0;
    const p = caretXY(c.wstart), h = Math.min(items.length, 8) * 24 + 8;
    if (window.innerWidth <= 900) {
      const top = p.y + Math.min(items.length, 6) * 32 + 8 > edEl.clientHeight && p.y - LH > 140
        ? Math.max(4, p.y - LH - Math.min(items.length, 6) * 32 - 8)
        : Math.max(4, p.y);
      acEl.style.left = '6px';
      acEl.style.top = top + 'px';
    } else {
      acEl.style.left = clamp(p.x, 0, Math.max(0, edEl.clientWidth - 280)) + 'px';
      acEl.style.top = (p.y + h > edEl.clientHeight && p.y - LH - h > 0 ? p.y - LH - h : p.y) + 'px';
    }
    paintGhost();
  }
  function put(text, start, end) {
    suppress = true; ta.focus(); ta.setSelectionRange(start, end);
    let ok = false; try { ok = document.execCommand && document.execCommand('insertText', false, text); } catch (e) {}
    if (!ok) { ta.setRangeText(text, start, end, 'end'); ta.dispatchEvent(new Event('input')); }
    suppress = false;
  }
  function accept(i) {
    const it = ac.items[i]; if (!it) return;
    let text = it.ins || (it.kind === 'col' || it.kind === 'table' || it.kind === 'alias' ? ident(it.label) : it.label), caret = -1;
    if (it.kind === 'snip') { caret = text.indexOf('$0'); text = text.replace('$0', ''); }
    const from = ac.from, to = ta.selectionStart; closeAc();
    put(text, from, to);
    if (caret >= 0) ta.setSelectionRange(from + caret, from + caret);
    if (text.endsWith('(')) put(')', ta.selectionStart, ta.selectionStart), ta.setSelectionRange(ta.selectionStart - 1, ta.selectionStart - 1);
    schedPaint(); schedDiag(); updateSigHelp();
  }
  function moveSel(d) {
    ac.sel = (ac.sel + d + ac.items.length) % ac.items.length;
    [...acEl.children].forEach((c, i) => c.classList.toggle('on', i === ac.sel));
    acEl.children[ac.sel].scrollIntoView({ block: 'nearest' });
    paintGhost();
  }
  acEl.addEventListener('mousedown', e => { e.preventDefault(); const it = e.target.closest('.it'); if (it) accept(+it.dataset.i); });

  /* ----- Find & Replace widget ----- */
  function jumpMatch(idx) {
    if (!matches.length) return;
    mIdx = ((idx % matches.length) + matches.length) % matches.length;
    fCnt.textContent = `${mIdx + 1}/${matches.length}`;
    const [a, b] = matches[mIdx], st = lineStarts(ta.value), ln = lineOf(st, a);
    paintMk();
    ta.setSelectionRange(a, b);
    const y = PADT + ln * LH;
    if (y < ta.scrollTop || y + LH > ta.scrollTop + ta.clientHeight) ta.scrollTop = Math.max(0, y - ta.clientHeight / 3);
    sync(); notifyStatus();
  }
  function openFind(withReplace) {
    findEl.hidden = false;
    fRow.hidden = !withReplace;
    fTog.textContent = withReplace ? '▾' : '▸';
    const sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);
    if (sel && !sel.includes('\n') && sel.length <= 120) fQ.value = sel;
    computeMatches(); paintMk();
    fQ.focus(); fQ.select();
  }
  function closeFind() {
    if (findEl.hidden) return;
    findEl.hidden = true; matches = []; mIdx = -1; paintMk(); ta.focus();
  }
  function replaceOne() {
    if (!matches.length) return;
    if (mIdx < 0) mIdx = 0;
    const [a, b] = matches[mIdx], rep = fR.value;
    put(rep, a, b);
    ta.setSelectionRange(a + rep.length, a + rep.length);
    paint(); schedDiag();
    if (matches.length) jumpMatch(mIdx);
  }
  function replaceAll() {
    if (!matches.length) return toast('Không có kết quả khớp để thay', 'bad');
    const v = ta.value, rep = fR.value, n = matches.length;
    let out = '', p = 0;
    for (const [a, b] of matches) { out += v.slice(p, a) + rep; p = b; }
    out += v.slice(p);
    put(out, 0, v.length);
    paint(); schedDiag();
    toast(`Đã thay ${n} chỗ`, 'ok');
  }
  fTog.onclick = () => { const open = fRow.hidden; fRow.hidden = !open; fTog.textContent = open ? '▾' : '▸'; if (open) fR.focus(); };
  fCase.onclick = () => { fOpts.icase = !fOpts.icase; fCase.classList.toggle('on', !fOpts.icase); computeMatches(); paintMk(); };
  fWord.onclick = () => { fOpts.word = !fOpts.word; fWord.classList.toggle('on', fOpts.word); computeMatches(); paintMk(); };
  fRe.onclick = () => { fOpts.re = !fOpts.re; fRe.classList.toggle('on', fOpts.re); computeMatches(); paintMk(); };
  $('.f-prev', findEl).onclick = () => jumpMatch(mIdx - 1);
  $('.f-next', findEl).onclick = () => jumpMatch(mIdx + 1);
  $('.f-close', findEl).onclick = closeFind;
  $('.f-one', findEl).onclick = replaceOne;
  $('.f-all', findEl).onclick = replaceAll;
  fQ.oninput = () => { mIdx = -1; computeMatches(); paintMk(); if (matches.length) { const [a] = matches[mIdx]; const ln = lineOf(lineStarts(ta.value), a); const y = PADT + ln * LH; if (y < ta.scrollTop || y + LH > ta.scrollTop + ta.clientHeight) ta.scrollTop = Math.max(0, y - ta.clientHeight / 3); } };
  fQ.onkeydown = e => {
    if (e.key === 'Enter') { e.preventDefault(); jumpMatch(mIdx + (e.shiftKey ? -1 : 1)); }
    else if (e.key === 'Escape') { e.preventDefault(); closeFind(); }
  };
  fR.onkeydown = e => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); replaceAll(); }
    else if (e.key === 'Enter') { e.preventDefault(); replaceOne(); }
    else if (e.key === 'Escape') { e.preventDefault(); closeFind(); }
  };

  /* ----- sự kiện editor & VS Code shortcuts ----- */
  const notifyStatus = () => { if (ed.onStatus) ed.onStatus(); };
  const emitFx = ch => {
    if (typeof FX === 'undefined' || !edEl.getBoundingClientRect) return;
    const r = edEl.getBoundingClientRect(), p = caretXY(ta.selectionStart);
    FX.burstAt(r.left + clamp(p.x, 40, Math.max(48, r.width - 12)), r.top + clamp(p.y - LH * 0.45, 8, Math.max(16, r.height - 8)), ch);
  };
  ta.addEventListener('input', e => {
    if (ed.onChange) ed.onChange(ta.value);
    schedPaint(); schedDiag(); notifyStatus(); updateSigHelp();
    if (suppress) return;
    emitFx(e.data || '');
    if (e.inputType === 'insertText' && e.data && e.data.length === 1) suggest(false, e.data);
    else if (ac.open && e.inputType === 'deleteContentBackward') suggest(false);
    else closeAc();
  });
  ta.addEventListener('scroll', () => { sync(); if (ac.open) closeAc(); sigEl.hidden = true; });
  ta.addEventListener('mousedown', () => { closeAc(); setTimeout(() => { paintMk(); paintGutter(lineStarts(ta.value), lastErMap); paintActiveLine(); notifyStatus(); updateSigHelp(); }, 0); });
  ta.addEventListener('keyup', e => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(e.key)) {
      paintMk(); paintActiveLine();
      paintGutter(lineStarts(ta.value), lastErMap); notifyStatus(); updateSigHelp();
    }
  });
  ta.addEventListener('blur', () => { closeAc(); tip.hidden = true; sigEl.hidden = true; });
  ta.addEventListener('focus', () => { lastEd = ed; notifyStatus(); });

  ta.addEventListener('keydown', e => {
    const mod = e.ctrlKey || e.metaKey;
    if (ac.open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); moveSel(e.key === 'ArrowDown' ? 1 : -1); return; }
      if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); accept(ac.sel); return; }
      if (e.key === 'ArrowRight' && ac.ghost && (ta.selectionStart === ta.value.length || ta.value[ta.selectionStart] === '\n')) { e.preventDefault(); accept(ac.sel); return; }
      if (e.key === 'Escape') { e.preventDefault(); closeAc(); return; }
      if (['ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'].includes(e.key)) closeAc();
    }
    if (e.key === 'Escape' && !findEl.hidden) { e.preventDefault(); closeFind(); return; }
    if (e.ctrlKey && e.code === 'Space') { e.preventDefault(); suggest(true); return; }
    if (mod && !e.altKey && e.key === 'Enter') { e.preventDefault(); onRun(); return; }
    if (e.key === 'F9' || (mod && e.altKey && e.key === 'Enter')) { e.preventDefault(); if (onRunStmt) onRunStmt(); else onRun(); return; }
    if (mod && !e.shiftKey && e.code === 'KeyF') { e.preventDefault(); openFind(false); return; }
    if (mod && !e.shiftKey && e.code === 'KeyH') { e.preventDefault(); openFind(true); return; }
    if (mod && !e.shiftKey && e.code === 'KeyG') { e.preventDefault(); if (typeof openCmdPalette === 'function') openCmdPalette(':'); return; }
    if (mod && e.key === '/') { e.preventDefault(); toggleComment(); return; }
    if (e.shiftKey && e.altKey && e.code === 'KeyF') { e.preventDefault(); ed.format(); return; }
    if (mod && !e.shiftKey && e.code === 'KeyD') { e.preventDefault(); selectNext(); return; }
    if (mod && e.shiftKey && e.code === 'KeyL') { e.preventDefault(); openFind(true); if (fR) fR.focus(); return; }
    if (mod && e.shiftKey && e.code === 'KeyK') { e.preventDefault(); deleteLines(); return; }
    if (mod && e.code === 'KeyS') { e.preventDefault(); if (ed.onSave) ed.onSave(); return; }
    if (e.altKey && !mod && e.shiftKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); dupLines(e.key === 'ArrowUp'); return; }
    if (e.altKey && !mod && !e.shiftKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); moveLines(e.key === 'ArrowUp' ? -1 : 1); return; }
    if (e.key === 'Tab') { e.preventDefault(); indentLines(e.shiftKey); return; }
    if (e.key === 'Enter' && !mod && !e.altKey && !e.shiftKey) { e.preventDefault(); smartEnter(); return; }
    if (!mod && !e.altKey && PAIRS[e.key]) { if (autoPair(e.key)) { e.preventDefault(); return; } }
    if (!mod && !e.altKey && CLOSERS.has(e.key) && skipCloser(e.key)) { e.preventDefault(); return; }
    if (e.key === 'Backspace' && !mod && !e.altKey && pairBackspace()) { e.preventDefault(); return; }
  });

  function lineRange(s, en) {
    const v = ta.value, ls = v.lastIndexOf('\n', s - 1) + 1;
    let le = v.indexOf('\n', en > s && v[en - 1] === '\n' ? en - 1 : en);
    if (le < 0) le = v.length;
    return [ls, le];
  }
  function indentLines(outdent) {
    const v = ta.value, s = ta.selectionStart, en = ta.selectionEnd;
    if (!outdent && s === en) { put('  ', s, en); schedPaint(); notifyStatus(); return; }
    const [ls, le] = lineRange(s, en), lines = v.slice(ls, le).split('\n');
    const out = lines.map(l => outdent ? l.replace(/^ {1,2}|^\t/, '') : (l.length || lines.length === 1 ? '  ' + l : l)).join('\n');
    put(out, ls, le);
    ta.setSelectionRange(ls, ls + out.length);
    schedPaint(); schedDiag(); notifyStatus();
  }
  function smartEnter() {
    const v = ta.value, s = ta.selectionStart, en = ta.selectionEnd;
    const ls = v.lastIndexOf('\n', s - 1) + 1, lineBefore = v.slice(ls, s);
    const indent = (/^[ \t]*/.exec(lineBefore) || [''])[0];
    const extra = /(\(\s*$|\b(?:begin|case|then|else)\s*$)/i.test(lineBefore) ? '  ' : '';
    const ins = '\n' + indent + extra;
    if (v[s] === ')' && lineBefore.endsWith('(')) {
      put(ins + '\n' + indent, s, en);
      ta.setSelectionRange(s + ins.length, s + ins.length);
    } else {
      put(ins, s, en);
    }
    schedPaint(); schedDiag(); notifyStatus(); emitFx('↵');
  }
  function autoPair(ch) {
    const close = PAIRS[ch], v = ta.value, s = ta.selectionStart, en = ta.selectionEnd;
    if (s !== en) {
      const sel = v.slice(s, en);
      put(ch + sel + close, s, en);
      ta.setSelectionRange(s + 1, en + 1);
      schedPaint(); schedDiag(); emitFx(ch); return true;
    }
    const next = v[s] || '';
    if ((ch === "'" || ch === '"') && /\w/.test(v[s - 1] || '')) return false;
    if (next && !/[\s),;\]}]/.test(next)) return false;
    put(ch + close, s, s);
    ta.setSelectionRange(s + 1, s + 1);
    schedPaint(); schedDiag(); emitFx(ch); return true;
  }
  function skipCloser(ch) {
    const s = ta.selectionStart, en = ta.selectionEnd;
    if (s !== en || ta.value[s] !== ch) return false;
    ta.setSelectionRange(s + 1, s + 1);
    paintMk(); notifyStatus(); return true;
  }
  function pairBackspace() {
    const v = ta.value, s = ta.selectionStart, en = ta.selectionEnd;
    if (s !== en || s === 0) return false;
    const prev = v[s - 1], next = v[s];
    if (PAIRS[prev] && PAIRS[prev] === next) {
      put('', s - 1, s + 1);
      schedPaint(); schedDiag(); return true;
    }
    return false;
  }
  function moveLines(dir) {
    const v = ta.value, s = ta.selectionStart, en = ta.selectionEnd, [ls, le] = lineRange(s, en);
    if (dir < 0 && ls === 0) return;
    if (dir > 0 && le === v.length) return;
    const block = v.slice(ls, le);
    if (dir < 0) {
      const prevS = v.lastIndexOf('\n', ls - 2) + 1, prev = v.slice(prevS, ls - 1);
      put(block + '\n' + prev, prevS, le);
      ta.setSelectionRange(prevS + (s - ls), prevS + (en - ls));
    } else {
      let nextE = v.indexOf('\n', le + 1); if (nextE < 0) nextE = v.length;
      const next = v.slice(le + 1, nextE);
      put(next + '\n' + block, ls, nextE);
      const shift = next.length + 1;
      ta.setSelectionRange(s + shift, en + shift);
    }
    schedPaint(); schedDiag(); notifyStatus();
  }
  function dupLines(up) {
    const v = ta.value, s = ta.selectionStart, en = ta.selectionEnd, [ls, le] = lineRange(s, en);
    const block = v.slice(ls, le);
    put(block + '\n' + block, ls, le);
    const off = up ? 0 : block.length + 1;
    ta.setSelectionRange(s + off, en + off);
    schedPaint(); schedDiag(); notifyStatus();
  }
  function deleteLines() {
    const v = ta.value, [ls, le] = lineRange(ta.selectionStart, ta.selectionEnd);
    const from = le < v.length ? ls : Math.max(0, ls - 1);
    const to = le < v.length ? le + 1 : le;
    put('', from, to);
    ta.setSelectionRange(from, from);
    schedPaint(); schedDiag(); notifyStatus();
  }
  function toggleComment() {
    const v = ta.value, [s, e] = lineRange(ta.selectionStart, ta.selectionEnd);
    const lines = v.slice(s, e).split('\n'), all = lines.every(l => !l.trim() || /^\s*--/.test(l));
    const out = lines.map(l => all ? l.replace(/^(\s*)-- ?/, '$1') : (l.trim() ? l.replace(/^(\s*)/, '$1-- ') : l)).join('\n');
    put(out, s, e); ta.setSelectionRange(s, s + out.length);
    schedPaint(); schedDiag();
  }
  function selectNext() {
    const v = ta.value; let s = ta.selectionStart, en = ta.selectionEnd;
    if (s === en) { const l = /[\w]*$/.exec(v.slice(0, s))[0], r = /^[\w]*/.exec(v.slice(s))[0]; ta.setSelectionRange(s - l.length, s + r.length); notifyStatus(); return; }
    const sel = v.slice(s, en); let i = v.indexOf(sel, en); if (i < 0) i = v.indexOf(sel);
    if (i >= 0) { ta.setSelectionRange(i, i + sel.length); const ln = lineOf(lineStarts(v), i); if ((ln + 1) * LH > ta.scrollTop + ta.clientHeight || ln * LH < ta.scrollTop) ta.scrollTop = Math.max(0, (ln - 3) * LH); notifyStatus(); }
  }

  /* ----- hover tooltip: lỗi + thông tin bảng/hàm như VSCode ----- */
  let mvRaf = 0;
  function wordAt(v, off) {
    if (off < 0 || off >= v.length || !/[A-Za-z0-9_]/.test(v[off])) return '';
    let a = off, b = off;
    while (a > 0 && /[A-Za-z0-9_]/.test(v[a - 1])) a--;
    while (b < v.length && /[A-Za-z0-9_]/.test(v[b])) b++;
    return v.slice(a, b);
  }
  ta.addEventListener('mousemove', e => {
    if (wrapped || mvRaf) return;
    mvRaf = requestAnimationFrame(() => {
      mvRaf = 0;
      const r = ta.getBoundingClientRect(), v = ta.value, st = lineStarts(v);
      const ln = Math.floor((e.clientY - r.top - PADT + ta.scrollTop) / LH);
      if (ln < 0 || ln >= st.length) { tip.hidden = true; return; }
      const col = Math.floor((e.clientX - r.left - 14 + ta.scrollLeft) / charW(edEl)), off = st[ln] + col;
      const lineEnd = ln + 1 < st.length ? st[ln + 1] - 1 : v.length;
      if (col < 0 || off > lineEnd) { tip.hidden = true; return; }
      const d = diags.find(x => off >= x.from && off < Math.max(x.to, x.from + 1));
      if (d) {
        tip.className = 'tip ' + (d.level === 'warn' ? 'warn' : 'err');
        tip.textContent = d.msg; tip.hidden = false;
      } else {
        const w = wordAt(v, off);
        const fnDoc = w && FUNC_DOC_LC[w.toLowerCase()];
        const tbl = w && schema.find(m => m.name.toLowerCase() === w.toLowerCase());
        if (fnDoc) {
          tip.className = 'tip';
          tip.innerHTML = `<div class="tip-h">ƒ ${esc(w)}</div><div>${esc(fnDoc)}</div>`;
          tip.hidden = false;
        } else if (tbl) {
          tip.className = 'tip';
          const preview = tbl.cols.slice(0, 10).map(c => `${c.n}${c.t ? ' : ' + c.t : ''}${c.pk ? ' [PK]' : ''}`).join('\n') + (tbl.cols.length > 10 ? `\n… (+${tbl.cols.length - 10} cột)` : '');
          tip.innerHTML = `<div class="tip-h">${esc(tbl.type === 'view' ? 'View' : 'Bảng')} ${esc(tbl.name)}${tbl.n != null ? ` (${tbl.n} dòng)` : ''}</div><div class="tip-cols">${esc(preview)}</div>`;
          tip.hidden = false;
        } else { tip.hidden = true; return; }
      }
      tip.style.left = clamp(e.clientX - r.left - 12, 6, Math.max(6, r.width - 340)) + 'px';
      tip.style.top = (e.clientY - r.top + 18) + 'px';
    });
  });
  gut.addEventListener('click', e => {
    const b = e.target.closest('.gut-cte');
    if (b && typeof ed.debugCte === 'function') ed.debugCte(b.dataset.cte);
  });
  gut.addEventListener('contextmenu', e => {
    const ctes = typeof extractCTEsDetailed === 'function' ? extractCTEsDetailed(statementAt(ta.value, ta.selectionStart).text) : [];
    if (!ctes.length && typeof showCtx !== 'function') return;
    e.preventDefault();
    const items = [{ h: 'SQL Studio Debugger' }];
    ctes.slice(0, 10).forEach(c => items.push({ t: `▶ Xem thử CTE: ${c.name}`, f: () => ed.debugCte && ed.debugCte(c.name) }));
    if (ctes.length) items.push('-');
    if (typeof EXPLAIN_VIZ !== 'undefined') items.push({ t: '🔎 Phân tích EXPLAIN (Plan)', f: () => EXPLAIN_VIZ.runExplainForSql(ed.stmtAtCursor() || ed.sql()) });
    items.push({ t: '✨ Định dạng code SQL', f: () => ed.format() });
    if (typeof showCtx === 'function') showCtx(e.clientX, e.clientY, items);
  });
  ta.addEventListener('mouseleave', () => { tip.hidden = true; });
  prob.addEventListener('click', () => { if (prob._d) ed.jumpTo(prob._d.from, prob._d.to); });

  /* ----- API ----- */
  Object.assign(ed, {
    paint, host,
    load(text) { ta.value = text || ''; ta.scrollTop = ta.scrollLeft = 0; closeAc(); sigEl.hidden = true; diags = []; paint(); schedDiag(); notifyStatus(); },
    sql() { const s = ta.selectionStart, e = ta.selectionEnd; return (e > s ? ta.value.slice(s, e) : ta.value).trim(); },
    stmtAtCursor() { const s = ta.selectionStart, e = ta.selectionEnd; if (e > s) return ta.value.slice(s, e).trim(); return statementAt(ta.value, s).text.trim(); },
    insert(t) { put(t, ta.selectionStart, ta.selectionEnd); schedPaint(); schedDiag(); },
    appendSelect(t) {
      const v = ta.value, gap = v && !v.endsWith('\n') ? '\n\n' : v ? '\n' : '';
      ta.value = v + gap + t; const end = ta.value.length;
      ta.focus(); ta.setSelectionRange(end - t.length, end); ta.scrollTop = ta.scrollHeight;
      if (ed.onChange) ed.onChange(ta.value); paint(); schedDiag(); notifyStatus();
    },
    set(v) { ta.value = v; if (ed.onChange) ed.onChange(v); paint(); schedDiag(); notifyStatus(); },
    jumpTo(from, to) {
      const st = lineStarts(ta.value), ln = lineOf(st, from);
      ta.focus(); ta.setSelectionRange(from, Math.max(to || from, from));
      ta.scrollTop = Math.max(0, (ln - 3) * LH);
      sync(); notifyStatus();
    },
    goToLine(lineNo) {
      const st = lineStarts(ta.value), idx = clamp((lineNo | 0) - 1, 0, st.length - 1);
      ed.jumpTo(st[idx], st[idx]);
    },
    setWrap(on) {
      wrapped = !!on;
      edEl.classList.toggle('wrap', wrapped);
      ta.setAttribute('wrap', wrapped ? 'soft' : 'off');
      if (wrapped) ta.scrollLeft = 0;
      paintActiveLine(); sync();
    },
    openFind, closeFind, cursorPos, lineOfOffset(off) { const st = lineStarts(ta.value), ln = lineOf(st, off); return { line: ln + 1, col: off - st[ln] + 1 }; },
    async format() {
      try {
        if (!window.sqlFormatter) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'vendor/sql-formatter.min.js'; s.onload = res; s.onerror = () => rej(new Error('không nạp được thư viện định dạng')); document.head.appendChild(s); });
        const s0 = ta.selectionStart, e0 = ta.selectionEnd, part = e0 > s0, src = part ? ta.value.slice(s0, e0) : ta.value;
        if (!src.trim()) return;
        const lang = LANG_KIND === 'pg' ? 'postgresql' : LANG_KIND === 'duckdb' ? 'duckdb' : LANG_KIND === 'mysql' ? 'mysql' : 'sqlite';
        const out = sqlFormatter.format(src, { language: lang, keywordCase: 'upper', tabWidth: 2, linesBetweenQueries: 1 });
        put(out.replace(/\s+$/, part ? '' : '\n'), part ? s0 : 0, part ? e0 : ta.value.length); schedPaint(); schedDiag(); toast('Đã định dạng code', 'ok');
      } catch (err) { toast('Không định dạng được: ' + err.message, 'bad'); }
    },
    debugCte(targetName) {
      if (typeof buildCteDebugSql !== 'function') return;
      const res = buildCteDebugSql(ta.value, ta.selectionStart, targetName);
      if (!res) return toast('Đặt con trỏ vào trong khối WITH ... AS (...) để xem thử CTE', 'bad');
      if (ed.onDebugCte) return ed.onDebugCte(res.sql, res.name);
      return res;
    },
    revalidate: schedDiag,
    clearCaches() {
      lsVal = null; lsArr = [0];
      lastHlVal = null; lastHlSv = -1; lastHlLv = -1; lastActTop = '';
      cteVal = null; cteLv = -1; cteMapCache = new Map();
      selfDraftVal = null; selfDraftLv = -1; selfDrafts = [];
      peerDraftVal = null; peerDraftLv = -1; peerDrafts = [];
      diagCache.clear(); diagCacheKey = ''; gutKey = ''; lastErMap = new Map();
    },
    getDiags: () => diags, suggest, runDiag
  });
  return ed;
}
