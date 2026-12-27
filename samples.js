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
  if (key === 'pg_roadmap') {
    const jsonT = kind === 'pg' ? 'JSONB' : 'TEXT';
    const tsT = kind === 'pg' ? 'TIMESTAMPTZ' : kind === 'duckdb' ? 'TIMESTAMP' : 'TEXT';
    const dtT = (kind === 'pg' || kind === 'duckdb' || kind === 'mysql') ? 'DATE' : 'TEXT';
    const numT = kind === 'pg' ? 'NUMERIC(10,2)' : real;
    const ddl = [
      `CREATE TABLE departments (\n  dept_id ${ai},\n  dept_name ${txt} NOT NULL,\n  city ${txt} NOT NULL\n);`,
      `CREATE TABLE employees (\n  emp_id ${ai},\n  full_name ${txt} NOT NULL,\n  dept_id INTEGER REFERENCES departments(dept_id),\n  manager_id INTEGER REFERENCES employees(emp_id),\n  title ${txt} NOT NULL,\n  salary ${numT} NOT NULL,\n  bonus ${numT},\n  hire_date ${dtT} NOT NULL,\n  email ${txt},\n  is_active INTEGER NOT NULL DEFAULT 1\n);`,
      `CREATE TABLE customers (\n  customer_id ${ai},\n  full_name ${txt} NOT NULL,\n  email ${txt} NOT NULL,\n  city ${txt},\n  segment ${txt},\n  referred_by INTEGER REFERENCES customers(customer_id),\n  created_at ${dtT} NOT NULL\n);`,
      `CREATE TABLE products (\n  product_id ${ai},\n  sku ${txt} NOT NULL,\n  product_name ${txt} NOT NULL,\n  category ${txt} NOT NULL,\n  unit_price ${numT} NOT NULL,\n  cost ${numT} NOT NULL,\n  is_active INTEGER NOT NULL DEFAULT 1\n);`,
      `CREATE TABLE orders (\n  order_id ${ai},\n  customer_id INTEGER NOT NULL REFERENCES customers(customer_id),\n  sales_emp_id INTEGER REFERENCES employees(emp_id),\n  order_date ${dtT} NOT NULL,\n  status ${txt} NOT NULL,\n  channel ${txt} NOT NULL,\n  coupon_code ${txt},\n  discount_pct ${numT},\n  is_test INTEGER NOT NULL DEFAULT 0,\n  updated_at ${tsT} NOT NULL\n);`,
      `CREATE TABLE order_items (\n  order_id INTEGER NOT NULL REFERENCES orders(order_id),\n  product_id INTEGER NOT NULL REFERENCES products(product_id),\n  qty INTEGER NOT NULL,\n  unit_price ${numT} NOT NULL,\n  PRIMARY KEY (order_id, product_id)\n);`,
      `CREATE TABLE app_events (\n  event_id ${ai},\n  customer_id INTEGER REFERENCES customers(customer_id),\n  session_id ${txt} NOT NULL,\n  event_name ${txt} NOT NULL,\n  event_time ${tsT} NOT NULL,\n  payload ${jsonT}\n);`,
      `CREATE TABLE raw_orders_dirty (\n  raw_id ${ai},\n  order_ref ${txt} NOT NULL,\n  customer_email ${txt},\n  raw_amount ${numT},\n  raw_status ${txt},\n  ingested_at ${tsT} NOT NULL\n);`,
      `CREATE TABLE etl_watermark (\n  job_name ${txt} PRIMARY KEY,\n  last_ts ${tsT} NOT NULL\n);`,
      `CREATE TABLE cdc_events (\n  lsn INTEGER PRIMARY KEY,\n  op ${txt} NOT NULL,\n  customer_id INTEGER NOT NULL,\n  full_name ${txt} NOT NULL,\n  segment ${txt},\n  changed_at ${tsT} NOT NULL\n);`,
      `CREATE TABLE dim_customer_scd (\n  scd_id ${ai},\n  customer_id INTEGER NOT NULL,\n  segment ${txt} NOT NULL,\n  valid_from ${dtT} NOT NULL,\n  valid_to ${dtT} NOT NULL,\n  is_current INTEGER NOT NULL\n);`,
      `CREATE TABLE fact_orders (\n  order_id INTEGER PRIMARY KEY,\n  customer_id INTEGER NOT NULL,\n  order_date ${dtT} NOT NULL,\n  net_revenue ${numT} NOT NULL\n);`,
      `INSERT INTO departments (dept_id, dept_name, city) VALUES\n  (1, 'Kỹ thuật', 'TP.HCM'),\n  (2, 'Kinh doanh', 'TP.HCM'),\n  (3, 'Dữ liệu', 'Hà Nội'),\n  (4, 'Nhân sự', 'Hà Nội'),\n  (5, 'Pháp chế', 'Đà Nẵng');`,
      `INSERT INTO employees (emp_id, full_name, dept_id, manager_id, title, salary, bonus, hire_date, email, is_active) VALUES\n  (1, 'Nguyễn Quang Minh', 2, NULL, 'CEO', 6000, 1500, '2021-01-10', 'minh.nguyen@sqlab.vn', 1),\n  (2, 'Trần Đức Huy', 1, 1, 'VP Engineering', 4500, 900, '2021-06-01', 'huy.tran@sqlab.vn', 1),\n  (3, 'Lê Thu Trang', 3, 1, 'Head of Data', 4200, 800, '2022-01-15', 'trang.le@sqlab.vn', 1),\n  (4, 'Phạm Hoàng Long', 2, 1, 'Sales Manager', 3800, 1200, '2021-09-20', 'long.pham@sqlab.vn', 1),\n  (5, 'Hoàng Minh Anh', 1, 2, 'Backend Dev', 2600, NULL, '2023-03-10', '  Anh.Hoang@SQLab.vn ', 1),\n  (6, 'Vũ Quốc Bảo', 1, 2, 'Backend Dev', 2600, 400, '2023-07-01', 'bao.vu@sqlab.vn', 1),\n  (7, 'Đặng Thu Hà', 3, 3, 'Data Engineer', 3000, 500, '2023-02-01', 'ha.dang@sqlab.vn', 1),\n  (8, 'Bùi Tuấn Kiệt', 3, 3, 'Data Analyst', 2200, NULL, '2024-01-12', 'kiet.bui@sqlab.vn', 1),\n  (9, 'Ngô Ngọc Lan', 3, 7, 'Junior DE', 1500, 200, '2025-02-01', NULL, 1),\n  (10, 'Đỗ Gia Huy', 2, 4, 'Account Exec', 2000, 600, '2024-04-05', 'huy.do@sqlab.vn', 1),\n  (11, 'Phan Thảo Vy', 4, 1, 'HR Lead', 2400, NULL, '2022-11-11', 'vy.phan@sqlab.vn', 1),\n  (12, 'Lý Quốc Đức', 2, 4, 'Sales Exec', 1800, 100, '2022-05-01', 'duc.ly@sqlab.vn', 0);`,
      `INSERT INTO customers (customer_id, full_name, email, city, segment, referred_by, created_at) VALUES\n  (1, 'Minh An', '  An.Nguyen@Gmail.COM ', 'TP.HCM', 'Enterprise', NULL, '2025-10-01'),\n  (2, 'Thu Trang', 'trang.tran@corp.vn', 'Hà Nội', 'VIP', 1, '2025-11-05'),\n  (3, 'Quốc Huy', 'huy.le@yahoo.com', 'TP.HCM', 'Standard', 1, '2025-11-20'),\n  (4, 'Ngọc Ánh', 'anh.pham@gmail.com', 'Đà Nẵng', NULL, 2, '2025-12-01'),\n  (5, 'Hoàng Nam', 'nam.vo@outlook.com', NULL, 'VIP', NULL, '2025-12-15'),\n  (6, 'Khánh Linh', 'linh.dang@corp.vn', 'TP.HCM', 'Enterprise', 1, '2026-01-03'),\n  (7, 'Tuấn Anh', 'anh.bui@gmail.com', 'Cần Thơ', 'Standard', 3, '2026-01-18'),\n  (8, 'Gia Bảo', 'bao.ngo@gmail.com', 'Hà Nội', 'Standard', NULL, '2026-02-02'),\n  (9, 'Phương Mai', 'mai.do@yahoo.com', 'TP.HCM', NULL, 6, '2026-02-14'),\n  (10, 'Đức Thịnh', 'thinh.ly@corp.vn', 'Hà Nội', 'VIP', 2, '2026-02-20');`,
      `INSERT INTO products (product_id, sku, product_name, category, unit_price, cost, is_active) VALUES\n  (101, 'LAP-01', 'Laptop Pro 14', 'Laptop', 2400, 1800, 1),\n  (102, 'LAP-02', 'Laptop Air 13', 'Laptop', 1600, 1150, 1),\n  (103, 'MON-01', 'Màn hình 27 4K', 'Màn hình', 650, 420, 1),\n  (104, 'MON-02', 'Màn hình 24 FHD', 'Màn hình', 280, 180, 1),\n  (105, 'ACC-01', 'Bàn phím cơ', 'Phụ kiện', 120, 65, 1),\n  (106, 'ACC-02', 'Chuột không dây', 'Phụ kiện', 60, 30, 1),\n  (107, 'AUD-01', 'Tai nghe ANC', 'Âm thanh', 320, 190, 1),\n  (108, 'SW-01', 'Gói BI Pro', 'Phần mềm', 500, 50, 1),\n  (109, 'ACC-03', 'Hub USB-C', 'Phụ kiện', 85, 45, 1),\n  (110, 'AUD-02', 'Loa Gen1', 'Âm thanh', 150, 110, 0);`,
      `INSERT INTO orders (order_id, customer_id, sales_emp_id, order_date, status, channel, coupon_code, discount_pct, is_test, updated_at) VALUES\n  (1001, 1, 4, '2026-01-05', 'COMPLETED', 'Direct', 'VIP10', 10, 0, '2026-01-05 09:00:00+00'),\n  (1002, 2, 10, '2026-01-06', 'COMPLETED', 'Partner', NULL, NULL, 0, '2026-01-06 10:15:00+00'),\n  (1003, 3, 10, '2026-01-12', 'COMPLETED', 'Web', 'SALE5', 5, 0, '2026-01-12 03:30:00+00'),\n  (1004, 4, 12, '2026-01-15', 'CANCELLED', 'Web', NULL, NULL, 0, '2026-01-15 11:00:00+00'),\n  (1005, 1, 4, '2026-01-20', 'COMPLETED', 'Direct', NULL, 0, 0, '2026-01-20 08:45:00+00'),\n  (1006, 5, 10, '2026-02-02', 'COMPLETED', 'Ads', 'NEW10', 10, 0, '2026-02-02 14:20:00+00'),\n  (1007, 6, 4, '2026-02-03', 'COMPLETED', 'Direct', 'VIP15', 15, 0, '2026-02-03 07:10:00+00'),\n  (1008, 2, 10, '2026-02-04', 'COMPLETED', 'Partner', NULL, NULL, 0, '2026-02-04 09:50:00+00'),\n  (1009, 7, 12, '2026-02-10', 'COMPLETED', 'Ads', NULL, 0, 0, '2026-02-10 18:05:00+00'),\n  (1010, 1, 4, '2026-02-14', 'COMPLETED', 'Direct', 'VIP10', 10, 0, '2026-02-14 12:00:00+00'),\n  (1011, 3, 10, '2026-02-18', 'CANCELLED', 'Web', NULL, NULL, 0, '2026-02-18 04:00:00+00'),\n  (1012, 1, 4, '2026-02-20', 'COMPLETED', 'Web', NULL, NULL, 1, '2026-02-20 06:00:00+00'),\n  (1013, 6, 4, '2026-03-01', 'COMPLETED', 'Direct', 'VIP15', 15, 0, '2026-03-01 09:00:00+00'),\n  (1014, 10, 10, '2026-03-02', 'PENDING', 'Partner', NULL, NULL, 0, '2026-03-02 10:30:00+00'),\n  (1015, 6, 4, '2026-03-02', 'COMPLETED', 'Direct', NULL, 0, 0, '2026-03-02 15:40:00+00'),\n  (1016, 5, 10, '2026-03-03', 'CANCELLED', 'Ads', 'SALE5', 5, 0, '2026-03-03 17:15:00+00'),\n  (1017, 2, NULL, '2026-03-05', 'COMPLETED', 'Web', NULL, 0, 0, '2026-03-05 22:00:00+00'),\n  (1018, 4, 10, '2026-03-10', 'PENDING', 'Web', 'NEW10', 10, 0, '2026-03-10 08:00:00+00');`,
      `INSERT INTO order_items (order_id, product_id, qty, unit_price) VALUES\n  (1001, 101, 1, 2400), (1001, 105, 2, 120),\n  (1002, 103, 1, 650), (1002, 106, 2, 60),\n  (1003, 104, 1, 280), (1003, 106, 1, 60),\n  (1004, 102, 1, 1600),\n  (1005, 108, 2, 500),\n  (1006, 102, 1, 1600), (1006, 107, 1, 320),\n  (1007, 101, 2, 2400), (1007, 103, 2, 650), (1007, 105, 2, 120),\n  (1008, 107, 1, 320),\n  (1009, 105, 1, 120), (1009, 106, 2, 60),\n  (1010, 103, 1, 650), (1010, 108, 1, 500),\n  (1011, 104, 2, 280),\n  (1012, 106, 1, 60),\n  (1013, 101, 1, 2400),\n  (1014, 102, 1, 1600),\n  (1015, 108, 1, 500), (1015, 105, 1, 120),\n  (1016, 107, 2, 320),\n  (1017, 103, 1, 650), (1017, 107, 1, 320),\n  (1018, 104, 1, 280);`,
      `INSERT INTO app_events (event_id, customer_id, session_id, event_name, event_time, payload) VALUES\n  (1, 1, 's01', 'view_item', '2026-01-05 08:50:00+00', '{"utm_source":"google","device":"desktop","product_id":101}'),\n  (2, 1, 's01', 'add_to_cart', '2026-01-05 08:55:00+00', '{"utm_source":"google","device":"desktop","product_id":101}'),\n  (3, 1, 's01', 'purchase', '2026-01-05 09:00:00+00', '{"utm_source":"google","device":"desktop","order_id":1001}'),\n  (4, 1, 's01', 'purchase', '2026-01-05 09:00:04+00', '{"utm_source":"google","device":"desktop","order_id":1001,"retry":true}'),\n  (5, 2, 's02', 'view_item', '2026-01-06 10:00:00+00', '{"utm_source":"partner","device":"desktop","product_id":103}'),\n  (6, 2, 's02', 'purchase', '2026-01-06 10:15:00+00', '{"utm_source":"partner","device":"desktop","order_id":1002}'),\n  (7, 3, 's03', 'view_item', '2026-01-12 03:20:00+00', '{"utm_source":"direct","device":"mobile","product_id":104}'),\n  (8, 3, 's03', 'add_to_cart', '2026-01-12 03:25:00+00', '{"utm_source":"direct","device":"mobile","product_id":104}'),\n  (9, 3, 's03', 'purchase', '2026-01-12 03:30:00+00', '{"utm_source":"direct","device":"mobile","order_id":1003}'),\n  (10, 5, 's04', 'view_item', '2026-02-02 14:00:00+00', '{"utm_source":"facebook","device":"mobile","product_id":102}'),\n  (11, 5, 's04', 'view_item', '2026-02-02 14:45:00+00', '{"utm_source":"facebook","device":"mobile","product_id":107}'),\n  (12, 6, 's05', 'view_item', '2026-03-01 08:40:00+00', '{"utm_source":"direct","device":"desktop","product_id":101}'),\n  (13, 6, 's05', 'purchase', '2026-03-01 09:00:00+00', '{"utm_source":"direct","device":"desktop","order_id":1013}'),\n  (14, 8, 's06', 'view_item', '2026-02-15 05:00:00+00', '{"utm_source":"google","device":"mobile","product_id":105}');`,
      `INSERT INTO raw_orders_dirty (raw_id, order_ref, customer_email, raw_amount, raw_status, ingested_at) VALUES\n  (1, 'ORD-1001', '  An.Nguyen@Gmail.COM ', 2640, 'completed ', '2026-01-05 09:01:00+00'),\n  (2, 'ORD-1001', 'an.nguyen@gmail.com', 2640, 'COMPLETED', '2026-01-05 09:05:00+00'),\n  (3, 'ORD-1002', 'trang.tran@corp.vn', 770, 'COMPLETED', '2026-01-06 10:20:00+00'),\n  (4, 'ORD-9001', 'bad-email', -100, 'PENDING', '2026-01-07 01:00:00+00'),\n  (5, 'ORD-9002', NULL, 500, 'completed', '2026-01-08 02:00:00+00'),\n  (6, 'ORD-9003', 'linh.dang@corp.vn', NULL, ' cancelled ', '2026-01-09 03:00:00+00'),\n  (7, 'ORD-1003', 'huy.le@yahoo.com', 340, 'completed', '2026-01-12 03:35:00+00'),\n  (8, 'ORD-1003', 'HUY.LE@YAHOO.COM', 340, 'COMPLETED', '2026-01-12 03:40:00+00');`,
      `INSERT INTO etl_watermark (job_name, last_ts) VALUES ('orders_inc', '2026-02-01 00:00:00+00');`,
      `INSERT INTO cdc_events (lsn, op, customer_id, full_name, segment, changed_at) VALUES\n  (101, 'U', 3, 'Quốc Huy', 'VIP', '2026-03-01 08:00:00+00'),\n  (102, 'U', 3, 'Quốc Huy', 'Enterprise', '2026-03-01 09:00:00+00'),\n  (103, 'D', 8, 'Gia Bảo', 'Standard', '2026-03-02 07:00:00+00'),\n  (104, 'I', 11, 'Hải Đăng', 'VIP', '2026-03-02 10:00:00+00');`,
      `INSERT INTO dim_customer_scd (scd_id, customer_id, segment, valid_from, valid_to, is_current) VALUES\n  (1, 1, 'VIP', '2025-10-01', '2026-01-31', 0),\n  (2, 1, 'Enterprise', '2026-02-01', '9999-12-31', 1),\n  (3, 2, 'Standard', '2025-11-05', '2026-01-15', 0),\n  (4, 2, 'VIP', '2026-01-16', '9999-12-31', 1),\n  (5, 3, 'Standard', '2025-11-20', '9999-12-31', 1),\n  (6, 5, 'VIP', '2025-12-15', '9999-12-31', 1),\n  (7, 6, 'Enterprise', '2026-01-03', '9999-12-31', 1);`,
      `INSERT INTO fact_orders (order_id, customer_id, order_date, net_revenue) VALUES\n  (1001, 1, '2026-01-05', 2376),\n  (1002, 2, '2026-01-06', 770),\n  (1003, 3, '2026-01-12', 323);`
    ].join('\n\n');
    const query = `-- Bộ dữ liệu chuẩn Roadmap 11 Level (pg_roadmap): 12 bảng giàu edge-case\nSELECT table_name, (xpath('/row/cnt/text()', query_to_xml(format('SELECT count(*) AS cnt FROM %I.%I', table_schema, table_name), false, true, '')))[1]::text::int AS row_count\nFROM information_schema.tables\nWHERE table_schema = 'public'\nORDER BY table_name;`;
    return { name: 'PG Roadmap 11 Level (12 bảng chuẩn)', ddl, query };
  }
  if (key === 'gis_logistics') {
    if (!gis) return null;
    const ddl = [
      `CREATE TABLE kho_hang (\n  id SERIAL PRIMARY KEY,\n  ten TEXT NOT NULL,\n  loai TEXT,\n  geom geometry(Point, 4326) NOT NULL\n);`,
      `CREATE TABLE vung_giao (\n  id SERIAL PRIMARY KEY,\n  ten TEXT NOT NULL,\n  loai TEXT NOT NULL,\n  phu_phi INT DEFAULT 0,\n  geom geometry(Polygon, 4326) NOT NULL\n);`,
      `CREATE TABLE tuyen_duong (\n  id SERIAL PRIMARY KEY,\n  ten TEXT NOT NULL,\n  loai TEXT,\n  geom geometry(LineString, 4326) NOT NULL\n);`,
      `CREATE TABLE diem_giao (\n  order_id SERIAL PRIMARY KEY,\n  khach_hang TEXT NOT NULL,\n  cod_amount INT NOT NULL,\n  status TEXT NOT NULL,\n  created_at TIMESTAMPTZ NOT NULL,\n  geom geometry(Point, 4326) NOT NULL\n);`,
      `CREATE TABLE gps_shipper (\n  ping_id INT PRIMARY KEY,\n  shipper_id INT NOT NULL,\n  recorded_at TIMESTAMPTZ NOT NULL,\n  geom geometry(Point, 4326) NOT NULL\n);`,
      `INSERT INTO kho_hang (ten, loai, geom) VALUES\n  ('Hub Quận 1', 'Trung tâm', ST_SetSRID(ST_MakePoint(106.7009, 10.7769), 4326)),\n  ('Hub Bình Thạnh', 'Vệ tinh', ST_SetSRID(ST_MakePoint(106.7120, 10.8012), 4326)),\n  ('Hub Quận 3', 'Vệ tinh', ST_SetSRID(ST_MakePoint(106.6835, 10.7810), 4326));`,
      `INSERT INTO vung_giao (ten, loai, phu_phi, geom) VALUES\n  ('Vùng Q1 Lõi', 'standard', 0, ST_GeomFromText('POLYGON((106.688 10.764,106.709 10.764,106.709 10.787,106.688 10.787,106.688 10.764))', 4326)),\n  ('Vùng Q3 - Bình Thạnh', 'standard', 5000, ST_GeomFromText('POLYGON((106.675 10.774,106.718 10.774,106.718 10.808,106.675 10.808,106.675 10.774))', 4326)),\n  ('Vùng Cấm Chợ Lớn (demo)', 'restricted', 0, ST_GeomFromText('POLYGON((106.670 10.755,106.686 10.755,106.686 10.769,106.670 10.769,106.670 10.755))', 4326)),\n  ('Vùng Lỗi Self-Intersect', 'invalid_demo', 0, ST_GeomFromText('POLYGON((106.712 10.765,106.724 10.777,106.712 10.777,106.724 10.765,106.712 10.765))', 4326));`,
      `INSERT INTO tuyen_duong (ten, loai, geom) VALUES\n  ('Tuyến Q1 → Bình Thạnh', 'trục chính', ST_GeomFromText('LINESTRING(106.7009 10.7769, 106.7050 10.7850, 106.7100 10.7930, 106.7120 10.8012)', 4326)),\n  ('Tuyến Q3 → Q1', 'trục chính', ST_GeomFromText('LINESTRING(106.6835 10.7810, 106.6920 10.7785, 106.7009 10.7769)', 4326)),\n  ('Tuyến Vành Đai Đêm', 'phụ', ST_GeomFromText('LINESTRING(106.6780 10.7620, 106.6950 10.7660, 106.7110 10.7730)', 4326));`,
      `INSERT INTO diem_giao (khach_hang, cod_amount, status, created_at, geom) VALUES\n  ('Minh An', 250000, 'DELIVERED', '2026-03-01 08:15+07', ST_SetSRID(ST_MakePoint(106.6980, 10.7725), 4326)),\n  ('Thu Hà', 420000, 'DELIVERED', '2026-03-01 09:05+07', ST_SetSRID(ST_MakePoint(106.6953, 10.7770), 4326)),\n  ('Quốc Bảo', 180000, 'DELIVERED', '2026-03-01 09:40+07', ST_SetSRID(ST_MakePoint(106.6990, 10.7798), 4326)),\n  ('Linh Chi', 950000, 'PENDING', '2026-03-01 10:10+07', ST_SetSRID(ST_MakePoint(106.7085, 10.7950), 4326)),\n  ('Hoàng Nam', 310000, 'DELIVERED', '2026-03-01 10:35+07', ST_SetSRID(ST_MakePoint(106.6880, 10.7750), 4326)),\n  ('Ngọc Lan', 150000, 'FAILED', '2026-03-01 11:00+07', ST_SetSRID(ST_MakePoint(106.6780, 10.7610), 4326)),\n  ('Gia Huy', 640000, 'DELIVERED', '2026-03-01 11:25+07', ST_SetSRID(ST_MakePoint(106.7030, 10.7820), 4326)),\n  ('Đức Anh', 520000, 'DELIVERED', '2026-03-01 13:15+07', ST_SetSRID(ST_MakePoint(106.7160, 10.7990), 4326)),\n  ('Khánh Vy', 280000, 'PENDING', '2026-03-01 13:45+07', ST_SetSRID(ST_MakePoint(106.6805, 10.7880), 4326)),\n  ('Tuấn Kiệt', 710000, 'DELIVERED', '2026-03-01 14:20+07', ST_SetSRID(ST_MakePoint(106.7290, 10.7840), 4326)),\n  ('Phương Thảo', 190000, 'DELIVERED', '2026-03-01 15:00+07', ST_SetSRID(ST_MakePoint(106.7060, 10.7710), 4326)),\n  ('Anh Khoa', 330000, 'DELIVERED', '2026-03-01 15:30+07', ST_SetSRID(ST_MakePoint(106.6959, 10.7827), 4326));`,
      `INSERT INTO gps_shipper (ping_id, shipper_id, recorded_at, geom)\nSELECT i, 1 + (i % 15),\n  TIMESTAMPTZ '2026-03-01 08:00:00+07' + ((i * 17) || ' seconds')::interval,\n  ST_SetSRID(ST_MakePoint(106.665 + ((i * 37) % 1000) * 0.00007, 10.748 + ((i * 73) % 1000) * 0.000065), 4326)\nFROM generate_series(1, 2000) AS i;`,
      `CREATE INDEX idx_kho_geom ON kho_hang USING gist (geom);\nCREATE INDEX idx_vung_geom ON vung_giao USING gist (geom);\nCREATE INDEX idx_diem_geom ON diem_giao USING gist (geom);\nCREATE INDEX idx_gps_geom ON gps_shipper USING gist (geom);\nCREATE INDEX idx_gps_geog ON gps_shipper USING gist ((geom::geography));\nANALYZE kho_hang; ANALYZE vung_giao; ANALYZE tuyen_duong; ANALYZE diem_giao; ANALYZE gps_shipper;`
    ].join('\n\n');
    const query = `-- PostGIS Thực chiến: Điểm giao, Vùng giao (có cả 1 polygon lỗi self-intersect!), Tuyến đường & 2.000 GPS ping\nSELECT v.ten, v.loai, ST_IsValid(v.geom) AS hop_le, ST_IsValidReason(v.geom) AS ly_do, v.geom AS vung\nFROM vung_giao v;\n\n-- Mở tab "Bản đồ" để xem tuyến + điểm + vùng đệm 400m quanh các Hub:\nSELECT d.order_id, d.khach_hang, d.cod_amount, d.status,\n  d.geom AS diem_giao,\n  k.geom AS hub,\n  ST_Buffer(k.geom::geography, 450)::geometry AS pham_vi_450m\nFROM diem_giao d\nJOIN kho_hang k ON k.id = 1;`;
    return { name: 'Logistics TP.HCM (PostGIS Thực chiến)', ddl, query };
  }
  if (key === 'gis_roadmap') {
    if (!gis) return null;
    const ddl = [
      `CREATE TABLE wards (\n  ward_id INT PRIMARY KEY,\n  ward_name TEXT NOT NULL,\n  district TEXT NOT NULL,\n  population INT NOT NULL,\n  geom geometry(Polygon, 4326) NOT NULL\n);`,
      `CREATE TABLE roads (\n  road_id INT PRIMARY KEY,\n  road_name TEXT NOT NULL,\n  road_type TEXT NOT NULL,\n  lanes INT NOT NULL,\n  is_oneway INT NOT NULL DEFAULT 0,\n  geom geometry(LineString, 4326) NOT NULL\n);`,
      `CREATE TABLE facilities (\n  fac_id INT PRIMARY KEY,\n  fac_name TEXT NOT NULL,\n  category TEXT NOT NULL,\n  is_active INT NOT NULL DEFAULT 1,\n  geom geometry(Point, 4326)\n);`,
      `CREATE TABLE flood_zones (\n  zone_id INT PRIMARY KEY,\n  zone_name TEXT NOT NULL,\n  severity TEXT NOT NULL,\n  depth_cm INT NOT NULL,\n  geom geometry(Polygon, 4326) NOT NULL\n);`,
      `CREATE TABLE delivery_pings (\n  ping_id INT PRIMARY KEY,\n  shipper_id INT NOT NULL,\n  recorded_at TIMESTAMPTZ NOT NULL,\n  geom geometry(Point, 4326) NOT NULL\n);`,
      `CREATE TABLE raw_poi_dirty (\n  raw_id INT PRIMARY KEY,\n  poi_name TEXT NOT NULL,\n  category TEXT,\n  raw_wkt TEXT,\n  src_srid INT,\n  ingested_at TIMESTAMPTZ NOT NULL\n);`,
      `CREATE TABLE gis_watermark (\n  job_name TEXT PRIMARY KEY,\n  last_ts TIMESTAMPTZ NOT NULL\n);`,
      `INSERT INTO wards (ward_id, ward_name, district, population, geom) VALUES\n  (1, 'Phường Bến Nghé', 'Quận 1', 21500, ST_GeomFromText('POLYGON((106.690 10.768, 106.706 10.768, 106.706 10.782, 106.690 10.782, 106.690 10.768))', 4326)),\n  (2, 'Phường Đa Kao', 'Quận 1', 18200, ST_GeomFromText('POLYGON((106.690 10.782, 106.706 10.782, 106.706 10.796, 106.690 10.796, 106.690 10.782))', 4326)),\n  (3, 'Phường Võ Thị Sáu', 'Quận 3', 32400, ST_GeomFromText('POLYGON((106.678 10.778, 106.694 10.778, 106.694 10.794, 106.678 10.794, 106.678 10.778))', 4326)),\n  (4, 'Phường Bình Thạnh Tây', 'Bình Thạnh', 27800, ST_GeomFromText('POLYGON((106.708 10.784, 106.724 10.784, 106.724 10.802, 106.708 10.802, 106.708 10.784))', 4326)),\n  (5, 'Phường Chợ Lớn Demo', 'Quận 5', 29100, ST_GeomFromText('POLYGON((106.666 10.752, 106.682 10.752, 106.682 10.766, 106.666 10.766, 106.666 10.752))', 4326)),\n  (6, 'Vùng Lỗi Self-Intersect', 'Demo', 0, ST_GeomFromText('POLYGON((106.712 10.764, 106.724 10.776, 106.712 10.776, 106.724 10.764, 106.712 10.764))', 4326));`,
      `INSERT INTO roads (road_id, road_name, road_type, lanes, is_oneway, geom) VALUES\n  (1, 'Nguyễn Huệ', 'pedestrian', 2, 0, ST_GeomFromText('LINESTRING(106.7010 10.7715, 106.7035 10.7745, 106.7048 10.7765)', 4326)),\n  (2, 'Lê Duẩn', 'arterial', 4, 0, ST_GeomFromText('LINESTRING(106.6950 10.7785, 106.6990 10.7810, 106.7040 10.7845)', 4326)),\n  (3, 'Hai Bà Trưng', 'arterial', 4, 1, ST_GeomFromText('LINESTAMPTZ', 4326)),\n  (4, 'Điện Biên Phủ', 'arterial', 6, 0, ST_GeomFromText('LINESTRING(106.6810 10.7840, 106.6960 10.7905, 106.7150 10.7975)', 4326)),\n  (5, 'Võ Văn Kiệt', 'highway', 6, 0, ST_GeomFromText('LINESTRING(106.6800 10.7690, 106.6950 10.7695, 106.7055 10.7705)', 4326)),\n  (6, 'Hẻm Cụt Dangle', 'local', 1, 0, ST_GeomFromText('LINESTRING(106.6700 10.7580, 106.6745 10.7595)', 4326)),\n  (7, 'Cầu Ba Son Demo', 'bridge', 4, 1, ST_GeomFromText('LINESTRING(106.7045 10.7800, 106.7115 10.7815)', 4326));`.replace("ST_GeomFromText('LINESTAMPTZ', 4326)", "ST_GeomFromText('LINESTRING(106.7030 10.7740, 106.6980 10.7825, 106.6905 10.7905)', 4326)"),
      `INSERT INTO facilities (fac_id, fac_name, category, is_active, geom) VALUES\n  (1, 'BV Nhi Đồng 2', 'hospital', 1, ST_SetSRID(ST_MakePoint(106.7015, 10.7803), 4326)),\n  (2, 'BV Nhân Dân Gia Định', 'hospital', 1, ST_SetSRID(ST_MakePoint(106.7105, 10.8005), 4326)),\n  (3, 'THPT Lê Quý Đôn', 'school', 1, ST_SetSRID(ST_MakePoint(106.6955, 10.7785), 4326)),\n  (4, 'Chợ Bến Thành', 'market', 1, ST_SetSRID(ST_MakePoint(106.6980, 10.7725), 4326)),\n  (5, 'Nhà thờ Đức Bà', 'landmark', 1, ST_SetSRID(ST_MakePoint(106.6990, 10.7798), 4326)),\n  (6, 'Hồ Con Rùa', 'landmark', 1, ST_SetSRID(ST_MakePoint(106.6920, 10.7827), 4326)),\n  (7, 'Siêu thị Đa Kao', 'store', 1, ST_SetSRID(ST_MakePoint(106.6985, 10.7890), 4326)),\n  (8, 'Nhà thuốc Q3', 'pharmacy', 1, ST_SetSRID(ST_MakePoint(106.6850, 10.7855), 4326)),\n  (9, 'BV Tai Mũi Họng', 'hospital', 1, ST_SetSRID(ST_MakePoint(106.6835, 10.7820), 4326)),\n  (10, 'THCS Bình Thạnh', 'school', 1, ST_SetSRID(ST_MakePoint(106.7160, 10.7930), 4326)),\n  (11, 'Cửa hàng Biên Giới', 'store', 1, ST_SetSRID(ST_MakePoint(106.6980, 10.7820), 4326)),\n  (12, 'Điểm Chưa Có GPS', 'store', 1, NULL),\n  (13, 'Điểm Rỗng Demo', 'store', 0, ST_GeomFromText('POINT EMPTY', 4326)),\n  (14, 'Điểm Trùng Gia Định', 'hospital', 1, ST_SetSRID(ST_MakePoint(106.7105, 10.8005), 4326)),\n  (15, 'Kho Chợ Lớn', 'warehouse', 1, ST_SetSRID(ST_MakePoint(106.6740, 10.7590), 4326));`,
      `INSERT INTO flood_zones (zone_id, zone_name, severity, depth_cm, geom) VALUES\n  (1, 'Vùng Ngập Nguyễn Huệ', 'medium', 25, ST_GeomFromText('POLYGON((106.699 10.770, 106.705 10.770, 106.705 10.776, 106.699 10.776, 106.699 10.770))', 4326)),\n  (2, 'Vùng Ngập Đa Kao Bắc', 'high', 45, ST_GeomFromText('POLYGON((106.696 10.787, 106.704 10.787, 106.704 10.794, 106.696 10.794, 106.696 10.787))', 4326)),\n  (3, 'Vùng Ngập Bình Thạnh', 'high', 50, ST_GeomFromText('POLYGON((106.712 10.790, 106.722 10.790, 106.722 10.799, 106.712 10.799, 106.712 10.790))', 4326));`,
      `INSERT INTO delivery_pings (ping_id, shipper_id, recorded_at, geom)\nSELECT i, 1 + (i % 20),\n  TIMESTAMPTZ '2026-03-01 07:00:00+00' + ((i * 15) || ' seconds')::interval,\n  ST_SetSRID(ST_MakePoint(106.665 + ((i * 37) % 1000) * 0.000065, 10.750 + ((i * 73) % 1000) * 0.000055), 4326)\nFROM generate_series(1, 3000) AS i;`,
      `INSERT INTO raw_poi_dirty (raw_id, poi_name, category, raw_wkt, src_srid, ingested_at) VALUES\n  (1, '  Quán Cà Phê Q1 ', ' cafe ', 'POINT(106.7005 10.7755)', 4326, '2026-01-10 08:00:00+00'),\n  (2, 'Quán Cà Phê Q1', 'CAFE', 'POINT(106.7005 10.7755)', 4326, '2026-01-10 08:05:00+00'),\n  (3, 'Điểm Đảo LatLon Lỗi', 'store', 'POINT(10.7769 106.7009)', 4326, '2026-01-12 09:00:00+00'),\n  (4, 'Điểm Thiếu SRID', 'store', 'POINT(106.6970 10.7810)', NULL, '2026-02-05 10:00:00+00'),\n  (5, 'Điểm NULL WKT', 'pharmacy', NULL, 4326, '2026-02-06 11:00:00+00'),\n  (6, 'Điểm Empty Demo', 'store', 'POINT EMPTY', 4326, '2026-02-07 12:00:00+00'),\n  (7, 'Polygon Tự Cắt', 'zone', 'POLYGON((106.70 10.77, 106.71 10.78, 106.70 10.78, 106.71 10.77, 106.70 10.77))', 4326, '2026-02-10 14:00:00+00'),\n  (8, 'Nhà Sách Nguyễn Huệ', 'BOOKSTORE', 'POINT(106.7022 10.7740)', 4326, '2026-03-01 07:30:00+00');`,
      `INSERT INTO gis_watermark (job_name, last_ts) VALUES ('poi_inc', '2026-02-01 00:00:00+00');`,
      `CREATE INDEX idx_wards_geom ON wards USING gist (geom);\nCREATE INDEX idx_roads_geom ON roads USING gist (geom);\nCREATE INDEX idx_fac_geom ON facilities USING gist (geom);\nCREATE INDEX idx_flood_geom ON flood_zones USING gist (geom);\nANALYZE wards; ANALYZE roads; ANALYZE facilities; ANALYZE flood_zones; ANALYZE delivery_pings; ANALYZE raw_poi_dirty;`
    ].join('\n\n');
    const query = `-- Bộ dữ liệu chuẩn PostGIS Roadmap 11 Level (7 bảng, TP.HCM EPSG:4326)\nSELECT ward_id, ward_name, ST_IsValid(geom) AS is_valid, geom FROM wards;`;
    return { name: 'GIS Roadmap 11 Level (7 bảng PostGIS chuẩn)', ddl, query };
  }
  return null;
}

