let PGMODE = false, GISON = false, LANG_KIND = 'sqlite';
const KW_BASE = ('select from where and or not null insert into values update set delete create table drop alter add column rename to index view trigger primary key foreign references default unique check constraint join inner left right outer cross natural on using as group by order having limit offset distinct union intersect except all case when then else end is in like glob between exists asc desc autoincrement integer int text real blob numeric varchar char boolean date datetime if begin commit rollback transaction savepoint release pragma with recursive replace cast returning collate over partition window filter true false vacuum explain analyze temp temporary cascade restrict').split(' ');
const KW_PGX = ('serial bigserial smallserial uuid jsonb json timestamp timestamptz interval bytea geometry geography ilike similar schema extension sequence materialized lateral only generated always identity overriding system value truncate restart do language function procedure array').split(' ');
const KW_DUCK = ('qualify pivot unpivot exclude replace summarize describe show columns tables databases copy export import attach detach struct list map hugeint double timestamp_ms enum sample asof positional semi anti ilike lateral returning').split(' ');
const KW_MYSQL = ('auto_increment show databases tables columns describe engine innodb charset utf8mb4 unsigned zerofill tinytext mediumtext longtext tinyint mediumint bigint datetime enum regexp rlike duplicate key modify change after first ignore').split(' ');
const FUNCS_BASE = ['count', 'sum', 'avg', 'min', 'max', 'round', 'abs', 'length', 'lower', 'upper', 'substr', 'replace', 'trim', 'ltrim', 'rtrim', 'instr', 'coalesce', 'ifnull', 'nullif', 'iif', 'typeof', 'random', 'date', 'time', 'datetime', 'julianday', 'strftime', 'group_concat', 'printf', 'json_extract', 'json_array', 'json_object', 'row_number', 'rank', 'dense_rank', 'lag', 'lead', 'total', 'hex', 'quote', 'last_insert_rowid', 'changes'];
const FUNCS_PG = ['count', 'sum', 'avg', 'min', 'max', 'round', 'floor', 'ceil', 'abs', 'power', 'sqrt', 'random', 'length', 'lower', 'upper', 'substring', 'replace', 'trim', 'left', 'right', 'split_part', 'regexp_replace', 'position', 'concat', 'concat_ws', 'coalesce', 'nullif', 'greatest', 'least', 'now', 'current_date', 'current_timestamp', 'age', 'date_trunc', 'extract', 'to_char', 'to_date', 'to_timestamp', 'string_agg', 'array_agg', 'unnest', 'array_length', 'generate_series', 'gen_random_uuid', 'jsonb_build_object', 'jsonb_agg', 'row_number', 'rank', 'dense_rank', 'lag', 'lead'];
const FUNCS_GIS = ['ST_Point', 'ST_MakePoint', 'ST_SetSRID', 'ST_SRID', 'ST_Transform', 'ST_GeomFromText', 'ST_GeomFromGeoJSON', 'ST_GeogFromText', 'ST_AsText', 'ST_AsEWKT', 'ST_AsGeoJSON', 'ST_X', 'ST_Y', 'ST_Distance', 'ST_DistanceSphere', 'ST_DWithin', 'ST_Intersects', 'ST_Contains', 'ST_Within', 'ST_Covers', 'ST_Touches', 'ST_Crosses', 'ST_Overlaps', 'ST_Equals', 'ST_Buffer', 'ST_Area', 'ST_Length', 'ST_Perimeter', 'ST_Centroid', 'ST_Envelope', 'ST_Union', 'ST_Intersection', 'ST_Difference', 'ST_ConvexHull', 'ST_Collect', 'ST_MakeLine', 'ST_MakePolygon', 'ST_MakeEnvelope', 'ST_ClosestPoint', 'ST_Simplify', 'ST_IsValid', 'ST_MakeValid', 'ST_NumPoints', 'ST_GeometryType', 'ST_Extent', 'ST_AsBinary', 'postgis_version'];
const FUNCS_DUCK = ['count', 'sum', 'avg', 'min', 'max', 'median', 'quantile_cont', 'stddev', 'approx_count_distinct', 'arg_max', 'arg_min', 'first', 'last', 'list', 'string_agg', 'array_agg', 'unnest', 'list_value', 'struct_pack', 'map', 'coalesce', 'nullif', 'ifnull', 'greatest', 'least', 'round', 'floor', 'ceil', 'abs', 'sqrt', 'pow', 'length', 'lower', 'upper', 'trim', 'replace', 'substr', 'regexp_matches', 'regexp_replace', 'str_split', 'concat', 'concat_ws', 'now', 'current_date', 'date_trunc', 'date_diff', 'strftime', 'strptime', 'generate_series', 'range', 'typeof', 'row_number', 'rank', 'dense_rank', 'lag', 'lead', 'read_csv', 'read_json'];
const FUNCS_MYSQL = ['count', 'sum', 'avg', 'min', 'max', 'round', 'floor', 'ceil', 'abs', 'power', 'sqrt', 'rand', 'length', 'char_length', 'lower', 'lcase', 'upper', 'ucase', 'substring', 'substr', 'replace', 'trim', 'ltrim', 'rtrim', 'left', 'right', 'concat', 'concat_ws', 'group_concat', 'coalesce', 'ifnull', 'nullif', 'if', 'now', 'curdate', 'curtime', 'current_timestamp', 'date_format', 'datediff', 'year', 'month', 'day', 'json_extract', 'row_number', 'rank', 'dense_rank', 'lag', 'lead'];
const SNIPS_SQLITE = [
  { label: 'ctable', detail: 'snippet: tạo bảng', ins: 'CREATE TABLE ten_bang (\n  id INTEGER PRIMARY KEY AUTOINCREMENT,\n  ten TEXT NOT NULL$0\n);' },
  { label: 'sins', detail: 'snippet: INSERT', ins: 'INSERT INTO $0 () VALUES ();' },
  { label: 'sjoin', detail: 'snippet: SELECT + JOIN', ins: 'SELECT *\nFROM $0 a\nJOIN b ON a.id = b.a_id;' },
  { label: 'sgroup', detail: 'snippet: GROUP BY', ins: 'SELECT $0, COUNT(*)\nFROM \nGROUP BY ;' },
  { label: 'scte', detail: 'snippet: WITH CTE', ins: 'WITH cte AS (\n  SELECT $0\n  FROM \n)\nSELECT * FROM cte;' },
  { label: 'scase', detail: 'snippet: CASE WHEN', ins: "CASE\n  WHEN $0 THEN ''\n  ELSE ''\nEND" },
  { label: 'srank', detail: 'snippet: RANK() OVER', ins: 'RANK() OVER (PARTITION BY $0 ORDER BY  DESC) AS hang' }
];
const SNIPS_PG = [
  { label: 'ctable', detail: 'snippet: tạo bảng', ins: 'CREATE TABLE ten_bang (\n  id SERIAL PRIMARY KEY,\n  ten TEXT NOT NULL$0\n);' },
  { label: 'sins', detail: 'snippet: INSERT', ins: 'INSERT INTO $0 () VALUES ();' },
  { label: 'sjoin', detail: 'snippet: SELECT + JOIN', ins: 'SELECT *\nFROM $0 a\nJOIN b ON a.id = b.a_id;' },
  { label: 'sgroup', detail: 'snippet: GROUP BY', ins: 'SELECT $0, COUNT(*)\nFROM \nGROUP BY ;' },
  { label: 'scte', detail: 'snippet: WITH CTE', ins: 'WITH cte AS (\n  SELECT $0\n  FROM \n)\nSELECT * FROM cte;' },
  { label: 'scase', detail: 'snippet: CASE WHEN', ins: "CASE\n  WHEN $0 THEN ''\n  ELSE ''\nEND" },
  { label: 'srank', detail: 'snippet: RANK() OVER', ins: 'RANK() OVER (PARTITION BY $0 ORDER BY  DESC) AS hang' }
];
const SNIPS_DUCK = [
  { label: 'ctable', detail: 'snippet: tạo bảng DuckDB', ins: 'CREATE OR REPLACE TABLE ten_bang (\n  id INTEGER PRIMARY KEY,\n  ten VARCHAR NOT NULL$0\n);' },
  { label: 'ssum', detail: 'snippet: SUMMARIZE bảng', ins: 'SUMMARIZE $0;' },
  { label: 'squalify', detail: 'snippet: QUALIFY lọc Window', ins: 'SELECT *,\n  ROW_NUMBER() OVER (PARTITION BY $0 ORDER BY id DESC) AS rn\nFROM \nQUALIFY rn = 1;' },
  { label: 'spivot', detail: 'snippet: PIVOT xoay bảng', ins: 'PIVOT $0 ON cot_nhan USING SUM(gia_tri);' },
  { label: 'scte', detail: 'snippet: WITH CTE', ins: 'WITH cte AS (\n  SELECT $0\n  FROM \n)\nSELECT * FROM cte;' }
];
const SNIPS_MYSQL = [
  { label: 'ctable', detail: 'snippet: tạo bảng MySQL', ins: 'CREATE TABLE ten_bang (\n  id INT AUTO_INCREMENT PRIMARY KEY,\n  ten VARCHAR(120) NOT NULL$0\n);' },
  { label: 'sins', detail: 'snippet: INSERT', ins: 'INSERT INTO $0 () VALUES ();' },
  { label: 'sjoin', detail: 'snippet: SELECT + JOIN', ins: 'SELECT *\nFROM $0 a\nJOIN b ON a.id = b.a_id;' },
  { label: 'sgroup', detail: 'snippet: GROUP BY', ins: 'SELECT $0, COUNT(*)\nFROM \nGROUP BY ;' },
  { label: 'scase', detail: 'snippet: CASE WHEN', ins: "CASE\n  WHEN $0 THEN ''\n  ELSE ''\nEND" }
];
const SNIPS_GIS = [
  { label: 'cgeom', detail: 'snippet: bảng có cột không gian', ins: 'CREATE TABLE diem (\n  id SERIAL PRIMARY KEY,\n  ten TEXT,\n  geom geometry(Point, 4326)$0\n);' },
  { label: 'sgeom', detail: 'snippet: INSERT điểm', ins: "INSERT INTO $0 (ten, geom) VALUES ('A', ST_SetSRID(ST_MakePoint(106.70, 10.78), 4326));" },
  { label: 'sdist', detail: 'snippet: tìm theo khoảng cách', ins: 'SELECT ten, ST_Distance(geom::geography, ST_SetSRID(ST_MakePoint(106.70, 10.78), 4326)::geography) AS met\nFROM $0\nORDER BY met;' }
];
let KW_LIST = [], KW = new Set(), FUNCS = [], FN = new Set(), SNIPS = [], KWUP = [], LANG_VER = 0;
const _blankCache = [{ k: '', v: '' }, { k: '', v: '' }];
const _splitCache = [{ k: '', v: null }, { k: '', v: null }];
let _blankSlot = 0, _splitSlot = 0;
function clearLangCaches() {
  _blankCache[0] = { k: '', v: '' }; _blankCache[1] = { k: '', v: '' };
  _splitCache[0] = { k: '', v: null }; _splitCache[1] = { k: '', v: null };
}
function setLang(kind, gis) {
  LANG_KIND = kind || 'sqlite';
  PGMODE = LANG_KIND === 'pg'; GISON = !!gis;
  LANG_VER++;
  clearLangCaches();
  KW_LIST = LANG_KIND === 'pg' ? KW_BASE.concat(KW_PGX)
    : LANG_KIND === 'duckdb' ? KW_BASE.concat(KW_DUCK)
    : LANG_KIND === 'mysql' ? KW_BASE.concat(KW_MYSQL)
    : KW_BASE;
  KW = new Set(KW_LIST); KWUP = KW_LIST.map(k => k.toUpperCase());
  FUNCS = LANG_KIND === 'pg' ? FUNCS_PG.concat(GISON ? FUNCS_GIS : [])
    : LANG_KIND === 'duckdb' ? FUNCS_DUCK
    : LANG_KIND === 'mysql' ? FUNCS_MYSQL
    : FUNCS_BASE;
  FN = new Set(FUNCS.map(f => f.toLowerCase()));
  SNIPS = LANG_KIND === 'pg' ? SNIPS_PG.concat(GISON ? SNIPS_GIS : [])
    : LANG_KIND === 'duckdb' ? SNIPS_DUCK
    : LANG_KIND === 'mysql' ? SNIPS_MYSQL
    : SNIPS_SQLITE;
}
setLang('sqlite', false);

