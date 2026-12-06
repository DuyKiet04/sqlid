'use strict';
/* Dữ liệu mẫu 1 chạm (Playground) & Nhập file CSV / TSV thành bảng mới */

function samplePack(key, kind, gis) {
  const ai = kind === 'pg' ? 'INT PRIMARY KEY' : kind === 'mysql' ? 'INT PRIMARY KEY' : 'INTEGER PRIMARY KEY';
  const real = (kind === 'duckdb' || kind === 'mysql') ? 'DOUBLE' : 'REAL';
  const txt = kind === 'mysql' ? 'VARCHAR(255)' : 'TEXT';

  if (key === 'school') {
    const ddl = [
      `CREATE TABLE khoa (\n  id ${ai},\n  ten_khoa ${txt} NOT NULL,\n  toa_nha ${txt}\n);`,
      `CREATE TABLE sinh_vien (\n  id ${ai},\n  ho_ten ${txt} NOT NULL,\n  khoa_id INTEGER REFERENCES khoa(id),\n  nam_sinh INTEGER,\n  gpa ${real}\n);`,
      `CREATE TABLE mon_hoc (\n  id ${ai},\n  ma_mon ${txt} NOT NULL,\n  ten_mon ${txt} NOT NULL,\n  so_tin_chi INTEGER\n);`,
      `CREATE TABLE dang_ky (\n  sv_id INTEGER REFERENCES sinh_vien(id),\n  mon_id INTEGER REFERENCES mon_hoc(id),\n  diem ${real},\n  PRIMARY KEY (sv_id, mon_id)\n);`,
      `INSERT INTO khoa (id, ten_khoa, toa_nha) VALUES\n  (1, 'Công nghệ thông tin', 'Nhà A1'),\n  (2, 'Kinh tế số', 'Nhà B2'),\n  (3, 'Khoa học dữ liệu', 'Nhà C1');`,
      `INSERT INTO sinh_vien (id, ho_ten, khoa_id, nam_sinh, gpa) VALUES\n  (1, 'Nguyễn Minh An', 1, 2004, 3.65),\n  (2, 'Trần Thu Hà', 1, 2004, 3.82),\n  (3, 'Lê Hoàng Nam', 2, 2003, 3.15),\n  (4, 'Phạm Ngọc Lan', 2, 2004, 3.48),\n  (5, 'Võ Quốc Bảo', 3, 2005, 3.91),\n  (6, 'Đặng Khánh Linh', 3, 2004, 3.30),\n  (7, 'Bùi Tuấn Kiệt', 1, 2003, 2.95);`,
      `INSERT INTO mon_hoc (id, ma_mon, ten_mon, so_tin_chi) VALUES\n  (101, 'CS101', 'Cơ sở dữ liệu', 3),\n  (102, 'CS204', 'Phân tích dữ liệu', 3),\n  (103, 'EC105', 'Thương mại điện tử', 2);`,
      `INSERT INTO dang_ky (sv_id, mon_id, diem) VALUES\n  (1, 101, 9.0), (1, 102, 8.5),\n  (2, 101, 9.5), (2, 102, 9.2),\n  (3, 103, 7.8), (4, 101, 8.2), (4, 103, 8.7),\n  (5, 101, 9.6), (5, 102, 9.4), (6, 102, 8.1), (7, 101, 7.2);`
    ].join('\n\n');
    const query = `-- Thống kê GPA trung bình theo khoa (thử bấm tab "Biểu đồ" hoặc "Sơ đồ ERD")\nSELECT k.ten_khoa,\n  COUNT(s.id) AS so_sinh_vien,\n  ROUND(AVG(s.gpa), 2) AS gpa_trung_binh\nFROM khoa k\nLEFT JOIN sinh_vien s ON s.khoa_id = k.id\nGROUP BY k.ten_khoa\nORDER BY gpa_trung_binh DESC;`;
    return { name: 'Quản lý Sinh viên', ddl, query };
  }

  if (key === 'shop') {
    const ddl = [
      `CREATE TABLE khach_hang (\n  id ${ai},\n  ho_ten ${txt} NOT NULL,\n  thanh_pho ${txt},\n  hang ${txt}\n);`,
      `CREATE TABLE san_pham (\n  id ${ai},\n  ten_sp ${txt} NOT NULL,\n  danh_muc ${txt},\n  gia ${real} NOT NULL\n);`,
      `CREATE TABLE don_hang (\n  id ${ai},\n  khach_id INTEGER REFERENCES khach_hang(id),\n  ngay_dat ${txt},\n  trang_thai ${txt}\n);`,
      `CREATE TABLE chi_tiet_don (\n  don_id INTEGER REFERENCES don_hang(id),\n  sp_id INTEGER REFERENCES san_pham(id),\n  so_luong INTEGER NOT NULL,\n  PRIMARY KEY (don_id, sp_id)\n);`,
      `INSERT INTO khach_hang (id, ho_ten, thanh_pho, hang) VALUES\n  (1, 'Minh Quân', 'TP.HCM', 'VIP'),\n  (2, 'Thảo Vy', 'Hà Nội', 'Vàng'),\n  (3, 'Gia Huy', 'Đà Nẵng', 'Bạc'),\n  (4, 'Ngọc Ánh', 'TP.HCM', 'Vàng'),\n  (5, 'Đức Anh', 'Cần Thơ', 'Bạc');`,
      `INSERT INTO san_pham (id, ten_sp, danh_muc, gia) VALUES\n  (1, 'Laptop Ultrabook', 'Máy tính', 24500),\n  (2, 'Màn hình 27 inch 4K', 'Màn hình', 8900),\n  (3, 'Bàn phím cơ', 'Phụ kiện', 1850),\n  (4, 'Chuột công thái học', 'Phụ kiện', 950),\n  (5, 'Tai nghe chống ồn', 'Âm thanh', 4200);`,
      `INSERT INTO don_hang (id, khach_id, ngay_dat, trang_thai) VALUES\n  (101, 1, '2026-01-10', 'Hoàn thành'),\n  (102, 2, '2026-01-14', 'Hoàn thành'),\n  (103, 3, '2026-02-03', 'Hoàn thành'),\n  (104, 1, '2026-02-18', 'Hoàn thành'),\n  (105, 4, '2026-03-02', 'Đang giao'),\n  (106, 5, '2026-03-11', 'Hoàn thành');`,
      `INSERT INTO chi_tiet_don (don_id, sp_id, so_luong) VALUES\n  (101, 1, 1), (101, 3, 2),\n  (102, 2, 1), (102, 4, 1),\n  (103, 5, 2), (103, 3, 1),\n  (104, 2, 2), (104, 5, 1),\n  (105, 1, 1), (106, 3, 3), (106, 4, 2);`
    ].join('\n\n');
    const query = `-- Doanh thu theo danh mục sản phẩm (xem kết quả trên tab "Biểu đồ")\nSELECT p.danh_muc,\n  SUM(c.so_luong) AS tong_sl,\n  SUM(c.so_luong * p.gia) AS doanh_thu\nFROM chi_tiet_don c\nJOIN san_pham p ON p.id = c.sp_id\nGROUP BY p.danh_muc\nORDER BY doanh_thu DESC;`;
    return { name: 'Bán hàng & Doanh thu', ddl, query };
  }

  if (key === 'de_lab') {
    const jsonT = kind === 'pg' ? 'JSONB' : 'TEXT';
    const tsT = kind === 'pg' ? 'TIMESTAMPTZ' : kind === 'duckdb' ? 'TIMESTAMP' : 'TEXT';
    const dtT = (kind === 'pg' || kind === 'duckdb' || kind === 'mysql') ? 'DATE' : 'TEXT';
    const ddl = [
      `CREATE TABLE de_users (\n  user_id ${ai},\n  email ${txt} NOT NULL,\n  full_name ${txt} NOT NULL,\n  country ${txt},\n  segment ${txt},\n  created_at ${dtT}\n);`,
      `CREATE TABLE de_orders (\n  order_id ${ai},\n  user_id INTEGER REFERENCES de_users(user_id),\n  order_date ${dtT} NOT NULL,\n  product_cat ${txt} NOT NULL,\n  channel ${txt},\n  amount ${real} NOT NULL,\n  status ${txt} NOT NULL,\n  is_test INTEGER DEFAULT 0,\n  updated_at ${tsT}\n);`,
      `CREATE TABLE de_events (\n  event_id ${ai},\n  user_id INTEGER REFERENCES de_users(user_id),\n  session_id ${txt} NOT NULL,\n  event_name ${txt} NOT NULL,\n  event_time ${tsT} NOT NULL,\n  payload_json ${jsonT}\n);`,
      `CREATE TABLE de_dim_customer_scd (\n  scd_id ${ai},\n  user_id INTEGER REFERENCES de_users(user_id),\n  tier ${txt} NOT NULL,\n  valid_from ${dtT} NOT NULL,\n  valid_to ${dtT} NOT NULL,\n  is_current INTEGER NOT NULL\n);`,
      `INSERT INTO de_users (user_id, email, full_name, country, segment, created_at) VALUES\n  (1, '  An.Nguyen@Gmail.COM ', 'Nguyễn Minh An', 'VN', 'VIP', '2025-11-01'),\n  (2, 'binh.tran@yahoo.com', 'Trần Quốc Bình', 'VN', NULL, '2025-12-10'),\n  (3, 'CHI.LE@CORP.VN ', 'Lê Linh Chi', 'VN', 'Enterprise', '2026-01-05'),\n  (4, 'kenji@tokyo.jp', 'Sato Kenji', 'JP', 'VIP', '2026-01-12'),\n  (5, '  linh.pham@outlook.com', 'Phạm Khánh Linh', 'SG', NULL, '2026-02-01');`,
      `INSERT INTO de_orders (order_id, user_id, order_date, product_cat, channel, amount, status, is_test, updated_at) VALUES\n  (1001, 1, '2026-03-01', 'Cloud', 'Direct', 1200, 'COMPLETED', 0, '2026-03-01 09:15:00'),\n  (1002, 1, '2026-03-01', 'AI API', 'Organic', 450, 'COMPLETED', 0, '2026-03-01 14:20:00'),\n  (1003, 2, '2026-03-02', 'Cloud', 'Ads', 800, 'COMPLETED', 0, '2026-03-02 10:00:00'),\n  (1004, 3, '2026-03-02', 'Warehouse', 'Direct', 3500, 'CANCELLED', 0, '2026-03-02 16:40:00'),\n  (1005, 1, '2026-03-05', 'Warehouse', 'Direct', 2400, 'COMPLETED', 0, '2026-03-05 11:30:00'),\n  (1006, 4, '2026-03-05', 'AI API', 'Partner', 1900, 'COMPLETED', 0, '2026-03-05 19:05:00'),\n  (1007, 2, '2026-03-06', 'Cloud', 'Direct', 50, 'COMPLETED', 1, '2026-03-06 08:00:00'),\n  (1008, 3, '2026-03-08', 'Warehouse', 'Direct', 4200, 'COMPLETED', 0, '2026-03-08 13:10:00'),\n  (1009, 5, '2026-03-08', 'AI API', 'Ads', 760, 'COMPLETED', 0, '2026-03-08 17:45:00'),\n  (1010, 4, '2026-03-10', 'Cloud', 'Partner', 1550, 'COMPLETED', 0, '2026-03-10 09:50:00');`,
      `INSERT INTO de_events (event_id, user_id, session_id, event_name, event_time, payload_json) VALUES\n  (1, 1, 's101', 'view_item', '2026-03-01 09:00:00', '{"utm_source":"google","device":"desktop","price":1200}'),\n  (2, 1, 's101', 'add_to_cart', '2026-03-01 09:04:00', '{"utm_source":"google","device":"desktop","price":1200}'),\n  (3, 1, 's101', 'purchase', '2026-03-01 09:15:00', '{"utm_source":"google","device":"desktop","order_id":1001}'),\n  (4, 1, 's101', 'purchase', '2026-03-01 09:15:05', '{"utm_source":"google","device":"desktop","order_id":1001,"retry":true}'),\n  (5, 2, 's102', 'view_item', '2026-03-02 09:40:00', '{"utm_source":"facebook","device":"mobile","price":800}'),\n  (6, 2, 's102', 'purchase', '2026-03-02 10:00:00', '{"utm_source":"facebook","device":"mobile","order_id":1003}'),\n  (7, 3, 's103', 'view_item', '2026-03-08 12:50:00', '{"utm_source":"direct","device":"desktop","price":4200}'),\n  (8, 3, 's103', 'add_to_cart', '2026-03-08 12:55:00', '{"utm_source":"direct","device":"desktop","price":4200}'),\n  (9, 3, 's103', 'purchase', '2026-03-08 13:10:00', '{"utm_source":"direct","device":"desktop","order_id":1008}');`,
      `INSERT INTO de_dim_customer_scd (scd_id, user_id, tier, valid_from, valid_to, is_current) VALUES\n  (1, 1, 'Silver', '2025-11-01', '2026-01-31', 0),\n  (2, 1, 'Gold', '2026-02-01', '2026-03-03', 0),\n  (3, 1, 'Platinum', '2026-03-04', '9999-12-31', 1),\n  (4, 2, 'Silver', '2025-12-10', '9999-12-31', 1),\n  (5, 3, 'Enterprise', '2026-01-05', '9999-12-31', 1),\n  (6, 4, 'Gold', '2026-01-12', '9999-12-31', 1);`
    ].join('\n\n');
    const query = `-- Kho dữ liệu thực hành Data Engineer (Users, Orders, Events JSON, SCD Type 2)\nWITH valid_orders AS (\n  SELECT order_id, user_id, order_date, product_cat, amount\n  FROM de_orders\n  WHERE status = 'COMPLETED' AND is_test = 0\n)\nSELECT u.full_name, o.product_cat, o.order_date, o.amount,\n  SUM(o.amount) OVER (PARTITION BY o.user_id ORDER BY o.order_date, o.order_id) AS luy_ke_chi_tieu\nFROM valid_orders o\nJOIN de_users u ON u.user_id = o.user_id\nORDER BY o.user_id, o.order_date;`;
    return { name: 'Kho Data Engineer Lab (4 bảng)', ddl, query };
  }

  if (key === 'hcm_gis') {
    if (!gis) return null;
    const ddl = [
      `CREATE TABLE quan_hcm (\n  id SERIAL PRIMARY KEY,\n  ten TEXT NOT NULL,\n  geom geometry(Polygon, 4326)\n);`,
      `CREATE TABLE dia_diem (\n  id SERIAL PRIMARY KEY,\n  ten TEXT NOT NULL,\n  loai TEXT,\n  geom geometry(Point, 4326)\n);`,
      `INSERT INTO quan_hcm (ten, geom) VALUES\n  ('Khu Trung tâm Q.1', ST_GeomFromText('POLYGON((106.688 10.764, 106.710 10.764, 106.710 10.788, 106.688 10.788, 106.688 10.764))', 4326)),\n  ('Khu Q.3', ST_GeomFromText('POLYGON((106.675 10.772, 106.695 10.772, 106.695 10.793, 106.675 10.793, 106.675 10.772))', 4326));`,
      `INSERT INTO dia_diem (ten, loai, geom) VALUES\n  ('Chợ Bến Thành', 'Du lịch', ST_SetSRID(ST_MakePoint(106.6980, 10.7725), 4326)),\n  ('Nhà thờ Đức Bà', 'Di tích', ST_SetSRID(ST_MakePoint(106.6990, 10.7798), 4326)),\n  ('Dinh Độc Lập', 'Di tích', ST_SetSRID(ST_MakePoint(106.6953, 10.7770), 4326)),\n  ('Hồ Con Rùa', 'Quảng trường', ST_SetSRID(ST_MakePoint(106.6959, 10.7827), 4326));`
    ].join('\n\n');
    const query = `-- Hiển thị địa điểm + vùng đệm 400m trên Bản đồ\nSELECT d.ten, d.loai, d.geom AS vi_tri,\n  ST_Buffer(d.geom::geography, 400)::geometry AS ban_kinh_400m\nFROM dia_diem d;`;
    return { name: 'Địa điểm TP.HCM (PostGIS)', ddl, query };
  }
  return null;
}

