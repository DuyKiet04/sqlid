'use strict';
/* Lộ trình 11 Level SQL Data Engineer (bám sát sql.xlsx) — nhẹ, dữ liệu bài tập & lý thuyết lazy-load theo chunk */

const ROADMAP_CHECKLIST = [
  'Hiểu bản chất, không chỉ học cú pháp',
  'Tự viết query không nhìn đáp án',
  'Giải ít nhất 10 bài tập từ dễ → khó',
  'Làm 1 bài thực tế liên quan Data Engineering',
  'Tự giải thích query bằng lời',
  'Kiểm tra edge cases và dữ liệu NULL/duplicate'
];

const ROADMAP_DIFFS = [
  { id: 'easy', label: 'Dễ', cls: 'd-easy' },
  { id: 'medium', label: 'Trung bình', cls: 'd-med' },
  { id: 'hard', label: 'Nâng cao', cls: 'd-hard' },
  { id: 'combo', label: 'Tổng hợp', cls: 'd-combo' },
  { id: 'real', label: 'Thực tế', cls: 'd-real' }
];

const ROADMAP_LEVELS = [
  {
    level: 1, tag: 'FOUNDATION', title: 'SQL Foundation', color: '#1976D2', chunk: 'practice-data/lvl-01-03.js', extraChunks: ['practice-data/pg-extra-01.js'], totalCount: 100, ready: true,
    goal: 'Nền tảng truy vấn và thao tác dữ liệu',
    topics: 'SELECT, WHERE, DISTINCT, ORDER BY, LIMIT, INSERT, UPDATE, DELETE, NULL, COALESCE, CASE, GROUP BY, HAVING, COUNT/SUM/AVG/MIN/MAX',
    apply: 'Lọc đơn hàng, tính KPI, cập nhật dữ liệu, kiểm tra NULL, tổng hợp theo nhóm.',
    outcome: 'Viết query đúng, đọc bảng và tạo báo cáo tổng hợp cơ bản.',
    realTask: 'Tạo báo cáo doanh thu theo phòng ban: lọc dữ liệu, xử lý NULL, GROUP BY và HAVING.'
  },
  {
    level: 2, tag: 'RELATIONS', title: 'JOIN & Relational Thinking', color: '#00A6A6', chunk: 'practice-data/lvl-01-03.js', extraChunks: ['practice-data/pg-extra-02.js'], totalCount: 100, ready: true,
    goal: 'Kết nối dữ liệu từ nhiều bảng và hiểu quan hệ',
    topics: 'INNER/LEFT/RIGHT/FULL/CROSS/SELF JOIN, PK/FK, 1-1, 1-N, N-N, duplicate do JOIN',
    apply: 'Ghép customer → orders → order_items → products; phát hiện JOIN làm phình số dòng.',
    outcome: 'Tự thiết kế JOIN đúng grain và giải thích vì sao số dòng thay đổi.',
    realTask: 'Ghép customers → orders → order_items → products và kiểm tra vì sao JOIN tạo duplicate.'
  },
  {
    level: 3, tag: 'TRANSFORM', title: 'Subquery & CTE', color: '#2E7D32', chunk: 'practice-data/lvl-01-03.js', extraChunks: ['practice-data/pg-extra-03.js'], totalCount: 100, ready: true,
    goal: 'Chia query phức tạp thành các bước logic',
    topics: 'Subquery, EXISTS, NOT EXISTS, IN, ANY, ALL, WITH, multiple CTE, CTE chaining, recursive CTE',
    apply: 'Làm pipeline SQL nhiều bước: lọc → chuẩn hóa → aggregate → final dataset.',
    outcome: 'Biến một query dài thành các bước dễ đọc, dễ debug và tái sử dụng trong transformation.',
    realTask: 'Dùng CTE tách pipeline: raw orders → clean orders → customer revenue → final report.'
  },
  {
    level: 4, tag: 'ANALYTICS', title: 'Window Functions', color: '#7B1FA2', chunk: 'practice-data/lvl-04-06.js', extraChunks: ['practice-data/pg-extra-04.js'], totalCount: 100, ready: true,
    goal: 'Phân tích theo dòng mà không làm mất từng record',
    topics: 'OVER, PARTITION BY, ORDER BY, ROW_NUMBER, RANK, DENSE_RANK, NTILE, LAG, LEAD, SUM/AVG/COUNT OVER, window frame',
    apply: 'Top N mỗi nhóm, dedup, running total, previous/next value, MoM/YoY.',
    outcome: 'Tự giải bài toán ranking, lịch sử, cumulative và CTE + Window.',
    realTask: 'Tìm Top 3 khách hàng mỗi tháng, dedup bản ghi và tính doanh thu tháng trước bằng LAG().'
  },
  {
    level: 5, tag: 'TIME', title: 'Date/Time & Data Cleaning', color: '#EF6C00', chunk: 'practice-data/lvl-04-06.js', extraChunks: ['practice-data/pg-extra-05.js'], totalCount: 100, ready: true,
    goal: 'Xử lý thời gian và dữ liệu bẩn',
    topics: 'DATE, TIMESTAMP, TIMESTAMPTZ, CURRENT_DATE, INTERVAL, EXTRACT, DATE_TRUNC, AGE, TO_CHAR, timezone, NULL, duplicate, type conversion, JSON/ARRAY',
    apply: 'Doanh thu ngày/tuần/tháng, rolling 7 days, timezone, chuẩn hóa dữ liệu API.',
    outcome: 'Tự xử lý các bài toán thời gian trong ETL/ELT và dữ liệu không sạch.',
    realTask: 'Tính doanh thu theo tháng, MoM, rolling 7 days; chuẩn hóa timestamp và timezone.'
  },
  {
    level: 6, tag: 'DATABASE', title: 'Database Fundamentals', color: '#C62828', chunk: 'practice-data/lvl-04-06.js', extraChunks: ['practice-data/pg-extra-06.js'], totalCount: 100, ready: true,
    goal: 'Hiểu database chứ không chỉ viết query',
    topics: 'PK, FK, UNIQUE, NOT NULL, CHECK, DEFAULT, transaction, BEGIN/COMMIT/ROLLBACK, ACID, isolation, locks, deadlock',
    apply: 'Đảm bảo một batch load hoặc update nhiều bảng hoặc thành công toàn bộ hoặc rollback.',
    outcome: 'Thiết kế constraint hợp lý và giải thích transaction/concurrency.',
    realTask: 'Chạy một batch update nhiều bảng; nếu lỗi ở giữa phải ROLLBACK để dữ liệu không dở dang.'
  },
  {
    level: 7, tag: 'PERFORMANCE', title: 'Index & Query Optimization', color: '#D49400', chunk: 'practice-data/lvl-07-09.js', extraChunks: ['practice-data/pg-extra-07.js'], totalCount: 100, ready: true,
    goal: 'Làm query nhanh và đọc query plan',
    topics: 'B-tree, composite/partial index, GIN/GiST, EXPLAIN, EXPLAIN ANALYZE, Seq Scan, Index Scan, Bitmap Scan, Join strategies',
    apply: 'Tối ưu query ETL/report chạy chậm; tạo index đúng cột lọc/join; kiểm tra plan trước/sau.',
    outcome: 'Tìm bottleneck và chứng minh query nhanh hơn bằng execution plan.',
    realTask: 'Một query report chạy chậm: dùng EXPLAIN ANALYZE, tìm Seq Scan và thiết kế index phù hợp.'
  },
  {
    level: 8, tag: 'PACKAGING', title: 'Views, Functions & Procedures', color: '#1976D2', chunk: 'practice-data/lvl-07-09.js', extraChunks: ['practice-data/pg-extra-08.js'], totalCount: 100, ready: true,
    goal: 'Đóng gói logic trong database',
    topics: 'VIEW, MATERIALIZED VIEW, FUNCTION, STORED PROCEDURE, TRIGGER, PL/pgSQL',
    apply: 'Tạo lớp dữ liệu dùng chung, refresh aggregate, đóng gói tác vụ database.',
    outcome: 'Biết khi nào nên dùng view/function/procedure và khi nào không nên.',
    realTask: 'Tạo VIEW cho BI và FUNCTION/PROCEDURE cho một tác vụ database lặp lại.'
  },
  {
    level: 9, tag: 'PIPELINE', title: 'ETL / ELT SQL', color: '#2E7D32', chunk: 'practice-data/lvl-07-09.js', extraChunks: ['practice-data/pg-extra-09.js'], totalCount: 100, ready: true,
    goal: 'Biến SQL thành công cụ xây data pipeline',
    topics: 'RAW/STAGING/CORE/MART, cleaning, validation, dedup, upsert, INSERT ON CONFLICT, incremental load, merge',
    apply: 'API/CSV → raw → staging → transform → fact/dim; chỉ xử lý dữ liệu mới bằng watermark.',
    outcome: 'Thiết kế pipeline SQL có idempotency, validation và incremental processing.',
    realTask: 'Xây pipeline RAW → STAGING → CORE → MART, dedup và incremental load bằng watermark/upsert.'
  },
  {
    level: 10, tag: 'WAREHOUSE', title: 'Data Warehouse', color: '#7B1FA2', chunk: 'practice-data/lvl-10-11.js', extraChunks: ['practice-data/pg-extra-10.js'], totalCount: 100, ready: true,
    goal: 'Thiết kế dữ liệu phục vụ analytics',
    topics: 'OLTP vs OLAP, warehouse, mart, fact, dimension, grain, star/snowflake schema, natural/surrogate key, SCD Type 1/2',
    apply: 'Xây fact_orders và dim_customer; lưu lịch sử thay đổi customer bằng SCD2.',
    outcome: 'Chọn grain đúng, thiết kế star schema và xử lý lịch sử dimension.',
    realTask: 'Thiết kế fact_orders + dim_customer + dim_product; xử lý customer đổi thuộc tính bằng SCD2.'
  },
  {
    level: 11, tag: 'ADVANCED DE', title: 'Advanced Data Engineering SQL', color: '#17324D', chunk: 'practice-data/lvl-10-11.js', extraChunks: ['practice-data/pg-extra-11.js'], totalCount: 100, ready: true,
    goal: 'Giải bài toán dữ liệu phức tạp ở quy mô lớn',
    topics: 'Recursive CTE, advanced window frames, gaps & islands, sessionization, CDC, watermark, late-arriving data, partitioning, data quality, advanced optimization',
    apply: 'Sessionize event, incremental CDC, xử lý late data, partition bảng lớn và kiểm tra chất lượng dữ liệu.',
    outcome: 'Tự thiết kế transformation/pipeline phức tạp và giải thích trade-off.',
    realTask: 'Xử lý CDC/incremental events, sessionization, late-arriving data và partition bảng lớn.'
  }
];