async function loadSampleDataset(key) {
  if (!wasmReady()) return toast('Đang khởi động engine, chờ chút...', 'bad');
  if ((key === 'hcm_gis' || key === 'gis_logistics' || key === 'gis_roadmap') && !ENG.gis) {
    if (!(await askConfirm('Bộ dữ liệu bản đồ cần database loại PostgreSQL + PostGIS. Tạo database PostGIS mới và nạp dữ liệu ngay?', { title: 'Cần PostGIS', okText: 'Tạo & Nạp' }))) return;
    await addProject(key === 'gis_logistics' ? 'Logistics TP.HCM (PostGIS)' : 'Bản đồ TP.HCM (PostGIS)', { engine: 'pg', postgis: true });
  }
  if (key === 'pg_roadmap' && ENG.kind !== 'pg') {
    if (!(await askConfirm('Bộ dữ liệu Roadmap 11 Level được tối ưu cho PostgreSQL. Tạo database PostgreSQL mới và nạp ngay?', { title: 'Cần PostgreSQL', okText: 'Tạo PG & Nạp' }))) return;
    await addProject('PG Roadmap 11 Level', { engine: 'pg', postgis: false });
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
    if (lower.endsWith('.json') || lower.endsWith('.geojson')) {
      try {
        const parsed = JSON.parse(await f.text());
        if (lower.endsWith('.geojson') || (parsed && parsed.type === 'FeatureCollection' && Array.isArray(parsed.features))) {
          if (!wasmReady()) return toast('Engine chưa sẵn sàng', 'bad');
          if (!ENG.gis) {
            if (await askConfirm('File GeoJSON cần database PostgreSQL + PostGIS để lưu cột geometry & vẽ bản đồ. Tạo database PostGIS mới ngay?', { title: 'Nhập GeoJSON (PostGIS)', okText: 'Tạo PostGIS & Nhập' })) {
              await addProject('GeoJSON · ' + tname, { engine: 'pg', postgis: true });
            } else return;
          }
          const feats = (parsed.features || []).filter(ft => ft && ft.geometry);
          if (!feats.length) return toast('File GeoJSON không có feature hình học nào', 'bad');
          const propKeys = [...new Set(feats.slice(0, 100).flatMap(ft => Object.keys(ft.properties || {})))];
          const used = new Set(['id', 'geom']);
          const cols = propKeys.map((pk, idx) => {
            let base = cleanColId(pk, idx), nm = base, n = 2;
            while (used.has(nm)) nm = base + '_' + (n++);
            used.add(nm);
            return { raw: pk, col: nm };
          });
          const sampleRows = feats.slice(0, 200).map(ft => cols.map(c => {
            const v = ft.properties ? ft.properties[c.raw] : null;
            return v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
          }));
          const types = inferColTypes(sampleRows, cols.length, 'pg');
          const ddl = `DROP TABLE IF EXISTS ${q(tname)};\nCREATE TABLE ${q(tname)} (\n  id SERIAL PRIMARY KEY,\n${cols.map((c, i) => `  ${q(c.col)} ${types[i]},\n`).join('')}  geom geometry(Geometry, 4326)\n);`;
          const valLit = (v, t) => {
            if (v === null || v === undefined) return 'NULL';
            if (typeof v === 'number' && Number.isFinite(v)) return String(v);
            if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
            const s = typeof v === 'object' ? JSON.stringify(v) : String(v);
            if (/^int/i.test(t) && /^-?\d+$/.test(s.trim())) return s.trim();
            if (/^(real|double|numeric|float)/i.test(t) && /^-?\d+(?:\.\d+)?$/.test(s.trim())) return s.trim();
            return "'" + s.replace(/'/g, "''") + "'";
          };
          const chunks = [];
          for (let i = 0; i < feats.length; i += 100) {
            const vals = feats.slice(i, i + 100).map(ft => {
              const pVals = cols.map((c, ci) => valLit(ft.properties ? ft.properties[c.raw] : null, types[ci]));
              const gStr = JSON.stringify(ft.geometry).replace(/'/g, "''");
              pVals.push(`ST_SetSRID(ST_GeomFromGeoJSON('${gStr}'), 4326)`);
              return '  (' + pVals.join(', ') + ')';
            }).join(',\n');
            const cNames = cols.map(c => q(c.col)).concat(['geom']).join(', ');
            chunks.push(`INSERT INTO ${q(tname)} (${cNames}) VALUES\n${vals};`);
          }
          await ENG.exec(ddl + '\n' + chunks.join('\n') + `\nCREATE INDEX ${q('idx_' + tname + '_geom')} ON ${q(tname)} USING gist (geom);`, true);
          ENG.markDirty(); m.hidden = true; await refreshSchema();
          editors.query.set(`-- Đã nhập ${feats.length} hình từ "${f.name}" (SRID 4326 + GiST Index)\nSELECT * FROM ${ident(tname)} LIMIT 200;`);
          await run('Query');
          if (typeof showBottom === 'function') showBottom('map');
          toast(`Đã nhập ${feats.length} feature GeoJSON vào bảng "${tname}"`, 'ok');
          return;
        }
        const arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.data) ? parsed.data : null);
        if (!arr || !arr.length || typeof arr[0] !== 'object') return toast('File JSON phải là mảng object [{...}] hoặc GeoJSON FeatureCollection', 'bad');
        const keys = [...new Set(arr.slice(0, 50).flatMap(o => Object.keys(o || {})))];
        const rows = [keys, ...arr.map(o => keys.map(k => { const v = o[k]; return v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); }))];
        txt.value = rows.map(r => r.map(v => /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v).join(',')).join('\n');
        delimSel.value = ','; hdrChk.checked = true; m.hidden = false; rebuild();
      } catch (err) { toast('File JSON/GeoJSON không hợp lệ: ' + err.message, 'bad'); }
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
    if (!/\.(csv|tsv|txt|json|geojson|xlsx|parquet|sql|sqlite|db)$/i.test(nm)) return;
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