async function loadSampleDataset(key) {
  if (!wasmReady()) return toast('Đang khởi động engine, chờ chút...', 'bad');
  if (key === 'hcm_gis' && !ENG.gis) {
    if (!(await askConfirm('Bộ dữ liệu bản đồ cần database loại PostgreSQL + PostGIS. Tạo database PostGIS mới và nạp dữ liệu ngay?', { title: 'Cần PostGIS', okText: 'Tạo & Nạp' }))) return;
    await addProject('Bản đồ TP.HCM (PostGIS)', { engine: 'pg', postgis: true });
  }
  const pack = samplePack(key, ENG.kind, ENG.gis);
  if (!pack) return;
  if (schema.length && !(await askConfirm(`Nạp bộ dữ liệu mẫu "${pack.name}" vào database hiện tại?`, { title: 'Nạp dữ liệu mẫu', okText: 'Nạp ngay' }))) return;
  try {
    if (!lAct.startsWith('s:')) switchTab('L', 's:' + G.L.act);
    editors.script.set(pack.ddl);
    await ENG.exec(pack.ddl, true);
    ENG.markDirty();
    await refreshSchema();
    editors.query.set(pack.query);
    await run('Query');
    toast(`Đã nạp bộ mẫu "${pack.name}"`, 'ok');
  } catch (e) {
    toast('Lỗi nạp dữ liệu mẫu: ' + e.message, 'bad');
  }
}