function hl(s) {
  if (s.length > 150000) return esc(s);
  return s.replace(/(--[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|('(?:[^']|'')*(?:'|$))|("(?:[^"]|"")*(?:"|$))|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)|([()[\],.;=+\-*/%!~^|:@?&<>]+)/g,
    (...a) => {
      const m = a[0], cm = a[1], str = a[2], dq = a[3], num = a[4], w = a[5], op = a[6];
      if (cm) return '<i class="c">' + esc(m) + '</i>';
      if (str) return '<i class="s">' + esc(m) + '</i>';
      if (dq) { const n = m.slice(1, -1).toLowerCase(); return '<i class="' + (NAMES.t.has(n) ? 't' : NAMES.c.has(n) ? 'f' : 's') + '">' + esc(m) + '</i>'; }
      if (num) return '<i class="n">' + m + '</i>';
      if (w) {
        const l = w.toLowerCase();
        if (KW.has(l)) return '<i class="k">' + w + '</i>';
        if (FN.has(l) && /^\s*\(/.test(a[a.length - 1].substr(a[a.length - 2] + m.length, 12))) return '<i class="fn">' + w + '</i>';
        return NAMES.t.has(l) ? '<i class="t">' + w + '</i>' : NAMES.c.has(l) ? '<i class="f">' + w + '</i>' : w;
      }
      if (op) return '<i class="op">' + esc(m) + '</i>';
      return esc(m);
    });
}

/* thay chú thích và chuỗi '...' bằng khoảng trắng (giữ nguyên độ dài và xuống dòng) */
function blankLit(t) {
  if (!t) return '';
  const useCache = t.length >= 100 && t.length <= 200000;
  const key = useCache ? (PGMODE ? '1' : '0') + '\0' + t : '';
  if (useCache) {
    if (_blankCache[0].k === key) return _blankCache[0].v;
    if (_blankCache[1].k === key) return _blankCache[1].v;
  }
  let out = t;
  if (PGMODE) out = out.replace(/\$(\w*)\$[\s\S]*?\$\1\$/g, m => m.replace(/[^\n]/g, ' '));
  out = out.replace(/--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|'(?:[^']|'')*(?:'|$)/g, m => m.replace(/[^\n]/g, ' '));
  if (useCache) {
    _blankCache[_blankSlot] = { k: key, v: out };
    _blankSlot ^= 1;
  }
  return out;
}

function splitStatements(t) {
  if (!t) return [];
  const useCache = t.length >= 100 && t.length <= 200000;
  const key = useCache ? (PGMODE ? '1' : '0') + '\0' + t : '';
  if (useCache) {
    if (_splitCache[0].k === key) return _splitCache[0].v;
    if (_splitCache[1].k === key) return _splitCache[1].v;
  }
  const out = []; let i = 0, s = 0; const n = t.length;
  while (i < n) {
    const c = t[i], d = t[i + 1];
    if (c === '-' && d === '-') { const e = t.indexOf('\n', i); i = e < 0 ? n : e; continue; }
    if (c === '/' && d === '*') { const e = t.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; continue; }
    if (c === "'" || c === '"' || c === '`') {
      let j = i + 1;
      while (j < n) { if (t[j] === c) { if (t[j + 1] === c) { j += 2; continue; } break; } j++; }
      i = j + 1; continue;
    }
    if (PGMODE && c === '$') {
      const m = /^\$(\w*)\$/.exec(t.slice(i, i + 60));
      if (m) { const e = t.indexOf(m[0], i + m[0].length); i = e < 0 ? n : e + m[0].length; continue; }
    }
    if (c === ';') { out.push({ start: s, end: i }); s = i + 1; }
    i++;
  }
  if (s < n) out.push({ start: s, end: n });
  const m = [];
  for (let k = 0; k < out.length; k++) {
    let cur = out[k];
    while (!PGMODE && k + 1 < out.length) {
      const x = blankLit(t.slice(cur.start, cur.end)).trim();
      if (/^create\s+(?:temp(?:orary)?\s+)?trigger\b/i.test(x) && !/\bend$/i.test(x)) { k++; cur = { start: cur.start, end: out[k].end }; } else break;
    }
    m.push(cur);
  }
  const res = m.map(x => ({ start: x.start, end: x.end, text: t.slice(x.start, x.end) }));
  if (useCache) {
    _splitCache[_splitSlot] = { k: key, v: res };
    _splitSlot ^= 1;
  }
  return res;
}
const WRITE_START_RE = /^(?:create|drop|alter|insert|update|delete|replace|truncate|merge|vacuum|reindex|attach|detach|refresh|grant|revoke|analyze|copy|comment\s+on)\b/i;
function hasWriteStmt(sql) {
  if (!sql) return false;
  for (const s of splitStatements(sql)) {
    const clean = blankLit(s.text).trim();
    if (!clean || /^explain\b/i.test(clean)) continue;
    if (/^pragma\b/i.test(clean)) { if (/=/.test(clean)) return true; continue; }
    if (WRITE_START_RE.test(clean)) return true;
    if (/^with\b/i.test(clean) && /\b(?:insert|update|delete|merge)\b/i.test(clean)) return true;
    if (PGMODE && /^select\b/i.test(clean) && findTopKeyword(clean, new Set(['into']))) return true;
  }
  return false;
}
function statementAt(v, pos) {
  for (const s of splitStatements(v)) if (pos >= s.start && pos <= s.end) return s;
  return { start: pos, end: pos, text: '' };
}
function inLiteral(v, pos) {
  const st = statementAt(v, pos).start; let i = st;
  while (i < pos) {
    const c = v[i], d = v[i + 1];
    if (c === '-' && d === '-') { const e = v.indexOf('\n', i); if (e < 0 || e >= pos) return true; i = e; continue; }
    if (c === '/' && d === '*') { const e = v.indexOf('*/', i + 2); if (e < 0 || e + 2 > pos) return true; i = e + 2; continue; }
    if (c === "'") { let j = i + 1; while (j < v.length) { if (v[j] === "'") { if (v[j + 1] === "'") { j += 2; continue; } break; } j++; } if (j >= pos) return true; i = j + 1; continue; }
    i++;
  }
  return false;
}

const NOALIAS = new Set('where on join inner left right full outer cross natural group order having limit offset union intersect except set values using select from returning window when then else end and or not as is in like between exists case with default materialized'.split(' '));
const DDL_SKIP_KW = /^(?:constraint|primary|foreign|unique|check|index|key|fulltext|spatial)\b/i;

function unqIdent(s) {
  if (!s) return null;
  s = s.trim();
  if ((s[0] === '"' && s[s.length - 1] === '"') || (s[0] === '`' && s[s.length - 1] === '`') || (s[0] === '[' && s[s.length - 1] === ']')) return s.slice(1, -1);
  return s;
}

function findCloseParen(s, openIdx) {
  let d = 0;
  for (let i = openIdx; i < s.length; i++) {
    const ch = s[i];
    if (ch === '(') d++;
    else if (ch === ')') { d--; if (d === 0) return i; }
  }
  return -1;
}

function splitTopLevelCommas(s) {
  const out = []; let d = 0, st = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '(') d++;
    else if (ch === ')' && d > 0) d--;
    else if (ch === ',' && d === 0) { out.push(s.slice(st, i)); st = i + 1; }
  }
  out.push(s.slice(st));
  return out.filter(x => x.trim());
}

function findTopKeyword(s, kwSet) {
  let d = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '(') { d++; continue; }
    if (ch === ')') { if (d > 0) d--; continue; }
    if (d !== 0) continue;
    if ((i === 0 || !/\w/.test(s[i - 1])) && /[A-Za-z_]/.test(s[i])) {
      let j = i + 1;
      while (j < s.length && /\w/.test(s[j])) j++;
      const w = s.slice(i, j).toLowerCase();
      if (kwSet.has(w)) return { word: w, index: i, end: j };
      i = j - 1;
    }
  }
  return null;
}

