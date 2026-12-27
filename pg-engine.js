'use strict';
/* Engine PostgreSQL (PGlite, chạy bằng WebAssembly) + PostGIS. Chỉ tải khi người dùng chọn. */
const PG_URL = 'https://cdn.jsdelivr.net/npm/@electric-sql/pglite@0.5.8/dist/index.js';
const PGIS_URL = 'https://cdn.jsdelivr.net/npm/@electric-sql/pglite-postgis@0.2.8/dist/index.js';
const PG_HIDDEN = ['spatial_ref_sys', 'geometry_columns', 'geography_columns', 'raster_columns', 'raster_overviews'];
let _pgCore = null, _pgGis = null;

async function loadPgLib(wantGis) {
  if (window.SQLAB_PG_LIB) return window.SQLAB_PG_LIB; // dùng cho kiểm thử
  try {
    if (!_pgCore) _pgCore = import(window.SQLAB_PG_URL || PG_URL);
    const core = await _pgCore; let gis = null;
    if (wantGis) { if (!_pgGis) _pgGis = import(window.SQLAB_PGIS_URL || PGIS_URL); gis = await _pgGis; }
    return { PGlite: core.PGlite, postgis: gis && gis.postgis };
  } catch (e) {
    _pgCore = _pgGis = null;
    throw new Error('Không tải được PostgreSQL từ mạng (' + (e.message || e) + '). Hãy kiểm tra kết nối Internet.');
  }
}