const ROADMAP_OUTCOMES = [
  'Viết SQL chắc từ cơ bản đến nâng cao.',
  'Hiểu grain, quan hệ bảng và tránh duplicate do JOIN.',
  'Dùng CTE + Window Function để xây transformation nhiều bước.',
  'Xử lý Date/Time, NULL, duplicate, JSON/ARRAY trong dữ liệu thực tế.',
  'Đọc EXPLAIN ANALYZE và tối ưu query.',
  'Thiết kế ETL/ELT, incremental load, upsert và data quality.',
  'Thiết kế Fact/Dimension, Star Schema và SCD.',
  'Giải được bài toán CDC, sessionization, late-arriving data và partitioning.'
];

const PG_ROADMAP_SCHEMA_DOC = [
  {
    t: 'departments', cols: 'dept_id (PK), dept_name, city', note: '5 phòng ban (Pháp chế chưa có nhân viên)',
    schema: [
      ['dept_id', 'INT (PK)', 'Mã phòng ban'],
      ['dept_name', 'TEXT', 'Tên phòng ban'],
      ['city', 'TEXT', 'Thành phố đặt phòng ban']
    ]
  },
  {
    t: 'employees', cols: 'emp_id (PK), full_name, dept_id (FK), manager_id (FK self), title, salary, bonus (NULL), hire_date, email (NULL/bẩn), is_active', note: '12 nhân viên, cây quản lý 3 cấp (11 đang làm, 1 nghỉ)',
    schema: [
      ['emp_id', 'INT (PK)', 'Mã nhân viên'],
      ['full_name', 'TEXT', 'Họ tên nhân viên'],
      ['dept_id', 'INT (FK)', 'Mã phòng ban (nối departments.dept_id)'],
      ['manager_id', 'INT (FK, NULL)', 'Mã quản lý trực tiếp (NULL = CEO)'],
      ['title', 'TEXT', 'Chức danh'],
      ['salary', 'NUMERIC', 'Lương cứng hằng tháng'],
      ['bonus', 'NUMERIC (NULL)', 'Tiền thưởng (có thể NULL = chưa có thưởng)'],
      ['hire_date', 'DATE', 'Ngày vào làm'],
      ['email', 'TEXT (NULL)', 'Email (có dòng NULL và khoảng trắng/hoa thường bẩn)'],
      ['is_active', 'INT', 'Trạng thái: 1 = đang làm việc, 0 = đã nghỉ']
    ]
  },
  {
    t: 'customers', cols: 'customer_id (PK), full_name, email (bẩn), city (NULL), segment (NULL), referred_by (FK self), created_at', note: '10 khách hàng (khách 8, 9 chưa từng đặt đơn)',
    schema: [
      ['customer_id', 'INT (PK)', 'Mã khách hàng'],
      ['full_name', 'TEXT', 'Tên khách hàng'],
      ['email', 'TEXT', 'Email (có dòng thừa khoảng trắng / viết hoa)'],
      ['city', 'TEXT (NULL)', 'Thành phố (có thể NULL)'],
      ['segment', 'TEXT (NULL)', 'Phân khúc hiện tại: Enterprise / VIP / Standard / NULL'],
      ['referred_by', 'INT (FK, NULL)', 'Mã khách đã giới thiệu (nối customers.customer_id)'],
      ['created_at', 'DATE', 'Ngày tạo tài khoản']
    ]
  },
  {
    t: 'products', cols: 'product_id (PK), sku, product_name, category, unit_price, cost, is_active', note: '10 sản phẩm (109, 110 chưa bán được)',
    schema: [
      ['product_id', 'INT (PK)', 'Mã sản phẩm'],
      ['sku', 'TEXT', 'Mã kho SKU'],
      ['product_name', 'TEXT', 'Tên sản phẩm'],
      ['category', 'TEXT', 'Danh mục (Laptop, Màn hình, Phụ kiện, Âm thanh, Phần mềm)'],
      ['unit_price', 'NUMERIC', 'Giá bán niêm yết'],
      ['cost', 'NUMERIC', 'Giá vốn'],
      ['is_active', 'INT', '1 = đang bán, 0 = ngừng bán']
    ]
  },
  {
    t: 'orders', cols: 'order_id (PK), customer_id (FK), sales_emp_id (FK/NULL), order_date, status, channel, coupon_code (NULL), discount_pct (NULL), is_test, updated_at', note: '18 đơn (COMPLETED / CANCELLED / PENDING / is_test=1)',
    schema: [
      ['order_id', 'INT (PK)', 'Mã đơn hàng'],
      ['customer_id', 'INT (FK)', 'Mã khách đặt đơn (nối customers.customer_id)'],
      ['sales_emp_id', 'INT (FK, NULL)', 'Nhân viên sales phụ trách (có thể NULL)'],
      ['order_date', 'DATE', 'Ngày đặt đơn'],
      ['status', 'TEXT', 'Trạng thái: COMPLETED / CANCELLED / PENDING'],
      ['channel', 'TEXT', 'Kênh bán: Direct / Partner / Web / Ads'],
      ['coupon_code', 'TEXT (NULL)', 'Mã giảm giá (NULL = không dùng)'],
      ['discount_pct', 'NUMERIC (NULL)', '% giảm giá của đơn (0..100, có thể NULL)'],
      ['is_test', 'INT', '0 = đơn thật, 1 = đơn test (cần loại khi báo cáo)'],
      ['updated_at', 'TIMESTAMPTZ', 'Thời điểm cập nhật gần nhất (UTC)']
    ]
  },
  {
    t: 'order_items', cols: 'order_id (PK,FK), product_id (PK,FK), qty, unit_price', note: '28 dòng chi tiết (1-N dễ gây fan-out)',
    schema: [
      ['order_id', 'INT (PK, FK)', 'Mã đơn hàng (nối orders.order_id)'],
      ['product_id', 'INT (PK, FK)', 'Mã sản phẩm (nối products.product_id)'],
      ['qty', 'INT', 'Số lượng mua'],
      ['unit_price', 'NUMERIC', 'Đơn giá bán tại thời điểm đặt']
    ]
  },
  {
    t: 'raw_orders_dirty', cols: 'raw_id (PK), order_ref, customer_email, raw_amount, raw_status, ingested_at', note: '8 dòng bẩn (trùng ref, âm, NULL, hoa/thường)',
    schema: [
      ['raw_id', 'INT (PK)', 'ID bản ghi thô tăng dần'],
      ['order_ref', 'TEXT', 'Mã tham chiếu đơn (có thể trùng do retry)'],
      ['customer_email', 'TEXT (NULL)', 'Email thô (có NULL, sai định dạng, thừa space)'],
      ['raw_amount', 'NUMERIC (NULL)', 'Số tiền thô (có NULL, số âm)'],
      ['raw_status', 'TEXT', 'Trạng thái thô (hoa/thường, thừa space)'],
      ['ingested_at', 'TIMESTAMPTZ', 'Thời điểm nạp vào tầng RAW']
    ]
  },
  {
    t: 'app_events', cols: 'event_id (PK), customer_id, session_id, event_name, event_time, payload (JSONB)', note: '14 sự kiện (có retry trùng)',
    schema: [
      ['event_id', 'INT (PK)', 'Mã sự kiện'],
      ['customer_id', 'INT (NULL)', 'Mã khách hàng'],
      ['session_id', 'TEXT', 'Mã phiên gốc từ app'],
      ['event_name', 'TEXT', 'Tên sự kiện (view_item, add_to_cart, purchase)'],
      ['event_time', 'TIMESTAMPTZ', 'Thời điểm xảy ra sự kiện (UTC)'],
      ['payload', 'JSONB', 'Dữ liệu JSON đính kèm (utm_source, device, retry...)']
    ]
  },
  {
    t: 'etl_watermark', cols: 'job_name (PK), last_ts (TIMESTAMPTZ)', note: '1 mốc incremental mặc định orders_inc = 2026-02-01',
    schema: [
      ['job_name', 'TEXT (PK)', 'Tên job ETL (vd orders_inc)'],
      ['last_ts', 'TIMESTAMPTZ', 'Mốc thời gian đã nạp gần nhất']
    ]
  },
  {
    t: 'cdc_events', cols: 'lsn (PK), op (I/U/D), customer_id, full_name, segment, changed_at', note: '4 sự kiện CDC mô phỏng WAL',
    schema: [
      ['lsn', 'INT (PK)', 'Log Sequence Number tăng dần (dùng sắp thứ tự thay đổi)'],
      ['op', 'TEXT', 'Loại thao tác: I = Insert, U = Update, D = Delete'],
      ['customer_id', 'INT', 'Mã khách hàng bị thay đổi'],
      ['full_name', 'TEXT', 'Tên khách hàng'],
      ['segment', 'TEXT (NULL)', 'Phân khúc mới'],
      ['changed_at', 'TIMESTAMPTZ', 'Thời điểm thay đổi ở nguồn']
    ]
  },
  {
    t: 'dim_customer_scd', cols: 'scd_id (PK), customer_id, segment, valid_from, valid_to, is_current', note: '7 dòng lịch sử SCD Type 2',
    schema: [
      ['scd_id', 'INT (PK)', 'Surrogate Key (mỗi phiên bản 1 dòng)'],
      ['customer_id', 'INT', 'Natural Key khách hàng'],
      ['segment', 'TEXT', 'Phân khúc tại giai đoạn đó'],
      ['valid_from', 'DATE', 'Ngày bắt đầu hiệu lực'],
      ['valid_to', 'DATE', 'Ngày kết thúc hiệu lực (9999-12-31 = đang mở)'],
      ['is_current', 'INT', '1 = bản ghi hiện tại, 0 = lịch sử cũ']
    ]
  },
  {
    t: 'fact_orders', cols: 'order_id (PK), customer_id, order_date, net_revenue', note: '3 dòng fact ban đầu (1001–1003)',
    schema: [
      ['order_id', 'INT (PK)', 'Mã đơn hàng'],
      ['customer_id', 'INT', 'Mã khách hàng'],
      ['order_date', 'DATE', 'Ngày đặt đơn'],
      ['net_revenue', 'NUMERIC', 'Doanh thu ròng sau giảm giá']
    ]
  }
];