/* ---------- Nhập CSV / TSV thành bảng ---------- */
function parseCSVText(text, delim) {
  text = String(text || '').replace(/^\ufeff/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (!delim) {
    const first = text.split('\n')[0] || '';
    const cands = [',', ';', '\t'];
    delim = cands.sort((a, b) => first.split(b).length - first.split(a).length)[0];
  }
  const rows = []; let row = [], cell = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i], nx = text[i + 1];
    if (inQ) {
      if (ch === '"' && nx === '"') { cell += '"'; i++; }
      else if (ch === '"') inQ = false;
      else cell += ch;
    } else {
      if (ch === '"') inQ = true;
      else if (ch === delim) { row.push(cell); cell = ''; }
      else if (ch === '\n') { row.push(cell); if (row.some(x => x !== '')) rows.push(row); row = []; cell = ''; }
      else cell += ch;
    }
  }
  if (cell !== '' || row.length) { row.push(cell); if (row.some(x => x !== '')) rows.push(row); }
  return rows;
}

function cleanColId(s, idx) {
  const clean = String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd')
    .replace(/[^a-zA-Z0-9_]+/g, '_').replace(/^_+|_+$/g, '').toLowerCase();
  return clean ? (/^\d/.test(clean) ? 'c_' + clean : clean) : ('cot_' + (idx + 1));
}

