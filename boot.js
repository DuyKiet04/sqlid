'use strict';
/* Nối giao diện và khởi động */
function toggleWrap() {
  const on = LS.get('sqlab_wrap', '0') !== '1';
  LS.set('sqlab_wrap', on ? '1' : '0');
  if (editors.script) editors.script.setWrap(on);
  if (editors.query) editors.query.setWrap(on);
  syncStatusBar();
}
function changeEditorFont(delta) {
  const fs = delta === 0 ? 13 : ED_FS + delta;
  setEditorMetrics(fs);
  LS.set('sqlab_edfs', String(ED_FS));
  if (editors.script) editors.script.paint();
  if (editors.query) editors.query.paint();
  syncStatusBar();
}

function isMobileView() { return window.innerWidth <= 900; }
let mobView = 'sql'; // 'sql' | 'script' | 'res'
let mobSideOpen = false;
function setMobSide(open) {
  mobSideOpen = !!open && isMobileView();
  document.body.classList.toggle('mob-side-open', mobSideOpen);
  if ($('#mobBackdrop')) $('#mobBackdrop').hidden = !mobSideOpen;
  if (mobSideOpen && $('#side')) $('#side').classList.remove('min');
  if ($('#mobNav')) {
    $$('#mobNav button[data-mob]').forEach(b => {
      const m = b.dataset.mob;
      b.classList.toggle('on', mobSideOpen ? m === 'side' : m === (mobView === 'res' ? 'res' : 'sql'));
    });
  }
  if (mobSideOpen && $('#mobStabs')) {
    const cur = LS.get('sqlab_stab', 'tables');
    $$('#mobStabs button[data-ms]').forEach(b => b.classList.toggle('on', b.dataset.ms === cur));
  }
}
function setMobView(v) {
  mobView = (v === 'script' || v === 'res') ? v : 'sql';
  document.body.classList.remove('mob-sql', 'mob-script', 'mob-res');
  document.body.classList.add('mob-' + mobView);
  if ($('#mobEdSeg')) {
    $$('#mobEdSeg button[data-med]').forEach(b => b.classList.toggle('on', b.dataset.med === mobView));
  }
  if (!mobSideOpen && $('#mobNav')) {
    $$('#mobNav button[data-mob]').forEach(b => {
      const m = b.dataset.mob;
      b.classList.toggle('on', m === (mobView === 'res' ? 'res' : 'sql'));
    });
  }
  if (mobView === 'res') {
    if ($('#bottom')) $('#bottom').classList.remove('min');
    if (typeof mapShown === 'function' && mapShown() && mapView) setTimeout(() => mapView.refresh(), 50);
  } else if (isMobileView()) {
    const ed = mobView === 'script' ? editors.script : editors.query;
    if (ed && ed.paint) setTimeout(() => ed.paint(), 30);
  }
}

function syncEditorFontForViewport() {
  if (isMobileView()) {
    if (ED_FS < 16) {
      setEditorMetrics(16);
      if (editors.script) editors.script.paint();
      if (editors.query) editors.query.paint();
    }
  } else {
    const savedFs = parseInt(LS.get('sqlab_edfs', '13'), 10);
    const want = (savedFs >= 11 && savedFs <= 20) ? savedFs : 13;
    if (ED_FS !== want) {
      setEditorMetrics(want);
      if (editors.script) editors.script.paint();
      if (editors.query) editors.query.paint();
    }
  }
}

