'use strict';
/* Cảnh báo "bẫy" hệ tọa độ (SRID) cho PostGIS: phân tích tĩnh câu lệnh, gạch vàng ở tên hàm */
const GIS_MEASURE = { st_distance: 'dist', st_area: 'dist', st_length: 'dist', st_perimeter: 'dist', st_maxdistance: 'dist', st_length2d: 'dist', st_dwithin: 'rad', st_buffer: 'rad' };
const GIS_PAIR = new Set(['st_intersects', 'st_contains', 'st_within', 'st_covers', 'st_coveredby', 'st_touches', 'st_crosses', 'st_overlaps', 'st_equals', 'st_distance', 'st_dwithin', 'st_union', 'st_intersection', 'st_difference', 'st_symdifference', 'st_closestpoint', 'st_shortestline', 'st_makeline', 'st_maxdistance']);
const SRID_MSG_DIST = 'Lưu ý: Bạn đang tính toán trên hệ tọa độ 4326 (đơn vị là độ). Gợi ý: ép kiểu sang ::geography hoặc dùng ST_Transform để ra kết quả bằng mét.';
const SRID_MSG_RAD = 'Lưu ý: bán kính/khoảng cách ở đây đang tính bằng độ (hệ 4326), không phải mét. Gợi ý: ép kiểu ::geography hoặc ST_Transform sang hệ mét (vd. 3857 hay 32648) trước khi tính.';
const SRID_MSG_3857 = 'Lưu ý: SRID 3857 (Web Mercator) bị méo khoảng cách/diện tích theo vĩ độ! Nên dùng ::geography hoặc ST_Transform sang UTM địa phương (vd. 32648 cho miền Nam VN, 32649 cho miền Trung/Bắc).';
const GIS_MSG_DWITHIN = 'Bẫy hiệu năng PostGIS: ST_Distance() trong WHERE/ON/HAVING KHÔNG dùng được Spatial Index GiST (phải quét toàn bảng). Hãy đổi sang ST_DWithin(a, b, ban_kinh) để ăn index!';
const GIS_MSG_LATLNG = 'Có vẻ bạn truyền ngược (Vĩ độ, Kinh độ)! PostGIS yêu cầu ST_MakePoint(X=Kinh độ ~102–110, Y=Vĩ độ ~8–24), ngược với Google Maps.';

