'use strict';
/* Engine DuckDB (DuckDB-Wasm, chạy OLAP phân tích dữ liệu ngay trên trình duyệt). Tải khi người dùng chọn. */
const DUCK_URL = 'https://cdn.jsdelivr.net/npm/@duckdb/duckdb-wasm@1.32.0/+esm';
let _duckLib = null;

async function loadDuckLib() {
  if (window.SQLAB_DUCK_LIB) return window.SQLAB_DUCK_LIB;
  if (_duckLib) return _duckLib;
  try {
    const mod = await import(window.SQLAB_DUCK_URL || DUCK_URL);
    _duckLib = mod.default || mod;
    return _duckLib;
  } catch (e) {
    _duckLib = null;
    throw new Error('Không tải được DuckDB-Wasm từ CDN (' + (e.message || e) + '). Kiểm tra mạng hoặc mở qua HTTP server.');
  }
}

function normDuckVal(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'bigint') return v >= -9007199254740991n && v <= 9007199254740991n ? Number(v) : v.toString();
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (v instanceof Date) return v.toISOString().replace('T', ' ').replace('Z', '');
  if (v instanceof Uint8Array) return v;
  if (typeof v === 'object') {
    const raw = typeof v.toJSON === 'function' ? v.toJSON() : v;
    try { return JSON.stringify(raw, (_, x) => typeof x === 'bigint' ? x.toString() : x); } catch (e) { return String(v); }
  }
  return v;
}