let deferredInstallPrompt = null;
function updateNetStatusUi() {
  const el = $('#mobNetStat');
  if (!el) return;
  const offline = !navigator.onLine;
  el.textContent = offline ? 'Đang offline · Dùng dữ liệu đã lưu' : 'Sẵn sàng · Hỗ trợ cài App Offline';
  el.classList.toggle('off', offline);
}
function initMobileViewport() {
  if (!window.visualViewport) return;
  const vv = window.visualViewport;
  const sync = () => {
    if (!isMobileView()) {
      document.body.classList.remove('kb-open');
      document.documentElement.style.removeProperty('--vvh');
      return;
    }
    const kb = window.innerHeight - vv.height > 140;
    document.body.classList.toggle('kb-open', kb);
    document.documentElement.style.setProperty('--vvh', Math.round(vv.height) + 'px');
  };
  vv.addEventListener('resize', sync);
  window.addEventListener('orientationchange', () => setTimeout(sync, 250));
  sync();
}
function initPwa() {
  updateNetStatusUi();
  window.addEventListener('online', () => { updateNetStatusUi(); toast('Đã kết nối mạng trở lại', 'ok'); });
  window.addEventListener('offline', () => { updateNetStatusUi(); toast('Đang offline — SQLite & bài đã lưu vẫn dùng bình thường', 'ok'); });

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredInstallPrompt = e;
    const btn = $('#btnInstallApp');
    if (btn) btn.hidden = false;
  });
  if ($('#btnInstallApp')) {
    $('#btnInstallApp').onclick = async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      try { await deferredInstallPrompt.userChoice; } catch (_) {}
      deferredInstallPrompt = null;
      $('#btnInstallApp').hidden = true;
    };
  }

  const canSw = 'serviceWorker' in navigator &&
    (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1');
  if (canSw) {
    navigator.serviceWorker.register('sw.js?v=17').then(reg => {
      navigator.serviceWorker.addEventListener('message', ev => {
        const d = ev.data || {};
        const btn = $('#btnOfflinePack');
        if (d.type === 'OFFLINE_PROGRESS') {
          if (btn) btn.textContent = `Đang tải Offline... (${d.done}/${d.total})`;
        } else if (d.type === 'OFFLINE_DONE') {
          if (btn) {
            btn.disabled = false;
            btn.textContent = d.fail === 0 ? `✓ Đã lưu full Offline (${d.ok}/${d.total})` : `Đã lưu ${d.ok}/${d.total} gói (thử lại)`;
          }
          toast(d.fail === 0 ? `Đã lưu full Offline (${d.ok} gói bài học & bài tập)!` : `Lưu được ${d.ok}/${d.total} gói (${d.fail} lỗi mạng)`, d.fail === 0 ? 'ok' : 'bad');
        }
      });
      if ($('#btnOfflinePack')) {
        $('#btnOfflinePack').onclick = async () => {
          const worker = reg.active || navigator.serviceWorker.controller || reg.waiting || reg.installing;
          if (!worker) return toast('Service Worker đang khởi tạo, thử lại sau 2 giây...', 'bad');
          $('#btnOfflinePack').disabled = true;
          $('#btnOfflinePack').textContent = 'Đang tải Offline...';
          worker.postMessage({ type: 'CACHE_OFFLINE_PACK' });
        };
      }
    }).catch(() => {});
  } else if ($('#btnOfflinePack')) {
    $('#btnOfflinePack').onclick = () => toast('Chế độ offline cần mở qua http://localhost hoặc https:// (không hỗ trợ file://)', 'bad');
  }
}

