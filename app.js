'use strict';
/* Lõi ứng dụng: tab script, chạy SQL, kết quả, bản đồ, bố cục, dự án */
const editors = {}, grids = {};
let mapView = null, mapBox = null, chartView = null, erdView = null, RES = [], resIdx = 0, PINNED = [], HIST = [], BOOKMARKS = [], histMode = 'hist', running = false, runTok = 0, schemaTok = 0, schemaVer = 0, histTimer = 0, tabsTimer = 0, histDirty = false, logDirty = false;
let OBJ = { schemas: [] }, lastCtx = null, mapDirty = true, curLayout = 'std', bTab = 'res', lastData = null;
const G = { L: { tabs: [], act: '' }, R: { tabs: [], act: '' } };
let lAct = '', ltabs = [];
const uid = () => Math.random().toString(36).slice(2, 8);
const lit = v => v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : "'" + String(v).replace(/'/g, "''") + "'";
const qual = (t, s) => (s && s !== 'public' && s !== 'main' ? q(s) + '.' : '') + q(t);
const wasmReady = () => !!(ENG && ENG.ready);

/* ---------- tab script (lưu theo từng database) ---------- */
function loadTabs(pid) {
  let m = null; try { m = JSON.parse(wsGet('sqlab_tabs_' + pid, 'null')); } catch (e) {}
  const legacy = (k, k2) => wsGet(k + pid, null) ?? (pid === 'p1' ? LS.get(k2, '') : '');
  const mk = (g, name, k, k2) => g && Array.isArray(g.tabs) && g.tabs.length ? g : { tabs: [{ id: uid(), name: name + ' 1', text: legacy(k, k2) || '' }], act: '' };
  G.L = mk(m && m.L, 'Script', 'sqlab_script_', 'sqlab_script'); G.R = mk(m && m.R, 'Truy vấn', 'sqlab_query_', 'sqlab_query');
  for (const g of ['L', 'R']) if (!G[g].tabs.some(t => t.id === G[g].act)) G[g].act = G[g].tabs[0].id;
}
function saveTabs() {
  const pid = META && META.cur;
  if (!pid) return;
  clearTimeout(tabsTimer);
  tabsTimer = setTimeout(() => {
    if (META && META.cur === pid) wsSet('sqlab_tabs_' + pid, JSON.stringify({ L: G.L, R: G.R }));
  }, 400);
}
function flushTabs() { clearTimeout(tabsTimer); if (META) wsSet('sqlab_tabs_' + META.cur, JSON.stringify({ L: G.L, R: G.R })); }
const curTab = g => G[g].tabs.find(t => t.id === G[g].act);
function renderTabs() {
  const sb = (g, act) => G[g].tabs.map(t => `<button data-l="s:${t.id}" class="${act === 's:' + t.id ? 'on' : ''}" title="Bấm đúp để đổi tên · Chuột giữa để đóng">${ic('sql')}<span class="tn">${esc(t.name)}</span>${G[g].tabs.length > 1 ? `<span class="x" data-x="s:${t.id}" title="Đóng tab">×</span>` : ''}</button>`).join('');
  $('#lTabs').innerHTML = sb('L', lAct) + ltabs.map(n => `<button data-l="t:${esc(n)}" class="${lAct === 't:' + n ? 'on' : ''}">${ic('table')}<span class="tn">${esc(n)}</span><span class="x" data-x="t:${esc(n)}" title="Đóng">×</span></button>`).join('') + '<button class="addtab" data-add="L" title="Thêm tab script mới">+</button>';
  $('#rTabs').innerHTML = sb('R', 's:' + G.R.act) + '<button class="addtab" data-add="R" title="Thêm tab truy vấn mới">+</button>';
  $('#pScript').hidden = !lAct.startsWith('s:'); $('#pData').hidden = !lAct.startsWith('t:');
}
function switchTab(g, key) {
  if (key.startsWith('t:')) { lAct = key; renderTabs(); loadData(); return; }
  G[g].act = key.slice(2);
  if (g === 'L') { lAct = key; editors.script.load(curTab('L').text); } else editors.query.load(curTab('R').text);
  renderTabs(); saveTabs(); (g === 'L' ? editors.script : editors.query).ta.focus();
}
function addTab(g) {
  const n = G[g].tabs.length + 1; if (n > 14) return toast('Tối đa 14 tab mỗi khung', 'bad');
  const t = { id: uid(), name: (g === 'L' ? 'Script ' : 'Truy vấn ') + n, text: '' }; G[g].tabs.push(t); switchTab(g, 's:' + t.id);
}
async function closeTab(g, key) {
  if (key.startsWith('t:')) {
    const wasActive = lAct === key;
    ltabs = ltabs.filter(n => 't:' + n !== key);
    if (wasActive) {
      lAct = 's:' + G.L.act;
      lastData = null;
      if ($('#dMap')) $('#dMap').hidden = true;
      if (grids.data && grids.data.clear) grids.data.clear();
    }
    renderTabs();
    return;
  }
  const id = key.slice(2), arr = G[g].tabs; if (arr.length < 2) return;
  const t = arr.find(x => x.id === id), i = arr.indexOf(t);
  if (t.text.trim() && !(await askConfirm(`Đóng tab "${t.name}"? Nội dung trong tab sẽ mất.`, { title: 'Đóng tab', okText: 'Đóng', danger: true }))) return;
  arr.splice(i, 1);
  if (G[g].act === id) switchTab(g, 's:' + arr[Math.max(0, i - 1)].id); else { renderTabs(); saveTabs(); }
}
function renameTab(g, id, btnEl) {
  const t = G[g].tabs.find(x => x.id === id); if (!t) return;
  const span = btnEl && $('.tn', btnEl);
  if (!span) return;
  const inp = document.createElement('input');
  inp.className = 'tab-rename'; inp.value = t.name; inp.maxLength = 40;
  span.replaceWith(inp); inp.focus(); inp.select();
  let done = false;
  const finish = save => {
    if (done) return; done = true;
    const n = save ? inp.value.trim() : '';
    if (n) { t.name = n; saveTabs(); }
    renderTabs();
  };
  inp.onclick = e => e.stopPropagation();
  inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); finish(true); } else if (e.key === 'Escape') { e.preventDefault(); finish(false); } };
  inp.onblur = () => finish(true);
}

