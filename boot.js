'use strict';
/* Nối giao diện và khởi động */
function initUI() {
  $$('[data-ic]').forEach(el => el.insertAdjacentHTML('afterbegin', ic(el.dataset.ic)));
  setTheme(LS.get('sqlab_theme', 'ocean'));
  editors.script = makeEditor($('#edScript'), { placeholder: '-- Viết CREATE TABLE / INSERT ở đây, rồi bấm Chạy script', onRun: () => run('Script') });
  editors.query = makeEditor($('#edQuery'), { placeholder: '-- Viết truy vấn SELECT ở đây (gõ để có gợi ý bảng, cột)', onRun: () => run('Query') });
  editors.script.onChange = t => { const c = curTab('L'); if (c) { c.text = t; saveTabs(); } };
  editors.query.onChange = t => { const c = curTab('R'); if (c) { c.text = t; saveTabs(); } };
  editors.script.onSave = () => saveTabFile('L'); editors.query.onSave = () => saveTabFile('R');
  grids.res = makeGrid($('#resGrid'), { onView: openCellView, onRecord: openRecord });
  grids.data = makeGrid($('#dGrid'), { onView: openCellView, onRecord: openRecord });
  mapBox = document.createElement('div'); mapBox.className = 'mapbox'; $('#bMap').appendChild(mapBox); mapView = makeMap(mapBox);

  const root = document.documentElement.style, lw = LS.get('sqlab_lw', ''), bh = LS.get('sqlab_bh', ''), mw = LS.get('sqlab_mw', '');
  if (lw) root.setProperty('--lw', lw + 'px'); if (bh) root.setProperty('--bh', bh + 'px'); if (mw) root.setProperty('--mw', mw + 'px');
  const refreshMap = () => { if (mapShown()) mapView.refresh(); };
  drag($('#vres'), e => { const r = $('#top2').getBoundingClientRect(), v = clamp(e.clientX - r.left, 240, r.width - 280); root.setProperty('--lw', v + 'px'); LS.set('sqlab_lw', Math.round(v)); });
  drag($('#hres'), e => { const r = $('.work').getBoundingClientRect(), v = clamp(r.bottom - e.clientY, 90, r.height - 220); root.setProperty('--bh', v + 'px'); LS.set('sqlab_bh', Math.round(v)); }, refreshMap);
  const mapDrag = host => e => { const r = host.getBoundingClientRect(), v = clamp(r.right - e.clientX, 220, r.width - 260); root.setProperty('--mw', v + 'px'); LS.set('sqlab_mw', Math.round(v)); };
  drag($('#vres2'), mapDrag($('#top2')), refreshMap); drag($('#vres3'), mapDrag($('.bcols')), refreshMap);

  $('#atomic').checked = LS.get('sqlab_atomic', '1') === '1';
  $('#atomic').onchange = e => LS.set('sqlab_atomic', e.target.checked ? '1' : '0');
  $('#runScript').onclick = () => run('Script'); $('#runQuery').onclick = () => run('Query'); $('#explainQ').onclick = explainRun;
  $('#fmtL').onclick = () => editors.script.format(); $('#fmtR').onclick = () => editors.query.format();
  curLayout = LS.get('sqlab_layout', 'std');
  $('#layouts').onclick = e => { const b = e.target.closest('button[data-lay]'); if (!b) return; if ((b.dataset.lay === 'split' || b.dataset.lay === 'codemap') && !(wasmReady() && ENG.gis)) toast('Bố cục có bản đồ cần database PostgreSQL + PostGIS (bấm + để tạo)', 'bad'); setLayout(b.dataset.lay); };

  setMin(LS.get('sqlab_min', '0') === '1'); setSideTab(LS.get('sqlab_stab', 'tables'));
  $('#sToggle').onclick = () => setMin(!$('#side').classList.contains('min'));
  $('#sTabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; setSideTab(b.dataset.s); if ($('#side').classList.contains('min')) setMin(false); };
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') { e.preventDefault(); setMin(!$('#side').classList.contains('min')); }
    if (e.key === 'Escape') { $$('.modal:not(.busy)').forEach(m => { m.hidden = true; }); $('#ctx').hidden = true; $('#themePop').hidden = true; }
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('#ctx')) $('#ctx').hidden = true;
    if (!e.target.closest('#themePop') && !e.target.closest('#btnTheme')) $('#themePop').hidden = true;
  });
  $$('.modal').forEach(m => m.addEventListener('mousedown', e => { if (e.target === m && !m.classList.contains('busy')) m.hidden = true; }));
  $$('.mclose').forEach(b => { b.onclick = () => { b.closest('.modal').hidden = true; }; });
  $('#treeBody').onclick = onTreeClick; $('#treeBody').oncontextmenu = onTreeContext;
  $('#treeBody').ondblclick = e => { const r = e.target.closest('.tbrow'), l = e.target.closest('.leaf[data-a="fn"]'); if (r && !e.target.closest('button')) { const tb = r.closest('.tb'); openInspector(tb.dataset.t, tb.dataset.s); } else if (l) (lastEd || editors.query).insert(l.dataset.v + '('); };
  $('#tFilter').oninput = renderTree; $('#hFilter').oninput = renderHist; $('#rFilter').oninput = renderRef;
  $('#btnRefresh').onclick = () => wasmReady() && refreshSchema();
  $('#histBody').onclick = onHistClick; $('#refBody').onclick = onRefClick;
  $('#hClear').onclick = () => { if (HIST.length && confirm('Xóa toàn bộ lịch sử của database này?')) { HIST = []; renderHist(); persistHist(); } };
  $('#lTabs').onclick = e => { const x = e.target.closest('[data-x]'); if (x) { closeTab('L', x.dataset.x); e.stopPropagation(); return; } if (e.target.closest('[data-add]')) return addTab('L'); const b = e.target.closest('[data-l]'); if (b) switchTab('L', b.dataset.l); };
  $('#rTabs').onclick = e => { const x = e.target.closest('[data-x]'); if (x) { closeTab('R', x.dataset.x); e.stopPropagation(); return; } if (e.target.closest('[data-add]')) return addTab('R'); const b = e.target.closest('[data-l]'); if (b) switchTab('R', b.dataset.l); };
  $('#lTabs').ondblclick = e => { const b = e.target.closest('[data-l^="s:"]'); if (b) renameTab('L', b.dataset.l.slice(2)); };
  $('#rTabs').ondblclick = e => { const b = e.target.closest('[data-l^="s:"]'); if (b) renameTab('R', b.dataset.l.slice(2)); };
  $('#bTabs').onclick = e => { const b = e.target.closest('[data-b]'); if (b) showBottom(b.dataset.b); };
  $('#resChips').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { resIdx = +b.dataset.i; paintResult(); } };

  const defSch = () => ENG.kind === 'pg' ? 'public' : 'main';
  $('#dReload').onclick = refreshSchema;
  $('#dSelect').onclick = () => selectFrom(lAct.slice(2), defSch());
  $('#dInspect').onclick = () => openInspector(lAct.slice(2), defSch());
  $('#dMap').onclick = () => { if (!lastData) return; setResults([lastData], '', '', null); showBottom('map'); };
  $('#dDrop').onclick = async () => {
    const m = schema.find(x => x.name === lAct.slice(2)); if (!m) return;
    if (!confirm(`Xóa ${m.type === 'view' ? 'view' : 'bảng'} "${m.name}" và toàn bộ dữ liệu?`)) return;
    try { await ENG.drop(m.name, m.type); log('Script', 'DROP ' + m.name, true, 'Đã xóa ' + m.name, 0); ENG.markDirty(); } catch (e) { toast(e.message, 'bad'); }
    await refreshSchema();
  };
  $('#iTabs').onclick = e => { const b = e.target.closest('button[data-i]'); if (b) { inspTab = b.dataset.i; renderInsp(); } };
  $('#iData').onclick = () => { $('#inspModal').hidden = true; viewData(inspData.name, inspData.schema); };
  $('#iSel').onclick = () => { $('#inspModal').hidden = true; selectFrom(inspData.name, inspData.schema); };
  $('#iCopy').onclick = async () => toast(await copyText(inspData.ddl) ? 'Đã copy DDL' : 'Không copy được', 'ok');
  $('#vCopy').onclick = async () => toast(await copyText(viewText) ? 'Đã copy' : 'Không copy được', 'ok');

  $('#projSel').onchange = e => openProject(e.target.value);
  $('#pNew').onclick = openNewModal; $('#pRen').onclick = renameProject; $('#pDel').onclick = deleteProject;
  $('#npOk').onclick = createFromModal; $('#npCancel').onclick = () => { $('#newModal').hidden = true; };
  $('#npName').onkeydown = e => { if (e.key === 'Enter') createFromModal(); };
  $('#npEngine').onchange = () => { $('#npNote').textContent = { sqlite: 'Nhẹ, chạy ngay, không cần mạng.', pg: 'PostgreSQL thật chạy trong trình duyệt. Lần đầu cần mạng, tải khoảng 16 MB rồi được lưu sẵn.', pgis: 'PostgreSQL + PostGIS (dữ liệu không gian, bản đồ). Lần đầu cần mạng, tải khoảng 35 MB rồi được lưu sẵn. Các bảng hệ thống của PostGIS được ẩn.' }[$('#npEngine').value]; };
  $('#btnTheme').onclick = e => { e.stopPropagation(); $('#themePop').hidden = !$('#themePop').hidden; };
  $('#themePop').onclick = e => { const b = e.target.closest('button[data-t]'); if (b) setTheme(b.dataset.t); };
  $('#btnKeys').onclick = () => { $('#keysModal').hidden = false; };
  initBackup(); initShare();
  document.addEventListener('visibilitychange', () => { if (document.hidden && ENG) { ENG.flush(); flushTabs(); } });
  window.addEventListener('pagehide', () => { if (ENG) ENG.flush(); flushTabs(); });
  loadMeta(); loadTabs(META.cur); lAct = 's:' + G.L.act;
  editors.script.load(curTab('L').text); editors.query.load(curTab('R').text);
  setResults([], 'Chạy một truy vấn để xem kết quả ở đây.', 'mute');
  renderProjects(); renderTabs(); renderHist();
}
async function boot() {
  initUI();
  let buf;
  const b64 = window.SQLITE_WASM_B64; window.SQLITE_WASM_B64 = null;
  try { buf = await (await fetch('data:application/wasm;base64,' + b64)).arrayBuffer(); }
  catch (e) { buf = Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer; }
  SQL = await initSqlJs({ wasmBinary: buf });
  await openProject(META.cur, true);
  $('#status').textContent = 'Sẵn sàng. Dữ liệu tự lưu trong trình duyệt.'; $('#status').className = 'status ok';
  const m = /^#(sqlab|share)=(.+)$/.exec(location.hash);
  if (m && confirm(m[1] === 'share' ? 'Phát hiện code được chia sẻ trong liên kết. Mở trong database mới?' : 'Phát hiện dữ liệu chia sẻ trong liên kết. Nhập thành database mới?')) {
    try { const obj = await fromCode(m[2]); if (m[1] === 'share') await openShared(obj); else await importObj(obj, 'Từ liên kết'); toast('Đã nhập dữ liệu từ liên kết', 'ok'); }
    catch (e) { toast('Liên kết không hợp lệ: ' + e.message, 'bad'); }
    history.replaceState(null, '', location.pathname + location.search);
  }
}
boot().catch(e => { $('#status').textContent = 'Không khởi động được SQLite: ' + e.message; $('#status').className = 'status bad'; });
