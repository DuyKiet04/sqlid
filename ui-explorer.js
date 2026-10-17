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
  let h = `<div class="tn sch" style="cursor:default"><span class="chev"></span>${ic('db')}<b>${esc(p.name)}</b></div><div class="kids">`;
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
  c.innerHTML = items.map((it, i) => it === '-' ? '<hr>' : `<button data-i="${i}">${esc(it.t)}</button>`).join('');
  c.hidden = false; c.style.left = Math.min(x, innerWidth - 230) + 'px'; c.style.top = Math.min(y, innerHeight - items.length * 32 - 10) + 'px';
  c.onclick = e => { const b = e.target.closest('button[data-i]'); if (b) { c.hidden = true; items[+b.dataset.i].f(); } };
}
function onTreeContext(e) {
  const tb = e.target.closest('.tb'); if (!tb) return;
  e.preventDefault();
  const name = tb.dataset.t, sch = tb.dataset.s, m = (OBJ.schemas.find(s => s.name === sch) || { tables: [], views: [] }).tables.concat((OBJ.schemas.find(s => s.name === sch) || { views: [] }).views).find(x => x.name === name);
  showCtx(e.clientX, e.clientY, [
    { t: 'Xem dữ liệu', f: () => viewData(name, sch) }, { t: 'Cấu trúc (Inspector)', f: () => openInspector(name, sch) }, '-',
    { t: 'Tạo SELECT * bên khung truy vấn', f: () => selectFrom(name, sch) }, { t: 'Chạy SELECT * ngay', f: () => selectFrom(name, sch, true) }, '-',
    { t: 'Copy tên', f: () => copyName(name) },
    { t: 'Copy DDL (lệnh CREATE)', f: async () => { try { copyName0((await ENG.inspect(name, sch)).ddl); } catch (err) { toast(err.message, 'bad'); } } },
    { t: 'Copy tên các cột', f: () => m && copyName0(m.cols.map(c => ident(c.n)).join(', ')) }, '-',
    { t: 'Xóa ' + (m && m.type === 'view' ? 'view' : 'bảng') + '...', f: async () => { if (!confirm(`Xóa "${name}" và toàn bộ dữ liệu?`)) return; try { await ENG.drop(name, m && m.type); log('Script', 'DROP ' + name, true, 'Đã xóa ' + name, 0); ENG.markDirty(); } catch (err) { toast(err.message, 'bad'); } await refreshSchema(); } }
  ]);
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
function setSideTab(t) {
  $$('#sTabs button').forEach(b => b.classList.toggle('on', b.dataset.s === t));
  $('#sTables').hidden = t !== 'tables'; $('#sHist').hidden = t !== 'hist'; $('#sRef').hidden = t !== 'ref';
  LS.set('sqlab_stab', t);
}
function setMin(min) { $('#side').classList.toggle('min', min); LS.set('sqlab_min', min ? '1' : '0'); }
function refSheet() { if (!wasmReady()) return []; return (ENG.kind === 'pg' ? SHEETS.pg.concat(ENG.gis ? SHEETS.gis : []) : SHEETS.sqlite); }
function renderRef() {
  if (!wasmReady()) return;
  const f = $('#rFilter').value.trim().toLowerCase(), sheet = refSheet(); let h = `<div class="rtag">Cú pháp mẫu cho <b>${ENG.kind === 'pg' ? (ENG.gis ? 'PostgreSQL + PostGIS' : 'PostgreSQL') : 'SQLite'}</b>. Bấm một mục để chèn vào khung truy vấn (đã bôi đen sẵn, Ctrl+Enter để chạy).</div>`;
  sheet.forEach(([title, items], gi) => {
    const list = items.map((it, ii) => ({ it, ii })).filter(x => !f || x.it[0].toLowerCase().includes(f) || x.it[1].toLowerCase().includes(f) || title.toLowerCase().includes(f));
    if (list.length) h += `<div class="rg"><h5>${esc(title)}</h5>${list.map(x => `<button class="ri" data-g="${gi}" data-i="${x.ii}" title="${esc(x.it[1])}">${esc(x.it[0])}</button>`).join('')}</div>`;
  });
  $('#refBody').innerHTML = h;
}
function onRefClick(e) {
  const b = e.target.closest('.ri'); if (!b) return;
  const code = refSheet()[+b.dataset.g][1][+b.dataset.i][1];
  if (/^\s*(create|alter|drop|insert|update|delete|begin)\b/i.test(code)) { if (!lAct.startsWith('s:')) switchTab('L', 's:' + G.L.act); editors.script.appendSelect(code); }
  else editors.query.appendSelect(code);
}
function onHistClick(e) {
  const el = e.target.closest('.hi'); if (!el) return; const h = HIST[+el.dataset.i]; if (!h) return;
  if (h.src === 'Script') { if (!lAct.startsWith('s:')) switchTab('L', 's:' + G.L.act); editors.script.set(h.sql); } else { editors.query.set(h.sql); editors.query.ta.focus(); }
}
