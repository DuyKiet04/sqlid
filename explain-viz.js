'use strict';
/* Visual EXPLAIN ANALYZE đa Engine: Adapter riêng cho PostgreSQL (JSON), DuckDB (JSON/Text), SQLite (EXPLAIN QUERY PLAN) */

const EXPLAIN_VIZ = (() => {
  let lastReport = null;
  let showRaw = false;

  const stripExplainPrefix = sql => String(sql || '').trim()
    .replace(/^explain\s+(?:\([^)]*\)\s+|analyze\s+|query\s+plan\s+|verbose\s+)*/i, '')
    .replace(/;+\s*$/, '');

  function parsePgNode(n) {
    if (!n) return null;
    const loops = n['Actual Loops'] || 1;
    const totalMs = typeof n['Actual Total Time'] === 'number' ? +(n['Actual Total Time'] * loops).toFixed(3) : null;
    const children = (n.Plans || []).map(parsePgNode).filter(Boolean);
    const childMs = children.reduce((s, c) => s + (c.totalMs || 0), 0);
    const selfMs = totalMs !== null ? +Math.max(0, totalMs - childMs).toFixed(3) : null;
    const estRows = n['Plan Rows'] ?? null;
    const actRows = typeof n['Actual Rows'] === 'number' ? n['Actual Rows'] * loops : null;
    const removed = (n['Rows Removed by Filter'] || 0) + (n['Rows Removed by Join Filter'] || 0) + (n['Rows Removed by Index Recheck'] || 0);
    const conds = [n['Index Cond'], n['Hash Cond'], n['Merge Cond'], n['Join Filter'], n['Filter'], n['Recheck Cond']].filter(Boolean).join(' · ');
    const opLabel = n['Node Type'] + (n['Join Type'] ? ` (${n['Join Type']})` : '');
    const warns = [];
    if (/Seq Scan/i.test(n['Node Type']) && removed > Math.max(50, (actRows || 0) * 2)) {
      warns.push(`Đọc tuần tự bỏ qua ${removed.toLocaleString('vi-VN')} dòng — ứng cử viên tạo Index`);
    }
    if (estRows && actRows !== null && Math.max(estRows / Math.max(1, actRows), actRows / Math.max(1, estRows)) >= 10) {
      warns.push(`Ước lượng planner lệch >10x (${estRows} vs ${actRows}) — nên chạy ANALYZE`);
    }
    if (n['Sort Space Type'] === 'Disk') warns.push('Sort bị tràn RAM xuống ổ đĩa (Disk merge)');
    return {
      op: opLabel,
      table: n['Relation Name'] ? (n['Schema'] && n['Schema'] !== 'public' ? n['Schema'] + '.' : '') + n['Relation Name'] : null,
      alias: n['Alias'] || null,
      index: n['Index Name'] || null,
      cond: conds || null,
      estRows, actRows, loops, totalMs, selfMs,
      removedRows: removed || 0,
      buffersHit: n['Shared Hit Blocks'] || 0,
      buffersRead: n['Shared Read Blocks'] || 0,
      sortMethod: n['Sort Method'] ? `${n['Sort Method']}${n['Sort Space Type'] ? ' (' + n['Sort Space Type'] + ')' : ''}` : null,
      warns,
      children
    };
  }

  function parseDuckNode(n) {
    if (!n) return null;
    const op = n.operator_name || n.name || 'OPERATOR';
    const children = (n.children || []).map(parseDuckNode).filter(Boolean);
    const rawMs = typeof n.operator_timing === 'number' ? +(n.operator_timing * 1000).toFixed(3)
      : (typeof n.timing === 'number' ? +(n.timing * 1000).toFixed(3) : null);
    const actRows = n.operator_cardinality ?? n.cardinality ?? null;
    const extra = n.extra_info || {};
    const table = extra['Table'] || extra['table'] || (typeof extra === 'string' && /Table:\s*(\S+)/i.exec(extra)?.[1]) || null;
    const filter = extra['Filters'] || extra['Filter'] || null;
    const warns = [];
    if (/SEQ_SCAN/i.test(op) && filter && (actRows || 0) >= 0) warns.push('DuckDB lọc tuần tự (ZoneMap / Filter Pushdown)');
    return {
      op, table, index: null,
      cond: filter ? (Array.isArray(filter) ? filter.join(' AND ') : String(filter)) : null,
      estRows: null, actRows, loops: 1,
      totalMs: rawMs !== null ? +(rawMs + children.reduce((s, c) => s + (c.totalMs || 0), 0)).toFixed(3) : null,
      selfMs: rawMs,
      removedRows: 0, buffersHit: 0, buffersRead: 0,
      warns, children
    };
  }

  function parseSqliteEqp(rows) {
    const map = new Map();
    const roots = [];
    for (const [id, parent, , detail] of rows) {
      const txt = String(detail || '');
      const mScan = /^SCAN\s+(?:TABLE\s+)?(\S+)/i.exec(txt);
      const mSearch = /^SEARCH\s+(?:TABLE\s+)?(\S+)\s+USING\s+(?:COVERING\s+)?INDEX\s+(\S+)/i.exec(txt);
      const mAuto = /^SEARCH\s+(?:TABLE\s+)?(\S+)\s+USING\s+AUTOMATIC\s+/i.exec(txt);
      const isTemp = /TEMP B-TREE/i.test(txt);
      const warns = [];
      let op = txt.split(' (')[0];
      if (mScan && !/SUBQUERY|CO-ROUTINE/i.test(txt)) { op = 'SCAN (Full Table)'; warns.push(`Quét toàn bộ bảng ${mScan[1]} (không dùng Index)`); }
      else if (mSearch) op = /COVERING/i.test(txt) ? 'COVERING INDEX SEARCH' : 'INDEX SEARCH';
      else if (mAuto) { op = 'AUTOMATIC TRANSIENT INDEX'; warns.push('SQLite phải tự tạo index tạm lúc chạy — nên tạo Index cố định'); }
      else if (isTemp) { op = txt; warns.push('Phải dùng B-Tree tạm để SORT / GROUP BY — cân nhắc tạo Index theo cột ORDER/GROUP'); }
      const node = {
        id, parent, op,
        table: (mScan?.[1] || mSearch?.[1] || mAuto?.[1] || null),
        index: mSearch?.[2] || null,
        cond: txt,
        estRows: null, actRows: null, loops: 1, totalMs: null, selfMs: null,
        removedRows: 0, buffersHit: 0, buffersRead: 0, warns, children: []
      };
      map.set(id, node);
    }
    for (const n of map.values()) {
      if (map.has(n.parent)) map.get(n.parent).children.push(n);
      else roots.push(n);
    }
    return roots.length === 1 ? roots[0] : { op: 'QUERY PLAN', children: roots, warns: [], buffersHit: 0, buffersRead: 0, removedRows: 0 };
  }

  function collectInsights(node, list, hints) {
    if (!node) return;
    list.push(node);
    if (/Seq Scan|SCAN \(Full Table\)/i.test(node.op) && node.table && (node.removedRows > 20 || /SQLite/i.test(lastReport?.engineLabel || ''))) {
      const colMatch = node.cond ? [...node.cond.matchAll(/\b([a-z_][a-z0-9_]*)\s*(?:=|>|<|>=|<=)/gi)].map(m => m[1]).filter(c => c !== node.table).slice(0, 2) : [];
      if (colMatch.length) hints.push(`Gợi ý Index cho "${node.table}": CREATE INDEX idx_${node.table}_${colMatch.join('_')} ON ${ident(node.table)} (${colMatch.map(ident).join(', ')});`);
    }
    node.warns.forEach(w => { if (!hints.includes(w)) hints.push(w); });
    (node.children || []).forEach(c => collectInsights(c, list, hints));
  }

  async function runExplainForSql(rawSql) {
    if (!wasmReady()) return toast('Engine chưa sẵn sàng', 'bad');
    const stms = splitStatements(rawSql || '').filter(s => blankLit(s.text).trim());
    if (!stms.length) return toast('Chưa có câu lệnh SQL để phân tích Plan', 'bad');
    const targetSql = stripExplainPrefix(stms[stms.length - 1].text);
    if (!targetSql) return toast('Câu lệnh EXPLAIN đang trống', 'bad');

    if (ENG.kind === 'mysql') {
      lastReport = {
        engine: 'mysql', engineLabel: 'MySQL / JS-SQL (AlaSQL)', sql: targetSql,
        unsupported: 'MySQL / JS-SQL (AlaSQL) chạy in-memory JavaScript nên không có Query Optimizer / EXPLAIN ANALYZE tree thật. Hãy chuyển database sang PostgreSQL hoặc DuckDB để xem Visual EXPLAIN ANALYZE chi tiết!'
      };
      render();
      if (typeof showBottom === 'function') showBottom('plan');
      return;
    }

    const isDml = /^\s*(?:insert|update|delete|merge)\b/i.test(blankLit(targetSql));
    try {
      if (ENG.kind === 'pg') {
        const expSql = `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ${targetSql}`;
        let res;
        if (isDml) {
          // Bọc ROLLBACK để phân tích DML mà không biến đổi dữ liệu thật
          const all = await ENG.exec(`BEGIN;\n${expSql};\nROLLBACK;`, false);
          res = all.results[0];
        } else {
          res = (await ENG.exec(expSql, false)).results[0];
        }
        const cell = res?.values?.[0]?.[0];
        const arr = typeof cell === 'string' ? JSON.parse(cell) : cell;
        const doc = Array.isArray(arr) ? arr[0] : arr;
        const root = parsePgNode(doc.Plan);
        lastReport = {
          engine: 'pg', engineLabel: 'PostgreSQL (JSON Plan)', sql: targetSql,
          execMs: doc['Execution Time'] ?? root?.totalMs ?? 0,
          planMs: doc['Planning Time'] ?? null,
          root, raw: JSON.stringify(doc, null, 2)
        };
      } else if (ENG.kind === 'duckdb') {
        let root = null, rawText = '', execMs = null;
        try {
          const res = (await ENG.exec(`EXPLAIN (ANALYZE, FORMAT JSON) ${targetSql}`, false)).results[0];
          const val = res?.values?.[0]?.[1] ?? res?.values?.[0]?.[0];
          const parsed = typeof val === 'string' ? JSON.parse(val) : val;
          rawText = JSON.stringify(parsed, null, 2);
          execMs = typeof parsed.latency === 'number' ? +(parsed.latency * 1000).toFixed(3) : null;
          root = parseDuckNode(Array.isArray(parsed.children) ? (parsed.children[0] || parsed) : parsed);
          if (execMs === null && root) execMs = root.totalMs;
        } catch (e) {
          const r2 = (await ENG.exec(`EXPLAIN ANALYZE ${targetSql}`, false)).results[0];
          rawText = (r2?.values || []).map(row => row.join(' | ')).join('\n');
          root = { op: 'DUCKDB EXPLAIN ANALYZE', cond: 'Xem chi tiết Raw Tree bên dưới', warns: [], children: [], buffersHit: 0, buffersRead: 0, removedRows: 0 };
        }
        lastReport = { engine: 'duckdb', engineLabel: 'DuckDB OLAP Plan', sql: targetSql, execMs, planMs: null, root, raw: rawText };
      } else {
        const res = (await ENG.exec(`EXPLAIN QUERY PLAN ${targetSql}`, false)).results[0];
        const root = parseSqliteEqp(res?.values || []);
        lastReport = {
          engine: 'sqlite', engineLabel: 'SQLite EXPLAIN QUERY PLAN', sql: targetSql,
          execMs: null, planMs: null, root,
          raw: (res?.values || []).map(r => `[id=${r[0]} parent=${r[1]}] ${r[3]}`).join('\n')
        };
      }
      render();
      if (typeof showBottom === 'function') showBottom('plan');
    } catch (err) {
      toast('Không phân tích được Plan: ' + err.message, 'bad');
    }
  }

  function tryParseExistingExplainResult(sql, res) {
    if (!sql || !res || !res.values || !res.values.length) return false;
    if (!/^\s*explain\b/i.test(blankLit(sql))) return false;
    const cell = res.values[0][0];
    try {
      if (ENG.kind === 'pg') {
        const arr = typeof cell === 'string' && /^\s*\[/.test(cell) ? JSON.parse(cell) : (Array.isArray(cell) ? cell : null);
        if (arr && arr[0] && arr[0].Plan) {
          lastReport = { engine: 'pg', engineLabel: 'PostgreSQL (JSON Plan)', sql, execMs: arr[0]['Execution Time'] ?? null, planMs: arr[0]['Planning Time'] ?? null, root: parsePgNode(arr[0].Plan), raw: JSON.stringify(arr[0], null, 2) };
          render();
          return true;
        }
      } else if (ENG.kind === 'sqlite' && res.columns.join(',').toLowerCase() === 'id,parent,notused,detail') {
        lastReport = { engine: 'sqlite', engineLabel: 'SQLite EXPLAIN QUERY PLAN', sql, execMs: null, planMs: null, root: parseSqliteEqp(res.values), raw: res.values.map(r => r.join(' | ')).join('\n') };
        render();
        return true;
      }
    } catch (e) {}
    return false;
  }

  function renderNode(n, totalMs, depth = 0) {
    const pct = totalMs && n.selfMs !== null ? Math.min(100, Math.round((n.selfMs / Math.max(0.001, totalMs)) * 100))
      : totalMs && n.totalMs !== null ? Math.min(100, Math.round((n.totalMs / Math.max(0.001, totalMs)) * 100)) : 0;
    const heat = pct >= 45 || n.warns.length ? 'hot' : pct >= 20 ? 'warm' : 'cool';
    const meta = [];
    if (n.table) meta.push(`<span>Bảng: <b>${esc(n.table)}</b></span>`);
    if (n.index) meta.push(`<span>Index: <b>${esc(n.index)}</b></span>`);
    if (n.actRows !== null && n.actRows !== undefined) meta.push(`<span>Thực tế: <b>${n.actRows} dòng</b>${n.estRows !== null ? ` (ước lượng ${n.estRows})` : ''}</span>`);
    if (n.removedRows) meta.push(`<span class="bad-txt">Loại bỏ sau filter: <b>${n.removedRows}</b></span>`);
    if (n.buffersHit || n.buffersRead) meta.push(`<span>Buffers: hit ${n.buffersHit} / read ${n.buffersRead}</span>`);
    if (n.sortMethod) meta.push(`<span>Sort: ${esc(n.sortMethod)}</span>`);

    return `<div class="ep-node ${heat}" style="--d:${depth}">
      <div class="ep-nh">
        <span class="ep-op">${esc(n.op)}</span>
        ${n.selfMs !== null ? `<span class="ep-ms">${n.selfMs} ms <small>(${pct}%)</small></span>` : ''}
      </div>
      ${totalMs && n.selfMs !== null ? `<div class="ep-bar"><i style="width:${pct}%"></i></div>` : ''}
      ${meta.length ? `<div class="ep-meta">${meta.join('')}</div>` : ''}
      ${n.cond ? `<div class="ep-cond"><code>${esc(n.cond)}</code></div>` : ''}
      ${n.warns.length ? `<div class="ep-warns">${n.warns.map(w => `<div>⚠ ${esc(w)}</div>`).join('')}</div>` : ''}
      ${(n.children || []).length ? `<div class="ep-kids">${n.children.map(c => renderNode(c, totalMs, depth + 1)).join('')}</div>` : ''}
    </div>`;
  }

  function render() {
    const box = $('#bPlan'); if (!box) return;
    if (!lastReport) {
      box.innerHTML = '<div class="ep-empty"><p>Bấm nút <b>Plan (EXPLAIN)</b> trên thanh Truy vấn hoặc chạy <code>EXPLAIN ANALYZE SELECT ...</code> để xem cây kế hoạch thực thi trực quan.</p></div>';
      return;
    }
    if (lastReport.unsupported) {
      box.innerHTML = `<div class="ep-empty"><p>${esc(lastReport.unsupported)}</p>${typeof openChangeEngineModal === 'function' ? '<button class="primary sm" id="epSwitchEng">Đổi Engine sang PostgreSQL / DuckDB</button>' : ''}</div>`;
      if ($('#epSwitchEng', box)) $('#epSwitchEng', box).onclick = openChangeEngineModal;
      return;
    }
    const flat = [], hints = [];
    collectInsights(lastReport.root, flat, hints);
    const totalMs = lastReport.execMs || lastReport.root?.totalMs || 0;
    let h = `<div class="ep-head">
      <div class="ep-kpis">
        <span class="ep-kpi">Engine: <b>${esc(lastReport.engineLabel)}</b></span>
        ${lastReport.execMs !== null ? `<span class="ep-kpi">Execution: <b>${Number(lastReport.execMs).toFixed(2)} ms</b></span>` : ''}
        ${lastReport.planMs !== null ? `<span class="ep-kpi">Planning: <b>${Number(lastReport.planMs).toFixed(2)} ms</b></span>` : ''}
        <span class="ep-kpi">Số node: <b>${flat.length}</b></span>
      </div>
      <button class="sm" id="epToggleRaw">${showRaw ? 'Xem Cây trực quan' : 'Xem Raw Output'}</button>
    </div>`;
    if (hints.length) {
      h += `<div class="ep-hints"><b>Gợi ý Tối ưu Query &amp; Index:</b>${hints.map(x => `<div>• ${esc(x)}</div>`).join('')}</div>`;
    }
    if (showRaw) {
      h += `<pre class="ep-raw">${esc(lastReport.raw || '')}</pre>`;
    } else {
      h += `<div class="ep-tree">${renderNode(lastReport.root, totalMs, 0)}</div>`;
    }
    box.innerHTML = h;
    if ($('#epToggleRaw', box)) $('#epToggleRaw', box).onclick = () => { showRaw = !showRaw; render(); };
  }

  return { runExplainForSql, tryParseExistingExplainResult, render, parsePgNode, parseSqliteEqp, parseDuckNode };
})();