function splitArgs(t, from, to) { // tách đối số cấp cao nhất giữa from..to (đã blank chuỗi)
  const out = []; let depth = 0, s = from;
  for (let i = from; i < to; i++) {
    const c = t[i];
    if (c === '(' || c === '[') depth++; else if (c === ')' || c === ']') depth--;
    else if (c === ',' && depth === 0) { out.push([s, i]); s = i + 1; }
  }
  out.push([s, to]); return out;
}
function colInfo(qual, name, refs) {
  const cands = qual ? refs.filter(r => (r.alias || r.table.name).toLowerCase() === qual.toLowerCase() || r.table.name.toLowerCase() === qual.toLowerCase()) : refs;
  for (const r of cands) {
    const c = r.table.cols.find(x => x.n.toLowerCase() === name.toLowerCase());
    if (c) { const ty = c.t || '', m = /geometry\([^,)]*,\s*(\d+)\)/i.exec(ty); return { srid: m ? +m[1] : null, geog: /^geography/i.test(ty) }; }
  }
  return null;
}
function analyzeArg(raw, blank, refs) {
  const info = { srid: null, geog: false, tr: false };
  if (/::\s*geography\b|\bgeography\s*\(/i.test(blank)) info.geog = true;
  let m;
  if ((m = /\bst_transform\s*\([^()]*(?:\([^()]*\)[^()]*)*,\s*(\d+)\s*\)/i.exec(blank))) { info.srid = +m[1]; info.tr = true; }
  else if (/\bst_transform\s*\(/i.test(blank)) info.tr = true;
  else if ((m = /\bst_setsrid\s*\([\s\S]*,\s*(\d+)\s*\)/i.exec(blank))) info.srid = +m[1];
  else if ((m = /\bst_(?:geomfromtext|geomfromewkt|geomfromgeojson|geogfromtext)\s*\([\s\S]*,\s*(\d+)\s*\)/i.exec(blank))) info.srid = +m[1];
  else if ((m = /SRID\s*=\s*(\d+)\s*;/i.exec(raw))) info.srid = +m[1];
  if (info.srid === null && !info.tr) {
    const re = /(?:([A-Za-z_]\w*)\.)?([A-Za-z_]\w*)\b(?!\s*\()/g;
    while ((m = re.exec(blank))) {
      const ci = colInfo(m[1], m[2], refs);
      if (ci) { if (ci.srid) info.srid = ci.srid; if (ci.geog) info.geog = true; break; }
    }
  }
  return info;
}
function gisLint(text) {
  if (!GISON || !/\bst_/i.test(text)) return [];
  const raw = text, t = blankLit(text), refs = parseTables(text), out = [], seen = new Set();
  const re = /\b(st_[a-z0-9_]+)\s*\(/gi; let m;
  while ((m = re.exec(t))) {
    const fn = m[1].toLowerCase(), open = m.index + m[0].length - 1;
    let depth = 0, close = -1;
    for (let i = open; i < t.length; i++) { if (t[i] === '(') depth++; else if (t[i] === ')' && --depth === 0) { close = i; break; } }
    if (close < 0) continue;
    const rawArgPairs = splitArgs(t, open + 1, close);
    const args = rawArgPairs.map(([a, b]) => analyzeArg(raw.slice(a, b), t.slice(a, b), refs));
    const geomArgs = fn === 'st_buffer' ? args.slice(0, 1) : fn === 'st_dwithin' ? args.slice(0, 2) : args;
    const add = (msg) => { const k = m.index + ':' + msg.slice(0, 18); if (!seen.has(k)) { seen.add(k); out.push({ from: m.index, to: m.index + m[1].length, msg, level: 'warn', raw: 'SRID' }); } };
    const kind = GIS_MEASURE[fn];
    if (kind && geomArgs.some(a => a.srid === 4326 && !a.geog && !a.tr)) add(kind === 'rad' ? SRID_MSG_RAD : SRID_MSG_DIST);
    if (kind && geomArgs.some(a => a.srid === 3857 && !a.geog && !a.tr)) add(SRID_MSG_3857);
    if ((fn === 'st_makepoint' || fn === 'st_point') && rawArgPairs.length >= 2) {
      const xNum = parseFloat(raw.slice(rawArgPairs[0][0], rawArgPairs[0][1]).trim());
      const yNum = parseFloat(raw.slice(rawArgPairs[1][0], rawArgPairs[1][1]).trim());
      if (Number.isFinite(xNum) && Number.isFinite(yNum) && xNum >= 7 && xNum <= 25 && yNum >= 101 && yNum <= 112) {
        add(GIS_MSG_LATLNG);
      }
    }
    if (fn === 'st_distance' || fn === 'st_distancesphere' || fn === 'st_distancespheroid') {
      const before = t.slice(0, m.index), after = t.slice(close + 1);
      const hasCmp = /^\s*(?:<=|<|=|>=|>)/.test(after) || /(?:<=|<|=|>=|>)\s*$/.test(before);
      if (hasCmp) {
        let d = 0, lastClause = -1;
        const cRe = /[()]|\b(select|from|where|on|having|order\s+by|group\s+by)\b/gi;
        let cm;
        while ((cm = cRe.exec(before))) {
          if (cm[0] === '(') d++;
          else if (cm[0] === ')') d = Math.max(0, d - 1);
          else if (d === 0) lastClause = cm[1].toLowerCase().replace(/\s+/g, ' ');
        }
        if (lastClause === 'where' || lastClause === 'on' || lastClause === 'having') add(GIS_MSG_DWITHIN);
      }
    }
    if (GIS_PAIR.has(fn)) {
      const ids = [...new Set(geomArgs.filter(a => a.srid && !a.geog).map(a => a.srid))];
      if (ids.length > 1) add(`Lưu ý: hai đối tượng khác hệ tọa độ (${ids.join(' và ')}). PostGIS sẽ báo lỗi hoặc cho kết quả sai. Gợi ý: dùng ST_Transform đưa về cùng một SRID.`);
    }
  }
  return out;
}
