'use strict';
/* Giao diện phụ: màu chủ đề dịu mắt, hộp thoại in-app, bảng lệnh VS Code, chia sẻ, sao lưu/khôi phục */
const THEMES = [
  ['vscode', 'Slate Obsidian', '#0d1117', '#3b82f6', 'dark'],
  ['github', 'GitHub Dimmed', '#22272e', '#539bf5', 'dark'],
  ['onedark', 'One Dark Pro', '#282c34', '#61afef', 'dark'],
  ['monokai', 'Monokai Pro', '#2d2a2e', '#ffd866', 'dark'],
  ['kanagawa', 'Kanagawa Sóng', '#1f1f28', '#7e9cd8', 'dark'],
  ['ayu', 'Ayu Mirage', '#1f2430', '#ffcc66', 'dark'],
  ['cobalt', 'Cobalt2 Biển', '#193549', '#ffc600', 'dark'],
  ['nord', 'Nord Bắc Âu', '#2e3440', '#88c0d0', 'dark'],
  ['tokyo', 'Tokyo Night', '#1a1b26', '#7aa2f7', 'dark'],
  ['dracula', 'Dracula', '#282a36', '#bd93f9', 'dark'],
  ['gruvbox', 'Gruvbox Ấm', '#282828', '#fabd2f', 'dark'],
  ['everforest', 'Rừng dịu', '#272e33', '#a7c080', 'dark'],
  ['mocha', 'Catppuccin', '#1e1e2e', '#cba6f7', 'dark'],
  ['midnight', 'Đêm sâu', '#0d1326', '#7dd3fc', 'dark'],
  ['ghlight', 'GitHub Light', '#f6f8fa', '#0969da', 'light'],
  ['latte', 'Catppuccin Latte', '#eff1f5', '#1e66f5', 'light'],
  ['paper', 'Giấy ấm', '#faf8f2', '#2563eb', 'light'],
  ['sand', 'Cát ấm', '#f4efe6', '#b45309', 'light'],
  ['sakura', 'Sakura Phấn', '#fdf2f4', '#db2777', 'light'],
  ['solar', 'Solarized Cát', '#fdf6e3', '#268bd2', 'light'],
  ['rosepine', 'Rosé Dawn', '#faf4ed', '#b4637a', 'light'],
  ['ocean', 'Sáng dịu', '#f8fafc', '#0284c7', 'light'],
  ['emerald', 'Bạc hà', '#f4f9f6', '#0f766e', 'light']
];
function setTheme(t) {
  document.documentElement.dataset.theme = t; LS.set('sqlab_theme', t);
  const sw = list => list.map(([k, n, bg, ac]) => `<button data-t="${k}" class="${k === t ? 'on' : ''}"><i style="background:linear-gradient(135deg,${bg} 62%,${ac} 62%)"></i><span>${n}</span></button>`).join('');
  $('#themePop').innerHTML = '<div class="tp-head"><h4>Màu chủ đề (' + THEMES.length + ')</h4><button type="button" class="icon tp-close" aria-label="Đóng">×</button></div>' +
    '<div class="tgrp">Tối (14 giao diện)</div><div class="sw">' + sw(THEMES.filter(x => x[4] === 'dark')) + '</div>' +
    '<div class="tgrp">Sáng (9 giao diện)</div><div class="sw">' + sw(THEMES.filter(x => x[4] === 'light')) + '</div>';
  const tc = document.querySelector('meta[name="theme-color"]');
  if (tc) {
    const barCol = getComputedStyle(document.documentElement).getPropertyValue('--bar').trim();
    if (barCol) tc.setAttribute('content', barCol);
  }
  if (typeof FX !== 'undefined') FX.refreshPalette();
}