function lookupTableByName(name, extraTables) {
  if (!name) return null;
  const lc = unqIdent(name.split('.').pop()).toLowerCase();
  if (extraTables) {
    if (extraTables instanceof Map) { const hit = extraTables.get(lc); if (hit) return hit; }
    else if (Array.isArray(extraTables)) { const hit = extraTables.find(m => m.name.toLowerCase() === lc); if (hit) return hit; }
  }
  return schema.find(m => m.name.toLowerCase() === lc) || null;
}

function parseFromClauseRefs(fromSeg, extraTables) {
  const res = [];
  if (!fromSeg) return res;
  const addRef = (rawName, alias) => {
    const n = unqIdent(rawName.split('.').pop());
    const tb = lookupTableByName(n, extraTables);
    if (!tb) return;
    const al = alias && !NOALIAS.has(alias.toLowerCase()) ? unqIdent(alias) : null;
    res.push({ table: tb, alias: al });
  };
  let i = 0;
  const kwRe = /\b(?:from|join)\s+/gi;
  kwRe.lastIndex = 0;
  const firstTail = /^(?:from\s+)?/i.exec(fromSeg);
  // Scan FROM-list & JOINs at depth 0
  const re = /(?:^|\b(?:from|join))\s+(?:(\()|((?:"[^"]+"|`[^`]+`|\[[^\]]+\]|[A-Za-z_]\w*)(?:\.(?:"[^"]+"|`[^`]+`|\[[^\]]+\]|\w+))?)(?:\s+(?:as\s+)?("[^"]+"|`[^`]+`|[A-Za-z_]\w*))?)/gi;
  const cre = /^\s*,\s*(?:(\()|((?:"[^"]+"|`[^`]+`|\[[^\]]+\]|[A-Za-z_]\w*)(?:\.(?:"[^"]+"|`[^`]+`|\[[^\]]+\]|\w+))?)(?:\s+(?:as\s+)?("[^"]+"|`[^`]+`|[A-Za-z_]\w*))?)/;
  let m;
  while ((m = re.exec(fromSeg))) {
    if (m[1] === '(') {
      const openIdx = m.index + m[0].lastIndexOf('(');
      const closeIdx = findCloseParen(fromSeg, openIdx);
      if (closeIdx > openIdx) {
        const inner = fromSeg.slice(openIdx + 1, closeIdx);
        const after = fromSeg.slice(closeIdx + 1);
        const am = /^\s*(?:as\s+)?("[^"]+"|`[^`]+`|[A-Za-z_]\w*)/i.exec(after);
        const al = am && !NOALIAS.has(am[1].toLowerCase()) ? unqIdent(am[1]) : null;
        if (al) {
          const cols = extractSelectCols(inner, extraTables, 'subquery');
          res.push({ table: { name: al, type: 'subquery', cols }, alias: al });
        }
        re.lastIndex = closeIdx + 1 + (am ? am[0].length : 0);
      }
    } else if (m[2]) {
      addRef(m[2], m[3]);
    }
    if (/(?:^|\bfrom)\s+/i.test(m[0])) {
      let pos = re.lastIndex, cm;
      while ((cm = cre.exec(fromSeg.slice(pos)))) {
        if (cm[1] === '(') {
          const openIdx = pos + cm[0].lastIndexOf('(');
          const closeIdx = findCloseParen(fromSeg, openIdx);
          if (closeIdx > openIdx) {
            const inner = fromSeg.slice(openIdx + 1, closeIdx);
            const after = fromSeg.slice(closeIdx + 1);
            const am = /^\s*(?:as\s+)?("[^"]+"|`[^`]+`|[A-Za-z_]\w*)/i.exec(after);
            const al = am && !NOALIAS.has(am[1].toLowerCase()) ? unqIdent(am[1]) : null;
            if (al) res.push({ table: { name: al, type: 'subquery', cols: extractSelectCols(inner, extraTables, 'subquery') }, alias: al });
            pos = closeIdx + 1 + (am ? am[0].length : 0);
          } else break;
        } else {
          addRef(cm[2], cm[3]);
          pos += cm[0].length;
        }
      }
      re.lastIndex = Math.max(re.lastIndex, pos);
    }
    i = re.lastIndex;
  }
  return res;
}

function extractSelectCols(selectBlanked, extraTables, tag = 'CTE') {
  const trimmed = selectBlanked.replace(/^\s+/, '');
  const sm = /^select\s+(?:(?:all|distinct(?:\s+on\s*\([^)]*\))?)\s+)?(?:top\s+\d+\s+)?/i.exec(trimmed);
  if (!sm) return [];
  let rest = trimmed.slice(sm[0].length);
  const stop = findTopKeyword(rest, new Set(['from', 'where', 'group', 'having', 'order', 'limit', 'union', 'intersect', 'except', 'window', 'into']));
  const proj = stop ? rest.slice(0, stop.index) : rest;
  const fromPart = stop && stop.word === 'from' ? rest.slice(stop.index) : '';
  const tailStop = fromPart ? findTopKeyword(fromPart.slice(4), new Set(['where', 'group', 'having', 'order', 'limit', 'union', 'intersect', 'except', 'window'])) : null;
  const fromSeg = fromPart ? (tailStop ? fromPart.slice(0, 4 + tailStop.index) : fromPart) : '';
  const fromRefs = fromSeg ? parseFromClauseRefs(fromSeg, extraTables) : [];
  const cols = [], seen = new Set();
  const pushCol = (c) => {
    if (!c || !c.n) return;
    const lc = c.n.toLowerCase();
    if (seen.has(lc)) return;
    seen.add(lc);
    cols.push({ n: c.n, t: c.t || tag, pk: c.pk });
  };
  for (const rawExpr of splitTopLevelCommas(proj)) {
    const e = rawExpr.trim();
    if (!e) continue;
    if (e === '*') { fromRefs.forEach(r => r.table.cols.forEach(c => pushCol(c))); continue; }
    const qstar = /^("[^"]+"|`[^`]+`|[A-Za-z_]\w*)\.\*$/.exec(e);
    if (qstar) {
      const qn = unqIdent(qstar[1]).toLowerCase();
      const ref = fromRefs.find(r => (r.alias && r.alias.toLowerCase() === qn) || r.table.name.toLowerCase() === qn);
      if (ref) ref.table.cols.forEach(c => pushCol(c));
      continue;
    }
    const asM = /\bas\s+("[^"]+"|`[^`]+`|\[[^\]]+\]|[A-Za-z_]\w*)\s*$/i.exec(e);
    if (asM) { pushCol({ n: unqIdent(asM[1]), t: tag }); continue; }
    // Bare alias after expr/paren/space: e.g. `COUNT(*) total` or `tbl.col alias`
    const spM = /(?:\)|[A-Za-z0-9_"`\]])\s+("[^"]+"|`[^`]+`|[A-Za-z_]\w*)\s*$/.exec(e);
    if (spM && !NOALIAS.has(spM[1].toLowerCase())) { pushCol({ n: unqIdent(spM[1]), t: tag }); continue; }
    const colM = /^(?:(?:"[^"]+"|`[^`]+`|[A-Za-z_]\w*)\.)?("[^"]+"|`[^`]+`|\[[^\]]+\]|[A-Za-z_]\w*)\s*$/.exec(e);
    if (colM) { pushCol({ n: unqIdent(colM[1]), t: tag }); continue; }
  }
  return cols;
}

function extractDraftTables(rawSql) {
  if (!rawSql || !/\bcreate\b/i.test(rawSql)) return [];
  const t = blankLit(rawSql), out = new Map();
  const ctesMap = new Map();
  // CREATE [OR REPLACE] [TEMP|TEMPORARY] TABLE|VIEW [IF NOT EXISTS] name ...
  const re = /\bcreate\s+(?:or\s+replace\s+)?(?:(?:temp|temporary|global\s+temporary|unlogged)\s+)?(table|view)\s+(?:if\s+not\s+exists\s+)?((?:"[^"]+"|`[^`]+`|\[[^\]]+\]|[A-Za-z_]\w*)(?:\.(?:"[^"]+"|`[^`]+`|[A-Za-z_]\w*))?)/gi;
  let m;
  while ((m = re.exec(t))) {
    const kind = m[1].toLowerCase();
    const nm = unqIdent(m[2].split('.').pop());
    if (!nm) continue;
    let pos = re.lastIndex;
    while (pos < t.length && /\s/.test(t[pos])) pos++;
    let cols = [];
    if (t[pos] === '(') {
      const closeIdx = findCloseParen(t, pos);
      const body = closeIdx > pos ? t.slice(pos + 1, closeIdx) : t.slice(pos + 1);
      if (kind === 'view') {
        cols = splitTopLevelCommas(body).map(x => unqIdent(x)).filter(Boolean).map(n => ({ n, t: 'draft' }));
        if (closeIdx > pos) {
          const after = t.slice(closeIdx + 1);
          const asSel = /^\s*as\s+(select\b[\s\S]*?)(?:;|$)/i.exec(after);
          if (!cols.length && asSel) cols = extractSelectCols(asSel[1], out, 'draft');
        }
      } else {
        for (const item of splitTopLevelCommas(body)) {
          const tr = item.trim();
          if (!tr || DDL_SKIP_KW.test(tr)) continue;
          const cm = /^("[^"]+"|`[^`]+`|\[[^\]]+\]|[A-Za-z_]\w*)(?:\s+([A-Za-z_]\w*(?:\s*\([^)]*\))?))?/.exec(tr);
          if (cm) {
            const cn = unqIdent(cm[1]);
            const ct = cm[2] ? cm[2].toUpperCase() : 'col';
            const pk = /\bprimary\s+key\b/i.test(tr);
            if (cn && !NOALIAS.has(cn.toLowerCase())) cols.push({ n: cn, t: ct, pk });
          }
        }
      }
      if (closeIdx > pos) re.lastIndex = closeIdx + 1;
    } else if (kind === 'view') {
      const rest = t.slice(pos);
      const endSemi = rest.indexOf(';');
      const seg = endSemi >= 0 ? rest.slice(0, endSemi) : rest;
      const asM = /\bas\s+([\s\S]+)$/i.exec(seg);
      if (asM) {
        const subMap = new Map([...out, ...ctesMap]);
        cols = extractSelectCols(asM[1], subMap, 'draft');
      }
    } else {
      const asSel = /^\s+as\s+(select\b[^;]*)/i.exec(t.slice(pos));
      if (asSel) cols = extractSelectCols(asSel[1], out, 'draft');
    }
    const tblObj = { name: nm, type: kind === 'view' ? 'view' : 'table', draft: true, cols };
    out.set(nm.toLowerCase(), tblObj);
  }
  return [...out.values()];
}

