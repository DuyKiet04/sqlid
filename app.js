'use strict';
/* Lõi ứng dụng: tab script, chạy SQL, kết quả, bản đồ, bố cục, dự án */
const editors = {}, grids = {};
let mapView = null, mapBox = null, RES = [], resIdx = 0, HIST = [], running = false, schemaTok = 0, histTimer = 0, tabsTimer = 0;
let OBJ = { schemas: [] }, lastCtx = null, mapDirty = true, curLayout = 'std', bTab = 'res', lastData = null;
const G = { L: { tabs: [], act: '' }, R: { tabs: [], act: '' } };
let lAct = '', ltabs = [];
const uid = () => Math.random().toString(36).slice(2, 8);
const lit = v => v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : "'" + String(v).replace(/'/g, "''") + "'";
const qual = (t, s) => (s && s !== 'public' && s !== 'main' ? q(s) + '.' : '') + q(t);
const wasmReady = () => !!(ENG && ENG.ready);

/* ---------- tab script (lưu theo từng database) ---------- */
function loadTabs(pid) {
  let m = null; try { m = JSON.parse(LS.get('sqlab_tabs_' + pid, 'null')); } catch (e) {}
  const legacy = (k, k2) => LS.get(k + pid, null) ?? (pid === 'p1' ? LS.get(k2, '') : '');
  const mk = (g, name, k, k2) => g && Array.isArray(g.tabs) && g.tabs.length ? g : { tabs: [{ id: uid(), name: name + ' 1', text: legacy(k, k2) || '' }], act: '' };
  G.L = mk(m && m.L, 'Script', 'sqlab_script_', 'sqlab_script'); G.R = mk(m && m.R, 'Truy vấn', 'sqlab_query_', 'sqlab_query');
  for (const g of ['L', 'R']) if (!G[g].tabs.some(t => t.id === G[g].act)) G[g].act = G[g].tabs[0].id;
}
function saveTabs() { const key = 'sqlab_tabs_' + META.cur, data = JSON.stringify({ L: G.L, R: G.R }); clearTimeout(tabsTimer); tabsTimer = setTimeout(() => LS.set(key, data), 400); }
function flushTabs() { clearTimeout(tabsTimer); if (META) LS.set('sqlab_tabs_' + META.cur, JSON.stringify({ L: G.L, R: G.R })); }
const curTab = g => G[g].tabs.find(t => t.id === G[g].act);
function renderTabs() {
  const sb = (g, act) => G[g].tabs.map(t => `<button data-l="s:${t.id}" class="${act === 's:' + t.id ? 'on' : ''}" title="Bấm đúp để đổi tên"><span class="tn">${esc(t.name)}</span>${G[g].tabs.length > 1 ? `<span class="x" data-x="s:${t.id}" title="Đóng tab">×</span>` : ''}</button>`).join('');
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
function closeTab(g, key) {
  if (key.startsWith('t:')) { ltabs = ltabs.filter(n => 't:' + n !== key); if (lAct === key) lAct = 's:' + G.L.act; renderTabs(); return; }
  const id = key.slice(2), arr = G[g].tabs; if (arr.length < 2) return;
  const t = arr.find(x => x.id === id), i = arr.indexOf(t);
  if (t.text.trim() && !confirm(`Đóng tab "${t.name}"? Nội dung trong tab sẽ mất.`)) return;
  arr.splice(i, 1);
  if (G[g].act === id) switchTab(g, 's:' + arr[Math.max(0, i - 1)].id); else { renderTabs(); saveTabs(); }
}
function renameTab(g, id) {
  const t = G[g].tabs.find(x => x.id === id), n = (prompt('Đổi tên tab:', t.name) || '').trim(); if (!n) return; t.name = n; renderTabs(); saveTabs();
}

/* ---------- kết quả, bản đồ, bố cục ---------- */
function showBottom(tab) {
  const gis = wasmReady() && ENG.gis;
  if (tab === 'map' && gis && curLayout === 'split') tab = 'res';
  bTab = tab;
  $$('#bTabs [data-b]').forEach(b => b.classList.toggle('on', b.dataset.b === tab));
  $('#bRes').hidden = tab !== 'res'; $('#bMap').hidden = tab !== 'map'; $('#bLog').hidden = tab !== 'log';
  if (tab === 'map') { if (mapDirty || !mapView.hasMap()) drawMap(); else mapView.refresh(); }
}
const mapShown = () => wasmReady() && ENG.gis && (curLayout === 'split' || curLayout === 'codemap' || (bTab === 'map' && !$('#bMap').hidden));
const NEED_GIS = 'Bản đồ cần database loại <b>PostgreSQL + PostGIS</b>.<br>Database đang mở chưa hỗ trợ dữ liệu không gian.';
async function drawMap() {
  mapDirty = false;
  if (!(wasmReady() && ENG.gis)) return mapView.notice(NEED_GIS, { label: 'Tạo database PostgreSQL + PostGIS', fn: () => { openNewModal(); $('#npEngine').value = 'pgis'; $('#npEngine').dispatchEvent(new Event('change')); } }); await mapView.show(RES[resIdx] || { columns: [], values: [] }); mapView.refresh(); }
function setLayout(name) {
  curLayout = name; LS.set('sqlab_layout', name);
  document.body.classList.toggle('lay-wide', name === 'wide'); document.body.classList.toggle('lay-codemap', name === 'codemap');
  $$('#layouts button').forEach(b => b.classList.toggle('on', b.dataset.lay === name));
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
function paintResult() {
  const r = RES[resIdx];
  $('#resChips').hidden = RES.length < 2;
  $('#resChips').innerHTML = RES.map((x, i) => `<button data-i="${i}" class="${i === resIdx ? 'on' : ''}">Bảng ${i + 1} (${x.values.length}${x.truncated ? '+' : ''} dòng)</button>`).join('');
  $('#resGrid').hidden = !r; $('#resNote').hidden = !!r;
  if (r) { const ec = lastCtx ? editCtxFor(lastCtx.sql, r) : null; grids.res.set(r.columns, r.values, { geo: r.geo, name: 'ket-qua', table: ec && ec.table, edit: ec }); }
  mapDirty = true; if (mapShown()) drawMap();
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

/* ---------- lịch sử ---------- */
function persistHist() { clearTimeout(histTimer); histTimer = setTimeout(() => { if (META) idb.set('hist:' + META.cur, HIST).catch(() => {}); }, 1500); }
function log(src, sql, ok, msg, ms) {
  HIST.unshift({ t: Date.now(), src, sql: sql.slice(0, 3000), ok, msg, ms });
  if (HIST.length > 300) HIST.length = 300;
  renderHist(); persistHist();
}
function renderHist() {
  const f = $('#hFilter').value.trim().toLowerCase();
  const list = HIST.map((h, i) => ({ h, i })).filter(x => !f || x.h.sql.toLowerCase().includes(f) || x.h.msg.toLowerCase().includes(f));
  $('#histBody').innerHTML = list.length ? list.slice(0, 150).map(({ h, i }) => {
    const d = new Date(h.t);
    return `<div class="hi ${h.ok ? '' : 'bad'}" data-i="${i}" title="Bấm để nạp lại vào khung ${h.src === 'Script' ? 'Script' : 'Truy vấn'}"><div class="hm"><span>${d.toLocaleDateString('vi-VN')} ${d.toLocaleTimeString('vi-VN')}</span><span>${h.src}</span><span>${h.ms.toFixed(0)} ms</span></div><code>${esc(h.sql.replace(/\s+/g, ' ').slice(0, 110))}</code></div>`;
  }).join('') : '<p class="empty">Chưa có thao tác nào.</p>';
  $('#bLog').innerHTML = HIST.slice(0, 40).map(h => `<div class="lg ${h.ok ? '' : 'bad'}"><div class="m"><span>${new Date(h.t).toLocaleTimeString('vi-VN')}</span><span>${h.src}</span><span>${h.ms.toFixed(1)} ms</span></div><div class="r">${esc(h.msg)}</div><code>${esc(h.sql.slice(0, 300))}</code></div>`).join('') || '<p class="empty">Chưa có thông báo.</p>';
}

/* ---------- chạy SQL ---------- */
const setRunDisabled = v => { $('#runScript').disabled = $('#runQuery').disabled = $('#explainQ').disabled = v; };
async function run(src, ov = {}) {
  if (!wasmReady()) return toast('Đang khởi động, chờ chút...');
  if (running) return toast('Đang chạy câu lệnh trước, chờ chút...');
  const ed = src === 'Script' ? editors.script : editors.query, sql = ov.sql ?? ed.sql();
  if (!sql) return toast('Chưa có câu lệnh nào để chạy', 'bad');
  const exec = ov.sql ? sql : (metaToSql(sql, ENG.kind) || sql);
  running = true; setRunDisabled(true);
  const t0 = performance.now(), atomic = $('#atomic').checked;
  try {
    const r = await ENG.exec(exec, atomic), ms = performance.now() - t0, last = r.results[r.results.length - 1];
    const parts = [`${r.count} câu lệnh`];
    if (r.changes) parts.push(`${r.changes} dòng bị ảnh hưởng`);
    if (last) parts.push(`${last.values.length}${last.truncated ? '+' : ''} dòng kết quả`);
    const msg = 'Thành công: ' + parts.join(', ');
    log(src, sql, true, msg, ms);
    $('#binfo').textContent = ms.toFixed(1) + ' ms';
    setResults(r.results, r.results.length ? '' : msg + '.', '', { sql: exec, src });
    showBottom(wasmReady() && ENG.gis && r.results.some(x => x.geo) && curLayout !== 'split' ? 'map' : 'res');
    if (/\b(create|drop|alter|insert|update|delete|replace|pragma|vacuum|truncate|extension|merge)\b/i.test(exec)) { await refreshSchema(); ENG.markDirty(); }
    toast('Chạy xong trong ' + ms.toFixed(1) + ' ms', 'ok');
  } catch (e) {
    const ms = performance.now() - t0;
    const msg = 'Lỗi' + (e.stmtNo > 1 ? ` (câu lệnh thứ ${e.stmtNo})` : '') + ': ' + e.message + (atomic ? '. Đã hoàn tác (ROLLBACK).' : '');
    log(src, sql, false, msg, ms);
    setResults([], msg, 'bad'); $('#binfo').textContent = ''; showBottom('res');
    toast('Có lỗi, xem khung Kết quả', 'bad');
    await refreshSchema();
  } finally { running = false; setRunDisabled(!wasmReady()); }
}
function explainRun() {
  const ed = editors.query, ta = ed.ta; let stmt = ed.sql();
  if (ta.selectionStart === ta.selectionEnd) stmt = statementAt(ta.value, ta.selectionStart).text.trim() || stmt;
  stmt = stmt.replace(/;\s*$/, ''); if (!stmt) return toast('Hãy viết câu truy vấn trước', 'bad');
  let ex;
  if (ENG.kind === 'pg') { const safe = /^\s*(select|with)\b/i.test(stmt) && !/\b(insert|update|delete|merge)\b/i.test(blankLit(stmt)); ex = `EXPLAIN ${safe ? '(ANALYZE, BUFFERS) ' : ''}${stmt}`; }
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
  schema = meta; OBJ = obj;
  NAMES.t = new Set(meta.map(m => m.name.toLowerCase()));
  NAMES.c = new Set(meta.flatMap(m => m.cols.map(c => c.n.toLowerCase())));
  ltabs = ltabs.filter(t => meta.some(m => m.name === t));
  if (lAct.startsWith('t:') && !ltabs.includes(lAct.slice(2))) lAct = 's:' + G.L.act;
  renderTree(); renderTabs(); editors.script.paint(); editors.query.paint();
  editors.script.revalidate(); editors.query.revalidate();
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
const engTag = p => p.engine === 'pg' ? (p.postgis ? ' · PG+GIS' : ' · PG') : '';
function renderProjects() {
  $('#projSel').innerHTML = META.list.map(p => `<option value="${esc(p.id)}" ${p.id === META.cur ? 'selected' : ''}>${esc(p.name)}${engTag(p)}</option>`).join('');
  const p = curProject(), b = $('#engBadge');
  b.textContent = p.engine === 'pg' ? (p.postgis ? 'PostgreSQL + PostGIS' : 'PostgreSQL') : 'SQLite';
  b.className = 'badge ' + (p.engine === 'pg' ? 'pg' : 'lite');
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
    } else { await sqliteEngine.open(p); ENG = sqliteEngine; }
  } catch (err) {
    busy(false); toast('Không mở được database: ' + err.message, 'bad');
    if (p.engine !== 'pg') throw err;
    let safe = META.list.find(x => x.engine !== 'pg');
    if (!safe) { safe = { id: newId(), name: 'Database SQLite', engine: 'sqlite' }; META.list.push(safe); }
    return openProject(safe.id, true);
  }
  busy(false);
  META.cur = p.id; saveMeta(); setLang(ENG.kind, ENG.gis);
  try { HIST = (await idb.get('hist:' + p.id)) || []; } catch (e) { HIST = []; }
  loadTabs(p.id); lAct = 's:' + G.L.act; ltabs = [];
  editors.script.load(curTab('L').text); editors.query.load(curTab('R').text);
  expanded.clear(); treeOpen.clear(); $('#tFilter').value = '';
  setResults([], 'Chạy một truy vấn để xem kết quả ở đây.', 'mute'); $('#binfo').textContent = '';
  setRunDisabled(false);
  renderProjects(); renderHist(); renderRef(); setLayout(curLayout); await refreshSchema();
}
async function addProject(name, opts = {}) {
  const id = newId(), proj = { id, name, engine: opts.engine || 'sqlite', postgis: !!opts.postgis };
  if (opts.bytes) await idb.set('db:' + id, opts.bytes);
  META.list.push(proj); saveMeta();
  await openProject(id);
  return proj;
}
function openNewModal() { $('#npName').value = 'Database ' + (META.list.length + 1); $('#newModal').hidden = false; $('#npName').select(); }
async function createFromModal() {
  const name = $('#npName').value.trim(); if (!name) return $('#npName').focus();
  const kind = $('#npEngine').value; $('#newModal').hidden = true;
  await addProject(name, { engine: kind === 'sqlite' ? 'sqlite' : 'pg', postgis: kind === 'pgis' });
  toast('Đã tạo "' + name + '"', 'ok');
}
function renameProject() {
  const p = curProject(), name = (prompt('Đổi tên database:', p.name) || '').trim(); if (!name) return;
  p.name = name; saveMeta(); renderProjects(); renderTree();
}
async function deleteProject() {
  if (META.list.length < 2) return toast('Cần giữ ít nhất 1 database. Hãy tạo database mới trước.', 'bad');
  const p = curProject(); if (!confirm(`Xóa database "${p.name}" và toàn bộ bảng, dữ liệu, lịch sử của nó? Không thể hoàn tác.`)) return;
  clearTimeout(saveTimer); clearTimeout(tabsTimer); dirty = false;
  try {
    if (p.engine === 'pg') { await ENG.close(); await ENG.destroy(); ENG = null; } else await idb.del('db:' + p.id);
    await idb.del('hist:' + p.id);
  } catch (e) {}
  LS.del('sqlab_tabs_' + p.id); LS.del('sqlab_script_' + p.id); LS.del('sqlab_query_' + p.id);
  META.list = META.list.filter(x => x.id !== p.id); META.cur = META.list[0].id; saveMeta();
  await openProject(META.cur, true); toast('Đã xóa "' + p.name + '"', 'ok');
}