function inferColTypes(dataRows, colCount, kind) {
  const realT = (kind === 'duckdb' || kind === 'mysql') ? 'DOUBLE' : 'REAL';
  const txtT = kind === 'mysql' ? 'VARCHAR(255)' : 'TEXT';
  const types = [];
  for (let c = 0; c < colCount; c++) {
    let allInt = true, allNum = true, hasVal = false;
    for (const r of dataRows.slice(0, 300)) {
      const v = (r[c] ?? '').trim();
      if (!v) continue;
      hasVal = true;
      if (!/^-?\d+$/.test(v)) allInt = false;
      if (!/^-?\d+(?:\.\d+)?$/.test(v)) { allNum = false; break; }
    }
    types.push(!hasVal ? txtT : allInt ? 'INTEGER' : allNum ? realT : txtT);
  }
  return types;
}

let _csvState = null;
function initCsvModal() {
  const m = $('#csvModal'), fi = $('#csvFile'), txt = $('#csvPaste'), tblInp = $('#csvTable');
  const hdrChk = $('#csvHeader'), delimSel = $('#csvDelim'), prev = $('#csvPreview'), okBtn = $('#csvOk');

  function rebuild() {
    const raw = txt.value;
    if (!raw.trim()) { _csvState = null; prev.innerHTML = '<p class="empty">Chọn file .csv hoặc dán dữ liệu CSV vào ô trên.</p>'; okBtn.disabled = true; return; }
    const rows = parseCSVText(raw, delimSel.value === 'auto' ? '' : (delimSel.value === 'tab' ? '\t' : delimSel.value));
    if (!rows.length) { _csvState = null; prev.innerHTML = '<p class="empty">Không đọc được dòng nào.</p>'; okBtn.disabled = true; return; }
    const hasHdr = hdrChk.checked;
    const width = Math.max(...rows.slice(0, 50).map(r => r.length));
    const used = new Set();
    const cols = Array.from({ length: width }, (_, i) => {
      let base = cleanColId(hasHdr ? rows[0][i] : '', i), nm = base, n = 2;
      while (used.has(nm)) nm = base + '_' + (n++);
      used.add(nm); return nm;
    });
    const dataRows = (hasHdr ? rows.slice(1) : rows).map(r => Array.from({ length: width }, (_, i) => r[i] ?? ''));
    const types = inferColTypes(dataRows, width, ENG ? ENG.kind : 'sqlite');
    _csvState = { cols, types, dataRows };
    okBtn.disabled = !dataRows.length && !cols.length;
    prev.innerHTML = `<table><thead><tr>${cols.map((c, i) => `<th>${esc(c)} <small style="color:var(--mute);font-weight:400">${types[i]}</small></th>`).join('')}</tr></thead><tbody>` +
      dataRows.slice(0, 8).map(r => `<tr>${r.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('') +
      `</tbody></table><p class="hint" style="padding:6px 10px">${dataRows.length} dòng × ${cols.length} cột${dataRows.length > 8 ? ' (xem trước 8 dòng đầu)' : ''}</p>`;
  }

  async function loadFileIntoImporter(f) {
    if (!f) return;
    const lower = f.name.toLowerCase();
    const tname = cleanColId(f.name.replace(/\.[^.]+$/, ''), 0);
    tblInp.value = tname;
    if (lower.endsWith('.parquet')) {
      if (!wasmReady()) return toast('Engine chưa sẵn sàng', 'bad');
      if (ENG.kind !== 'duckdb' || !ENG.registerFile) {
        if (await askConfirm('File .parquet đọc trực tiếp nhanh nhất trên engine DuckDB. Tạo / chuyển sang database DuckDB để đọc file này ngay?', { title: 'Cần DuckDB cho Parquet', okText: 'Mở DuckDB & Đọc' })) {
          await addProject('Parquet · ' + tname, { engine: 'duckdb', postgis: false });
        } else return;
      }
      try {
        const u8 = new Uint8Array(await f.arrayBuffer());
        await ENG.registerFile(f.name, u8);
        await ENG.exec(`CREATE OR REPLACE TABLE ${q(tname)} AS SELECT * FROM read_parquet('${f.name.replace(/'/g, "''")}');`, false);
        ENG.markDirty(); m.hidden = true; await refreshSchema();
        editors.query.set(`-- Đã nạp file Parquet "${f.name}" trực tiếp qua DuckDB-Wasm!\nSUMMARIZE ${ident(tname)};\nSELECT * FROM ${ident(tname)} LIMIT 100;`);
        await run('Query');
        toast(`Đã nạp Parquet "${f.name}" vào bảng ${tname}`, 'ok');
      } catch (err) { toast('Không đọc được Parquet: ' + err.message, 'bad'); }
      return;
    }
    if (lower.endsWith('.xlsx')) {
      try {
        const rows = await fromXlsx(await f.arrayBuffer());
        if (!rows.length) return toast('Sheet Excel trống', 'bad');
        txt.value = rows.map(r => r.map(v => { const s = String(v ?? ''); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\n');
        delimSel.value = ','; m.hidden = false; rebuild();
        toast(`Đã đọc ${rows.length} dòng từ file Excel "${f.name}"`, 'ok');
      } catch (err) { toast('Lỗi đọc Excel .xlsx: ' + err.message, 'bad'); }
      return;
    }
    if (lower.endsWith('.json')) {
      try {
        const parsed = JSON.parse(await f.text());
        const arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.data) ? parsed.data : null);
        if (!arr || !arr.length || typeof arr[0] !== 'object') return toast('File JSON phải là mảng object [{...}]', 'bad');
        const keys = [...new Set(arr.slice(0, 50).flatMap(o => Object.keys(o || {})))];
        const rows = [keys, ...arr.map(o => keys.map(k => { const v = o[k]; return v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); }))];
        txt.value = rows.map(r => r.map(v => /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v).join(',')).join('\n');
        delimSel.value = ','; hdrChk.checked = true; m.hidden = false; rebuild();
      } catch (err) { toast('File JSON không hợp lệ: ' + err.message, 'bad'); }
      return;
    }
    txt.value = await f.text();
    m.hidden = false;
    rebuild();
  }

  window._loadDroppedFile = loadFileIntoImporter;
  $('#csvPick').onclick = () => fi.click();
  fi.onchange = async e => {
    const f = e.target.files[0]; e.target.value = '';
    if (f) await loadFileIntoImporter(f);
  };
  txt.oninput = rebuild; hdrChk.onchange = rebuild; delimSel.onchange = rebuild;
  okBtn.onclick = async () => {
    if (!_csvState || !wasmReady()) return;
    const tname = cleanColId(tblInp.value.trim() || 'du_lieu_csv', 0);
    const { cols, types, dataRows } = _csvState;
    const ddl = `CREATE TABLE ${q(tname)} (\n${cols.map((c, i) => `  ${q(c)} ${types[i]}`).join(',\n')}\n);`;
    const isNum = t => /int|real|double|numeric|float/i.test(t);
    const toLit = (v, t) => {
      const s = v.trim();
      if (s === '' || s.toUpperCase() === 'NULL') return 'NULL';
      if (isNum(t) && /^-?\d+(?:\.\d+)?$/.test(s)) return s;
      return "'" + v.replace(/'/g, "''") + "'";
    };
    const chunks = [];
    for (let i = 0; i < dataRows.length; i += 200) {
      const vals = dataRows.slice(i, i + 200).map(r => '  (' + cols.map((_, ci) => toLit(r[ci], types[ci])).join(', ') + ')').join(',\n');
      chunks.push(`INSERT INTO ${q(tname)} (${cols.map(q).join(', ')}) VALUES\n${vals};`);
    }
    try {
      await ENG.exec(ddl + '\n' + chunks.join('\n'), true);
      ENG.markDirty();
      m.hidden = true;
      await refreshSchema();
      editors.query.set(`SELECT * FROM ${ident(tname)} LIMIT 100;`);
      await run('Query');
      toast(`Đã nhập ${dataRows.length} dòng vào bảng "${tname}"`, 'ok');
    } catch (e) { toast('Không nhập được CSV: ' + e.message, 'bad'); }
  };
}

