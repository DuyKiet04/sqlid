'use strict';
/* Pipeline Studio: Data Lineage DAG + Pipeline Runner + Incremental Load & Idempotency Lab + CDC Debezium Simulator */

const PIPELINE = (() => {
  let dagState = { nodes: [], edges: [], order: [], cycle: false, runStatus: new Map() };
  let incDay = 0;
  let cdcSeq = 0;
  let lastIdemReport = null;

  const translateDbtRefs = sql => String(sql || '').replace(/\{\{\s*ref\s*\(\s*['"]([^'"]+)['"]\s*\)\s*\}\}/gi, (_, n) => ident(n));

  /* ---------- 1. Data Lineage DAG Analyzer ---------- */
  function analyzeTabSql(tab) {
    const raw = translateDbtRefs(tab.text || '');
    const b = blankLit(raw);
    const writes = new Set();
    const reads = new Set();

    // Phát hiện bảng/view được tạo hoặc ghi bởi tab
    const wRe = /\b(?:create\s+(?:or\s+replace\s+)?(?:(?:temp|temporary)\s+)?(?:table|view)\s+(?:if\s+not\s+exists\s+)?|insert\s+into\s+|merge\s+into\s+|update\s+)("[^"]+"|`[^`]+`|[A-Za-z_]\w*(?:\.(?:"[^"]+"|\w+))?)/gi;
    let m;
    while ((m = wRe.exec(b))) {
      const n = m[1].replace(/["`]/g, '').split('.').pop();
      if (n) writes.add(n);
    }

    // Phát hiện nguồn phụ thuộc: FROM / JOIN / USING / -- depends:
    const depRe = /--\s*depends\s*:\s*([^\n]+)/gi;
    while ((m = depRe.exec(raw))) {
      m[1].split(/[,\s]+/).map(x => x.trim().replace(/["`]/g, '')).filter(Boolean).forEach(x => reads.add(x));
    }
    const rRe = /\b(?:from|join|using)\s+("[^"]+"|`[^`]+`|[A-Za-z_]\w*(?:\.(?:"[^"]+"|\w+))?)/gi;
    const ctes = new Set(typeof extractCTEsDetailed === 'function' ? extractCTEsDetailed(raw).map(c => c.name.toLowerCase()) : []);
    while ((m = rRe.exec(b))) {
      const n = m[1].replace(/["`]/g, '').split('.').pop();
      if (n && !ctes.has(n.toLowerCase()) && !NOALIAS.has(n.toLowerCase())) reads.add(n);
    }
    writes.forEach(w => reads.delete(w));
    return { writes: [...writes], reads: [...reads] };
  }

  function analyzeLineage() {
    const scriptTabs = (G?.L?.tabs || []).map(t => ({ ...t, group: 'L', info: analyzeTabSql(t) }));
    const queryTabs = (G?.R?.tabs || []).map(t => ({ ...t, group: 'R', info: analyzeTabSql(t) }));
    const allTabs = scriptTabs.concat(queryTabs).filter(t => (t.text || '').trim() && (t.info.writes.length || t.info.reads.length));

    const nodes = new Map();
    const writerByTable = new Map();
    for (const t of allTabs) {
      const id = `tab:${t.group}:${t.id}`;
      const label = t.info.writes[0] || t.name;
      nodes.set(id, { id, kind: 'tab', tabId: t.id, group: t.group, label, title: t.name, writes: t.info.writes, reads: t.info.reads, layer: t.info.writes.length ? 1 : 2 });
      t.info.writes.forEach(w => writerByTable.set(w.toLowerCase(), id));
    }
    // Thêm node cho bảng nguồn trong DB không có tab script tạo ra
    for (const n of [...nodes.values()]) {
      for (const r of n.reads) {
        if (!writerByTable.has(r.toLowerCase())) {
          const sid = 'tbl:' + r.toLowerCase();
          if (!nodes.has(sid)) {
            const exists = typeof schema !== 'undefined' && schema.some(m => m.name.toLowerCase() === r.toLowerCase());
            nodes.set(sid, { id: sid, kind: 'source', label: r, title: exists ? 'Bảng trong DB' : 'Nguồn tham chiếu', writes: [r], reads: [], layer: 0, missing: !exists });
          }
        }
      }
    }

    const edges = [], adj = new Map(), indeg = new Map();
    for (const id of nodes.keys()) { adj.set(id, []); indeg.set(id, 0); }
    for (const n of nodes.values()) {
      if (n.kind !== 'tab') continue;
      for (const r of n.reads) {
        const srcId = writerByTable.get(r.toLowerCase()) || ('tbl:' + r.toLowerCase());
        if (srcId !== n.id && nodes.has(srcId)) {
          if (!adj.get(srcId).includes(n.id)) {
            adj.get(srcId).push(n.id);
            indeg.set(n.id, (indeg.get(n.id) || 0) + 1);
            edges.push({ from: srcId, to: n.id, label: r });
          }
        }
      }
    }

    // Kahn topological sort & gán layer theo độ sâu DAG
    const q = [...indeg.entries()].filter(([, d]) => d === 0).map(([id]) => id);
    const order = [];
    while (q.length) {
      const u = q.shift();
      order.push(u);
      const uLayer = nodes.get(u).layer;
      for (const v of adj.get(u)) {
        const vn = nodes.get(v);
        vn.layer = Math.max(vn.layer, uLayer + 1);
        indeg.set(v, indeg.get(v) - 1);
        if (indeg.get(v) === 0) q.push(v);
      }
    }
    const tabCount = [...nodes.values()].filter(x => x.kind === 'tab').length;
    const cycle = order.length < nodes.size;
    dagState = { nodes: [...nodes.values()], edges, order: order.filter(id => id.startsWith('tab:')), cycle, runStatus: dagState.runStatus, tabCount };
    return dagState;
  }

  function renderDag() {
    analyzeLineage();
    const box = $('#bDag'); if (!box) return;
    if (!dagState.nodes.length) {
      box.innerHTML = '<div class="ep-empty"><p>Chưa có phụ thuộc bảng nào giữa các tab Script / Truy vấn.<br>Thử tạo các tab đặt lệnh <code>CREATE TABLE stg_... AS SELECT ... FROM ...</code> hoặc viết <code>-- depends: ten_bang</code> để tự động vẽ sơ đồ Data Lineage DAG!</p></div>';
      return;
    }
    const maxL = Math.max(0, ...dagState.nodes.map(n => n.layer));
    const cols = Array.from({ length: maxL + 1 }, (_, li) => dagState.nodes.filter(n => n.layer === li));
    const colW = 220, rowH = 74, padX = 26, padY = 24, boxW = 166, boxH = 48;
    const pos = new Map();
    cols.forEach((arr, li) => {
      arr.forEach((n, ri) => pos.set(n.id, { x: padX + li * colW, y: padY + ri * rowH }));
    });
    const maxRows = Math.max(1, ...cols.map(c => c.length));
    const svgW = Math.max(420, padX * 2 + (maxL + 1) * colW - 40);
    const svgH = Math.max(180, padY * 2 + maxRows * rowH);

    const arrows = dagState.edges.map(e => {
      const a = pos.get(e.from), b = pos.get(e.to); if (!a || !b) return '';
      const x1 = a.x + boxW, y1 = a.y + boxH / 2, x2 = b.x, y2 = b.y + boxH / 2;
      const cx = (x1 + x2) / 2;
      return `<path class="dag-e" d="M${x1} ${y1} C${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}" marker-end="url(#dagArr)"/>`;
    }).join('');

    const cards = dagState.nodes.map(n => {
      const p = pos.get(n.id), st = dagState.runStatus.get(n.id);
      const cls = ['dag-n', n.kind, n.missing ? 'miss' : '', st ? st.ok ? 'ok' : 'bad' : ''].filter(Boolean).join(' ');
      const tag = n.kind === 'source' ? (n.missing ? 'Thiếu trong DB' : 'DB Table') : (n.group === 'L' ? 'Script Tab' : 'Query Tab');
      const msTxt = st ? (st.ok ? `✓ ${st.ms}ms` : '✗ Lỗi') : tag;
      return `<g class="${cls}" data-dagid="${esc(n.id)}" transform="translate(${p.x},${p.y})">
        <rect width="${boxW}" height="${boxH}" rx="8"/>
        <text x="10" y="20" class="dag-t">${esc(n.label.slice(0, 20))}</text>
        <text x="10" y="37" class="dag-s">${esc(msTxt)}</text>
      </g>`;
    }).join('');

    box.innerHTML = `<div class="dag-bar">
      <div class="ep-kpis">
        <span class="ep-kpi">Model/Nguồn: <b>${dagState.nodes.length}</b></span>
        <span class="ep-kpi">Luồng: <b>${dagState.edges.length}</b></span>
        ${dagState.cycle ? '<span class="bad-txt">⚠ Phát hiện vòng lặp phụ thuộc (Cycle)!</span>' : ''}
      </div>
      <div class="dag-acts">
        <button id="dagDemoBtn" class="sm">⚡ Nạp Demo 3 Tầng (Bronze→Silver→Gold)</button>
        <button id="dagRunBtn" class="primary sm"${dagState.order.length ? '' : ' disabled'}>▶ Run Pipeline (Topo Order)</button>
      </div>
    </div>
    <div class="dag-wrap">
      <svg width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}">
        <defs><marker id="dagArr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 1 L10 5 L0 9 z" fill="var(--accent)"/></marker></defs>
        ${arrows}${cards}
      </svg>
    </div>`;

    if ($('#dagRunBtn', box)) $('#dagRunBtn', box).onclick = runPipelineTopo;
    if ($('#dagDemoBtn', box)) $('#dagDemoBtn', box).onclick = loadDemoPipelineTabs;
    box.querySelectorAll('g[data-dagid]').forEach(g => {
      g.onclick = () => {
        const node = dagState.nodes.find(x => x.id === g.dataset.dagid);
        if (!node) return;
        if (node.kind === 'tab') {
          switchTab(node.group, 's:' + node.tabId);
        } else if (!node.missing && typeof openInspector === 'function') {
          openInspector(node.label);
        }
      };
    });
  }

  async function runPipelineTopo() {
    if (!wasmReady()) return toast('Engine chưa sẵn sàng', 'bad');
    analyzeLineage();
    if (dagState.cycle) return toast('Pipeline có vòng lặp phụ thuộc, không thể xếp thứ tự Topo!', 'bad');
    if (!dagState.order.length) return toast('Không có tab Script/Query nào có câu lệnh runnable trong DAG.', 'bad');
    dagState.runStatus.clear();
    let okCount = 0;
    for (const id of dagState.order) {
      const n = dagState.nodes.find(x => x.id === id);
      const tab = (n.group === 'L' ? G.L.tabs : G.R.tabs).find(t => t.id === n.tabId);
      if (!tab) continue;
      const sql = translateDbtRefs(tab.text);
      const t0 = performance.now();
      try {
        await ENG.exec(sql, true);
        dagState.runStatus.set(id, { ok: true, ms: Math.round(performance.now() - t0) });
        okCount++;
      } catch (err) {
        dagState.runStatus.set(id, { ok: false, err: err.message });
        toast(`Pipeline dừng tại "${n.title}": ${err.message}`, 'bad');
        break;
      }
    }
    ENG.markDirty();
    await refreshSchema();
    renderDag();
    if (okCount === dagState.order.length) toast(`Pipeline chạy thành công ${okCount}/${okCount} bước theo thứ tự DAG!`, 'ok');
  }

  function loadDemoPipelineTabs() {
    const rawSql = `DROP TABLE IF EXISTS mart_revenue_by_tier;\nDROP TABLE IF EXISTS int_orders_enriched;\nDROP TABLE IF EXISTS stg_clean_orders;\nCREATE TABLE stg_clean_orders AS\nSELECT order_id, user_id, order_date, product_cat, amount\nFROM de_orders WHERE status = 'COMPLETED' AND is_test = 0;`;
    const intSql = `-- depends: stg_clean_orders\nCREATE TABLE int_orders_enriched AS\nSELECT o.order_id, o.user_id, COALESCE(u.segment, 'Free') AS segment, o.product_cat, o.amount\nFROM {{ ref('stg_clean_orders') }} o\nLEFT JOIN de_users u ON u.user_id = o.user_id;`;
    const martSql = `-- depends: int_orders_enriched\nCREATE TABLE mart_revenue_by_tier AS\nSELECT segment, COUNT(*) AS so_don, SUM(amount) AS doanh_thu\nFROM {{ ref('int_orders_enriched') }}\nGROUP BY segment;`;
    G.L.tabs = [
      { id: uid(), name: '1_stg_orders', text: rawSql },
      { id: uid(), name: '2_int_enriched', text: intSql },
      { id: uid(), name: '3_mart_tier', text: martSql }
    ];
    G.L.act = G.L.tabs[0].id;
    lAct = 's:' + G.L.act;
    editors.script.load(curTab('L').text);
    renderTabs(); saveTabs();
    renderDag();
    if (typeof showBottom === 'function') showBottom('dag');
    toast('Đã tạo 3 tab Pipeline Bronze -> Silver -> Gold! Bấm "Run Pipeline" để chạy theo DAG.', 'ok');
  }

  /* ---------- 2. Incremental Load & Idempotency Simulator ---------- */
  async function initIncrementalLab() {
    if (!wasmReady()) return toast('Engine chưa sẵn sàng', 'bad');
    const txtT = ENG.kind === 'mysql' ? 'VARCHAR(80)' : 'TEXT';
    const realT = (ENG.kind === 'duckdb' || ENG.kind === 'mysql') ? 'DOUBLE' : 'REAL';
    const tsT = ENG.kind === 'pg' ? 'TIMESTAMP' : ENG.kind === 'duckdb' ? 'TIMESTAMP' : 'TEXT';
    await ENG.exec(`
      DROP TABLE IF EXISTS lab_fct_orders; DROP TABLE IF EXISTS lab_src_orders; DROP TABLE IF EXISTS lab_etl_watermark;
      CREATE TABLE lab_src_orders (order_id INT, user_id INT, amount ${realT}, status ${txtT}, updated_at ${tsT});
      CREATE TABLE lab_etl_watermark (job_name ${txtT} PRIMARY KEY, last_ts ${tsT});
      CREATE TABLE lab_fct_orders (order_id INT PRIMARY KEY, user_id INT, amount ${realT}, status ${txtT}, updated_at ${tsT});
      INSERT INTO lab_etl_watermark VALUES ('orders_inc', '2026-03-01 00:00:00');
      INSERT INTO lab_src_orders VALUES
        (1, 101, 500, 'PAID', '2026-03-01 09:00:00'),
        (2, 102, 1200, 'PENDING', '2026-03-01 11:30:00');
    `, false);
    incDay = 1;
    lastIdemReport = null;
    ENG.markDirty(); await refreshSchema();
    editors.query.set(incrementalMergeSql());
    renderPipePanel();
    toast('Đã khởi tạo Incremental Lab (Ngày 1)! Thử Chạy SQL hoặc Bơm Batch Ngày 2.', 'ok');
  }

  function incrementalMergeSql() {
    if (ENG.kind === 'pg' || ENG.kind === 'sqlite' || ENG.kind === 'duckdb') {
      return `-- Pipeline Incremental Load IDEMPOTENT (khử trùng batch nguồn + UPSERT + cập nhật Watermark)\nINSERT INTO lab_fct_orders (order_id, user_id, amount, status, updated_at)\nWITH batch AS (\n  SELECT s.*, ROW_NUMBER() OVER (PARTITION BY s.order_id ORDER BY s.updated_at DESC) AS rn\n  FROM lab_src_orders s\n  WHERE s.updated_at > (SELECT last_ts FROM lab_etl_watermark WHERE job_name = 'orders_inc')\n)\nSELECT order_id, user_id, amount, status, updated_at FROM batch WHERE rn = 1 ORDER BY order_id\nON CONFLICT (order_id) DO UPDATE SET\n  amount = EXCLUDED.amount,\n  status = EXCLUDED.status,\n  updated_at = EXCLUDED.updated_at;\n\nUPDATE lab_etl_watermark\nSET last_ts = COALESCE((SELECT MAX(updated_at) FROM lab_src_orders), last_ts)\nWHERE job_name = 'orders_inc';\n\nSELECT * FROM lab_fct_orders ORDER BY order_id;`;
    }
    return `INSERT INTO lab_fct_orders (order_id, user_id, amount, status, updated_at)\nSELECT s.order_id, s.user_id, s.amount, s.status, s.updated_at\nFROM lab_src_orders s\nWHERE s.order_id NOT IN (SELECT order_id FROM lab_fct_orders);\nSELECT * FROM lab_fct_orders ORDER BY order_id;`;
  }

  async function pumpIncrementalBatch() {
    if (!wasmReady() || !schema.some(m => m.name === 'lab_src_orders')) return initIncrementalLab();
    incDay++;
    const dayStr = `2026-03-0${Math.min(9, incDay)}`;
    const baseId = incDay * 10;
    await ENG.exec(`
      INSERT INTO lab_src_orders VALUES
        (2, 102, 1200, 'PAID', '${dayStr} 08:15:00'),
        (${baseId + 1}, 103, 950, 'PAID', '${dayStr} 10:00:00'),
        (${baseId + 1}, 103, 950, 'PAID', '${dayStr} 10:00:00'),
        (${baseId + 2}, 104, 2100, 'PAID', '${dayStr} 14:20:00');
    `, false);
    ENG.markDirty(); await refreshSchema();
    renderPipePanel();
    toast(`Đã bơm Batch Ngày ${incDay}: có 1 bản ghi sửa status cũ (id=2), 2 đơn mới và 1 dòng retry trùng!`, 'ok');
  }

  async function testIdempotency() {
    const sql = editors.query.sql();
    if (!sql) return toast('Chưa có câu SQL Incremental trong khung Truy vấn', 'bad');
    try {
      await ENG.exec(sql, true);
      const snap1 = (await ENG.exec('SELECT COUNT(*), COALESCE(SUM(amount),0) FROM lab_fct_orders', false)).results[0]?.values?.[0] || [0, 0];
      await ENG.exec(sql, true);
      const snap2 = (await ENG.exec('SELECT COUNT(*), COALESCE(SUM(amount),0) FROM lab_fct_orders', false)).results[0]?.values?.[0] || [0, 0];
      const ok = Number(snap1[0]) === Number(snap2[0]) && Number(snap1[1]) === Number(snap2[1]);
      lastIdemReport = { ok, r1: snap1, r2: snap2 };
      await refreshSchema();
      renderPipePanel();
      toast(ok ? `PASS Idempotent! Chạy lại 2 lần vẫn giữ nguyên ${snap2[0]} dòng · tổng ${snap2[1]}` : `FAIL Idempotency! Lần 1: ${snap1[0]} dòng (${snap1[1]}), Lần 2 bị thành ${snap2[0]} dòng (${snap2[1]})!`, ok ? 'ok' : 'bad');
    } catch (e) { toast('Lỗi chạy pipeline: ' + e.message, 'bad'); }
  }

  /* ---------- 3. CDC Simulator (Debezium Stream -> Target & SCD2) ---------- */
  async function initCdcLab() {
    if (!wasmReady()) return toast('Engine chưa sẵn sàng', 'bad');
    const txtT = ENG.kind === 'mysql' ? 'VARCHAR(40)' : 'TEXT';
    const realT = (ENG.kind === 'duckdb' || ENG.kind === 'mysql') ? 'DOUBLE' : 'REAL';
    await ENG.exec(`
      DROP TABLE IF EXISTS lab_cdc_stream; DROP TABLE IF EXISTS lab_dim_cdc;
      CREATE TABLE lab_cdc_stream (lsn INT PRIMARY KEY, op ${txtT}, cust_id INT, full_name ${txtT}, tier ${txtT}, credit ${realT}, changed_at ${txtT});
      CREATE TABLE lab_dim_cdc (cust_id INT PRIMARY KEY, full_name ${txtT}, tier ${txtT}, credit ${realT}, changed_at ${txtT});
      INSERT INTO lab_dim_cdc VALUES (1, 'Minh An', 'Silver', 1000, '2026-03-01 08:00'), (2, 'Thu Hà', 'Gold', 3000, '2026-03-01 08:00');
      INSERT INTO lab_cdc_stream VALUES
        (101, 'U', 1, 'Minh An', 'Gold', 3000, '2026-03-05 09:00'),
        (102, 'U', 1, 'Minh An', 'Platinum', 5000, '2026-03-05 09:05'),
        (103, 'D', 2, 'Thu Hà', 'Gold', 3000, '2026-03-05 10:00'),
        (104, 'I', 3, 'Hoàng Nam', 'Silver', 1500, '2026-03-05 11:00');
    `, false);
    cdcSeq = 104;
    ENG.markDirty(); await refreshSchema();
    editors.query.set(cdcMergeSql());
    renderPipePanel();
    toast('Đã khởi tạo CDC Simulator (Debezium Stream: I / U / D)!', 'ok');
  }

  function cdcMergeSql() {
    if (ENG.kind === 'pg' || ENG.kind === 'duckdb') {
      return `-- Đồng bộ luồng CDC: Lấy LSN mới nhất mỗi cust_id rồi chạy MERGE (Insert / Update / Delete)\nWITH latest_cdc AS (\n  SELECT *, ROW_NUMBER() OVER (PARTITION BY cust_id ORDER BY lsn DESC) AS rn\n  FROM lab_cdc_stream\n)\nMERGE INTO lab_dim_cdc t\nUSING (SELECT * FROM latest_cdc WHERE rn = 1) s ON t.cust_id = s.cust_id\nWHEN MATCHED AND s.op = 'D' THEN DELETE\nWHEN MATCHED AND s.op <> 'D' THEN UPDATE SET full_name = s.full_name, tier = s.tier, credit = s.credit, changed_at = s.changed_at\nWHEN NOT MATCHED AND s.op <> 'D' THEN INSERT (cust_id, full_name, tier, credit, changed_at) VALUES (s.cust_id, s.full_name, s.tier, s.credit, s.changed_at);\nSELECT * FROM lab_dim_cdc ORDER BY cust_id;`;
    }
    return `-- Áp dụng CDC cuối cùng (LSN lớn nhất mỗi cust_id)\nWITH latest AS (SELECT *, ROW_NUMBER() OVER (PARTITION BY cust_id ORDER BY lsn DESC) AS rn FROM lab_cdc_stream)\nINSERT INTO lab_dim_cdc (cust_id, full_name, tier, credit, changed_at)\nSELECT cust_id, full_name, tier, credit, changed_at FROM latest WHERE rn = 1 AND op <> 'D' ORDER BY cust_id\nON CONFLICT(cust_id) DO UPDATE SET tier = excluded.tier, credit = excluded.credit, changed_at = excluded.changed_at;\nDELETE FROM lab_dim_cdc WHERE cust_id IN (SELECT cust_id FROM lab_cdc_stream WHERE lsn IN (SELECT MAX(lsn) FROM lab_cdc_stream GROUP BY cust_id) AND op = 'D');\nSELECT * FROM lab_dim_cdc ORDER BY cust_id;`;
  }

  async function pumpCdcEvents() {
    if (!wasmReady() || !schema.some(m => m.name === 'lab_cdc_stream')) return initCdcLab();
    cdcSeq += 2;
    const newId = Math.floor(cdcSeq / 2) - 48;
    await ENG.exec(`
      INSERT INTO lab_cdc_stream VALUES
        (${cdcSeq - 1}, 'I', ${newId}, 'Khách mới #${newId}', 'Gold', 2500, '2026-03-06 12:00'),
        (${cdcSeq}, 'U', 3, 'Hoàng Nam', 'Gold', 3500, '2026-03-06 12:30');
    `, false);
    ENG.markDirty(); await refreshSchema();
    renderPipePanel();
    toast(`Đã bắn thêm 2 event CDC mới (LSN ${cdcSeq - 1}..${cdcSeq}) vào lab_cdc_stream!`, 'ok');
  }

  /* ---------- 4. Render Panel Pipeline Studio (#sPipe) ---------- */
  function renderPipePanel() {
    const box = $('#sPipe'); if (!box) return;
    analyzeLineage();
    const hasInc = typeof schema !== 'undefined' && schema.some(m => m.name === 'lab_src_orders');
    const hasCdc = typeof schema !== 'undefined' && schema.some(m => m.name === 'lab_cdc_stream');
    box.innerHTML = `
      <div class="pp-card">
        <div class="pp-h"><b>🔀 Data Lineage DAG</b><span>${dagState.nodes.length} node</span></div>
        <p>Tự đọc các tab Script/Truy vấn để vẽ đồ thị phụ thuộc và chạy đúng thứ tự Topo.</p>
        <div class="pp-acts">
          <button id="ppShowDag" class="primary sm">Mở DAG</button>
          <button id="ppRunDag" class="sm"${dagState.order.length ? '' : ' disabled'}>▶ Run All</button>
          <button id="ppDemoDag" class="sm">Demo 3 tầng</button>
        </div>
      </div>

      <div class="pp-card">
        <div class="pp-h"><b>⏱ Incremental Load Lab</b><span>${hasInc ? 'Ngày ' + incDay : 'Chưa nạp'}</span></div>
        <p>Luyện Watermark, xử lý đơn sửa trễ &amp; kiểm chứng pipeline chạy lại nhiều lần không trùng.</p>
        <div class="pp-acts">
          <button id="ppIncInit" class="sm">${hasInc ? 'Reset Lab' : 'Khởi tạo Lab'}</button>
          <button id="ppIncPump" class="sm"${hasInc ? '' : ' disabled'}>+ Batch ngày sau</button>
          <button id="ppIdemTest" class="primary sm"${hasInc ? '' : ' disabled'}>🧪 Test Idempotent (2x)</button>
        </div>
        ${lastIdemReport ? `<div class="pp-res ${lastIdemReport.ok ? 'ok' : 'bad'}">${lastIdemReport.ok ? '✅ Idempotent PASS' : '❌ FAIL: Trùng dòng khi retry!'} (${lastIdemReport.r1[0]} → ${lastIdemReport.r2[0]} dòng)</div>` : ''}
      </div>

      <div class="pp-card">
        <div class="pp-h"><b>⚡ CDC Simulator (Debezium)</b><span>${hasCdc ? 'LSN #' + cdcSeq : 'Chưa nạp'}</span></div>
        <p>Mô phỏng luồng Insert / Update / Delete theo LSN để thực hành MERGE &amp; khử trùng.</p>
        <div class="pp-acts">
          <button id="ppCdcInit" class="sm">${hasCdc ? 'Reset CDC' : 'Khởi tạo CDC'}</button>
          <button id="ppCdcPump" class="sm"${hasCdc ? '' : ' disabled'}>⚡ Bắn Event mới</button>
        </div>
      </div>

      <div class="pp-card">
        <div class="pp-h"><b>🏛 Data Warehouse &amp; Benchmark</b></div>
        <p>So sánh Star vs Snowflake Schema &amp; sinh bảng lớn thử nghiệm B-Tree / GIN Index.</p>
        <div class="pp-acts">
          <button id="ppDwStar" class="sm">Star Schema</button>
          <button id="ppDwSnow" class="sm">Snowflake</button>
          <button id="ppBig50k" class="sm">⚡ Sinh 50k dòng</button>
          <button id="ppIdxOn" class="sm">+ Index</button>
          <button id="ppIdxOff" class="sm">- Index</button>
        </div>
      </div>`;

    if ($('#ppShowDag', box)) $('#ppShowDag', box).onclick = () => { renderDag(); if (typeof showBottom === 'function') showBottom('dag'); };
    if ($('#ppRunDag', box)) $('#ppRunDag', box).onclick = runPipelineTopo;
    if ($('#ppDemoDag', box)) $('#ppDemoDag', box).onclick = loadDemoPipelineTabs;
    if ($('#ppIncInit', box)) $('#ppIncInit', box).onclick = initIncrementalLab;
    if ($('#ppIncPump', box)) $('#ppIncPump', box).onclick = pumpIncrementalBatch;
    if ($('#ppIdemTest', box)) $('#ppIdemTest', box).onclick = testIdempotency;
    if ($('#ppCdcInit', box)) $('#ppCdcInit', box).onclick = initCdcLab;
    if ($('#ppCdcPump', box)) $('#ppCdcPump', box).onclick = pumpCdcEvents;
    if ($('#ppDwStar', box) && typeof DE_STUDIO !== 'undefined') $('#ppDwStar', box).onclick = () => DE_STUDIO.loadDwSchemaLab('star');
    if ($('#ppDwSnow', box) && typeof DE_STUDIO !== 'undefined') $('#ppDwSnow', box).onclick = () => DE_STUDIO.loadDwSchemaLab('snowflake');
    if ($('#ppBig50k', box) && typeof DE_STUDIO !== 'undefined') $('#ppBig50k', box).onclick = () => DE_STUDIO.generateBigData(50000);
    if ($('#ppIdxOn', box) && typeof DE_STUDIO !== 'undefined') $('#ppIdxOn', box).onclick = () => DE_STUDIO.togglePerfIndexes(true);
    if ($('#ppIdxOff', box) && typeof DE_STUDIO !== 'undefined') $('#ppIdxOff', box).onclick = () => DE_STUDIO.togglePerfIndexes(false);
  }

  return {
    analyzeLineage, renderDag, runPipelineTopo, loadDemoPipelineTabs,
    initIncrementalLab, pumpIncrementalBatch, testIdempotency,
    initCdcLab, pumpCdcEvents, renderPipePanel, translateDbtRefs
  };
})();