/* ---------- hộp thoại trong app (thay confirm / prompt mặc định) ---------- */
let _dlgRes = null;
function closeDlg(val) {
  const m = $('#dlgModal'); if (!m || m.hidden) return;
  m.hidden = true;
  const r = _dlgRes; _dlgRes = null;
  if (r) r(val);
}
function askDialog({ title, msg, input, defVal, okText, danger }) {
  return new Promise(res => {
    if (_dlgRes) closeDlg(input ? null : false);
    _dlgRes = res;
    $('#dlgTitle').textContent = title || 'Xác nhận';
    $('#dlgMsg').textContent = msg || '';
    const wrap = $('#dlgInpWrap'), inp = $('#dlgInp');
    wrap.hidden = !input;
    if (input) { inp.value = defVal ?? ''; }
    const okBtn = $('#dlgOk');
    okBtn.textContent = okText || 'Đồng ý';
    okBtn.className = danger ? 'primary danger' : 'primary';
    $('#dlgModal').hidden = false;
    setTimeout(() => { if (input) { inp.focus(); inp.select(); } else okBtn.focus(); }, 10);
  });
}
const askConfirm = (msg, opts = {}) => askDialog({ title: opts.title || 'Xác nhận', msg, okText: opts.okText || 'Đồng ý', danger: !!opts.danger, input: false });
const askPrompt = (msg, defVal = '', opts = {}) => askDialog({ title: opts.title || 'Nhập giá trị', msg, defVal, okText: opts.okText || 'Lưu', input: true });
function initDialogs() {
  $('#dlgCancel').onclick = () => closeDlg($('#dlgInpWrap').hidden ? false : null);
  $('#dlgClose').onclick = () => closeDlg($('#dlgInpWrap').hidden ? false : null);
  $('#dlgOk').onclick = () => closeDlg($('#dlgInpWrap').hidden ? true : $('#dlgInp').value);
  $('#dlgInp').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); closeDlg($('#dlgInp').value); } };
  $('#dlgModal').addEventListener('mousedown', e => { if (e.target === $('#dlgModal')) closeDlg($('#dlgInpWrap').hidden ? false : null); });
}