window.PRACTICE_CHUNKS = window.PRACTICE_CHUNKS || {};

/* ================= LỘ TRÌNH 11 LEVEL POSTGIS (GIS Analyst -> Geospatial DE) ================= */
const GIS_ROADMAP_CHECKLIST = [
  'Hiểu bản chất, không chỉ học cú pháp',
  'Tự viết query/script không nhìn đáp án',
  'Giải ít nhất 10 bài tập từ dễ → khó',
  'Làm 1 bài thực tế liên quan GIS/PostGIS',
  'Tự giải thích quy trình và kết quả bằng lời',
  'Kiểm tra edge cases: NULL, empty, invalid geometry, sai SRID và duplicate'
];

const GIS_ROADMAP_LEVELS = [
  {
    level: 1, tag: 'FOUNDATION', title: 'PostGIS Foundation & GIS Concepts', color: '#1F4E78', chunk: 'practice-data/gis-01-03.js', extraChunks: ['practice-data/gis-extra-01.js'], totalCount: 100, ready: true,
    goal: 'Hiểu nền tảng GIS, dữ liệu không gian và vai trò của PostGIS trong PostgreSQL.',
    topics: 'GIS, Vector vs Raster, Point/LineString/Polygon, Multi*, GeometryCollection, spatial_ref_sys, geometry_columns, Shapefile/GeoJSON/GeoPackage/GeoTIFF/CSV',
    apply: 'Đọc dữ liệu bản đồ, xác định lớp dữ liệu, kiểm tra extension PostGIS và kết nối QGIS.',
    outcome: 'Giải thích mô hình GIS; kiểm tra được phiên bản PostGIS, SRID và metadata các lớp không gian.',
    realTask: 'Tạo DB gis_learning, bật PostGIS, kiểm tra bộ dữ liệu phường/xã, đường giao thông và địa điểm.'
  },
  {
    level: 2, tag: 'CRS & TYPES', title: 'PostGIS Data Types, Geometry & CRS', color: '#0F6B78', chunk: 'practice-data/gis-01-03.js', extraChunks: ['practice-data/gis-extra-02.js'], totalCount: 100, ready: true,
    goal: 'Tạo, đọc, kiểm tra và chuyển đổi dữ liệu hình học đúng hệ tọa độ.',
    topics: 'geometry vs geography, Point/Line/Polygon/Multi*, WKT/EWKT/WKB/GeoJSON, ST_MakePoint, ST_GeomFromText/EWKT/GeoJSON, ST_SetSRID vs ST_Transform, EPSG:4326/3857/UTM 32648, lon/lat, Z/M',
    apply: 'Lưu tọa độ GPS, đường giao thông và ranh giới; chuyển CRS trước khi đo đạc hoặc hiển thị.',
    outcome: 'Phân biệt gán SRID và biến đổi tọa độ; tránh lỗi đảo lat/lon và sai CRS.',
    realTask: 'Tạo bảng facilities(Point,4326), roads(MultiLineString,4326), wards(MultiPolygon,4326) và chuyển sang UTM.'
  },
  {
    level: 3, tag: 'MEASUREMENT', title: 'Spatial SQL & Measurement', color: '#2E7D32', chunk: 'practice-data/gis-01-03.js', extraChunks: ['practice-data/gis-extra-03.js'], totalCount: 100, ready: true,
    goal: 'Truy vấn, đo đạc và lọc đối tượng theo vị trí, khoảng cách và quan hệ không gian.',
    topics: 'ST_Intersects, ST_Contains, ST_Within, ST_Covers, ST_Touches, ST_Crosses, ST_Overlaps, ST_Disjoint, ST_Equals, ST_Distance, ST_DWithin, ST_ClosestPoint, ST_Azimuth, ST_Area, ST_Perimeter, ST_Length, &&, <->',
    apply: 'Tìm cửa hàng trong 1 km; xác định điểm nằm trong phường; đo diện tích/chiều dài; tìm gần nhất.',
    outcome: 'Viết Spatial WHERE/JOIN; chọn đúng hàm đo theo CRS/đơn vị; phân biệt lọc chính xác vs bbox.',
    realTask: 'Tìm điểm trong từng phường, bệnh viện trong 2 km, đối tượng gần nhất và đo diện tích/chiều dài.'
  },
  {
    level: 4, tag: 'OVERLAY', title: 'Spatial Processing & Overlay Analysis', color: '#7B1FA2', chunk: 'practice-data/gis-04-06.js', extraChunks: ['practice-data/gis-extra-04.js'], totalCount: 100, ready: true,
    goal: 'Thực hiện các phép xử lý hình học và phân tích chồng lớp không gian.',
    topics: 'ST_Buffer, ST_Intersection, ST_Union, ST_Difference, ST_SymDifference, ST_ConvexHull, ST_Centroid, ST_PointOnSurface, ST_Dump, ST_Simplify, ST_Subdivide',
    apply: 'Tạo vùng phục vụ bệnh viện; cắt đường theo ranh giới; tính giao giữa dân cư và vùng ngập.',
    outcome: 'Chọn đúng phép overlay; xử lý GeometryCollection/Multi* và kiểm tra hợp lệ sau xử lý.',
    realTask: 'Phân tích vùng phục vụ 1 km, cắt mạng đường theo quận và tính phần giao vùng ngập.'
  },
  {
    level: 5, tag: 'SPATIAL JOIN', title: 'Spatial Joins, Aggregation & Advanced SQL', color: '#EF6C00', chunk: 'practice-data/gis-04-06.js', extraChunks: ['practice-data/gis-extra-05.js'], totalCount: 100, ready: true,
    goal: 'Kết hợp SQL quan hệ với phân tích không gian để thống kê theo khu vực.',
    topics: 'Spatial JOIN, LEFT JOIN, GROUP BY polygon, CTE, LATERAL KNN, Window, DISTINCT ON, ST_ClusterKMeans, ST_ClusterDBSCAN, ST_SnapToGrid',
    apply: 'Đếm tiện ích theo phường; tính tổng chiều dài đường theo quận; gom cụm điểm dịch vụ.',
    outcome: 'Kiểm soát grain và duplicate trong Spatial Join; viết truy vấn phân tích nhiều bước.',
    realTask: 'Báo cáo từng phường: số trường, bệnh viện, cửa hàng, tổng chiều dài đường và xếp hạng.'
  },
  {
    level: 6, tag: 'QUALITY', title: 'Spatial Data Quality, Validation & Topology', color: '#C62828', chunk: 'practice-data/gis-04-06.js', extraChunks: ['practice-data/gis-extra-06.js'], totalCount: 100, ready: true,
    goal: 'Kiểm tra chất lượng hình học, phát hiện lỗi dữ liệu và hiểu topology GIS.',
    topics: 'ST_IsValid, ST_IsValidReason, ST_MakeValid, ST_IsSimple, ST_IsEmpty, self-intersection, gaps, overlaps, slivers, dangles, topology concepts',
    apply: 'Làm sạch polygon tự cắt, phát hiện chồng lấn, khe hở và đường cụt trước khi nạp DW.',
    outcome: 'Xây quy trình QA geometry; sửa lỗi có kiểm soát và lưu log bản ghi lỗi.',
    realTask: 'Kiểm tra validity, overlap, gap, dangle trên ranh giới phường và mạng đường có lỗi.'
  },
  {
    level: 7, tag: 'INDEXING', title: 'Spatial Indexing & Query Optimization', color: '#D49400', chunk: 'practice-data/gis-07-09.js', extraChunks: ['practice-data/gis-extra-07.js'], totalCount: 100, ready: true,
    goal: 'Tăng tốc truy vấn không gian và đọc execution plan.',
    topics: 'GiST, SP-GiST, BRIN, EXPLAIN ANALYZE BUFFERS, &&, ST_DWithin vs ST_Distance, KNN <->, ST_Subdivide',
    apply: 'Tối ưu tìm kiếm gần nhất, lọc theo vùng và bản đồ dashboard trên bảng lớn.',
    outcome: 'Tạo index phù hợp; xác minh qua query plan và đo trước/sau.',
    realTask: 'Đo trước/sau GiST, so ST_DWithin vs ST_Distance và thử KNN trên delivery_pings.'
  },
  {
    level: 8, tag: '3D & RASTER', title: 'Advanced Geometry, Raster & 3D', color: '#1976D2', chunk: 'practice-data/gis-07-09.js', extraChunks: ['practice-data/gis-extra-08.js'], totalCount: 100, ready: true,
    goal: 'Làm việc với hình học 3D/Linear Referencing và nắm nền tảng Raster.',
    topics: 'Z/M, ST_3DDistance, ST_Force3D, ST_AddMeasure, ST_LocateAlong, ST_LineInterpolatePoint, Raster concepts (DEM/ST_Value/ST_Clip)',
    apply: 'Định vị sự kiện dọc tuyến đường; quản lý cao độ 3D; hiểu phân tích DEM.',
    outcome: 'Xử lý tốt 3D/LRS live trong PostGIS và nắm rõ quy trình Raster trên PG Server.',
    realTask: 'Định vị mốc km trên tuyến đường và nắm template cắt DEM GeoTIFF.'
  },
  {
    level: 9, tag: 'ECOSYSTEM', title: 'Python, QGIS & GDAL Integration', color: '#00A6A6', chunk: 'practice-data/gis-07-09.js', extraChunks: ['practice-data/gis-extra-09.js'], totalCount: 100, ready: true,
    goal: 'Tự động hóa quy trình GIS và kết nối PostGIS với Python/QGIS/GDAL.',
    topics: 'GeoPandas, psycopg, Shapely, ogr2ogr, raster2pgsql, QGIS DB Manager, PyQGIS, SQL chuẩn bị staging',
    apply: 'Chuẩn hóa schema PostGIS cho script ETL Python và kết nối lớp dữ liệu lên QGIS.',
    outcome: 'Có sẵn template Python/ogr2ogr/PyQGIS thực chiến và chuẩn SQL staging.',
    realTask: 'Thiết kế staging SQL + script Python nạp nhiều GeoJSON vào PostGIS.'
  },
  {
    level: 10, tag: 'WEBGIS', title: 'WebGIS, API, GeoServer & Vector Tiles', color: '#7B1FA2', chunk: 'practice-data/gis-10-11.js', extraChunks: ['practice-data/gis-extra-10.js'], totalCount: 100, ready: true,
    goal: 'Cung cấp dữ liệu PostGIS cho ứng dụng bản đồ và dịch vụ GIS.',
    topics: 'GeoJSON FeatureCollection, Viewport BBox query, ST_TileEnvelope, ST_AsMVTGeom, ST_AsMVT, WMS/WFS/WMTS, API safety',
    apply: 'Xây truy vấn trả GeoJSON theo khung bản đồ và sinh Vector Tiles MVT.',
    outcome: 'Chọn đúng GeoJSON / WMS / MVT và viết SQL tile/viewport chuẩn.',
    realTask: 'Xây endpoint GeoJSON FeatureCollection, viewport bbox và query MVT.'
  },
  {
    level: 11, tag: 'PRODUCTION', title: 'Geospatial ETL, Data Engineering & Production', color: '#17324D', chunk: 'practice-data/gis-10-11.js', extraChunks: ['practice-data/gis-extra-11.js'], totalCount: 100, ready: true,
    goal: 'Thiết kế pipeline dữ liệu không gian lặp lại, mở rộng và ổn định.',
    topics: 'RAW/STAGING/CORE/MART, Quarantine invalid geom, Upsert, Watermark incremental, Partition, Spatial DQ Gate, Production checklist',
    apply: 'Chuẩn hóa, dedup và nạp incremental dữ liệu không gian an toàn.',
    outcome: 'Thiết kế Geospatial ETL idempotent có validation, retry và checklist vận hành.',
    realTask: 'Xây pipeline raw_poi_dirty → staging → core clean PostGIS → spatial mart.'
  }
];

