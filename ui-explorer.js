'use strict';
/* Sidebar: cây cấu trúc (Schema → Bảng/View/Hàm/Trigger/Index), Table Inspector, menu chuột phải, lịch sử, bảng tham khảo */
const expanded = new Set(), treeOpen = new Map();
const isOpen = (k, def) => treeOpen.has(k) ? treeOpen.get(k) : def;
const isDefSchema = s => s === 'public' || s === 'main';
const fullName = (m, s) => (isDefSchema(s || m.schema) ? '' : (s || m.schema) + '.') + m.name;

function tableNode(m, sch) {
  const key = sch + '.' + m.name, open = expanded.has(key);
  const cols = open ? '<ul class="cols">' + m.cols.map(c => `<li data-v="${esc(c.n)}" title="Bấm để copy tên cột"><span class="cn">${esc(c.n)}</span>${c.pk ? '<b>PK</b>' : ''}${c.nn ? '<b>NN</b>' : ''}<span class="ty">${esc(c.t || '')}</span><span class="acts"><button data-a="ccopy" title="Copy tên cột">${ic('copy')}</button><button data-a="cins" title="Chèn vào editor">${ic('insert')}</button></span></li>`).join('') + '</ul>' : '';
  return `<div class="tb${open ? ' open' : ''}" data-t="${esc(m.name)}" data-s="${esc(sch)}"><div class="tbrow" title="Bấm: xem cột · Bấm đúp hoặc chuột phải: cấu trúc / menu"><span class="chev">${ic('chev')}</span><span class="nm">${esc(m.name)}${m.type === 'view' ? ' <small>view</small>' : ''}</span><em>${m.n ?? ''}</em><span class="acts"><button data-a="data" title="Xem dữ liệu">${ic('table')}</button><button data-a="insp" title="Cấu trúc (Inspector)">${ic('idx')}</button><button data-a="tcopy" title="Copy tên">${ic('copy')}</button><button data-a="sel" title="Tạo SELECT bên khung truy vấn">SELECT</button></span></div>${cols}</div>`;
}
function renderTree() {
  const f = $('#tFilter').value.trim().toLowerCase(), p = curProject();
  const ek = typeof engLabelOf === 'function' ? engLabelOf(engKeyOf(p)) : (p.engine || 'sqlite');
  let h = `<div class="tn sch dbnode" data-db="1" title="Chuột phải để đổi tên, đổi ngôn ngữ / engine, nhân bản, sao lưu, xóa..."><span class="chev"></span>${ic('db')}<b>${esc(p.name)}</b><span class="dbpill">${esc(ek)}</span></div><div class="kids">`;
  for (const sc of OBJ.schemas) {
    const sk = 'sch:' + sc.name, so = f ? true : isOpen(sk, true);
    h += `<div class="tn sch${so ? ' open' : ''}" data-k="${esc(sk)}"><span class="chev">${ic('chev')}</span>${ic('schema')}${esc(sc.name)}</div>`;
    if (!so) continue;
    h += '<div class="kids">';
    const cats = [['tables', 'Bảng', sc.tables, true], ['views', 'View', sc.views, false], ['functions', 'Hàm', sc.functions, false], ['triggers', 'Trigger', sc.triggers, false], ['indexes', 'Index', sc.indexes, false]];
    for (const [key, label, items, def] of cats) {
      if (!items.length && key !== 'tables') continue;
      const list = f ? items.filter(x => x.name.toLowerCase().includes(f)) : items;
      if (f && !list.length) continue;
      const ck = `cat:${sc.name}:${key}`, co = f ? true : isOpen(ck, def);
      h += `<div class="tn cat${co ? ' open' : ''}" data-k="${esc(ck)}"><span class="chev">${ic('chev')}</span>${label}<em>${items.length}</em></div>`;
      if (!co) continue;
      h += '<div class="kids">' + (key === 'tables' || key === 'views' ? list.map(m => tableNode(m, sc.name)).join('')
        : key === 'functions' ? list.map(x => `<div class="leaf" data-a="fn" data-v="${esc(x.name)}" title="${esc(x.name + '(' + x.args + ') → ' + x.ret)}">${ic('fn')}${esc(x.name)}<small>${esc(x.ret)}</small></div>`).join('')
        : list.map(x => `<div class="leaf" data-a="obj" data-v="${esc(x.name)}" title="${esc(x.def || x.name)}">${ic(key === 'triggers' ? 'trig' : 'idx')}${esc(x.name)}<small>${esc(x.table)}</small></div>`).join('')) + '</div>';
    }
    h += '</div>';
  }
  if (!schema.length && !f) {
    h += `<div class="empty-start"><p>Database đang trống.</p><div class="es-acts"><button class="sm primary" data-es="school">${ic('spark')}Mẫu Sinh viên</button><button class="sm" data-es="shop">${ic('chart')}Mẫu Bán hàng</button><button class="sm" data-es="csv">${ic('upload')}Nhập CSV</button></div></div>`;
  }
  $('#treeBody').innerHTML = h + '</div>';
}
async function copyName(t) { toast(await copyText(t) ? 'Đã copy: ' + t : 'Không copy được, hãy bôi đen và Ctrl+C', 'ok'); }
function selectFrom(name, sch, runNow) {
  const ref = isDefSchema(sch) ? ident(name) : ident(sch) + '.' + ident(name);
  editors.query.appendSelect(`SELECT * FROM ${ref} LIMIT 100;`);
  if (runNow) run('Query');
}
function viewData(name, sch) { if (isDefSchema(sch)) openTable(name); else selectFrom(name, sch, true); }
function onTreeClick(e) {
  const es = e.target.closest('button[data-es]');
  if (es) { if (es.dataset.es === 'csv') openCsvModal(); else loadSampleDataset(es.dataset.es); return; }
  const k = e.target.closest('.tn[data-k]');
  if (k) { const key = k.dataset.k, def = key.startsWith('sch:') || key.endsWith(':tables'); treeOpen.set(key, !isOpen(key, def)); renderTree(); return; }
  const leaf = e.target.closest('.leaf'); if (leaf) return copyName(leaf.dataset.v);
  const tb = e.target.closest('.tb'); if (!tb) return;
  const name = tb.dataset.t, sch = tb.dataset.s, btn = e.target.closest('button[data-a]');
  if (btn) {
    const a = btn.dataset.a, col = btn.closest('li') && btn.closest('li').dataset.v;
    if (a === 'data') viewData(name, sch); else if (a === 'insp') openInspector(name, sch);
    else if (a === 'tcopy') copyName(name); else if (a === 'sel') selectFrom(name, sch);
    else if (a === 'ccopy') copyName(col); else if (a === 'cins') (lastEd || editors.query).insert(ident(col));
    return;
  }
  const li = e.target.closest('li'); if (li) return copyName(li.dataset.v);
  const key = sch + '.' + name; expanded.has(key) ? expanded.delete(key) : expanded.add(key); renderTree();
}
/* ----- menu chuột phải ----- */
function showCtx(x, y, items) {
  const c = $('#ctx');
  c.innerHTML = items.map((it, i) => {
    if (it === '-') return '<hr>';
    if (it.h) return `<div class="ctx-h">${esc(it.h)}</div>`;
    return `<button data-i="${i}" class="${it.danger ? 'danger' : ''}"${it.dis ? ' disabled' : ''}><span>${esc(it.t)}</span>${it.k ? `<span class="ctk">${esc(it.k)}</span>` : ''}</button>`;
  }).join('');
  c.hidden = false; c.style.left = Math.max(8, x) + 'px'; c.style.top = Math.max(8, y) + 'px';
  const r = c.getBoundingClientRect ? c.getBoundingClientRect() : { width: 230, height: items.length * 30, right: x + 230, bottom: y + items.length * 30 };
  if (r.width && x + r.width > innerWidth - 8) c.style.left = Math.max(8, innerWidth - r.width - 8) + 'px';
  else if (!r.width) c.style.left = Math.min(x, Math.max(8, innerWidth - 235)) + 'px';
  if (r.height && y + r.height > innerHeight - 8) c.style.top = Math.max(8, innerHeight - r.height - 8) + 'px';
  else if (!r.height) c.style.top = Math.min(y, Math.max(8, innerHeight - items.length * 32 - 12)) + 'px';
  c.onclick = e => { const b = e.target.closest('button[data-i]'); if (b && !b.disabled) { c.hidden = true; items[+b.dataset.i].f(); } };
}
function openDbContextMenu(x, y) {
  const p = curProject(), ek = typeof engLabelOf === 'function' ? engLabelOf(engKeyOf(p)) : (p.engine || 'sqlite');
  const nTbl = schema.length;
  showCtx(x, y, [
    { h: `${p.name} · ${ek}` },
    { t: 'Tạo database mới...', f: openNewModal },
    { t: 'Đổi tên database...', f: renameProject },
    { t: 'Đổi ngôn ngữ / Engine...', k: ek, f: openChangeEngineModal },
    { t: 'Nhân bản database...', f: duplicateProject }, '-',
    { t: 'Nạp dữ liệu mẫu...', f: () => { $('#sampleModal').hidden = false; } },
    { t: 'Sinh 50.000 dòng Stress Test...', f: () => typeof DE_STUDIO !== 'undefined' && DE_STUDIO.generateBigData(50000) },
    { t: 'Nhập file CSV / XLSX / Parquet...', f: openCsvModal },
    { t: 'Xem sơ đồ quan hệ (ERD)', f: () => showBottom('erd') },
    { t: 'Làm mới cấu trúc bảng', f: refreshSchema },
    { t: 'Giải phóng RAM (khởi động lại engine)', f: () => typeof recycleEngine === 'function' && recycleEngine() }, '-',
    { t: 'Copy tên database', f: () => copyName(p.name) },
    { t: 'Sao lưu / Khôi phục...', f: () => $('#btnBackup').click() },
    { t: 'Chia sẻ code / Link...', f: () => $('#btnShare').click() }, '-',
    { t: `Làm trống tất cả bảng (${nTbl})...`, danger: true, dis: !nTbl, f: clearDatabaseTables },
    { t: 'Xóa database...', danger: true, dis: META.list.length < 2, f: deleteProject }
  ]);
}
function openTabContextMenu(g, btn, x, y) {
  const key = btn.dataset.l || '';
  if (key.startsWith('t:')) {
    const tbl = key.slice(2);
    showCtx(x, y, [
      { h: 'Bảng: ' + tbl },
      { t: 'Làm mới dữ liệu', f: () => switchTab('L', key) },
      { t: 'Mở Inspector cấu trúc', f: () => openInspector(tbl) },
      { t: 'Copy tên bảng', f: () => copyName(tbl) }, '-',
      { t: 'Đóng tab', f: () => closeTab('L', key) }
    ]);
    return;
  }
  const id = key.slice(2), t = G[g].tabs.find(it => it.id === id); if (!t) return;
  const multi = G[g].tabs.length > 1;
  showCtx(x, y, [
    { h: t.name },
    { t: 'Đổi tên tab...', k: 'DblClick', f: () => { switchTab(g, key); const b = $(`#${g === 'L' ? 'lTabs' : 'rTabs'} button[data-l="s:${id}"]`); renameTab(g, id, b); } },
    { t: 'Nhân đôi tab', f: () => {
      if (G[g].tabs.length >= 14) return toast('Tối đa 14 tab mỗi khung', 'bad');
      const nt = { id: uid(), name: t.name + ' (copy)', text: t.text };
      G[g].tabs.splice(G[g].tabs.indexOf(t) + 1, 0, nt);
      switchTab(g, 's:' + nt.id);
    } },
    { t: 'Tải về file .sql', f: () => download((safeName(t.name) || 'query') + '.sql', t.text || '', 'text/plain') }, '-',
    { t: 'Đóng các tab khác', dis: !multi, f: async () => {
      const others = G[g].tabs.filter(o => o.id !== id && o.text.trim());
      if (others.length && !(await askConfirm(`Đóng ${G[g].tabs.length - 1} tab còn lại?`, { title: 'Đóng tab khác', okText: 'Đóng hết', danger: true }))) return;
      G[g].tabs = [t]; switchTab(g, 's:' + id);
    } },
    { t: 'Đóng tab', danger: true, dis: !multi, f: () => closeTab(g, key) }
  ]);
}
function onHistContext(e) {
  const hi = e.target.closest('.hi'); if (!hi) return;
  e.preventDefault();
  const isBm = hi.dataset.bm !== undefined;
  const item = isBm ? BOOKMARKS[+hi.dataset.bm] : HIST[+hi.dataset.i];
  if (!item) return;
  const openIn = target => {
    if (target === 'Script') { if (!lAct.startsWith('s:')) switchTab('L', 's:' + G.L.act); editors.script.set(item.sql); editors.script.ta.focus(); }
    else { editors.query.set(item.sql); editors.query.ta.focus(); }
  };
  const items = [
    { h: isBm ? '★ ' + item.title : 'Truy vấn trong lịch sử' },
    { t: 'Mở vào khung Truy vấn', f: () => openIn('Query') },
    { t: 'Chạy ở khung Truy vấn', f: () => { openIn('Query'); run('Query'); } },
    { t: 'Mở vào khung Script', f: () => openIn('Script') },
    { t: 'Copy SQL', f: () => copyName0(item.sql) }
  ];
  if (!isBm) {
    items.push({ t: 'Lưu thành mẫu ★...', f: async () => {
      const title = await askPrompt('Tên mẫu truy vấn:', item.sql.replace(/\s+/g, ' ').slice(0, 40), { title: 'Lưu mẫu truy vấn' });
      if (!title || !title.trim()) return;
      BOOKMARKS.unshift({ id: uid(), title: title.trim(), src: item.src || 'Query', sql: item.sql, kind: ENG ? ENG.kind : 'sqlite', t: Date.now() });
      saveBookmarks(); toast('Đã lưu vào mục Đã lưu ★', 'ok');
    } });
    items.push('-', { t: 'Xóa khỏi lịch sử', danger: true, f: async () => {
      HIST.splice(+hi.dataset.i, 1); await idb.set('hist:' + curProject().id, HIST); renderHist();
    } });
  } else {
    items.push('-', { t: 'Xóa mẫu đã lưu', danger: true, f: () => { BOOKMARKS.splice(+hi.dataset.bm, 1); saveBookmarks(); renderHist(); } });
  }
  showCtx(e.clientX, e.clientY, items);
}
function onTreeContext(e) {
  const dbNode = e.target.closest('.dbnode');
  if (dbNode) { e.preventDefault(); openDbContextMenu(e.clientX, e.clientY); return; }
  const colLi = e.target.closest('li[data-v]');
  if (colLi) {
    const tb = colLi.closest('.tb'); if (!tb) return;
    e.preventDefault();
    const col = colLi.dataset.v, tname = tb.dataset.t, sch = tb.dataset.s;
    const fqTbl = isDefSchema(sch) ? ident(tname) : ident(sch) + '.' + ident(tname);
    showCtx(e.clientX, e.clientY, [
      { h: `${tname}.${col}` },
      { t: 'Chèn tên cột vào editor', f: () => (lastEd || editors.query).insert(ident(col)) },
      { t: 'Copy tên cột', f: () => copyName(col) },
      { t: `Copy ${tname}.${col}`, f: () => copyName(ident(tname) + '.' + ident(col)) }, '-',
      { t: `Chạy SELECT ${col} FROM ${tname}`, f: () => { editors.query.appendSelect(`SELECT ${ident(col)}\nFROM ${fqTbl}\nLIMIT 100;`); run('Query'); } },
      { t: `Thống kê nhóm (GROUP BY ${col})`, f: () => { editors.query.appendSelect(`SELECT ${ident(col)}, COUNT(*) AS so_luong\nFROM ${fqTbl}\nGROUP BY ${ident(col)}\nORDER BY so_luong DESC\nLIMIT 50;`); run('Query'); } },
      { t: `Lọc bản ghi có ${col} IS NULL`, f: () => { editors.query.appendSelect(`SELECT *\nFROM ${fqTbl}\nWHERE ${ident(col)} IS NULL\nLIMIT 100;`); } }, '-',
      { t: `Cấu trúc bảng "${tname}"`, f: () => openInspector(tname, sch) }
    ]);
    return;
  }
  const schNode = e.target.closest('.tn.sch[data-k]');
  if (schNode) {
    e.preventDefault();
    const sch = schNode.dataset.k.slice(4), scObj = OBJ.schemas.find(s => s.name === sch);
    showCtx(e.clientX, e.clientY, [
      { h: 'Schema: ' + sch },
      { t: 'Tạo bảng mới (mẫu SQL)', f: () => { if (!lAct.startsWith('s:')) switchTab('L', 's:' + G.L.act); editors.script.appendSelect(`CREATE TABLE ${ident(sch === 'main' || sch === 'public' ? 'ten_bang' : sch + '_bang')} (\n  id INTEGER PRIMARY KEY,\n  ten TEXT NOT NULL\n);`); } },
      { t: 'Mở rộng tất cả bảng', f: () => { if (scObj) scObj.tables.concat(scObj.views).forEach(t => treeOpen.set(sch + ':' + t.name, true)); renderTree(); } },
      { t: 'Thu gọn tất cả bảng', f: () => { if (scObj) scObj.tables.concat(scObj.views).forEach(t => treeOpen.set(sch + ':' + t.name, false)); renderTree(); } }, '-',
      { t: 'Xem sơ đồ ERD', f: () => showBottom('erd') },
      { t: 'Làm mới schema', f: refreshSchema },
      { t: 'Copy tên schema', f: () => copyName(sch) }
    ]);
    return;
  }
  const leaf = e.target.closest('.leaf');
  if (leaf) {
    e.preventDefault();
    const v = leaf.dataset.v, isFn = leaf.dataset.a === 'fn';
    const ck = (leaf.parentElement && leaf.parentElement.previousElementSibling && leaf.parentElement.previousElementSibling.dataset && leaf.parentElement.previousElementSibling.dataset.k) || '';
    const objType = ck.endsWith(':triggers') ? 'TRIGGER' : ck.endsWith(':indexes') ? 'INDEX' : '';
    const items = [
      { h: (isFn ? 'Hàm: ' : objType === 'TRIGGER' ? 'Trigger: ' : objType === 'INDEX' ? 'Index: ' : '') + v },
      { t: 'Chèn vào editor', f: () => (lastEd || editors.query).insert(isFn ? `${v}()` : ident(v)) },
      { t: 'Copy tên', f: () => copyName(v) }
    ];
    if (!isFn && objType) {
      items.push('-', { t: `Xóa ${objType.toLowerCase()} "${v}"...`, danger: true, f: async () => {
        if (!(await askConfirm(`Xóa ${objType.toLowerCase()} "${v}"?`, { title: 'Xóa đối tượng', okText: 'Xóa', danger: true }))) return;
        try { await ENG.exec(`DROP ${objType} ${ident(v)};`, false); ENG.markDirty(); await refreshSchema(); toast('Đã xóa ' + v, 'ok'); } catch (err) { toast(err.message, 'bad'); }
      } });
    }
    showCtx(e.clientX, e.clientY, items);
    return;
  }
  const tb = e.target.closest('.tb'); if (!tb) return;
  e.preventDefault();
  const name = tb.dataset.t, sch = tb.dataset.s, m = (OBJ.schemas.find(s => s.name === sch) || { tables: [], views: [] }).tables.concat((OBJ.schemas.find(s => s.name === sch) || { views: [] }).views).find(x => x.name === name);
  const fqTbl = isDefSchema(sch) ? ident(name) : ident(sch) + '.' + ident(name);
  const isView = m && m.type === 'view';
  const items = [
    { h: `${isView ? 'View' : 'Bảng'}: ${name}` },
    { t: 'Xem dữ liệu', f: () => viewData(name, sch) },
    { t: 'Cấu trúc (Inspector)', f: () => openInspector(name, sch) },
    { t: 'Quét Data Quality / Profile', f: () => typeof DE_STUDIO !== 'undefined' && DE_STUDIO.profileTable(name) }, '-',
    { t: 'Tạo SELECT * bên khung truy vấn', f: () => selectFrom(name, sch) },
    { t: 'Chạy SELECT * ngay', f: () => selectFrom(name, sch, true) },
    { t: 'Đếm số dòng (COUNT(*))', f: () => { editors.query.appendSelect(`SELECT COUNT(*) AS tong_dong FROM ${fqTbl};`); run('Query'); } }
  ];
  if (!isView && m && m.cols && m.cols.length) {
    items.push({ t: 'Tạo mẫu INSERT INTO... (Script)', f: () => {
      if (!lAct.startsWith('s:')) switchTab('L', 's:' + G.L.act);
      const cols = m.cols.map(c => ident(c.n)).join(', ');
      const vals = m.cols.map(c => /int|num|dec|real|float|double|bool/i.test(c.t || '') ? '0' : `'...'`).join(', ');
      editors.script.appendSelect(`INSERT INTO ${fqTbl} (${cols})\nVALUES (${vals});`);
    } });
  }
  items.push('-',
    { t: 'Copy tên', f: () => copyName(name) },
    { t: 'Copy DDL (lệnh CREATE)', f: async () => { try { copyName0((await ENG.inspect(name, sch)).ddl); } catch (err) { toast(err.message, 'bad'); } } },
    { t: 'Copy tên các cột', f: () => m && copyName0(m.cols.map(c => ident(c.n)).join(', ')) }, '-',
    { t: 'Xóa ' + (isView ? 'view' : 'bảng') + '...', danger: true, f: async () => { if (!(await askConfirm(`Xóa "${name}" và toàn bộ dữ liệu?`, { title: 'Xóa dữ liệu', okText: 'Xóa', danger: true }))) return; try { await ENG.drop(name, m && m.type); log('Script', 'DROP ' + name, true, 'Đã xóa ' + name, 0); ENG.markDirty(); } catch (err) { toast(err.message, 'bad'); } await refreshSchema(); } }
  );
  showCtx(e.clientX, e.clientY, items);
}
async function copyName0(t) { toast(await copyText(t) ? 'Đã copy vào clipboard' : 'Không copy được', 'ok'); }
/* ----- Table Inspector ----- */
let inspData = null, inspTab = 'cols';
async function openInspector(name, sch) {
  try { inspData = await ENG.inspect(name, sch); } catch (e) { return toast('Không đọc được cấu trúc: ' + e.message, 'bad'); }
  inspTab = 'cols'; $('#iTitle').textContent = `${inspData.type === 'view' ? 'View' : 'Bảng'} ${isDefSchema(inspData.schema) ? '' : inspData.schema + '.'}${name}`;
  renderInsp(); $('#inspModal').hidden = false;
}
function renderInsp() {
  const d = inspData; if (!d) return;
  $$('#iTabs button').forEach(b => b.classList.toggle('on', b.dataset.i === inspTab));
  let h = '';
  if (inspTab === 'cols') h = `<table><tr><th>#</th><th>Tên cột</th><th>Kiểu</th><th>Cho NULL</th><th>Mặc định</th><th>Khóa ngoại</th></tr>${d.columns.map((c, i) => `<tr><td>${i + 1}</td><td>${esc(c.n)}${c.pk ? '<span class="tag">PK</span>' : ''}</td><td>${esc(c.t || '')}</td><td>${c.nn || c.pk ? 'Không' : 'Có'}</td><td>${esc(c.d ?? '')}</td><td>${esc(c.fk || '')}</td></tr>`).join('')}</table>` + `<p class="hint" style="padding:8px 12px">${d.n ?? '?'} dòng · ${d.columns.length} cột</p>`;
  else if (inspTab === 'idx') h = d.indexes.length ? `<table>${d.indexes.map(i => `<tr><th>${esc(i.name)}${i.unique ? '<span class="tag">UNIQUE</span>' : ''}</th><td>${esc(i.def)}</td></tr>`).join('')}</table>` : '<p class="empty">Chưa có chỉ mục nào.</p>';
  else if (inspTab === 'con') h = d.constraints.length ? `<table>${d.constraints.map(c => `<tr><th>${esc(c.kind)}</th><td>${esc(c.name)} ${esc(c.def)}</td></tr>`).join('')}</table>` : '<p class="empty">Chưa có ràng buộc nào.</p>';
  else h = `<pre>${esc(d.ddl)}</pre>`;
  $('#iBody').innerHTML = h;
}
/* ----- lịch sử & bảng tham khảo ----- */
const SIDE_TITLES = { tables: 'Cấu trúc database', hist: 'Lịch sử truy vấn', ref: 'Học & Cú pháp mẫu', ex: 'Đề bài & Bài tập', dq: 'Data Quality Profiler', pipe: 'Pipeline Studio (DAG / CDC)' };
function setSideTab(t) {
  const min = $('#side').classList.contains('min');
  $$('#sTabs button').forEach(b => b.classList.toggle('on', !min && b.dataset.s === t));
  $('#sTables').hidden = t !== 'tables'; $('#sHist').hidden = t !== 'hist'; $('#sRef').hidden = t !== 'ref';
  if ($('#sEx')) $('#sEx').hidden = t !== 'ex';
  if ($('#sDq')) $('#sDq').hidden = t !== 'dq';
  if ($('#sPipe')) $('#sPipe').hidden = t !== 'pipe';
  if ($('#sideTitle')) $('#sideTitle').textContent = SIDE_TITLES[t] || 'Explorer';
  LS.set('sqlab_stab', t);
  if (t === 'hist' && !min && typeof histDirty !== 'undefined' && histDirty) renderHist({ onlyHist: true });
  if (t === 'ex' && !min && typeof EX !== 'undefined' && EX.getMode() !== 'side') EX.setMode('side', { silent: true });
  if (t === 'dq' && !min && typeof DE_STUDIO !== 'undefined') DE_STUDIO.renderDqPanel();
  if (t === 'pipe' && !min && typeof PIPELINE !== 'undefined') PIPELINE.renderPipePanel();
}
function setMin(min) {
  $('#side').classList.toggle('min', min);
  LS.set('sqlab_min', min ? '1' : '0');
  const cur = LS.get('sqlab_stab', 'tables');
  $$('#sTabs button').forEach(b => b.classList.toggle('on', !min && b.dataset.s === cur));
  if (!min && cur === 'hist' && typeof histDirty !== 'undefined' && histDirty) renderHist({ onlyHist: true });
}
function refSheet() {
  if (!wasmReady()) return [];
  if (ENG.kind === 'pg') return SHEETS.pg.concat(ENG.gis ? SHEETS.gis : []);
  if (ENG.kind === 'duckdb') return SHEETS.duckdb;
  if (ENG.kind === 'mysql') return SHEETS.mysql;
  return SHEETS.sqlite;
}
function renderRef() {
  if (!wasmReady()) return;
  const f = $('#rFilter').value.trim().toLowerCase(), sheet = refSheet();
  const label = ENG.kind === 'pg' ? (ENG.gis ? 'PostgreSQL + PostGIS' : 'PostgreSQL') : ENG.kind === 'duckdb' ? 'DuckDB (OLAP)' : ENG.kind === 'mysql' ? 'MySQL (AlaSQL)' : 'SQLite';
  let h = `<div class="lr-banner"><b>🎓 Giáo trình &amp; Thực hành (${esc(label)})</b><p>Giải thích chi tiết từng dạng bài, phân biệt bẫy DE, ví dụ chạy thử &amp; bài tập có đáp án.</p><button id="openLearnFromSide" class="primary sm">${ic('bulb')}Mở Sổ tay Kiến thức (F2)</button></div>`;
  h += `<div class="rtag">Tra nhanh cú pháp cho <b>${label}</b>. Bấm mục để chèn vào khung truy vấn.</div>`;
  sheet.forEach(([title, items], gi) => {
    const list = items.map((it, ii) => ({ it, ii })).filter(x => !f || x.it[0].toLowerCase().includes(f) || x.it[1].toLowerCase().includes(f) || title.toLowerCase().includes(f));
    if (list.length) h += `<div class="rg"><h5>${esc(title)}</h5>${list.map(x => `<button class="ri" data-g="${gi}" data-i="${x.ii}" title="${esc(x.it[1])}">${esc(x.it[0])}</button>`).join('')}</div>`;
  });
  $('#refBody').innerHTML = h;
}
function onRefClick(e) {
  if (e.target.closest('#openLearnFromSide')) { if (typeof LEARN !== 'undefined') LEARN.open(); return; }
  const b = e.target.closest('.ri'); if (!b) return;
  const code = refSheet()[+b.dataset.g][1][+b.dataset.i][1];
  if (/^\s*(create|alter|drop|insert|update|delete|begin)\b/i.test(code)) { if (!lAct.startsWith('s:')) switchTab('L', 's:' + G.L.act); editors.script.appendSelect(code); }
  else editors.query.appendSelect(code);
}
function onHistClick(e) {
  const del = e.target.closest('[data-bmdel]');
  if (del) { e.stopPropagation(); BOOKMARKS.splice(+del.dataset.bmdel, 1); saveBookmarks(); renderHist(); return; }
  const bm = e.target.closest('.hi[data-bm]');
  if (bm) {
    const b = BOOKMARKS[+bm.dataset.bm]; if (!b) return;
    if (b.src === 'Script') { if (!lAct.startsWith('s:')) switchTab('L', 's:' + G.L.act); editors.script.set(b.sql); }
    else { editors.query.set(b.sql); editors.query.ta.focus(); }
    return;
  }
  const el = e.target.closest('.hi'); if (!el) return; const h = HIST[+el.dataset.i]; if (!h) return;
  if (h.src === 'Script') { if (!lAct.startsWith('s:')) switchTab('L', 's:' + G.L.act); editors.script.set(h.sql); } else { editors.query.set(h.sql); editors.query.ta.focus(); }
}