function initUI() {
  $$('[data-ic]').forEach(el => el.insertAdjacentHTML('afterbegin', ic(el.dataset.ic)));
  setTheme(LS.get('sqlab_theme', 'vscode'));
  loadBookmarks();
  initDialogs();
  initCmdPalette();
  initCsvModal();
  if (typeof initDragDropImport === 'function') initDragDropImport();
  initTimer();
  if (typeof FX !== 'undefined') FX.init();
  if (typeof LEARN !== 'undefined') LEARN.init();

  const savedFs = parseInt(LS.get('sqlab_edfs', '13'), 10);
  if (isMobileView()) setEditorMetrics(16);
  else if (savedFs >= 11 && savedFs <= 20) setEditorMetrics(savedFs);

  editors.script = makeEditor($('#edScript'), {
    name: 'Script',
    placeholder: '-- Viết CREATE TABLE / INSERT ở đây, rồi bấm Chạy script (Ctrl+Enter)',
    onRun: () => run('Script'),
    onRunStmt: () => runCurrentStmt(editors.script)
  });
  editors.query = makeEditor($('#edQuery'), {
    name: 'Truy vấn',
    placeholder: '-- Viết truy vấn SELECT ở đây (gõ để có gợi ý bảng, cột, Ctrl+Space)',
    onRun: () => run('Query'),
    onRunStmt: () => runCurrentStmt(editors.query)
  });
  editors.script.onChange = t => { const c = curTab('L'); if (c) { c.text = t; saveTabs(); } };
  editors.query.onChange = t => { const c = curTab('R'); if (c) { c.text = t; saveTabs(); } };
  editors.script.onSave = () => saveTabFile('L'); editors.query.onSave = () => saveTabFile('R');
  editors.script.onStatus = editors.query.onStatus = syncStatusBar;
  editors.script.onDiags = editors.query.onDiags = renderProblems;
  editors.script.onDebugCte = editors.query.onDebugCte = (sql, nm) => runDebugSql(sql, nm);

  const wrapOn = LS.get('sqlab_wrap', '0') === '1';
  if (wrapOn) { editors.script.setWrap(true); editors.query.setWrap(true); }

  grids.res = makeGrid($('#resGrid'), { onView: openCellView, onRecord: openRecord, onInsert: openInsertModal });
  grids.data = makeGrid($('#dGrid'), { onView: openCellView, onRecord: openRecord, onInsert: openInsertModal });
  mapBox = document.createElement('div'); mapBox.className = 'mapbox'; $('#bMap').appendChild(mapBox); mapView = makeMap(mapBox);
  chartView = makeChart($('#bChart'));
  erdView = makeErd($('#bErd'));

  const root = document.documentElement.style, lw = LS.get('sqlab_lw', ''), bh = LS.get('sqlab_bh', ''), mw = LS.get('sqlab_mw', ''), sw = LS.get('sqlab_sw', '');
  if (lw) root.setProperty('--lw', lw + 'px'); if (bh) root.setProperty('--bh', bh + 'px'); if (mw) root.setProperty('--mw', mw + 'px'); if (sw) root.setProperty('--sw', sw + 'px');
  const refreshMap = () => { if (mapShown()) mapView.refresh(); };
  drag($('#sres'), e => { const v = clamp(e.clientX - 46, 180, 520); root.setProperty('--sw', v + 'px'); LS.set('sqlab_sw', Math.round(v)); }, refreshMap);
  drag($('#vres'), e => { const r = $('#top2').getBoundingClientRect(), v = clamp(e.clientX - r.left, 240, r.width - 280); root.setProperty('--lw', v + 'px'); LS.set('sqlab_lw', Math.round(v)); });
  drag($('#hres'), e => { if ($('#bottom').classList.contains('min')) setBottomMin(false); const r = $('.work').getBoundingClientRect(), v = clamp(r.bottom - e.clientY, 90, r.height - 200); root.setProperty('--bh', v + 'px'); LS.set('sqlab_bh', Math.round(v)); }, refreshMap);
  const mapDrag = host => e => { const r = host.getBoundingClientRect(), v = clamp(r.right - e.clientX, 220, r.width - 260); root.setProperty('--mw', v + 'px'); LS.set('sqlab_mw', Math.round(v)); };
  drag($('#vres2'), mapDrag($('#top2')), refreshMap); drag($('#vres3'), mapDrag($('.bcols')), refreshMap);

  $('#atomic').checked = LS.get('sqlab_atomic', '1') === '1';
  $('#atomic').onchange = e => { LS.set('sqlab_atomic', e.target.checked ? '1' : '0'); syncStatusBar(); };
  $('#runScript').onclick = () => { run('Script'); if (isMobileView()) { setMobSide(false); setMobView('res'); } };
  $('#runQuery').onclick = () => { run('Query'); if (isMobileView()) { setMobSide(false); setMobView('res'); } };
  $('#explainQ').onclick = () => { explainRun(); if (isMobileView()) { setMobSide(false); setMobView('res'); } };
  if ($('#stopQuery')) $('#stopQuery').onclick = () => typeof cancelRunningQuery === 'function' && cancelRunningQuery();
  if ($('#btnPlan')) $('#btnPlan').onclick = () => { if (typeof EXPLAIN_VIZ !== 'undefined') EXPLAIN_VIZ.runExplainForSql(editors.query.stmtAtCursor() || editors.query.sql()); if (isMobileView()) { setMobSide(false); setMobView('res'); } };
  if ($('#btnCteDbg')) $('#btnCteDbg').onclick = () => { editors.query.debugCte(); if (isMobileView()) { setMobSide(false); setMobView('res'); } };
  $('#runStmtL').onclick = () => { runCurrentStmt(editors.script); if (isMobileView()) { setMobSide(false); setMobView('res'); } };
  $('#runStmtR').onclick = () => { runCurrentStmt(editors.query); if (isMobileView()) { setMobSide(false); setMobView('res'); } };
  $('#fmtL').onclick = () => editors.script.format(); $('#fmtR').onclick = () => editors.query.format();
  $('#findL').onclick = () => editors.script.openFind(false);
  $('#findR').onclick = () => editors.query.openFind(false);
  $('#starL').onclick = () => addBookmark('Script');
  $('#starR').onclick = () => addBookmark('Query');
  $('#btnSample').onclick = () => { $('#sampleModal').hidden = false; };
  if ($('#btnLearn')) $('#btnLearn').onclick = () => typeof LEARN !== 'undefined' && LEARN.open();
  if ($('#btnPractice')) $('#btnPractice').onclick = () => typeof PRACTICE !== 'undefined' && PRACTICE.open();
  $('#btnEx').onclick = () => typeof EX !== 'undefined' && EX.toggleFloat();
  $('#sampleModal').onclick = e => { const b = e.target.closest('button[data-sample]'); if (b) { $('#sampleModal').hidden = true; loadSampleDataset(b.dataset.sample); } };
  $('#btnCsv').onclick = openCsvModal;
  $('#insOk').onclick = submitInsertRow;
  $('#vDel').onclick = () => viewDelCtx && deleteRecordRow(viewDelCtx.cols, viewDelCtx.row, viewDelCtx.editCtx);

  curLayout = LS.get('sqlab_layout', 'std');
  $('#layouts').onclick = e => { const b = e.target.closest('button[data-lay]'); if (!b) return; if ((b.dataset.lay === 'split' || b.dataset.lay === 'codemap') && !(wasmReady() && ENG.gis)) toast('Bố cục có bản đồ cần database PostgreSQL + PostGIS (bấm + để tạo)', 'bad'); setLayout(b.dataset.lay); };

  setMin(LS.get('sqlab_min', '0') === '1'); setSideTab(LS.get('sqlab_stab', 'tables'));
  if (LS.get('sqlab_bmin', '0') === '1') setBottomMin(true);
  if (typeof EX !== 'undefined') EX.init();
  $('#sToggle').onclick = () => { if (isMobileView()) setMobSide(false); else setMin(!$('#side').classList.contains('min')); };
  if ($('#mobBackdrop')) $('#mobBackdrop').onclick = () => setMobSide(false);
  if ($('#mobNav')) $('#mobNav').onclick = e => {
    const b = e.target.closest('button[data-mob]'); if (!b) return;
    const m = b.dataset.mob;
    if (m === 'side') setMobSide(!mobSideOpen);
    else if (m === 'sql') { setMobSide(false); setMobView(mobView === 'script' ? 'script' : 'sql'); }
    else if (m === 'res') { setMobSide(false); setMobView('res'); }
    else if (m === 'practice') { setMobSide(false); if (typeof PRACTICE !== 'undefined') PRACTICE.open(); }
    else if (m === 'learn') { setMobSide(false); if (typeof LEARN !== 'undefined') LEARN.open(); }
  };
  if ($('#mobEdSeg')) $('#mobEdSeg').onclick = e => {
    const b = e.target.closest('button[data-med]'); if (!b) return;
    setMobView(b.dataset.med);
  };
  if ($('#mobStabs')) $('#mobStabs').onclick = e => {
    const b = e.target.closest('button[data-ms]'); if (!b) return;
    const t = b.dataset.ms;
    setSideTab(t);
    $$('#mobStabs button[data-ms]').forEach(x => x.classList.toggle('on', x === b));
  };
  window.addEventListener('resize', () => {
    if (!isMobileView() && mobSideOpen) setMobSide(false);
    syncEditorFontForViewport();
  });
  setMobView('sql');
  initMobileViewport();
  initPwa();
  $('#sTabs').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const min = $('#side').classList.contains('min'), cur = LS.get('sqlab_stab', 'tables');
    if (!min && cur === b.dataset.s) setMin(true);
    else { setMin(false); setSideTab(b.dataset.s); }
  };

  $('#cmdTrigger').onclick = () => openCmdPalette();
  $('#actCmd').onclick = () => openCmdPalette();
  $('#actPanel').onclick = toggleBottomPanel;
  $('#bToggle').onclick = toggleBottomPanel;
  $('#bMax').onclick = toggleBottomMax;

  $('#sbDb').onclick = () => { $('#projSel').focus(); openCmdPalette('database '); };
  $('#sbDb').oncontextmenu = e => { e.preventDefault(); openDbContextMenu(e.clientX, e.clientY); };
  $('#sbSafe').onclick = () => { $('#atomic').checked = !$('#atomic').checked; $('#atomic').dispatchEvent(new Event('change')); };
  $('#sbProbs').onclick = () => showBottom('prob');
  $('#sbPos').onclick = () => openCmdPalette(':');
  $('#sbWrap').onclick = toggleWrap;
  $('#sbFont').onclick = () => changeEditorFont(0);
  if ($('#sbEco')) $('#sbEco').onclick = () => typeof FX !== 'undefined' && FX.toggleEco();
  if ($('#sbRam')) $('#sbRam').onclick = () => typeof recycleEngine === 'function' && recycleEngine();

  document.addEventListener('keydown', e => {
    const mod = e.ctrlKey || e.metaKey;
    if ((mod && e.shiftKey && e.code === 'KeyP') || e.key === 'F1') { e.preventDefault(); openCmdPalette(); return; }
    if (e.key === 'F2') { e.preventDefault(); if (typeof LEARN !== 'undefined') { if ($('#learnModal').hidden) LEARN.open(); else LEARN.close(); } return; }
    if (e.key === 'F3') { e.preventDefault(); if (typeof PRACTICE !== 'undefined') { if ($('#practiceModal').hidden) PRACTICE.open(); else PRACTICE.close(); } return; }
    if (mod && !e.shiftKey && e.code === 'KeyB') { e.preventDefault(); setMin(!$('#side').classList.contains('min')); return; }
    if (mod && !e.shiftKey && e.code === 'KeyJ') { e.preventDefault(); toggleBottomPanel(); return; }
    if (e.altKey && !mod && e.code === 'KeyZ') { e.preventDefault(); toggleWrap(); return; }
    if (e.altKey && !mod && e.code === 'KeyQ') { e.preventDefault(); if (typeof EX !== 'undefined') EX.toggleFloat(); return; }
    if (mod && (e.key === '=' || e.key === '+')) { e.preventDefault(); changeEditorFont(1); return; }
    if (mod && e.key === '-') { e.preventDefault(); changeEditorFont(-1); return; }
    if (mod && e.key === '0') { e.preventDefault(); changeEditorFont(0); return; }
    if (e.key === 'Escape') {
      if ($('#dlgModal') && !$('#dlgModal').hidden) { closeDlg($('#dlgInpWrap').hidden ? false : null); return; }
      if ($('#cmdModal') && !$('#cmdModal').hidden) { $('#cmdModal').hidden = true; return; }
      const subModals = $$('.modal:not(.busy):not(.app-full)').filter(m => !m.hidden);
      if (subModals.length) { subModals.forEach(m => { m.hidden = true; }); return; }
      if (!$('#ctx').hidden || !$('#themePop').hidden || !$('#fxPop').hidden || ($('#dataPop') && !$('#dataPop').hidden)) {
        $('#ctx').hidden = true; $('#themePop').hidden = true; $('#fxPop').hidden = true;
        if ($('#dataPop')) $('#dataPop').hidden = true;
        return;
      }
      if (mobSideOpen) { setMobSide(false); return; }
      if (typeof LEARN !== 'undefined' && $('#learnModal') && !$('#learnModal').hidden) { LEARN.close(); return; }
      if (typeof PRACTICE !== 'undefined' && $('#practiceModal') && !$('#practiceModal').hidden) { PRACTICE.close(); return; }
    }
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('#ctx')) $('#ctx').hidden = true;
    if (!e.target.closest('#themePop') && !e.target.closest('#btnTheme')) $('#themePop').hidden = true;
    if (!e.target.closest('#fxPop') && !e.target.closest('#btnFx') && !e.target.closest('#sbFx')) $('#fxPop').hidden = true;
    if ($('#dataPop') && !e.target.closest('#dataPop') && !e.target.closest('#btnDataMenu')) $('#dataPop').hidden = true;
  });
  $$('.modal').forEach(m => m.addEventListener('mousedown', e => { if (e.target === m && !m.classList.contains('busy') && m.id !== 'dlgModal' && m.id !== 'cmdModal') m.hidden = true; }));
  $$('.mclose').forEach(b => { b.onclick = () => { b.closest('.modal').hidden = true; }; });

  $('#treeBody').onclick = e => {
    onTreeClick(e);
    if (isMobileView()) {
      const act = e.target.closest('[data-a]');
      if (act && act.dataset.a === 'data') { setMobSide(false); setMobView('script'); }
      else if (act && (act.dataset.a === 'sel' || act.dataset.a === 'ins')) { setMobSide(false); setMobView('sql'); }
    }
  }; $('#treeBody').oncontextmenu = onTreeContext;
  $('#treeBody').ondblclick = e => { const r = e.target.closest('.tbrow'), l = e.target.closest('.leaf[data-a="fn"]'); if (r && !e.target.closest('button')) { const tb = r.closest('.tb'); openInspector(tb.dataset.t, tb.dataset.s); } else if (l) (lastEd || editors.query).insert(l.dataset.v + '('); };
  $('#tFilter').oninput = renderTree; $('#hFilter').oninput = renderHist; $('#rFilter').oninput = renderRef;
  $('#btnRefresh').onclick = () => wasmReady() && refreshSchema();
  $('#histBody').onclick = onHistClick; $('#histBody').oncontextmenu = onHistContext; $('#refBody').onclick = onRefClick;
  $('#hMode').onclick = e => {
    const b = e.target.closest('button[data-hm]'); if (!b) return;
    histMode = b.dataset.hm;
    $$('#hMode button').forEach(x => x.classList.toggle('on', x === b));
    $('#hFilter').placeholder = histMode === 'bm' ? 'Tìm trong mẫu đã lưu...' : 'Tìm trong lịch sử...';
    renderHist();
  };
  $('#hClear').onclick = async () => { if (HIST.length && (await askConfirm('Xóa toàn bộ lịch sử của database này?', { title: 'Xóa lịch sử', okText: 'Xóa', danger: true }))) { HIST = []; renderHist(); persistHist(); } };

  $('#lTabs').onclick = e => { const x = e.target.closest('[data-x]'); if (x) { closeTab('L', x.dataset.x); e.stopPropagation(); return; } if (e.target.closest('[data-add]')) return addTab('L'); const b = e.target.closest('[data-l]'); if (b) switchTab('L', b.dataset.l); };
  $('#rTabs').onclick = e => { const x = e.target.closest('[data-x]'); if (x) { closeTab('R', x.dataset.x); e.stopPropagation(); return; } if (e.target.closest('[data-add]')) return addTab('R'); const b = e.target.closest('[data-l]'); if (b) switchTab('R', b.dataset.l); };
  $('#lTabs').onauxclick = e => { if (e.button === 1) { const b = e.target.closest('[data-l]'); if (b) { e.preventDefault(); closeTab('L', b.dataset.l); } } };
  $('#rTabs').onauxclick = e => { if (e.button === 1) { const b = e.target.closest('[data-l]'); if (b) { e.preventDefault(); closeTab('R', b.dataset.l); } } };
  $('#lTabs').ondblclick = e => { const b = e.target.closest('[data-l^="s:"]'); if (b) renameTab('L', b.dataset.l.slice(2), b); };
  $('#rTabs').ondblclick = e => { const b = e.target.closest('[data-l^="s:"]'); if (b) renameTab('R', b.dataset.l.slice(2), b); };
  $('#lTabs').oncontextmenu = e => { const b = e.target.closest('[data-l]'); if (b) { e.preventDefault(); openTabContextMenu('L', b, e.clientX, e.clientY); } };
  $('#rTabs').oncontextmenu = e => { const b = e.target.closest('[data-l]'); if (b) { e.preventDefault(); openTabContextMenu('R', b, e.clientX, e.clientY); } };
  $('#bTabs').onclick = e => { const b = e.target.closest('[data-b]'); if (b) showBottom(b.dataset.b); };
  $('#bProb').onclick = e => {
    const it = e.target.closest('.probi'); if (!it || !$('#bProb')._items) return;
    const x = $('#bProb')._items[+it.dataset.i]; if (!x) return;
    if (x.ed === 'script' && !lAct.startsWith('s:')) switchTab('L', 's:' + G.L.act);
    editors[x.ed].jumpTo(x.d.from, x.d.to);
  };
  $('#resChips').onclick = e => {
    const un = e.target.closest('[data-unpin]'); if (un) { e.stopPropagation(); unpinResult(+un.dataset.unpin); return; }
    if (e.target.closest('[data-pin]')) { pinCurrentResult(); return; }
    if (e.target.closest('[data-diffpin]')) { if (typeof DE_STUDIO !== 'undefined') DE_STUDIO.diffAgainstPin(PINNED.length - 1); return; }
    const b = e.target.closest('[data-i]'); if (b) { resIdx = +b.dataset.i; paintResult(); }
  };

  const defSch = () => ENG.kind === 'pg' ? 'public' : 'main';
  $('#dReload').onclick = refreshSchema;
  $('#dSelect').onclick = () => selectFrom(lAct.slice(2), defSch());
  $('#dInspect').onclick = () => openInspector(lAct.slice(2), defSch());
  $('#dMap').onclick = () => { if (!lastData) return; setResults([lastData], '', '', null); showBottom('map'); if (isMobileView()) setMobView('res'); };
  $('#dDrop').onclick = async () => {
    const m = schema.find(x => x.name === lAct.slice(2)); if (!m) return;
    if (!(await askConfirm(`Xóa ${m.type === 'view' ? 'view' : 'bảng'} "${m.name}" và toàn bộ dữ liệu?`, { title: 'Xóa dữ liệu', okText: 'Xóa', danger: true }))) return;
    try { await ENG.drop(m.name, m.type); log('Script', 'DROP ' + m.name, true, 'Đã xóa ' + m.name, 0); ENG.markDirty(); } catch (e) { toast(e.message, 'bad'); }
    await refreshSchema();
  };
  $('#iTabs').onclick = e => { const b = e.target.closest('button[data-i]'); if (b) { inspTab = b.dataset.i; renderInsp(); } };
  $('#iData').onclick = () => { $('#inspModal').hidden = true; viewData(inspData.name, inspData.schema); };
  $('#iSel').onclick = () => { $('#inspModal').hidden = true; selectFrom(inspData.name, inspData.schema); };
  $('#iCopy').onclick = async () => toast(await copyText(inspData.ddl) ? 'Đã copy DDL' : 'Không copy được', 'ok');
  $('#vCopy').onclick = async () => toast(await copyText(viewText) ? 'Đã copy' : 'Không copy được', 'ok');

  $('#projSel').onchange = e => openProject(e.target.value);
  if ($('.proj')) $('.proj').oncontextmenu = e => { e.preventDefault(); openDbContextMenu(e.clientX, e.clientY); };
  $('#pNew').onclick = openNewModal; $('#pRen').onclick = renameProject; $('#pDel').onclick = deleteProject;
  $('#npOk').onclick = createFromModal; $('#npCancel').onclick = () => { $('#newModal').hidden = true; };
  $('#npName').onkeydown = e => { if (e.key === 'Enter') createFromModal(); };
  $('#npEngine').onchange = () => { $('#npNote').textContent = ENG_NOTES[$('#npEngine').value] || ''; };
  $('#ceOk').onclick = changeEngineFromModal; $('#ceCancel').onclick = () => { $('#engModal').hidden = true; };
  $('#ceEngine').onchange = () => { $('#ceNote').textContent = ENG_NOTES[$('#ceEngine').value] || ''; };
  if ($('#btnDataMenu') && $('#dataPop')) {
    $('#btnDataMenu').onclick = e => {
      e.stopPropagation();
      $('#themePop').hidden = true; $('#fxPop').hidden = true;
      $('#dataPop').hidden = !$('#dataPop').hidden;
    };
    $('#dataPop').addEventListener('click', e => {
      if (e.target.closest('button')) $('#dataPop').hidden = true;
    });
  }
  $('#btnFx').onclick = e => { e.stopPropagation(); $('#themePop').hidden = true; if ($('#dataPop')) $('#dataPop').hidden = true; $('#fxPop').hidden = !$('#fxPop').hidden; };
  $('#sbFx').onclick = e => { e.stopPropagation(); $('#themePop').hidden = true; if ($('#dataPop')) $('#dataPop').hidden = true; $('#fxPop').hidden = !$('#fxPop').hidden; };
  $('#btnTheme').onclick = e => { e.stopPropagation(); $('#fxPop').hidden = true; if ($('#dataPop')) $('#dataPop').hidden = true; $('#themePop').hidden = !$('#themePop').hidden; };
  $('#themePop').onclick = e => {
    if (e.target.closest('.tp-close')) { $('#themePop').hidden = true; return; }
    const b = e.target.closest('button[data-t]');
    if (b) { setTheme(b.dataset.t); if (isMobileView()) $('#themePop').hidden = true; }
  };
  $('#btnKeys').onclick = () => { $('#keysModal').hidden = false; };
  initBackup(); initShare();
  document.addEventListener('visibilitychange', () => { if (document.hidden && ENG) { ENG.flush(); flushTabs(); } });
  window.addEventListener('pagehide', () => { if (ENG) ENG.flush(); flushTabs(); });
  loadMeta(); loadTabs(META.cur); lAct = 's:' + G.L.act;
  editors.script.load(curTab('L').text); editors.query.load(curTab('R').text);
  setResults([], 'Chạy một truy vấn để xem kết quả ở đây.', 'mute');
  renderProjects(); renderTabs(); renderHist(); renderProblems(); syncStatusBar();
}
async function boot() {
  if (typeof hydrateWsKv === 'function') await hydrateWsKv();
  initUI();
  let buf;
  const b64 = window.SQLITE_WASM_B64; window.SQLITE_WASM_B64 = null;
  try { buf = await (await fetch('data:application/wasm;base64,' + b64)).arrayBuffer(); }
  catch (e) { buf = Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer; }
  SQL = await initSqlJs({ wasmBinary: buf });
  await openProject(META.cur, true);
  $('#status').textContent = 'Sẵn sàng · Tự lưu trong trình duyệt'; $('#status').className = 'sb-item sb-status ok';
  const m = /^#(sqlab|share)=(.+)$/.exec(location.hash);
  if (m && (await askConfirm(m[1] === 'share' ? 'Phát hiện code được chia sẻ trong liên kết. Mở trong database mới?' : 'Phát hiện dữ liệu chia sẻ trong liên kết. Nhập thành database mới?', { title: 'Nhập từ liên kết', okText: 'Mở' }))) {
    try { const obj = await fromCode(m[2]); if (m[1] === 'share') await openShared(obj); else await importObj(obj, 'Từ liên kết'); toast('Đã nhập dữ liệu từ liên kết', 'ok'); }
    catch (e) { toast('Liên kết không hợp lệ: ' + e.message, 'bad'); }
    history.replaceState(null, '', location.pathname + location.search);
  }
}
boot().catch(e => { $('#status').textContent = 'Không khởi động được SQLite: ' + e.message; $('#status').className = 'sb-item sb-status bad'; });