function extractCTEs(stmtBlanked, baseMap) {
  const ctes = new Map(baseMap || []);
  const onlyCtes = new Map();
  const withRe = /(?:^|[;\s(])with(?:\s+recursive)?\s+/gi;
  let wm;
  while ((wm = withRe.exec(stmtBlanked))) {
    let pos = wm.index + wm[0].length;
    while (pos < stmtBlanked.length) {
      const head = stmtBlanked.slice(pos);
      const hm = /^\s*("[^"]+"|`[^`]+`|\[[^\]]+\]|[A-Za-z_]\w*)\s*(?:\(([^)]*)\))?\s+as\s*(?:(?:not\s+)?materialized\s*)?\(/i.exec(head);
      if (!hm) break;
      const nm = unqIdent(hm[1]);
      const openIdx = pos + hm[0].length - 1;
      const closeIdx = findCloseParen(stmtBlanked, openIdx);
      const inner = closeIdx > openIdx ? stmtBlanked.slice(openIdx + 1, closeIdx) : stmtBlanked.slice(openIdx + 1);
      let cols = [];
      if (hm[2] && hm[2].trim()) {
        cols = splitTopLevelCommas(hm[2]).map(x => unqIdent(x)).filter(Boolean).map(n => ({ n, t: 'CTE' }));
      } else {
        // Parse SELECT (or UNION first branch) while allowing prior CTEs in `ctes`
        const unionStop = findTopKeyword(inner, new Set(['union', 'intersect', 'except']));
        const firstBranch = unionStop ? inner.slice(0, unionStop.index) : inner;
        cols = extractSelectCols(firstBranch, ctes, 'CTE');
      }
      const cteObj = { name: nm, type: 'cte', cte: true, cols };
      ctes.set(nm.toLowerCase(), cteObj);
      onlyCtes.set(nm.toLowerCase(), cteObj);
      if (closeIdx < 0) break;
      pos = closeIdx + 1;
      const comma = /^\s*,/.exec(stmtBlanked.slice(pos));
      if (!comma) break;
      pos += comma[0].length;
    }
    withRe.lastIndex = Math.max(withRe.lastIndex, pos);
  }
  return onlyCtes;
}

function extractSelectAliases(stmt) {
  const t = blankLit(stmt);
  const cols = extractSelectCols(t, null, 'alias');
  // Keep only explicit computed/aliased expressions that aren't plain column refs from SELECT
  const trimmed = t.replace(/^\s+/, '');
  let body = trimmed;
  if (/^with\b/i.test(body)) {
    const ctes = extractCTEs(body);
    // Find main SELECT after CTEs by finding last depth-0 SELECT before top-level FROM/end
    const lastParen = body.lastIndexOf(')');
    if (lastParen >= 0) body = body.slice(lastParen + 1);
  }
  const sm = /\bselect\s+(?:all|distinct(?:\s+on\s*\([^)]*\))?)?\s*/i.exec(body);
  if (!sm) return [];
  const rest = body.slice(sm.index + sm[0].length);
  const stop = findTopKeyword(rest, new Set(['from', 'where', 'group', 'having', 'order', 'limit', 'union', 'intersect', 'except', 'window']));
  const proj = stop ? rest.slice(0, stop.index) : rest;
  const out = [], seen = new Set();
  for (const rawExpr of splitTopLevelCommas(proj)) {
    const e = rawExpr.trim();
    const asM = /\bas\s+("[^"]+"|`[^`]+`|\[[^\]]+\]|[A-Za-z_]\w*)\s*$/i.exec(e);
    if (asM) {
      const n = unqIdent(asM[1]);
      if (n && !seen.has(n.toLowerCase())) { seen.add(n.toLowerCase()); out.push({ n, t: 'AS' }); }
    }
  }
  return out;
}