function makeDuckEngine(duckdb, proj) {
  let db = null, conn = null, worker = null, dirty = false, timer = 0;
  const idbKey = 'duck:' + proj.id;
  const lit = s => "'" + String(s).replace(/'/g, "''") + "'";

  async function saveNow() {
    clearTimeout(timer);
    if (!conn || !dirty) return;
    try {
      const script = await dumpScript();
      await idb.set(idbKey, script);
      dirty = false;
      if ($('#status')) { $('#status').textContent = 'Đã lưu trong trình duyệt'; $('#status').className = 'sb-item sb-status ok'; }
    } catch (e) {}
  }

  function arrowToRows(tbl) {
    const cols = tbl.schema.fields.map(f => f.name);
    const vecs = cols.map((_, ci) => tbl.getChildAt(ci));
    const n = Math.min(tbl.numRows, ROW_CAP);
    const values = [];
    for (let ri = 0; ri < n; ri++) {
      const row = new Array(cols.length);
      for (let ci = 0; ci < cols.length; ci++) row[ci] = normDuckVal(vecs[ci] ? vecs[ci].get(ri) : null);
      values.push(row);
    }
    return { columns: cols, values, truncated: tbl.numRows > ROW_CAP };
  }

  async function queryArr(sql) {
    const tbl = await conn.query(sql);
    return arrowToRows(tbl);
  }

  async function dumpScript() {
    const out = ['-- SQLab dump (DuckDB)'];
    const tabs = await queryArr("SELECT table_name, sql FROM duckdb_tables() WHERE schema_name='main' ORDER BY table_id");
    for (const [name, ddl] of tabs.values) {
      if (ddl) out.push(ddl.replace(/;?\s*$/, ';'));
      const data = await queryArr(`SELECT * FROM ${q(name)}`);
      if (!data.values.length) continue;
      const cols = data.columns.map(q).join(', ');
      const toSql = v => v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : lit(v);
      for (let i = 0; i < data.values.length; i += 200) {
        out.push(`INSERT INTO ${q(name)} (${cols}) VALUES\n` + data.values.slice(i, i + 200).map(r => '  (' + r.map(toSql).join(', ') + ')').join(',\n') + ';');
      }
    }
    const views = await queryArr("SELECT sql FROM duckdb_views() WHERE schema_name='main' AND NOT internal");
    for (const [vsql] of views.values) if (vsql) out.push(vsql.replace(/;?\s*$/, ';'));
    return out.join('\n') + '\n';
  }

  const eng = {
    kind: 'duckdb', gis: false, proj,
    get ready() { return !!(db && conn); },
    async open() {
      try {
        const bundles = duckdb.getJsDelivrBundles();
        const bundle = await duckdb.selectBundle(bundles);
        const wUrl = URL.createObjectURL(new Blob([`importScripts("${bundle.mainWorker}");`], { type: 'text/javascript' }));
        worker = new Worker(wUrl);
        db = new duckdb.AsyncDuckDB(new duckdb.ConsoleLogger(duckdb.LogLevel.WARNING), worker);
        await db.instantiate(bundle.mainModule, bundle.pthreadWorker);
        URL.revokeObjectURL(wUrl);
        conn = await db.connect();
      } catch (e) {
        if (worker) { try { worker.terminate(); } catch (_) {} worker = null; }
        db = conn = null;
        const hint = location.protocol === 'file:' ? ' (Trình duyệt chặn Web Worker khi mở bằng file:// — hãy chạy qua HTTP server như python -m http.server hoặc Live Server).' : '';
        throw new Error((e.message || e) + hint);
      }
      try {
        const saved = await idb.get(idbKey);
        if (saved && typeof saved === 'string' && saved.trim()) await eng.runScript(saved);
      } catch (e) {}
      dirty = false;
    },
    async flush() { await saveNow(); },
    async close() {
      await saveNow();
      if (conn) { try { await conn.close(); } catch (e) {} conn = null; }
      if (db) { try { await db.terminate(); } catch (e) {} db = null; }
      if (worker) { try { worker.terminate(); } catch (e) {} worker = null; }
    },
    async destroy() { try { await idb.del(idbKey); } catch (e) {} },
    markDirty() { dirty = true; clearTimeout(timer); timer = setTimeout(saveNow, 1200); },
    async exec(sql, atomic) {
      const stms = splitStatements(sql).map(s => s.text).filter(t => blankLit(t).trim());
      const results = []; let changes = 0, count = 0;
      const own = /\b(begin|commit|rollback|checkpoint)\b/i.test(blankLit(sql));
      if (atomic && !own) await conn.query('BEGIN TRANSACTION');
      try {
        for (const text of stms) {
          count++;
          const tbl = await conn.query(text);
          const clean = blankLit(text).trim();
          const isDml = /^(insert|update|delete|merge|copy)\b/i.test(clean);
          const cols = tbl.schema.fields.map(f => f.name);
          if (isDml && cols.length === 1 && cols[0] === 'Count' && tbl.numRows === 1) {
            changes += Number(tbl.getChildAt(0)?.get(0) || 0);
          } else if (cols.length && !/^(create|drop|alter|pragma|use|set)\b/i.test(clean)) {
            results.push(arrowToRows(tbl));
          }
        }
        if (atomic && !own) await conn.query('COMMIT');
      } catch (e) {
        if (atomic && !own) try { await conn.query('ROLLBACK'); } catch (_) {}
        e.stmtNo = count; throw e;
      }
      return { results, changes, count };
    },
    async runScript(script) {
      const stms = splitStatements(script).map(s => s.text).filter(t => blankLit(t).trim());
      for (const text of stms) await conn.query(text);
    },
    async schema() {
      const t = await queryArr("SELECT table_name, table_type FROM information_schema.tables WHERE table_schema='main' ORDER BY table_name");
      const c = await queryArr("SELECT table_name, column_name, data_type, is_nullable FROM information_schema.columns WHERE table_schema='main' ORDER BY table_name, ordinal_position");
      const pks = new Map(), fks = new Map();
      try {
        const cons = await queryArr("SELECT table_name, constraint_type, constraint_column_names, constraint_text FROM duckdb_constraints() WHERE schema_name='main'");
        for (const [tn, ct, colNames, ctext] of cons.values) {
          if (ct === 'PRIMARY KEY' && colNames) {
            const arr = typeof colNames === 'string' && colNames.startsWith('[') ? JSON.parse(colNames) : [String(colNames)];
            pks.set(tn, new Set(arr));
          } else if (ct === 'FOREIGN KEY' && ctext) {
            const m = /FOREIGN KEY\s*\(([^)]+)\)\s*REFERENCES\s+("[^"]+"|\w+)\s*\(([^)]+)\)/i.exec(ctext);
            if (m) {
              const lc = m[1].replace(/"/g, '').trim(), rt = m[2].replace(/"/g, '').trim(), rc = m[3].replace(/"/g, '').trim();
              if (!fks.has(tn)) fks.set(tn, []);
              fks.get(tn).push({ col: lc, refTable: rt, refCol: rc });
            }
          }
        }
      } catch (e) {}
      const colMap = new Map();
      for (const [tn, cn, dt, nul] of c.values) {
        if (!colMap.has(tn)) colMap.set(tn, []);
        colMap.get(tn).push({ n: cn, t: dt, nn: nul === 'NO' ? 1 : 0, pk: pks.get(tn)?.has(cn) ? 1 : 0 });
      }
      const meta = [];
      for (const [name, type] of t.values) {
        let n = null;
        if (type === 'BASE TABLE') { try { n = Number((await queryArr(`SELECT COUNT(*) FROM ${q(name)}`)).values[0][0]); } catch (e) {} }
        meta.push({ name, schema: 'main', type: type === 'VIEW' ? 'view' : 'table', cols: colMap.get(name) || [], fks: fks.get(name) || [], n });
      }
      return meta;
    },
    async objects(meta) {
      let idxs = [];
      try {
        const ir = await queryArr("SELECT index_name, table_name, sql FROM duckdb_indexes() WHERE schema_name='main'");
        idxs = ir.values.map(([name, table, def]) => ({ name, table, def }));
      } catch (e) {}
      return {
        schemas: [{
          name: 'main',
          tables: meta.filter(m => m.type === 'table'),
          views: meta.filter(m => m.type === 'view'),
          functions: [],
          triggers: [],
          indexes: idxs
        }]
      };
    },
    async inspect(name) {
      const m = (await eng.schema()).find(x => x.name === name);
      if (!m) throw new Error('Không tìm thấy bảng ' + name);
      let ddl = '';
      try {
        const r = await queryArr(`SELECT sql FROM duckdb_tables() WHERE table_name=${lit(name)} UNION ALL SELECT sql FROM duckdb_views() WHERE view_name=${lit(name)}`);
        ddl = (r.values[0] && r.values[0][0]) || '';
      } catch (e) {}
      let indexes = [], constraints = [];
      try {
        const ir = await queryArr(`SELECT index_name, is_unique, sql FROM duckdb_indexes() WHERE table_name=${lit(name)}`);
        indexes = ir.values.map(([nm, u, sql]) => ({ name: nm, unique: !!u, def: sql || nm }));
      } catch (e) {}
      try {
        const cr = await queryArr(`SELECT constraint_type, constraint_text FROM duckdb_constraints() WHERE table_name=${lit(name)}`);
        constraints = cr.values.map(([k, d], i) => ({ name: 'c_' + i, kind: k, def: d }));
      } catch (e) {}
      const fkOf = {}; (m.fks || []).forEach(f => { fkOf[f.col] = `${f.refTable}(${f.refCol})`; });
      return {
        name, schema: 'main', type: m.type,
        columns: m.cols.map(c => ({ ...c, d: null, fk: fkOf[c.n] || null })),
        indexes, constraints, ddl: ddl ? ddl.replace(/;?\s*$/, ';') : `-- ${name}`, n: m.n
      };
    },
    async tableData(name, limit) { return queryArr(`SELECT * FROM ${q(name)} LIMIT ${limit}`); },
    async drop(name, type) { await conn.query(`DROP ${type === 'view' ? 'VIEW' : 'TABLE'} ${q(name)}`); },
    async validate(sql) {
      const b = blankLit(sql).trim();
      if (/^(summarize|pivot|unpivot|describe|show)\b/i.test(b)) return null;
      try { const st = await conn.prepare(sql); await st.close(); return null; }
      catch (e) {
        if (/not implemented|prepared statement/i.test(e.message || '')) return null;
        return { message: e.message || String(e), pos: null };
      }
    },
    async dump(name) { return { app: 'sqlab', version: 2, engine: 'duckdb', name, script: await dumpScript() }; },
    async registerFile(name, u8) { if (db && db.registerFileBuffer) await db.registerFileBuffer(name, u8); }
  };
  return eng;
}