/* ---------- Bảng lệnh nhanh (Command Palette: Ctrl+Shift+P / F1) ---------- */
let cmdItems = [], cmdSel = 0;
function buildCmdList() {
  const ed = lastEd || editors.query;
  const list = [
    { tag: 'Chạy', label: 'Chạy Script (khung trái)', kbd: 'Ctrl+Enter', fn: () => run('Script') },
    { tag: 'Chạy', label: 'Chạy Truy vấn (khung phải)', kbd: 'Ctrl+Enter', fn: () => run('Query') },
    { tag: 'Chạy', label: 'Chạy câu lệnh tại con trỏ', kbd: 'F9', fn: () => runCurrentStmt(ed) },
    { tag: 'Chạy', label: 'Giải thích kế hoạch thực thi (EXPLAIN)', fn: () => explainRun() },
    { tag: 'Code', label: 'Định dạng code SQL', kbd: 'Shift+Alt+F', fn: () => ed && ed.format() },
    { tag: 'Code', label: 'Tìm kiếm & thay thế trong editor', kbd: 'Ctrl+F', fn: () => ed && ed.openFind(false) },
    { tag: 'Code', label: 'Đi tới dòng...', kbd: 'Ctrl+G', fn: () => openCmdPalette(':') },
    { tag: 'Code', label: 'Bật/tắt xuống dòng tự động (Word Wrap)', kbd: 'Alt+Z', fn: () => toggleWrap() },
    { tag: 'Code', label: 'Phóng to cỡ chữ editor', kbd: 'Ctrl+=', fn: () => changeEditorFont(1) },
    { tag: 'Code', label: 'Thu nhỏ cỡ chữ editor', kbd: 'Ctrl+-', fn: () => changeEditorFont(-1) },
    { tag: 'Code', label: 'Đặt lại cỡ chữ editor (13px)', kbd: 'Ctrl+0', fn: () => changeEditorFont(0) },
    { tag: 'Giao diện', label: 'Ẩn/hiện Sidebar', kbd: 'Ctrl+B', fn: () => setMin(!$('#side').classList.contains('min')) },
    { tag: 'Giao diện', label: 'Ẩn/hiện khung Kết quả bên dưới', kbd: 'Ctrl+J', fn: () => toggleBottomPanel() },
    { tag: 'Giao diện', label: 'Phóng to / Thu vừa khung Kết quả', fn: () => toggleBottomMax() },
    { tag: 'Hiệu năng', label: 'Bật/tắt chế độ tiết kiệm CPU/GPU (Eco Mode)', fn: () => typeof FX !== 'undefined' && FX.toggleEco() },
    { tag: 'Hiệu năng', label: 'Giải phóng RAM (khởi động lại engine WASM sạch)', fn: () => typeof recycleEngine === 'function' && recycleEngine() },
    { tag: 'Học tập', label: 'Đồng hồ Pomodoro 25p / Đếm giờ: Bắt đầu / Tạm dừng', fn: () => toggleTimer() },
    { tag: 'Học tập', label: 'Đồng hồ: Đặt lại 25:00 / Đổi chế độ', fn: () => resetTimer(true) },
    { tag: 'Giao diện', label: 'Mở tab Vấn đề (lỗi & cảnh báo)', fn: () => { if ($('#bottom').classList.contains('min')) toggleBottomPanel(); showBottom('prob'); } },
    { tag: 'Phân tích', label: 'Mở Biểu đồ nhanh từ kết quả (Quick Chart)', fn: () => showBottom('chart') },
    { tag: 'Phân tích', label: 'Mở Sơ đồ quan hệ bảng (ERD Diagram)', fn: () => showBottom('erd') },
    { tag: 'Phân tích', label: 'Ghim kết quả đang xem để đối chiếu', fn: () => pinCurrentResult() },
    { tag: 'Mẫu', label: 'Nạp dữ liệu mẫu: Quản lý Sinh viên (4 bảng FK)', fn: () => loadSampleDataset('school') },
    { tag: 'Mẫu', label: 'Nạp dữ liệu mẫu: Bán hàng & Doanh thu', fn: () => loadSampleDataset('shop') },
    { tag: 'Mẫu', label: 'Nạp dữ liệu mẫu: Bản đồ TP.HCM (PostGIS)', fn: () => loadSampleDataset('hcm_gis') },
    { tag: 'Dữ liệu', label: 'Nhập file CSV / TSV thành bảng mới', fn: () => openCsvModal() },
    { tag: 'Code', label: 'Lưu truy vấn hiện tại vào Đã lưu ★', fn: () => addBookmark(ed === editors.script ? 'Script' : 'Query') },
    { tag: 'Giao diện', label: 'Bố cục: Chuẩn (Script | Truy vấn)', fn: () => setLayout('std') },
    { tag: 'Giao diện', label: 'Bố cục: Tập trung (ẩn khung Script)', fn: () => setLayout('wide') },
    { tag: 'Giao diện', label: 'Bố cục: Kết quả | Bản đồ', fn: () => setLayout('split') },
    { tag: 'Giao diện', label: 'Bố cục: Code | Bản đồ', fn: () => setLayout('codemap') },
    { tag: 'Bài tập', label: 'Đề bài: Thế chỗ khung Script (Kiểu A)', fn: () => typeof EX !== 'undefined' && EX.setMode('split') },
    { tag: 'Bài tập', label: 'Đề bài: Bật/tắt cửa sổ nổi PiP (Kiểu B)', kbd: 'Alt+Q', fn: () => typeof EX !== 'undefined' && EX.toggleFloat() },
    { tag: 'Bài tập', label: 'Đề bài: Mở trong Sidebar trái (Kiểu C)', fn: () => typeof EX !== 'undefined' && EX.setMode('side') },
    { tag: 'Bài tập', label: 'Đề bài: Dán / Thêm câu hỏi mới', fn: () => typeof EX !== 'undefined' && EX.openPasteModal(-1) },
    { tag: 'Bài tập', label: 'Bài tập: Xuất toàn bộ đề + bài làm (.sql)', fn: () => typeof EX !== 'undefined' && EX.exportSolutionsSql() },
    { tag: 'Kiến thức', label: 'Mở Giáo trình PostgreSQL & PostGIS (kiểu W3Schools)', kbd: 'F2', fn: () => typeof LEARN !== 'undefined' && LEARN.open() },
    { tag: 'Lộ trình', label: 'Mở Lộ trình 11 Level (2.200 bài PostgreSQL & PostGIS)', kbd: 'F3', fn: () => typeof PRACTICE !== 'undefined' && PRACTICE.open() },
    { tag: 'Mẫu', label: 'Nạp dữ liệu chuẩn: PG Roadmap 11 Level (12 bảng)', fn: () => loadSampleDataset('pg_roadmap') },
    { tag: 'Mẫu', label: 'Nạp dữ liệu chuẩn: GIS Roadmap 11 Level (7 bảng PostGIS)', fn: () => loadSampleDataset('gis_roadmap') },
    { tag: 'Kiến thức', label: 'Giáo trình PostgreSQL (kiểu W3Schools)', fn: () => typeof LEARN !== 'undefined' && LEARN.open({ track: 'pg' }) },
    { tag: 'Kiến thức', label: 'Giáo trình PostGIS', fn: () => typeof LEARN !== 'undefined' && LEARN.open({ track: 'pgis' }) },
    { tag: 'Data Engineer', label: 'Visual Plan: Phân tích EXPLAIN ANALYZE câu hiện tại', fn: () => typeof EXPLAIN_VIZ !== 'undefined' && EXPLAIN_VIZ.runExplainForSql(editors.query.stmtAtCursor() || editors.query.sql()) },
    { tag: 'Data Engineer', label: 'Data Quality: Mở Profiler & Kiểm tra trùng/NULL', fn: () => typeof DE_STUDIO !== 'undefined' && (setMin(false), setSideTab('dq'), DE_STUDIO.renderDqPanel()) },
    { tag: 'Data Engineer', label: 'Pipeline Studio: Lineage DAG, Incremental & CDC Lab', fn: () => typeof PIPELINE !== 'undefined' && (setMin(false), setSideTab('pipe'), PIPELINE.renderPipePanel()) },
    { tag: 'Data Engineer', label: 'Xem thử CTE tại con trỏ (CTE Step Debugger)', fn: () => (lastEd || editors.query).debugCte && (lastEd || editors.query).debugCte() },
    { tag: 'Data Engineer', label: 'Sinh 50.000 dòng Stress Test hiệu năng Index', fn: () => typeof DE_STUDIO !== 'undefined' && DE_STUDIO.generateBigData(50000) },
    { tag: 'DB', label: 'Xuất sao lưu TOÀN BỘ Workspace (.sqlab-workspace.json)', fn: () => exportWorkspaceBackup() },
    { tag: 'Tab', label: 'Thêm tab Script mới', fn: () => addTab('L') },
    { tag: 'Tab', label: 'Thêm tab Truy vấn mới', fn: () => addTab('R') },
    { tag: 'DB', label: 'Tạo database mới', fn: () => openNewModal() },
    { tag: 'DB', label: 'Đổi tên database hiện tại', fn: () => renameProject() },
    { tag: 'DB', label: 'Đổi ngôn ngữ / Engine database...', fn: () => openChangeEngineModal() },
    { tag: 'DB', label: 'Nhân bản database hiện tại', fn: () => duplicateProject() },
    { tag: 'DB', label: 'Làm trống tất cả bảng trong database', fn: () => clearDatabaseTables() },
    { tag: 'DB', label: 'Xóa database hiện tại', fn: () => deleteProject() },
    { tag: 'DB', label: 'Bật/tắt Giao dịch an toàn (Auto ROLLBACK)', fn: () => { $('#atomic').checked = !$('#atomic').checked; $('#atomic').dispatchEvent(new Event('change')); } },
    { tag: 'DB', label: 'Mở Sao lưu & Khôi phục', fn: () => $('#btnBackup').click() },
    { tag: 'DB', label: 'Mở Chia sẻ code', fn: () => $('#btnShare').click() },
    { tag: 'Trợ giúp', label: 'Xem danh sách Phím tắt', fn: () => { $('#keysModal').hidden = false; } }
  ];
  for (const [k, name, , , mode] of THEMES) {
    list.push({ tag: 'Chủ đề', label: `Đổi chủ đề: ${name}`, desc: mode === 'dark' ? 'Tối dịu mắt' : 'Sáng nhẹ', fn: () => setTheme(k) });
  }
  if (typeof TYPING_FX !== 'undefined') {
    for (const [k, name, desc] of TYPING_FX) list.push({ tag: 'FX Gõ', label: `Hiệu ứng gõ: ${name}`, desc, fn: () => FX.setTyping(k) });
    for (const [k, name, desc] of MOUSE_FX) list.push({ tag: 'FX Chuột', label: `Hiệu ứng chuột: ${name}`, desc, fn: () => FX.setMouse(k) });
  }
  for (const m of schema) {
    const sch = m.schema || (ENG && ENG.kind === 'pg' ? 'public' : 'main');
    list.push({ tag: m.type === 'view' ? 'View' : 'Bảng', label: `Xem dữ liệu: ${m.name}`, desc: `${m.cols.length} cột${m.n != null ? ' · ' + m.n + ' dòng' : ''}`, fn: () => viewData(m.name, sch) });
    list.push({ tag: 'Cấu trúc', label: `Inspect cấu trúc: ${m.name}`, desc: `${m.cols.length} cột`, fn: () => openInspector(m.name, sch) });
  }
  return list;
}
function renderCmdList() {
  const q = $('#cmdInp').value.trim(), ed = lastEd || editors.query;
  if (/^:\d*$/.test(q)) {
    const ln = parseInt(q.slice(1), 10) || 1;
    cmdItems = [{ tag: 'Dòng', label: `Đi tới dòng ${ln}`, desc: ed === editors.script ? 'Script' : 'Truy vấn', fn: () => ed && ed.goToLine(ln) }];
  } else {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    const all = buildCmdList();
    cmdItems = (terms.length ? all.filter(it => {
      const hay = (it.tag + ' ' + it.label + ' ' + (it.desc || '')).toLowerCase();
      return terms.every(w => hay.includes(w));
    }) : all).slice(0, 40);
  }
  cmdSel = 0;
  $('#cmdList').innerHTML = cmdItems.length
    ? cmdItems.map((it, i) => `<div class="cmdit${i ? '' : ' on'}" data-i="${i}"><span class="ctag">${esc(it.tag)}</span><span class="clab">${esc(it.label)}</span>${it.desc ? `<span class="cdesc">${esc(it.desc)}</span>` : ''}${it.kbd ? `<kbd>${esc(it.kbd)}</kbd>` : ''}</div>`).join('')
    : '<p class="empty">Không tìm thấy lệnh hoặc bảng phù hợp.</p>';
}
function openCmdPalette(prefill = '') {
  $('#cmdModal').hidden = false;
  $('#cmdInp').value = prefill;
  renderCmdList();
  $('#cmdInp').focus();
  if (prefill === ':') $('#cmdInp').setSelectionRange(1, 1);
}
function runCmdAt(i) {
  const it = cmdItems[i]; if (!it) return;
  $('#cmdModal').hidden = true;
  it.fn();
}
function initCmdPalette() {
  $('#cmdInp').oninput = renderCmdList;
  $('#cmdInp').onkeydown = e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); if (!cmdItems.length) return;
      cmdSel = (cmdSel + (e.key === 'ArrowDown' ? 1 : -1) + cmdItems.length) % cmdItems.length;
      $$('#cmdList .cmdit').forEach((el, idx) => el.classList.toggle('on', idx === cmdSel));
      const cur = $('#cmdList').children[cmdSel]; if (cur) cur.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') { e.preventDefault(); runCmdAt(cmdSel); }
  };
  $('#cmdList').onclick = e => { const it = e.target.closest('.cmdit'); if (it) runCmdAt(+it.dataset.i); };
  $('#cmdModal').addEventListener('mousedown', e => { if (e.target === $('#cmdModal')) $('#cmdModal').hidden = true; });
}
/* ---------- Đồng hồ tập trung / Pomodoro trên Status Bar ---------- */
let _tmSec = 25 * 60, _tmOn = false, _tmPom = true, _tmInt = 0;
function paintTimer() {
  const el = $('#sbTimer'); if (!el) return;
  const s = Math.max(0, _tmSec), mm = String(Math.floor(s / 60)).padStart(2, '0'), ss = String(s % 60).padStart(2, '0');
  el.classList.toggle('on', _tmOn);
  el.innerHTML = `${ic('clock')}<span>${mm}:${ss}</span>`;
  el.title = (_tmPom ? 'Pomodoro 25p' : 'Đếm giờ làm bài') + ' · Bấm: Chạy/Tạm dừng · Chuột phải: Đổi chế độ & Đặt lại';
}
function toggleTimer() {
  _tmOn = !_tmOn;
  clearInterval(_tmInt);
  if (_tmOn) {
    _tmInt = setInterval(() => {
      if (_tmPom) {
        if (--_tmSec <= 0) {
          _tmSec = 0; _tmOn = false; clearInterval(_tmInt);
          toast('Hết 25 phút tập trung! Nghỉ ngơi chút nhé.', 'ok');
        }
      } else _tmSec++;
      paintTimer();
    }, 1000);
  }
  paintTimer();
}
function resetTimer(switchMode) {
  _tmOn = false; clearInterval(_tmInt);
  if (switchMode) _tmPom = !_tmPom;
  _tmSec = _tmPom ? 25 * 60 : 0;
  paintTimer();
  if (switchMode) toast(_tmPom ? 'Chế độ: Pomodoro 25 phút' : 'Chế độ: Đếm xuôi thời gian làm bài', 'ok');
}
function initTimer() {
  const el = $('#sbTimer'); if (!el) return;
  paintTimer();
  el.onclick = () => toggleTimer();
  el.oncontextmenu = e => { e.preventDefault(); resetTimer(true); };
}
/* ---------- xem ô / bản ghi ---------- */
let viewText = '', viewDelCtx = null;
function openCellView(v, col) {
  viewDelCtx = null; $('#vDel').hidden = true;
  let txt = v === null ? 'NULL' : v instanceof Uint8Array ? `[BLOB ${v.length} byte]` : String(v);
  try { if (typeof v === 'string' && /^\s*[\[{]/.test(v)) txt = JSON.stringify(JSON.parse(v), null, 2); } catch (e) {}
  viewText = txt; $('#vTitle').textContent = col; $('#vBody').innerHTML = `<pre>${esc(txt)}</pre>`; $('#viewModal').hidden = false;
}
function openRecord(cols, row, editCtx) {
  viewDelCtx = editCtx ? { cols, row, editCtx } : null;
  $('#vDel').hidden = !viewDelCtx;
  viewText = cols.map((c, i) => `${c}: ${row[i] === null ? 'NULL' : row[i]}`).join('\n');
  $('#vTitle').textContent = 'Bản ghi'; $('#vBody').innerHTML = '<table>' + cols.map((c, i) => `<tr><th>${esc(c)}</th><td>${row[i] === null ? '<i style="color:var(--mute)">NULL</i>' : esc(row[i] instanceof Uint8Array ? `[BLOB ${row[i].length} byte]` : row[i])}</td></tr>`).join('') + '</table>';
  $('#viewModal').hidden = false;
}
/* ---------- lưu tab ra file .sql ---------- */
function saveTabFile(g) {
  const t = curTab(g); if (!t) return;
  download(safeName(t.name) + '.sql', t.text, 'text/plain'); toast('Đã lưu "' + t.name + '" thành file .sql', 'ok');
}
/* ---------- chia sẻ code ---------- */
async function buildShare() {
  return toCode({ v: 1, e: ENG.kind, g: !!ENG.gis, name: curProject().name, L: G.L.tabs.map(t => ({ n: t.name, t: t.text })), R: G.R.tabs.map(t => ({ n: t.name, t: t.text })) }, 'SQLABQ');
}
async function openShared(obj) {
  if (!obj || !obj.v || !Array.isArray(obj.L) || !Array.isArray(obj.R)) throw new Error('không phải mã chia sẻ code');
  const eng = ['pg', 'duckdb', 'mysql'].includes(obj.e) ? obj.e : 'sqlite';
  await addProject((obj.name || 'Chia sẻ') + ' (chia sẻ)', { engine: eng, postgis: !!obj.g });
  const mk = (arr, fb) => arr.length ? arr.map(x => ({ id: uid(), name: x.n || fb, text: x.t || '' })) : [{ id: uid(), name: fb + ' 1', text: '' }];
  G.L = { tabs: mk(obj.L, 'Script'), act: '' }; G.R = { tabs: mk(obj.R, 'Truy vấn'), act: '' }; G.L.act = G.L.tabs[0].id; G.R.act = G.R.tabs[0].id;
  lAct = 's:' + G.L.act; editors.script.load(curTab('L').text); editors.query.load(curTab('R').text); renderTabs(); flushTabs();
}
/* ---------- sao lưu / khôi phục ---------- */
const safeName = s => s.replace(/[^\w\-]+/g, '_').replace(/^_+|_+$/g, '') || 'database';
async function importObj(obj, label) {
  const name = (obj.name || label || 'Khôi phục') + ' (khôi phục)';
  if (obj.engine === 'pg' || obj.engine === 'duckdb' || obj.engine === 'mysql') {
    if (!obj.script) throw new Error('thiếu nội dung script');
    await addProject(name, { engine: obj.engine, postgis: !!obj.postgis });
    busy(true, 'Đang khôi phục dữ liệu...');
    try { await ENG.runScript(obj.script); ENG.markDirty(); } finally { busy(false); }
    await refreshSchema(); return;
  }
  const d = new SQL.Database();
  try { restoreInto(d, obj); const bytes = d.export(); await addProject(name, { bytes }); } finally { d.close(); }
}
async function makeCode() {
  const code = await toCode(await ENG.dump(curProject().name));
  $('#bkCode').value = code;
  $('#bkInfo').textContent = `${(code.length / 1024).toFixed(1)} KB` + (code.length > 200000 ? ' · khá dài, nên dùng file JSON' : '');
  return code;
}
function initBackup() {
  const close = () => { $('#modal').hidden = true; };
  $('#btnBackup').onclick = () => {
    const isLite = !ENG || ENG.kind === 'sqlite';
    $('#bkSqlite').textContent = isLite ? 'Tải .sqlite' : 'Tải .sql (dump)'; $('#bkSqliteIn').hidden = !isLite;
    $('#modal').hidden = false; $('#bkCode').value = ''; $('#bkInfo').textContent = '';
  };
  $('#bkJson').onclick = async () => { try { download(safeName(curProject().name) + '.sqlab.json', JSON.stringify(await ENG.dump(curProject().name)), 'application/json'); toast('Đã tải file JSON', 'ok'); } catch (e) { toast('Không sao lưu được: ' + e.message, 'bad'); } };
  $('#bkJsonIn').onclick = () => $('#fileJson').click();
  $('#fileJson').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { await importObj(JSON.parse(await f.text()), f.name.replace(/\.sqlab\.json$|\.json$/i, '')); close(); toast('Đã khôi phục thành database mới', 'ok'); }
    catch (err) { toast('Không khôi phục được: ' + err.message, 'bad'); }
  };
  $('#bkGen').onclick = async () => { try { await makeCode(); } catch (e) { toast('Không tạo được mã: ' + e.message, 'bad'); } };
  $('#bkCopy').onclick = async () => { try { const c = $('#bkCode').value || await makeCode(); toast(await copyText(c) ? 'Đã copy mã sao lưu' : 'Không copy được, hãy bôi đen và Ctrl+C', 'ok'); } catch (e) { toast(e.message, 'bad'); } };
  $('#bkLink').onclick = async () => {
    try { const c = $('#bkCode').value || await makeCode(); toast(await copyText(location.href.split('#')[0] + '#sqlab=' + c) ? 'Đã copy liên kết (chỉ dùng được khi app được đặt trên web)' : 'Không copy được', 'ok'); } catch (e) { toast(e.message, 'bad'); }
  };
  $('#bkRestore').onclick = async () => {
    try { const obj = await fromCode($('#bkPaste').value); if (obj.v && obj.L) throw new Error('đây là mã chia sẻ code, hãy dùng nút Chia sẻ để mở'); await importObj(obj, 'Từ mã'); $('#bkPaste').value = ''; close(); toast('Đã khôi phục thành database mới', 'ok'); }
    catch (e) { toast('Mã không đúng hoặc bị cắt thiếu: ' + e.message, 'bad'); }
  };
  $('#bkSqlite').onclick = async () => {
    const nm = safeName(curProject().name);
    try { if (ENG.kind !== 'sqlite') download(nm + '.sql', (await ENG.dump(nm)).script, 'text/plain'); else download(nm + '.sqlite', ENG.exportFile(), 'application/octet-stream'); } catch (e) { toast(e.message, 'bad'); }
  };
  $('#bkSqliteIn').onclick = () => $('#fileSqlite').click();
  $('#fileSqlite').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const bytes = new Uint8Array(await f.arrayBuffer()), t = new SQL.Database(bytes);
      try { t.exec('SELECT name FROM sqlite_master'); } catch (err) { throw new Error('không phải database SQLite hợp lệ'); } finally { t.close(); }
      await addProject(f.name.replace(/\.[^.]+$/, ''), { bytes }); close(); toast('Đã mở file thành database mới', 'ok');
    } catch (err) { toast('Không mở được: ' + err.message, 'bad'); }
  };
  $('#bkSqlIn').onclick = () => $('#fileSql').click();
  $('#fileSql').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    addTab('L'); editors.script.set(await f.text()); curTab('L').name = f.name.replace(/\.[^.]+$/, '').slice(0, 24); renderTabs(); saveTabs(); close(); toast('Đã mở file trong tab Script mới', 'ok');
  };
  if ($('#bkWsOut')) $('#bkWsOut').onclick = () => exportWorkspaceBackup();
  if ($('#bkWsIn')) $('#bkWsIn').onclick = () => $('#fileWs').click();
  if ($('#fileWs')) $('#fileWs').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { await importWorkspaceBackup(JSON.parse(await f.text())); close(); }
    catch (err) { toast('Không khôi phục được Workspace: ' + err.message, 'bad'); }
  };
}