/* ---------- kết quả, bản đồ, vấn đề, bố cục ---------- */
function setBottomMin(min) {
  $('#bottom').classList.toggle('min', min);
  if (min) $('#bottom').classList.remove('max');
  LS.set('sqlab_bmin', min ? '1' : '0');
  const b = $('#bToggle');
  if (b) { b.innerHTML = ic(min ? 'up' : 'down'); b.title = min ? 'Mở khung kết quả (Ctrl+J)' : 'Thu gọn khung kết quả (Ctrl+J)'; }
  if (!min && bTab === 'log' && logDirty) renderHist({ onlyLog: true });
  if (!min && mapShown()) mapView.refresh();
}
function toggleBottomPanel() { setBottomMin(!$('#bottom').classList.contains('min')); }
function toggleBottomMax() {
  const bot = $('#bottom');
  if (bot.classList.contains('min')) setBottomMin(false);
  bot.classList.toggle('max');
  if (mapShown()) setTimeout(() => mapView.refresh(), 50);
}
function showBottom(tab) {
  const gis = wasmReady() && ENG.gis;
  if (tab === 'map' && gis && curLayout === 'split') tab = 'res';
  bTab = tab;
  if ($('#bottom').classList.contains('min')) setBottomMin(false);
  $$('#bTabs [data-b]').forEach(b => b.classList.toggle('on', b.dataset.b === tab));
  $('#bRes').hidden = tab !== 'res'; $('#bMap').hidden = tab !== 'map';
  $('#bChart').hidden = tab !== 'chart'; $('#bErd').hidden = tab !== 'erd';
  if ($('#bPlan')) $('#bPlan').hidden = tab !== 'plan';
  if ($('#bDag')) $('#bDag').hidden = tab !== 'dag';
  $('#bProb').hidden = tab !== 'prob'; $('#bLog').hidden = tab !== 'log';
  if (tab === 'map') { if (mapDirty || !mapView.hasMap()) drawMap(); else mapView.refresh(); }
  if (tab === 'chart' && chartView) chartView.update(activeResult());
  if (tab === 'erd' && erdView) erdView.render();
  if (tab === 'plan' && typeof EXPLAIN_VIZ !== 'undefined') EXPLAIN_VIZ.render();
  if (tab === 'dag' && typeof PIPELINE !== 'undefined') PIPELINE.renderDag();
  if (tab === 'log' && logDirty) renderHist({ onlyLog: true });
}
const mapShown = () => wasmReady() && ENG.gis && (curLayout === 'split' || curLayout === 'codemap' || (bTab === 'map' && !$('#bMap').hidden));
const NEED_GIS = 'Bản đồ cần database loại <b>PostgreSQL + PostGIS</b>.<br>Database đang mở chưa hỗ trợ dữ liệu không gian.';
async function drawMap() {
  mapDirty = false;
  if (!(wasmReady() && ENG.gis)) return mapView.notice(NEED_GIS, { label: 'Tạo database PostgreSQL + PostGIS', fn: () => { openNewModal(); $('#npEngine').value = 'pgis'; $('#npEngine').dispatchEvent(new Event('change')); } }); await mapView.show(RES[resIdx] || { columns: [], values: [] }); mapView.refresh(); }