function normVal(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'bigint') return v >= -9007199254740991n && v <= 9007199254740991n ? Number(v) : v.toString();
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (v instanceof Date) return v.toISOString().replace('T', ' ').replace('Z', '+00');
  if (v instanceof Uint8Array) return v;
  if (typeof v === 'object') return JSON.stringify(v, (k, x) => typeof x === 'bigint' ? x.toString() : x);
  return v;
}
const sqlLit = s => "'" + String(s).replace(/'/g, "''") + "'";

function makePgEngine(lib, proj) {
  let pg = null, gisOn = false, hidden = new Set(), geo_oid = {};
  const dn = 'sqlab-pg-' + proj.id;
  const rows = async (sql, params) => (await pg.query(sql, params || [], { rowMode: 'array' })).rows;
  const keep = v => v; // giữ nguyên chuỗi ngày/giờ đúng như PostgreSQL hiển thị
  async function detectGis() {
    gisOn = (await rows("SELECT 1 FROM pg_extension WHERE extname='postgis'")).length > 0;
    hidden = gisOn ? new Set(PG_HIDDEN) : new Set();
    if (gisOn && !geo_oid.geometry) { const o = (await rows("SELECT 'geometry'::regtype::oid::int, 'geography'::regtype::oid::int"))[0]; geo_oid = { geometry: o[0], geography: o[1] }; }
    eng.gis = gisOn;
  }
  async function convertGeom(res, oids) {
    if (!gisOn) return res;
    const geo = [];
    for (let ci = 0; ci < oids.length; ci++) {
      const isG = oids[ci] === geo_oid.geometry, isP = oids[ci] === geo_oid.geography;
      if (!isG && !isP) continue;
      const uniq = [...new Set(res.values.slice(0, 5000).map(r => r[ci]).filter(v => typeof v === 'string'))].slice(0, 3000);
      if (!uniq.length) continue;
      const src = `(SELECT v::${isP ? 'geography::geometry' : 'geometry'} AS g, i FROM unnest($1::text[]) WITH ORDINALITY t(v,i)) s`;
      let r = null;
      try { r = await rows(`SELECT ST_AsEWKT(g), ST_AsGeoJSON(CASE WHEN ST_SRID(g) IN (0,4326) THEN g ELSE ST_Transform(g,4326) END) FROM ${src} ORDER BY i`, [uniq]); }
      catch (e) { try { r = await rows(`SELECT ST_AsEWKT(g), ST_AsGeoJSON(g) FROM ${src} ORDER BY i`, [uniq]); } catch (e2) { continue; } }
      const map = new Map(uniq.map((u, i) => [u, r[i]]));
      const gj = res.values.map(row => { const m = map.get(row[ci]); return m ? m[1] : null; });
      for (const row of res.values) { const m = map.get(row[ci]); if (m !== undefined) row[ci] = m[0]; }
      geo.push({ ci, name: res.columns[ci], gj });
    }
    if (geo.length) res.geo = geo;
    return res;
  }
  const WKT_RE = /^\s*(SRID=\d+;)?\s*(POINT|LINESTRING|POLYGON|MULTIPOINT|MULTILINESTRING|MULTIPOLYGON|GEOMETRYCOLLECTION)\b/i;
  const GJ_RE = /^\s*\{\s*"type"\s*:\s*"(Point|LineString|Polygon|MultiPoint|MultiLineString|MultiPolygon|GeometryCollection)"/i;
  /* cột chữ chứa WKT/EWKT/GeoJSON (vd. ST_AsText, ST_AsGeoJSON) cũng được vẽ lên bản đồ */
  async function textGeo(res) {
    if (!gisOn) return res;
    const have = new Set((res.geo || []).map(g => g.ci));
    for (let ci = 0; ci < res.columns.length; ci++) {
      if (have.has(ci)) continue;
      const first = res.values.find(r => typeof r[ci] === 'string'); if (!first) continue;
      const isW = WKT_RE.test(first[ci]), isJ = !isW && GJ_RE.test(first[ci]); if (!isW && !isJ) continue;
      const uniq = [...new Set(res.values.slice(0, 5000).map(r => r[ci]).filter(v => typeof v === 'string'))].slice(0, 3000);
      const sql = `SELECT ST_AsGeoJSON(CASE WHEN ST_SRID(g) IN (0,4326) THEN g ELSE ST_Transform(g,4326) END) FROM (SELECT ${isW ? 'ST_GeomFromEWKT(v)' : 'ST_GeomFromGeoJSON(v)'} AS g, i FROM unnest($1::text[]) WITH ORDINALITY t(v,i)) s ORDER BY i`;
      let r;
      try { r = await rows(sql, [uniq]); }
      catch (e) { r = []; for (const u of uniq.slice(0, 300)) { try { r.push((await rows(sql, [[u]]))[0]); } catch (e2) { r.push([null]); } } }
      const map = new Map(uniq.map((u, i) => [u, r[i] ? r[i][0] : null]));
      const gj = res.values.map(row => typeof row[ci] === 'string' ? (map.get(row[ci]) ?? null) : null);
      if (gj.some(Boolean)) (res.geo = res.geo || []).push({ ci, name: res.columns[ci], gj });
    }
    return res;
  }
  async function toResult(r) {
    const values = r.rows.length > ROW_CAP ? r.rows.slice(0, ROW_CAP) : r.rows;
    const res = { columns: r.fields.map(f => f.name), values: values.map(row => row.map(normVal)), truncated: r.rows.length > ROW_CAP };
    return textGeo(await convertGeom(res, r.fields.map(f => f.dataTypeID)));
  }
  async function relMeta() {
    const r = await rows(`SELECT n.nspname,c.relname,c.relkind,a.attname,format_type(a.atttypid,a.atttypmod),a.attnotnull,
      EXISTS(SELECT 1 FROM pg_index i WHERE i.indrelid=c.oid AND i.indisprimary AND a.attnum=ANY(i.indkey))
      FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace JOIN pg_attribute a ON a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped
      WHERE n.nspname NOT LIKE 'pg_%' AND n.nspname <> 'information_schema' AND c.relkind IN ('r','v','p','m') ORDER BY n.nspname,c.relname,a.attnum`);
    const map = new Map();
    for (const [sch, name, kind, an, t, nn, pk] of r) {
      if (hidden.has(name) && sch === 'public') continue;
      const k = sch + '.' + name;
      if (!map.has(k)) map.set(k, { name, schema: sch, type: kind === 'v' || kind === 'm' ? 'view' : 'table', cols: [], fks: [], n: null });
      map.get(k).cols.push({ n: an, t, nn: nn ? 1 : 0, pk: pk ? 1 : 0 });
    }
    try {
      const fkr = await rows(`SELECT n.nspname, c.relname, a.attname, nr.nspname, cr.relname, ar.attname
        FROM pg_constraint con
        JOIN pg_class c ON c.oid=con.conrelid JOIN pg_namespace n ON n.oid=c.relnamespace
        JOIN pg_class cr ON cr.oid=con.confrelid JOIN pg_namespace nr ON nr.oid=cr.relnamespace
        JOIN unnest(con.conkey, con.confkey) AS k(ak, fk) ON true
        JOIN pg_attribute a ON a.attrelid=c.oid AND a.attnum=k.ak
        JOIN pg_attribute ar ON ar.attrelid=cr.oid AND ar.attnum=k.fk
        WHERE con.contype='f' AND n.nspname NOT LIKE 'pg_%'`);
      for (const [sch, tbl, col, , rt, rc] of fkr) {
        const m = map.get(sch + '.' + tbl);
        if (m) m.fks.push({ col, refTable: rt, refCol: rc });
      }
    } catch (e) {}
    return [...map.values()];
  }
  const eng = {
    kind: 'pg', proj, gis: false,
    get ready() { return !!pg; },
    async open() {
      const opts = { parsers: { 1082: keep, 1083: keep, 1114: keep, 1184: keep, 1266: keep } };
      if (proj.postgis) opts.extensions = { postgis: lib.postgis };
      pg = new lib.PGlite(lib.dataDir || ('idb://' + dn), opts);
      await pg.waitReady;
      try { await pg.exec("SET statement_timeout = '15000';"); } catch (e) {}
      if (proj.postgis) await pg.exec('CREATE EXTENSION IF NOT EXISTS postgis');
      await detectGis();
    },
    async flush() { try { if (pg) await pg.syncToFs(); } catch (e) {} },
    async close() { if (pg) { const p = pg; pg = null; try { await p.close(); } catch (e) {} } },
    async destroy() {
      try {
        const names = indexedDB.databases ? (await indexedDB.databases()).map(d => d.name).filter(n => n && n.includes(dn)) : [];
        for (const n of names.length ? names : ['/pglite/' + dn, dn]) await new Promise(res => { const r = indexedDB.deleteDatabase(n); r.onsuccess = r.onerror = r.onblocked = () => res(); });
      } catch (e) {}
    },
    markDirty() {},
    async exec(sql, atomic) {
      const stms = splitStatements(sql).map(s => s.text).filter(t => blankLit(t).trim());
      const raws = [], results = []; let changes = 0, count = 0;
      const own = /\b(begin|commit|rollback|savepoint|release|start\s+transaction)\b/i.test(blankLit(sql));
      const one = async cx => {
        for (const text of stms) {
          count++;
          const r = await cx.query(text, [], { rowMode: 'array' });
          if (r.fields && r.fields.length) raws.push(r);
          else if (/^\s*(insert|update|delete|merge|copy)\b/i.test(blankLit(text))) changes += r.affectedRows || 0;
        }
      };
      try { if (atomic && !own) await pg.transaction(cx => one(cx)); else await one(pg); }
      catch (e) { e.stmtNo = count; throw e; }
      for (const r of raws) results.push(await toResult(r)); // sau giao dịch, tránh khóa chéo
      return { results, changes, count };
    },
    async runScript(script) { await pg.exec(script); },
    async schema() {
      await detectGis();
      const all = await relMeta(), pub = all.filter(m => m.schema === 'public');
      const tabs = pub.filter(m => m.type === 'table');
      if (tabs.length) {
        try {
          const cr = await rows(tabs.map(m => `SELECT ${sqlLit(m.name)} AS t, COUNT(*)::int AS n FROM ${q(m.name)}`).join(' UNION ALL '));
          cr.forEach(([t, n]) => { tabs.find(m => m.name === t).n = n; });
        } catch (e) {}
      }
      return pub;
    },
    async objects(pubMeta) {
      const all = await relMeta(), schemas = new Map();
      const names = await rows("SELECT nspname FROM pg_namespace WHERE nspname NOT LIKE 'pg_%' AND nspname <> 'information_schema' ORDER BY 1");
      for (const [n] of names) schemas.set(n, { name: n, tables: [], views: [], functions: [], triggers: [], indexes: [] });
      if (!schemas.has('public')) schemas.set('public', { name: 'public', tables: [], views: [], functions: [], triggers: [], indexes: [] });
      for (const m of all) { const sc = schemas.get(m.schema); if (!sc) continue; const own = m.schema === 'public' && pubMeta && pubMeta.find(x => x.name === m.name); (m.type === 'view' ? sc.views : sc.tables).push(own || m); }
      const fns = await rows(`SELECT n.nspname, p.proname, pg_get_function_identity_arguments(p.oid), pg_get_function_result(p.oid) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
        WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid=p.oid AND d.deptype='e') ORDER BY 1,2`);
      for (const [sn, name, args, ret] of fns) schemas.get(sn) && schemas.get(sn).functions.push({ name, args, ret });
      const trg = await rows(`SELECT n.nspname, t.tgname, c.relname, pg_get_triggerdef(t.oid) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
        WHERE NOT t.tgisinternal AND n.nspname NOT IN ('pg_catalog','information_schema') ORDER BY 1,2`);
      for (const [sn, name, table, def] of trg) schemas.get(sn) && schemas.get(sn).triggers.push({ name, table, def });
      const idx = await rows("SELECT schemaname, indexname, tablename, indexdef FROM pg_indexes WHERE schemaname NOT IN ('pg_catalog','information_schema') ORDER BY 1,2");
      for (const [sn, name, table, def] of idx) if (!(hidden.has(table)) && schemas.get(sn)) schemas.get(sn).indexes.push({ name, table, def });
      return { schemas: [...schemas.values()].filter(s => s.name === 'public' || s.tables.length || s.views.length || s.functions.length || s.triggers.length) };
    },
    async inspect(name, sch) {
      sch = sch || 'public'; const reg = q(sch) + '.' + q(name);
      const kind = (await rows('SELECT relkind FROM pg_class WHERE oid=$1::text::regclass', [reg]))[0][0];
      const cols = await rows(`SELECT a.attname, format_type(a.atttypid,a.atttypmod), a.attnotnull, pg_get_expr(d.adbin,d.adrelid), a.attidentity,
        EXISTS(SELECT 1 FROM pg_index i WHERE i.indrelid=a.attrelid AND i.indisprimary AND a.attnum=ANY(i.indkey))
        FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
        WHERE a.attrelid=$1::text::regclass AND a.attnum>0 AND NOT a.attisdropped ORDER BY a.attnum`, [reg]);
      const cons = await rows('SELECT conname, contype, pg_get_constraintdef(oid) FROM pg_constraint WHERE conrelid=$1::text::regclass ORDER BY contype=\'f\', oid', [reg]);
      const idx = await rows('SELECT indexname, indexdef FROM pg_indexes WHERE schemaname=$1 AND tablename=$2 ORDER BY 1', [sch, name]);
      const kinds = { p: 'PRIMARY KEY', u: 'UNIQUE', f: 'FOREIGN KEY', c: 'CHECK', x: 'EXCLUDE' };
      const fkOf = {}; cons.filter(c => c[1] === 'f').forEach(c => { const m = /FOREIGN KEY \(([^)]+)\) REFERENCES (.+)/.exec(c[2]); if (m) m[1].split(',').forEach(x => { fkOf[x.trim().replace(/"/g, '')] = m[2]; }); });
      const columns = cols.map(([n, t, nn, d, id, pk]) => ({ n, t, nn: nn ? 1 : 0, d: d || (id ? 'IDENTITY' : null), pk: pk ? 1 : 0, fk: fkOf[n] || null }));
      let ddl;
      if (kind === 'v' || kind === 'm') ddl = `CREATE ${kind === 'm' ? 'MATERIALIZED ' : ''}VIEW ${reg} AS\n${(await rows('SELECT pg_get_viewdef($1::text::regclass, true)', [reg]))[0][0]}`;
      else {
        const lines = cols.map(([n, t, nn, d, id]) => `  ${q(n)} ${t}${nn ? ' NOT NULL' : ''}${id ? (id === 'a' ? ' GENERATED ALWAYS AS IDENTITY' : ' GENERATED BY DEFAULT AS IDENTITY') : d ? ' DEFAULT ' + d : ''}`)
          .concat(cons.map(c => `  CONSTRAINT ${q(c[0])} ${c[2]}`));
        ddl = `CREATE TABLE ${reg} (\n${lines.join(',\n')}\n);` + idx.filter(i => !cons.some(c => c[0] === i[0])).map(i => '\n' + i[1] + ';').join('');
      }
      let n = null; if (kind === 'r' || kind === 'p') { try { n = (await rows(`SELECT COUNT(*)::int FROM ${reg}`))[0][0]; } catch (e) {} }
      return { name, schema: sch, type: kind === 'v' || kind === 'm' ? 'view' : 'table', columns, indexes: idx.map(i => ({ name: i[0], def: i[1], unique: /CREATE UNIQUE/.test(i[1]) })), constraints: cons.map(c => ({ name: c[0], kind: kinds[c[1]] || c[1], def: c[2] })), ddl, n };
    },
    async tableData(name, limit, sch) {
      const r = await pg.query(`SELECT * FROM ${sch && sch !== 'public' ? q(sch) + '.' : ''}${q(name)} LIMIT ${limit}`, [], { rowMode: 'array' });
      return toResult(r);
    },
    async drop(name, type) { await pg.exec(`DROP ${type === 'view' ? 'VIEW' : 'TABLE'} ${q(name)}`); },
    async validate(sql) {
      try { await pg.describeQuery(sql); return null; }
      catch (e) { return { message: e.message, pos: e.position ? Number(e.position) - 1 : null }; }
    },
    async dump(name) { return { app: 'sqlab', version: 2, engine: 'pg', postgis: gisOn, name, script: await dumpScript() }; }
  };

  /* ---- mini pg_dump: tạo script SQL (cấu trúc + dữ liệu) cho schema public ---- */
  async function dumpScript() {
    await detectGis();
    const out = ['-- SQLab dump (PostgreSQL)'];
    if (gisOn) out.push('CREATE EXTENSION IF NOT EXISTS postgis;');
    const seqs = await rows(`SELECT s.sequencename, s.data_type::text, s.start_value::text, s.increment_by::text, s.min_value::text, s.max_value::text, s.last_value::text
      FROM pg_sequences s WHERE s.schemaname='public' AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid=(quote_ident(s.schemaname)||'.'||quote_ident(s.sequencename))::regclass AND d.deptype IN ('a','i'))`);
    for (const [n, dt, st, inc, mn, mx, last] of seqs) {
      out.push(`CREATE SEQUENCE ${q(n)} AS ${dt} START ${st} INCREMENT ${inc} MINVALUE ${mn} MAXVALUE ${mx};`);
      if (last !== null) out.push(`SELECT setval(${sqlLit(q(n))}, ${last});`);
    }
    const tabs = (await rows("SELECT c.oid::int, c.relname FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relkind IN ('r','p') ORDER BY c.oid")).filter(t => !hidden.has(t[1]));
    const info = [];
    for (const [oid, name] of tabs) {
      const cols = await rows(`SELECT a.attname, format_type(a.atttypid,a.atttypmod), a.attnotnull, a.attidentity, a.attgenerated, pg_get_expr(d.adbin,d.adrelid)
        FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
        WHERE a.attrelid=$1::oid AND a.attnum>0 AND NOT a.attisdropped ORDER BY a.attnum`, [oid]);
      const defs = [], dataCols = [], serial = []; let always = false;
      for (const [cn, ty, nn, ident, gen, dflt] of cols) {
        let t = ty, extra = '';
        if (gen === 's') extra = ` GENERATED ALWAYS AS (${dflt}) STORED`;
        else {
          dataCols.push(cn);
          if (ident) { extra = ident === 'a' ? ' GENERATED ALWAYS AS IDENTITY' : ' GENERATED BY DEFAULT AS IDENTITY'; serial.push(cn); if (ident === 'a') always = true; }
          else if (dflt && /^nextval\('.*'::regclass\)$/.test(dflt) && /^(integer|bigint|smallint)$/.test(ty)) { t = ty === 'integer' ? 'serial' : ty === 'bigint' ? 'bigserial' : 'smallserial'; serial.push(cn); }
          else if (dflt) extra = ' DEFAULT ' + dflt;
        }
        defs.push(`  ${q(cn)} ${t}${nn ? ' NOT NULL' : ''}${extra}`);
      }
      out.push(`CREATE TABLE ${q(name)} (\n${defs.join(',\n')}\n);`);
      info.push({ name, dataCols, serial, always });
    }
    for (const t of info) {
      if (!t.dataCols.length) continue;
      const data = await rows(`SELECT ${t.dataCols.map(c => `quote_nullable(${q(c)}::text)`).join(',')} FROM ${q(t.name)}`);
      for (let i = 0; i < data.length; i += 200) {
        out.push(`INSERT INTO ${q(t.name)} (${t.dataCols.map(q).join(', ')})${t.always ? ' OVERRIDING SYSTEM VALUE' : ''} VALUES\n` + data.slice(i, i + 200).map(r => '  (' + r.join(', ') + ')').join(',\n') + ';');
      }
    }
    for (const t of info) for (const c of t.serial) {
      out.push(`SELECT setval(pg_get_serial_sequence(${sqlLit('public.' + q(t.name))}, ${sqlLit(c)}), COALESCE((SELECT MAX(${q(c)}) FROM ${q(t.name)}), 0) + 1, false);`);
    }
    const cons = await rows(`SELECT quote_ident(r.relname), quote_ident(c.conname), pg_get_constraintdef(c.oid), r.relname
      FROM pg_constraint c JOIN pg_class r ON r.oid=c.conrelid
      WHERE c.connamespace='public'::regnamespace AND c.contype IN ('p','u','c','f','x') AND c.conparentid=0 ORDER BY (c.contype='f'), c.oid`);
    for (const [t, cn, def, raw] of cons) if (!hidden.has(raw)) out.push(`ALTER TABLE ${t} ADD CONSTRAINT ${cn} ${def};`);
    const idx = await rows(`SELECT indexdef, tablename FROM pg_indexes WHERE schemaname='public' AND indexname NOT IN
      (SELECT conname FROM pg_constraint WHERE connamespace='public'::regnamespace AND contype IN ('p','u','x'))`);
    for (const [def, tn] of idx) if (!hidden.has(tn)) out.push(def + ';');
    const views = await rows("SELECT quote_ident(c.relname), pg_get_viewdef(c.oid,true), c.relname FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relkind='v' ORDER BY c.oid");
    for (const [v, def, raw] of views) if (!hidden.has(raw)) out.push(`CREATE VIEW ${v} AS ${def.trim().replace(/;$/, '')};`);
    return out.join('\n') + '\n';
  }
  return eng;
}