async function exportWorkspaceBackup() {
  if (!wasmReady()) return toast('Engine chưa sẵn sàng', 'bad');
  flushTabs(); if (ENG && ENG.flush) await ENG.flush();
  const curId = META.cur;
  busy(true, 'Đang đóng gói toàn bộ Workspace...');
  try {
    const dbs = {}, tabs = {}, hists = {}, exs = {};
    for (const p of META.list) {
      tabs[p.id] = wsGet('sqlab_tabs_' + p.id, null);
      hists[p.id] = await idb.get('hist:' + p.id) || [];
      exs[p.id] = await idb.get('ex:' + p.id) || null;
      if (p.id === curId) {
        const d = await ENG.dump(p.name);
        dbs[p.id] = d;
      } else if (p.engine === 'sqlite') {
        const bytes = await idb.get('db:' + p.id);
        dbs[p.id] = bytes ? { kind: 'sqlite_bin', b64: b64u.enc(bytes) } : null;
      } else if (p.engine === 'duckdb' || p.engine === 'mysql') {
        const script = await idb.get((p.engine === 'duckdb' ? 'duck:' : 'mysql:') + p.id);
        dbs[p.id] = { app: 'sqlab', version: 2, engine: p.engine, name: p.name, script: script || '' };
      } else {
        dbs[p.id] = { note: 'pg_unloaded' };
      }
    }
    const payload = {
      app: 'sqlab-workspace', version: 1, exported: new Date().toISOString(),
      meta: META, dbs, tabs, hists, exs,
      bookmarks: BOOKMARKS,
      learnDone: wsGet('sqlab_learn_done_v1', '[]'),
      quizStats: wsGet('sqlab_quiz_stats_v1', '{}'),
      practiceState: typeof PRACTICE !== 'undefined' ? PRACTICE.exportStateJson() : wsGet('sqlab_ph_state_v1', '{}'),
      theme: LS.get('sqlab_theme', 'vscode')
    };
    download(`sqlab-workspace-${new Date().toISOString().slice(0, 10)}.sqlab-workspace.json`, JSON.stringify(payload), 'application/json');
    toast(`Đã xuất toàn bộ ${META.list.length} database & tabs/lịch sử/bài tập!`, 'ok');
  } catch (e) { toast('Lỗi xuất Workspace: ' + e.message, 'bad'); }
  finally { busy(false); }
}