function setLayout(name) {
  curLayout = name; LS.set('sqlab_layout', name);
  document.body.classList.toggle('lay-wide', name === 'wide');
  document.body.classList.toggle('lay-codemap', name === 'codemap');
  document.body.classList.toggle('lay-ex', name === 'ex');
  $$('#layouts button').forEach(b => b.classList.toggle('on', b.dataset.lay === name));
  if (typeof EX !== 'undefined') {
    if (name === 'ex' && EX.getMode() !== 'split') EX.setMode('split', { fromLayout: true });
    else if (name !== 'ex' && EX.getMode() === 'split') EX.setMode('side', { silent: true, fromLayout: true });
  }
  const gis = wasmReady() && !!ENG.gis;
  $('#mapSlotT').hidden = $('#vres2').hidden = !(name === 'codemap' && gis);
  $('#mapSlotB').hidden = $('#vres3').hidden = !(name === 'split' && gis);
  const target = !gis ? $('#bMap') : name === 'codemap' ? $('#mapSlotT') : name === 'split' ? $('#mapSlotB') : $('#bMap');
  if (mapBox.parentNode !== target) target.appendChild(mapBox);
  $('#tabMap').hidden = gis && name === 'split';
  $$('#layouts [data-lay="split"],#layouts [data-lay="codemap"]').forEach(b => { b.style.opacity = gis ? '' : '.5'; b.title = b.title.replace(/ \(cần PostGIS\)$/, '') + (gis ? '' : ' (cần PostGIS)'); });
  if (bTab === 'map' && gis && name === 'split') showBottom('res');
  if (mapShown() || (bTab === 'map' && !gis)) drawMap();
}
function activeResult() {
  if (resIdx < 0) return PINNED[-resIdx - 1]?.res || null;
  return RES[resIdx] || null;
}
function chipLabelFor(res, i) {
  const cnt = `${res.values.length}${res.truncated ? '+' : ''}`;
  const stmts = lastCtx && lastCtx.sql ? splitStatements(lastCtx.sql).map(s => s.text.trim()).filter(Boolean) : [];
  const resStmts = stmts.filter(t => /^\s*(?:select|with|explain|show|describe|pragma|values|summarize|pivot|table)\b/i.test(blankLit(t)));
  const src = resStmts[i] || '';
  if (!src) return { text: `Bảng ${i + 1} (${cnt})`, title: '' };
  const clean = blankLit(src).replace(/\s+/g, ' ').trim();
  let tag = '';
  if (/^explain\b/i.test(clean)) tag = 'EXPLAIN';
  else if (/^show\b/i.test(clean)) tag = clean.slice(0, 18);
  else {
    const fm = /\bfrom\s+("[^"]+"|`[^`]+`|[A-Za-z_]\w*(?:\.\w+)?)/i.exec(clean);
    if (fm) tag = fm[1].replace(/["`]/g, '').split('.').pop();
    else if (/\bcount\s*\(/i.test(clean)) tag = 'COUNT';
    else tag = clean.split(' ')[0].toUpperCase();
  }
  return { text: `${tag.slice(0, 20)} (${cnt})`, title: src.slice(0, 320) };
}
function paintResult() {
  const r = activeResult();
  const showChips = RES.length > 1 || PINNED.length > 0 || !!r;
  $('#resChips').hidden = !showChips;
  const resBtns = RES.map((x, i) => {
    const lb = chipLabelFor(x, i);
    return `<button data-i="${i}" class="${i === resIdx ? 'on' : ''}"${lb.title ? ` title="${esc(lb.title)}"` : ''}>${esc(lb.text)}</button>`;
  }).join('');
  const pinBtns = PINNED.map((p, i) => `<button data-i="${-i - 1}" class="pinchip ${resIdx === -i - 1 ? 'on' : ''}" title="Kết quả đã ghim">${ic('pin')}<span>${esc(p.label)}</span><span class="px" data-unpin="${i}" title="Bỏ ghim">×</span></button>`).join('');
  const pinAct = r && resIdx >= 0 ? `<button class="ghost sm pinbtn" data-pin="1" title="Ghim kết quả này để đối chiếu">${ic('pin')}Ghim</button>${PINNED.length ? `<button class="ghost sm" data-diffpin="1" title="So sánh bảng này với kết quả vừa Ghim">⚖️ Diff Pin</button>` : ''}` : '';
  $('#resChips').innerHTML = resBtns + pinBtns + (pinAct ? '<span class="sp"></span>' + pinAct : '');
  $('#resGrid').hidden = !r; $('#resNote').hidden = !!r;
  if (r) { const ec = resIdx >= 0 && lastCtx ? editCtxFor(lastCtx.sql, r) : null; grids.res.set(r.columns, r.values, { geo: r.geo, name: 'ket-qua', table: ec && ec.table, edit: ec }); }
  if (chartView && bTab === 'chart') chartView.update(r);
  mapDirty = true; if (mapShown()) drawMap();
}
function pinCurrentResult() {
  const r = RES[resIdx]; if (!r) return toast('Chưa có kết quả để ghim', 'bad');
  if (PINNED.length >= 4) PINNED.shift();
  const time = new Date().toLocaleTimeString('vi-VN', { hour12: false });
  PINNED.push({ label: `Ghim ${time} (${r.values.length})`, res: { columns: [...r.columns], values: r.values.slice(), truncated: r.truncated, geo: r.geo } });
  paintResult();
  toast(r.values.length > 5000 ? `Đã ghim ${r.values.length} dòng (nhớ bỏ ghim khi xong để nhẹ RAM)` : 'Đã ghim kết quả để đối chiếu', 'ok');
}
function unpinResult(idx) {
  PINNED.splice(idx, 1);
  if (resIdx < 0) resIdx = RES.length ? 0 : 0;
  paintResult();
}
function setResults(list, note, cls, ctx) {
  RES = list; resIdx = list.length ? list.length - 1 : 0; lastCtx = ctx || null;
  const n = $('#resNote'); n.textContent = note || ''; n.className = 'note' + (cls ? ' ' + cls : '');
  paintResult();
}
/* kết quả SELECT một bảng có khóa chính thì cho sửa trực tiếp */
function tableEditCtx(meta, cols, source) {
  if (!meta || meta.type !== 'table') return null;
  const pk = meta.cols.filter(c => c.pk).map(c => c.n); if (!pk.length) return null;
  const types = {}; meta.cols.forEach(c => { types[c.n] = c.t || ''; });
  return { table: meta.name, pk, types, save: ch => saveChanges(meta, ch, source) };
}
function editCtxFor(sql, res) {
  if (!wasmReady() || !sql) return null;
  const t = blankLit(sql).trim().replace(/;\s*$/, '');
  if (splitStatements(t).length !== 1 || /\(\s*select\b/i.test(t)) return null;
  if (/\b(join|group\s+by|union|intersect|except|distinct|having|over)\b|\b(count|sum|avg|min|max|array_agg|string_agg)\s*\(/i.test(t)) return null;
  const m = /^select\s+[\s\S]+?\s+from\s+("[^"]+"|[\w.]+)\s*(?:as\s+\w+\s*)?(?=where\b|order\b|limit\b|offset\b|$)/i.exec(t);
  if (!m) return null;
  if (/,/.test(t.slice(m.index + m[0].length - m[1].length - 1, m.index + m[0].length))) return null;
  const tbl = m[1].replace(/"/g, '').split('.').pop();
  return tableEditCtx(schema.find(x => x.name.toLowerCase() === tbl.toLowerCase()), res.columns, 'res');
}
async function saveChanges(meta, changes, source) {
  const sql = changes.map(c => `UPDATE ${qual(meta.name, meta.schema)} SET ${Object.entries(c.set).map(([k, v]) => `${q(k)} = ${lit(v)}`).join(', ')} WHERE ${Object.entries(c.pk).map(([k, v]) => v === null ? `${q(k)} IS NULL` : `${q(k)} = ${lit(v)}`).join(' AND ')};`).join('\n');
  const t0 = performance.now();
  await ENG.exec(sql, true);
  log('Script', sql, true, `Đã cập nhật ${changes.length} dòng (sửa trực tiếp trong bảng)`, performance.now() - t0);
  ENG.markDirty(); toast(`Đã lưu ${changes.length} dòng`, 'ok');
  if (source === 'res' && lastCtx) { try { const r = await ENG.exec(lastCtx.sql, false); setResults(r.results, '', '', lastCtx); } catch (e) {} }
  if (lAct.startsWith('t:')) await loadData();
}
function openInsertModal(editCtx) {
  if (!editCtx) return;
  const meta = schema.find(m => m.name === editCtx.table); if (!meta) return;
  $('#insTitle').textContent = `Thêm dòng vào "${meta.name}"`;
  $('#insForm').innerHTML = meta.cols.map((c, i) => `
    <div class="ins-row">
      <label for="ins_c_${i}"><b>${esc(c.n)}</b>${c.pk ? ' <span class="tag">PK</span>' : ''} <small>${esc(c.t || '')}</small></label>
      <input id="ins_c_${i}" data-col="${esc(c.n)}" data-type="${esc(c.t || '')}" placeholder="${c.pk ? 'Để trống nếu tự tăng' : (c.nn ? 'Bắt buộc' : 'NULL nếu để trống')}">
    </div>`).join('');
  $('#insModal')._ctx = { meta, editCtx };
  $('#insModal').hidden = false;
  const first = $('#insForm input'); if (first) first.focus();
}
async function submitInsertRow() {
  const m = $('#insModal')._ctx; if (!m) return;
  const cols = [], vals = [];
  $$('#insForm input').forEach(inp => {
    const raw = inp.value;
    if (raw === '') return;
    cols.push(q(inp.dataset.col));
    const isNum = /int|numeric|real|float|double|decimal|serial|number/i.test(inp.dataset.type || '');
    vals.push(raw.toUpperCase() === 'NULL' ? 'NULL' : isNum && !isNaN(Number(raw)) ? Number(raw) : lit(raw));
  });
  if (!cols.length) return toast('Hãy nhập ít nhất một cột', 'bad');
  const sql = `INSERT INTO ${qual(m.meta.name, m.meta.schema)} (${cols.join(', ')}) VALUES (${vals.join(', ')});`;
  try {
    await ENG.exec(sql, true);
    log('Script', sql, true, `Đã thêm 1 dòng vào ${m.meta.name}`, 0);
    ENG.markDirty(); $('#insModal').hidden = true;
    await refreshSchema();
    if (lastCtx && bTab === 'res') { try { const r = await ENG.exec(lastCtx.sql, false); setResults(r.results, '', '', lastCtx); } catch (e) {} }
    toast('Đã thêm dòng mới', 'ok');
  } catch (e) { toast('Không thêm được: ' + e.message, 'bad'); }
}
async function deleteRecordRow(cols, row, editCtx) {
  if (!editCtx) return;
  const meta = schema.find(m => m.name === editCtx.table); if (!meta) return;
  const where = editCtx.pkIdx.map(i => row[i] === null ? `${q(cols[i])} IS NULL` : `${q(cols[i])} = ${lit(row[i])}`).join(' AND ');
  if (!(await askConfirm(`Xóa bản ghi này khỏi bảng "${meta.name}"?`, { title: 'Xóa bản ghi', okText: 'Xóa dòng', danger: true }))) return;
  const sql = `DELETE FROM ${qual(meta.name, meta.schema)} WHERE ${where};`;
  try {
    await ENG.exec(sql, true);
    log('Script', sql, true, `Đã xóa 1 dòng trong ${meta.name}`, 0);
    ENG.markDirty(); $('#viewModal').hidden = true;
    await refreshSchema();
    if (lastCtx && bTab === 'res') { try { const r = await ENG.exec(lastCtx.sql, false); setResults(r.results, '', '', lastCtx); } catch (e) {} }
    toast('Đã xóa bản ghi', 'ok');
  } catch (e) { toast('Không xóa được: ' + e.message, 'bad'); }
}

/* ---------- lịch sử & truy vấn đã lưu (Bookmarks) ---------- */
function loadBookmarks() {
  try { BOOKMARKS = JSON.parse(wsGet('sqlab_bookmarks', '[]')) || []; } catch (e) { BOOKMARKS = []; }
}
function saveBookmarks() { wsSet('sqlab_bookmarks', JSON.stringify(BOOKMARKS.slice(0, 100))); }
async function addBookmark(src) {
  const ed = src === 'Script' ? editors.script : editors.query, sql = (ed && ed.ta.value.trim()) || '';
  if (!sql) return toast('Tab đang trống, chưa có gì để lưu', 'bad');
  const title = await askPrompt('Đặt tên cho truy vấn mẫu:', sql.replace(/\s+/g, ' ').slice(0, 40), { title: 'Lưu truy vấn mẫu ★', okText: 'Lưu mẫu' });
  if (!title || !title.trim()) return;
  BOOKMARKS.unshift({ id: uid(), title: title.trim(), src, sql, kind: ENG ? ENG.kind : 'sqlite', t: Date.now() });
  saveBookmarks(); renderHist(); toast('Đã lưu vào mục Đã lưu ★', 'ok');
}
function persistHist() { clearTimeout(histTimer); histTimer = setTimeout(() => { if (META) idb.set('hist:' + META.cur, HIST).catch(() => {}); }, 1500); }
function log(src, sql, ok, msg, ms) {
  HIST.unshift({ t: Date.now(), src, sql: sql.slice(0, 3000), ok, msg, ms });
  if (HIST.length > 300) HIST.length = 300;
  renderHist(); persistHist();
}
function renderHist(opts) {
  const onlyLog = !!(opts && opts.onlyLog), onlyHist = !!(opts && opts.onlyHist);
  const sideEl = $('#side'), histEl = $('#sHist');
  const histVis = !onlyLog && sideEl && histEl && !sideEl.classList.contains('min') && !histEl.hidden;
  const botEl = $('#bottom');
  const logVis = !onlyHist && botEl && !botEl.classList.contains('min') && bTab === 'log';
  if (histVis) {
    histDirty = false;
    const f = $('#hFilter').value.trim().toLowerCase();
    if (histMode === 'bm') {
      const list = BOOKMARKS.map((b, i) => ({ b, i })).filter(x => !f || x.b.title.toLowerCase().includes(f) || x.b.sql.toLowerCase().includes(f));
      $('#histBody').innerHTML = list.length ? list.map(({ b, i }) => `<div class="hi bm" data-bm="${i}" title="Bấm để nạp vào khung ${b.src === 'Script' ? 'Script' : 'Truy vấn'}"><div class="hm"><b>★ ${esc(b.title)}</b><span>${b.kind || ''}</span><button class="icon bmdel" data-bmdel="${i}" title="Xóa mẫu này">${ic('trash')}</button></div><code>${esc(b.sql.replace(/\s+/g, ' ').slice(0, 110))}</code></div>`).join('')
        : '<p class="empty">Chưa có truy vấn đã lưu. Bấm nút ★ trên thanh công cụ editor để lưu nhanh.</p>';
    } else {
      const list = HIST.map((h, i) => ({ h, i })).filter(x => !f || x.h.sql.toLowerCase().includes(f) || x.h.msg.toLowerCase().includes(f));
      $('#histBody').innerHTML = list.length ? list.slice(0, 150).map(({ h, i }) => {
        const d = new Date(h.t);
        return `<div class="hi ${h.ok ? '' : 'bad'}" data-i="${i}" title="Bấm để nạp lại vào khung ${h.src === 'Script' ? 'Script' : 'Truy vấn'}"><div class="hm"><span>${d.toLocaleDateString('vi-VN')} ${d.toLocaleTimeString('vi-VN')}</span><span>${h.src}</span><span>${h.ms.toFixed(0)} ms</span></div><code>${esc(h.sql.replace(/\s+/g, ' ').slice(0, 110))}</code></div>`;
      }).join('') : '<p class="empty">Chưa có thao tác nào.</p>';
    }
  } else if (!onlyLog) {
    histDirty = true;
  }
  if (logVis) {
    logDirty = false;
    $('#bLog').innerHTML = HIST.slice(0, 40).map(h => `<div class="lg ${h.ok ? '' : 'bad'}"><div class="m"><span>${new Date(h.t).toLocaleTimeString('vi-VN')}</span><span>${h.src}</span><span>${h.ms.toFixed(1)} ms</span></div><div class="r">${esc(h.msg)}</div><code>${esc(h.sql.slice(0, 300))}</code></div>`).join('') || '<p class="empty">Chưa có thông báo.</p>';
  } else if (!onlyHist) {
    logDirty = true;
  }
}

/* ---------- chạy SQL ---------- */
const setRunDisabled = v => {
  $('#runScript').disabled = $('#runQuery').disabled = $('#explainQ').disabled = $('#runStmtL').disabled = $('#runStmtR').disabled = v;
  if ($('#stopQuery')) $('#stopQuery').hidden = !(running && ENG && ENG.kind === 'duckdb');
};
async function cancelRunningQuery() {
  if (!running || !ENG || ENG.kind !== 'duckdb') return;
  runTok++;
  toast('Đang dừng truy vấn DuckDB & khởi động lại worker...', 'ok');
  try {
    await ENG.close();
    ENG = null;
    running = false;
    setRunDisabled(true);
    await openProject(curProject().id, true);
    toast('Đã dừng truy vấn & khôi phục DuckDB sạch', 'ok');
  } catch (e) {
    running = false; setRunDisabled(!wasmReady());
    toast('Không dừng được: ' + e.message, 'bad');
  }
}
function runCurrentStmt(ed) {
  if (!ed) return;
  const sql = ed.stmtAtCursor();
  if (!sql) return toast('Không tìm thấy câu lệnh nào tại con trỏ', 'bad');
  const src = ed === editors.script ? 'Script' : 'Query';
  const exec = wasmReady() ? (metaToSql(sql, ENG.kind) || sql) : sql;
  run(src, { sql: exec });
}
async function run(src, ov = {}) {
  if (!wasmReady()) return toast('Đang khởi động, chờ chút...');
  if (running) return toast('Đang chạy câu lệnh trước, chờ chút...');
  const ed = src === 'Script' ? editors.script : editors.query, sql = ov.sql ?? ed.sql();
  if (!sql) return toast('Chưa có câu lệnh nào để chạy', 'bad');
  const exec = ov.sql ? sql : (metaToSql(sql, ENG.kind) || sql);
  const myRun = ++runTok;
  running = true; setRunDisabled(true);
  const t0 = performance.now(), atomic = $('#atomic').checked;
  try {
    const r = await ENG.exec(exec, atomic), ms = performance.now() - t0, last = r.results[r.results.length - 1];
    if (myRun !== runTok) return;
    const parts = [`${r.count} câu lệnh`];
    if (r.changes) parts.push(`${r.changes} dòng bị ảnh hưởng`);
    if (last) parts.push(`${last.values.length}${last.truncated ? '+' : ''} dòng kết quả`);
    const msg = 'Thành công: ' + parts.join(', ');
    log(src, sql, true, msg, ms);
    $('#binfo').textContent = ms.toFixed(1) + ' ms' + (ov.debugLabel ? ` · CTE: ${ov.debugLabel}` : '');
    setResults(r.results, r.results.length ? '' : msg + '.', '', { sql: exec, src });
    const isPlan = typeof EXPLAIN_VIZ !== 'undefined' && EXPLAIN_VIZ.tryParseExistingExplainResult(exec, last);
    showBottom(isPlan ? 'plan' : (wasmReady() && ENG.gis && r.results.some(x => x.geo) && curLayout !== 'split' ? 'map' : 'res'));
    const didWrite = r.changes > 0 || (typeof hasWriteStmt === 'function' ? hasWriteStmt(exec) : /\b(create|drop|alter|insert|update|delete|replace|pragma|vacuum|truncate|extension|merge)\b/i.test(exec));
    if (didWrite) { await refreshSchema(); ENG.markDirty(); }
    toast(ov.debugLabel ? `CTE "${ov.debugLabel}" trả về ${last ? last.values.length : 0} dòng (${ms.toFixed(1)} ms)` : `Chạy xong trong ${ms.toFixed(1)} ms`, 'ok');
  } catch (e) {
    if (myRun !== runTok) return;
    const ms = performance.now() - t0;
    const msg = 'Lỗi' + (e.stmtNo > 1 ? ` (câu lệnh thứ ${e.stmtNo})` : '') + ': ' + e.message + (atomic ? '. Đã hoàn tác (ROLLBACK).' : '');
    log(src, sql, false, msg, ms);
    setResults([], msg, 'bad'); $('#binfo').textContent = ''; showBottom('res');
    toast('Có lỗi, xem khung Kết quả', 'bad');
    await refreshSchema();
  } finally {
    if (myRun === runTok) { running = false; setRunDisabled(!wasmReady()); }
  }
}
function runDebugSql(sql, cteName) {
  return run('Query', { sql, debugLabel: cteName });
}
function explainRun() {
  const ed = editors.query, ta = ed.ta; let stmt = ed.sql();
  if (ta.selectionStart === ta.selectionEnd) stmt = statementAt(ta.value, ta.selectionStart).text.trim() || stmt;
  stmt = stmt.replace(/;\s*$/, ''); if (!stmt) return toast('Hãy viết câu truy vấn trước', 'bad');
  let ex;
  if (ENG.kind === 'pg') { const safe = /^\s*(select|with)\b/i.test(stmt) && !/\b(insert|update|delete|merge)\b/i.test(blankLit(stmt)); ex = `EXPLAIN ${safe ? '(ANALYZE, BUFFERS) ' : ''}${stmt}`; }
  else if (ENG.kind === 'duckdb' || ENG.kind === 'mysql') ex = `EXPLAIN ${stmt}`;
  else ex = `EXPLAIN QUERY PLAN ${stmt}`;
  run('Query', { sql: ex });
}

/* ---------- cấu trúc, dữ liệu bảng ---------- */
async function refreshSchema() {
  if (!wasmReady()) return;
  const my = ++schemaTok; let meta = [], obj = { schemas: [] };
  try { meta = await ENG.schema(); obj = await ENG.objects(meta); } catch (e) {}
  if (my !== schemaTok) return;
  if (ENG.kind === 'pg' && GISON !== !!ENG.gis) { setLang('pg', !!ENG.gis); setLayout(curLayout); }
  schema = meta; OBJ = obj; schemaVer++;
  NAMES.t = new Set(meta.map(m => m.name.toLowerCase()));
  NAMES.c = new Set(meta.flatMap(m => m.cols.map(c => c.n.toLowerCase())));
  ltabs = ltabs.filter(t => meta.some(m => m.name === t));
  if (lAct.startsWith('t:') && !ltabs.includes(lAct.slice(2))) {
    lAct = 's:' + G.L.act;
    lastData = null;
    if ($('#dMap')) $('#dMap').hidden = true;
    if (grids.data && grids.data.clear) grids.data.clear();
  }
  renderTree(); renderTabs(); editors.script.paint(); editors.query.paint();
  editors.script.revalidate(); editors.query.revalidate();
  if (typeof EX !== 'undefined') EX.render();
  if (typeof DE_STUDIO !== 'undefined' && $('#sDq') && !$('#sDq').hidden) DE_STUDIO.renderDqPanel();
  if (typeof PIPELINE !== 'undefined' && $('#sPipe') && !$('#sPipe').hidden) PIPELINE.renderPipePanel();
  if (erdView && bTab === 'erd') erdView.render();
  if (lAct.startsWith('t:')) await loadData();
}
function openTable(name) {
  if (!ltabs.includes(name)) ltabs.push(name);
  lAct = 't:' + name; renderTabs(); loadData();
}
async function loadData() {
  if (!lAct.startsWith('t:')) return;
  const name = lAct.slice(2), m = schema.find(x => x.name === name); if (!m) return;
  $('#dName').textContent = name; $('#dDrop').textContent = m.type === 'view' ? 'Xóa view' : 'Xóa bảng';
  try {
    const t0 = performance.now(), r = await ENG.tableData(name, ROW_CAP);
    if (lAct !== 't:' + name) return;
    const rows = r ? r.values : [], cols = r ? r.columns : m.cols.map(c => c.n);
    lastData = r && r.geo ? { columns: cols, values: rows, geo: r.geo } : null; $('#dMap').hidden = !lastData;
    grids.data.set(cols, rows, { geo: r && r.geo, name, table: name, edit: tableEditCtx(m, cols, 'data') });
    $('#dInfo').textContent = `${m.cols.length} cột, ${m.n ?? '?'} dòng${rows.length < (m.n || 0) ? ` (hiện ${rows.length} dòng đầu)` : ''} · ${(performance.now() - t0).toFixed(1)} ms`;
  } catch (e) { grids.data.set(['Lỗi'], [[e.message]], {}); }
}

/* ---------- dự án (nhiều database) ---------- */
const engTag = p => p.engine === 'pg' ? (p.postgis ? ' · PG+GIS' : ' · PG') : p.engine === 'duckdb' ? ' · DuckDB' : p.engine === 'mysql' ? ' · MySQL' : '';
const engLabel = p => p.engine === 'pg' ? (p.postgis ? 'PostgreSQL + PostGIS' : 'PostgreSQL') : p.engine === 'duckdb' ? 'DuckDB (OLAP)' : p.engine === 'mysql' ? 'MySQL (JS)' : 'SQLite';
const engBadgeCls = p => p.engine === 'pg' ? 'pg' : p.engine === 'duckdb' ? 'duck' : p.engine === 'mysql' ? 'my' : 'lite';
function renderProblems() {
  const all = [];
  if (editors.script) editors.script.getDiags().forEach(d => all.push({ ed: 'script', tab: curTab('L')?.name || 'Script', d, pos: editors.script.lineOfOffset(d.from) }));
  if (editors.query) editors.query.getDiags().forEach(d => all.push({ ed: 'query', tab: curTab('R')?.name || 'Truy vấn', d, pos: editors.query.lineOfOffset(d.from) }));
  const errs = all.filter(x => x.d.level !== 'warn').length, warns = all.length - errs;
  const badge = $('#probBadge');
  if (badge) { badge.hidden = !all.length; badge.textContent = all.length; badge.className = 'pbadge' + (!errs && warns ? ' warn' : ''); }
  const sp = $('#sbProbText');
  if (sp) sp.textContent = `${errs} lỗi · ${warns} cảnh báo`;
  const box = $('#bProb');
  if (box) {
    box.innerHTML = all.length ? all.map((x, i) => `<div class="probi ${x.d.level === 'warn' ? 'w' : ''}" data-i="${i}">${ic(x.d.level === 'warn' ? 'warn' : 'err')}<span class="pmsg">${esc(x.d.msg)}</span><span class="ploc">${esc(x.tab)} · Dòng ${x.pos.line}, Cột ${x.pos.col}</span></div>`).join('')
      : '<p class="empty">Không có lỗi hay cảnh báo nào trong các tab đang mở.</p>';
    box._items = all;
  }
}
function syncStatusBar() {
  const ed = lastEd || editors.query;
  if (ed) {
    const c = ed.cursorPos();
    if ($('#sbPos')) $('#sbPos').textContent = `Dòng ${c.line}, Cột ${c.col}`;
    const sel = $('#sbSel');
    if (sel) { sel.hidden = !c.sel; if (c.sel) sel.textContent = `Đã chọn ${c.sel}`; }
  }
  const safe = $('#atomic').checked;
  if ($('#sbSafe')) { $('#sbSafe').innerHTML = `${ic('shield')}<span>Giao dịch an toàn: ${safe ? 'Bật' : 'Tắt'}</span>`; }
  if ($('#sbWrap')) { $('#sbWrap').textContent = 'Wrap: ' + (LS.get('sqlab_wrap', '0') === '1' ? 'Bật' : 'Tắt'); }
  if ($('#sbFont')) { $('#sbFont').textContent = ED_FS + 'px'; }
}

function renderProjects() {
  $('#projSel').innerHTML = META.list.map(p => `<option value="${esc(p.id)}" ${p.id === META.cur ? 'selected' : ''}>${esc(p.name)}${engTag(p)}</option>`).join('');
  const p = curProject(), b = $('#engBadge');
  const engName = engLabel(p);
  b.textContent = engName;
  b.className = 'badge ' + engBadgeCls(p);
  if ($('#sbDbName')) $('#sbDbName').textContent = p.name;
  if ($('#sbLang')) $('#sbLang').textContent = engName;
}
function busy(on, text) { $('#busy').hidden = !on; if (text) $('#busyText').textContent = text; }
async function openProject(id, first) {
  const p = META.list.find(x => x.id === id) || META.list[0];
  try {
    if (ENG) {
      if (!first) { await ENG.flush(); flushTabs(); clearTimeout(histTimer); try { await idb.set('hist:' + META.cur, HIST); } catch (e) {} }
      await ENG.close();
    }
    ENG = null;
    if (p.engine === 'pg') {
      busy(true, p.postgis ? 'Đang tải PostgreSQL + PostGIS (lần đầu khoảng vài chục MB, sau đó trình duyệt sẽ lưu sẵn)...' : 'Đang tải PostgreSQL (lần đầu khoảng 16 MB, sau đó trình duyệt sẽ lưu sẵn)...');
      const lib = await loadPgLib(p.postgis), eng = makePgEngine(lib, p);
      await eng.open(); ENG = eng;
    } else if (p.engine === 'duckdb') {
      busy(true, 'Đang tải DuckDB-Wasm (phân tích OLAP trong trình duyệt)...');
      const lib = await loadDuckLib(), eng = makeDuckEngine(lib, p);
      await eng.open(); ENG = eng;
    } else if (p.engine === 'mysql') {
      busy(true, 'Đang tải MySQL-style engine (AlaSQL)...');
      const lib = await loadMysqlLib(), eng = makeMysqlEngine(lib, p);
      await eng.open(); ENG = eng;
    } else { await sqliteEngine.open(p); ENG = sqliteEngine; }
  } catch (err) {
    busy(false); toast('Không mở được database: ' + err.message, 'bad');
    if (p.engine === 'sqlite') throw err;
    let safe = META.list.find(x => x.engine === 'sqlite' || !x.engine);
    if (!safe) { safe = { id: newId(), name: 'Database SQLite', engine: 'sqlite' }; META.list.push(safe); }
    return openProject(safe.id, true);
  }
  busy(false);
  META.cur = p.id; saveMeta(); setLang(ENG.kind, ENG.gis);
  if (mapView && !ENG.gis && mapView.hasMap && mapView.hasMap()) mapView.destroy();
  if (typeof clearLangCaches === 'function') clearLangCaches();
  if (editors.script && editors.script.clearCaches) editors.script.clearCaches();
  if (editors.query && editors.query.clearCaches) editors.query.clearCaches();
  lastData = null;
  if ($('#dMap')) $('#dMap').hidden = true;
  if (grids.data && grids.data.clear) grids.data.clear();
  if (grids.res && grids.res.clear) grids.res.clear();
  schemaVer++;
  try { HIST = (await idb.get('hist:' + p.id)) || []; } catch (e) { HIST = []; }
  loadTabs(p.id); lAct = 's:' + G.L.act; ltabs = [];
  editors.script.load(curTab('L').text); editors.query.load(curTab('R').text);
  expanded.clear(); treeOpen.clear(); $('#tFilter').value = ''; PINNED = [];
  setResults([], 'Chạy một truy vấn để xem kết quả ở đây.', 'mute'); $('#binfo').textContent = '';
  setRunDisabled(false);
  renderProjects(); renderHist(); renderRef();
  if (typeof EX !== 'undefined') await EX.loadProject(p.id);
  setLayout(curLayout); await refreshSchema();
}
async function recycleEngine() {
  if (!wasmReady()) return toast('Engine đang khởi động, chờ chút...');
  if (running) return toast('Đang chạy truy vấn, chờ xong rồi giải phóng RAM');
  const p = curProject();
  if (PINNED.length && !(await askConfirm(`Khởi động lại engine "${p.name}" để giải phóng RAM? (${PINNED.length} kết quả đã ghim cũng sẽ được dọn sạch; bảng & code đã lưu vẫn giữ nguyên.)`, { title: 'Giải phóng RAM', okText: 'Giải phóng ngay' }))) return;
  busy(true, 'Đang lưu & giải phóng bộ nhớ engine...');
  try {
    await ENG.flush();
    flushTabs();
    clearTimeout(histTimer);
    try { await idb.set('hist:' + META.cur, HIST); } catch (e) {}
    if (mapView && mapView.hasMap && mapView.hasMap()) mapView.destroy();
    RES = []; PINNED = []; lastData = null;
    if (grids.res && grids.res.clear) grids.res.clear();
    if (grids.data && grids.data.clear) grids.data.clear();
    if (typeof clearLangCaches === 'function') clearLangCaches();
    await openProject(p.id, true);
    toast('Đã giải phóng RAM & khởi động lại engine sạch', 'ok');
  } catch (e) {
    busy(false);
    toast('Không giải phóng được: ' + e.message, 'bad');
  }
}
async function addProject(name, opts = {}) {
  const id = newId(), proj = { id, name, engine: opts.engine || 'sqlite', postgis: !!opts.postgis };
  if (opts.bytes) await idb.set('db:' + id, opts.bytes);
  META.list.push(proj); saveMeta();
  await openProject(id);
  return proj;
}
const ENG_NOTES = {
  sqlite: 'Nhẹ, chạy ngay offline, không cần mạng.',
  pg: 'PostgreSQL thật chạy trong trình duyệt. Lần đầu cần mạng tải ~16 MB rồi được lưu sẵn.',
  pgis: 'PostgreSQL + PostGIS (dữ liệu không gian, bản đồ). Lần đầu tải ~35 MB rồi được lưu sẵn.',
  duckdb: 'DuckDB-Wasm OLAP (SUMMARIZE, PIVOT, QUALIFY...). Cần mở qua HTTP server (localhost / web) và mạng lần đầu.',
  mysql: 'MySQL-style / JS-SQL (AlaSQL: AUTO_INCREMENT, REGEXP, SHOW TABLES...). Nhẹ ~200 KB, chạy nhanh.'
};
const engKeyOf = p => !p ? 'sqlite' : p.engine === 'pg' && p.postgis ? 'pgis' : (p.engine || 'sqlite');
const engLabelOf = k => ({ sqlite: 'SQLite', pg: 'PostgreSQL', pgis: 'PostgreSQL + PostGIS', duckdb: 'DuckDB', mysql: 'MySQL / JS-SQL' })[k] || 'SQLite';

function sqlValLit(v, targetKey) {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'boolean') return targetKey === 'sqlite' ? (v ? '1' : '0') : (v ? 'TRUE' : 'FALSE');
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : 'NULL';
  if (typeof v === 'object' && '$b' in v) {
    if (targetKey === 'sqlite' && typeof b64u !== 'undefined') {
      const hex = Array.from(b64u.dec(v.$b), b => b.toString(16).padStart(2, '0')).join('');
      return `X'${hex}'`;
    }
    return 'NULL';
  }
  return "'" + String(v).replace(/'/g, "''") + "'";
}

function dumpToSql(dump, targetKey = 'sqlite') {
  if (!dump) return '';
  if (dump.script) return dump.script;
  if (!Array.isArray(dump.objects)) return '';
  const parts = [];
  for (const o of dump.objects) if (o.type === 'table' && o.sql) parts.push(o.sql.replace(/;+\s*$/, '') + ';');
  for (const [name, t] of Object.entries(dump.data || {})) {
    if (!t || !t.rows || !t.rows.length || !t.cols || !t.cols.length) continue;
    const cols = t.cols.map(q).join(', ');
    for (const row of t.rows) parts.push(`INSERT INTO ${q(name)} (${cols}) VALUES (${row.map(v => sqlValLit(v, targetKey)).join(', ')});`);
  }
  for (const type of ['index', 'view', 'trigger']) {
    for (const o of dump.objects) if (o.type === type && o.sql) parts.push(o.sql.replace(/;+\s*$/, '') + ';');
  }
  return parts.join('\n');
}

function adaptSqlDialect(sql, fromKey, toKey) {
  if (!sql || fromKey === toKey) return sql || '';
  let s = sql;
  if (toKey !== 'sqlite') s = s.replace(/^\s*PRAGMA\b[^;]*;?\s*$/gim, '');
  if (toKey !== 'pgis') s = s.replace(/^\s*CREATE\s+EXTENSION\b[^;]*postgis[^;]*;?\s*$/gim, '');
  s = s.replace(/\s+(?:ENGINE|DEFAULT\s+CHARSET|CHARSET|COLLATE)\s*=\s*\w+/gi, '');
  if (fromKey === 'mysql' && toKey !== 'mysql') s = s.replace(/`([^`]+)`/g, '"$1"');
  if (toKey === 'sqlite') {
    s = s.replace(/\b(?:BIG)?SERIAL\s+PRIMARY\s+KEY\b/gi, 'INTEGER PRIMARY KEY AUTOINCREMENT');
    s = s.replace(/\bAUTO_INCREMENT\b/gi, '');
    s = s.replace(/\bNOW\(\)/gi, 'CURRENT_TIMESTAMP');
  } else if (toKey === 'pg' || toKey === 'pgis') {
    s = s.replace(/\bINTEGER\s+PRIMARY\s+KEY\s+AUTOINCREMENT\b/gi, 'SERIAL PRIMARY KEY');
    s = s.replace(/\bAUTOINCREMENT\b/gi, '').replace(/\bAUTO_INCREMENT\b/gi, '');
    s = s.replace(/\bDATETIME\b/gi, 'TIMESTAMP').replace(/\bBLOB\b/gi, 'BYTEA');
    s = s.replace(/\bIFNULL\s*\(/gi, 'COALESCE(');
  } else if (toKey === 'duckdb') {
    s = s.replace(/\bINTEGER\s+PRIMARY\s+KEY\s+AUTOINCREMENT\b/gi, 'INTEGER PRIMARY KEY');
    s = s.replace(/\b(?:BIG)?SERIAL\s+PRIMARY\s+KEY\b/gi, 'INTEGER PRIMARY KEY');
    s = s.replace(/\bAUTOINCREMENT\b/gi, '').replace(/\bAUTO_INCREMENT\b/gi, '');
    s = s.replace(/\bDATETIME\b/gi, 'TIMESTAMP').replace(/\bIFNULL\s*\(/gi, 'COALESCE(');
  } else if (toKey === 'mysql') {
    s = s.replace(/\bINTEGER\s+PRIMARY\s+KEY\s+AUTOINCREMENT\b/gi, 'INT AUTO_INCREMENT PRIMARY KEY');
    s = s.replace(/\b(?:BIG)?SERIAL\s+PRIMARY\s+KEY\b/gi, 'INT AUTO_INCREMENT PRIMARY KEY');
    s = s.replace(/\bAUTOINCREMENT\b/gi, 'AUTO_INCREMENT');
    s = s.replace(/\bSERIAL\b/gi, 'INT AUTO_INCREMENT');
  }
  return s.replace(/\n{3,}/g, '\n\n').trim();
}

function openNewModal() { $('#npName').value = 'Database ' + (META.list.length + 1); if ($('#npSample')) $('#npSample').value = ''; $('#newModal').hidden = false; $('#npName').select(); }
async function createFromModal() {
  const name = $('#npName').value.trim(); if (!name) return $('#npName').focus();
  const kind = $('#npEngine').value, sample = $('#npSample') ? $('#npSample').value : '';
  $('#newModal').hidden = true;
  await addProject(name, { engine: kind === 'pgis' ? 'pg' : kind, postgis: kind === 'pgis' });
  toast('Đã tạo "' + name + '"', 'ok');
  if (sample && typeof loadSampleDataset === 'function') await loadSampleDataset(sample);
}
async function renameProject() {
  const p = curProject(), res = await askPrompt('Nhập tên mới cho database:', p.name, { title: 'Đổi tên database' });
  const name = (res || '').trim(); if (!name) return;
  p.name = name; saveMeta(); renderProjects(); renderTree(); syncStatusBar();
}
async function duplicateProject() {
  const src = curProject();
  const res = await askPrompt('Nhập tên cho database bản sao:', src.name + ' (Bản sao)', { title: 'Nhân bản database' });
  const name = (res || '').trim(); if (!name) return;
  let dump = null, hist = [], ex = null;
  try { dump = await ENG.dump(src.name); } catch (e) {}
  try { hist = await idb.get('hist:' + src.id) || []; } catch (e) {}
  try { ex = await idb.get('ex:' + src.id); } catch (e) {}
  flushTabs();
  const tabsSnap = LS.get('sqlab_tabs_' + src.id, null);
  const newProj = await addProject(name, { engine: src.engine, postgis: !!src.postgis });
  try {
    if (tabsSnap) {
      LS.set('sqlab_tabs_' + newProj.id, tabsSnap);
      loadTabs(newProj.id); lAct = 's:' + G.L.act;
      editors.script.load(curTab('L').text); editors.query.load(curTab('R').text); renderTabs();
    }
    if (hist.length) { HIST = hist.map(x => ({ ...x })); await idb.set('hist:' + newProj.id, HIST); renderHist(); }
    if (ex) await idb.set('ex:' + newProj.id, ex);
    if (dump) {
      if (newProj.engine === 'sqlite' && Array.isArray(dump.objects)) { restoreInto(db, dump); ENG.markDirty(); }
      else {
        const sql = dumpToSql(dump, engKeyOf(newProj));
        if (sql.trim()) { if (ENG.runScript) await ENG.runScript(sql); else await ENG.exec(sql, false); ENG.markDirty(); }
      }
    }
    await refreshSchema();
    toast('Đã nhân bản thành "' + name + '"', 'ok');
  } catch (err) { toast('Nhân bản một phần: ' + err.message, 'bad'); }
}
async function clearDatabaseTables() {
  const p = curProject();
  if (!schema.length) return toast('Database đang trống', 'ok');
  if (!(await askConfirm(`Xóa toàn bộ ${schema.length} bảng/view trong "${p.name}"? (Code trong editor và lịch sử vẫn giữ nguyên)`, { title: 'Làm trống database', okText: 'Xóa tất cả', danger: true }))) return;
  try {
    if (ENG.kind === 'sqlite') await ENG.exec('PRAGMA foreign_keys = OFF', false);
    const ordered = schema.filter(m => m.type === 'view').concat(schema.filter(m => m.type !== 'view'));
    for (const m of ordered) { try { await ENG.drop(m.name, m.type); } catch (_) {} }
    if (ENG.kind === 'sqlite') await ENG.exec('PRAGMA foreign_keys = ON', false);
    ENG.markDirty();
    await refreshSchema();
    toast('Đã xóa toàn bộ bảng/view trong "' + p.name + '"', 'ok');
  } catch (err) { toast('Không xóa hết được: ' + err.message, 'bad'); }
}
function openChangeEngineModal() {
  const p = curProject(), k = engKeyOf(p);
  $('#ceCurName').textContent = p.name;
  $('#ceCurEng').textContent = engLabelOf(k);
  $('#ceEngine').value = k;
  $('#ceMigrate').checked = true;
  $('#ceNote').textContent = ENG_NOTES[k] || '';
  $('#engModal').hidden = false;
  $('#ceEngine').focus();
}
async function changeEngineFromModal() {
  const p = curProject(), oldKey = engKeyOf(p), toKey = $('#ceEngine').value;
  const migrate = $('#ceMigrate').checked;
  if (oldKey === toKey) { $('#engModal').hidden = true; return toast('Database đang dùng ngôn ngữ này rồi', 'ok'); }
  const oldEngine = p.engine, oldPostgis = !!p.postgis;
  const newEngine = toKey === 'pgis' ? 'pg' : toKey, newPostgis = toKey === 'pgis';
  $('#engModal').hidden = true;
  let dump = null, sql = '';
  if (migrate && schema.length) {
    try { dump = await ENG.dump(p.name); sql = adaptSqlDialect(dumpToSql(dump, toKey), oldKey, toKey); }
    catch (e) { toast('Không xuất được dữ liệu cũ: ' + e.message, 'bad'); }
  }
  const prevEng = ENG;
  flushTabs();
  if (prevEng && prevEng.close) { try { await prevEng.close(); } catch (_) {} }
  ENG = null;
  p.engine = newEngine; p.postgis = newPostgis; saveMeta();
  let migratedOk = false;
  try {
    await openProject(p.id, true);
    if (oldEngine === 'pg' && newEngine === 'pg') {
      // Cùng engine PostgreSQL: mở rộng PostGIS nếu bật pgis
      await refreshSchema();
      migratedOk = true;
    } else if (migrate && sql.trim()) {
      try {
        if (ENG.runScript) await ENG.runScript(sql);
        else await ENG.exec(sql, false);
        ENG.markDirty();
        await refreshSchema();
        migratedOk = true;
      } catch (migErr) {
        addTab('L'); editors.script.set('-- SQL chuyển từ ' + engLabelOf(oldKey) + ' sang ' + engLabelOf(toKey) + '\n' + sql);
        renderTabs(); saveTabs();
        toast('Đã chuyển sang ' + engLabelOf(toKey) + ' (chưa chạy hết dữ liệu do khác cú pháp, SQL đã chép vào Script tab mới): ' + migErr.message, 'bad');
        return;
      }
    } else {
      await refreshSchema();
      migratedOk = true;
    }
    if (migratedOk && oldEngine !== newEngine) {
      try {
        if (oldEngine === 'sqlite') await idb.del('db:' + p.id);
        else if (prevEng && prevEng.destroy) await prevEng.destroy();
      } catch (_) {}
    }
    toast(`Đã chuyển "${p.name}" sang ${engLabelOf(toKey)}` + (migrate && dump ? ' và giữ lại dữ liệu' : ''), 'ok');
  } catch (err) {
    p.engine = oldEngine; p.postgis = oldPostgis; saveMeta();
    try { await openProject(p.id, true); } catch (_) {}
    toast('Không chuyển được engine: ' + err.message, 'bad');
  }
}
async function deleteProject() {
  if (META.list.length < 2) return toast('Cần giữ ít nhất 1 database. Hãy tạo database mới trước.', 'bad');
  const p = curProject();
  if (!(await askConfirm(`Xóa database "${p.name}" và toàn bộ bảng, dữ liệu, lịch sử của nó? Không thể hoàn tác.`, { title: 'Xóa database', okText: 'Xóa vĩnh viễn', danger: true }))) return;
  clearTimeout(saveTimer); clearTimeout(tabsTimer); dirty = false;
  try {
    if (p.engine === 'pg' || p.engine === 'duckdb' || p.engine === 'mysql') { await ENG.close(); await ENG.destroy(); ENG = null; } else await idb.del('db:' + p.id);
    await idb.del('hist:' + p.id);
    await idb.del('ex:' + p.id);
  } catch (e) {}
  LS.del('sqlab_tabs_' + p.id); LS.del('sqlab_script_' + p.id); LS.del('sqlab_query_' + p.id);
  META.list = META.list.filter(x => x.id !== p.id); META.cur = META.list[0].id; saveMeta();
  await openProject(META.cur, true); toast('Đã xóa "' + p.name + '"', 'ok');
}
