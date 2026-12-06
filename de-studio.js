'use strict';
/* Data Quality Profiler + Data Diff / Auto-Grader + Big Data Stress Test + DW Star/Snowflake Lab */

const DE_STUDIO = (() => {
  let lastProfile = null;
  let lastDiff = null;

  const isNumType = t => /int|real|double|float|num|dec|bigint|smallint/i.test(t || '');
  const isTextType = t => !t || /text|char|clob|str/i.test(t);

  /* ---------- 1. Data Diff & Auto-Grader ---------- */
  function normCell(v) {
    if (v === null || v === undefined) return '∅NULL';
    if (typeof v === 'number') return 'N:' + (Number.isInteger(v) ? v : +v.toFixed(6));
    if (typeof v === 'boolean') return 'B:' + (v ? '1' : '0');
    const s = String(v).trim();
    if (/^-?\d+(?:\.\d+)?$/.test(s)) {
      const n = Number(s);
      if (Number.isFinite(n)) return 'N:' + (Number.isInteger(n) ? n : +n.toFixed(6));
    }
    if (s === 'true' || s === 'false') return 'B:' + (s === 'true' ? '1' : '0');
    return 'S:' + s;
  }

  function compareResultSets(actual, expected, opts = {}) {
    if (!actual || !expected) return { ok: false, pass: false, reason: 'Thiếu dữ liệu kết quả để so sánh' };
    const aCols = actual.columns || [], eCols = expected.columns || [];
    if (aCols.length !== eCols.length) {
      return {
        ok: true, pass: false,
        reason: `Số cột không khớp: bài làm có ${aCols.length} cột (${aCols.join(', ')}), đáp án có ${eCols.length} cột (${eCols.join(', ')}).`,
        aCols, eCols, matched: 0, extraRows: actual.values.slice(0, 20), missingRows: expected.values.slice(0, 20)
      };
    }
    const orderMatters = !!opts.orderMatters;
    const rowKey = r => r.map(normCell).join('\x1f');
    const aRows = actual.values || [], eRows = expected.values || [];

    if (orderMatters) {
      const max = Math.max(aRows.length, eRows.length);
      let matched = 0; const extraRows = [], missingRows = [];
      for (let i = 0; i < max; i++) {
        const ar = aRows[i], er = eRows[i];
        if (ar && er && rowKey(ar) === rowKey(er)) matched++;
        else { if (ar) extraRows.push({ idx: i + 1, row: ar }); if (er) missingRows.push({ idx: i + 1, row: er }); }
      }
      const colNamesMatch = aCols.every((c, i) => c.toLowerCase() === eCols[i].toLowerCase());
      const pass = matched === eRows.length && aRows.length === eRows.length;
      return {
        ok: true, pass, orderMatters, colNamesMatch, aCols, eCols,
        matched, totalExpected: eRows.length, totalActual: aRows.length,
        extraRows: extraRows.slice(0, 25), missingRows: missingRows.slice(0, 25),
        reason: pass ? `Khớp 100% (${matched}/${eRows.length} dòng, đúng thứ tự)!` : `Khớp ${matched}/${eRows.length} dòng theo thứ tự.`
      };
    }

    const eBag = new Map();
    for (const r of eRows) { const k = rowKey(r); eBag.set(k, (eBag.get(k) || 0) + 1); }
    let matched = 0; const extraRows = [], missingRows = [];
    for (let i = 0; i < aRows.length; i++) {
      const k = rowKey(aRows[i]), rem = eBag.get(k) || 0;
      if (rem > 0) { matched++; eBag.set(k, rem - 1); }
      else extraRows.push({ idx: i + 1, row: aRows[i] });
    }
    const seenNeed = new Map();
    for (let i = 0; i < eRows.length; i++) {
      const k = rowKey(eRows[i]), need = eBag.get(k) || 0, got = seenNeed.get(k) || 0;
      if (got < need) { missingRows.push({ idx: i + 1, row: eRows[i] }); seenNeed.set(k, got + 1); }
    }
    const colNamesMatch = aCols.every((c, i) => c.toLowerCase() === eCols[i].toLowerCase());
    const pass = matched === eRows.length && extraRows.length === 0 && missingRows.length === 0;
    return {
      ok: true, pass, orderMatters, colNamesMatch, aCols, eCols,
      matched, totalExpected: eRows.length, totalActual: aRows.length,
      extraRows: extraRows.slice(0, 25), missingRows: missingRows.slice(0, 25),
      reason: pass
        ? `Chính xác! Khớp toàn bộ ${matched} dòng (${colNamesMatch ? 'đúng cả tên cột' : 'lưu ý tên bí danh cột hơi khác mẫu'}).`
        : `Đạt ${matched}/${eRows.length} dòng đúng · Thừa ${extraRows.length} dòng · Thiếu ${missingRows.length} dòng.`
    };
  }

  async function runReadOnlySql(sql) {
    const clean = stripSqlComments(sql).trim();
    if (!clean) throw new Error('Chưa nhập câu SQL nào.');
    if (ENG.kind === 'pg') {
      const stms = splitStatements(clean).filter(s => blankLit(s.text).trim());
      if (!stms.length) throw new Error('SQL rỗng');
      let lastRes = null;
      await ENG.exec('BEGIN;\n' + clean + ';\nROLLBACK;', false).then(r => {
        lastRes = r.results[r.results.length - 1] || null;
      }).catch(async err => {
        // Thử chạy trực tiếp nếu SELECT thuần không nằm được trong BEGIN phụ
        const r2 = await ENG.exec(clean, false);
        lastRes = r2.results[r2.results.length - 1] || null;
      });
      return lastRes;
    }
    const r = await ENG.exec(clean, true);
    return r.results[r.results.length - 1] || null;
  }

  function stripSqlComments(s) {
    return String(s || '').replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '').trim();
  }

  async function autoGrade(studentSql, solutionSql) {
    if (!wasmReady()) throw new Error('Engine chưa sẵn sàng.');
    const stText = stripSqlComments(studentSql);
    if (!stText) throw new Error('Khung Truy vấn đang trống — hãy viết SQL lời giải của bạn trước.');
    const orderMatters = /\border\s+by\b/i.test(blankLit(solutionSql));
    const [actual, expected] = await Promise.all([runReadOnlySql(stText), runReadOnlySql(solutionSql)]);
    if (!actual) throw new Error('Câu lệnh của bạn không trả về bảng kết quả nào.');
    if (!expected) throw new Error('Đáp án mẫu không trả về bảng kết quả.');
    return compareResultSets(actual, expected, { orderMatters });
  }

  function renderDiffHtml(diff) {
    if (!diff) return '';
    const cls = diff.pass ? 'ok' : 'bad';
    let h = `<div class="de-diff ${cls}"><div class="de-diff-h"><b>${diff.pass ? '✅ CHÍNH XÁC 100%' : '⚠️ CHƯA KHỚP HOÀN TOÀN'}</b><span>${esc(diff.reason)}</span></div>`;
    if (diff.missingRows && diff.missingRows.length) {
      h += `<div class="de-diff-sec"><div class="de-diff-t miss">- Dòng bị thiếu so với chuẩn (${diff.missingRows.length}${diff.missingRows.length >= 25 ? '+' : ''}):</div><div class="de-dtbl"><table><thead><tr><th>#</th>${diff.eCols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${diff.missingRows.map(x => `<tr><td>${x.idx}</td>${x.row.map(v => `<td>${esc(v === null ? 'NULL' : String(v))}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
    }
    if (diff.extraRows && diff.extraRows.length) {
      h += `<div class="de-diff-sec"><div class="de-diff-t ext">+ Dòng dư / sai giá trị ở kết quả của bạn (${diff.extraRows.length}${diff.extraRows.length >= 25 ? '+' : ''}):</div><div class="de-dtbl"><table><thead><tr><th>#</th>${diff.aCols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${diff.extraRows.map(x => `<tr><td>${x.idx}</td>${x.row.map(v => `<td>${esc(v === null ? 'NULL' : String(v))}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
    }
    return h + '</div>';
  }

  function diffAgainstPin(pinIdx) {
    const cur = RES[resIdx], pin = PINNED[pinIdx]?.res;
    if (!cur || !pin) return toast('Cần có kết quả hiện tại và một kết quả đã Ghim để so sánh', 'bad');
    lastDiff = compareResultSets(cur, pin, { orderMatters: false });
    renderDqPanel();
    if (typeof setSideTab === 'function') { setMin(false); setSideTab('dq'); }
  }

  /* ---------- 2. Data Quality Profiler ---------- */
  async function profileTable(tblName) {
    if (!wasmReady()) return toast('Engine chưa sẵn sàng', 'bad');
    const meta = schema.find(m => m.name === tblName);
    if (!meta) return toast('Không tìm thấy bảng ' + tblName, 'bad');
    const qt = ident(meta.name);
    const totalR = (await ENG.exec(`SELECT COUNT(*) FROM ${qt}`, false)).results[0];
    const total = Number(totalR?.values?.[0]?.[0] || 0);

    // Kiểm tra trùng khóa chính hoặc trùng nguyên dòng
    const pks = meta.cols.filter(c => c.pk).map(c => c.n);
    let dupCount = 0;
    if (total > 0) {
      try {
        if (pks.length) {
          const pkExpr = pks.map(q).join(', ');
          const dr = (await ENG.exec(`SELECT COUNT(*) FROM (SELECT 1 FROM ${qt} GROUP BY ${pkExpr} HAVING COUNT(*) > 1) d`, false)).results[0];
          dupCount = Number(dr?.values?.[0]?.[0] || 0);
        } else if (meta.cols.length <= 12) {
          const allExpr = meta.cols.map(c => q(c.n)).join(', ');
          const dr = (await ENG.exec(`SELECT COUNT(*) - COUNT(DISTINCT (${allExpr})) FROM ${qt}`, false)).results[0];
          dupCount = Math.max(0, Number(dr?.values?.[0]?.[0] || 0));
        }
      } catch (e) {}
    }

    const colProfiles = [];
    for (const col of meta.cols) {
      const qc = q(col.n), isNum = isNumType(col.t), isTxt = isTextType(col.t);
      const castTxt = ENG.kind === 'pg' ? `CAST(${qc} AS TEXT)` : isTxt ? qc : `CAST(${qc} AS CHAR)`;
      let nulls = 0, distinct = 0, blanks = 0, wsDirty = 0, minV = null, maxV = null, avgV = null, topVals = [];
      try {
        const aggs = [
          `COUNT(*) - COUNT(${qc}) AS n_null`,
          `COUNT(DISTINCT ${qc}) AS n_dist`,
          `MIN(${qc}) AS min_v`,
          `MAX(${qc}) AS max_v`
        ];
        if (isNum) aggs.push(`AVG(${qc}) AS avg_v`);
        if (isTxt && ENG.kind !== 'mysql') {
          aggs.push(`SUM(CASE WHEN ${qc} IS NOT NULL AND TRIM(${castTxt}) = '' THEN 1 ELSE 0 END) AS n_blank`);
          aggs.push(`SUM(CASE WHEN ${qc} IS NOT NULL AND ${castTxt} <> TRIM(${castTxt}) THEN 1 ELSE 0 END) AS n_ws`);
        }
        const qr = (await ENG.exec(`SELECT ${aggs.join(', ')} FROM ${qt}`, false)).results[0];
        if (qr && qr.values[0]) {
          const row = qr.values[0];
          nulls = Number(row[0] || 0);
          distinct = Number(row[1] || 0);
          minV = row[2]; maxV = row[3];
          let idx = 4;
          if (isNum) avgV = row[idx++] !== null ? Number(Number(row[idx - 1]).toFixed(2)) : null;
          if (isTxt && ENG.kind !== 'mysql') { blanks = Number(row[idx++] || 0); wsDirty = Number(row[idx++] || 0); }
        }
        const tr = (await ENG.exec(`SELECT ${qc}, COUNT(*) AS cnt FROM ${qt} WHERE ${qc} IS NOT NULL GROUP BY ${qc} ORDER BY cnt DESC LIMIT 3`, false)).results[0];
        if (tr && tr.values) topVals = tr.values.map(([v, c]) => ({ v: String(v).slice(0, 26), c: Number(c) }));
      } catch (e) {}
      const nullPct = total ? +(nulls * 100 / total).toFixed(1) : 0;
      const issues = [];
      if (nullPct > 0) issues.push(`Thiếu ${nulls} NULL (${nullPct}%)`);
      if (wsDirty > 0) issues.push(`${wsDirty} ô dư khoảng trắng đầu/cuối`);
      if (blanks > 0) issues.push(`${blanks} ô chuỗi rỗng ""`);
      if (col.pk && distinct < total) issues.push(`Khóa chính có trùng (${distinct}/${total})`);
      colProfiles.push({ name: col.n, type: col.t || 'TEXT', pk: !!col.pk, nulls, nullPct, distinct, blanks, wsDirty, minV, maxV, avgV, topVals, issues });
    }

    const totalCells = Math.max(1, total * Math.max(1, colProfiles.length));
    const badCells = colProfiles.reduce((s, c) => s + c.nulls + c.wsDirty + c.blanks, 0);
    const score = Math.max(0, Math.round(100 - (badCells * 100 / totalCells) - (dupCount ? 10 : 0)));
    lastProfile = { table: meta.name, total, dupCount, score, cols: colProfiles, at: new Date().toLocaleTimeString('vi-VN') };
    renderDqPanel();
    if (typeof setSideTab === 'function') { setMin(false); setSideTab('dq'); }
  }

  function buildCleaningSql(prof) {
    if (!prof) return '';
    const selectCols = prof.cols.map(c => {
      const id = ident(c.name);
      if (c.wsDirty > 0 || c.blanks > 0) return `  NULLIF(TRIM(${id}), '') AS ${id}`;
      if (/email/i.test(c.name)) return `  LOWER(TRIM(${id})) AS ${id}`;
      return `  ${id}`;
    });
    return `-- SQL làm sạch tầng Staging -> Silver cho "${prof.table}"\nSELECT\n${selectCols.join(',\n')}\nFROM ${ident(prof.table)};`;
  }

  function renderDqPanel() {
    const box = $('#sDq'); if (!box) return;
    const opts = schema.map(m => `<option value="${esc(m.name)}"${lastProfile && lastProfile.table === m.name ? ' selected' : ''}>${esc(m.name)} (${m.n ?? '?'} dòng)</option>`).join('');
    let h = `<div class="dq-top">
      <div class="dq-row">
        <select id="dqTblSel">${opts || '<option value="">(Chưa có bảng)</option>'}</select>
        <button id="dqRunBtn" class="primary sm"${schema.length ? '' : ' disabled'}>Quét</button>
      </div>
      <div class="dq-row">
        <button id="dqDiffPinBtn" class="sm"${PINNED.length && RES.length ? '' : ' disabled'} title="So sánh bảng Kết quả đang mở với bảng đã Ghim">⚖️ Diff với Pin</button>
        ${lastProfile ? `<button id="dqCleanSql" class="sm" title="Sinh SQL làm sạch TRIM/NULLIF vào Query">🔧 SQL Làm sạch</button>` : ''}
      </div>
    </div><div id="dqDiffBox">${renderDiffHtml(lastDiff)}</div>`;

    if (!lastProfile) {
      h += '<p class="empty">Chọn bảng phía trên rồi bấm <b>Quét</b> (hoặc chuột phải bảng trong Explorer) để kiểm tra % NULL, trùng lặp, khoảng trắng bẩn và phân phối dữ liệu.</p>';
    } else {
      const p = lastProfile, scCls = p.score >= 90 ? 'ok' : p.score >= 70 ? 'warn' : 'bad';
      h += `<div class="dq-card">
        <div class="dq-scrow">
          <div><b>${esc(p.table)}</b><small>${p.total.toLocaleString('vi-VN')} dòng · ${p.cols.length} cột</small></div>
          <span class="dq-score ${scCls}">${p.score}/100</span>
        </div>
        ${p.dupCount ? `<div class="dq-alert">⚠ Phát hiện ${p.dupCount} nhóm khóa bị trùng lặp!</div>` : '<div class="dq-okline">✓ Không phát hiện trùng khóa</div>'}
      </div>`;
      h += p.cols.map(c => {
        const fill = p.total ? Math.max(0, 100 - c.nullPct) : 100;
        const barCls = c.issues.length ? (c.nullPct > 30 ? 'bad' : 'warn') : 'ok';
        return `<div class="dq-col">
          <div class="dq-ch"><b>${esc(c.name)}${c.pk ? ' <u>PK</u>' : ''}</b><span>${esc(c.type)}</span></div>
          <div class="dq-bar"><i class="${barCls}" style="width:${fill}%"></i></div>
          <div class="dq-stats">
            <span>Khác nhau: <b>${c.distinct}</b></span>
            <span>NULL: <b>${c.nulls}</b> (${c.nullPct}%)</span>
            ${c.avgV !== null ? `<span>Avg: <b>${c.avgV}</b></span>` : ''}
          </div>
          ${c.minV !== null ? `<div class="dq-range">Min: <code>${esc(String(c.minV).slice(0, 22))}</code> · Max: <code>${esc(String(c.maxV).slice(0, 22))}</code></div>` : ''}
          ${c.topVals.length ? `<div class="dq-tops">${c.topVals.map(t => `<span>${esc(t.v)} <em>(${t.c})</em></span>`).join('')}</div>` : ''}
          ${c.issues.length ? `<div class="dq-issues">${c.issues.map(i => `<div>⚠ ${esc(i)}</div>`).join('')}</div>` : ''}
        </div>`;
      }).join('');
    }
    box.innerHTML = h;

    if ($('#dqRunBtn', box)) $('#dqRunBtn', box).onclick = () => { const v = $('#dqTblSel', box)?.value; if (v) profileTable(v); };
    if ($('#dqDiffPinBtn', box)) $('#dqDiffPinBtn', box).onclick = () => diffAgainstPin(PINNED.length - 1);
    if ($('#dqCleanSql', box)) $('#dqCleanSql', box).onclick = () => { editors.query.set(buildCleaningSql(lastProfile)); editors.query.ta.focus(); };
  }

  /* ---------- 3. Stress Test Big Data (10k / 50k / 100k) & DW Star vs Snowflake ---------- */
  async function generateBigData(nRows = 50000) {
    if (!wasmReady()) return toast('Engine chưa sẵn sàng', 'bad');
    const kind = ENG.kind;
    if (kind === 'mysql' && nRows > 8000) {
      toast('MySQL (AlaSQL) chạy RAM JS nên tự giới hạn 8.000 dòng để mượt trình duyệt', 'ok');
      nRows = 8000;
    }
    const nUsers = Math.max(200, Math.round(nRows / 25));
    if (schema.some(m => m.name === 'perf_events') && !(await askConfirm(`Tạo lại bảng "perf_users" (${nUsers.toLocaleString('vi-VN')}) & "perf_events" (${nRows.toLocaleString('vi-VN')} dòng)?`, { title: 'Sinh dữ liệu Stress Test', okText: 'Sinh ngay' }))) return;

    busy(true, `Đang sinh ${nRows.toLocaleString('vi-VN')} dòng trên ${kind.toUpperCase()}...`);
    const t0 = performance.now();
    try {
      await ENG.exec('DROP TABLE IF EXISTS perf_events; DROP TABLE IF EXISTS perf_users;', false);
      if (kind === 'pg') {
        await ENG.exec(`
          CREATE TABLE perf_users (
            user_id INT PRIMARY KEY,
            country TEXT NOT NULL,
            tier TEXT NOT NULL,
            email TEXT NOT NULL,
            created_at DATE NOT NULL
          );
          CREATE TABLE perf_events (
            event_id INT PRIMARY KEY,
            user_id INT NOT NULL,
            event_type TEXT NOT NULL,
            amount NUMERIC(10,2) NOT NULL,
            created_at TIMESTAMPTZ NOT NULL,
            payload JSONB NOT NULL
          );
          INSERT INTO perf_users
          SELECT i, (ARRAY['VN','SG','JP','US','DE'])[1 + (i % 5)],
            (ARRAY['Free','Silver','Gold','Enterprise'])[1 + (i % 4)],
            'user_' || i || '@' || (ARRAY['gmail.com','corp.vn','yahoo.com'])[1 + (i % 3)],
            DATE '2025-01-01' + (i % 365)
          FROM generate_series(1, ${nUsers}) AS i;
          INSERT INTO perf_events
          SELECT i, 1 + ((i * 7) % ${nUsers}),
            (ARRAY['view','click','add_cart','purchase'])[1 + (i % 4)],
            ((i * 37) % 5000) + 10,
            TIMESTAMPTZ '2026-01-01 00:00:00+00' + ((i % 864000) || ' seconds')::interval,
            jsonb_build_object('src', (ARRAY['google','fb','direct'])[1 + (i % 3)], 'mobile', (i % 2 = 0))
          FROM generate_series(1, ${nRows}) AS i;
          ANALYZE perf_users; ANALYZE perf_events;
        `, false);
      } else if (kind === 'duckdb') {
        await ENG.exec(`
          CREATE TABLE perf_users AS
          SELECT i AS user_id,
            CASE i % 5 WHEN 0 THEN 'VN' WHEN 1 THEN 'SG' WHEN 2 THEN 'JP' WHEN 3 THEN 'US' ELSE 'DE' END AS country,
            CASE i % 4 WHEN 0 THEN 'Enterprise' WHEN 1 THEN 'Free' WHEN 2 THEN 'Silver' ELSE 'Gold' END AS tier,
            'user_' || i || '@corp.vn' AS email,
            DATE '2025-01-01' + INTERVAL (i % 365) DAY AS created_at
          FROM range(1, ${nUsers + 1}) t(i);
          CREATE TABLE perf_events AS
          SELECT i AS event_id,
            1 + ((i * 7) % ${nUsers}) AS user_id,
            CASE i % 4 WHEN 0 THEN 'purchase' WHEN 1 THEN 'view' WHEN 2 THEN 'click' ELSE 'add_cart' END AS event_type,
            CAST(((i * 37) % 5000) + 10 AS DOUBLE) AS amount,
            TIMESTAMP '2026-01-01 00:00:00' + INTERVAL (i % 864000) SECOND AS created_at,
            '{"src":"google"}' AS payload
          FROM range(1, ${nRows + 1}) t(i);
        `, false);
      } else if (kind === 'sqlite') {
        await ENG.exec(`
          CREATE TABLE perf_users (user_id INTEGER PRIMARY KEY, country TEXT, tier TEXT, email TEXT, created_at TEXT);
          CREATE TABLE perf_events (event_id INTEGER PRIMARY KEY, user_id INTEGER, event_type TEXT, amount REAL, created_at TEXT, payload TEXT);
        `, false);
        db.run('BEGIN');
        try {
          const su = db.prepare('INSERT INTO perf_users VALUES (?,?,?,?,?)');
          const cs = ['VN', 'SG', 'JP', 'US', 'DE'], ts = ['Free', 'Silver', 'Gold', 'Enterprise'];
          for (let i = 1; i <= nUsers; i++) su.run([i, cs[i % 5], ts[i % 4], `user_${i}@corp.vn`, `2025-01-0${1 + (i % 9)}`]);
          su.free();
          const se = db.prepare('INSERT INTO perf_events VALUES (?,?,?,?,?,?)');
          const evs = ['view', 'click', 'add_cart', 'purchase'];
          for (let i = 1; i <= nRows; i++) se.run([i, 1 + ((i * 7) % nUsers), evs[i % 4], ((i * 37) % 5000) + 10, `2026-03-${String(1 + (i % 28)).padStart(2, '0')} 10:00:00`, '{"src":"google"}']);
          se.free();
          db.run('COMMIT');
        } catch (e) { db.run('ROLLBACK'); throw e; }
      } else {
        await ENG.exec(`CREATE TABLE perf_users (user_id INT PRIMARY KEY, country VARCHAR(8), tier VARCHAR(20)); CREATE TABLE perf_events (event_id INT PRIMARY KEY, user_id INT, event_type VARCHAR(20), amount DOUBLE);`, false);
        const batch = 500;
        for (let b = 1; b <= nUsers; b += batch) {
          const end = Math.min(nUsers, b + batch - 1), rows = [];
          for (let i = b; i <= end; i++) rows.push(`(${i},'${['VN','SG','JP','US'][i%4]}','${['Free','VIP'][i%2]}')`);
          await ENG.exec(`INSERT INTO perf_users VALUES ${rows.join(',')};`, false);
        }
        for (let b = 1; b <= nRows; b += batch) {
          const end = Math.min(nRows, b + batch - 1), rows = [];
          for (let i = b; i <= end; i++) rows.push(`(${i},${1 + ((i * 7) % nUsers)},'${['view','click','purchase'][i%3]}',${(i * 19) % 3000})`);
          await ENG.exec(`INSERT INTO perf_events VALUES ${rows.join(',')};`, false);
        }
      }
      ENG.markDirty();
      await refreshSchema();
      const ms = (performance.now() - t0).toFixed(0);
      editors.query.set(`-- Benchmark: Lọc trên bảng perf_events (${nRows.toLocaleString('vi-VN')} dòng) — bấm "Plan" để xem Seq Scan vs Index Scan!\nSELECT e.event_type, COUNT(*) AS sl, SUM(e.amount) AS tong\nFROM perf_events e\nWHERE e.user_id = 42 AND e.event_type = 'purchase'\nGROUP BY e.event_type;`);
      toast(`Đã sinh ${nRows.toLocaleString('vi-VN')} dòng trong ${ms} ms!`, 'ok');
    } catch (e) { toast('Lỗi sinh dữ liệu: ' + e.message, 'bad'); }
    finally { busy(false); }
  }

  async function togglePerfIndexes(create) {
    if (!wasmReady() || !schema.some(m => m.name === 'perf_events')) return toast('Hãy bấm sinh bảng perf_events trước!', 'bad');
    try {
      if (create) {
        if (ENG.kind === 'pg') {
          await ENG.exec(`
            CREATE INDEX IF NOT EXISTS idx_perf_evt_user ON perf_events (user_id, event_type);
            CREATE INDEX IF NOT EXISTS idx_perf_evt_gin ON perf_events USING gin (payload);
            ANALYZE perf_events; ANALYZE perf_users;
          `, false);
        } else {
          await ENG.exec(`CREATE INDEX IF NOT EXISTS idx_perf_evt_user ON perf_events (user_id, event_type);`, false);
        }
        toast('Đã tạo Index tối ưu! Hãy bấm "Plan" để thấy sự khác biệt.', 'ok');
      } else {
        await ENG.exec('DROP INDEX IF EXISTS idx_perf_evt_user; DROP INDEX IF EXISTS idx_perf_evt_gin;', false);
        toast('Đã xóa Index (quay lại Seq Scan / Full Scan để đối chiếu).', 'ok');
      }
      await refreshSchema();
    } catch (e) { toast(e.message, 'bad'); }
  }

  async function loadDwSchemaLab(kind) {
    if (!wasmReady()) return toast('Engine chưa sẵn sàng', 'bad');
    const txtT = ENG.kind === 'mysql' ? 'VARCHAR(120)' : 'TEXT';
    const realT = (ENG.kind === 'duckdb' || ENG.kind === 'mysql') ? 'DOUBLE' : 'REAL';
    const starSql = `
      DROP TABLE IF EXISTS dw_star_fact; DROP TABLE IF EXISTS dw_star_dim_customer; DROP TABLE IF EXISTS dw_star_dim_product; DROP TABLE IF EXISTS dw_star_dim_date;
      CREATE TABLE dw_star_dim_customer (cust_key INT PRIMARY KEY, full_name ${txtT}, city ${txtT}, country ${txtT}, segment ${txtT});
      CREATE TABLE dw_star_dim_product (prod_key INT PRIMARY KEY, sku ${txtT}, brand ${txtT}, category ${txtT}, unit_cost ${realT});
      CREATE TABLE dw_star_dim_date (date_key INT PRIMARY KEY, full_date ${txtT}, year_num INT, quarter_num INT, month_num INT);
      CREATE TABLE dw_star_fact (sale_id INT PRIMARY KEY, date_key INT REFERENCES dw_star_dim_date(date_key), cust_key INT REFERENCES dw_star_dim_customer(cust_key), prod_key INT REFERENCES dw_star_dim_product(prod_key), qty INT, revenue ${realT});
      INSERT INTO dw_star_dim_customer VALUES (1,'Minh An','TP.HCM','VN','Enterprise'),(2,'Thu Hà','Hà Nội','VN','VIP'),(3,'Kenji','Tokyo','JP','VIP');
      INSERT INTO dw_star_dim_product VALUES (10,'CLD-1','AWS','Cloud',800),(20,'AI-9','OpenAI','AI API',300),(30,'WH-2','Snowflake','Warehouse',1200);
      INSERT INTO dw_star_dim_date VALUES (20260301,'2026-03-01',2026,1,3),(20260302,'2026-03-02',2026,1,3);
      INSERT INTO dw_star_fact VALUES (1,20260301,1,10,2,2400),(2,20260301,2,20,3,1350),(3,20260302,3,30,1,3200);
    `;
    const snowSql = `
      DROP TABLE IF EXISTS dw_snow_fact; DROP TABLE IF EXISTS dw_snow_prod; DROP TABLE IF EXISTS dw_snow_cat; DROP TABLE IF EXISTS dw_snow_brand; DROP TABLE IF EXISTS dw_snow_cust; DROP TABLE IF EXISTS dw_snow_city; DROP TABLE IF EXISTS dw_snow_country;
      CREATE TABLE dw_snow_country (country_id INT PRIMARY KEY, country_name ${txtT});
      CREATE TABLE dw_snow_city (city_id INT PRIMARY KEY, city_name ${txtT}, country_id INT REFERENCES dw_snow_country(country_id));
      CREATE TABLE dw_snow_cust (cust_id INT PRIMARY KEY, full_name ${txtT}, city_id INT REFERENCES dw_snow_city(city_id));
      CREATE TABLE dw_snow_cat (cat_id INT PRIMARY KEY, cat_name ${txtT});
      CREATE TABLE dw_snow_brand (brand_id INT PRIMARY KEY, brand_name ${txtT});
      CREATE TABLE dw_snow_prod (prod_id INT PRIMARY KEY, sku ${txtT}, cat_id INT REFERENCES dw_snow_cat(cat_id), brand_id INT REFERENCES dw_snow_brand(brand_id));
      CREATE TABLE dw_snow_fact (sale_id INT PRIMARY KEY, cust_id INT REFERENCES dw_snow_cust(cust_id), prod_id INT REFERENCES dw_snow_prod(prod_id), sale_date ${txtT}, revenue ${realT});
      INSERT INTO dw_snow_country VALUES (1,'VN'),(2,'JP');
      INSERT INTO dw_snow_city VALUES (1,'TP.HCM',1),(2,'Hà Nội',1),(3,'Tokyo',2);
      INSERT INTO dw_snow_cust VALUES (1,'Minh An',1),(2,'Thu Hà',2),(3,'Kenji',3);
      INSERT INTO dw_snow_cat VALUES (1,'Cloud'),(2,'AI API'),(3,'Warehouse');
      INSERT INTO dw_snow_brand VALUES (1,'AWS'),(2,'OpenAI'),(3,'Snowflake');
      INSERT INTO dw_snow_prod VALUES (10,'CLD-1',1,1),(20,'AI-9',2,2),(30,'WH-2',3,3);
      INSERT INTO dw_snow_fact VALUES (1,1,10,'2026-03-01',2400),(2,2,20,'2026-03-01',1350),(3,3,30,'2026-03-02',3200);
    `;
    try {
      await ENG.exec(kind === 'star' ? starSql : snowSql, false);
      ENG.markDirty(); await refreshSchema();
      editors.query.set(kind === 'star'
        ? `-- STAR SCHEMA: Chỉ cần JOIN 1 cấp Dim là ra báo cáo theo Quốc gia & Danh mục (mở "Sơ đồ ERD" để ngắm hình ngôi sao!)\nSELECT d.year_num, c.country, p.category, SUM(f.revenue) AS doanh_thu\nFROM dw_star_fact f\nJOIN dw_star_dim_customer c ON c.cust_key = f.cust_key\nJOIN dw_star_dim_product p ON p.prod_key = f.prod_key\nJOIN dw_star_dim_date d ON d.date_key = f.date_key\nGROUP BY d.year_num, c.country, p.category;`
        : `-- SNOWFLAKE SCHEMA: Chuẩn hóa 3NF tiết kiệm dung lượng nhưng phải JOIN 6 bảng dây chuyền!\nSELECT co.country_name, ct.cat_name, SUM(f.revenue) AS doanh_thu\nFROM dw_snow_fact f\nJOIN dw_snow_cust cu ON cu.cust_id = f.cust_id\nJOIN dw_snow_city ci ON ci.city_id = cu.city_id\nJOIN dw_snow_country co ON co.country_id = ci.country_id\nJOIN dw_snow_prod pr ON pr.prod_id = f.prod_id\nJOIN dw_snow_cat ct ON ct.cat_id = pr.cat_id\nGROUP BY co.country_name, ct.cat_name;`);
      await run('Query');
      if (typeof showBottom === 'function') showBottom('erd');
      toast(`Đã nạp mô hình ${kind === 'star' ? 'Star Schema' : 'Snowflake Schema'}!`, 'ok');
    } catch (e) { toast(e.message, 'bad'); }
  }

  return {
    compareResultSets, autoGrade, renderDiffHtml, diffAgainstPin,
    profileTable, renderDqPanel, generateBigData, togglePerfIndexes, loadDwSchemaLab,
    getLastProfile: () => lastProfile
  };
})();
