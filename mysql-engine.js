'use strict';
/* Engine MySQL-style (AlaSQL, chạy JS trực tiếp trên trình duyệt). Tải khi người dùng chọn. */
const MYSQL_URL = 'https://cdn.jsdelivr.net/npm/alasql@4/+esm';
let _alasqlLib = null;

async function loadMysqlLib() {
  if (window.SQLAB_MYSQL_LIB) return window.SQLAB_MYSQL_LIB;
  if (_alasqlLib) return _alasqlLib;
  try {
    const mod = await import(window.SQLAB_MYSQL_URL || MYSQL_URL);
    _alasqlLib = mod.default || mod.alasql || mod;
    return _alasqlLib;
  } catch (e) {
    _alasqlLib = null;
    throw new Error('Không tải được engine MySQL (AlaSQL) từ CDN (' + (e.message || e) + '). Kiểm tra kết nối Internet.');
  }
}

function normMyVal(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (v instanceof Date) return v.toISOString().replace('T', ' ').slice(0, 19);
  if (v instanceof Uint8Array) return v;
  if (typeof v === 'object') { try { return JSON.stringify(v); } catch (e) { return String(v); } }
  return v;
}

function makeMysqlEngine(alasql, proj) {
  let adb = null, dirty = false, timer = 0;
  const idbKey = 'mysql:' + proj.id;
  const dbName = 'sqlab_my_' + proj.id.replace(/[^a-zA-Z0-9_]/g, '_');
  const lit = v => v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : "'" + String(v).replace(/'/g, "''") + "'";

  function tableNames() {
    if (!adb || !adb.tables) return [];
    return Object.keys(adb.tables).sort();
  }

  function buildDDL(name) {
    const tb = adb.tables[name];
    if (!tb) return '';
    if (tb.view) return `CREATE VIEW ${q(name)} AS -- view;`;
    const cols = (tb.columns || []).map(c => {
      const tp = c.dbtypeid || 'TEXT';
      const nn = c.notnull ? ' NOT NULL' : '';
      const ai = c.identity ? ' AUTO_INCREMENT' : '';
      const pk = (tb.pk && tb.pk.columns && tb.pk.columns.includes(c.columnid) && tb.pk.columns.length === 1) ? ' PRIMARY KEY' : '';
      return `  ${q(c.columnid)} ${tp}${nn}${ai}${pk}`;
    });
    if (tb.pk && tb.pk.columns && tb.pk.columns.length > 1) cols.push(`  PRIMARY KEY (${tb.pk.columns.map(q).join(', ')})`);
    return `CREATE TABLE ${q(name)} (\n${cols.join(',\n')}\n);`;
  }

  function dumpScript() {
    const out = ['-- SQLab dump (MySQL / AlaSQL)'];
    for (const name of tableNames()) {
      const tb = adb.tables[name];
      if (!tb || tb.view) continue;
      out.push(buildDDL(name));
      const rows = tb.data || [];
      if (!rows.length) continue;
      const cols = (tb.columns && tb.columns.length ? tb.columns.map(c => c.columnid) : Object.keys(rows[0]));
      for (let i = 0; i < rows.length; i += 200) {
        const vals = rows.slice(i, i + 200).map(r => '  (' + cols.map(c => lit(normMyVal(r[c]))).join(', ') + ')').join(',\n');
        out.push(`INSERT INTO ${q(name)} (${cols.map(q).join(', ')}) VALUES\n${vals};`);
      }
    }
    return out.join('\n') + '\n';
  }

  async function saveNow() {
    clearTimeout(timer);
    if (!adb || !dirty) return;
    try {
      await idb.set(idbKey, dumpScript());
      dirty = false;
      if ($('#status')) { $('#status').textContent = 'Đã lưu trong trình duyệt'; $('#status').className = 'sb-item sb-status ok'; }
    } catch (e) {}
  }

  function toGridResult(res, sql) {
    const rows = res.slice(0, ROW_CAP);
    let cols = [];
    if (rows.length && typeof rows[0] === 'object' && rows[0] !== null) {
      const set = new Set();
      for (const r of rows) for (const k of Object.keys(r)) set.add(k);
      cols = [...set];
    } else {
      const m = /\bfrom\s+(`[^`]+`|"[^"]+"|\w+)/i.exec(blankLit(sql));
      const tb = m && adb.tables[m[1].replace(/[`"]/g, '')];
      cols = tb && tb.columns ? tb.columns.map(c => c.columnid) : ['Kết quả'];
    }
    return {
      columns: cols,
      values: rows.map(r => (typeof r === 'object' && r !== null) ? cols.map(c => normMyVal(r[c])) : [normMyVal(r)]),
      truncated: res.length > ROW_CAP
    };
  }

  const eng = {
    kind: 'mysql', gis: false, proj,
    get ready() { return !!adb; },
    async open() {
      if (alasql.databases && alasql.databases[dbName]) delete alasql.databases[dbName];
      adb = new alasql.Database(dbName);
      try {
        const saved = await idb.get(idbKey);
        if (saved && typeof saved === 'string' && saved.trim()) await eng.runScript(saved);
      } catch (e) {}
      dirty = false;
    },
    async flush() { await saveNow(); },
    async close() { await saveNow(); adb = null; },
    async destroy() {
      if (alasql.databases && alasql.databases[dbName]) delete alasql.databases[dbName];
      try { await idb.del(idbKey); } catch (e) {}
    },
    markDirty() { dirty = true; clearTimeout(timer); timer = setTimeout(saveNow, 1200); },
    async exec(sql, atomic) {
      const stms = splitStatements(sql).map(s => s.text).filter(t => blankLit(t).trim());
      const results = []; let changes = 0, count = 0;
      const snap = atomic && (typeof hasWriteStmt !== 'function' || hasWriteStmt(sql)) ? dumpScript() : null;
      try {
        for (const text of stms) {
          count++;
          const r = adb.exec(text);
          const clean = blankLit(text).trim();
          if (Array.isArray(r) && !/^(create|drop|alter|insert|update|delete|truncate)\b/i.test(clean)) {
            results.push(toGridResult(r, text));
          } else if (typeof r === 'number' && /^(insert|update|delete|replace)\b/i.test(clean)) {
            changes += r;
          }
        }
      } catch (e) {
        if (snap !== null) {
          try {
            if (alasql.databases && alasql.databases[dbName]) delete alasql.databases[dbName];
            adb = new alasql.Database(dbName);
            await eng.runScript(snap);
          } catch (_) {}
        }
        e.stmtNo = count; throw e;
      }
      return { results, changes, count };
    },
    async runScript(script) {
      const stms = splitStatements(script).map(s => s.text).filter(t => blankLit(t).trim());
      for (const text of stms) adb.exec(text);
    },
    async schema() {
      const meta = [];
      for (const name of tableNames()) {
        const tb = adb.tables[name];
        const pkSet = new Set((tb.pk && tb.pk.columns) || []);
        const cols = (tb.columns || []).map(c => ({
          n: c.columnid, t: c.dbtypeid || '', nn: c.notnull ? 1 : 0, pk: (pkSet.has(c.columnid) || c.primarykey) ? 1 : 0
        }));
        const fks = [];
        if (Array.isArray(tb.fkeys)) {
          for (const fk of tb.fkeys) {
            if (fk && fk.columns && fk.refcolumns) {
              fks.push({ col: fk.columns[0], refTable: fk.reftableid, refCol: fk.refcolumns[0] });
            }
          }
        }
        meta.push({ name, schema: 'main', type: tb.view ? 'view' : 'table', cols, fks, n: tb.data ? tb.data.length : 0 });
      }
      return meta;
    },
    async objects(meta) {
      return {
        schemas: [{
          name: 'main',
          tables: meta.filter(m => m.type === 'table'),
          views: meta.filter(m => m.type === 'view'),
          functions: [],
          triggers: [],
          indexes: []
        }]
      };
    },
    async inspect(name) {
      const tb = adb.tables[name];
      if (!tb) throw new Error('Không tìm thấy bảng ' + name);
      const m = (await eng.schema()).find(x => x.name === name);
      const fkOf = {}; (m.fks || []).forEach(f => { fkOf[f.col] = `${f.refTable}(${f.refCol})`; });
      const pkCols = (tb.pk && tb.pk.columns) || m.cols.filter(c => c.pk).map(c => c.n);
      const constraints = pkCols.length ? [{ name: 'primary', kind: 'PRIMARY KEY', def: `(${pkCols.join(', ')})` }] : [];
      (m.fks || []).forEach((f, i) => constraints.push({ name: 'fk_' + i, kind: 'FOREIGN KEY', def: `(${f.col}) REFERENCES ${f.refTable}(${f.refCol})` }));
      return {
        name, schema: 'main', type: m.type,
        columns: m.cols.map(c => ({ ...c, d: c.identity ? 'AUTO_INCREMENT' : null, fk: fkOf[c.n] || null })),
        indexes: [], constraints, ddl: buildDDL(name), n: m.n
      };
    },
    async tableData(name, limit) {
      const r = adb.exec(`SELECT * FROM ${q(name)} LIMIT ${limit}`);
      return toGridResult(Array.isArray(r) ? r : [], `SELECT * FROM ${q(name)}`);
    },
    async drop(name, type) { adb.exec(`DROP ${type === 'view' ? 'VIEW' : 'TABLE'} ${q(name)}`); },
    async validate(sql) {
      try { alasql.parse(sql); return null; }
      catch (e) { return { message: e.message || String(e), pos: null }; }
    },
    async dump(name) { return { app: 'sqlab', version: 2, engine: 'mysql', name, script: dumpScript() }; }
  };
  return eng;
}