function collectLocalTables(stmtText, allSources) {
  const map = new Map();
  const srcList = Array.isArray(allSources) ? allSources : [allSources];
  srcList.filter(Boolean).forEach(src => {
    extractDraftTables(src).forEach(tbl => map.set(tbl.name.toLowerCase(), tbl));
  });
  const ctes = extractCTEs(blankLit(stmtText || ''), map);
  ctes.forEach((v, k) => map.set(k, v));
  return { ctes: [...ctes.values()], all: [...map.values()], map };
}

function parseTables(stmt, extraMap) {
  const t = blankLit(stmt), res = [];
  const baseMap = extraMap instanceof Map ? new Map(extraMap) : new Map();
  const ctes = extractCTEs(t, baseMap);
  ctes.forEach((v, k) => baseMap.set(k, v));
  const add = (name, alias) => {
    const n = unqIdent(name.split('.').pop());
    const tb = lookupTableByName(n, baseMap);
    if (!tb) return;
    const al = alias && !NOALIAS.has(alias.toLowerCase()) ? unqIdent(alias) : null;
    res.push({ table: tb, alias: al });
  };
  const re = /\b(from|join|update|into|table)\s+(?:(\()|((?:"[^"]+"|`[^`]+`|\[[^\]]+\]|[A-Za-z_]\w*)(?:\.(?:"[^"]+"|`[^`]+`|\[[^\]]+\]|\w+))?)(?:\s+(?:as\s+)?("[^"]+"|`[^`]+`|[A-Za-z_]\w*))?)/gi;
  const cre = /^\s*,\s*(?:(\()|((?:"[^"]+"|`[^`]+`|\[[^\]]+\]|[A-Za-z_]\w*)(?:\.(?:"[^"]+"|`[^`]+`|\[[^\]]+\]|\w+))?)(?:\s+(?:as\s+)?("[^"]+"|`[^`]+`|[A-Za-z_]\w*))?)/;
  let m;
  while ((m = re.exec(t))) {
    if (m[2] === '(') {
      const openIdx = m.index + m[0].lastIndexOf('(');
      const closeIdx = findCloseParen(t, openIdx);
      if (closeIdx > openIdx) {
        const inner = t.slice(openIdx + 1, closeIdx);
        const after = t.slice(closeIdx + 1);
        const am = /^\s*(?:as\s+)?("[^"]+"|`[^`]+`|[A-Za-z_]\w*)/i.exec(after);
        const al = am && !NOALIAS.has(am[1].toLowerCase()) ? unqIdent(am[1]) : null;
        if (al) {
          const cols = extractSelectCols(inner, baseMap, 'subquery');
          res.push({ table: { name: al, type: 'subquery', cols }, alias: al });
        }
        re.lastIndex = closeIdx + 1 + (am ? am[0].length : 0);
      }
    } else if (m[3]) {
      add(m[3], m[4]);
    }
    if (m[1].toLowerCase() === 'from') {
      let pos = re.lastIndex, cm;
      while ((cm = cre.exec(t.slice(pos)))) {
        if (cm[1] === '(') {
          const openIdx = pos + cm[0].lastIndexOf('(');
          const closeIdx = findCloseParen(t, openIdx);
          if (closeIdx > openIdx) {
            const inner = t.slice(openIdx + 1, closeIdx);
            const after = t.slice(closeIdx + 1);
            const am = /^\s*(?:as\s+)?("[^"]+"|`[^`]+`|[A-Za-z_]\w*)/i.exec(after);
            const al = am && !NOALIAS.has(am[1].toLowerCase()) ? unqIdent(am[1]) : null;
            if (al) res.push({ table: { name: al, type: 'subquery', cols: extractSelectCols(inner, baseMap, 'subquery') }, alias: al });
            pos = closeIdx + 1 + (am ? am[0].length : 0);
          } else break;
        } else {
          add(cm[2], cm[3]);
          pos += cm[0].length;
        }
      }
      re.lastIndex = Math.max(re.lastIndex, pos);
    }
  }
  return res;
}

/* ---------- CTE Step Debugger & Smart DE SQL Linter ---------- */
function extractCTEsDetailed(stmtText) {
  const raw = String(stmtText || '');
  if (!raw || !/\bwith\b/i.test(raw)) return [];
  const t = blankLit(raw), out = [];
  const withRe = /(?:^|[;\s(])with(?:\s+recursive)?\s+/gi;
  let wm;
  while ((wm = withRe.exec(t))) {
    const withStart = wm.index + (/[;\s(]/.test(t[wm.index]) ? 1 : 0);
    const recursive = /\bwith\s+recursive\b/i.test(wm[0]);
    let pos = wm.index + wm[0].length;
    while (pos < t.length) {
      const head = t.slice(pos);
      const hm = /^\s*("[^"]+"|`[^`]+`|\[[^\]]+\]|[A-Za-z_]\w*)\s*(?:\([^)]*\))?\s+as\s*(?:(?:not\s+)?materialized\s*)?\(/i.exec(head);
      if (!hm) break;
      const leadSp = head.length - head.trimStart().length;
      const nm = unqIdent(hm[1]);
      const nameStart = pos + leadSp;
      const nameEnd = nameStart + hm[1].length;
      const openIdx = pos + hm[0].length - 1;
      const closeIdx = findCloseParen(t, openIdx);
      if (closeIdx < 0) break;
      const lineNo = raw.slice(0, nameStart).split('\n').length;
      out.push({ name: nm, line: lineNo, nameStart, nameEnd, withStart, openIdx, closeIdx, recursive });
      pos = closeIdx + 1;
      const comma = /^\s*,/.exec(t.slice(pos));
      if (!comma) break;
      pos += comma[0].length;
    }
    withRe.lastIndex = Math.max(withRe.lastIndex, pos);
  }
  return out;
}

function buildCteDebugSql(fullText, pos, targetName) {
  const stm = statementAt(fullText, pos);
  const ctes = extractCTEsDetailed(stm.text);
  const hit = targetName
    ? ctes.find(c => c.name.toLowerCase() === targetName.toLowerCase())
    : ctes.find(c => (pos - stm.start) >= c.nameStart && (pos - stm.start) <= c.closeIdx + 1) || ctes[ctes.length - 1];
  if (!hit) return null;
  const slice = stm.text.slice(hit.withStart, hit.closeIdx + 1).trim();
  return { name: hit.name, sql: `${slice}\nSELECT * FROM ${ident(hit.name)} LIMIT 200;` };
}

function deLint(stmtText) {
  const raw = String(stmtText || ''), t = blankLit(raw), out = [], seen = new Set();
  if (!t.trim()) return out;
  const push = (from, to, msg) => {
    const k = from + ':' + msg.slice(0, 20);
    if (seen.has(k)) return;
    seen.add(k);
    out.push({ from, to: Math.max(from + 1, to), msg, level: 'warn', raw: 'DE-LINT' });
  };

  // 1. NOT IN (SELECT ...) -> NULL trap
  const notInRe = /\bnot\s+in\s*\(\s*select\b/gi;
  let m;
  while ((m = notInRe.exec(t))) {
    push(m.index, m.index + 6, '[DE-LINT] Bẫy NULL: Nếu subquery trả về chỉ 1 dòng NULL, NOT IN sẽ trả rỗng toàn bộ. Nên dùng NOT EXISTS.');
  }

  // 2. LAST_VALUE(...) OVER (...) missing UNBOUNDED FOLLOWING
  const lvRe = /\blast_value\s*\([^)]*\)\s+over\s*\(/gi;
  while ((m = lvRe.exec(t))) {
    const open = m.index + m[0].length - 1, close = findCloseParen(t, open);
    if (close > open) {
      const ov = t.slice(open + 1, close);
      if (/\border\s+by\b/i.test(ov) && !/\bunbounded\s+following\b/i.test(ov)) {
        push(m.index, m.index + 10, '[DE-LINT] Bẫy Window Frame: LAST_VALUE có ORDER BY nhưng thiếu "ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING" sẽ trả nhầm dòng hiện tại.');
      }
    }
  }

  // 3. LEFT JOIN ... WHERE right_alias.col = ... (silent INNER JOIN)
  const leftAliases = [];
  const ljRe = /\bleft\s+(?:outer\s+)?join\s+(?:(?:"[^"]+"|`[^`]+`|[A-Za-z_]\w*)(?:\.\w+)?|\([^)]*\))\s+(?:as\s+)?([A-Za-z_]\w*)/gi;
  while ((m = ljRe.exec(t))) {
    const al = m[1];
    if (!NOALIAS.has(al.toLowerCase())) leftAliases.push(al);
  }
  const whereM = /\bwhere\b/i.exec(t);
  if (whereM && leftAliases.length) {
    const stop = findTopKeyword(t.slice(whereM.index + 5), new Set(['group', 'having', 'order', 'limit', 'union', 'intersect', 'except']));
    const wSeg = stop ? t.slice(whereM.index, whereM.index + 5 + stop.index) : t.slice(whereM.index);
    for (const al of leftAliases) {
      const wCondRe = new RegExp(`\\b${al}\\s*\\.\\s*[A-Za-z_]\\w*\\s*(?:=|!=|<>|>=|<=|>|<|\\bin\\b|\\blike\\b|\\bilike\\b|\\bbetween\\b)`, 'gi');
      let wm;
      while ((wm = wCondRe.exec(wSeg))) {
        push(whereM.index + wm.index, whereM.index + wm.index + wm[0].length, `[DE-LINT] Bẫy LEFT JOIN: lọc "${al}..." ở WHERE làm biến mất dòng NULL (thành INNER JOIN). Nên chuyển điều kiện này vào mệnh đề ON (...).`);
      }
    }
  }

  // 4. Non-SARGable function wrapping column in WHERE
  if (whereM) {
    const wRest = t.slice(whereM.index);
    const fnW = /\b(date|lower|upper|trim|date_trunc|to_char|strftime|extract|year|month|substr)\s*\(\s*([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)?)/gi;
    while ((m = fnW.exec(wRest))) {
      if (/\b(?:where|and|or)\s*$/i.test(wRest.slice(0, m.index))) {
        push(whereM.index + m.index, whereM.index + m.index + m[1].length, `[DE-LINT] Non-SARGable: Bọc cột "${m[2]}" trong hàm ${m[1].toUpperCase()}() tại WHERE có thể làm vô hiệu hóa B-Tree Index / Partition Pruning.`);
      }
    }
  }

  // 5. CREATE [MATERIALIZED] VIEW / INSERT ... SELECT *
  const selStar = /\b(?:create\s+(?:or\s+replace\s+)?(?:materialized\s+)?view\s+\S+\s+as|insert\s+into\s+\S+(?:\s*\([^)]*\))?)\s+select\s+\*/gi;
  while ((m = selStar.exec(t))) {
    push(m.index, m.index + m[0].length, '[DE-LINT] Tránh dùng SELECT * khi lưu bảng/view Production vì dễ gãy schema nếu bảng nguồn đổi cấu trúc.');
  }

  // 6. SQLite INSERT OR REPLACE trap
  if (typeof LANG_KIND !== 'undefined' && LANG_KIND === 'sqlite') {
    const ior = /\binsert\s+or\s+replace\b/gi;
    while ((m = ior.exec(t))) {
      push(m.index, m.index + m[0].length, '[DE-LINT] Cẩn thận SQLite: INSERT OR REPLACE xóa dòng cũ rồi chèn mới (có thể kích hoạt ON DELETE CASCADE!). Nên dùng ON CONFLICT DO UPDATE.');
    }
  }

  // 7. PostgreSQL outer ORDER BY ... DESC without NULLS LAST (skip OVER(...))
  if (typeof PGMODE !== 'undefined' && PGMODE) {
    const obDesc = /\border\s+by\s+[^;()]+?\bdesc\b(?!\s+nulls\s+(?:first|last))/gi;
    let depth = 0, scanPos = 0;
    while ((m = obDesc.exec(t))) {
      for (let i = scanPos; i < m.index; i++) { if (t[i] === '(') depth++; else if (t[i] === ')' && depth > 0) depth--; }
      scanPos = m.index;
      if (depth === 0) push(m.index + m[0].length - 4, m.index + m[0].length, '[DE-LINT] PostgreSQL mặc định xếp NULL lên ĐẦU khi ORDER BY DESC. Cân nhắc thêm "NULLS LAST" nếu cột có thể NULL.');
    }
  }
  return out;
}
