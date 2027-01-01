'use strict';
/* Luyện tập 11 Level kiểu LeetCode (ưu tiên PostgreSQL, bám sát sql.xlsx) + 2 Grader (Query & State/Plan) */

const PRACTICE = (() => {
  const STATE_KEY = 'sqlab_ph_state_v1';
  const mkState = () => ({ status: {}, drafts: {}, checklist: {}, review: {}, subs: {}, hintsOpen: {} });
  let state = (() => {
    try {
      const saved = JSON.parse((typeof wsGet === 'function' ? wsGet : LS.get)(STATE_KEY, 'null'));
      return saved && typeof saved === 'object' ? { ...mkState(), ...saved } : mkState();
    } catch (e) { return mkState(); }
  })();
  let saveTimer = 0;
  const loadedChunks = new Map();
  let view = 'roadmap'; // 'roadmap' | 'solve'
  let track = 'pg';     // 'pg' | 'gis'
  let curLevelByTrack = { pg: 1, gis: 1 };
  let curLevel = 1;
  let diffFilter = 'ALL'; // 'ALL' | 'easy' | 'medium' | 'hard' | 'combo' | 'real'
  let stFilter = 'ALL';   // 'ALL' | 'todo' | 'ac' | 'review'
  let searchQ = '';
  let sideCollapsed = false;
  let mobSideOpen = false;
  let mobSolveTab = 'desc'; // 'desc' | 'code' | 'res'
  let chkOpen = false;
  const isMobile = () => window.innerWidth <= 900;
  function syncMobDrawer(host) {
    const root = host || $('#phRoot'); if (!root) return;
    const side = $('#phSide', root), bd = $('#phBackdrop', root);
    if (side) {
      side.classList.toggle('mob-open', mobSideOpen && isMobile());
      if (mobSideOpen && isMobile()) side.classList.remove('min');
    }
    if (bd) bd.hidden = !(mobSideOpen && isMobile());
  }
  function syncMobSolveTab(host) {
    const root = host || $('#phRoot'); if (!root) return;
    const solve = $('.ph-solve', root);
    if (solve) {
      solve.classList.remove('mob-t-desc', 'mob-t-code', 'mob-t-res');
      solve.classList.add('mob-t-' + mobSolveTab);
    }
    root.querySelectorAll('#phMobTabs button[data-mt]').forEach(b => b.classList.toggle('on', b.dataset.mt === mobSolveTab));
    if (mobSolveTab === 'code' && phEditor && phEditor.paint) setTimeout(() => phEditor && phEditor.paint(), 30);
    if (mobSolveTab === 'res' && resTab === 'map' && phMap) setTimeout(() => phMap && phMap.refresh(), 50);
  }
  let curProbId = null;
  const LOGO_SVG = '<img src="icons/icon-192.png" class="logo logo-img" alt="SQLab" width="22" height="22" />';
  let leftTab = 'desc';   // 'desc' | 'tables' | 'theory' | 'hints' | 'sol'
  let resTab = 'out';     // 'out' | 'map' | 'diff' | 'subs'
  let phEditor = null;
  let phMap = null;
  let lastResObj = null;
  let lastOutHtml = '<p class="empty">Bấm <b>Chạy thử (Ctrl+Enter)</b> để xem kết quả hoặc <b>Nộp bài</b> để chấm tự động.</p>';
  let lastDiffHtml = '<p class="empty">Chưa có lần nộp bài nào cho câu này.</p>';
  let lastVerdict = null;
  let expectedPreviewCache = new Map();
  let tablePreviewCache = new Map();
  let openTables = new Set();
  let phBusy = false;

  const activeLevels = () => (track === 'gis' && typeof GIS_ROADMAP_LEVELS !== 'undefined') ? GIS_ROADMAP_LEVELS : ROADMAP_LEVELS;
  const activeChecklist = () => (track === 'gis' && typeof GIS_ROADMAP_CHECKLIST !== 'undefined') ? GIS_ROADMAP_CHECKLIST : ROADMAP_CHECKLIST;
  const activeSchemaDoc = () => (track === 'gis' && typeof GIS_ROADMAP_SCHEMA_DOC !== 'undefined') ? GIS_ROADMAP_SCHEMA_DOC : PG_ROADMAP_SCHEMA_DOC;
  const activeDatasetKey = () => track === 'gis' ? 'gis_roadmap' : 'pg_roadmap';
  const chkKey = (lv, i) => track === 'gis' ? `gis:${lv}:${i}` : `${lv}:${i}`;
  function destroyPhMap() {
    if (phMap) { try { phMap.destroy(); } catch (_) {} phMap = null; }
  }

  const saveSoon = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      const fn = typeof wsSet === 'function' ? wsSet : LS.set;
      fn(STATE_KEY, JSON.stringify(state));
    }, 300);
  };

  const diffMeta = id => ROADMAP_DIFFS.find(d => d.id === id) || ROADMAP_DIFFS[0];
  const levelMeta = lv => { const list = activeLevels(); return list.find(x => x.level === lv) || list[0]; };
  const chunkKeyOf = path => path.replace(/^.*\//, '').replace(/\.js$/, '');

  function fmtProse(text) {
    return esc(text || '')
      .replace(/`([^`]+)`/g, '<code class="lr-inl">$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  }

  function loadSingleChunk(src) {
    const ck = chunkKeyOf(src);
    if (window.PRACTICE_CHUNKS && window.PRACTICE_CHUNKS[ck]) return Promise.resolve(window.PRACTICE_CHUNKS[ck]);
    if (loadedChunks.has(ck)) return loadedChunks.get(ck);
    const p = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src + '?v=17';
      s.onload = () => res(window.PRACTICE_CHUNKS[ck] || null);
      s.onerror = () => { loadedChunks.delete(ck); rej(new Error('Không tải được ' + src)); };
      document.head.appendChild(s);
    });
    loadedChunks.set(ck, p);
    return p;
  }

  function loadChunkForLevel(lv) {
    const meta = levelMeta(lv);
    if (!meta || !meta.ready) return Promise.resolve(null);
    const list = [meta.chunk, ...(meta.extraChunks || [])];
    return Promise.all(list.map(loadSingleChunk)).then(arr => arr[0]);
  }

  function loadedProblems() {
    const out = [];
    const wantGis = track === 'gis';
    for (const [ck, chunk] of Object.entries(window.PRACTICE_CHUNKS || {})) {
      const isGisChunk = ck.startsWith('gis-');
      if (wantGis !== isGisChunk) continue;
      if (chunk && Array.isArray(chunk.problems)) out.push(...chunk.problems);
    }
    return out;
  }
  function loadedTheory(lv) {
    const wantGis = track === 'gis';
    for (const [ck, chunk] of Object.entries(window.PRACTICE_CHUNKS || {})) {
      if (wantGis !== ck.startsWith('gis-')) continue;
      if (chunk && chunk.theory && chunk.theory[lv]) return chunk.theory[lv];
    }
    return null;
  }
  function findProblem(id) { return loadedProblems().find(p => p.id === id) || null; }

  async function ensurePgRoadmap() {
    if (!wasmReady()) { toast('Engine chưa sẵn sàng, chờ chút...', 'bad'); return false; }
    const wantGis = track === 'gis';
    if (wantGis ? !(ENG.kind === 'pg' && ENG.gis) : ENG.kind !== 'pg') {
      const existing = META.list.find(p => wantGis ? (p.engine === 'pg' && p.postgis) : p.engine === 'pg');
      const label = wantGis ? 'PostgreSQL + PostGIS' : 'PostgreSQL';
      const defName = wantGis ? 'GIS Roadmap 11 Level (PostGIS)' : 'PG Roadmap 11 Level';
      const ok = await askConfirm(
        `Bộ bài tập ${label} cần môi trường ${label} thật. ${existing ? `Mở database "${existing.name}"` : `Tạo database "${defName}"`} để chạy và chấm bài chính xác?`,
        { title: `Cần môi trường ${label}`, okText: existing ? `Mở "${existing.name}"` : `Tạo ${label}` }
      );
      if (!ok) return false;
      if (existing) await openProject(existing.id);
      else await addProject(defName, { engine: 'pg', postgis: wantGis });
    }
    const readyCheck = wantGis
      ? (schema.some(m => m.name === 'wards') && schema.some(m => m.name === 'raw_poi_dirty'))
      : (schema.some(m => m.name === 'order_items') && schema.some(m => m.name === 'raw_orders_dirty'));
    if (!readyCheck) {
      const key = activeDatasetKey();
      const pack = samplePack(key, 'pg', !!ENG.gis);
      if (!pack) return false;
      const desc = wantGis ? '7 bảng chuẩn gis_roadmap (wards, roads, facilities, flood_zones, 3.000 delivery_pings, raw_poi_dirty, gis_watermark)' : '12 bảng chuẩn pg_roadmap (departments, employees, customers, products, orders, order_items, app_events, raw_orders_dirty...)';
      if (schema.length && !(await askConfirm(`Nạp ${desc} vào database đang mở?`, { title: `Nạp dữ liệu ${key}`, okText: 'Nạp ngay' }))) return false;
      busy(true, `Đang tạo bộ dữ liệu ${key}...`);
      try {
        await ENG.exec(pack.ddl, true);
        ENG.markDirty();
        expectedPreviewCache.clear();
        tablePreviewCache.clear();
        await refreshSchema();
        toast(`Đã nạp bộ dữ liệu chuẩn ${key}!`, 'ok');
      } catch (e) {
        toast(`Lỗi nạp ${key}: ` + e.message, 'bad');
        return false;
      } finally { busy(false); }
    }
    return true;
  }

  /* ---------- 2 Bộ chấm: Query Grader & State/Plan Grader ---------- */
  const cleanSql = s => String(s || '').replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '').trim().replace(/;+\s*$/, '');

  async function runInRollback(sql, verifySql) {
    const body = [sql, verifySql].filter(Boolean).map(x => cleanSql(x)).filter(Boolean).join(';\n');
    const wrapped = `BEGIN;\n${body};\nROLLBACK;`;
    let res = null;
    try {
      const r = await ENG.exec(wrapped, false);
      res = r.results;
    } finally {
      try { await ENG.exec('ROLLBACK;', false); } catch (_) {}
    }
    return res || [];
  }

  async function gradeQuery(userSql, prob) {
    const uClean = cleanSql(userSql);
    if (!uClean) throw new Error('Editor đang trống — hãy viết SQL lời giải trước.');
    if (typeof hasWriteStmt === 'function' && hasWriteStmt(uClean)) {
      throw new Error('Bài dạng SELECT không nên chứa lệnh sửa dữ liệu (INSERT/UPDATE/DELETE/DROP).');
    }
    const t0 = performance.now();
    const uRes = (await ENG.exec(uClean, false)).results;
    const ms = performance.now() - t0;
    const actual = uRes[uRes.length - 1];
    if (!actual) throw new Error('Câu lệnh của bạn không trả về bảng kết quả nào.');
    const eRes = (await ENG.exec(cleanSql(prob.solution), false)).results;
    const expected = eRes[eRes.length - 1];
    const diff = DE_STUDIO.compareResultSets(actual, expected, { orderMatters: !!prob.orderMatters });
    return { kind: 'query', ms, actual, expected, diff, pass: diff.pass };
  }

  async function runStateSandbox(prob, sql, verifySql) {
    if (!prob.noOuterTx) return runInRollback([prob.setupSql, sql].filter(Boolean).join(';\n'), verifySql);
    let res = [];
    try {
      if (prob.cleanupSql) { try { await ENG.exec(prob.cleanupSql, false); } catch (_) {} }
      if (prob.setupSql) await ENG.exec(prob.setupSql, false);
      if (cleanSql(sql)) await ENG.exec(cleanSql(sql), false);
      if (verifySql) res = (await ENG.exec(cleanSql(verifySql), false)).results || [];
    } finally {
      try { await ENG.exec('ROLLBACK;', false); } catch (_) {}
      if (prob.cleanupSql) { try { await ENG.exec(prob.cleanupSql, false); } catch (_) {} }
    }
    return res;
  }

  async function gradeState(userSql, prob) {
    const uClean = cleanSql(userSql);
    if (!uClean) throw new Error('Editor đang trống — hãy viết SQL lời giải trước.');
    const t0 = performance.now();
    if (prob.expectErrorRe) {
      let threw = false, errMsg = '';
      try { await runStateSandbox(prob, uClean, ''); }
      catch (e) { threw = true; errMsg = e.message || String(e); }
      const pass = threw && new RegExp(prob.expectErrorRe, 'i').test(errMsg);
      return {
        kind: 'state', ms: performance.now() - t0, pass,
        diff: {
          pass, aCols: [], eCols: [], extraRows: [], missingRows: [],
          reason: pass ? `Chuẩn! PostgreSQL đã chặn đúng lỗi (${errMsg}).` : (threw ? `Lỗi khác mong đợi: ${errMsg}` : 'Câu lệnh không bị chặn bởi ràng buộc như mong đợi!')
        }
      };
    }
    const uRes = await runStateSandbox(prob, uClean, prob.verifySql);
    const ms = performance.now() - t0;
    const actual = uRes[uRes.length - 1];
    const eRes = await runStateSandbox(prob, prob.solution, prob.verifySql);
    const expected = eRes[eRes.length - 1];
    if (!actual || !expected) throw new Error('Không đọc được trạng thái bảng sau khi chạy verifySql.');
    const diff = DE_STUDIO.compareResultSets(actual, expected, { orderMatters: true });
    return { kind: 'state', ms, actual, expected, diff, pass: diff.pass };
  }

  function planLines(n, depth = 0, out = []) {
    if (!n) return out;
    const pad = '  '.repeat(depth) + (depth ? '└─ ' : '');
    const meta = [
      n.table ? `on ${n.table}` : '',
      n.index ? `[${n.index}]` : '',
      n.actRows !== null ? `rows=${n.actRows}` : '',
      n.totalMs !== null ? `${n.totalMs}ms` : ''
    ].filter(Boolean).join(' ');
    out.push(`${pad}${n.op}${meta ? ' · ' + meta : ''}${n.cond ? '  (' + n.cond + ')' : ''}`);
    (n.children || []).forEach(c => planLines(c, depth + 1, out));
    return out;
  }

  async function gradePlan(userSql, prob) {
    const uClean = cleanSql(userSql);
    if (!uClean) throw new Error('Editor đang trống.');
    const t0 = performance.now();
    const explainTarget = prob.rewriteQuery ? uClean : prob.targetQuery;
    const setupBody = prob.rewriteQuery ? '' : uClean;
    const res = await runStateSandbox(prob, setupBody, `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ${explainTarget}`);
    const ms = performance.now() - t0;
    const cell = res[res.length - 1]?.values?.[0]?.[0];
    const arr = typeof cell === 'string' ? JSON.parse(cell) : cell;
    const doc = Array.isArray(arr) ? arr[0] : arr;
    const root = EXPLAIN_VIZ.parsePgNode(doc.Plan);
    const nodes = [];
    const walk = n => { if (!n) return; nodes.push(n); (n.children || []).forEach(walk); };
    walk(root);
    const hasBadScan = prob.noSeqScanOn && nodes.some(n => /Seq Scan/i.test(n.op) && n.table === prob.noSeqScanOn);
    const usedIdx = nodes.some(n => /Index( Only)? Scan|Bitmap Index Scan/i.test(n.op));
    const usedIdxOnly = nodes.some(n => /Index Only Scan/i.test(n.op));
    const hasSort = prob.noSort && nodes.some(n => /^Sort\b/i.test(n.op));
    const usedBitmap = nodes.some(n => /Bitmap (Index|Heap) Scan/i.test(n.op));
    let rowMismatch = '';
    if (prob.rewriteQuery && prob.solution && prob.checkRows !== false) {
      const aRes = await runStateSandbox(prob, '', uClean);
      const eRes = await runStateSandbox(prob, '', prob.solution);
      const dRows = DE_STUDIO.compareResultSets(aRes[aRes.length - 1], eRes[eRes.length - 1], { orderMatters: !!prob.orderMatters });
      if (!dRows.pass) rowMismatch = ` Kết quả dữ liệu chưa khớp đáp án (${dRows.reason}).`;
    }
    const pass = (!prob.mustUseIndex || usedIdx) &&
      (!prob.mustUseIndexOnly || usedIdxOnly) &&
      (!prob.mustUseBitmap || usedBitmap) &&
      !hasBadScan && !hasSort && !rowMismatch;
    const execMs = typeof doc['Execution Time'] === 'number' ? doc['Execution Time'].toFixed(2) : '?';
    let reason = `Tối ưu đạt chuẩn! (${execMs} ms · ${nodes[0]?.op || ''}${usedIdxOnly ? ' · Index Only Scan' : usedIdx ? ' · có dùng Index' : ''})`;
    if (!pass) {
      if (rowMismatch) reason = rowMismatch.trim();
      else if (hasBadScan) reason = `Vẫn còn Seq Scan trên bảng "${prob.noSeqScanOn}"!`;
      else if (prob.mustUseIndexOnly && !usedIdxOnly) reason = 'Chưa đạt Index Only Scan (kiểm tra lại INCLUDE các cột cần SELECT và không lọc thừa cột ngoài index).';
      else if (prob.mustUseBitmap && !usedBitmap) reason = 'Kế hoạch chưa dùng Bitmap Index/Heap Scan (kiểm tra loại index như GIN/B-Tree).';
      else if (hasSort) reason = 'Kế hoạch vẫn còn bước Sort riêng — hãy đưa cột ORDER BY vào cuối Composite Index đúng chiều ASC/DESC!';
      else reason = 'Kế hoạch thực thi chưa dùng Index Scan.';
    }
    const planText = planLines(root).join('\n') + `\nExecution Time: ${execMs} ms · Planning Time: ${typeof doc['Planning Time'] === 'number' ? doc['Planning Time'].toFixed(2) : '?'} ms`;
    return {
      kind: 'plan', ms, pass, planDoc: doc, planText,
      diff: { pass, aCols: [], eCols: [], extraRows: [], missingRows: [], reason }
    };
  }

  function renderTableHtml(res, maxRows = 60) {
    if (!res || !res.columns || !res.columns.length) return '<p class="empty">Không có dữ liệu trả về.</p>';
    const rows = res.values.slice(0, maxRows);
    return `<div class="ph-tblwrap"><table><thead><tr><th>#</th>${res.columns.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>` +
      rows.map((r, i) => `<tr><td class="rn">${i + 1}</td>${r.map(v => v === null ? '<td class="nl">NULL</td>' : `<td>${esc(String(v))}</td>`).join('')}</tr>`).join('') +
      `</tbody></table></div>` + (res.values.length > maxRows ? `<p class="hint" style="padding:4px 8px">Hiển thị ${maxRows}/${res.values.length} dòng đầu.</p>` : '');
  }

  /* ---------- Actions: Run / Submit ---------- */
  async function runUserSql(isSubmit) {
    if (phBusy || !phEditor) return;
    const prob = findProblem(curProbId);
    if (!prob) return;
    const sql = phEditor.ta.value;
    state.drafts[prob.id] = sql;
    saveSoon();
    if (!(await ensurePgRoadmap())) return;
    phBusy = true;
    setSolveBtnsDisabled(true);
    try {
      if (!isSubmit) {
        const t0 = performance.now();
        let rowsRes;
        if (prob.type === 'state') {
          rowsRes = await runStateSandbox(prob, sql, prob.verifySql || '');
        } else if (prob.type === 'plan') {
          const uClean = cleanSql(sql);
          const vSql = `EXPLAIN (ANALYZE, BUFFERS) ${prob.rewriteQuery ? uClean : prob.targetQuery}`;
          rowsRes = await runStateSandbox(prob, prob.rewriteQuery ? '' : sql, vSql);
        } else {
          rowsRes = (await ENG.exec(cleanSql(sql), false)).results;
        }
        const ms = performance.now() - t0;
        const last = rowsRes[rowsRes.length - 1];
        lastResObj = last || null;
        const safeNote = prob.type === 'state' || prob.type === 'plan'
          ? (prob.noOuterTx ? ' · Đã tự dọn bảng tạm an toàn' : ' · Đã tự ROLLBACK an toàn')
          : '';
        lastOutHtml = `<div class="ph-runmeta">Chạy xong trong <b>${ms.toFixed(1)} ms</b> · ${last ? last.values.length + ' dòng' : 'Không trả bảng'}${safeNote}</div>` + (last ? renderTableHtml(last) : '<p class="empty">Câu lệnh thực thi thành công.</p>');
        resTab = (track === 'gis' && last && last.geo && last.geo.length) ? 'map' : 'out';
        paintResultPane();
        if (isMobile()) { mobSolveTab = 'res'; syncMobSolveTab($('#phRoot')); }
      } else {
        const out = prob.type === 'state' ? await gradeState(sql, prob) : prob.type === 'plan' ? await gradePlan(sql, prob) : await gradeQuery(sql, prob);
        lastVerdict = out.pass ? 'AC' : 'WA';
        if (out.actual) lastResObj = out.actual;
        state.status[prob.id] = out.pass ? 'ac' : (state.status[prob.id] === 'ac' ? 'ac' : 'tried');
        if (!state.subs[prob.id]) state.subs[prob.id] = [];
        state.subs[prob.id].unshift({ t: Date.now(), ok: out.pass, ms: Math.round(out.ms), reason: out.diff.reason });
        if (state.subs[prob.id].length > 15) state.subs[prob.id].length = 15;
        saveSoon();
        if (out.actual) lastOutHtml = `<div class="ph-runmeta">Kết quả nộp · <b>${out.ms.toFixed(1)} ms</b> · ${out.actual.values.length} dòng</div>` + renderTableHtml(out.actual);
        else if (out.planText) lastOutHtml = `<div class="ph-runmeta">EXPLAIN (ANALYZE, BUFFERS) · <b>${out.ms.toFixed(1)} ms</b></div><pre class="lr-code"><code>${esc(out.planText)}</code></pre>`;
        lastDiffHtml = DE_STUDIO.renderDiffHtml(out.diff);
        resTab = 'diff';
        paintResultPane();
        syncSolveHeader();
        if (isMobile()) { mobSolveTab = 'res'; syncMobSolveTab($('#phRoot')); }
        toast(out.pass ? `AC! Đạt câu ${prob.id} (${out.ms.toFixed(1)} ms)` : `Chưa khớp ở câu ${prob.id} — xem tab Diff Đáp án`, out.pass ? 'ok' : 'bad');
      }
    } catch (e) {
      const msg = typeof viMsg === 'function' ? viMsg(e.message || String(e), []) : (e.message || String(e));
      lastVerdict = 'ERR';
      const errHtml = prob.expectErrorRe && isSubmit
        ? `<div class="de-diff bad"><b>⚠ Kiểm tra lỗi:</b> ${esc(msg)}</div>`
        : `<div class="de-diff bad"><b>❌ Lỗi thực thi:</b> ${esc(msg)}</div>`;
      if (isSubmit) { lastDiffHtml = errHtml; resTab = 'diff'; }
      else { lastOutHtml = errHtml; resTab = 'out'; }
      paintResultPane();
      syncSolveHeader();
      if (isMobile()) { mobSolveTab = 'res'; syncMobSolveTab($('#phRoot')); }
    } finally {
      phBusy = false;
      setSolveBtnsDisabled(false);
    }
  }

  function setSolveBtnsDisabled(v) {
    const r = $('#phRunBtn'), s = $('#phSubBtn');
    if (r) r.disabled = v;
    if (s) s.disabled = v;
  }

  function syncSolveHeader() {
    const b = $('#phVerdict');
    if (!b) return;
    if (!lastVerdict) { b.hidden = true; return; }
    b.hidden = false;
    b.className = 'ph-verdict ' + (lastVerdict === 'AC' ? 'ok' : 'bad');
    b.textContent = lastVerdict === 'AC' ? '✓ Accepted' : lastVerdict === 'WA' ? '✗ Wrong Answer' : '⚠ Error';
  }

  /* ---------- Render View 1: Roadmap 11 Level (Full-screen Shell) ---------- */
  function filterProblemsList(allLoaded) {
    const q = searchQ.trim().toLowerCase();
    const base = q ? allLoaded : allLoaded.filter(p => p.level === curLevel);
    return base.filter(p => {
      if (diffFilter !== 'ALL' && p.diff !== diffFilter) return false;
      const st = state.status[p.id] || 'todo';
      if (stFilter === 'ac' && st !== 'ac') return false;
      if (stFilter === 'todo' && st === 'ac') return false;
      if (stFilter === 'review' && !state.review[p.id]) return false;
      if (q) {
        const hay = [p.id, p.title, p.prompt, ...(p.tags || [])].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderProbRows(probs) {
    const showLv = !!searchQ.trim();
    return probs.map(p => {
      const st = state.status[p.id] || 'todo', dm = diffMeta(p.diff);
      const stIc = st === 'ac' ? '<span class="st-ac" title="Accepted">✓</span>' : st === 'tried' ? '<span class="st-tr" title="Đang làm">●</span>' : '<span class="st-td">○</span>';
      const rev = state.review[p.id] ? ' <span class="ph-star" title="Cần ôn">★</span>' : '';
      return `<tr data-pid="${esc(p.id)}"><td>${stIc}</td><td class="mono">${esc(p.id)}</td><td><b>${esc(p.title)}</b>${rev}${showLv ? ` <span class="ph-lvtag">L${p.level}</span>` : ''}</td><td><span class="ph-diff ${dm.cls}">${esc(dm.label)}</span></td><td class="hint">${esc((p.tags || []).slice(0, 3).join(', '))}</td><td class="hint">${p.type === 'state' ? 'DML/State' : p.type === 'plan' ? 'Plan' : 'SELECT'}</td></tr>`;
    }).join('') || '<tr><td colspan="6" class="empty">Không có bài nào khớp bộ lọc hoặc từ khóa tìm kiếm.</td></tr>';
  }

  function renderRoadmap() {
    const host = $('#phRoot'); if (!host) return;
    const allLoaded = loadedProblems();
    const acTotal = allLoaded.filter(p => state.status[p.id] === 'ac').length;
    const totalPct = allLoaded.length ? Math.round((acTotal / allLoaded.length) * 100) : 0;
    const lvMeta = levelMeta(curLevel);
    const lvProbsAll = allLoaded.filter(p => p.level === curLevel);
    const lvAc = lvProbsAll.filter(p => state.status[p.id] === 'ac').length;
    const lvPct = lvProbsAll.length ? Math.round((lvAc / lvProbsAll.length) * 100) : 0;
    const hasDb = hasPgRoadmapLoaded();
    const levels = activeLevels();
    const checklist = activeChecklist();
    const dsKey = activeDatasetKey();
    const excelTag = track === 'gis' ? 'PostGIS Excel' : 'sql.xlsx';

    const lvCards = levels.map(lv => {
      const probs = allLoaded.filter(p => p.level === lv.level);
      const ac = probs.filter(p => state.status[p.id] === 'ac').length;
      const denom = lv.totalCount || probs.length;
      const pct = denom ? Math.round((ac / denom) * 100) : 0;
      const chkDone = checklist.filter((_, i) => state.checklist[chkKey(lv.level, i)]).length;
      const sel = lv.level === curLevel;
      const badge = lv.ready ? (denom ? `${ac}/${denom}` : 'Sẵn sàng') : (lv.batch || 'Sắp mở');
      return `<button type="button" class="ph-lcard${sel ? ' on' : ''}${lv.ready ? '' : ' locked'}" data-lv="${lv.level}" style="--lvc:${lv.color}">
        <div class="ph-lch"><b>LEVEL ${lv.level}</b><span>${esc(badge)}</span></div>
        <div class="ph-lct">${esc(lv.title)}</div>
        <div class="ph-lcs">${esc(lv.tag)} · Checklist ${chkDone}/6</div>
        ${denom ? `<div class="ph-lbar"><i style="width:${pct}%"></i></div>` : ''}
      </button>`;
    }).join('');

    const curProbs = filterProblemsList(allLoaded);
    const chkDoneCur = checklist.filter((_, i) => state.checklist[chkKey(curLevel, i)]).length;

    const checklistHtml = checklist.map((txt, i) => {
      const k = chkKey(curLevel, i), checked = !!state.checklist[k];
      return `<label class="ph-chk"><input type="checkbox" data-chk="${k}" ${checked ? 'checked' : ''}><span>${esc(txt)}</span></label>`;
    }).join('');

    const diffCounts = {};
    for (const d of ROADMAP_DIFFS) diffCounts[d.id] = lvProbsAll.filter(p => p.diff === d.id).length;

    let mainInner = `
      <div class="ph-lvhead" style="--lvc:${lvMeta.color}">
        <div class="ph-lvhead-l">
          <span class="ph-lvpill">${track === 'gis' ? 'POSTGIS' : 'POSTGRESQL'} · LEVEL ${lvMeta.level} · ${esc(lvMeta.tag)}</span>
          <h2>${esc(lvMeta.title)}</h2>
          <p class="ph-lvgoal"><b>Mục tiêu:</b> ${esc(lvMeta.goal)}</p>
          ${lvProbsAll.length ? `<div class="ph-lvprog"><div class="lr-pbar"><i style="width:${lvPct}%"></i></div><span>${lvAc}/${lvProbsAll.length} AC (${lvPct}%)</span></div>` : ''}
        </div>
        <div class="ph-lvacts">
          ${lvMeta.ready ? `<button class="primary sm" id="phOpenTheory">📖 Full Kiến thức L${lvMeta.level}</button>` : ''}
          <button class="sm" id="phSeedTop">${hasDb ? `✓ Đã nạp ${dsKey}` : `⚡ Nạp ${dsKey}`}</button>
        </div>
      </div>
      <div class="ph-lvinfo">
        <div><b>Kiến thức trọng tâm</b><span>${esc(lvMeta.topics)}</span></div>
        <div><b>Ứng dụng thực tế</b><span>${esc(lvMeta.apply)}</span></div>
        <div><b>Chuẩn đầu ra</b><span>${esc(lvMeta.outcome)}</span></div>
        <div class="ph-realtip"><b>Bài toán thực tế (${excelTag}):</b> ${esc(lvMeta.realTask)}</div>
      </div>
      <details class="ph-chkbox" id="phChkDetails"${chkOpen ? ' open' : ''}>
        <summary><span>Checklist học tập Level ${lvMeta.level}</span><b>${chkDoneCur}/6 hoàn thành</b></summary>
        <div class="ph-chkgrid">${checklistHtml}</div>
      </details>`;

    if (!lvMeta.ready) {
      mainInner += `<div class="ph-soon"><b>${esc(lvMeta.batch)} — Đang chờ triển khai bộ bài tập &amp; lý thuyết chi tiết Level ${lvMeta.level}</b><p>Bạn có thể dùng Checklist &amp; lộ trình ở trên để theo dõi kế hoạch học ngay từ bây giờ.</p></div>`;
    } else {
      mainInner += `
        <div class="ph-fbar">
          <div class="ph-pills">
            <button data-df="ALL" class="${diffFilter === 'ALL' ? 'on' : ''}">Tất cả (${lvProbsAll.length})</button>
            ${ROADMAP_DIFFS.map(d => `<button data-df="${d.id}" class="${diffFilter === d.id ? 'on' : ''}">${esc(d.label)} (${diffCounts[d.id] || 0})</button>`).join('')}
          </div>
          <div class="ph-fright">
            <span class="hint" id="phMatchCnt">${searchQ.trim() ? `Tìm toàn bộ: ${curProbs.length} bài` : `Hiển thị ${curProbs.length} bài`}</span>
            <select id="phStFilter" aria-label="Lọc trạng thái">
              <option value="ALL"${stFilter === 'ALL' ? ' selected' : ''}>Mọi trạng thái</option>
              <option value="todo"${stFilter === 'todo' ? ' selected' : ''}>Chưa AC</option>
              <option value="ac"${stFilter === 'ac' ? ' selected' : ''}>Đã AC</option>
              <option value="review"${stFilter === 'review' ? ' selected' : ''}>★ Cần ôn</option>
            </select>
          </div>
        </div>
        <div class="ph-ptblwrap">
          <table class="ph-ptbl">
            <thead><tr><th>TT</th><th>Mã</th><th>Bài tập</th><th>Dạng</th><th>Kỹ thuật</th><th>Loại</th></tr></thead>
            <tbody id="phPtblBody">${renderProbRows(curProbs)}</tbody>
          </table>
        </div>`;
    }

    host.innerHTML = `
      <header class="fs-head ph-top ph-roadtop">
        <div class="fs-left">
          <button type="button" class="icon" id="phSideToggle" title="Thu gọn / mở thanh bên">${ic('side')}</button>
          <div class="fs-brand">${LOGO_SVG}<span>SQLab</span></div>
          <nav class="fs-nav" aria-label="Điều hướng SQLab">
            <button type="button" id="phGoStudio" title="Về trang chủ SQL Studio">SQL Studio</button>
            <button type="button" class="on" aria-current="page">Lộ trình</button>
            <button type="button" id="phGoLearn" title="Mở Giáo trình ôn tập (F2)">Kiến thức</button>
          </nav>
          <div class="ph-trkseg ph-trk-desk" role="group" aria-label="Chọn lộ trình">
            <button type="button" data-trk="pg" class="${track === 'pg' ? 'on' : ''}">PostgreSQL</button>
            <button type="button" data-trk="gis" class="gis${track === 'gis' ? ' on' : ''}">PostGIS</button>
          </div>
        </div>
        <div class="fs-center ph-roadctrl">
          <div class="ph-trkseg ph-trk-mob" role="group" aria-label="Chọn lộ trình">
            <button type="button" data-trk="pg" class="${track === 'pg' ? 'on' : ''}">PG</button>
            <button type="button" data-trk="gis" class="gis${track === 'gis' ? ' on' : ''}">GIS</button>
          </div>
          <input id="phSearch" placeholder="Tìm bài tập (mã, tên, tag...)..." value="${esc(searchQ)}" aria-label="Tìm bài tập" />
        </div>
        <div class="fs-right ph-topacts">
          <span class="ph-prog" title="Tổng số bài đã Accepted trên các Level đã tải">${acTotal}/${allLoaded.length} AC · ${totalPct}%</span>
          <button class="sm" id="phSeedBtn" aria-label="${hasDb ? `Đã nạp ${dsKey}` : `Nạp ${dsKey}`}" title="${hasDb ? `Đã nạp ${dsKey}` : `Nạp ${dsKey}`}">${ic('spark')}<span class="ph-seed-txt">${hasDb ? `✓ ${dsKey}` : `Nạp ${dsKey}`}</span></button>
          <button class="icon" id="phCloseBtn" title="Đóng về SQL Studio (Esc)">${ic('x')}</button>
        </div>
      </header>
      <div class="ph-road">
        <div id="phBackdrop" class="mob-backdrop" hidden></div>
        <aside class="ph-side${sideCollapsed ? ' min' : ''}" id="phSide">
          <div class="fs-shead"><span>${track === 'gis' ? 'PostGIS 11 Level' : 'PostgreSQL 11 Level'}</span><b>${totalPct}%</b></div>
          <div class="ph-ovbox">
            <div class="lr-pmeta"><span>Tổng tiến độ đã tải</span><b>${acTotal}/${allLoaded.length} AC</b></div>
            <div class="lr-pbar"><i style="width:${totalPct}%"></i></div>
          </div>
          <div class="ph-lvlist">${lvCards}</div>
          <div class="ph-sidefoot">
            <button type="button" class="sm" id="phSideLearn">📖 Giáo trình ôn tập (F2)</button>
          </div>
        </aside>
        <main class="ph-lvmain"><div class="ph-inner">${mainInner}</div></main>
      </div>`;

    const bindRows = () => host.querySelectorAll('#phPtblBody tr[data-pid]').forEach(tr => {
      tr.onclick = () => openProblem(tr.dataset.pid, 'desc');
    });
    $('#phCloseBtn', host).onclick = close;
    $('#phGoStudio', host).onclick = close;
    $('#phGoLearn', host).onclick = () => { close(); if (typeof LEARN !== 'undefined') LEARN.open({ track: track === 'gis' ? 'pgis' : 'pg' }); };
    $('#phSideLearn', host).onclick = () => { close(); if (typeof LEARN !== 'undefined') LEARN.open({ track: track === 'gis' ? 'pgis' : 'pg' }); };
    host.querySelectorAll('.ph-trkseg button[data-trk]').forEach(b => {
      b.onclick = async () => {
        const nextT = b.dataset.trk;
        if (nextT === track) return;
        curLevelByTrack[track] = curLevel;
        track = nextT;
        curLevel = curLevelByTrack[track] || 1;
        diffFilter = 'ALL';
        searchQ = '';
        mobSideOpen = false;
        destroyPhMap();
        tablePreviewCache.clear();
        openTables.clear();
        const meta = levelMeta(curLevel);
        if (meta && meta.ready) { try { await loadChunkForLevel(curLevel); } catch (e) { toast(e.message, 'bad'); } }
        renderRoadmap();
      };
    });
    $('#phSideToggle', host).onclick = () => {
      if (isMobile()) { mobSideOpen = !mobSideOpen; syncMobDrawer(host); return; }
      sideCollapsed = !sideCollapsed;
      if ($('#phSide', host)) $('#phSide', host).classList.toggle('min', sideCollapsed);
    };
    if ($('#phBackdrop', host)) $('#phBackdrop', host).onclick = () => { mobSideOpen = false; syncMobDrawer(host); };
    $('#phSeedBtn', host).onclick = async () => { if (await ensurePgRoadmap()) renderRoadmap(); };
    if ($('#phSeedTop', host)) $('#phSeedTop', host).onclick = async () => { if (await ensurePgRoadmap()) renderRoadmap(); };
    if ($('#phOpenTheory', host)) $('#phOpenTheory', host).onclick = () => {
      const first = allLoaded.find(p => p.level === curLevel);
      if (first) openProblem(first.id, 'theory');
    };
    const chkDet = $('#phChkDetails', host);
    if (chkDet) chkDet.ontoggle = () => { chkOpen = chkDet.open; };
    const srch = $('#phSearch', host);
    if (srch) srch.oninput = () => {
      searchQ = srch.value;
      const tb = $('#phPtblBody', host);
      if (tb) {
        const filtered = filterProblemsList(allLoaded);
        tb.innerHTML = renderProbRows(filtered);
        const cnt = $('#phMatchCnt', host);
        if (cnt) cnt.textContent = searchQ.trim() ? `Tìm toàn bộ: ${filtered.length} bài` : `Hiển thị ${filtered.length} bài`;
        bindRows();
      }
    };
    host.querySelectorAll('.ph-lcard').forEach(b => {
      b.onclick = async () => {
        curLevel = +b.dataset.lv;
        diffFilter = 'ALL';
        searchQ = '';
        mobSideOpen = false;
        const meta = levelMeta(curLevel);
        if (meta.ready) { try { await loadChunkForLevel(curLevel); } catch (e) { toast(e.message, 'bad'); } }
        renderRoadmap();
      };
    });
    host.querySelectorAll('input[data-chk]').forEach(inp => {
      inp.onchange = () => { state.checklist[inp.dataset.chk] = inp.checked; saveSoon(); renderRoadmap(); };
    });
    host.querySelectorAll('button[data-df]').forEach(b => {
      b.onclick = () => { diffFilter = b.dataset.df; renderRoadmap(); };
    });
    if ($('#phStFilter', host)) $('#phStFilter', host).onchange = e => { stFilter = e.target.value; renderRoadmap(); };
    bindRows();
  }

  const validRoadmapTable = tn => activeSchemaDoc().some(x => x.t === tn);

  const hasPgRoadmapLoaded = () => {
    if (!wasmReady() || ENG.kind !== 'pg') return false;
    return track === 'gis'
      ? (!!ENG.gis && schema.some(m => m.name === 'wards') && schema.some(m => m.name === 'raw_poi_dirty'))
      : (schema.some(m => m.name === 'order_items') && schema.some(m => m.name === 'raw_orders_dirty'));
  };

  function renderSchemaTableHtml(doc) {
    if (!doc || !Array.isArray(doc.schema) || !doc.schema.length) {
      return `<span class="ph-schcols">${esc(doc ? doc.cols : '')}</span>`;
    }
    return `<table class="ph-schtbl"><thead><tr><th>Cột</th><th>Kiểu dữ liệu</th><th>Ý nghĩa</th></tr></thead><tbody>` +
      doc.schema.map(([c, t, d]) => `<tr><td><button type="button" class="ph-colins" data-ins="${esc(c)}" title="Bấm để chèn tên cột">${esc(c)}</button></td><td class="ph-schtype">${esc(t)}</td><td>${esc(d)}</td></tr>`).join('') +
      `</tbody></table>`;
  }

  function renderTableCard(tn, isRel) {
    const doc = activeSchemaDoc().find(x => x.t === tn);
    const cached = tablePreviewCache.get(tn);
    const isOpen = openTables.has(tn) && !!cached;
    const prevHtml = isOpen
      ? `<div class="ph-schmeta"><span>Dữ liệu thật: <b>${cached.total}</b> dòng${cached.total > 50 ? ' (xem trước 50 dòng đầu)' : ''}</span><button type="button" class="sm ghost" data-ins="SELECT * FROM ${esc(tn)} LIMIT 20;" title="Chèn SELECT mẫu vào editor">Chèn SELECT</button></div>${renderTableHtml(cached.res, 50)}`
      : '';
    return `<div class="ph-sch${isRel ? ' rel' : ''}">
      <div class="ph-schtop">
        <div class="ph-schinfo">
          <button type="button" class="ph-ins" data-ins="${esc(tn)}" title="Bấm để chèn tên bảng vào editor">Table: ${esc(tn)}</button>
          ${doc && doc.note ? `<small class="ph-schnote" style="flex-basis:auto">${esc(doc.note)}</small>` : ''}
        </div>
        <button type="button" class="sm ph-peekbtn${isOpen ? ' on' : ''}" data-peek="${esc(tn)}" title="Xem dữ liệu thật của bảng">${isOpen ? '🙈 Ẩn dữ liệu' : '👁 Xem dữ liệu'}</button>
      </div>
      ${renderSchemaTableHtml(doc)}
      <div class="ph-schprev" data-prev="${esc(tn)}"${isOpen ? '' : ' hidden'}>${prevHtml}</div>
    </div>`;
  }

  async function fetchTablePreview(tn) {
    if (tablePreviewCache.has(tn)) return tablePreviewCache.get(tn);
    const rs = (await ENG.exec(`SELECT COUNT(*)::int AS _n FROM "${tn}"; SELECT * FROM "${tn}" LIMIT 50;`, false)).results;
    const cnt = rs[0]?.values?.[0]?.[0] ?? (rs[1]?.values?.length || 0);
    const dataRes = rs[1];
    if (!dataRes) throw new Error('Không đọc được dữ liệu bảng ' + tn);
    const entry = { total: Number(cnt), res: dataRes };
    tablePreviewCache.set(tn, entry);
    return entry;
  }

  function paintTablePreviewSlot(slot, btn, entry) {
    slot.hidden = false;
    slot.innerHTML = `<div class="ph-schmeta"><span>Dữ liệu thật: <b>${entry.total}</b> dòng${entry.total > 50 ? ' (xem trước 50 dòng đầu)' : ''}</span><button type="button" class="sm ghost" data-ins="SELECT * FROM ${esc(btn.dataset.peek)} LIMIT 20;" title="Chèn SELECT mẫu vào editor">Chèn SELECT</button></div>${renderTableHtml(entry.res, 50)}`;
    slot.querySelectorAll('[data-ins]').forEach(b => b.onclick = () => phEditor && phEditor.insert(b.dataset.ins));
    btn.classList.add('on');
    btn.textContent = '🙈 Ẩn dữ liệu';
  }

  async function autoPopulateProblemPreviews(prob, box) {
    const reqPid = prob.id;
    if (!hasPgRoadmapLoaded()) return;
    const relTables = (prob.tables || []).filter(validRoadmapTable).slice(0, 3);
    for (const tn of relTables) {
      if (curProbId !== reqPid || leftTab !== 'desc') return;
      const slot = box.querySelector(`.ph-schprev[data-prev="${tn}"]`);
      const btn = box.querySelector(`button[data-peek="${tn}"]`);
      if (!slot || !btn || !slot.hidden) continue;
      try {
        const entry = await fetchTablePreview(tn);
        if (curProbId !== reqPid || leftTab !== 'desc') return;
        openTables.add(tn);
        paintTablePreviewSlot(slot, btn, entry);
      } catch (_) {}
    }
    if (prob.type === 'query' && !expectedPreviewCache.has(prob.id)) {
      try {
        const rs = (await ENG.exec(cleanSql(prob.solution), false)).results;
        const r = rs[rs.length - 1];
        if (curProbId !== reqPid || leftTab !== 'desc') return;
        const expBox = $('#phExpBox', box);
        if (r && expBox) {
          expectedPreviewCache.set(prob.id, r);
          expBox.innerHTML = `<div class="ph-schmeta"><span>Kết quả mẫu đúng: <b>${r.values.length}</b> dòng · <b>${r.columns.length}</b> cột (${r.columns.map(c => `<code>${esc(c)}</code>`).join(', ')})</span></div>${renderTableHtml(r, 25)}`;
        }
      } catch (_) {}
    }
  }

  function bindTableCards(box) {
    box.querySelectorAll('.ph-ins, [data-ins]').forEach(b => {
      b.onclick = () => phEditor && phEditor.insert(b.dataset.ins);
    });
    box.querySelectorAll('button[data-peek]').forEach(btn => {
      btn.onclick = async () => {
        const tn = btn.dataset.peek;
        if (!validRoadmapTable(tn)) return;
        const slot = box.querySelector(`.ph-schprev[data-prev="${tn}"]`);
        if (!slot) return;
        if (openTables.has(tn) && !slot.hidden) {
          openTables.delete(tn);
          slot.hidden = true;
          btn.classList.remove('on');
          btn.textContent = '👁 Xem dữ liệu';
          return;
        }
        if (!tablePreviewCache.has(tn)) {
          if (!(await ensurePgRoadmap())) return;
          btn.disabled = true;
          btn.textContent = 'Đang tải...';
          try {
            await fetchTablePreview(tn);
          } catch (e) {
            slot.hidden = false;
            slot.innerHTML = `<div class="de-diff bad">${esc(e.message || e)}</div>`;
            btn.disabled = false;
            btn.textContent = '👁 Xem dữ liệu';
            return;
          }
          btn.disabled = false;
        }
        openTables.add(tn);
        paintTablePreviewSlot(slot, btn, tablePreviewCache.get(tn));
      };
    });
  }

  /* ---------- Render View 2: LeetCode Problem Solver ---------- */
  function paintLeftPane() {
    const prob = findProblem(curProbId);
    const box = $('#phLeftBody'); if (!box || !prob) return;
    document.querySelectorAll('#phLeftTabs button').forEach(b => b.classList.toggle('on', b.dataset.lt === leftTab));

    if (leftTab === 'desc') {
      const relTables = prob.tables || [];
      const hasData = hasPgRoadmapLoaded();
      const dsKey = activeDatasetKey();
      const docsLen = activeSchemaDoc().length;
      const seedBanner = (!hasData && relTables.length)
        ? `<div class="ph-seednote"><span>Chưa nạp <b>${dsKey}</b> — bấm để tự hiện bảng dữ liệu đầu vào &amp; Output mẫu.</span><button type="button" class="primary sm" id="phDescSeed">⚡ Nạp ngay</button></div>`
        : '';
      const schemaHtml = relTables.length
        ? relTables.map(tn => renderTableCard(tn, true)).join('')
        : `<p class="hint">Bài này dùng bảng tạm hoặc dữ liệu mẫu ngay trong đề. <button type="button" class="sm" id="phJumpTables">Xem ${docsLen} bảng ${dsKey}</button></p>`;
      const prev = expectedPreviewCache.get(prob.id);
      const expHtml = prev
        ? `<div class="ph-schmeta"><span>Kết quả mẫu đúng: <b>${prev.values.length}</b> dòng · <b>${prev.columns.length}</b> cột (${prev.columns.map(c => `<code>${esc(c)}</code>`).join(', ')})</span></div>${renderTableHtml(prev, 25)}`
        : (prob.type === 'query' && hasData
          ? '<p class="hint">Đang tạo ví dụ Output mẫu từ PostgreSQL...</p>'
          : '<p class="hint">Bấm "Xem Output mẫu" để đối chiếu cấu trúc cột &amp; dữ liệu cần trả về từ PostgreSQL.</p>');
      box.innerHTML = `
        <div class="ph-desc">
          <div class="ph-tags"><span>${prob.type === 'state' ? 'DML / State' : prob.type === 'plan' ? 'EXPLAIN Plan' : 'SELECT Query'}</span><span>${prob.orderMatters ? 'Có kiểm thứ tự' : 'Không cần thứ tự'}</span>${(prob.tags || []).map(t => `<span>${esc(t)}</span>`).join('')}</div>
          <div class="ph-sec-h"><h4>1. Yêu cầu bài toán</h4></div>
          <p class="ph-prompt">${fmtProse(prob.prompt)}</p>
          ${prob.edgeCases ? `<div class="ph-edge"><b>⚠ Lưu ý Edge Cases:</b> ${fmtProse(prob.edgeCases)}</div>` : ''}
          <div class="ph-sec-h"><h4>2. Bảng dữ liệu đầu vào (Input)</h4><small class="hint">bấm tên bảng / cột để chèn vào editor</small></div>
          ${seedBanner}
          <div class="ph-schlist">${schemaHtml}</div>
          <div class="ph-sec-h"><h4>3. Output mong đợi (Ví dụ kết quả cần trả về)</h4><button class="sm" id="phLoadExp">👁 Làm mới Output mẫu</button></div>
          <div class="ph-exbox" id="phExpBox">${expHtml}</div>
        </div>`;
      bindTableCards(box);
      if ($('#phDescSeed', box)) $('#phDescSeed', box).onclick = async () => { if (await ensurePgRoadmap()) paintLeftPane(); };
      if ($('#phJumpTables', box)) $('#phJumpTables', box).onclick = () => { leftTab = 'tables'; paintLeftPane(); };
      if (hasData) autoPopulateProblemPreviews(prob, box);
      const le = $('#phLoadExp', box);
      if (le) le.onclick = async () => {
        if (!(await ensurePgRoadmap())) return;
        try {
          let r;
          if (prob.type === 'plan') {
            $('#phExpBox', box).innerHTML = `<p class="hint">Bài tối ưu <b>Query Plan (EXPLAIN ANALYZE)</b>: đạt chuẩn khi kế hoạch thực thi thỏa điều kiện ${[
              prob.noSeqScanOn ? `không còn <code>Seq Scan</code> trên <code>${esc(prob.noSeqScanOn)}</code>` : '',
              prob.mustUseIndexOnly ? 'có <code>Index Only Scan</code>' : (prob.mustUseIndex ? 'có dùng <code>Index Scan / Bitmap Index Scan</code>' : ''),
              prob.mustUseBitmap ? 'có <code>Bitmap Scan</code>' : '',
              prob.noSort ? 'không còn bước <code>Sort</code> riêng' : '',
              prob.rewriteQuery ? 'kết quả dữ liệu khớp đáp án' : ''
            ].filter(Boolean).join(', ')}. Bấm <b>Chạy thử</b> để xem plan thật!</p>`;
            return;
          }
          if (prob.type === 'state') {
            if (prob.expectErrorRe) {
              $('#phExpBox', box).innerHTML = `<p class="hint">Bài kiểm tra ràng buộc: PostgreSQL phải từ chối thao tác và báo lỗi khớp <code>${esc(prob.expectErrorRe)}</code>.</p>`;
              return;
            }
            const rs = await runStateSandbox(prob, prob.solution, prob.verifySql);
            r = rs[rs.length - 1];
          } else {
            const rs = (await ENG.exec(cleanSql(prob.solution), false)).results;
            r = rs[rs.length - 1];
          }
          if (r) {
            expectedPreviewCache.set(prob.id, r);
            $('#phExpBox', box).innerHTML = `<div class="ph-schmeta"><span>Kết quả mẫu đúng: <b>${r.values.length}</b> dòng · <b>${r.columns.length}</b> cột (${r.columns.map(c => `<code>${esc(c)}</code>`).join(', ')})</span></div>${renderTableHtml(r, 25)}`;
          }
        } catch (e) { $('#phExpBox', box).innerHTML = `<div class="de-diff bad">${esc(e.message)}</div>`; }
      };
    } else if (leftTab === 'tables') {
      const docs = activeSchemaDoc();
      const dsKey = activeDatasetKey();
      const relSet = new Set(prob.tables || []);
      const relList = docs.filter(x => relSet.has(x.t));
      const restList = docs.filter(x => !relSet.has(x.t));
      box.innerHTML = `<div class="ph-desc">
        <p class="hint" style="margin:0 0 8px">Bấm <b>tên bảng / cột</b> để chèn vào editor, hoặc bấm <b>👁 Xem dữ liệu</b> để xem trước tối đa 50 dòng trực tiếp từ PostgreSQL.</p>
        ${relList.length ? `<h4>Bảng liên quan bài này (${relList.length})</h4><div class="ph-schlist">${relList.map(x => renderTableCard(x.t, true)).join('')}</div>` : ''}
        <h4>${relList.length ? `Các bảng còn lại của ${dsKey}` : `${docs.length} bảng dữ liệu chuẩn ${dsKey}`} (${restList.length})</h4>
        <div class="ph-schlist">${restList.map(x => renderTableCard(x.t, false)).join('')}</div>
      </div>`;
      bindTableCards(box);
    } else if (leftTab === 'theory') {
      const th = loadedTheory(prob.level);
      const chkHtml = activeChecklist().map((txt, i) => {
        const k = chkKey(prob.level, i);
        return `<label class="ph-chk"><input type="checkbox" data-chk="${k}" ${state.checklist[k] ? 'checked' : ''}><span>${esc(txt)}</span></label>`;
      }).join('');
      if (!th) { box.innerHTML = '<p class="empty">Chưa có bài giảng cho Level này.</p>'; return; }
      box.innerHTML = `<div class="ph-theory">
        <h3>${esc(th.headline)}</h3>
        ${th.sections.map(sec => `
          <section class="ph-tsec">
            <h4>${esc(sec.title)}</h4>
            ${(sec.paragraphs || []).map(p => `<p>${fmtProse(p)}</p>`).join('')}
            ${(sec.bullets || []).length ? `<ul>${sec.bullets.map(b => `<li>${fmtProse(b)}</li>`).join('')}</ul>` : ''}
            ${sec.table ? `<div class="lr-tblwrap"><table class="lr-tbl"><thead><tr>${sec.table.headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${sec.table.rows.map(r => `<tr>${r.map((c, ci) => `<td>${ci === 0 ? `<b>${fmtProse(c)}</b>` : fmtProse(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}
            ${sec.code ? `<div class="ph-excode"><pre class="lr-code"><code>${hl(sec.code)}</code></pre><button class="sm" data-runex="${esc(sec.code)}">▶ Đưa vào Editor</button></div>` : ''}
          </section>`).join('')}
        <div class="ph-chkbox"><h4>Checklist Level ${prob.level}</h4><div class="ph-chkgrid">${chkHtml}</div></div>
      </div>`;
      box.querySelectorAll('button[data-runex]').forEach(b => {
        b.onclick = () => { if (phEditor) { phEditor.set(b.dataset.runex); phEditor.ta.focus(); } };
      });
      box.querySelectorAll('input[data-chk]').forEach(inp => {
        inp.onchange = () => { state.checklist[inp.dataset.chk] = inp.checked; saveSoon(); };
      });
    } else if (leftTab === 'hints') {
      const unlocked = state.hintsOpen[prob.id] || 0;
      const hints = prob.hints || [];
      box.innerHTML = `<div class="ph-hints">
        <p class="hint">Mở từng gợi ý để tự tư duy trước khi xem lời giải.</p>
        ${hints.map((h, i) => i < unlocked
          ? `<div class="ph-hcard"><b>Gợi ý ${i + 1}:</b> ${fmtProse(h)}</div>`
          : `<button class="sm" data-uh="${i + 1}">💡 Mở Gợi ý ${i + 1}</button>`).join('') || '<p class="empty">Chưa có gợi ý.</p>'}
      </div>`;
      box.querySelectorAll('[data-uh]').forEach(b => {
        b.onclick = () => { state.hintsOpen[prob.id] = Math.max(unlocked, +b.dataset.uh); saveSoon(); paintLeftPane(); };
      });
    } else {
      box.innerHTML = `<div class="ph-sol">
        <div class="ph-exphead"><h4>Lời giải chuẩn (PostgreSQL)</h4><div style="display:flex;gap:6px"><button class="sm" id="phCopySol">Copy SQL</button><button class="sm primary" id="phLoadSol">Nạp vào Editor</button></div></div>
        <pre class="lr-code"><code>${hl(prob.solution)}</code></pre>
        ${prob.explanation ? `<div class="ph-edge"><b>🧠 Giải thích tư duy:</b> ${fmtProse(prob.explanation)}</div>` : ''}
      </div>`;
      $('#phCopySol', box).onclick = async () => toast(await copyText(prob.solution) ? 'Đã copy lời giải' : 'Không copy được', 'ok');
      $('#phLoadSol', box).onclick = () => { if (phEditor) { phEditor.set(prob.solution); state.drafts[prob.id] = prob.solution; saveSoon(); phEditor.ta.focus(); } };
    }
    box.scrollTop = 0;
  }

  function paintResultPane() {
    const body = $('#phResBody'); if (!body) return;
    const mapBtn = $('#phResTabs button[data-rt="map"]');
    const geoCnt = lastResObj && Array.isArray(lastResObj.geo) ? lastResObj.geo.length : 0;
    if (mapBtn) mapBtn.textContent = geoCnt ? `Bản đồ (${geoCnt})` : 'Bản đồ';
    const subsBtn = $('#phResTabs button[data-rt="subs"]');
    if (subsBtn) subsBtn.textContent = `Lịch sử (${(state.subs[curProbId] || []).length})`;
    document.querySelectorAll('#phResTabs button').forEach(b => b.classList.toggle('on', b.dataset.rt === resTab));
    if (resTab === 'map') {
      let mh = $('#phMapHost', body);
      if (!mh) {
        body.innerHTML = '<div id="phMapHost" class="ph-mapwrap"></div>';
        mh = $('#phMapHost', body);
      }
      if (!phMap && typeof makeMap === 'function') phMap = makeMap(mh);
      if (phMap) {
        phMap.show(lastResObj || { columns: [], values: [] });
        setTimeout(() => phMap && phMap.refresh(), 60);
      } else {
        mh.innerHTML = '<p class="empty">Mô-đun bản đồ chưa sẵn sàng.</p>';
      }
      return;
    }
    if (phMap) destroyPhMap();
    if (resTab === 'out') body.innerHTML = lastOutHtml;
    else if (resTab === 'diff') body.innerHTML = lastDiffHtml;
    else {
      const subs = state.subs[curProbId] || [];
      body.innerHTML = subs.length
        ? `<div class="ph-subs">${subs.map(s => `<div class="ph-sub ${s.ok ? 'ok' : 'bad'}"><b>${s.ok ? '✓ AC' : '✗ WA'}</b><span>${s.ms} ms</span><span class="hint">${new Date(s.t).toLocaleTimeString('vi-VN')}</span><em>${esc(s.reason || '')}</em></div>`).join('')}</div>`
        : '<p class="empty">Chưa có lịch sử nộp bài cho câu này.</p>';
    }
  }

  function openProblem(pid, tab = 'desc') {
    const prob = findProblem(pid); if (!prob) return;
    destroyPhMap();
    lastResObj = null;
    view = 'solve'; curProbId = prob.id; curLevel = prob.level; leftTab = tab; resTab = 'out'; mobSolveTab = 'desc'; mobSideOpen = false;
    lastVerdict = null;
    lastOutHtml = '<p class="empty">Bấm <b>Chạy thử (Ctrl+Enter)</b> để xem kết quả hoặc <b>Nộp bài</b> để chấm tự động.</p>';
    lastDiffHtml = '<p class="empty">Chưa có lần nộp bài nào cho câu này.</p>';
    const host = $('#phRoot'); if (!host) return;
    const sameLv = loadedProblems().filter(p => p.level === prob.level);
    const idx = sameLv.findIndex(p => p.id === prob.id);
    const prevP = idx > 0 ? sameLv[idx - 1] : null;
    const nextP = idx < sameLv.length - 1 ? sameLv[idx + 1] : null;
    const dm = diffMeta(prob.diff);
    const isRev = !!state.review[prob.id];

    host.innerHTML = `
      <header class="fs-head ph-top">
        <div class="fs-left ph-brand">
          <div class="fs-brand">${LOGO_SVG}<span>SQLab</span></div>
          <button class="sm" id="phBackBtn">← Lộ trình L${prob.level}</button>
          <span class="mono ph-pid">${esc(prob.id)}</span>
          <b class="ph-ptitle">${esc(prob.title)}</b>
          <span class="ph-diff ${dm.cls}">${esc(dm.label)}</span>
          <span id="phVerdict" class="ph-verdict" hidden></span>
        </div>
        <div class="fs-right ph-topacts">
          <button class="sm" id="phSolveLearn" title="Mở Giáo trình ôn tập (F2)">Kiến thức</button>
          <button class="sm${isRev ? ' on' : ''}" id="phRevBtn" title="Đánh dấu cần ôn lại">${isRev ? '★ Cần ôn' : '☆ Đánh dấu ôn'}</button>
          <button class="sm" id="phPrevP" ${prevP ? '' : 'disabled'}>◀ Trước</button>
          <button class="sm" id="phNextP" ${nextP ? '' : 'disabled'}>Sau ▶</button>
          <button class="icon" id="phCloseBtn" title="Đóng về SQL Studio (Esc)">${ic('x')}</button>
        </div>
      </header>
      <div class="ph-mobtabs" id="phMobTabs" role="tablist" aria-label="Chuyển khung làm bài">
        <button type="button" data-mt="desc" class="on">Đề bài</button>
        <button type="button" data-mt="code">Code SQL</button>
        <button type="button" data-mt="res">Kết quả</button>
      </div>
      <div class="ph-solve mob-t-${mobSolveTab}">
        <section class="ph-left">
          <div class="tabs" id="phLeftTabs">
            <button data-lt="desc" class="${leftTab === 'desc' ? 'on' : ''}">Đề bài</button>
            <button data-lt="tables" class="${leftTab === 'tables' ? 'on' : ''}">Bảng (${activeSchemaDoc().length})</button>
            <button data-lt="theory" class="${leftTab === 'theory' ? 'on' : ''}">Kiến thức L${prob.level}</button>
            <button data-lt="hints" class="${leftTab === 'hints' ? 'on' : ''}">Gợi ý (${(prob.hints || []).length})</button>
            <button data-lt="sol" class="${leftTab === 'sol' ? 'on' : ''}">Lời giải</button>
          </div>
          <div id="phLeftBody" class="ph-lbody"></div>
        </section>
        <section class="ph-right">
          <div class="tool ph-edbar">
            <button class="sm" id="phRunBtn" title="Chạy thử (Ctrl+Enter)">▶ Chạy thử</button>
            <button class="primary sm" id="phSubBtn" title="Chấm đáp án tự động">✔ Nộp bài (Submit)</button>
            <button class="ghost sm" id="phResetBtn" title="Khôi phục code khởi đầu">↺ Mẫu</button>
            <button class="ghost sm" id="phFmtBtn" title="Định dạng SQL">Định dạng</button>
            <span class="sp"></span>
            <span class="hint">${track === 'gis' ? 'PostGIS · Ctrl+Enter chạy' : 'PostgreSQL · Ctrl+Enter chạy'}</span>
          </div>
          <div id="phEdHost" class="edhost ph-edhost"></div>
          <div class="ph-res">
            <div class="tabs" id="phResTabs">
              <button data-rt="out" class="on">Kết quả chạy</button>
              <button data-rt="map">Bản đồ</button>
              <button data-rt="diff">Diff Đáp án</button>
              <button data-rt="subs">Lịch sử (${(state.subs[prob.id] || []).length})</button>
            </div>
            <div id="phResBody" class="ph-rbody"></div>
          </div>
        </section>
      </div>`;

    phEditor = makeEditor($('#phEdHost', host), {
      name: prob.id,
      placeholder: '-- Viết truy vấn PostgreSQL giải bài này...',
      onRun: () => runUserSql(false),
      onRunStmt: () => runUserSql(false)
    });
    phEditor.onChange = t => { state.drafts[prob.id] = t; saveSoon(); };
    phEditor.load(state.drafts[prob.id] !== undefined ? state.drafts[prob.id] : (prob.starter || ''));

    $('#phBackBtn', host).onclick = () => { destroyPhMap(); view = 'roadmap'; phEditor = null; renderRoadmap(); };
    $('#phCloseBtn', host).onclick = close;
    if ($('#phSolveLearn', host)) $('#phSolveLearn', host).onclick = () => { close(); if (typeof LEARN !== 'undefined') LEARN.open({ track: track === 'gis' ? 'pgis' : 'pg' }); };
    $('#phRevBtn', host).onclick = () => {
      state.review[prob.id] = !state.review[prob.id];
      saveSoon();
      const b = $('#phRevBtn', host);
      b.classList.toggle('on', !!state.review[prob.id]);
      b.textContent = state.review[prob.id] ? '★ Cần ôn' : '☆ Đánh dấu ôn';
    };
    if (prevP) $('#phPrevP', host).onclick = () => openProblem(prevP.id, 'desc');
    if (nextP) $('#phNextP', host).onclick = () => openProblem(nextP.id, 'desc');
    $('#phLeftTabs', host).onclick = e => { const b = e.target.closest('button[data-lt]'); if (b) { leftTab = b.dataset.lt; paintLeftPane(); } };
    $('#phResTabs', host).onclick = e => { const b = e.target.closest('button[data-rt]'); if (b) { resTab = b.dataset.rt; paintResultPane(); } };
    if ($('#phMobTabs', host)) $('#phMobTabs', host).onclick = e => {
      const b = e.target.closest('button[data-mt]'); if (!b) return;
      mobSolveTab = b.dataset.mt;
      syncMobSolveTab(host);
    };
    $('#phRunBtn', host).onclick = () => runUserSql(false);
    $('#phSubBtn', host).onclick = () => runUserSql(true);
    $('#phResetBtn', host).onclick = () => { phEditor.set(prob.starter || ''); state.drafts[prob.id] = prob.starter || ''; saveSoon(); };
    $('#phFmtBtn', host).onclick = () => phEditor.format();

    paintLeftPane();
    paintResultPane();
    syncSolveHeader();
    syncMobSolveTab(host);
    if (!isMobile()) phEditor.ta.focus();
  }

  async function open(opts = {}) {
    const modal = $('#practiceModal'); if (!modal) return;
    if (typeof LEARN !== 'undefined' && $('#learnModal') && !$('#learnModal').hidden) LEARN.close();
    modal.hidden = false;
    if (opts.track === 'gis' || opts.track === 'pg') { track = opts.track; curLevel = curLevelByTrack[track] || 1; }
    if (opts.level) { curLevel = opts.level; curLevelByTrack[track] = curLevel; }
    const host = $('#phRoot');
    if (!loadedProblems().length && host) host.innerHTML = `<div style="padding:40px;text-align:center" class="hint">Đang tải bộ bài tập ${track === 'gis' ? 'PostGIS' : 'PostgreSQL'}...</div>`;
    try { await loadChunkForLevel(curLevel); }
    catch (err) { if (host) host.innerHTML = `<div style="padding:40px;text-align:center" class="hint">${esc(err.message)}</div>`; return; }
    if (modal.hidden) return;
    if (opts.problemId && findProblem(opts.problemId)) openProblem(opts.problemId, opts.tab || 'desc');
    else { destroyPhMap(); view = 'roadmap'; phEditor = null; renderRoadmap(); }
  }

  function close() {
    destroyPhMap();
    mobSideOpen = false;
    if ($('#practiceModal')) $('#practiceModal').hidden = true;
    phEditor = null;
    if (typeof lastEd !== 'undefined' && typeof editors !== 'undefined' && editors.query) lastEd = editors.query;
  }

  function exportStateJson() { return JSON.stringify(state); }
  function importStateJson(raw) {
    try {
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (parsed && typeof parsed === 'object') {
        state = { ...mkState(), ...parsed };
        const fn = typeof wsSet === 'function' ? wsSet : LS.set;
        fn(STATE_KEY, JSON.stringify(state));
      }
    } catch (e) {}
  }

  return { open, close, ensurePgRoadmap, exportStateJson, importStateJson, getState: () => state };
})();