const GIS_ROADMAP_SCHEMA_DOC = [
  {
    t: 'wards', cols: 'ward_id (PK), ward_name, district, population, geom (Polygon, 4326)', note: '6 vùng ranh giới (1 lỗi self-intersect, 1 cặp chồng lấn Đa Kao ↔ Võ Thị Sáu, 1 khe hở với Bình Thạnh Tây)',
    schema: [
      ['ward_id', 'INT (PK)', 'Mã phường/vùng'],
      ['ward_name', 'TEXT', 'Tên phường/vùng'],
      ['district', 'TEXT', 'Quận / khu vực'],
      ['population', 'INT', 'Dân số ước tính'],
      ['geom', 'geometry(Polygon, 4326)', 'Ranh giới đa giác hệ WGS84 (EPSG:4326)']
    ]
  },
  {
    t: 'roads', cols: 'road_id (PK), road_name, road_type, lanes, is_oneway, geom (LineString, 4326)', note: '7 tuyến đường (có 1 hẻm cụt dangle ở Q.5)',
    schema: [
      ['road_id', 'INT (PK)', 'Mã tuyến đường'],
      ['road_name', 'TEXT', 'Tên tuyến đường'],
      ['road_type', 'TEXT', 'Loại: arterial / highway / pedestrian / local / bridge'],
      ['lanes', 'INT', 'Số làn xe'],
      ['is_oneway', 'INT', '0 = hai chiều, 1 = một chiều'],
      ['geom', 'geometry(LineString, 4326)', 'Đường tâm tuyến (EPSG:4326)']
    ]
  },
  {
    t: 'facilities', cols: 'fac_id (PK), fac_name, category, is_active, geom (Point, 4326, NULL)', note: '15 địa điểm (id=11 đúng biên, id=12 NULL geom, id=13 POINT EMPTY, id=14 trùng tọa độ id=2)',
    schema: [
      ['fac_id', 'INT (PK)', 'Mã địa điểm'],
      ['fac_name', 'TEXT', 'Tên địa điểm'],
      ['category', 'TEXT', 'Loại: hospital / school / market / landmark / store / pharmacy / warehouse'],
      ['is_active', 'INT', '1 = hoạt động, 0 = ngưng hoạt động'],
      ['geom', 'geometry(Point, 4326) NULL', 'Tọa độ điểm (có 1 dòng NULL và 1 dòng POINT EMPTY)']
    ]
  },
  {
    t: 'flood_zones', cols: 'zone_id (PK), zone_name, severity, depth_cm, geom (Polygon, 4326)', note: '3 vùng ngập mẫu TP.HCM phục vụ Overlay',
    schema: [
      ['zone_id', 'INT (PK)', 'Mã vùng ngập'],
      ['zone_name', 'TEXT', 'Tên vùng ngập'],
      ['severity', 'TEXT', 'Mức độ: medium / high'],
      ['depth_cm', 'INT', 'Độ sâu ngập (cm)'],
      ['geom', 'geometry(Polygon, 4326)', 'Phạm vi vùng ngập (EPSG:4326)']
    ]
  },
  {
    t: 'delivery_pings', cols: 'ping_id (PK), shipper_id, recorded_at, geom (Point, 4326)', note: '3.000 điểm GPS sinh sẵn để benchmark GiST/KNN',
    schema: [
      ['ping_id', 'INT (PK)', 'Mã bản tin GPS'],
      ['shipper_id', 'INT', 'Mã tài xế (1..20)'],
      ['recorded_at', 'TIMESTAMPTZ', 'Thời điểm ghi GPS (UTC)'],
      ['geom', 'geometry(Point, 4326)', 'Vị trí GPS (EPSG:4326)']
    ]
  },
  {
    t: 'raw_poi_dirty', cols: 'raw_id (PK), poi_name, category, raw_wkt, src_srid, ingested_at', note: '8 dòng thô bẩn (trùng retry, đảo lat/lon, thiếu SRID, NULL, EMPTY, self-intersect)',
    schema: [
      ['raw_id', 'INT (PK)', 'ID bản ghi thô'],
      ['poi_name', 'TEXT', 'Tên POI thô (có khoảng trắng thừa)'],
      ['category', 'TEXT (NULL)', 'Loại POI thô (hoa/thường bẩn)'],
      ['raw_wkt', 'TEXT (NULL)', 'Chuỗi WKT thô (có lỗi đảo lat/lon, NULL, EMPTY, tự cắt)'],
      ['src_srid', 'INT (NULL)', 'SRID khai báo từ nguồn (có thể NULL)'],
      ['ingested_at', 'TIMESTAMPTZ', 'Thời điểm nạp vào RAW']
    ]
  },
  {
    t: 'gis_watermark', cols: 'job_name (PK), last_ts (TIMESTAMPTZ)', note: '1 mốc incremental mặc định poi_inc = 2026-02-01',
    schema: [
      ['job_name', 'TEXT (PK)', 'Tên job GIS ETL'],
      ['last_ts', 'TIMESTAMPTZ', 'Mốc thời gian đã xử lý gần nhất']
    ]
  }
];

window.PRACTICE_CHUNKS = window.PRACTICE_CHUNKS || {};