async function importWorkspaceBackup(obj) {
  if (!obj || obj.app !== 'sqlab-workspace' || !obj.meta || !Array.isArray(obj.meta.list)) throw new Error('File không đúng định dạng SQLab Workspace');
  if (!(await askConfirm(`Khôi phục Workspace (${obj.meta.list.length} database, toàn bộ tab, lịch sử, bài tập)? Dữ liệu trùng ID sẽ được cập nhật.`, { title: 'Khôi phục Toàn Workspace', okText: 'Khôi phục ngay' }))) return;
  busy(true, 'Đang khôi phục Workspace...');
  try {
    if (ENG && ENG.close) { await ENG.close(); ENG = null; }
    META = obj.meta; saveMeta();
    for (const p of META.list) {
      if (obj.tabs && obj.tabs[p.id]) wsSet('sqlab_tabs_' + p.id, obj.tabs[p.id]);
      if (obj.hists && obj.hists[p.id]) await idb.set('hist:' + p.id, obj.hists[p.id]);
      if (obj.exs && obj.exs[p.id]) await idb.set('ex:' + p.id, obj.exs[p.id]);
      const dbData = obj.dbs && obj.dbs[p.id];
      if (!dbData) continue;
      if (p.engine === 'sqlite') {
        if (dbData.kind === 'sqlite_bin' && dbData.b64) await idb.set('db:' + p.id, b64u.dec(dbData.b64));
        else if (Array.isArray(dbData.objects)) {
          const d = new SQL.Database();
          try { restoreInto(d, dbData); await idb.set('db:' + p.id, d.export()); } finally { d.close(); }
        }
      } else if ((p.engine === 'duckdb' || p.engine === 'mysql') && dbData.script) {
        await idb.set((p.engine === 'duckdb' ? 'duck:' : 'mysql:') + p.id, dbData.script);
      }
    }
    if (Array.isArray(obj.bookmarks)) { BOOKMARKS = obj.bookmarks; saveBookmarks(); }
    if (obj.learnDone) wsSet('sqlab_learn_done_v1', obj.learnDone);
    if (obj.quizStats) wsSet('sqlab_quiz_stats_v1', obj.quizStats);
    if (obj.practiceState && typeof PRACTICE !== 'undefined') PRACTICE.importStateJson(obj.practiceState);
    if (obj.theme) setTheme(obj.theme);
    await openProject(META.cur, true);
    if (obj.dbs && obj.dbs[META.cur] && obj.meta.list.find(x => x.id === META.cur)?.engine === 'pg' && obj.dbs[META.cur].script && ENG.runScript) {
      await ENG.runScript(obj.dbs[META.cur].script); await refreshSchema();
    }
    toast('Đã khôi phục toàn bộ Workspace thành công!', 'ok');
  } finally { busy(false); }
}
function initShare() {
  const gen = async () => { const c = await buildShare(); $('#shCode').value = c; $('#shInfo').textContent = (c.length / 1024).toFixed(1) + ' KB'; return c; };
  $('#btnShare').onclick = async () => { $('#shareModal').hidden = false; try { await gen(); } catch (e) { toast(e.message, 'bad'); } };
  $('#shCopyCode').onclick = async () => toast(await copyText($('#shCode').value || await gen()) ? 'Đã copy mã chia sẻ' : 'Không copy được', 'ok');
  $('#shCopyLink').onclick = async () => toast(await copyText(location.href.split('#')[0] + '#share=' + ($('#shCode').value || await gen())) ? 'Đã copy liên kết (chỉ mở được khi app được đặt trên web)' : 'Không copy được', 'ok');
  $('#shOpen').onclick = async () => {
    try { await openShared(await fromCode($('#shPaste').value)); $('#shareModal').hidden = true; toast('Đã mở code được chia sẻ trong database mới', 'ok'); }
    catch (e) { toast('Không mở được: ' + e.message, 'bad'); }
  };
}
function drag(el, move, end) {
  el.addEventListener('pointerdown', e => {
    e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add('on'); document.body.classList.add('drag');
    const mv = ev => move(ev), up = () => { el.classList.remove('on'); document.body.classList.remove('drag'); el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); if (end) end(); };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up);
  });
}
