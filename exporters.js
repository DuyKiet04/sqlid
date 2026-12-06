'use strict';
/* Xuất dữ liệu: CSV, JSON, Markdown, SQL INSERT, Excel (.xlsx tự viết, không cần thư viện), GeoJSON, KML */
const cellText = v => v === null || v === undefined ? '' : v instanceof Uint8Array ? `[BLOB ${v.length} byte]` : String(v);
function toCSV(cols, rows) {
  const c = v => { const s = cellText(v); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  return '\ufeff' + [cols.map(c).join(',')].concat(rows.map(r => r.map(c).join(','))).join('\r\n');
}
const toTSV = (cols, rows) => [cols.join('\t')].concat(rows.map(r => r.map(v => cellText(v).replace(/[\t\r\n]+/g, ' ')).join('\t'))).join('\n');
function toJSONText(cols, rows) {
  return JSON.stringify(rows.map(r => Object.fromEntries(cols.map((c, i) => [c, r[i] instanceof Uint8Array ? null : r[i]]))), null, 2);
}
function toMarkdown(cols, rows) {
  const e = v => cellText(v).replace(/\|/g, '\\|').replace(/\n/g, ' ');
  return ['| ' + cols.map(e).join(' | ') + ' |', '| ' + cols.map(() => '---').join(' | ') + ' |'].concat(rows.map(r => '| ' + r.map(e).join(' | ') + ' |')).join('\n');
}
function toInsertSQL(table, cols, rows) {
  const lit = v => v === null || v === undefined || v instanceof Uint8Array ? 'NULL' : typeof v === 'number' ? String(v) : "'" + String(v).replace(/'/g, "''") + "'";
  return rows.map(r => `INSERT INTO ${ident(table)} (${cols.map(ident).join(', ')}) VALUES (${r.map(lit).join(', ')});`).join('\n');
}

/* ---- xlsx tối giản: ZIP không nén + XML ---- */
const CRC_T = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = u8 => { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zipStore(files) {
  const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
  const u16 = n => [n & 255, (n >> 8) & 255], u32 = n => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255];
  for (const [name, text] of files) {
    const nm = enc.encode(name), data = enc.encode(text), crc = crc32(data);
    const lh = new Uint8Array([0x50, 0x4b, 3, 4, 20, 0, 0, 8, 0, 0, 0, 0, 33, 0, ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(nm.length), 0, 0]);
    parts.push(lh, nm, data);
    cen.push(new Uint8Array([0x50, 0x4b, 1, 2, 20, 0, 20, 0, 0, 8, 0, 0, 0, 0, 33, 0, ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(nm.length), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...u32(off)]), nm);
    off += lh.length + nm.length + data.length;
  }
  const cdSize = cen.reduce((a, b) => a + b.length, 0);
  const end = new Uint8Array([0x50, 0x4b, 5, 6, 0, 0, 0, 0, ...u16(files.length), ...u16(files.length), ...u32(cdSize), ...u32(off), 0, 0]);
  const all = [...parts, ...cen, end], out = new Uint8Array(all.reduce((a, b) => a + b.length, 0)); let p = 0;
  for (const a of all) { out.set(a, p); p += a.length; }
  return out;
}
const xmlEsc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
function colName(i) { let s = ''; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; }
function toXlsx(cols, rows, sheet = 'Ket qua') {
  const cell = (v, r, c) => {
    const ref = colName(c) + (r + 1);
    if (v === null || v === undefined) return '';
    if (typeof v === 'number' && isFinite(v)) return `<c r="${ref}"><v>${v}</v></c>`;
    return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xmlEsc(cellText(v))}</t></is></c>`;
  };
  const all = [cols].concat(rows);
  const sheetXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' +
    all.map((r, ri) => `<row r="${ri + 1}">${r.map((v, ci) => cell(v, ri, ci)).join('')}</row>`).join('') + '</sheetData></worksheet>';
  return zipStore([
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${xmlEsc(sheet).slice(0, 31)}" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'],
    ['xl/worksheets/sheet1.xml', sheetXml]
  ]);
}

/* ---- GeoJSON / KML từ kết quả có cột hình học (res.geo) ---- */
function geoFeatures(cols, rows, geo, rowIdx) {
  const feats = [], gset = new Set(geo.map(g => g.ci));
  rows.forEach((r, k) => {
    const ri = rowIdx ? rowIdx(r, k) : k;
    const props = {}; cols.forEach((c, i) => { if (!gset.has(i)) props[c] = r[i] instanceof Uint8Array ? null : r[i]; });
    for (const g of geo) {
      const s = g.gj[ri]; if (!s) continue;
      let geom; try { geom = JSON.parse(s); } catch (e) { continue; }
      feats.push({ type: 'Feature', geometry: geom, properties: geo.length > 1 ? { ...props, _layer: g.name } : props });
    }
  });
  return feats;
}
const toGeoJSON = (cols, rows, geo, rowIdx) => JSON.stringify({ type: 'FeatureCollection', features: geoFeatures(cols, rows, geo, rowIdx) }, null, 1);
function kmlGeom(g) {
  const pt = c => c[0] + ',' + c[1] + (c.length > 2 ? ',' + c[2] : ''), ring = r => r.map(pt).join(' ');
  switch (g.type) {
    case 'Point': return `<Point><coordinates>${pt(g.coordinates)}</coordinates></Point>`;
    case 'LineString': return `<LineString><coordinates>${ring(g.coordinates)}</coordinates></LineString>`;
    case 'Polygon': return `<Polygon><outerBoundaryIs><LinearRing><coordinates>${ring(g.coordinates[0])}</coordinates></LinearRing></outerBoundaryIs>` +
      g.coordinates.slice(1).map(h => `<innerBoundaryIs><LinearRing><coordinates>${ring(h)}</coordinates></LinearRing></innerBoundaryIs>`).join('') + '</Polygon>';
    case 'MultiPoint': return '<MultiGeometry>' + g.coordinates.map(c => kmlGeom({ type: 'Point', coordinates: c })).join('') + '</MultiGeometry>';
    case 'MultiLineString': return '<MultiGeometry>' + g.coordinates.map(c => kmlGeom({ type: 'LineString', coordinates: c })).join('') + '</MultiGeometry>';
    case 'MultiPolygon': return '<MultiGeometry>' + g.coordinates.map(c => kmlGeom({ type: 'Polygon', coordinates: c })).join('') + '</MultiGeometry>';
    case 'GeometryCollection': return '<MultiGeometry>' + g.geometries.map(kmlGeom).join('') + '</MultiGeometry>';
    default: return '';
  }
}
function toKML(cols, rows, geo, rowIdx, name = 'SQLab') {
  const feats = geoFeatures(cols, rows, geo, rowIdx);
  const pm = feats.map((f, i) => {
    const keys = Object.keys(f.properties).filter(k => k !== '_layer'), nm = f.properties[keys.find(k => typeof f.properties[k] === 'string')] ?? ('#' + (i + 1));
    return `<Placemark><name>${xmlEsc(nm)}</name><description>${xmlEsc(keys.map(k => k + ': ' + f.properties[k]).join('\n'))}</description>${kmlGeom(f.geometry)}</Placemark>`;
  }).join('');
  return `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${xmlEsc(name)}</name>${pm}</Document></kml>`;
}

/* ---- Đọc file Excel .xlsx (ZIP + XML thuần không cần thư viện ngoài) ---- */
async function fromXlsx(arrayBuffer) {
  const u8 = new Uint8Array(arrayBuffer), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65558); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('File không phải định dạng .xlsx hợp lệ');
  const cdOff = dv.getUint32(eocd + 16, true), cdCnt = dv.getUint16(eocd + 10, true);
  const dec = new TextDecoder(), files = new Map();
  let p = cdOff;
  for (let i = 0; i < cdCnt && p + 46 <= u8.length; i++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true), compSz = dv.getUint32(p + 20, true);
    const fnLen = dv.getUint16(p + 28, true), exLen = dv.getUint16(p + 30, true), cmLen = dv.getUint16(p + 32, true);
    const lhOff = dv.getUint32(p + 42, true), name = dec.decode(u8.subarray(p + 46, p + 46 + fnLen));
    files.set(name, { method, compSz, lhOff });
    p += 46 + fnLen + exLen + cmLen;
  }
  const readText = async name => {
    const e = files.get(name); if (!e) return null;
    const lfn = dv.getUint16(e.lhOff + 26, true), lex = dv.getUint16(e.lhOff + 28, true);
    const start = e.lhOff + 30 + lfn + lex, slice = u8.subarray(start, start + e.compSz);
    if (e.method === 0) return dec.decode(slice);
    if (e.method === 8 && typeof DecompressionStream === 'function') {
      const ab = await new Response(new Blob([slice]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
      return dec.decode(ab);
    }
    throw new Error('Trình duyệt chưa hỗ trợ giải nén deflate-raw để đọc file .xlsx');
  };
  const dp = new DOMParser();
  const sstXml = await readText('xl/sharedStrings.xml');
  const sst = sstXml ? [...dp.parseFromString(sstXml, 'application/xml').querySelectorAll('si')].map(si => si.textContent || '') : [];
  const sheetName = files.has('xl/worksheets/sheet1.xml') ? 'xl/worksheets/sheet1.xml' : [...files.keys()].find(k => /^xl\/worksheets\/sheet\d*\.xml$/i.test(k));
  if (!sheetName) throw new Error('Không tìm thấy sheet dữ liệu trong file .xlsx');
  const doc = dp.parseFromString(await readText(sheetName), 'application/xml');
  const colIdx = ref => {
    const m = /^([A-Z]+)/i.exec(ref || ''); if (!m) return 0;
    let n = 0; for (const ch of m[1].toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
    return n - 1;
  };
  const out = [];
  doc.querySelectorAll('sheetData > row').forEach(rowEl => {
    const row = []; let col = 0;
    rowEl.querySelectorAll('c').forEach(c => {
      const ref = c.getAttribute('r'); const ci = ref ? colIdx(ref) : col;
      while (row.length < ci) row.push('');
      const ty = c.getAttribute('t') || '', vEl = c.querySelector('v'), isEl = c.querySelector('is');
      let val = '';
      if (ty === 's' && vEl) val = sst[+vEl.textContent] ?? '';
      else if (ty === 'inlineStr' && isEl) val = isEl.textContent || '';
      else if (ty === 'b' && vEl) val = vEl.textContent === '1' ? 'true' : 'false';
      else if (vEl) val = vEl.textContent || '';
      row[ci] = val; col = ci + 1;
    });
    if (row.some(x => x !== '')) out.push(row);
  });
  return out;
}