function openCsvModal() {
  if (!wasmReady()) return toast('Đang khởi động engine...', 'bad');
  $('#csvPaste').value = '';
  $('#csvTable').value = 'du_lieu_csv';
  $('#csvPreview').innerHTML = '<p class="empty">Chọn hoặc kéo thả file <b>.csv / .tsv / .xlsx / .parquet / .json</b> hoặc dán CSV vào ô trên.</p>';
  $('#csvOk').disabled = true;
  $('#csvModal').hidden = false;
}

function initDragDropImport() {
  let depth = 0;
  document.addEventListener('dragenter', e => {
    if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { depth++; document.body.classList.add('dropping'); }
  });
  document.addEventListener('dragover', e => {
    if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault();
  });
  document.addEventListener('dragleave', () => {
    depth = Math.max(0, depth - 1); if (depth === 0) document.body.classList.remove('dropping');
  });
  document.addEventListener('drop', async e => {
    depth = 0; document.body.classList.remove('dropping');
    const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (!f) return;
    const nm = f.name.toLowerCase();
    if (!/\.(csv|tsv|txt|json|xlsx|parquet|sql|sqlite|db)$/i.test(nm)) return;
    e.preventDefault();
    if (nm.endsWith('.sql')) {
      addTab('L'); editors.script.set(await f.text()); curTab('L').name = f.name.replace(/\.[^.]+$/, '').slice(0, 24);
      renderTabs(); saveTabs(); toast(`Đã mở "${f.name}" vào tab Script mới`, 'ok'); return;
    }
    if (nm.endsWith('.sqlite') || nm.endsWith('.db')) {
      try {
        const bytes = new Uint8Array(await f.arrayBuffer()), t = new SQL.Database(bytes);
        try { t.exec('SELECT name FROM sqlite_master'); } finally { t.close(); }
        await addProject(f.name.replace(/\.[^.]+$/, ''), { bytes });
        toast(`Đã mở SQLite "${f.name}"`, 'ok');
      } catch (err) { toast('Không mở được SQLite: ' + err.message, 'bad'); }
      return;
    }
    const fi = $('#csvFile');
    if (fi && fi.onchange) {
      // Gọi trực tiếp qua custom event nếu dùng modal hoặc fileList
      try {
        if (nm.endsWith('.parquet') && window._loadDroppedFile) await window._loadDroppedFile(f);
        else if (window._loadDroppedFile) await window._loadDroppedFile(f);
      } catch (err) { toast(err.message, 'bad'); }
    }
  });
}
