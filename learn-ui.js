'use strict';
/* Giáo trình PostgreSQL & PostGIS kiểu W3Schools + Embedded Live SQL Editor (Full-screen, lazy-load) */

const LEARN = (() => {
  const PROG_KEY = 'sqlab_learn_done_v1';
  const QUIZ_OK_KEY = 'sqlab_ws_quiz_ok_v1';
  const TRACK_META = [
    { id: 'pg', name: 'PostgreSQL', engine: 'pg', sample: 'pg_roadmap', badge: 'Full' },
    { id: 'pgis', name: 'PostGIS', engine: 'pgis', sample: 'gis_roadmap', badge: 'Full' }
  ];

  let doneSet = (() => {
    try { return new Set(JSON.parse((typeof wsGet === 'function' ? wsGet : LS.get)(PROG_KEY, '[]')) || []); }
    catch (_) { return new Set(); }
  })();
  let quizOkSet = (() => {
    try { return new Set(JSON.parse((typeof wsGet === 'function' ? wsGet : LS.get)(QUIZ_OK_KEY, '[]')) || []); }
    catch (_) { return new Set(); }
  })();

  let curTrackId = 'pg';
  let curLessonId = null; // null => Home Overview page
  let curLessonByTrack = { pg: null, pgis: null };
  let labDrafts = {};     // { [lessonId]: sql }
  let labEditor = null;
  let labBusy = false;
  let lastAutoTrack = null;
  let searchQ = '';
  let lvlFilter = 'ALL'; // 'ALL' | 'Cơ bản' | 'Trung cấp' | 'Nâng cao'
  let sideCollapsed = false;
  let mobSideOpen = false;
  let openChaps = new Set();
  const loadedScripts = new Map();
  const isMobile = () => window.innerWidth <= 900;
  function syncMobDrawer() {
    const side = $('#lrSide'), bd = $('#lrBackdrop');
    if (side) {
      side.classList.toggle('mob-open', mobSideOpen && isMobile());
      if (mobSideOpen && isMobile()) side.classList.remove('min');
    }
    if (bd) bd.hidden = !(mobSideOpen && isMobile());
  }

  const saveProg = () => { (typeof wsSet === 'function' ? wsSet : LS.set)(PROG_KEY, JSON.stringify([...doneSet])); };
  const saveQuizOk = () => { (typeof wsSet === 'function' ? wsSet : LS.set)(QUIZ_OK_KEY, JSON.stringify([...quizOkSet])); };

  function destroyLabEditor() {
    if (labEditor) {
      try {
        if (curLessonId && labEditor.ta) labDrafts[curLessonId] = labEditor.ta.value;
        if (labEditor.destroy) labEditor.destroy();
      } catch (_) {}
      labEditor = null;
    }
  }

  function loadScriptOnce(src) {
    if (loadedScripts.has(src)) return loadedScripts.get(src);
    const p = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src + '?v=18';
      s.onload = () => res();
      s.onerror = () => { loadedScripts.delete(src); rej(new Error('Không tải được ' + src)); };
      document.head.appendChild(s);
    });
    loadedScripts.set(src, p);
    return p;
  }

  async function ensureTrackLoaded(tid) {
    window.TEXTBOOK_TRACKS = window.TEXTBOOK_TRACKS || {};
    if (tid === 'pg') {
      if (window.TEXTBOOK_TRACKS['pg']) return window.TEXTBOOK_TRACKS['pg'];
      await Promise.all([
        loadScriptOnce('learn-pg-01.js'),
        loadScriptOnce('learn-pg-02.js'),
        loadScriptOnce('learn-pg-03.js')
      ]);
      const groups = [
        ...(window.TEXTBOOK_TRACKS['pg_part1'] || []),
        ...(window.TEXTBOOK_TRACKS['pg_part2'] || []),
        ...(window.TEXTBOOK_TRACKS['pg_part3'] || [])
      ];
      const tr = {
        id: 'pg', name: 'PostgreSQL', engine: 'pg', sample: 'pg_roadmap',
        desc: 'Giáo trình PostgreSQL đầy đủ từ con số 0 đến Data Engineer & Production (kiểu W3Schools): lý thuyết rõ ràng, ví dụ có sẵn kết quả mẫu, trình soạn thảo SQL chạy ngay dưới mỗi bài học và liên kết thẳng tới 1.100 bài tập Lộ trình.',
        groups
      };
      window.TEXTBOOK_TRACKS['pg'] = tr;
      return tr;
    }
    if (window.TEXTBOOK_TRACKS['pgis']) return window.TEXTBOOK_TRACKS['pgis'];
    await Promise.all([
      loadScriptOnce('learn-pgis-01.js'),
      loadScriptOnce('learn-pgis-02.js')
    ]);
    const groups = [
      ...(window.TEXTBOOK_TRACKS['pgis_part1'] || []),
      ...(window.TEXTBOOK_TRACKS['pgis_part2'] || [])
    ];
    const tr = {
      id: 'pgis', name: 'PostGIS', engine: 'pgis', sample: 'gis_roadmap',
      desc: 'Giáo trình PostGIS đầy đủ A–Z (kiểu W3Schools): từ khái niệm GIS, CRS/SRID, đo đạc chuẩn mét, chồng lớp Overlay, Clustering, Topology QA, GiST Index, 3D/LRS, Python/QGIS/GDAL, WebGIS MVT cho tới Geospatial ETL Production.',
      groups
    };
    window.TEXTBOOK_TRACKS['pgis'] = tr;
    return tr;
  }

  const getTrack = id => (window.TEXTBOOK_TRACKS && window.TEXTBOOK_TRACKS[id]) || null;
  const flatLessons = tr => (tr && tr.groups || []).flatMap(g => (g.lessons || []).map(l => ({ ...l, groupName: g.name, groupId: g.id, groupSummary: g.summary, groupLevelRef: g.levelRef })));
  const normLvl = l => l === 'Data Engineer' ? 'Nâng cao' : (l || 'Cơ bản');

  function fmtProse(text) {
    return esc(text || '')
      .replace(/`([^`]+)`/g, '<code class="lr-inl">$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  }

  function activeEngineTrackId() {
    if (typeof ENG !== 'undefined' && ENG && ENG.kind === 'pg' && ENG.gis) return 'pgis';
    return 'pg';
  }

  function findLessonById(id) {
    for (const tid of ['pg', 'pgis']) {
      const tr = getTrack(tid);
      if (!tr) continue;
      for (const g of tr.groups || []) {
        const l = (g.lessons || []).find(x => x.id === id);
        if (l) return { track: tr, group: g, lesson: l };
      }
    }
    return null;
  }

  function filteredGroups(tr) {
    if (!tr) return [];
    const q = searchQ.trim().toLowerCase();
    return (tr.groups || []).map(g => {
      const lessons = (g.lessons || []).filter(l => {
        if (lvlFilter !== 'ALL' && normLvl(l.lvl) !== lvlFilter) return false;
        if (!q) return true;
        const secText = (l.sections || []).map(s => [s.heading, Array.isArray(s.text) ? s.text.join(' ') : s.text, ...(s.bullets || []), s.example?.sql, s.note?.text].join(' ')).join(' ');
        const hay = [l.title, g.name, l.intro, l.when, l.syntax, ...(l.explain || []), secText].join(' ').toLowerCase();
        return hay.includes(q);
      });
      return { ...g, lessons };
    }).filter(g => g.lessons.length);
  }

  function firstExampleOf(cur) {
    if (cur.sections) {
      for (const s of cur.sections) { if (s.example && s.example.sql) return s.example; }
    }
    if (cur.examples && cur.examples.length) return cur.examples[0];
    return null;
  }

  function defaultLabSql(cur) {
    if (cur.practice && cur.practice.starter) return cur.practice.starter;
    const ex = firstExampleOf(cur);
    if (ex && ex.sql) return ex.sql;
    return cur.syntax || '-- Viết câu lệnh PostgreSQL của bạn tại đây...\nSELECT version();';
  }

  function renderTabs() {
    const el = $('#lrTracks'); if (!el) return;
    el.innerHTML = `<div class="ws-trkseg" role="group" aria-label="Chọn giáo trình">` +
      TRACK_META.map(t => {
        const on = t.id === curTrackId;
        const dot = activeEngineTrackId() === t.id ? '<span class="lr-dot-on" title="Engine đang mở"></span>' : '';
        return `<button type="button" class="ws-trk${on ? ' on' : ''}${t.id === 'pgis' ? ' gis' : ''}" data-trk="${t.id}">${dot}<b>${esc(t.name)}</b></button>`;
      }).join('') + `</div>`;
    const smpBtn = $('#lrSampleTop');
    if (smpBtn) {
      const isGis = curTrackId === 'pgis';
      smpBtn.innerHTML = ic('spark') + '<span class="lr-smp-txt">' + (isGis ? 'Nạp gis_roadmap' : 'Nạp pg_roadmap') + '</span>';
      smpBtn.title = isGis ? 'Nạp bộ dữ liệu chuẩn 7 bảng PostGIS (gis_roadmap)' : 'Nạp bộ dữ liệu chuẩn 12 bảng PostgreSQL (pg_roadmap)';
      smpBtn.setAttribute('aria-label', isGis ? 'Nạp gis_roadmap' : 'Nạp pg_roadmap');
    }
  }

  function renderNav() {
    const tr = getTrack(curTrackId), nav = $('#lrNav'); if (!nav || !tr) return;
    const all = flatLessons(tr);
    const doneAll = all.filter(l => doneSet.has(l.id)).length;
    const pct = all.length ? Math.round((doneAll / all.length) * 100) : 0;
    const groups = filteredGroups(tr);
    const searching = !!searchQ.trim() || lvlFilter !== 'ALL';

    if (curLessonId !== null && !searching) {
      const owner = (tr.groups || []).find(g => (g.lessons || []).some(l => l.id === curLessonId));
      if (owner) openChaps.add(owner.id);
    }

    let h = `<div class="lr-pbox">
        <div class="lr-pmeta"><span>Tiến độ ${esc(tr.name)}</span><b>${doneAll}/${all.length} (${pct}%)</b></div>
        <div class="lr-pbar"><i style="width:${pct}%"></i></div>
      </div>
      <button type="button" class="ws-homebtn${curLessonId === null ? ' on' : ''}" data-home="1">🏠 Tổng quan ${esc(tr.name)}</button>`;

    if (!groups.length) {
      nav.innerHTML = h + '<p class="empty">Không tìm thấy bài phù hợp từ khóa/mức độ.</p>';
      return;
    }
    groups.forEach((g, gi) => {
      const gDone = g.lessons.filter(l => doneSet.has(l.id)).length;
      const isOpen = searching || openChaps.has(g.id) || (gi === 0 && openChaps.size === 0);
      h += `<details class="ws-chap" data-chap="${esc(g.id)}"${isOpen ? ' open' : ''}>
        <summary><span class="ws-chapt">${esc(g.name)}</span><b>${gDone}/${g.lessons.length}</b></summary>
        <div class="ws-chaplist">`;
      g.lessons.forEach(l => {
        const done = doneSet.has(l.id), act = l.id === curLessonId;
        h += `<button type="button" class="ws-item${act ? ' on' : ''}${done ? ' done' : ''}" data-les="${esc(l.id)}">
          <span class="lr-chk">${done ? ic('check') : ''}</span>
          <span class="lr-itxt">${esc(l.title)}</span>
        </button>`;
      });
      h += `</div></details>`;
    });
    nav.innerHTML = h;
    nav.querySelectorAll('details.ws-chap').forEach(d => {
      d.ontoggle = () => {
        if (d.open) openChaps.add(d.dataset.chap);
        else openChaps.delete(d.dataset.chap);
      };
    });
  }

  function renderTableSimple(cols, rows) {
    if (!cols || !cols.length) return '';
    return `<div class="ws-tblwrap"><table class="ws-tbl"><thead><tr><th>#</th>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>` +
      (rows || []).map((r, i) => `<tr><td class="rn">${i + 1}</td>${r.map(v => v === null || v === undefined ? '<td class="nl">NULL</td>' : `<td>${esc(String(v))}</td>`).join('')}</tr>`).join('') +
      `</tbody></table></div>`;
  }

  function renderOverview(tr) {
    destroyLabEditor();
    const body = $('#lrBody'); if (!body || !tr) return;
    const all = flatLessons(tr);
    const doneAll = all.filter(l => doneSet.has(l.id)).length;
    const pct = all.length ? Math.round((doneAll / all.length) * 100) : 0;
    const nextUnread = all.find(l => !doneSet.has(l.id)) || all[0];
    const isPg = tr.id === 'pg';

    const cards = (tr.groups || []).map(g => {
      const gDone = (g.lessons || []).filter(l => doneSet.has(l.id)).length;
      const gPct = g.lessons.length ? Math.round((gDone / g.lessons.length) * 100) : 0;
      const lvBadge = g.levelRef ? `<span class="ws-lvchip">Level ${g.levelRef}</span>` : '';
      return `<button type="button" class="ws-ccard" data-first="${esc(g.lessons[0]?.id || '')}">
        <div class="ws-ccard-h"><b>${esc(g.name)}</b>${lvBadge}</div>
        ${g.summary ? `<p>${esc(g.summary)}</p>` : ''}
        <div class="ws-ccard-f"><span>${gDone}/${g.lessons.length} bài</span><div class="lr-pbar"><i style="width:${gPct}%"></i></div></div>
      </button>`;
    }).join('');

    body.innerHTML = `<div class="ws-wrap"><article class="ws-article ws-overview">
      <div class="ws-hero">
        <span class="ws-kicker">${isPg ? 'GIÁO TRÌNH POSTGRESQL ĐẦY ĐỦ A–Z (W3SCHOOLS PRO)' : 'GIÁO TRÌNH POSTGIS ĐẦY ĐỦ A–Z (W3SCHOOLS PRO)'}</span>
        <h1>${esc(tr.name)} Tutorial</h1>
        <p class="ws-intro">${esc(tr.desc || '')}</p>
        <div class="ws-cta-row">
          ${nextUnread ? `<button type="button" class="ws-btn-green" id="wsStartBtn">${doneAll ? 'Học tiếp: ' + esc(nextUnread.title) : 'Bắt đầu học từ Bài 1'} »</button>` : ''}
          <button type="button" class="ws-btn-outline" id="wsOpenRoad">🏋️ Luyện 1.100 bài ${isPg ? 'PostgreSQL' : 'PostGIS'} »</button>
          <button type="button" class="ws-btn-outline" id="wsLoadSample">⚡ Nạp bộ dữ liệu ${isPg ? 'pg_roadmap' : 'gis_roadmap'}</button>
        </div>
        <div class="ws-ovstats">
          <div><b>${tr.groups.length}</b><span>Chương</span></div>
          <div><b>${all.length}</b><span>Bài học</span></div>
          <div><b>${doneAll}/${all.length}</b><span>Đã học (${pct}%)</span></div>
          <div><b>1.100</b><span>Bài tập Lộ trình</span></div>
        </div>
      </div>
      <h2 class="ws-h2">Mục lục ${tr.groups.length} chương học</h2>
      <div class="ws-cgrid">${cards}</div>
    </article></div>`;
    body.scrollTop = 0;

    if ($('#wsStartBtn', body) && nextUnread) $('#wsStartBtn', body).onclick = () => goLesson(nextUnread.id);
    if ($('#wsOpenRoad', body)) $('#wsOpenRoad', body).onclick = () => {
      close();
      if (typeof PRACTICE !== 'undefined') PRACTICE.open({ track: isPg ? 'pg' : 'gis', level: 1 });
    };
    if ($('#wsLoadSample', body)) $('#wsLoadSample', body).onclick = () => loadSampleDataset && loadSampleDataset(isPg ? 'pg_roadmap' : 'gis_roadmap');
    body.querySelectorAll('button[data-first]').forEach(b => {
      b.onclick = () => { if (b.dataset.first) goLesson(b.dataset.first); };
    });
  }

  function renderLabSection(cur, tr) {
    const pr = cur.practice;
    const hasGrade = !!(pr && pr.sql);
    const hasHint = !!(pr && pr.hint);
    return `<section class="ws-sec ws-lab" id="ws-sec-lab">
      <div class="ws-lab-head">
        <div>
          <h2>⌨️ Thực hành trực tiếp ngay tại bài</h2>
          <p class="ws-lab-sub">${pr && pr.prompt ? fmtProse(pr.prompt) : `Chỉnh sửa và chạy thử câu SQL ngay tại đây trên bộ dữ liệu <code>${tr.id === 'pgis' ? 'gis_roadmap' : 'pg_roadmap'}</code> (mọi lệnh DDL/DML đều tự ROLLBACK an toàn).`}</p>
        </div>
        <span class="ws-lab-badge">${tr.id === 'pgis' ? 'PostGIS Live' : 'PostgreSQL Live'}</span>
      </div>
      <div class="ws-lab-bar">
        <button type="button" class="ws-btn-green sm" id="wsLabRun" title="Chạy SQL trong khung thực hành (Ctrl+Enter)">▶ Chạy SQL</button>
        ${hasGrade ? `<button type="button" class="sm ws-gradebtn" id="wsLabGrade" title="Chấm tự động kết quả với đáp án chuẩn">✔ Chấm thử</button>` : ''}
        <button type="button" class="sm" id="wsLabReset" title="Đặt lại code mẫu ban đầu">↺ Mẫu</button>
        <button type="button" class="sm" id="wsLabFmt" title="Định dạng SQL">Định dạng</button>
        ${hasHint ? `<button type="button" class="sm" id="wsLabHintBtn">💡 Gợi ý</button>` : ''}
        ${hasGrade ? `<button type="button" class="sm" id="wsLabSolBtn">✅ Đáp án</button>` : ''}
        <span class="sp"></span>
        <button type="button" class="sm" id="wsLabOpenStudio" title="Đưa câu SQL này sang SQL Studio chính">↗ Mở ở SQL Studio</button>
      </div>
      <div id="wsLabEd" class="edhost ws-lab-ed"></div>
      <div id="wsLabReveal"></div>
      <div id="wsLabOut" class="ws-lab-out"><p class="hint" style="margin:0">Bấm <b>▶ Chạy SQL (Ctrl+Enter)</b> để xem kết quả thực thi trực tiếp ngay bên dưới.</p></div>
    </section>`;
  }

  function mountLabEditor(body, tr, cur) {
    destroyLabEditor();
    const host = $('#wsLabEd', body);
    if (!host || typeof makeEditor !== 'function') return;
    const initSql = labDrafts[cur.id] !== undefined ? labDrafts[cur.id] : defaultLabSql(cur);
    labEditor = makeEditor(host, {
      name: 'learn-' + cur.id,
      placeholder: '-- Viết câu lệnh SQL thực hành tại đây rồi bấm Ctrl+Enter...',
      onRun: () => runLabSql(tr, cur, false),
      onRunStmt: () => runLabSql(tr, cur, false)
    });
    labEditor.set(initSql);
    labEditor.ta.addEventListener('input', () => { labDrafts[cur.id] = labEditor.ta.value; });

    const runBtn = $('#wsLabRun', body);
    if (runBtn) runBtn.onclick = () => runLabSql(tr, cur, false);
    const gradeBtn = $('#wsLabGrade', body);
    if (gradeBtn) gradeBtn.onclick = () => runLabSql(tr, cur, true);
    const rstBtn = $('#wsLabReset', body);
    if (rstBtn) rstBtn.onclick = () => {
      const def = defaultLabSql(cur);
      labEditor.set(def); labDrafts[cur.id] = def;
    };
    const fmtBtn = $('#wsLabFmt', body);
    if (fmtBtn) fmtBtn.onclick = () => labEditor.format && labEditor.format();
    const openBtn = $('#wsLabOpenStudio', body);
    if (openBtn) openBtn.onclick = () => sendExampleToStudio(tr, cur, { sql: labEditor.ta.value }, true);

    const rev = $('#wsLabReveal', body);
    const hBtn = $('#wsLabHintBtn', body);
    if (hBtn && rev && cur.practice?.hint) {
      hBtn.onclick = () => { rev.innerHTML = `<div class="ws-note info"><b>💡 Gợi ý:</b> ${fmtProse(cur.practice.hint)}</div>`; };
    }
    const sBtn = $('#wsLabSolBtn', body);
    if (sBtn && rev && cur.practice?.sql) {
      sBtn.onclick = () => {
        rev.innerHTML = `<div class="ws-note tip"><div class="ws-exhead" style="margin-bottom:4px"><b>✅ Đáp án mẫu:</b><button type="button" class="sm" id="wsLabUseSol">Nạp vào Editor</button></div><pre class="lr-code" style="margin:0"><code>${hl(cur.practice.sql)}</code></pre></div>`;
        const useB = $('#wsLabUseSol', rev);
        if (useB) useB.onclick = () => { labEditor.set(cur.practice.sql); labDrafts[cur.id] = cur.practice.sql; };
      };
    }
  }

  async function execSafeSql(sql, setup) {
    const clean = String(sql || '').trim();
    if (!clean) throw new Error('Editor đang trống — hãy viết SQL trước.');
    const stripped = clean.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/'[^']*'/g, '');
    const isMutating = /\b(insert|update|delete|create|alter|drop|truncate|merge|grant|revoke)\b/i.test(stripped);
    const hasOwnTx = /\b(begin|commit|rollback|savepoint)\b/i.test(stripped);
    const t0 = performance.now();
    let resList = [];
    if ((isMutating || setup) && !hasOwnTx) {
      const body = [setup, clean].filter(Boolean).map(x => String(x).trim().replace(/;+\s*$/, '')).filter(Boolean).join(';\n');
      try {
        resList = (await ENG.exec(`BEGIN;\n${body};\nROLLBACK;`, false)).results || [];
      } finally {
        try { await ENG.exec('ROLLBACK;', false); } catch (_) {}
      }
    } else {
      resList = (await ENG.exec([setup, clean].filter(Boolean).join(';\n'), false)).results || [];
    }
    const ms = (performance.now() - t0).toFixed(1);
    return { results: resList, ms, rolledBack: (isMutating || !!setup) && !hasOwnTx };
  }

  async function runLabSql(tr, cur, isGrade, setupOverride) {
    const out = $('#wsLabOut');
    if (!out || !labEditor || labBusy) return;
    const sql = labEditor.ta.value;
    labDrafts[cur.id] = sql;
    if (!hasRequiredSample(tr)) {
      if (!(await ensureEngineAndSample(tr, cur))) return;
    }
    labBusy = true;
    const rBtn = $('#wsLabRun'), gBtn = $('#wsLabGrade');
    if (rBtn) rBtn.disabled = true;
    if (gBtn) gBtn.disabled = true;
    out.innerHTML = '<div class="ws-outlbl">Đang thực thi...</div>';
    try {
      const firstEx = firstExampleOf(cur);
      const setup = setupOverride !== undefined ? setupOverride : (cur.practice?.setup || firstEx?.setup || '');
      if (isGrade && cur.practice?.sql && typeof DE_STUDIO !== 'undefined') {
        const uRes = await execSafeSql(sql, setup);
        const eRes = await execSafeSql(cur.practice.sql, setup);
        const actual = uRes.results[uRes.results.length - 1];
        const expected = eRes.results[eRes.results.length - 1];
        if (!actual) throw new Error('Câu SQL của bạn chưa trả về bảng kết quả nào.');
        const diff = DE_STUDIO.compareResultSets(actual, expected, { orderMatters: /\border\s+by\b/i.test(cur.practice.sql) });
        out.innerHTML = DE_STUDIO.renderDiffHtml(diff) + renderTableSimple(actual.columns, actual.values.slice(0, 30));
        if (diff.pass && !doneSet.has(cur.id)) { doneSet.add(cur.id); saveProg(); renderNav(); }
      } else {
        const r = await execSafeSql(sql, setup);
        const last = r.results[r.results.length - 1];
        out.innerHTML = `<div class="ws-outlbl live">✓ Chạy xong (${r.ms} ms · ${last ? last.values.length + ' dòng' : 'OK'}${r.rolledBack ? ' · Đã tự ROLLBACK an toàn' : ''})</div>` +
          (last ? renderTableSimple(last.columns, last.values.slice(0, 40)) : '<p class="hint" style="margin:4px 0">Câu lệnh thực thi thành công.</p>');
      }
    } catch (e) {
      out.innerHTML = `<div class="ws-note warn" style="margin:4px 0"><b>❌ Lỗi SQL:</b> ${esc(typeof viMsg === 'function' ? viMsg(e.message, []) : e.message)}</div>`;
    } finally {
      labBusy = false;
      if (rBtn) rBtn.disabled = false;
      if (gBtn) gBtn.disabled = false;
    }
  }

  function renderTextbookLesson(tr, cur, prevL, nextL) {
    const body = $('#lrBody'); if (!body) return;
    const done = doneSet.has(cur.id);
    const lvRef = cur.levelRef || cur.groupLevelRef;
    const toc = [];
    const navBar = (pos) => `<div class="ws-pager ${pos}">
      <button type="button" class="ws-btn-green" ${prevL ? `data-go="${esc(prevL.id)}"` : 'disabled'}>❮ Bài trước</button>
      <div class="ws-pager-mid">${pos === 'top'
        ? `<button type="button" class="ws-donebtn${done ? ' ok' : ''}" id="lrDoneTop">${done ? '✓ Đã học xong' : '○ Đánh dấu đã học'}</button>`
        : `<button type="button" class="ws-donebtn${done ? ' ok' : ''}" id="lrDoneBot">${done ? '✓ Đã học xong bài này' : '○ Đánh dấu đã học bài này'}</button>`
      }</div>
      <button type="button" class="ws-btn-green" ${nextL ? `data-go="${esc(nextL.id)}"` : 'disabled'}>Bài tiếp ❯</button>
    </div>`;

    let exIdx = 0;
    const examplesList = [];

    let html = `<div class="ws-bread"><button type="button" class="ws-lnk" data-home="1">${esc(tr.name)}</button> / <span>${esc(cur.groupName)}</span></div>
      <div class="ws-titlebar">
        <h1>${esc(cur.title)}</h1>
        <span class="ws-lvltag ${normLvl(cur.lvl) === 'Nâng cao' ? 'de' : normLvl(cur.lvl) === 'Trung cấp' ? 'mid' : 'bas'}">${esc(normLvl(cur.lvl))}</span>
      </div>
      ${navBar('top')}
      ${cur.intro ? `<p class="ws-intro">${fmtProse(cur.intro)}</p>` : ''}`;

    if (cur.syntax) {
      toc.push({ id: 'ws-sec-syntax', label: 'Cú pháp' });
      html += `<section class="ws-sec" id="ws-sec-syntax">
        <h2>Cú pháp (Syntax)</h2>
        <div class="ws-syntax"><pre class="lr-code"><code>${hl(cur.syntax)}</code></pre></div>
      </section>`;
    }

    (cur.sections || []).forEach((sec, si) => {
      const sid = `ws-sec-${si}`;
      if (sec.heading) toc.push({ id: sid, label: sec.heading });
      html += `<section class="ws-sec" id="${sid}">`;
      if (sec.heading) html += `<h2>${esc(sec.heading)}</h2>`;
      if (sec.text) {
        const ps = Array.isArray(sec.text) ? sec.text : [sec.text];
        ps.forEach(p => { html += `<p>${fmtProse(p)}</p>`; });
      }
      if (sec.bullets && sec.bullets.length) {
        html += `<ul class="ws-ul">${sec.bullets.map(b => `<li>${fmtProse(b)}</li>`).join('')}</ul>`;
      }
      if (sec.table) {
        html += `<div class="ws-tblwrap"><table class="ws-tbl"><thead><tr>${sec.table.headers.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${sec.table.rows.map(r => `<tr>${r.map((c, ci) => `<td>${ci === 0 ? `<b>${fmtProse(c)}</b>` : fmtProse(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      }
      if (sec.example) {
        const ei = exIdx++;
        examplesList.push(sec.example);
        const ex = sec.example;
        html += `<div class="ws-exbox">
          <div class="ws-exhead">
            <div><h3>${esc(ex.title || 'Ví dụ')}</h3>${ex.desc ? `<p class="ws-exdesc">${fmtProse(ex.desc)}</p>` : ''}</div>
            <div class="ws-exacts">
              <button type="button" class="ws-btn-green sm" data-exinline="${ei}" title="Đưa vào khung thực hành bên dưới & chạy trực tiếp">▶ Thử ngay</button>
              <button type="button" class="sm" data-excopy="${ei}" title="Copy SQL">Copy</button>
            </div>
          </div>
          ${ex.setup ? `<div class="ws-setuplbl">Chuẩn bị bảng tạm:</div><pre class="lr-code lr-code-sm"><code>${hl(ex.setup)}</code></pre>` : ''}
          <pre class="lr-code ws-excode"><code>${hl(ex.sql)}</code></pre>
          ${ex.output ? `<div class="ws-outlbl">Kết quả mẫu:</div>${renderTableSimple(ex.output.cols, ex.output.rows)}` : ''}
        </div>`;
      }
      if (sec.note) {
        const kind = sec.note.kind || 'info';
        html += `<div class="ws-note ${kind}">${sec.note.title ? `<b>${esc(sec.note.title)}:</b> ` : ''}${fmtProse(sec.note.text)}</div>`;
      }
      html += `</section>`;
    });

    if (cur.quiz) {
      toc.push({ id: 'ws-sec-quiz', label: 'Tự kiểm tra nhanh' });
      const qSolved = quizOkSet.has(cur.id);
      html += `<section class="ws-sec ws-quizbox" id="ws-sec-quiz">
        <h2>Tự kiểm tra nhanh (Exercise)${qSolved ? ' <span class="ws-qok">✓ Đã làm đúng</span>' : ''}</h2>
        <p>${fmtProse(cur.quiz.prompt)}</p>
        <div class="ws-qcode"><code>${esc(cur.quiz.code)}</code></div>
        <div class="ws-qrow">
          <input id="wsQuizInp" placeholder="Nhập đáp án vào đây..." autocomplete="off" spellcheck="false" />
          <button type="button" class="ws-btn-green" id="wsQuizCheck">Kiểm tra đáp án</button>
          <button type="button" class="sm" id="wsQuizHint">Gợi ý</button>
          <button type="button" class="sm" id="wsQuizAns">Hiện đáp án</button>
        </div>
        <div id="wsQuizMsg"></div>
      </section>`;
    }

    toc.push({ id: 'ws-sec-lab', label: 'Thực hành SQL' });
    html += renderLabSection(cur, tr);

    if (lvRef) {
      html += `<div class="ws-roadcta">
        <div><b>Muốn luyện chuyên sâu hơn?</b><span>Làm trọn bộ <b>100 bài thực hành kiểu LeetCode</b> cho <b>Level ${lvRef}</b> (${esc(tr.name)}).</span></div>
        <button type="button" class="ws-btn-green" id="wsGoRoadLv">Luyện 100 bài Level ${lvRef} »</button>
      </div>`;
    }

    html += navBar('bot');

    const tocHtml = toc.length >= 2
      ? `<aside class="ws-toc"><div class="ws-toc-h">Trong bài này</div>${toc.map(t => `<button type="button" data-toc="${esc(t.id)}">${esc(t.label)}</button>`).join('')}</aside>`
      : '';

    body.innerHTML = `<div class="ws-wrap"><article class="ws-article">${html}</article>${tocHtml}</div>`;
    body.scrollTop = 0;

    mountLabEditor(body, tr, cur);

    const toggleDone = () => {
      if (doneSet.has(cur.id)) doneSet.delete(cur.id); else doneSet.add(cur.id);
      saveProg(); renderNav(); renderLesson();
    };
    if ($('#lrDoneTop', body)) $('#lrDoneTop', body).onclick = toggleDone;
    if ($('#lrDoneBot', body)) $('#lrDoneBot', body).onclick = toggleDone;
    body.querySelectorAll('[data-home]').forEach(b => { b.onclick = () => { curLessonId = null; curLessonByTrack[curTrackId] = null; renderNav(); renderOverview(tr); }; });
    body.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => goLesson(b.dataset.go); });
    body.querySelectorAll('[data-toc]').forEach(b => {
      b.onclick = () => { const el = document.getElementById(b.dataset.toc); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    });
    body.querySelectorAll('[data-exinline]').forEach(b => {
      b.onclick = () => {
        const ex = examplesList[+b.dataset.exinline];
        if (ex && labEditor) {
          labEditor.set(ex.sql);
          labDrafts[cur.id] = ex.sql;
          const sec = document.getElementById('ws-sec-lab');
          if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
          runLabSql(tr, cur, false, ex.setup || '');
        }
      };
    });
    body.querySelectorAll('[data-excopy]').forEach(b => {
      b.onclick = async () => {
        const ex = examplesList[+b.dataset.excopy];
        const full = [ex.setup, ex.sql].filter(Boolean).join('\n\n');
        toast(await copyText(full) ? 'Đã copy SQL!' : 'Không copy được', 'ok');
      };
    });
    if ($('#wsGoRoadLv', body) && lvRef) $('#wsGoRoadLv', body).onclick = () => {
      close();
      if (typeof PRACTICE !== 'undefined') PRACTICE.open({ track: tr.id === 'pgis' ? 'gis' : 'pg', level: lvRef });
    };
    if (cur.quiz) {
      const inp = $('#wsQuizInp', body), msg = $('#wsQuizMsg', body);
      const accepted = (Array.isArray(cur.quiz.answer) ? cur.quiz.answer : [cur.quiz.answer]).map(a => String(a).trim().toLowerCase().replace(/\s+/g, ' '));
      const checkFn = () => {
        const val = (inp.value || '').trim().toLowerCase().replace(/\s+/g, ' ');
        if (!val) { msg.innerHTML = '<div class="ws-note warn">Hãy nhập đáp án trước khi kiểm tra.</div>'; return; }
        if (accepted.includes(val)) {
          quizOkSet.add(cur.id); saveQuizOk();
          msg.innerHTML = `<div class="ws-note tip"><b>✅ Chính xác!</b> ${fmtProse(cur.quiz.explain || '')}</div>`;
        } else {
          msg.innerHTML = `<div class="ws-note warn"><b>✗ Chưa đúng.</b> Thử lại hoặc bấm "Gợi ý".</div>`;
        }
      };
      $('#wsQuizCheck', body).onclick = checkFn;
      inp.onkeydown = e => { if (e.key === 'Enter') checkFn(); };
      $('#wsQuizHint', body).onclick = () => { msg.innerHTML = `<div class="ws-note info"><b>💡 Gợi ý:</b> ${fmtProse(cur.quiz.hint || 'Xem lại cú pháp ở trên.')}</div>`; };
      $('#wsQuizAns', body).onclick = () => {
        const ans = Array.isArray(cur.quiz.answer) ? cur.quiz.answer[0] : cur.quiz.answer;
        inp.value = ans;
        msg.innerHTML = `<div class="ws-note info"><b>Đáp án:</b> <code class="lr-inl">${esc(ans)}</code> · ${fmtProse(cur.quiz.explain || '')}</div>`;
      };
    }
  }

  /* Legacy renderer cho PostGIS v1 (kèm luôn Embedded SQL Editor!) */
  function renderLegacyLesson(tr, cur, prevL, nextL) {
    const body = $('#lrBody'); if (!body) return;
    const done = doneSet.has(cur.id);
    let h = `<div class="ws-bread"><button type="button" class="ws-lnk" data-home="1">${esc(tr.name)}</button> / <span>${esc(cur.groupName)}</span></div>
      <div class="ws-note info"><b>PostGIS v1:</b> Đang giữ nguyên bộ bài học cũ. Sẽ nâng cấp full giáo trình PostGIS kiểu W3Schools ở bước tiếp theo.</div>
      <div class="ws-titlebar"><h1>${esc(cur.title)}</h1><span class="ws-lvltag de">${esc(cur.lvl)}</span></div>
      <div class="ws-pager top">
        <button type="button" class="ws-btn-green" ${prevL ? `data-go="${esc(prevL.id)}"` : 'disabled'}>❮ Bài trước</button>
        <button type="button" class="ws-donebtn${done ? ' ok' : ''}" id="lrDoneTop">${done ? '✓ Đã học xong' : '○ Đánh dấu đã học'}</button>
        <button type="button" class="ws-btn-green" ${nextL ? `data-go="${esc(nextL.id)}"` : 'disabled'}>Bài tiếp ❯</button>
      </div>`;
    if (cur.when) h += `<div class="lr-sec lr-when"><div class="lr-st">Khi nào dùng</div><p>${fmtProse(cur.when)}</p></div>`;
    if (cur.explain?.length) h += `<div class="lr-sec"><div class="lr-st">Giải thích</div>${cur.explain.map(p => `<p>${fmtProse(p)}</p>`).join('')}</div>`;
    if (cur.syntax) h += `<div class="lr-sec"><div class="lr-st">Cú pháp</div><div class="ws-syntax"><pre class="lr-code"><code>${hl(cur.syntax)}</code></pre></div></div>`;
    if (cur.table) h += `<div class="lr-sec"><div class="ws-tblwrap"><table class="ws-tbl"><thead><tr>${cur.table.headers.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${cur.table.rows.map(r => `<tr>${r.map(c => `<td>${fmtProse(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
    if (cur.examples?.length) {
      cur.examples.forEach((ex, ei) => {
        h += `<div class="ws-exbox"><div class="ws-exhead"><div><h3>${esc(ex.title)}</h3>${ex.desc ? `<p class="ws-exdesc">${fmtProse(ex.desc)}</p>` : ''}</div>
          <div class="ws-exacts"><button type="button" class="ws-btn-green sm" data-exinline="${ei}">▶ Thử ngay</button><button type="button" class="sm" data-excopy="${ei}">Copy</button></div></div>
          <pre class="lr-code"><code>${hl(ex.sql)}</code></pre></div>`;
      });
    }
    if (cur.pitfalls?.length) h += `<div class="ws-note warn"><b>Bẫy hay gặp:</b><ul>${cur.pitfalls.map(x => `<li>${fmtProse(x)}</li>`).join('')}</ul></div>`;
    if (cur.tips?.length) h += `<div class="ws-note tip"><b>Mẹo:</b><ul>${cur.tips.map(x => `<li>${fmtProse(x)}</li>`).join('')}</ul></div>`;
    h += renderLabSection(cur, tr);
    h += `<div class="ws-pager bot">
      <button type="button" class="ws-btn-green" ${prevL ? `data-go="${esc(prevL.id)}"` : 'disabled'}>❮ Bài trước</button>
      <button type="button" class="ws-donebtn${done ? ' ok' : ''}" id="lrDoneBot">${done ? '✓ Đã học xong' : '○ Đánh dấu đã học'}</button>
      <button type="button" class="ws-btn-green" ${nextL ? `data-go="${esc(nextL.id)}"` : 'disabled'}>Bài tiếp ❯</button>
    </div>`;
    body.innerHTML = `<div class="ws-wrap"><article class="ws-article">${h}</article></div>`;
    body.scrollTop = 0;

    mountLabEditor(body, tr, cur);

    const toggleDone = () => { if (doneSet.has(cur.id)) doneSet.delete(cur.id); else doneSet.add(cur.id); saveProg(); renderNav(); renderLesson(); };
    if ($('#lrDoneTop', body)) $('#lrDoneTop', body).onclick = toggleDone;
    if ($('#lrDoneBot', body)) $('#lrDoneBot', body).onclick = toggleDone;
    body.querySelectorAll('[data-home]').forEach(b => { b.onclick = () => { curLessonId = null; curLessonByTrack[curTrackId] = null; renderNav(); renderOverview(tr); }; });
    body.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => goLesson(b.dataset.go); });
    body.querySelectorAll('[data-exinline]').forEach(b => {
      b.onclick = () => {
        const ex = cur.examples[+b.dataset.exinline];
        if (ex && labEditor) {
          labEditor.set(ex.sql); labDrafts[cur.id] = ex.sql;
          const sec = document.getElementById('ws-sec-lab');
          if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
          runLabSql(tr, cur, false, '');
        }
      };
    });
    body.querySelectorAll('[data-excopy]').forEach(b => { b.onclick = async () => toast(await copyText(cur.examples[+b.dataset.excopy].sql) ? 'Đã copy SQL!' : 'Không copy được', 'ok'); });
  }

  function renderLesson() {
    const tr = getTrack(curTrackId); if (!tr) return;
    if (curLessonId === null) { renderOverview(tr); return; }
    const all = flatLessons(tr);
    const cur = all.find(l => l.id === curLessonId) || all[0];
    if (!cur) { renderOverview(tr); return; }
    curLessonId = cur.id;
    curLessonByTrack[curTrackId] = cur.id;
    const idx = all.findIndex(l => l.id === cur.id);
    const prevL = idx > 0 ? all[idx - 1] : null;
    const nextL = idx < all.length - 1 ? all[idx + 1] : null;
    if (cur.sections) renderTextbookLesson(tr, cur, prevL, nextL);
    else renderLegacyLesson(tr, cur, prevL, nextL);
  }

  function goLesson(id) {
    destroyLabEditor();
    curLessonId = id;
    curLessonByTrack[curTrackId] = id;
    if (isMobile()) { mobSideOpen = false; syncMobDrawer(); }
    renderNav();
    renderLesson();
  }

  function hasRequiredSample(tr) {
    if (typeof ENG === 'undefined' || !ENG || !ENG.ready) return false;
    if (tr.id === 'pg') return ENG.kind === 'pg' && schema.some(m => m.name === 'orders') && schema.some(m => m.name === 'order_items');
    return ENG.kind === 'pg' && ENG.gis && schema.some(m => m.name === 'wards');
  }

  async function ensureEngineAndSample(tr, lesson) {
    if (!wasmReady()) { toast('Engine chưa sẵn sàng, chờ chút...', 'bad'); return false; }
    const wantGis = tr.id === 'pgis';
    if (wantGis ? !(ENG.kind === 'pg' && ENG.gis) : ENG.kind !== 'pg') {
      const existing = META.list.find(p => wantGis ? (p.engine === 'pg' && p.postgis) : p.engine === 'pg');
      const lbl = wantGis ? 'PostgreSQL + PostGIS' : 'PostgreSQL';
      const ok = await askConfirm(
        `Ví dụ cần môi trường ${lbl}. ${existing ? `Mở database "${existing.name}"` : `Tạo database "${lbl} Lab"`} để chạy trực tiếp ngay tại đây?`,
        { title: `Cần ${lbl}`, okText: existing ? 'Mở ngay' : 'Tạo ngay' }
      );
      if (!ok) return false;
      if (existing) await openProject(existing.id);
      else await addProject(lbl + ' Lab', { engine: 'pg', postgis: wantGis });
    }
    const smpKey = (lesson && lesson.sample) || (wantGis ? 'gis_roadmap' : 'pg_roadmap');
    const needTbl = smpKey === 'gis_roadmap' ? 'wards' : smpKey === 'hcm_gis' ? 'dia_diem' : smpKey === 'gis_logistics' ? 'vung_giao' : smpKey === 'de_lab' ? 'de_orders' : 'order_items';
    if (!schema.some(m => m.name === needTbl)) {
      const pack = samplePack(smpKey, 'pg', !!ENG.gis);
      if (pack) {
        if (schema.length && !(await askConfirm(`Nạp bộ dữ liệu mẫu "${smpKey}" vào database đang mở?`, { title: `Nạp ${smpKey}`, okText: 'Nạp ngay' }))) return false;
        await ENG.exec(pack.ddl, true); ENG.markDirty(); await refreshSchema();
        toast(`Đã nạp bộ dữ liệu ${smpKey}!`, 'ok');
      }
    }
    return true;
  }

  async function sendExampleToStudio(tr, lesson, ex, runNow) {
    if (!ex || !ex.sql) return;
    if (runNow && !(await ensureEngineAndSample(tr, lesson))) return;
    close();
    if (ex.setup) {
      if (!lAct.startsWith('s:')) switchTab('L', 's:' + G.L.act);
      editors.script.set('-- Setup dữ liệu cho: ' + lesson.title + '\n' + ex.setup);
      if (runNow) {
        try { await ENG.exec(ex.setup, false); await refreshSchema(); }
        catch (e) { toast('Lỗi setup: ' + e.message, 'bad'); return; }
      }
    }
    editors.query.set('-- ' + lesson.title + (ex.title ? ' · ' + ex.title : '') + '\n' + ex.sql);
    editors.query.ta.focus();
    if (runNow) await run('Query');
  }

  function render() {
    renderTabs();
    renderNav();
    renderLesson();
  }

  async function open(opts = {}) {
    const modal = $('#learnModal'); if (!modal) return;
    if (typeof PRACTICE !== 'undefined' && $('#practiceModal') && !$('#practiceModal').hidden) PRACTICE.close();
    modal.hidden = false;
    mobSideOpen = false;
    if ($('#lrSide')) $('#lrSide').classList.toggle('min', sideCollapsed);
    syncMobDrawer();
    const auto = activeEngineTrackId();
    if (opts.track === 'pg' || opts.track === 'pgis') curTrackId = opts.track;
    else if (lastAutoTrack !== auto) curTrackId = auto;
    lastAutoTrack = auto;

    const body = $('#lrBody');
    if (!getTrack(curTrackId) && body) body.innerHTML = '<div class="ws-wrap"><p class="empty">Đang tải giáo trình...</p></div>';
    try { await ensureTrackLoaded(curTrackId); }
    catch (e) { if (body) body.innerHTML = `<div class="ws-wrap"><p class="empty">${esc(e.message)}</p></div>`; return; }
    if (modal.hidden) return;

    if (opts.lessonId) {
      const hit = findLessonById(opts.lessonId);
      if (hit) { curTrackId = hit.track.id; curLessonId = hit.lesson.id; }
    } else if (opts.overview) {
      curLessonId = null;
    } else {
      curLessonId = curLessonByTrack[curTrackId] ?? null;
    }
    if (opts.search !== undefined) { searchQ = opts.search; if ($('#lrSearch')) $('#lrSearch').value = searchQ; }
    render();
  }

  function close() {
    destroyLabEditor();
    mobSideOpen = false;
    syncMobDrawer();
    if ($('#learnModal')) $('#learnModal').hidden = true;
    if (typeof lastEd !== 'undefined' && typeof editors !== 'undefined' && editors.query) lastEd = editors.query;
  }

  function init() {
    if (!$('#learnModal')) return;
    $('#lrTracks').onclick = async e => {
      const b = e.target.closest('button[data-trk]'); if (!b) return;
      const tid = b.dataset.trk;
      if (tid === curTrackId) return;
      destroyLabEditor();
      curTrackId = tid;
      try { await ensureTrackLoaded(tid); }
      catch (err) { toast(err.message, 'bad'); return; }
      curLessonId = curLessonByTrack[tid] ?? null;
      if (isMobile()) { mobSideOpen = false; syncMobDrawer(); }
      render();
    };
    $('#lrNav').onclick = e => {
      if (e.target.closest('button[data-home]')) {
        destroyLabEditor();
        curLessonId = null; curLessonByTrack[curTrackId] = null;
        if (isMobile()) { mobSideOpen = false; syncMobDrawer(); }
        renderNav(); renderLesson(); return;
      }
      const b = e.target.closest('button[data-les]'); if (!b) return;
      goLesson(b.dataset.les);
    };
    $('#lrSearch').oninput = e => { searchQ = e.target.value; renderNav(); };
    $('#lrLvl').onchange = e => { lvlFilter = e.target.value; renderNav(); };
    const smpBtn = $('#lrSampleTop');
    if (smpBtn) smpBtn.onclick = async () => {
      if (typeof loadSampleDataset === 'function') {
        await loadSampleDataset(curTrackId === 'pgis' ? 'gis_roadmap' : 'pg_roadmap');
      }
    };
    if ($('#lrClose')) $('#lrClose').onclick = close;
    if ($('#lrGoStudio')) $('#lrGoStudio').onclick = close;
    if ($('#lrGoPractice')) $('#lrGoPractice').onclick = () => { close(); if (typeof PRACTICE !== 'undefined') PRACTICE.open({ track: curTrackId === 'pgis' ? 'gis' : 'pg' }); };
    if ($('#lrSideToggle')) $('#lrSideToggle').onclick = () => {
      if (isMobile()) { mobSideOpen = !mobSideOpen; syncMobDrawer(); return; }
      sideCollapsed = !sideCollapsed;
      if ($('#lrSide')) $('#lrSide').classList.toggle('min', sideCollapsed);
    };
    if ($('#lrBackdrop')) $('#lrBackdrop').onclick = () => { mobSideOpen = false; syncMobDrawer(); };
    window.addEventListener('resize', () => { if (!isMobile() && mobSideOpen) { mobSideOpen = false; syncMobDrawer(); } });
  }

  return { init, open, close, render, activeEngineTrackId, findLessonById };
})();
