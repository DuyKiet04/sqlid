'use strict';
/* Bảng dữ liệu nâng cao: lọc, sắp xếp, phân trang, sửa trực tiếp (UPDATE), xem ô/bản ghi, xuất nhiều định dạng */
function makeGrid(host, opts = {}) {
  const S = { cols: [], rows: [], meta: {}, page: 0, size: 100, sort: -1, dir: 1, filter: '' };
  let view = [], pend = new Map(), idxOf = new Map(), ftimer = 0, menuClose = null, statsClose = null;
  host.classList.add('gridbox');
  host.innerHTML = '<div class="gtool"><input class="gfilter" placeholder="Lọc nhanh..." aria-label="Lọc nhanh trong bảng"><span class="ginfo hint"></span><span class="sp"></span><button class="gadd ghost sm" hidden>+ Thêm dòng</button><span class="gedit" hidden><button class="gsave primary sm"></button><button class="gcancel ghost sm">Hủy sửa</button></span><div class="gexp"><button class="ghost sm gexpb">Xuất ▾</button><div class="gmenu" hidden></div></div></div><div class="gbody"></div>';
  const body = $('.gbody', host), menu = $('.gmenu', host), inp = $('.gfilter', host), info = $('.ginfo', host);
  const cmp = (a, b) => {
    if (a === b) return 0; if (a === null) return 1; if (b === null) return -1;
    if (typeof a === 'number' && typeof b === 'number') return a - b;
    return String(a).localeCompare(String(b), undefined, { numeric: true });
  };
  function build() {
    const f = S.filter.toLowerCase();
    let v = f ? S.rows.filter(r => r.some(c => c !== null && !(c instanceof Uint8Array) && String(c).toLowerCase().includes(f))) : S.rows;
    if (S.sort >= 0) v = v.slice().sort((x, y) => S.dir * cmp(x[S.sort], y[S.sort]));
    view = v;
  }
  const ed = () => S.meta.edit;
  const editable = ci => { const e = ed(); if (!e || e.pkIdx.includes(ci) || !(S.cols[ci] in (e.types || {}))) return false; const t = (e.types && e.types[S.cols[ci]]) || ''; return !/geometry|geography|bytea|blob/i.test(t) && !(S.meta.geo || []).some(g => g.ci === ci); };
  const cell = (v, ci, vi, dirty) => {
    const cls = (dirty ? ' dirty' : '') + (editable(ci) ? ' ed' : '');
    if (v === null) return `<td class="nl${cls}" data-ci="${ci}">NULL</td>`;
    if (typeof v === 'number') return `<td class="num${cls}" data-ci="${ci}">${v}</td>`;
    if (v instanceof Uint8Array) return `<td class="nl" data-ci="${ci}">[BLOB ${v.length} byte]</td>`;
    const s = String(v); return `<td class="${cls.trim()}" data-ci="${ci}"${s.length > 40 ? ` title="${esc(s.slice(0, 300))}"` : ''}>${esc(s)}</td>`;
  };
  function paint() {
    const n = view.length, pages = Math.max(1, Math.ceil(n / S.size));
    if (S.page >= pages) S.page = pages - 1;
    const from = S.page * S.size, slice = view.slice(from, from + S.size);
    let h = '<div class="gwrap"><table><thead><tr><th class="rn">#</th>';
    S.cols.forEach((c, i) => { h += `<th data-c="${i}" title="Bấm: sắp xếp · Chuột phải: thống kê cột">${esc(c)}${S.sort === i ? (S.dir > 0 ? ' ▲' : ' ▼') : ''}</th>`; });
    h += '</tr></thead><tbody>';
    slice.forEach((r, ri) => {
      const p = pend.get(r); h += `<tr data-vi="${from + ri}"><td class="rn" title="Bấm để xem cả bản ghi">${from + ri + 1}</td>`;
      r.forEach((v, ci) => { const dv = p && p.has(ci); h += cell(dv ? p.get(ci) : v, ci, ri, dv); }); h += '</tr>';
    });
    h += '</tbody></table>' + (n ? '' : '<p class="empty">Không có dòng nào.</p>') + '</div>';
    h += `<div class="pager"><button data-p="-1" ${S.page ? '' : 'disabled'}>‹</button><span>Trang ${S.page + 1}/${pages}</span><button data-p="1" ${S.page < pages - 1 ? '' : 'disabled'}>›</button><select aria-label="Số dòng mỗi trang">${[50, 100, 500, 1000].map(x => `<option ${x === S.size ? 'selected' : ''}>${x}</option>`).join('')}</select><span>dòng/trang</span></div>`;
    body.innerHTML = h;
    info.textContent = `${n}${S.filter ? ' / ' + S.rows.length : ''} dòng × ${S.cols.length} cột${ed() ? ' · bấm đúp ô để sửa' : ''}`;
    const pn = [...pend.values()].reduce((a, m) => a + m.size, 0);
    $('.gadd', host).hidden = !(ed() && opts.onInsert);
    $('.gedit', host).hidden = !pn; $('.gsave', host).textContent = `Lưu ${pn} thay đổi`;
  }
  /* ----- xuất ----- */
  const exportItems = () => {
    const items = [['CSV (.csv)', 'csv'], ['JSON (.json)', 'json'], ['Excel (.xlsx)', 'xlsx'], ['Markdown (.md)', 'md'], ['Lệnh INSERT (.sql)', 'sql'], ['Sao chép (dán vào Excel)', 'tsv']];
    if (S.meta.geo && S.meta.geo.length) items.push(['GeoJSON (.geojson)', 'geojson'], ['KML cho Google Earth (.kml)', 'kml']);
    return items;
  };
  async function doExport(kind) {
    const cols = S.cols, rows = view, name = (S.meta.name || 'ket-qua'), ri = r => idxOf.get(r);
    if (!rows.length) return toast('Không có dữ liệu để xuất', 'bad');
    switch (kind) {
      case 'csv': return download(name + '.csv', toCSV(cols, rows), 'text/csv;charset=utf-8');
      case 'json': return download(name + '.json', toJSONText(cols, rows), 'application/json');
      case 'xlsx': return download(name + '.xlsx', toXlsx(cols, rows), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      case 'md': return download(name + '.md', toMarkdown(cols, rows), 'text/markdown');
      case 'sql': return download(name + '.sql', toInsertSQL(S.meta.table || 'ten_bang', cols, rows), 'text/plain');
      case 'tsv': return toast(await copyText(toTSV(cols, rows)) ? `Đã sao chép ${rows.length} dòng` : 'Không sao chép được', 'ok');
      case 'geojson': return download(name + '.geojson', toGeoJSON(cols, rows, S.meta.geo, ri), 'application/geo+json');
      case 'kml': return download(name + '.kml', toKML(cols, rows, S.meta.geo, ri, name), 'application/vnd.google-earth.kml+xml');
    }
  }
  /* ----- sự kiện ----- */
  inp.oninput = () => { clearTimeout(ftimer); ftimer = setTimeout(() => { S.filter = inp.value.trim(); S.page = 0; build(); paint(); }, 150); };
  $('.gexpb', host).onclick = e => {
    e.stopPropagation();
    if (menuClose) { menuClose(); return; }
    menu.innerHTML = exportItems().map(([t, k]) => `<button data-k="${k}">${t}</button>`).join('');
    menu.hidden = false;
    const close = () => { menu.hidden = true; document.removeEventListener('click', close); menuClose = null; };
    menuClose = close;
    setTimeout(() => { if (menuClose === close) document.addEventListener('click', close); }, 0);
  };
  menu.onclick = e => { const b = e.target.closest('button[data-k]'); if (b) { if (menuClose) menuClose(); else menu.hidden = true; doExport(b.dataset.k); } };
  $('.gadd', host).onclick = () => ed() && opts.onInsert && opts.onInsert(ed());
  $('.gcancel', host).onclick = () => { pend.clear(); paint(); };
  $('.gsave', host).onclick = async () => {
    const e = ed(); if (!e) return; const changes = [];
    for (const [row, m] of pend) { const pk = {}; e.pkIdx.forEach(i => { pk[S.cols[i]] = row[i]; }); const set = {}; m.forEach((v, ci) => { set[S.cols[ci]] = v; }); changes.push({ pk, set }); }
    try { await e.save(changes); pend.clear(); } catch (err) { toast('Không lưu được: ' + err.message, 'bad'); }
  };
  function buildInClause(ci) {
    const col = S.cols[ci] || 'col';
    const seen = new Set(), vals = [];
    for (const r of view) {
      const v = r[ci];
      if (v === null || v === undefined || v instanceof Uint8Array) continue;
      const lit = typeof v === 'number' && Number.isFinite(v) ? String(v) : "'" + String(v).replace(/'/g, "''") + "'";
      if (!seen.has(lit)) { seen.add(lit); vals.push(lit); if (vals.length >= 500) break; }
    }
    return vals.length ? `${ident(col)} IN (${vals.join(', ')})` : '';
  }
  async function copyInClause(ci) {
    const sql = buildInClause(ci);
    if (!sql) return toast('Cột không có giá trị khác NULL để tạo IN (...)', 'bad');
    toast(await copyText(sql) ? `Đã copy điều kiện ${S.cols[ci]} IN (...)` : 'Không copy được', 'ok');
  }
  body.addEventListener('contextmenu', e => {
    const td = e.target.closest('td[data-ci]');
    if (td && typeof showCtx === 'function') {
      e.preventDefault();
      const ci = +td.dataset.ci, r = view[+td.parentNode.dataset.vi], v = r ? r[ci] : null;
      const raw = v === null || v === undefined ? 'NULL' : v instanceof Uint8Array ? '' : String(v);
      showCtx(e.clientX, e.clientY, [
        { h: `${S.cols[ci]}` },
        { t: 'Copy giá trị ô', dis: !raw, f: async () => toast(await copyText(raw) ? 'Đã copy giá trị ô' : 'Không copy được', 'ok') },
        { t: 'Lọc nhanh theo giá trị này', dis: !raw || raw === 'NULL', f: () => { inp.value = raw; S.filter = raw; S.page = 0; build(); paint(); } },
        '-',
        { t: `Copy ${S.cols[ci]} IN (...)`, f: () => copyInClause(ci) }
      ]);
      return;
    }
    const th = e.target.closest('th[data-c]'); if (!th) return;
    e.preventDefault();
    if (statsClose) statsClose();
    const ci = +th.dataset.c, name = S.cols[ci];
    const old = $('.colstats'); if (old) old.remove();
    let nulls = 0, sum = 0, numCnt = 0, min = null, max = null;
    const freq = new Map();
    for (const r of view) {
      const v = r[ci];
      if (v === null || v === undefined) { nulls++; continue; }
      const k = v instanceof Uint8Array ? `[BLOB]` : String(v);
      freq.set(k, (freq.get(k) || 0) + 1);
      if (typeof v === 'number' && isFinite(v)) {
        sum += v; numCnt++;
        if (min === null || v < min) min = v;
        if (max === null || v > max) max = v;
      }
    }
    const top = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
    const pop = document.createElement('div');
    pop.className = 'colstats';
    pop.innerHTML = `<h4><span>${esc(name)}</span><small>${view.length} dòng</small></h4>` +
      `<table><tr><td>Khác nhau (Distinct)</td><td>${freq.size}</td></tr><tr><td>Giá trị NULL</td><td>${nulls}</td></tr>` +
      (numCnt ? `<tr><td>Nhỏ nhất (Min)</td><td>${min}</td></tr><tr><td>Lớn nhất (Max)</td><td>${max}</td></tr><tr><td>Trung bình (Avg)</td><td>${(sum / numCnt).toFixed(2)}</td></tr><tr><td>Tổng (Sum)</td><td>${Number.isInteger(sum) ? sum : sum.toFixed(2)}</td></tr>` : '') +
      `</table>` +
      (top.length ? `<div class="cst-top"><b>Phổ biến nhất:</b>` + top.map(([k, n]) => `<div><span>${esc(k.slice(0, 22))}</span><b>${n}×</b></div>`).join('') + `</div>` : '') +
      `<button type="button" class="sm cst-in">Copy ${esc(name)} IN (...)</button>`;
    $('.cst-in', pop).onclick = () => { copyInClause(ci); if (statsClose) statsClose(); };
    pop.style.left = Math.min(e.clientX, innerWidth - 285) + 'px';
    pop.style.top = Math.min(e.clientY, innerHeight - 230) + 'px';
    document.body.appendChild(pop);
    const close = ev => {
      if (!ev || !ev.target.closest('.colstats')) {
        pop.remove();
        document.removeEventListener('mousedown', close);
        if (statsClose === close) statsClose = null;
      }
    };
    statsClose = close;
    setTimeout(() => { if (statsClose === close) document.addEventListener('mousedown', close); }, 0);
  });
  body.addEventListener('click', e => {
    const th = e.target.closest('th[data-c]');
    if (th) { const i = +th.dataset.c; S.dir = S.sort === i ? -S.dir : 1; S.sort = i; build(); paint(); return; }
    const b = e.target.closest('button[data-p]'); if (b) { S.page += +b.dataset.p; paint(); return; }
    const rn = e.target.closest('td.rn'); if (rn && opts.onRecord) { const r = view[+rn.parentNode.dataset.vi]; opts.onRecord(S.cols, r, ed()); }
  });
  body.addEventListener('dblclick', e => {
    const td = e.target.closest('td[data-ci]'); if (!td || td.querySelector('input')) return;
    const r = view[+td.parentNode.dataset.vi], ci = +td.dataset.ci, p = pend.get(r), cur = p && p.has(ci) ? p.get(ci) : r[ci];
    if (!editable(ci)) { if (opts.onView) opts.onView(cur, S.cols[ci]); return; }
    const t = document.createElement('input'); t.className = 'cedit'; t.value = cur === null ? '' : String(cur); td.textContent = ''; td.appendChild(t); t.focus(); t.select();
    let done = false;
    const commit = ok => {
      if (done) return; done = true;
      if (ok) {
        const txt = t.value, type = (ed().types && ed().types[S.cols[ci]]) || '';
        let v = txt === 'NULL' ? null : (/int|numeric|real|float|double|decimal|serial|number/i.test(type) || typeof r[ci] === 'number') && txt.trim() !== '' && !isNaN(Number(txt)) ? Number(txt) : txt;
        if (v !== r[ci]) { if (!pend.has(r)) pend.set(r, new Map()); pend.get(r).set(ci, v); }
        else if (pend.has(r)) { pend.get(r).delete(ci); if (!pend.get(r).size) pend.delete(r); }
      }
      paint();
    };
    t.onkeydown = ev => { if (ev.key === 'Enter') commit(true); else if (ev.key === 'Escape') commit(false); };
    t.onblur = () => commit(true);
  });
  body.addEventListener('change', e => { if (e.target.tagName === 'SELECT') { S.size = +e.target.value; S.page = 0; paint(); } });
  return {
    set(cols, rows, meta) {
      S.cols = cols; S.rows = rows; S.meta = meta || {}; S.page = 0; S.sort = -1; S.filter = ''; inp.value = ''; pend = new Map();
      idxOf = new Map(rows.map((r, i) => [r, i]));
      if (S.meta.edit) S.meta.edit.pkIdx = S.meta.edit.pk.map(c => cols.indexOf(c));
      if (S.meta.edit && S.meta.edit.pkIdx.some(i => i < 0)) S.meta.edit = null;
      build(); paint();
    },
    clear() {
      clearTimeout(ftimer);
      if (menuClose) menuClose();
      if (statsClose) statsClose();
      S.cols = []; S.rows = []; S.meta = {}; S.page = 0; S.sort = -1; S.filter = '';
      inp.value = ''; view = []; pend = new Map(); idxOf = new Map();
      body.innerHTML = ''; info.textContent = '';
      $('.gadd', host).hidden = true; $('.gedit', host).hidden = true;
    },
    pending: () => pend.size
  };
}
