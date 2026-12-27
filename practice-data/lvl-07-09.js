'use strict';
/* Đợt 3: Full kiến thức & 45 bài tập PostgreSQL (Level 7, Level 8, Level 9) — đủ 5 dạng: Dễ, Trung bình, Nâng cao, Tổng hợp, Thực tế */

window.PRACTICE_CHUNKS['lvl-07-09'] = {
  theory: {
    7: {
      headline: 'Level 7 · Index & Query Optimization: Đọc EXPLAIN ANALYZE chuẩn Production',
      sections: [
        {
          title: '1. Các loại Index cốt lõi trong PostgreSQL',
          table: {
            headers: ['Loại Index', 'Khi nào dùng', 'Cú pháp mẫu'],
            rows: [
              ['B-Tree (mặc định)', 'So sánh =, <, >, BETWEEN, ORDER BY, Prefix LIKE \'abc%\'', 'CREATE INDEX idx_c ON orders (customer_id);'],
              ['Composite Index', 'Lọc/sắp xếp nhiều cột — **Equality trước, Range sau** (Leftmost Prefix)', 'CREATE INDEX idx_cd ON orders (customer_id, order_date);'],
              ['Partial Index', 'Chỉ đánh cho tập con hiếm (vd PENDING 2%, active=1)', 'CREATE INDEX idx_pend ON orders (order_date) WHERE status = \'PENDING\';'],
              ['Expression Index', 'Khớp hàm bọc cố định như LOWER(email)', 'CREATE INDEX idx_em ON users (LOWER(email));'],
              ['Covering (INCLUDE)', 'Đạt **Index Only Scan** (không quay về heap đọc thêm cột)', 'CREATE INDEX idx_cov ON orders (customer_id) INCLUDE (status, amount);'],
              ['GIN Index', 'Tìm sâu JSONB (`@>`, `?`), ARRAY (`&&`), Full-Text Search', 'CREATE INDEX idx_ev_gin ON app_events USING gin (payload);'],
              ['GiST Index', 'PostGIS (`geometry`/`geography`), range types (`tstzrange`)', 'CREATE INDEX idx_geo ON diem_giao USING gist (geom);']
            ]
          }
        },
        {
          title: '2. Đọc nhanh EXPLAIN (ANALYZE, BUFFERS)',
          paragraphs: [
            'Luôn chạy **`EXPLAIN (ANALYZE, BUFFERS)`** trên môi trường dev/staging (cẩn thận: `ANALYZE` **thực thi thật** câu lệnh — với DML phải bọc `BEGIN; ... ROLLBACK;`).',
            '**4 chỉ số cần soi đầu tiên**: (1) `Node Type` (`Seq Scan` + `Rows Removed by Filter` lớn = thiếu index hoặc query không SARGable), (2) chênh lệch `rows=` (ước lượng) vs `actual rows=` (>10x thì chạy `ANALYZE ten_bang;`), (3) `Buffers: shared hit/read` (đọc ít page nhất là thắng), (4) `Sort Space Type: Disk` (bị tràn RAM xuống ổ đĩa).'
          ],
          table: {
            headers: ['Scan / Join Node', 'Ý nghĩa', 'Nhận xét tối ưu'],
            rows: [
              ['Seq Scan', 'Đọc tuần tự toàn bộ heap pages', 'Tốt nếu lấy >15–20% bảng hoặc bảng rất nhỏ; xấu nếu lọc 0.1%'],
              ['Index Scan', 'Tra B-Tree rồi nhảy vào heap lấy cột còn lại', 'Tốt nhất khi độ chọn lọc cao (selective)'],
              ['Index Only Scan', 'Đọc đủ mọi cột ngay trong Index (`Heap Fetches: 0`)', 'Nhanh nhất! Cần Visibility Map sạch (`VACUUM`) + `INCLUDE`'],
              ['Bitmap Index + Heap Scan', 'Gom TID từ 1 hoặc nhiều index rồi đọc heap theo thứ tự page', 'Rất mạnh khi lấy 1–10% bảng, GIN JSONB, hoặc điều kiện OR'],
              ['Nested Loop / Hash / Merge Join', 'Chiến lược nối bảng', 'Nested Loop cho nhỏ×index; Hash cho lớn×lớn không sort; Merge khi đã sort sẵn']
            ]
          }
        },
        {
          title: '3. Nguyên tắc SARGable & Trade-off của Index',
          bullets: [
            '**Không bọc hàm lên cột đã đánh index**: `WHERE DATE_TRUNC(\'month\', order_date) = ...` ép `Seq Scan`. Đổi sang khoảng nửa mở `>= \'2026-02-01\' AND < \'2026-03-01\'`.',
            '**Không dùng `LOWER(email)` khi index chỉ là `(email)`** — hoặc tạo Expression Index `(LOWER(email))`.',
            '**Tránh over-indexing**: mỗi Index làm chậm `INSERT/UPDATE/DELETE`, tốn RAM & disk. Trên production lớn luôn tạo index bằng **`CREATE INDEX CONCURRENTLY`** (chạy ngoài transaction để không khóa ghi!).',
            '**Foreign Key**: PostgreSQL **KHÔNG tự tạo index cho cột FK** — luôn tự kiểm tra và đánh index FK cho bảng con lớn.'
          ],
          code: "EXPLAIN (ANALYZE, BUFFERS)\nSELECT order_id, order_date, status\nFROM orders\nWHERE customer_id = 1\n  AND order_date >= DATE '2026-01-01'\n  AND order_date < DATE '2026-02-01';"
        }
      ]
    },
    8: {
      headline: 'Level 8 · Views, Materialized Views, Functions, Procedures & Triggers (PL/pgSQL)',
      sections: [
        {
          title: '1. Khi nào dùng cái gì? (VIEW vs MAT VIEW vs FUNCTION vs PROCEDURE)',
          table: {
            headers: ['Đối tượng', 'Lưu dữ liệu?', 'Chạy Transaction bên trong?', 'Ứng dụng thực chiến'],
            rows: [
              ['VIEW', 'Không (chỉ là câu SQL ảo)', 'Không', 'Chuẩn hóa logic BI dùng chung, ẩn cột nhạy cảm (PII), `WITH CHECK OPTION`'],
              ['MATERIALIZED VIEW', 'Có (lưu kết quả vật lý)', 'Không', 'Cache bảng tổng hợp nặng cho dashboard; cập nhật bằng `REFRESH ... CONCURRENTLY`'],
              ['FUNCTION (SQL / PL/pgSQL)', 'Không (trả scalar / TABLE)', 'Không', 'Tính toán tái sử dụng (tier, tax, safe_pct), Set-Returning Function'],
              ['PROCEDURE (`CALL`)', 'Tùy logic ghi', '**Có** (`COMMIT`/`ROLLBACK`)', 'Đóng gói batch ETL, chuyển tiền, chạy nhiều bước lặp định kỳ'],
              ['TRIGGER', 'Tự chạy khi DML xảy ra', 'Không', 'Tự cập nhật `updated_at`, chuẩn hóa dữ liệu, ghi audit log']
            ]
          }
        },
        {
          title: '2. Volatility của Function & Bẫy Materialized View',
          bullets: [
            '**`IMMUTABLE`**: cùng đầu vào luôn cùng kết quả (vd `fn_net_amount`) → **mới dùng được trong Expression Index!** · **`STABLE`**: cố định trong 1 câu query (vd `now()`) · **`VOLATILE`** (mặc định): có thể đổi mỗi dòng (vd `random()`, hoặc hàm ghi bảng).',
            '**`REFRESH MATERIALIZED VIEW CONCURRENTLY`**: cho phép dashboard vẫn đọc dữ liệu cũ trong lúc refresh (không khóa đọc!) — **bắt buộc** phải có `UNIQUE INDEX` trên Materialized View và chạy ngoài `BEGIN ... COMMIT`.',
            '**Cảnh báo thực tế DE**: lạm dụng Trigger/PL/pgSQL phức tạp cho pipeline nặng sẽ khó version control & debug hơn dbt/SQL script. Chỉ đặt vào DB những quy tắc toàn vẹn bắt buộc!'
          ],
          code: "CREATE OR REPLACE FUNCTION ph_fn_net(gross NUMERIC, disc NUMERIC)\nRETURNS NUMERIC LANGUAGE sql IMMUTABLE AS $$\n  SELECT ROUND(gross * (1 - COALESCE(disc, 0) / 100.0), 2);\n$$;"
        },
        {
          title: '3. Khung Trigger Audit chuẩn PostgreSQL',
          paragraphs: [
            'Mọi Trigger trong PostgreSQL tách làm 2 bước: (1) Tạo **Trigger Function** trả `RETURNS TRIGGER` (dùng biến đặc biệt **`NEW`**, **`OLD`**, **`TG_OP`**), (2) Gắn `CREATE TRIGGER ... BEFORE/AFTER ... FOR EACH ROW EXECUTE FUNCTION ...`.',
            'Với `BEFORE` trigger (sửa giá trị trước khi ghi) nhớ `RETURN NEW;`. Với `AFTER` trigger (ghi audit log) giá trị trả về được bỏ qua (thường `RETURN NULL;` hoặc `COALESCE(NEW, OLD)`).'
          ],
          code: "CREATE OR REPLACE FUNCTION ph_trg_touch_ts()\nRETURNS TRIGGER LANGUAGE plpgsql AS $$\nBEGIN\n  NEW.updated_at := NOW();\n  NEW.email := LOWER(TRIM(NEW.email));\n  RETURN NEW;\nEND;\n$$;"
        }
      ]
    },
    9: {
      headline: 'Level 9 · ETL / ELT SQL: Xây Data Pipeline Idempotent & Incremental',
      sections: [
        {
          title: '1. Kiến trúc 4 tầng dữ liệu chuẩn (Medallion / Classic DW)',
          table: {
            headers: ['Tầng', 'Mục đích', 'Quy tắc vàng'],
            rows: [
              ['RAW (Bronze)', 'Lưu nguyên bản từ API/CSV/CDC', 'Append-only, không xóa sửa, kèm `ingested_at`'],
              ['STAGING (Silver-lite)', 'Trim, ép kiểu, regex, tách bản lỗi ra Quarantine', '1-1 hoặc dedup theo khóa tự nhiên bằng `DISTINCT ON` / `ROW_NUMBER()`'],
              ['CORE / DWH (Silver)', 'Dữ liệu sạch, chuẩn hóa, khóa chuẩn, lịch sử SCD', 'Upsert `ON CONFLICT DO UPDATE` hoặc `MERGE` đảm bảo không trùng khóa'],
              ['MART (Gold)', 'Bảng tổng hợp đúng grain cho BI / ML', 'Rõ công thức KPI (`COMPLETED & is_test = 0`), pre-aggregate tránh fan-out']
            ]
          }
        },
        {
          title: '2. Idempotency, Upsert & Incremental Watermark',
          bullets: [
            '**Idempotent**: chạy pipeline 1 lần hay 10 lần trên cùng batch dữ liệu đều ra **y hệt 1 kết quả** (dùng `ON CONFLICT DO UPDATE`, `MERGE`, hoặc `DELETE slice + INSERT` trong cùng `BEGIN ... COMMIT`).',
            '**Tránh ghi thừa (WAL bloat)**: khi dùng `INSERT ... ON CONFLICT (id) DO UPDATE`, luôn kèm `WHERE target.col IS DISTINCT FROM EXCLUDED.col` để PostgreSQL bỏ qua các dòng không hề đổi!',
            '**Watermark chuẩn**: sau khi load xong batch mới (`WHERE updated_at > last_ts`), chỉ đẩy `watermark = MAX(updated_at)` của **các dòng đã load** — **KHÔNG dùng `NOW()`** vì dữ liệu phát sinh giữa lúc job chạy có thể bị nuốt mất!'
          ],
          code: "INSERT INTO fact_orders (order_id, customer_id, order_date, net_revenue)\nSELECT order_id, customer_id, order_date, net_revenue\nFROM stg_orders\nON CONFLICT (order_id) DO UPDATE SET\n  net_revenue = EXCLUDED.net_revenue\nWHERE fact_orders.net_revenue IS DISTINCT FROM EXCLUDED.net_revenue;"
        },
        {
          title: '3. MERGE (PG15+), CDC Replay & Reconciliation',
          paragraphs: [
            'Lệnh **`MERGE INTO`** (PostgreSQL 15+) xử lý đồng thời `INSERT` (`I`), `UPDATE` (`U`), và `DELETE` (`D`) trong 1 câu duy nhất rất sạch cho đồng bộ CDC.',
            'Cuối mỗi pipeline luôn có bước **DQ Gate** (chặn publish nếu `NULL` / âm / duplicate vượt ngưỡng) và **Reconciliation** (`FULL OUTER JOIN` đối chiếu Source vs Target tìm dòng thiếu hoặc lệch tiền).'
          ],
          code: "MERGE INTO tgt t\nUSING src s ON t.id = s.id\nWHEN MATCHED AND s.op = 'D' THEN DELETE\nWHEN MATCHED AND s.op = 'U' THEN UPDATE SET val = s.val\nWHEN NOT MATCHED AND s.op = 'I' THEN INSERT (id, val) VALUES (s.id, s.val);"
        }
      ]
    }
  },

  problems: [
    /* ================= LEVEL 7: INDEX & QUERY OPTIMIZATION (15 bài) ================= */
    {
      id: 'L7-E1', level: 7, diff: 'easy', type: 'plan', noOuterTx: true,
      noSeqScanOn: 'bench_orders', mustUseIndex: true,
      title: '[EXPLAIN] Tạo B-Tree Index xóa Seq Scan trên bảng 5.000 đơn',
      tags: ['B-Tree', 'EXPLAIN', 'Seq Scan'],
      tables: [],
      prompt: 'Bảng tạm `bench_orders(order_id, customer_id, status, amount, note)` có **5.000 dòng**. Truy vấn mục tiêu lọc **`WHERE customer_id = 42`** (~10 dòng = 0.2%) đang bị `Seq Scan`. Hãy tạo **B-Tree Index** phù hợp để xóa `Seq Scan` trên `bench_orders`!',
      edgeCases: 'Chỉ cần tạo index (hệ thống tự chạy `EXPLAIN ANALYZE` cho `SELECT order_id, status, amount FROM bench_orders WHERE customer_id = 42`).',
      hints: ['CREATE INDEX idx_bench_orders_cust ON bench_orders (customer_id);'],
      setupSql: "CREATE TEMP TABLE bench_orders AS SELECT i AS order_id, 1 + (i % 500) AS customer_id, 'COMPLETED' AS status, (100 + (i % 900))::numeric(10,2) AS amount, repeat('x', 50) AS note FROM generate_series(1, 5000) AS i; ANALYZE bench_orders;",
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.bench_orders;',
      targetQuery: 'SELECT order_id, status, amount FROM bench_orders WHERE customer_id = 42',
      starter: '-- Tạo B-Tree Index cho cột lọc chính\nCREATE INDEX idx_bench_orders_cust ON bench_orders ();\n',
      solution: 'CREATE INDEX idx_bench_orders_cust ON bench_orders (customer_id);',
      explanation: 'Với độ chọn lọc cao (0.2% bảng), B-Tree Index giúp PostgreSQL nhảy thẳng tới ~10 dòng thay vì đọc toàn bộ 5.000 dòng.'
    },
    {
      id: 'L7-E2', level: 7, diff: 'easy', type: 'query', orderMatters: true,
      title: '[Catalog] Kiểm kê toàn bộ Index hiện có trên bảng orders (pg_indexes)',
      tags: ['pg_indexes', 'Metadata'],
      tables: ['orders'],
      prompt: 'Truy vấn `pg_indexes` để liệt kê các index thuộc `schemaname = \'public\'` và `tablename = \'orders\'`. Trả về `indexname, indexdef`, sắp xếp `indexname ASC`.',
      edgeCases: 'Chú ý PostgreSQL tự tạo index cho `PRIMARY KEY` nhưng **không** tự tạo cho cột `FOREIGN KEY`!',
      hints: ["SELECT indexname, indexdef FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'orders'"],
      starter: 'SELECT indexname, indexdef\nFROM pg_indexes\n',
      solution: "SELECT indexname, indexdef\nFROM pg_indexes\nWHERE schemaname = 'public' AND tablename = 'orders'\nORDER BY indexname ASC;",
      explanation: '`pg_indexes` cho bạn thấy ngay định nghĩa đầy đủ của từng index trên production.'
    },
    {
      id: 'L7-E3', level: 7, diff: 'easy', type: 'query', orderMatters: true,
      title: '[Audit] Phát hiện cột FOREIGN KEY chưa có Index trên bảng orders',
      tags: ['pg_constraint', 'pg_index', 'FK'],
      tables: ['orders'],
      prompt: 'PostgreSQL **không tự đánh index cho FK**. Dùng `pg_constraint` (`contype = \'f\'`) + `pg_attribute` + `NOT EXISTS` trên `pg_index` (`indkey[0] = a.attnum`) tìm các cột FK của bảng `orders` **chưa có index dẫn đầu**. Trả về `fk_col`, sắp xếp `fk_col ASC`.',
      edgeCases: 'Dùng `c.conkey[1] = a.attnum` (mỗi FK của `orders` là 1 cột).',
      hints: ["WHERE c.conrelid = 'orders'::regclass AND c.contype = 'f'", 'Kiểm tra NOT EXISTS (SELECT 1 FROM pg_index i WHERE i.indrelid = c.conrelid AND i.indkey[0] = a.attnum).'],
      starter: "SELECT a.attname AS fk_col\nFROM pg_constraint c\nJOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]\nWHERE c.conrelid = 'orders'::regclass AND c.contype = 'f'\n",
      solution: `SELECT a.attname AS fk_col\nFROM pg_constraint c\nJOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]\nWHERE c.conrelid = 'orders'::regclass\n  AND c.contype = 'f'\n  AND NOT EXISTS (\n    SELECT 1 FROM pg_index i\n    WHERE i.indrelid = c.conrelid\n      AND i.indkey[0] = a.attnum\n  )\nORDER BY fk_col ASC;`,
      explanation: 'Thiếu index ở cột FK khiến `JOIN` lớn chậm và `DELETE`/`UPDATE` bảng cha phải quét toàn bộ bảng con!'
    },
    {
      id: 'L7-E4', level: 7, diff: 'easy', type: 'plan', noOuterTx: true, rewriteQuery: true, orderMatters: true,
      noSeqScanOn: 'bench_sarg', mustUseIndex: true,
      title: '[SARGable] Viết lại WHERE DATE_TRUNC để ăn lại B-Tree Index có sẵn',
      tags: ['SARGable', 'DATE_TRUNC', 'Rewrite'],
      tables: [],
      prompt: 'Bảng `bench_sarg(order_id, order_date, amount, note)` đã có sẵn index trên `(order_date)`. Câu gốc `WHERE DATE_TRUNC(\'month\', order_date) = DATE \'2025-02-01\'` bị **Seq Scan**! Hãy **viết lại câu `SELECT`** dùng khoảng nửa mở SARGable để trả về `order_id, order_date, amount` tháng **02/2025**, sắp xếp `order_id ASC`.',
      edgeCases: 'Dùng `>= DATE \'2025-02-01\' AND < DATE \'2025-03-01\'` (không bọc hàm lên `order_date`!).',
      hints: ["WHERE order_date >= DATE '2025-02-01' AND order_date < DATE '2025-03-01'"],
      setupSql: "CREATE TEMP TABLE bench_sarg AS SELECT i AS order_id, DATE '2025-01-01' + (i / 10)::int AS order_date, (50 + (i % 500))::numeric(10,2) AS amount, repeat('n', 50) AS note FROM generate_series(1, 5000) AS i; CREATE INDEX idx_bs_date ON bench_sarg (order_date); ANALYZE bench_sarg;",
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.bench_sarg;',
      starter: "SELECT order_id, order_date, amount\nFROM bench_sarg\nWHERE DATE_TRUNC('month', order_date) = DATE '2025-02-01'\nORDER BY order_id ASC;\n",
      solution: "SELECT order_id, order_date, amount\nFROM bench_sarg\nWHERE order_date >= DATE '2025-02-01'\n  AND order_date < DATE '2025-03-01'\nORDER BY order_id ASC;",
      explanation: 'Bọc cột trong `DATE_TRUNC` làm mất tính SARGable — viết lại khoảng nửa mở giúp PostgreSQL dùng ngay B-Tree Index sẵn có.'
    },
    {
      id: 'L7-M1', level: 7, diff: 'medium', type: 'plan', noOuterTx: true,
      noSeqScanOn: 'bench_comp', mustUseIndex: true,
      title: '[Composite Index] Quy tắc Equality trước, Range sau (Leftmost Prefix)',
      tags: ['Composite Index', 'Leftmost Prefix'],
      tables: [],
      prompt: 'Bảng `bench_comp(order_id, customer_id, order_date, amount, note)` có **5.000 dòng**. Query lọc **`WHERE customer_id = 42 AND order_date >= DATE \'2025-06-01\' AND order_date < DATE \'2025-07-01\'`**. Hãy tạo **Composite Index** đúng thứ tự cột tối ưu (`customer_id` trước, `order_date` sau)!',
      edgeCases: 'Thứ tự `(order_date, customer_id)` sẽ phải quét rộng cả tháng rồi mới lọc khách; `(customer_id, order_date)` nhảy thẳng tới đúng khách & đúng ngày!',
      hints: ['CREATE INDEX idx_bc_cust_date ON bench_comp (customer_id, order_date);'],
      setupSql: "CREATE TEMP TABLE bench_comp AS SELECT i AS order_id, 1 + (i % 200) AS customer_id, DATE '2025-01-01' + (i / 10)::int AS order_date, (100 + i % 300)::numeric(10,2) AS amount, repeat('m', 50) AS note FROM generate_series(1, 5000) AS i; ANALYZE bench_comp;",
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.bench_comp;',
      targetQuery: "SELECT order_id, order_date, amount FROM bench_comp WHERE customer_id = 42 AND order_date >= DATE '2025-06-01' AND order_date < DATE '2025-07-01'",
      starter: 'CREATE INDEX idx_bc_cust_date ON bench_comp ();\n',
      solution: 'CREATE INDEX idx_bc_cust_date ON bench_comp (customer_id, order_date);',
      explanation: 'Quy tắc vàng của B-Tree Composite Index: **cột so sánh bằng (`=`) đứng trước, cột khoảng (`>=`, `<`, `BETWEEN`) đứng sau**.'
    },
    {
      id: 'L7-M2', level: 7, diff: 'medium', type: 'plan', noOuterTx: true,
      noSeqScanOn: 'bench_users', mustUseIndex: true,
      title: '[Expression Index] Tăng tốc tìm kiếm không phân biệt hoa/thường LOWER(email)',
      tags: ['Expression Index', 'LOWER'],
      tables: [],
      prompt: 'Bảng `bench_users(user_id, email, full_name, note)` có **5.000 dòng**. Query tra cứu **`WHERE LOWER(email) = \'user420@sqlab.vn\'`**. Index thường trên `(email)` sẽ bị bỏ qua! Hãy tạo **Expression Index** trên `(LOWER(email))`.',
      edgeCases: 'Biểu thức trong index phải khớp y hệt biểu thức trong mệnh đề `WHERE`.',
      hints: ['CREATE INDEX idx_bu_low_email ON bench_users (LOWER(email));'],
      setupSql: "CREATE TEMP TABLE bench_users AS SELECT i AS user_id, 'User' || i || '@sqlab.vn' AS email, 'Name ' || i AS full_name, repeat('u', 50) AS note FROM generate_series(1, 5000) AS i; ANALYZE bench_users;",
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.bench_users;',
      targetQuery: "SELECT user_id, email, full_name FROM bench_users WHERE LOWER(email) = 'user420@sqlab.vn'",
      starter: 'CREATE INDEX idx_bu_low_email ON bench_users ();\n',
      solution: 'CREATE INDEX idx_bu_low_email ON bench_users (LOWER(email));',
      explanation: 'Expression Index lưu sẵn kết quả `LOWER(email)` trong cây B-Tree, cho phép tra cứu không phân biệt hoa/thường tức thì.'
    },
    {
      id: 'L7-M3', level: 7, diff: 'medium', type: 'plan', noOuterTx: true,
      noSeqScanOn: 'bench_part', mustUseIndex: true,
      title: '[Partial Index] Chỉ đánh Index cho 2% đơn PENDING để nhẹ RAM & Disk',
      tags: ['Partial Index', 'WHERE'],
      tables: [],
      prompt: 'Bảng `bench_part(order_id, status, created_at, note)` có **6.000 dòng**, trong đó **98% là `COMPLETED`**, chỉ **2% là `PENDING`**. Job vận hành liên tục chạy **`WHERE status = \'PENDING\'`**. Hãy tạo **Partial Index** `ON bench_part (order_id) WHERE status = \'PENDING\'`!',
      edgeCases: 'Partial Index nhỏ hơn B-Tree toàn bảng ~50 lần, rất lý tưởng cho queue xử lý đơn chờ.',
      hints: ["CREATE INDEX idx_bp_pending ON bench_part (order_id) WHERE status = 'PENDING';"],
      setupSql: "CREATE TEMP TABLE bench_part AS SELECT i AS order_id, CASE WHEN i % 50 = 0 THEN 'PENDING' ELSE 'COMPLETED' END AS status, DATE '2025-01-01' + (i / 10)::int AS created_at, repeat('p', 50) AS note FROM generate_series(1, 6000) AS i; ANALYZE bench_part;",
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.bench_part;',
      targetQuery: "SELECT order_id, created_at FROM bench_part WHERE status = 'PENDING'",
      starter: "CREATE INDEX idx_bp_pending ON bench_part (order_id)\nWHERE ;\n",
      solution: "CREATE INDEX idx_bp_pending ON bench_part (order_id) WHERE status = 'PENDING';",
      explanation: 'Partial Index loại bỏ 98% dữ liệu không cần thiết khỏi index, tiết kiệm RAM cache và tăng tốc ghi.'
    },
    {
      id: 'L7-M4', level: 7, diff: 'medium', type: 'query', orderMatters: true,
      title: '[EXPLAIN JSON] Tự viết query mổ xẻ file JSON EXPLAIN tìm lỗi ước lượng',
      tags: ['EXPLAIN JSON', 'JSONB'],
      tables: [],
      prompt: 'Cho 1 kế hoạch `EXPLAIN (ANALYZE, FORMAT JSON)` mẫu gồm mảng 3 node trong CTE `nodes(plan)`. Hãy trích `node_type`, `rel_name`, `plan_rows`, `actual_rows`, `removed_rows` và tính `est_ratio = ROUND(GREATEST(plan_rows, actual_rows)::numeric / GREATEST(LEAST(plan_rows, actual_rows), 1), 1)`. Chỉ giữ node có `est_ratio >= 5`, sắp xếp `est_ratio DESC`.',
      edgeCases: 'Ép kiểu `::int` cho `plan_rows`, `actual_rows`, `removed_rows` khi bóc từ `JSONB`.',
      hints: ['Dùng jsonb_array_elements(doc) AS node để bung 3 node.', "COALESCE((node->>'Rows Removed by Filter')::int, 0) AS removed_rows"],
      starter: `WITH sample AS (\n  SELECT '[\n    {"Node Type":"Seq Scan","Relation Name":"orders","Plan Rows":100,"Actual Rows":1200,"Rows Removed by Filter":8800},\n    {"Node Type":"Index Scan","Relation Name":"customers","Plan Rows":10,"Actual Rows":12,"Rows Removed by Filter":0},\n    {"Node Type":"Seq Scan","Relation Name":"events","Plan Rows":50000,"Actual Rows":500,"Rows Removed by Filter":49500}\n  ]'::jsonb AS doc\n)\n`,
      solution: `WITH sample AS (\n  SELECT '[\n    {"Node Type":"Seq Scan","Relation Name":"orders","Plan Rows":100,"Actual Rows":1200,"Rows Removed by Filter":8800},\n    {"Node Type":"Index Scan","Relation Name":"customers","Plan Rows":10,"Actual Rows":12,"Rows Removed by Filter":0},\n    {"Node Type":"Seq Scan","Relation Name":"events","Plan Rows":50000,"Actual Rows":500,"Rows Removed by Filter":49500}\n  ]'::jsonb AS doc\n),\nparsed AS (\n  SELECT node->>'Node Type' AS node_type,\n    node->>'Relation Name' AS rel_name,\n    (node->>'Plan Rows')::int AS plan_rows,\n    (node->>'Actual Rows')::int AS actual_rows,\n    COALESCE((node->>'Rows Removed by Filter')::int, 0) AS removed_rows\n  FROM sample, jsonb_array_elements(doc) AS node\n)\nSELECT node_type, rel_name, plan_rows, actual_rows, removed_rows,\n  ROUND(GREATEST(plan_rows, actual_rows)::numeric / GREATEST(LEAST(plan_rows, actual_rows), 1), 1) AS est_ratio\nFROM parsed\nWHERE GREATEST(plan_rows, actual_rows)::numeric / GREATEST(LEAST(plan_rows, actual_rows), 1) >= 5\nORDER BY est_ratio DESC;`,
      explanation: 'Khi `Plan Rows` lệch >5–10x so với `Actual Rows`, planner dễ chọn sai chiến lược Join (Nested Loop thay vì Hash Join) — cần chạy `ANALYZE`!'
    },
    {
      id: 'L7-H1', level: 7, diff: 'hard', type: 'plan', noOuterTx: true,
      noSeqScanOn: 'bench_cov', mustUseIndexOnly: true,
      title: '[Covering Index] INCLUDE để đạt Index Only Scan (không chạm heap)',
      tags: ['INCLUDE', 'Index Only Scan', 'VACUUM'],
      tables: [],
      prompt: 'Bảng `bench_cov(order_id, customer_id, status, amount, note)` có **5.000 dòng** (đã `VACUUM ANALYZE`). Truy vấn: `SELECT customer_id, status, amount FROM bench_cov WHERE customer_id = 42`. Hãy tạo **Covering Index** dùng mệnh đề **`INCLUDE (status, amount)`** để đạt **`Index Only Scan`**!',
      edgeCases: 'Đưa cột lọc (`customer_id`) vào khóa chính của index, cột chỉ để `SELECT` (`status, amount`) vào `INCLUDE (...)`.',
      hints: ['CREATE INDEX idx_bcov ON bench_cov (customer_id) INCLUDE (status, amount);'],
      setupSql: "CREATE TEMP TABLE bench_cov AS SELECT i AS order_id, 1 + (i % 500) AS customer_id, 'COMPLETED' AS status, (50 + i % 400)::numeric(10,2) AS amount, repeat('c', 80) AS note FROM generate_series(1, 5000) AS i; VACUUM ANALYZE bench_cov;",
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.bench_cov;',
      targetQuery: 'SELECT customer_id, status, amount FROM bench_cov WHERE customer_id = 42',
      starter: 'CREATE INDEX idx_bcov ON bench_cov (customer_id)\nINCLUDE ();\n',
      solution: 'CREATE INDEX idx_bcov ON bench_cov (customer_id) INCLUDE (status, amount);',
      explanation: 'Covering Index kết hợp Visibility Map sạch (`VACUUM`) giúp PostgreSQL trả kết quả trực tiếp từ Index mà không cần nhảy về heap page!'
    },
    {
      id: 'L7-H2', level: 7, diff: 'hard', type: 'plan', noOuterTx: true,
      noSeqScanOn: 'bench_events', mustUseBitmap: true,
      title: '[GIN Index] Tăng tốc lọc JSONB @> trên bảng sự kiện',
      tags: ['GIN', 'JSONB', '@>', 'Bitmap Scan'],
      tables: [],
      prompt: 'Bảng `bench_events(event_id, payload JSONB, note)` có **4.000 dòng** (0.5% chứa `{"utm":"vip_flash"}`). Query dùng toán tử **`WHERE payload @> \'{"utm":"vip_flash"}\'::jsonb`**. Hãy tạo **GIN Index** trên cột `payload` để xóa `Seq Scan`!',
      edgeCases: 'B-Tree không tăng tốc được `@>` trên JSONB; phải dùng `USING gin (payload)`.',
      hints: ['CREATE INDEX idx_bev_gin ON bench_events USING gin (payload);'],
      setupSql: `CREATE TEMP TABLE bench_events AS SELECT i AS event_id, CASE WHEN i % 200 = 0 THEN '{"utm":"vip_flash","device":"mobile"}'::jsonb ELSE jsonb_build_object('utm', 'org_' || (i % 40), 'device', 'desktop') END AS payload, repeat('e', 60) AS note FROM generate_series(1, 4000) AS i; ANALYZE bench_events;`,
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.bench_events;',
      targetQuery: `SELECT event_id, payload->>'device' FROM bench_events WHERE payload @> '{"utm":"vip_flash"}'::jsonb`,
      starter: 'CREATE INDEX idx_bev_gin ON bench_events USING gin ();\n',
      solution: 'CREATE INDEX idx_bev_gin ON bench_events USING gin (payload);',
      explanation: 'GIN Index là vũ khí số 1 cho JSONB `@>` — trong PostgreSQL, GIN thường chạy qua cặp `Bitmap Index Scan` + `Bitmap Heap Scan`.'
    },
    {
      id: 'L7-H3', level: 7, diff: 'hard', type: 'plan', noOuterTx: true,
      noSeqScanOn: 'bench_sort', mustUseIndex: true, noSort: true,
      title: '[Avoid Sort] Composite Index khử bước Sort cho truy vấn ORDER BY LIMIT',
      tags: ['Composite Index', 'ORDER BY', 'LIMIT'],
      tables: [],
      prompt: 'Bảng `bench_sort(id, status, created_at, note)` có **5.000 dòng**. Query lấy 20 dòng mới nhất của đơn `COMPLETED`: `SELECT id, status, created_at FROM bench_sort WHERE status = \'COMPLETED\' ORDER BY created_at DESC LIMIT 20`. Hãy tạo Index loại bỏ hoàn toàn cả **`Seq Scan`** lẫn bước **`Sort`** riêng!',
      edgeCases: 'Nếu chỉ đánh `(status)`, PG vẫn phải sort ~4.000 dòng rồi cắt 20. Đánh `(status, created_at DESC)` giúp PG đọc thẳng 20 dòng đầu!',
      hints: ['CREATE INDEX idx_bsort ON bench_sort (status, created_at DESC);'],
      setupSql: "CREATE TEMP TABLE bench_sort AS SELECT i AS id, CASE WHEN i % 5 = 0 THEN 'PENDING' ELSE 'COMPLETED' END AS status, TIMESTAMPTZ '2025-01-01 00:00:00+00' + (i || ' minutes')::interval AS created_at, repeat('s', 60) AS note FROM generate_series(1, 5000) AS i; ANALYZE bench_sort;",
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.bench_sort;',
      targetQuery: "SELECT id, status, created_at FROM bench_sort WHERE status = 'COMPLETED' ORDER BY created_at DESC LIMIT 20",
      starter: 'CREATE INDEX idx_bsort ON bench_sort ();\n',
      solution: 'CREATE INDEX idx_bsort ON bench_sort (status, created_at DESC);',
      explanation: 'Khi index khớp cả `WHERE` (bằng) lẫn `ORDER BY` (cùng chiều), PostgreSQL dừng ngay sau khi lấy đủ `LIMIT 20` mà không tốn 1 byte bộ nhớ `Sort`.'
    },
    {
      id: 'L7-C1', level: 7, diff: 'combo', type: 'query', orderMatters: true,
      title: '[Anti Join] Tìm khách hàng chưa có đơn bằng NOT EXISTS (an toàn NULL)',
      tags: ['NOT EXISTS', 'Anti Join', 'NULL'],
      tables: ['customers', 'orders'],
      prompt: 'Thay vì `NOT IN (subquery)` (dễ lỗi im lặng khi subquery dính `NULL` và khó tối ưu thành Anti Join), hãy viết **`NOT EXISTS`** tìm các khách trong `customers` chưa từng có đơn nào (`orders`, **tính cả mọi status**). Trả về `customer_id, full_name`, sắp xếp `customer_id ASC`.',
      edgeCases: 'Trong `pg_roadmap`, khách `8` và `9` chưa bao giờ đặt đơn.',
      hints: ['WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id)'],
      starter: 'SELECT c.customer_id, c.full_name\nFROM customers c\n',
      solution: `SELECT c.customer_id, c.full_name\nFROM customers c\nWHERE NOT EXISTS (\n  SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id\n)\nORDER BY c.customer_id ASC;`,
      explanation: 'PostgreSQL biên dịch `NOT EXISTS` thành `Hash Anti Join` / `Merge Anti Join` nhanh và miễn nhiễm 100% với bẫy `NULL` của `NOT IN`.'
    },
    {
      id: 'L7-C2', level: 7, diff: 'combo', type: 'query', orderMatters: true,
      title: '[Diagnostics] Phát hiện Index trùng tiền tố (Redundant Index) từ pg_indexes',
      tags: ['pg_indexes', 'Optimization'],
      tables: [],
      prompt: 'Cho CTE `idxs(idx_name, cols)` mô phỏng danh sách cột của 4 index trên cùng 1 bảng (`idx_a: [cust_id]`, `idx_b: [cust_id, ord_date]`, `idx_c: [ord_date]`, `idx_d: [cust_id, ord_date, status]`). Hãy tìm các index **dư thừa** vì có 1 index khác **dài hơn và chứa y hệt tiền tố** (`b.cols LIKE a.cols || \',%\'`). Trả về `redundant_idx, covered_by`, sắp xếp `redundant_idx ASC, covered_by ASC`.',
      edgeCases: 'Ví dụ `idx_a (cust_id)` được bao bởi cả `idx_b` và `idx_d` (vì theo Leftmost Prefix, `idx_b`/`idx_d` đã phục vụ được truy vấn chỉ lọc `cust_id`!).',
      hints: ["JOIN idxs b ON b.idx_name <> a.idx_name AND b.cols LIKE a.cols || ',%'"],
      starter: `WITH idxs(idx_name, cols) AS (\n  VALUES\n    ('idx_a', 'cust_id'),\n    ('idx_b', 'cust_id,ord_date'),\n    ('idx_c', 'ord_date'),\n    ('idx_d', 'cust_id,ord_date,status')\n)\n`,
      solution: `WITH idxs(idx_name, cols) AS (\n  VALUES\n    ('idx_a', 'cust_id'),\n    ('idx_b', 'cust_id,ord_date'),\n    ('idx_c', 'ord_date'),\n    ('idx_d', 'cust_id,ord_date,status')\n)\nSELECT a.idx_name AS redundant_idx, b.idx_name AS covered_by\nFROM idxs a\nJOIN idxs b ON b.idx_name <> a.idx_name AND b.cols LIKE a.cols || ',%'\nORDER BY redundant_idx ASC, covered_by ASC;`,
      explanation: 'Dọn dẹp index dư thừa trên bảng ghi nhiều giúp giảm tải WAL, giảm RAM index cache và tăng tốc `INSERT`/`UPDATE`.'
    },
    {
      id: 'L7-R1', level: 7, diff: 'real', type: 'plan', noOuterTx: true,
      noSeqScanOn: 'bench_report', mustUseIndex: true,
      title: '[Thực tế] Báo cáo tuần chậm vì Seq Scan: Thiết kế Partial Composite Index (sql.xlsx)',
      tags: ['Partial Index', 'Composite Index', 'EXPLAIN'],
      tables: [],
      prompt: 'Đúng chuẩn `sql.xlsx` Level 7: bảng báo cáo `bench_report(order_id, customer_id, order_date, status, is_test, net_rev, note)` có **6.000 dòng**. Báo cáo chạy `WHERE status = \'COMPLETED\' AND is_test = 0 AND order_date >= DATE \'2025-06-01\' AND order_date < DATE \'2025-06-08\'` đang bị `Seq Scan`. Hãy tạo **Partial Composite Index** tối ưu `(order_date, customer_id) WHERE status = \'COMPLETED\' AND is_test = 0`!',
      edgeCases: 'Index chỉ chứa dòng sạch (`COMPLETED & is_test = 0`), vừa nhỏ gọn vừa bao trọn khoảng ngày báo cáo.',
      hints: ["CREATE INDEX idx_br_rep ON bench_report (order_date, customer_id) WHERE status = 'COMPLETED' AND is_test = 0;"],
      setupSql: "CREATE TEMP TABLE bench_report AS SELECT i AS order_id, 1 + (i % 400) AS customer_id, DATE '2025-01-01' + (i / 10)::int AS order_date, CASE WHEN i % 10 = 0 THEN 'CANCELLED' ELSE 'COMPLETED' END AS status, CASE WHEN i % 40 = 0 THEN 1 ELSE 0 END AS is_test, (100 + i % 800)::numeric(10,2) AS net_rev, repeat('z', 60) AS note FROM generate_series(1, 6000) AS i; ANALYZE bench_report;",
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.bench_report;',
      targetQuery: "SELECT order_id, customer_id, order_date, net_rev FROM bench_report WHERE status = 'COMPLETED' AND is_test = 0 AND order_date >= DATE '2025-06-01' AND order_date < DATE '2025-06-08'",
      starter: "CREATE INDEX idx_br_rep ON bench_report ()\nWHERE status = 'COMPLETED' AND is_test = 0;\n",
      solution: "CREATE INDEX idx_br_rep ON bench_report (order_date, customer_id) WHERE status = 'COMPLETED' AND is_test = 0;",
      explanation: 'Với bảng fact/order lớn, Partial Composite Index khớp đúng điều kiện lọc BI (`COMPLETED & is_test = 0`) giảm mạnh kích thước index và tốc độ I/O.'
    },
    {
      id: 'L7-R2', level: 7, diff: 'real', type: 'plan', noOuterTx: true, rewriteQuery: true, orderMatters: true,
      noSeqScanOn: 'bench_ev2', mustUseIndex: true,
      title: '[Thực tế] Sửa truy vấn lọc email + ngày không ăn Index có sẵn',
      tags: ['SARGable', 'Expression Index', 'TIMESTAMPTZ'],
      tables: [],
      prompt: 'Bảng `bench_ev2(event_id, email, event_time, action, note)` đã có **2 index**: `(LOWER(email))` và `(event_time)`. Truy vấn cũ `WHERE LOWER(TRIM(email)) = \'user142@sqlab.vn\' AND TO_CHAR(event_time, \'YYYY-MM-DD\') = \'2025-03-10\'` bị **Seq Scan**! Hãy sửa lại đúng SARGable trả `event_id, email, action` (sắp xếp `event_id ASC`) để PostgreSQL dùng lại Index.',
      edgeCases: 'Bỏ `TRIM` (để khớp Expression Index `LOWER(email)`) và đổi `TO_CHAR` sang khoảng nửa mở `>= TIMESTAMPTZ \'2025-03-10 00:00:00+00\' AND < TIMESTAMPTZ \'2025-03-11 00:00:00+00\'`.',
      hints: ["WHERE LOWER(email) = 'user142@sqlab.vn' AND event_time >= TIMESTAMPTZ '2025-03-10 00:00:00+00' AND event_time < TIMESTAMPTZ '2025-03-11 00:00:00+00'"],
      setupSql: "CREATE TEMP TABLE bench_ev2 AS SELECT i AS event_id, 'User' || (i % 500) || '@sqlab.vn' AS email, TIMESTAMPTZ '2025-01-01 00:00:00+00' + (i || ' hours')::interval AS event_time, 'click' AS action, repeat('v', 50) AS note FROM generate_series(1, 5000) AS i; CREATE INDEX idx_ev2_em ON bench_ev2 (LOWER(email)); CREATE INDEX idx_ev2_ts ON bench_ev2 (event_time); ANALYZE bench_ev2;",
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.bench_ev2;',
      starter: "SELECT event_id, email, action\nFROM bench_ev2\nWHERE LOWER(TRIM(email)) = 'user142@sqlab.vn'\n  AND TO_CHAR(event_time, 'YYYY-MM-DD') = '2025-03-10'\nORDER BY event_id ASC;\n",
      solution: "SELECT event_id, email, action\nFROM bench_ev2\nWHERE LOWER(email) = 'user142@sqlab.vn'\n  AND event_time >= TIMESTAMPTZ '2025-03-10 00:00:00+00'\n  AND event_time < TIMESTAMPTZ '2025-03-11 00:00:00+00'\nORDER BY event_id ASC;",
      explanation: 'Khi index có sẵn mà query vẫn `Seq Scan`, 90% do bọc thêm hàm (`TRIM`, `TO_CHAR`, `DATE_TRUNC`) làm gãy liên kết với biểu thức index.'
    },

    /* ================= LEVEL 8: VIEWS, FUNCTIONS, PROCEDURES & TRIGGERS (15 bài) ================= */
    {
      id: 'L8-E1', level: 8, diff: 'easy', type: 'state', noOuterTx: true,
      title: '[VIEW] Tạo VIEW ph_v_clean_orders tổng hợp doanh thu từng đơn sạch',
      tags: ['VIEW', 'CTE'],
      tables: ['orders', 'order_items'],
      prompt: 'Tạo `VIEW ph_v_clean_orders` gồm `order_id, customer_id, order_date, net_rev` (chỉ lấy đơn `COMPLETED & is_test = 0`, `net_rev = ROUND(SUM(oi.qty * oi.unit_price * (1 - COALESCE(o.discount_pct,0)/100.0))::numeric, 2)`).',
      edgeCases: 'Dùng `CREATE OR REPLACE VIEW` để chạy lại an toàn.',
      hints: ['CREATE OR REPLACE VIEW ph_v_clean_orders AS SELECT o.order_id, ... GROUP BY ...;'],
      cleanupSql: 'DROP VIEW IF EXISTS ph_v_clean_orders;',
      verifySql: 'SELECT order_id, customer_id, order_date, net_rev FROM ph_v_clean_orders ORDER BY order_id;',
      starter: 'CREATE OR REPLACE VIEW ph_v_clean_orders AS\n\n',
      solution: `CREATE OR REPLACE VIEW ph_v_clean_orders AS\nSELECT o.order_id, o.customer_id, o.order_date,\n  ROUND(SUM(oi.qty * oi.unit_price * (1 - COALESCE(o.discount_pct, 0) / 100.0))::numeric, 2) AS net_rev\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nWHERE o.status = 'COMPLETED' AND o.is_test = 0\nGROUP BY o.order_id, o.customer_id, o.order_date;`,
      explanation: 'VIEW giúp tập trung định nghĩa business logic sạch ở 1 chỗ duy nhất cho mọi analyst & tool BI dùng chung.'
    },
    {
      id: 'L8-E2', level: 8, diff: 'easy', type: 'state', noOuterTx: true,
      title: '[SQL Function] Hàm ph_fn_net_amount IMMUTABLE tính tiền sau giảm giá',
      tags: ['FUNCTION', 'IMMUTABLE'],
      tables: [],
      prompt: 'Tạo hàm SQL `ph_fn_net_amount(gross NUMERIC, disc_pct NUMERIC) RETURNS NUMERIC` gắn **`IMMUTABLE`**, công thức `ROUND(gross * (1 - COALESCE(disc_pct, 0) / 100.0), 2)`.',
      edgeCases: 'Nhớ bọc `COALESCE(disc_pct, 0)` để đầu vào `NULL` không làm cả kết quả biến thành `NULL`!',
      hints: ['LANGUAGE sql IMMUTABLE AS $$ SELECT ROUND(gross * (1 - COALESCE(disc_pct, 0) / 100.0), 2); $$;'],
      cleanupSql: 'DROP FUNCTION IF EXISTS ph_fn_net_amount(NUMERIC, NUMERIC);',
      verifySql: 'SELECT ph_fn_net_amount(1000, 10) AS a, ph_fn_net_amount(500, NULL) AS b, ph_fn_net_amount(250, 15) AS c;',
      starter: 'CREATE OR REPLACE FUNCTION ph_fn_net_amount(gross NUMERIC, disc_pct NUMERIC)\nRETURNS NUMERIC LANGUAGE sql IMMUTABLE AS $$\n  \n$$;\n',
      solution: `CREATE OR REPLACE FUNCTION ph_fn_net_amount(gross NUMERIC, disc_pct NUMERIC)\nRETURNS NUMERIC LANGUAGE sql IMMUTABLE AS $$\n  SELECT ROUND(gross * (1 - COALESCE(disc_pct, 0) / 100.0), 2);\n$$;`,
      explanation: 'SQL Function đơn giản + `IMMUTABLE` có thể được PostgreSQL planner tự inline trực tiếp vào câu query để chạy cực nhanh.'
    },
    {
      id: 'L8-E3', level: 8, diff: 'easy', type: 'state', noOuterTx: true,
      title: '[VIEW Check Option] WITH CHECK OPTION chặn chèn sai qua VIEW',
      tags: ['VIEW', 'WITH CHECK OPTION'],
      tables: [],
      prompt: 'Tạo bảng `ph_prod_src(id INT PRIMARY KEY, name TEXT, is_active INT)` và view `ph_v_active_prod` lọc `WHERE is_active = 1` có **`WITH CHECK OPTION`**, rồi thử `INSERT INTO ph_v_active_prod VALUES (2, \'Ngừng bán\', 0)` để kiểm chứng PostgreSQL chặn lại!',
      edgeCases: 'Bài đạt `Accepted` khi DB báo lỗi `WITH CHECK OPTION`.',
      hints: ['CREATE VIEW ph_v_active_prod AS SELECT id, name, is_active FROM ph_prod_src WHERE is_active = 1 WITH CHECK OPTION;'],
      setupSql: "CREATE TABLE ph_prod_src (id INT PRIMARY KEY, name TEXT, is_active INT); INSERT INTO ph_prod_src VALUES (1, 'Đang bán', 1);",
      cleanupSql: 'DROP VIEW IF EXISTS ph_v_active_prod; DROP TABLE IF EXISTS ph_prod_src;',
      expectErrorRe: 'check option',
      starter: "CREATE OR REPLACE VIEW ph_v_active_prod AS\nSELECT id, name, is_active FROM ph_prod_src WHERE is_active = 1\nWITH CHECK OPTION;\nINSERT INTO ph_v_active_prod VALUES (2, 'Ngừng bán', 0);\n",
      solution: `CREATE OR REPLACE VIEW ph_v_active_prod AS\nSELECT id, name, is_active FROM ph_prod_src WHERE is_active = 1\nWITH CHECK OPTION;\nINSERT INTO ph_v_active_prod VALUES (2, 'Ngừng bán', 0);`,
      explanation: '`WITH CHECK OPTION` ngăn người dùng chèn/sửa qua view những dòng tự động "biến mất" khỏi chính view đó.'
    },
    {
      id: 'L8-E4', level: 8, diff: 'easy', type: 'query', orderMatters: true,
      title: '[Catalog] Phân biệt Volatility (IMMUTABLE/STABLE/VOLATILE) qua pg_proc',
      tags: ['pg_proc', 'Volatility'],
      tables: [],
      prompt: 'Truy vấn `pg_proc` lọc 3 hàm built-in `\'lower\'`, `\'now\'`, `\'random\'` (trong schema `pg_catalog`, `pronargs <= 1`) lấy `proname, provolatile` (`i`/`s`/`v`), dùng `DISTINCT` tránh trùng overload. Sắp xếp `proname ASC, provolatile ASC`.',
      edgeCases: '`lower(text)` = `i` (IMMUTABLE), `now()` = `s` (STABLE), `random()` = `v` (VOLATILE).',
      hints: ["JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'pg_catalog' AND p.proname IN ('lower','now','random')"],
      starter: "SELECT DISTINCT p.proname, p.provolatile\nFROM pg_proc p\nJOIN pg_namespace n ON n.oid = p.pronamespace\n",
      solution: `SELECT DISTINCT p.proname, p.provolatile\nFROM pg_proc p\nJOIN pg_namespace n ON n.oid = p.pronamespace\nWHERE n.nspname = 'pg_catalog'\n  AND p.proname IN ('lower', 'now', 'random')\n  AND p.pronargs <= 1\nORDER BY p.proname ASC, p.provolatile ASC;`,
      explanation: 'Hiểu đúng `IMMUTABLE` / `STABLE` / `VOLATILE` giúp tránh tạo sai function không dùng được cho index hoặc sai cache.'
    },
    {
      id: 'L8-M1', level: 8, diff: 'medium', type: 'state', noOuterTx: true,
      title: '[Materialized View] Tạo & REFRESH Materialized View khi dữ liệu gốc đổi',
      tags: ['MATERIALIZED VIEW', 'REFRESH'],
      tables: [],
      prompt: 'Bảng `ph_mv_src(month_key TEXT, amt NUMERIC)` có `(\'2026-01\', 100)`. Hãy tạo `MATERIALIZED VIEW ph_mv_rev AS SELECT month_key, SUM(amt) AS total_amt FROM ph_mv_src GROUP BY month_key;`, sau đó `INSERT INTO ph_mv_src VALUES (\'2026-01\', 250), (\'2026-02\', 400);` và nhớ **`REFRESH MATERIALIZED VIEW ph_mv_rev;`**!',
      edgeCases: 'Nếu quên `REFRESH`, `ph_mv_rev` sẽ vẫn hiển thị số liệu cũ (`100`)!',
      hints: ['REFRESH MATERIALIZED VIEW ph_mv_rev;'],
      setupSql: "CREATE TABLE ph_mv_src (month_key TEXT, amt NUMERIC); INSERT INTO ph_mv_src VALUES ('2026-01', 100);",
      cleanupSql: 'DROP MATERIALIZED VIEW IF EXISTS ph_mv_rev; DROP TABLE IF EXISTS ph_mv_src;',
      verifySql: 'SELECT month_key, total_amt FROM ph_mv_rev ORDER BY month_key;',
      starter: "CREATE MATERIALIZED VIEW ph_mv_rev AS\nSELECT month_key, SUM(amt) AS total_amt FROM ph_mv_src GROUP BY month_key;\nINSERT INTO ph_mv_src VALUES ('2026-01', 250), ('2026-02', 400);\n",
      solution: `CREATE MATERIALIZED VIEW ph_mv_rev AS\nSELECT month_key, SUM(amt) AS total_amt FROM ph_mv_src GROUP BY month_key;\nINSERT INTO ph_mv_src VALUES ('2026-01', 250), ('2026-02', 400);\nREFRESH MATERIALIZED VIEW ph_mv_rev;`,
      explanation: 'Materialized View lưu snapshot kết quả vật lý nên **không tự cập nhật** — phải chủ động gọi `REFRESH` theo lịch.'
    },
    {
      id: 'L8-M2', level: 8, diff: 'medium', type: 'state', noOuterTx: true,
      title: '[PL/pgSQL] Hàm phân hạng khách hàng ph_fn_tier dùng IF/ELSIF',
      tags: ['PL/pgSQL', 'IF/ELSIF'],
      tables: [],
      prompt: 'Tạo hàm PL/pgSQL `ph_fn_tier(spend NUMERIC) RETURNS TEXT`: `>= 5000` → `\'Enterprise\'`, `>= 1000` → `\'VIP\'`, còn lại (kể cả `NULL`) → `\'Standard\'`.',
      edgeCases: 'Dùng `COALESCE(spend, 0)` hoặc đặt nhánh `IF spend IS NULL THEN RETURN \'Standard\';`.',
      hints: ['LANGUAGE plpgsql IMMUTABLE AS $$ BEGIN IF ... ELSIF ... ELSE ... END IF; END; $$;'],
      cleanupSql: 'DROP FUNCTION IF EXISTS ph_fn_tier(NUMERIC);',
      verifySql: 'SELECT ph_fn_tier(6000) AS t1, ph_fn_tier(1500) AS t2, ph_fn_tier(200) AS t3, ph_fn_tier(NULL) AS t4;',
      starter: 'CREATE OR REPLACE FUNCTION ph_fn_tier(spend NUMERIC)\nRETURNS TEXT LANGUAGE plpgsql IMMUTABLE AS $$\nBEGIN\n  \nEND;\n$$;\n',
      solution: `CREATE OR REPLACE FUNCTION ph_fn_tier(spend NUMERIC)\nRETURNS TEXT LANGUAGE plpgsql IMMUTABLE AS $$\nBEGIN\n  IF COALESCE(spend, 0) >= 5000 THEN\n    RETURN 'Enterprise';\n  ELSIF COALESCE(spend, 0) >= 1000 THEN\n    RETURN 'VIP';\n  ELSE\n    RETURN 'Standard';\n  END IF;\nEND;\n$$;`,
      explanation: 'Khối `IF ... ELSIF ... ELSE ... END IF` trong PL/pgSQL cho phép đóng gói rule phân loại có tham số rõ ràng.'
    },
    {
      id: 'L8-M3', level: 8, diff: 'medium', type: 'state', noOuterTx: true,
      title: '[Set-Returning Function] Hàm trả về bảng (RETURNS TABLE) lọc fact_orders',
      tags: ['RETURNS TABLE', 'FUNCTION'],
      tables: ['fact_orders'],
      prompt: 'Tạo SQL function `ph_fn_big_orders(p_min NUMERIC)` trả về `TABLE(order_id INT, customer_id INT, net_revenue NUMERIC)` gồm các dòng `fact_orders` có `net_revenue >= p_min`, sắp xếp `order_id ASC`.',
      edgeCases: 'Dùng `RETURNS TABLE (...)` để gọi trực tiếp trong mệnh đề `FROM ph_fn_big_orders(700)`!',
      hints: ['SELECT f.order_id, f.customer_id, f.net_revenue FROM fact_orders f WHERE f.net_revenue >= p_min ORDER BY f.order_id;'],
      cleanupSql: 'DROP FUNCTION IF EXISTS ph_fn_big_orders(NUMERIC);',
      verifySql: 'SELECT order_id, customer_id, net_revenue FROM ph_fn_big_orders(700) ORDER BY order_id;',
      starter: 'CREATE OR REPLACE FUNCTION ph_fn_big_orders(p_min NUMERIC)\nRETURNS TABLE(order_id INT, customer_id INT, net_revenue NUMERIC)\nLANGUAGE sql STABLE AS $$\n  \n$$;\n',
      solution: `CREATE OR REPLACE FUNCTION ph_fn_big_orders(p_min NUMERIC)\nRETURNS TABLE(order_id INT, customer_id INT, net_revenue NUMERIC)\nLANGUAGE sql STABLE AS $$\n  SELECT f.order_id, f.customer_id, f.net_revenue\n  FROM fact_orders f\n  WHERE f.net_revenue >= p_min\n  ORDER BY f.order_id;\n$$;`,
      explanation: 'Khác `VIEW`, Set-Returning Function nhận được **tham số động** — cực tiện cho truy vấn tham số hóa.'
    },
    {
      id: 'L8-M4', level: 8, diff: 'medium', type: 'state', noOuterTx: true,
      title: '[PROCEDURE] Tạo Stored Procedure chuyển số dư & gọi CALL',
      tags: ['PROCEDURE', 'CALL', 'RAISE'],
      tables: [],
      prompt: 'Trên bảng `ph_bank(id INT PRIMARY KEY, bal INT)` có `(1, 1000), (2, 500)`: tạo `PROCEDURE ph_sp_move(p_from INT, p_to INT, p_amt INT)` trừ `p_amt` ở `p_from`, cộng vào `p_to` (ném `RAISE EXCEPTION` nếu không đủ tiền), rồi gọi **`CALL ph_sp_move(1, 2, 250);`**.',
      edgeCases: 'Nhớ gọi `PROCEDURE` bằng **`CALL`**, không phải `SELECT`!',
      hints: ['SELECT bal INTO v_bal FROM ph_bank WHERE id = p_from;', 'IF v_bal < p_amt THEN RAISE EXCEPTION ...; END IF;'],
      setupSql: 'CREATE TABLE ph_bank (id INT PRIMARY KEY, bal INT NOT NULL); INSERT INTO ph_bank VALUES (1, 1000), (2, 500);',
      cleanupSql: 'DROP PROCEDURE IF EXISTS ph_sp_move(INT, INT, INT); DROP TABLE IF EXISTS ph_bank;',
      verifySql: 'SELECT id, bal FROM ph_bank ORDER BY id;',
      starter: 'CREATE OR REPLACE PROCEDURE ph_sp_move(p_from INT, p_to INT, p_amt INT)\nLANGUAGE plpgsql AS $$\nDECLARE\n  v_bal INT;\nBEGIN\n  \nEND;\n$$;\nCALL ph_sp_move(1, 2, 250);\n',
      solution: `CREATE OR REPLACE PROCEDURE ph_sp_move(p_from INT, p_to INT, p_amt INT)\nLANGUAGE plpgsql AS $$\nDECLARE\n  v_bal INT;\nBEGIN\n  SELECT bal INTO v_bal FROM ph_bank WHERE id = p_from;\n  IF v_bal IS NULL OR v_bal < p_amt THEN\n    RAISE EXCEPTION 'Không đủ số dư ở tài khoản %', p_from;\n  END IF;\n  UPDATE ph_bank SET bal = bal - p_amt WHERE id = p_from;\n  UPDATE ph_bank SET bal = bal + p_amt WHERE id = p_to;\nEND;\n$$;\nCALL ph_sp_move(1, 2, 250);`,
      explanation: 'Stored Procedure (`CALL`) phù hợp cho tác vụ nghiệp vụ/ETL có tác dụng phụ ghi dữ liệu hoặc quản lý transaction.'
    },
    {
      id: 'L8-H1', level: 8, diff: 'hard', type: 'state', noOuterTx: true,
      title: '[BEFORE Trigger] Tự chuẩn hóa email & đếm phiên bản khi UPDATE',
      tags: ['TRIGGER', 'BEFORE UPDATE', 'NEW'],
      tables: [],
      prompt: 'Trên bảng `ph_cust_t(id INT PRIMARY KEY, email TEXT, rev INT DEFAULT 1)`: viết `ph_fn_norm_cust()` + `BEFORE UPDATE` trigger `ph_trg_norm_cust` tự chuyển `NEW.email := LOWER(TRIM(NEW.email))` và tăng `NEW.rev := OLD.rev + 1`. Sau đó chạy `UPDATE ph_cust_t SET email = \'  AN@SQLAB.VN \' WHERE id = 1;`.',
      edgeCases: '`BEFORE` trigger **bắt buộc** kết thúc bằng **`RETURN NEW;`** (nếu `RETURN NULL` thì dòng sẽ bị hủy không UPDATE!).',
      hints: ['NEW.email := LOWER(TRIM(NEW.email)); NEW.rev := OLD.rev + 1; RETURN NEW;'],
      setupSql: "CREATE TABLE ph_cust_t (id INT PRIMARY KEY, email TEXT, rev INT DEFAULT 1); INSERT INTO ph_cust_t VALUES (1, 'old@sqlab.vn', 1);",
      cleanupSql: 'DROP TRIGGER IF EXISTS ph_trg_norm_cust ON ph_cust_t; DROP FUNCTION IF EXISTS ph_fn_norm_cust(); DROP TABLE IF EXISTS ph_cust_t;',
      verifySql: 'SELECT id, email, rev FROM ph_cust_t ORDER BY id;',
      starter: 'CREATE OR REPLACE FUNCTION ph_fn_norm_cust()\nRETURNS TRIGGER LANGUAGE plpgsql AS $$\nBEGIN\n  \nEND;\n$$;\n',
      solution: `CREATE OR REPLACE FUNCTION ph_fn_norm_cust()\nRETURNS TRIGGER LANGUAGE plpgsql AS $$\nBEGIN\n  NEW.email := LOWER(TRIM(NEW.email));\n  NEW.rev := OLD.rev + 1;\n  RETURN NEW;\nEND;\n$$;\nCREATE TRIGGER ph_trg_norm_cust\nBEFORE UPDATE ON ph_cust_t\nFOR EACH ROW EXECUTE FUNCTION ph_fn_norm_cust();\nUPDATE ph_cust_t SET email = '  AN@SQLAB.VN ' WHERE id = 1;`,
      explanation: '`BEFORE` trigger cho phép biến đổi giá trị cột ngay trước khi dòng được ghi xuống disk.'
    },
    {
      id: 'L8-H2', level: 8, diff: 'hard', type: 'state', noOuterTx: true,
      title: '[AFTER Audit Trigger] Ghi vết INSERT/UPDATE/DELETE dùng TG_OP, OLD, NEW',
      tags: ['TRIGGER', 'Audit Log', 'TG_OP'],
      tables: [],
      prompt: 'Trên `ph_sal(emp_id INT PRIMARY KEY, salary INT)` và bảng log `ph_sal_audit(id SERIAL PRIMARY KEY, op TEXT, emp_id INT, old_sal INT, new_sal INT)`: tạo `AFTER INSERT OR UPDATE OR DELETE` trigger ghi lịch sử thay đổi lương (`OLD.salary`, `NEW.salary`). Chạy lần lượt: INSERT `(1, 1000)`, UPDATE lên `1500`, DELETE `1`.',
      edgeCases: 'Khi `INSERT` thì `OLD` là `NULL`; khi `DELETE` thì `NEW` là `NULL`! Dùng `COALESCE(NEW.emp_id, OLD.emp_id)`.',
      hints: ['IF TG_OP = \'INSERT\' THEN ... ELSIF TG_OP = \'UPDATE\' THEN ... ELSE ... END IF;'],
      setupSql: 'CREATE TABLE ph_sal (emp_id INT PRIMARY KEY, salary INT); CREATE TABLE ph_sal_audit (id SERIAL PRIMARY KEY, op TEXT, emp_id INT, old_sal INT, new_sal INT);',
      cleanupSql: 'DROP TRIGGER IF EXISTS ph_trg_sal_audit ON ph_sal; DROP FUNCTION IF EXISTS ph_fn_sal_audit(); DROP TABLE IF EXISTS ph_sal_audit, ph_sal;',
      verifySql: 'SELECT op, emp_id, old_sal, new_sal FROM ph_sal_audit ORDER BY id;',
      starter: 'CREATE OR REPLACE FUNCTION ph_fn_sal_audit()\nRETURNS TRIGGER LANGUAGE plpgsql AS $$\nBEGIN\n  \nEND;\n$$;\n',
      solution: `CREATE OR REPLACE FUNCTION ph_fn_sal_audit()\nRETURNS TRIGGER LANGUAGE plpgsql AS $$\nBEGIN\n  IF TG_OP = 'INSERT' THEN\n    INSERT INTO ph_sal_audit (op, emp_id, old_sal, new_sal) VALUES (TG_OP, NEW.emp_id, NULL, NEW.salary);\n  ELSIF TG_OP = 'UPDATE' THEN\n    INSERT INTO ph_sal_audit (op, emp_id, old_sal, new_sal) VALUES (TG_OP, NEW.emp_id, OLD.salary, NEW.salary);\n  ELSE\n    INSERT INTO ph_sal_audit (op, emp_id, old_sal, new_sal) VALUES (TG_OP, OLD.emp_id, OLD.salary, NULL);\n  END IF;\n  RETURN NULL;\nEND;\n$$;\nCREATE TRIGGER ph_trg_sal_audit\nAFTER INSERT OR UPDATE OR DELETE ON ph_sal\nFOR EACH ROW EXECUTE FUNCTION ph_fn_sal_audit();\nINSERT INTO ph_sal VALUES (1, 1000);\nUPDATE ph_sal SET salary = 1500 WHERE emp_id = 1;\nDELETE FROM ph_sal WHERE emp_id = 1;`,
      explanation: 'Mẫu audit trigger kinh điển bảo vệ dữ liệu tài chính/nhân sự không thể bị sửa lén không dấu vết.'
    },
    {
      id: 'L8-H3', level: 8, diff: 'hard', type: 'state', noOuterTx: true,
      title: '[PL/pgSQL EXCEPTION] Bắt lỗi division_by_zero an toàn trong Function',
      tags: ['EXCEPTION', 'PL/pgSQL'],
      tables: [],
      prompt: 'Tạo hàm PL/pgSQL `ph_fn_safe_pct(num NUMERIC, den NUMERIC) RETURNS NUMERIC` tính `ROUND(num * 100.0 / den, 2)` và dùng khối **`EXCEPTION WHEN division_by_zero THEN RETURN NULL;`** để không bao giờ crash khi `den = 0`!',
      edgeCases: 'Trong thực tế, `NULLIF(den, 0)` nhanh hơn `EXCEPTION` (vì `EXCEPTION` tạo subtransaction nội bộ!), bài này giúp bạn nắm cú pháp bắt lỗi PL/pgSQL.',
      hints: ['BEGIN RETURN ROUND(num * 100.0 / den, 2); EXCEPTION WHEN division_by_zero THEN RETURN NULL; END;'],
      cleanupSql: 'DROP FUNCTION IF EXISTS ph_fn_safe_pct(NUMERIC, NUMERIC);',
      verifySql: 'SELECT ph_fn_safe_pct(3, 4) AS p1, ph_fn_safe_pct(5, 0) AS p2, ph_fn_safe_pct(1, 3) AS p3;',
      starter: 'CREATE OR REPLACE FUNCTION ph_fn_safe_pct(num NUMERIC, den NUMERIC)\nRETURNS NUMERIC LANGUAGE plpgsql IMMUTABLE AS $$\nBEGIN\n  \nEND;\n$$;\n',
      solution: `CREATE OR REPLACE FUNCTION ph_fn_safe_pct(num NUMERIC, den NUMERIC)\nRETURNS NUMERIC LANGUAGE plpgsql IMMUTABLE AS $$\nBEGIN\n  RETURN ROUND(num * 100.0 / den, 2);\nEXCEPTION\n  WHEN division_by_zero THEN\n    RETURN NULL;\nEND;\n$$;`,
      explanation: 'Mẹo hiệu năng PG: dùng `EXCEPTION` cho lỗi hiếm, còn chia 0 hàng loạt trong query lớn nên ưu tiên `NULLIF(den, 0)`!'
    },
    {
      id: 'L8-C1', level: 8, diff: 'combo', type: 'state', noOuterTx: true,
      title: '[Combo] Procedure đặt hàng an toàn dùng UPDATE ... RETURNING + Log',
      tags: ['PROCEDURE', 'RETURNING', 'IF'],
      tables: [],
      prompt: 'Trên `ph_inv(pid INT PRIMARY KEY, stock INT)` có `(1, 10)` và `ph_ord_log(oid INT PRIMARY KEY, pid INT, qty INT, rem_stock INT)`: tạo `PROCEDURE ph_sp_place(p_oid INT, p_pid INT, p_qty INT)` trừ kho bằng **`UPDATE ... WHERE stock >= p_qty RETURNING stock INTO v_rem`**. Nếu `NOT FOUND` thì `RAISE EXCEPTION`, ngược lại ghi vào `ph_ord_log`. Gọi `CALL ph_sp_place(100, 1, 4); CALL ph_sp_place(101, 1, 3);`.',
      edgeCases: 'Dùng `UPDATE ... WHERE stock >= p_qty RETURNING` giúp chống race-condition oversell tốt hơn `SELECT` rồi mới `UPDATE`!',
      hints: ['IF NOT FOUND THEN RAISE EXCEPTION ...; END IF;'],
      setupSql: 'CREATE TABLE ph_inv (pid INT PRIMARY KEY, stock INT NOT NULL); INSERT INTO ph_inv VALUES (1, 10); CREATE TABLE ph_ord_log (oid INT PRIMARY KEY, pid INT, qty INT, rem_stock INT);',
      cleanupSql: 'DROP PROCEDURE IF EXISTS ph_sp_place(INT, INT, INT); DROP TABLE IF EXISTS ph_ord_log, ph_inv;',
      verifySql: "SELECT 'inv' AS tbl, pid AS id, stock AS val FROM ph_inv UNION ALL SELECT 'log', oid, rem_stock FROM ph_ord_log ORDER BY tbl, id;",
      starter: 'CREATE OR REPLACE PROCEDURE ph_sp_place(p_oid INT, p_pid INT, p_qty INT)\nLANGUAGE plpgsql AS $$\nDECLARE v_rem INT;\nBEGIN\n  \nEND;\n$$;\n',
      solution: `CREATE OR REPLACE PROCEDURE ph_sp_place(p_oid INT, p_pid INT, p_qty INT)\nLANGUAGE plpgsql AS $$\nDECLARE v_rem INT;\nBEGIN\n  UPDATE ph_inv SET stock = stock - p_qty\n  WHERE pid = p_pid AND stock >= p_qty\n  RETURNING stock INTO v_rem;\n  IF NOT FOUND THEN\n    RAISE EXCEPTION 'Hết hàng cho pid=%', p_pid;\n  END IF;\n  INSERT INTO ph_ord_log VALUES (p_oid, p_pid, p_qty, v_rem);\nEND;\n$$;\nCALL ph_sp_place(100, 1, 4);\nCALL ph_sp_place(101, 1, 3);`,
      explanation: 'Mẫu atomic check-and-decrement: `UPDATE ... WHERE stock >= qty RETURNING` an toàn ngay cả khi nhiều request đặt cùng lúc.'
    },
    {
      id: 'L8-C2', level: 8, diff: 'combo', type: 'state', noOuterTx: true,
      title: '[Combo] Zero-Downtime REFRESH MATERIALIZED VIEW CONCURRENTLY',
      tags: ['MATERIALIZED VIEW', 'UNIQUE INDEX', 'CONCURRENTLY'],
      tables: [],
      prompt: 'Để chạy **`REFRESH MATERIALIZED VIEW CONCURRENTLY`** (không khóa đọc của dashboard!), PostgreSQL **bắt buộc phải có `UNIQUE INDEX`**. Trên bảng `ph_mvc_src(dept TEXT, amt INT)` có `(\'Data\', 100)`: hãy tạo `ph_mvc` gom theo `dept`, tạo `UNIQUE INDEX` trên `(dept)`, chèn thêm `(\'Data\', 50), (\'Tech\', 200)`, rồi chạy `REFRESH MATERIALIZED VIEW CONCURRENTLY ph_mvc;`.',
      edgeCases: 'Bắt buộc chạy ngoài transaction (bài đã cấu hình `noOuterTx: true`).',
      hints: ['CREATE UNIQUE INDEX idx_ph_mvc_dept ON ph_mvc (dept);', 'REFRESH MATERIALIZED VIEW CONCURRENTLY ph_mvc;'],
      setupSql: "CREATE TABLE ph_mvc_src (dept TEXT, amt INT); INSERT INTO ph_mvc_src VALUES ('Data', 100);",
      cleanupSql: 'DROP MATERIALIZED VIEW IF EXISTS ph_mvc; DROP TABLE IF EXISTS ph_mvc_src;',
      verifySql: 'SELECT dept, total_amt FROM ph_mvc ORDER BY dept;',
      starter: "CREATE MATERIALIZED VIEW ph_mvc AS\nSELECT dept, SUM(amt) AS total_amt FROM ph_mvc_src GROUP BY dept;\n",
      solution: `CREATE MATERIALIZED VIEW ph_mvc AS\nSELECT dept, SUM(amt) AS total_amt FROM ph_mvc_src GROUP BY dept;\nCREATE UNIQUE INDEX idx_ph_mvc_dept ON ph_mvc (dept);\nINSERT INTO ph_mvc_src VALUES ('Data', 50), ('Tech', 200);\nREFRESH MATERIALIZED VIEW CONCURRENTLY ph_mvc;`,
      explanation: '`CONCURRENTLY` tính diff giữa bản cũ & mới thông qua `UNIQUE INDEX`, giúp tool BI không bị treo khi job refresh chạy.'
    },
    {
      id: 'L8-R1', level: 8, diff: 'real', type: 'state', noOuterTx: true,
      title: '[Thực tế] Lớp Semantic VIEW cho BI dùng chung (từ sql.xlsx)',
      tags: ['VIEW', 'Semantic Layer', 'BI'],
      tables: ['orders', 'order_items', 'customers'],
      prompt: 'Đúng chuẩn `sql.xlsx` Level 8: tạo `VIEW ph_v_bi_orders` cho team BI gồm 1 dòng/đơn (`is_test = 0`): `order_id, order_date, status, customer_email` (`LOWER(TRIM(c.email))`), `gross_rev`, `net_rev` (`ROUND(...::numeric, 2)`), `is_completed` (`1` nếu `COMPLETED` ngược lại `0`).',
      edgeCases: 'Pre-aggregate `order_items` trong CTE trước khi join để đảm bảo **không fan-out**!',
      hints: ['CTE item_agg gom SUM(qty * unit_price) theo order_id.'],
      cleanupSql: 'DROP VIEW IF EXISTS ph_v_bi_orders;',
      verifySql: 'SELECT order_id, status, customer_email, gross_rev, net_rev, is_completed FROM ph_v_bi_orders ORDER BY order_id;',
      starter: 'CREATE OR REPLACE VIEW ph_v_bi_orders AS\nWITH item_agg AS (\n  \n)\n',
      solution: `CREATE OR REPLACE VIEW ph_v_bi_orders AS\nWITH item_agg AS (\n  SELECT order_id, SUM(qty * unit_price) AS gross_rev\n  FROM order_items\n  GROUP BY order_id\n)\nSELECT o.order_id, o.order_date, o.status,\n  LOWER(TRIM(c.email)) AS customer_email,\n  ROUND(i.gross_rev::numeric, 2) AS gross_rev,\n  ROUND((i.gross_rev * (1 - COALESCE(o.discount_pct, 0) / 100.0))::numeric, 2) AS net_rev,\n  CASE WHEN o.status = 'COMPLETED' THEN 1 ELSE 0 END AS is_completed\nFROM orders o\nJOIN item_agg i ON i.order_id = o.order_id\nJOIN customers c ON c.customer_id = o.customer_id\nWHERE o.is_test = 0;`,
      explanation: 'BI Semantic View chuẩn hóa công thức doanh thu ròng & loại đơn test tại 1 nơi duy nhất — mọi dashboard cùng số!'
    },
    {
      id: 'L8-R2', level: 8, diff: 'real', type: 'state', noOuterTx: true,
      title: '[Thực tế] Đóng gói job ETL định kỳ thành PROCEDURE sp_refresh_fact (từ sql.xlsx)',
      tags: ['PROCEDURE', 'Upsert', 'Watermark'],
      tables: ['orders', 'order_items'],
      prompt: 'Đóng gói tác vụ ETL incremental vào **`PROCEDURE ph_sp_load_fact()`**: đọc đơn `COMPLETED & is_test = 0` có `updated_at > last_ts` từ `ph_wm` (`job_name = \'fact_inc\'`, khởi tạo `2026-02-01`), upsert vào `ph_fact(order_id, customer_id, net_rev)`, rồi cập nhật `ph_wm.last_ts = MAX(updated_at)` của batch vừa nạp. Gọi `CALL ph_sp_load_fact();`.',
      edgeCases: 'Chỉ cập nhật watermark nếu batch có dòng mới (`COALESCE(..., last_ts)`).',
      hints: ['Dùng INSERT INTO ph_fact ... ON CONFLICT (order_id) DO UPDATE ... và UPDATE ph_wm ...'],
      setupSql: "CREATE TABLE ph_wm (job_name TEXT PRIMARY KEY, last_ts TIMESTAMPTZ NOT NULL); INSERT INTO ph_wm VALUES ('fact_inc', '2026-02-01 00:00:00+00'); CREATE TABLE ph_fact (order_id INT PRIMARY KEY, customer_id INT NOT NULL, net_rev NUMERIC(10,2) NOT NULL);",
      cleanupSql: 'DROP PROCEDURE IF EXISTS ph_sp_load_fact(); DROP TABLE IF EXISTS ph_fact, ph_wm;',
      verifySql: "SELECT 'wm' AS kind, 0 AS id, TO_CHAR(last_ts AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS') AS val FROM ph_wm UNION ALL SELECT 'fact', order_id, net_rev::text FROM ph_fact ORDER BY kind, id;",
      starter: 'CREATE OR REPLACE PROCEDURE ph_sp_load_fact()\nLANGUAGE plpgsql AS $$\nDECLARE v_wm TIMESTAMPTZ; v_max TIMESTAMPTZ;\nBEGIN\n  \nEND;\n$$;\nCALL ph_sp_load_fact();\n',
      solution: `CREATE OR REPLACE PROCEDURE ph_sp_load_fact()\nLANGUAGE plpgsql AS $$\nDECLARE\n  v_wm TIMESTAMPTZ;\n  v_max TIMESTAMPTZ;\nBEGIN\n  SELECT last_ts INTO v_wm FROM ph_wm WHERE job_name = 'fact_inc';\n  INSERT INTO ph_fact (order_id, customer_id, net_rev)\n  SELECT o.order_id, o.customer_id,\n    ROUND(SUM(oi.qty * oi.unit_price * (1 - COALESCE(o.discount_pct, 0) / 100.0))::numeric, 2)\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'COMPLETED' AND o.is_test = 0 AND o.updated_at > v_wm\n  GROUP BY o.order_id, o.customer_id\n  ON CONFLICT (order_id) DO UPDATE SET\n    net_rev = EXCLUDED.net_rev\n  WHERE ph_fact.net_rev IS DISTINCT FROM EXCLUDED.net_rev;\n  SELECT MAX(updated_at) INTO v_max FROM orders\n  WHERE status = 'COMPLETED' AND is_test = 0 AND updated_at > v_wm;\n  IF v_max IS NOT NULL THEN\n    UPDATE ph_wm SET last_ts = v_max WHERE job_name = 'fact_inc';\n  END IF;\nEND;\n$$;\nCALL ph_sp_load_fact();`,
      explanation: 'Đóng gói cả bước incremental upsert + watermark advance thành 1 lệnh `CALL` duy nhất giúp scheduler (pg_cron/Airflow) gọi gọn & an toàn.'
    },

    /* ================= LEVEL 9: ETL / ELT SQL (15 bài) ================= */
    {
      id: 'L9-E1', level: 9, diff: 'easy', type: 'query', orderMatters: true,
      title: '[Staging] Chuẩn hóa & lọc dòng sạch từ raw_orders_dirty',
      tags: ['STAGING', 'Cleaning'],
      tables: ['raw_orders_dirty'],
      prompt: 'Tạo truy vấn tầng **STAGING** từ `raw_orders_dirty`: giữ dòng hợp lệ (`raw_amount IS NOT NULL AND raw_amount > 0 AND customer_email IS NOT NULL AND customer_email LIKE \'%@%\'`), chuẩn hóa `email = LOWER(TRIM(customer_email))`, `status = UPPER(TRIM(raw_status))`. Trả về `raw_id, order_ref, email, raw_amount, status`, sắp xếp `raw_id ASC`.',
      edgeCases: 'Tầng Staging ở bước này chưa khử trùng (giữ nguyên các dòng retry `raw_id 1,2,3,7,8`).',
      hints: ['WHERE raw_amount > 0 AND customer_email LIKE \'%@%\''],
      starter: 'SELECT raw_id, order_ref\nFROM raw_orders_dirty\n',
      solution: `SELECT raw_id, order_ref,\n  LOWER(TRIM(customer_email)) AS email,\n  raw_amount,\n  UPPER(TRIM(raw_status)) AS status\nFROM raw_orders_dirty\nWHERE raw_amount IS NOT NULL AND raw_amount > 0\n  AND customer_email IS NOT NULL AND customer_email LIKE '%@%'\nORDER BY raw_id ASC;`,
      explanation: 'Tách rõ Cleaning (loại rác/chuẩn hóa định dạng) với Dedup để dễ audit từng bước.'
    },
    {
      id: 'L9-E2', level: 9, diff: 'easy', type: 'query', orderMatters: true,
      title: '[Quarantine] Tách riêng bản ghi bẩn kèm lý do từ chối',
      tags: ['Quarantine', 'Data Quality'],
      tables: ['raw_orders_dirty'],
      prompt: 'Lọc ra **chỉ các dòng lỗi** trong `raw_orders_dirty` (`raw_amount IS NULL OR raw_amount <= 0 OR customer_email IS NULL OR customer_email NOT LIKE \'%@%\'`) và gắn `reject_reason` theo ưu tiên: `MISSING_AMOUNT`, `NEGATIVE_OR_ZERO`, `MISSING_EMAIL`, `INVALID_EMAIL`. Trả về `raw_id, order_ref, reject_reason`, sắp xếp `raw_id ASC`.',
      edgeCases: 'Trong `pg_roadmap`, 3 dòng lỗi phải rơi vào Quarantine là `raw_id 4, 5, 6`.',
      hints: ['Đưa CASE WHEN vào SELECT rồi lọc WHERE ... ở ngoài (hoặc lọc trực tiếp trong WHERE).'],
      starter: 'SELECT raw_id, order_ref\nFROM raw_orders_dirty\n',
      solution: `SELECT raw_id, order_ref,\n  CASE\n    WHEN raw_amount IS NULL THEN 'MISSING_AMOUNT'\n    WHEN raw_amount <= 0 THEN 'NEGATIVE_OR_ZERO'\n    WHEN customer_email IS NULL THEN 'MISSING_EMAIL'\n    ELSE 'INVALID_EMAIL'\n  END AS reject_reason\nFROM raw_orders_dirty\nWHERE raw_amount IS NULL OR raw_amount <= 0\n   OR customer_email IS NULL OR customer_email NOT LIKE '%@%'\nORDER BY raw_id ASC;`,
      explanation: 'Không bao giờ `DROP` im lặng dữ liệu lỗi — luôn đổ sang bảng Quarantine để trace nguồn.'
    },
    {
      id: 'L9-E3', level: 9, diff: 'easy', type: 'query', orderMatters: true,
      title: '[Incremental] Chỉ đọc đơn mới hơn mốc watermark trong etl_watermark',
      tags: ['Incremental', 'Watermark'],
      tables: ['orders', 'etl_watermark'],
      prompt: 'Lấy các đơn `is_test = 0` trong `orders` có `updated_at >` mốc `last_ts` của job `\'orders_inc\'` trong bảng `etl_watermark`. Trả về `order_id, order_date, status, updated_at`, sắp xếp `updated_at ASC, order_id ASC`.',
      edgeCases: 'Mốc `orders_inc` trong `pg_roadmap` đang là `2026-02-01 00:00:00+00` (có 12 đơn `is_test = 0` mới hơn mốc này!).',
      hints: ["WHERE is_test = 0 AND updated_at > (SELECT last_ts FROM etl_watermark WHERE job_name = 'orders_inc')"],
      starter: 'SELECT order_id, order_date, status, updated_at\nFROM orders\n',
      solution: `SELECT order_id, order_date, status, updated_at\nFROM orders\nWHERE is_test = 0\n  AND updated_at > (\n    SELECT last_ts FROM etl_watermark WHERE job_name = 'orders_inc'\n  )\nORDER BY updated_at ASC, order_id ASC;`,
      explanation: 'Thay vì quét toàn bảng mỗi đêm, Incremental Load chỉ đọc phần delta phát sinh sau mốc watermark cuối.'
    },
    {
      id: 'L9-E4', level: 9, diff: 'easy', type: 'state', noOuterTx: true,
      title: '[Idempotency] Nạp lại batch không crash bằng ON CONFLICT DO NOTHING',
      tags: ['ON CONFLICT', 'Idempotency'],
      tables: [],
      prompt: 'Bảng `ph_fact_e4(order_id INT PRIMARY KEY, net_rev INT)` đã có `(1001, 2376), (1002, 770)`. Chạy `INSERT` lại batch `(1001, 2376), (1002, 770), (1003, 323)` dùng **`ON CONFLICT (order_id) DO NOTHING`** để chỉ nạp thêm dòng mới `1003` mà không báo lỗi duplicate PK!',
      edgeCases: 'Chạy 1 lần hay 5 lần đều giữ nguyên đúng 3 dòng.',
      hints: ['ON CONFLICT (order_id) DO NOTHING;'],
      setupSql: 'CREATE TABLE ph_fact_e4 (order_id INT PRIMARY KEY, net_rev INT); INSERT INTO ph_fact_e4 VALUES (1001, 2376), (1002, 770);',
      cleanupSql: 'DROP TABLE IF EXISTS ph_fact_e4;',
      verifySql: 'SELECT order_id, net_rev FROM ph_fact_e4 ORDER BY order_id;',
      starter: 'INSERT INTO ph_fact_e4 (order_id, net_rev) VALUES\n  (1001, 2376), (1002, 770), (1003, 323)\n',
      solution: `INSERT INTO ph_fact_e4 (order_id, net_rev) VALUES\n  (1001, 2376), (1002, 770), (1003, 323)\nON CONFLICT (order_id) DO NOTHING;`,
      explanation: '`DO NOTHING` phù hợp cho dữ liệu bất biến (immutable event/log) khi chỉ cần chống nạp trùng khi retry.'
    },
    {
      id: 'L9-M1', level: 9, diff: 'medium', type: 'state', noOuterTx: true,
      title: '[Upsert] ON CONFLICT DO UPDATE có điều kiện IS DISTINCT FROM (tránh bloat)',
      tags: ['Upsert', 'ON CONFLICT', 'IS DISTINCT FROM'],
      tables: [],
      prompt: 'Bảng `ph_fact_m1(order_id INT PRIMARY KEY, net_rev INT, rev_cnt INT DEFAULT 1)` có `(1001, 2376, 1), (1002, 770, 1)`. Upsert batch `(1001, 2376), (1002, 820), (1003, 323)` dùng `ON CONFLICT (order_id) DO UPDATE SET net_rev = EXCLUDED.net_rev, rev_cnt = ph_fact_m1.rev_cnt + 1` **kèm `WHERE ph_fact_m1.net_rev IS DISTINCT FROM EXCLUDED.net_rev`** để `1001` (không đổi tiền) **không bị tăng `rev_cnt`!**',
      edgeCases: 'Kết quả: `1001` giữ `rev_cnt = 1`, `1002` đổi tiền nên `rev_cnt = 2`, `1003` mới chèn `rev_cnt = 1`!',
      hints: ['Dùng IS DISTINCT FROM thay vì <> để an toàn cả khi có NULL!'],
      setupSql: 'CREATE TABLE ph_fact_m1 (order_id INT PRIMARY KEY, net_rev INT, rev_cnt INT DEFAULT 1); INSERT INTO ph_fact_m1 VALUES (1001, 2376, 1), (1002, 770, 1);',
      cleanupSql: 'DROP TABLE IF EXISTS ph_fact_m1;',
      verifySql: 'SELECT order_id, net_rev, rev_cnt FROM ph_fact_m1 ORDER BY order_id;',
      starter: 'INSERT INTO ph_fact_m1 (order_id, net_rev) VALUES\n  (1001, 2376), (1002, 820), (1003, 323)\nON CONFLICT (order_id) DO UPDATE SET\n  \n',
      solution: `INSERT INTO ph_fact_m1 (order_id, net_rev) VALUES\n  (1001, 2376), (1002, 820), (1003, 323)\nON CONFLICT (order_id) DO UPDATE SET\n  net_rev = EXCLUDED.net_rev,\n  rev_cnt = ph_fact_m1.rev_cnt + 1\nWHERE ph_fact_m1.net_rev IS DISTINCT FROM EXCLUDED.net_rev;`,
      explanation: 'Lọc `IS DISTINCT FROM` chặn hàng triệu dòng UPDATE vô ích trong ETL nightly — giảm mạnh WAL & dead tuples (MVCC bloat)!'
    },
    {
      id: 'L9-M2', level: 9, diff: 'medium', type: 'query', orderMatters: true,
      title: '[Dedup Staging] Khử trùng raw_orders_dirty bằng ROW_NUMBER() giữ bản mới nhất',
      tags: ['Dedup', 'ROW_NUMBER', 'STAGING'],
      tables: ['raw_orders_dirty'],
      prompt: 'Từ `raw_orders_dirty` (đã lọc bỏ dòng lỗi `raw_amount > 0` và `customer_email LIKE \'%@%\'`), dùng `ROW_NUMBER()` phân vùng theo `order_ref` sắp xếp `ingested_at DESC, raw_id DESC` giữ lại bản mới nhất (`rn = 1`). Trả về `order_ref, email, raw_amount, status, raw_id`, sắp xếp `order_ref ASC`.',
      edgeCases: 'Khác `DISTINCT ON` (chỉ có trên PG), `ROW_NUMBER() = 1` chạy chuẩn ANSI trên cả PG, DuckDB, Snowflake, BigQuery, Spark!',
      hints: ['Dùng 2 CTE: cleaned -> ranked, rồi WHERE rn = 1.'],
      starter: 'WITH cleaned AS (\n  \n)\n',
      solution: `WITH cleaned AS (\n  SELECT raw_id, order_ref,\n    LOWER(TRIM(customer_email)) AS email,\n    raw_amount,\n    UPPER(TRIM(raw_status)) AS status,\n    ingested_at\n  FROM raw_orders_dirty\n  WHERE raw_amount IS NOT NULL AND raw_amount > 0\n    AND customer_email IS NOT NULL AND customer_email LIKE '%@%'\n),\nranked AS (\n  SELECT *,\n    ROW_NUMBER() OVER (PARTITION BY order_ref ORDER BY ingested_at DESC, raw_id DESC) AS rn\n  FROM cleaned\n)\nSELECT order_ref, email, raw_amount, status, raw_id\nFROM ranked\nWHERE rn = 1\nORDER BY order_ref ASC;`,
      explanation: 'Quy trình chuẩn cho dbt/ELT đa engine: Clean trước → Dedup bằng `ROW_NUMBER()` sau.'
    },
    {
      id: 'L9-M3', level: 9, diff: 'medium', type: 'state', noOuterTx: true,
      title: '[PG15+ MERGE] Đồng bộ Insert / Update / Delete trong 1 lệnh MERGE INTO',
      tags: ['MERGE', 'CDC', 'PG15+'],
      tables: [],
      prompt: 'Bảng đích `ph_m_tgt(id INT PRIMARY KEY, name TEXT, seg TEXT)` có `(1,\'An\',\'Standard\'), (2,\'Bình\',\'VIP\')`. Nguồn `ph_m_src(id, op, name, seg)` có `(1,\'U\',\'An\',\'VIP\'), (2,\'D\',\'Bình\',\'VIP\'), (3,\'I\',\'Chi\',\'Enterprise\')`. Dùng **`MERGE INTO ph_m_tgt t`** xử lý đủ cả 3 nhánh `D`/`U`/`I`!',
      edgeCases: '`MERGE` là chuẩn SQL ANSI cực mạnh trên PostgreSQL 15+ (hỗ trợ cả `DELETE`).',
      hints: ["WHEN MATCHED AND s.op = 'D' THEN DELETE", "WHEN MATCHED AND s.op = 'U' THEN UPDATE SET ..."],
      setupSql: "CREATE TABLE ph_m_tgt (id INT PRIMARY KEY, name TEXT, seg TEXT); INSERT INTO ph_m_tgt VALUES (1, 'An', 'Standard'), (2, 'Bình', 'VIP'); CREATE TABLE ph_m_src (id INT, op TEXT, name TEXT, seg TEXT); INSERT INTO ph_m_src VALUES (1, 'U', 'An', 'VIP'), (2, 'D', 'Bình', 'VIP'), (3, 'I', 'Chi', 'Enterprise');",
      cleanupSql: 'DROP TABLE IF EXISTS ph_m_src, ph_m_tgt;',
      verifySql: 'SELECT id, name, seg FROM ph_m_tgt ORDER BY id;',
      starter: 'MERGE INTO ph_m_tgt t\nUSING ph_m_src s ON t.id = s.id\n',
      solution: `MERGE INTO ph_m_tgt t\nUSING ph_m_src s ON t.id = s.id\nWHEN MATCHED AND s.op = 'D' THEN DELETE\nWHEN MATCHED AND s.op = 'U' THEN UPDATE SET name = s.name, seg = s.seg\nWHEN NOT MATCHED AND s.op = 'I' THEN INSERT (id, name, seg) VALUES (s.id, s.name, s.seg);`,
      explanation: 'Thay vì tách 3 lệnh `DELETE`/`UPDATE`/`INSERT` rời rạc, `MERGE` gộp đồng bộ CDC gọn và rõ ràng.'
    },
    {
      id: 'L9-M4', level: 9, diff: 'medium', type: 'query', orderMatters: true,
      title: '[CDC Replay] Nén nhật ký cdc_events về trạng thái cuối của từng khách',
      tags: ['CDC', 'ROW_NUMBER', 'LSN'],
      tables: ['cdc_events'],
      prompt: 'Trong `cdc_events`, khách `3` có 2 event `U` liên tiếp (`lsn 101` → `VIP`, `lsn 102` → `Enterprise`), khách `8` có `D`, khách `11` có `I`. Hãy nén về **1 dòng cuối cùng (`lsn DESC`)** cho mỗi `customer_id`. Trả về `customer_id, op, full_name, segment, lsn`, sắp xếp `customer_id ASC`.',
      edgeCases: 'Sắp xếp theo **`lsn DESC`** (Log Sequence Number), an toàn hơn `changed_at` vì nhiều sự kiện có thể cùng timestamp!',
      hints: ['ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY lsn DESC) AS rn'],
      starter: 'WITH latest AS (\n  \n)\n',
      solution: `WITH latest AS (\n  SELECT customer_id, op, full_name, segment, lsn,\n    ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY lsn DESC) AS rn\n  FROM cdc_events\n)\nSELECT customer_id, op, full_name, segment, lsn\nFROM latest\nWHERE rn = 1\nORDER BY customer_id ASC;`,
      explanation: 'Trước khi chạy `MERGE` từ bảng CDC staging vào DW, **luôn nén theo `LSN DESC`** — nếu không `MERGE` sẽ lỗi vì 2 dòng nguồn khớp cùng 1 dòng đích!'
    },
    {
      id: 'L9-H1', level: 9, diff: 'hard', type: 'state', noOuterTx: true,
      title: '[Idempotent Backfill] Xóa & nạp lại đúng lát cắt tháng 02/2026 (Delete-Insert)',
      tags: ['Backfill', 'Delete-Insert', 'Transaction'],
      tables: ['orders', 'order_items'],
      prompt: 'Bảng `ph_bf(order_id INT PRIMARY KEY, order_date DATE, net_rev NUMERIC(10,2))` có dữ liệu tháng 1 (`1001, 1002`) và 1 dòng sai tháng 2 (`9999, \'2026-02-15\', 1`). Trong 1 **`BEGIN ... COMMIT`**, hãy thực hiện **idempotent slice reload tháng 02/2026**: `DELETE` khoảng nửa mở `[2026-02-01, 2026-03-01)` rồi `INSERT` lại các đơn `COMPLETED & is_test = 0` của tháng 02/2026 từ `orders + order_items`.',
      edgeCases: 'Phải giữ nguyên dòng tháng 1 (`1001, 1002`) và xóa sạch dòng rác `9999`!',
      hints: ["DELETE FROM ph_bf WHERE order_date >= DATE '2026-02-01' AND order_date < DATE '2026-03-01';"],
      setupSql: "CREATE TABLE ph_bf (order_id INT PRIMARY KEY, order_date DATE, net_rev NUMERIC(10,2)); INSERT INTO ph_bf VALUES (1001, '2026-01-05', 2376), (1002, '2026-01-06', 770), (9999, '2026-02-15', 1);",
      cleanupSql: 'DROP TABLE IF EXISTS ph_bf;',
      verifySql: 'SELECT order_id, order_date, net_rev FROM ph_bf ORDER BY order_id;',
      starter: "BEGIN;\n  DELETE FROM ph_bf\n  WHERE order_date >= DATE '2026-02-01' AND order_date < DATE '2026-03-01';\n  \nCOMMIT;\n",
      solution: `BEGIN;\n  DELETE FROM ph_bf\n  WHERE order_date >= DATE '2026-02-01' AND order_date < DATE '2026-03-01';\n  INSERT INTO ph_bf (order_id, order_date, net_rev)\n  SELECT o.order_id, o.order_date,\n    ROUND(SUM(oi.qty * oi.unit_price * (1 - COALESCE(o.discount_pct, 0) / 100.0))::numeric, 2)\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'COMPLETED' AND o.is_test = 0\n    AND o.order_date >= DATE '2026-02-01' AND o.order_date < DATE '2026-03-01'\n  GROUP BY o.order_id, o.order_date;\nCOMMIT;`,
      explanation: 'Delete-Insert theo partition/ngày bọc trong Transaction là mẫu backfill an toàn nhất (khi lỗi tự `ROLLBACK`, không bao giờ để bảng trống).'
    },
    {
      id: 'L9-H2', level: 9, diff: 'hard', type: 'state', noOuterTx: true,
      title: '[Watermark Safety] Tiến watermark theo MAX(updated_at) đã load (không dùng NOW())',
      tags: ['Watermark', 'Late Data'],
      tables: [],
      prompt: 'Bảng `ph_src_wm(id INT PRIMARY KEY, amt INT, updated_at TIMESTAMPTZ)` có dòng 1 (`10:00`), dòng 2 (`11:00`), dòng 3 (`12:00`). Watermark `ph_wm2(\'job_a\')` đang là `09:00`. Hãy chỉ nạp batch đến `<= \'11:30+00\'` (mô phỏng dòng `12:00` phát sinh trong lúc job đang chạy!) vào `ph_tgt_wm` và đẩy `ph_wm2.last_ts` lên đúng **`MAX(updated_at)` của các dòng vừa nạp (`11:00+00`)**, KHÔNG dùng `NOW()`!',
      edgeCases: 'Nhờ đặt watermark = `11:00+00`, lần chạy tiếp theo chắc chắn nhặt được dòng 3 (`12:00+00`) mà không bỏ sót!',
      hints: ['Dùng CTE loaded AS (INSERT INTO ph_tgt_wm ... RETURNING updated_at) UPDATE ph_wm2 SET last_ts = (SELECT MAX(updated_at) FROM loaded) ...'],
      setupSql: "CREATE TABLE ph_src_wm (id INT PRIMARY KEY, amt INT, updated_at TIMESTAMPTZ); INSERT INTO ph_src_wm VALUES (1, 100, '2026-03-01 10:00:00+00'), (2, 200, '2026-03-01 11:00:00+00'), (3, 300, '2026-03-01 12:00:00+00'); CREATE TABLE ph_tgt_wm (id INT PRIMARY KEY, amt INT, updated_at TIMESTAMPTZ); CREATE TABLE ph_wm2 (job_name TEXT PRIMARY KEY, last_ts TIMESTAMPTZ); INSERT INTO ph_wm2 VALUES ('job_a', '2026-03-01 09:00:00+00');",
      cleanupSql: 'DROP TABLE IF EXISTS ph_wm2, ph_tgt_wm, ph_src_wm;',
      verifySql: "SELECT 'wm' AS tbl, 0 AS id, TO_CHAR(last_ts AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS') AS val FROM ph_wm2 UNION ALL SELECT 'tgt', id, amt::text FROM ph_tgt_wm ORDER BY tbl, id;",
      starter: "WITH loaded AS (\n  INSERT INTO ph_tgt_wm (id, amt, updated_at)\n  SELECT id, amt, updated_at FROM ph_src_wm\n  WHERE updated_at > (SELECT last_ts FROM ph_wm2 WHERE job_name = 'job_a')\n    AND updated_at <= TIMESTAMPTZ '2026-03-01 11:30:00+00'\n  RETURNING updated_at\n)\n",
      solution: `WITH loaded AS (\n  INSERT INTO ph_tgt_wm (id, amt, updated_at)\n  SELECT id, amt, updated_at FROM ph_src_wm\n  WHERE updated_at > (SELECT last_ts FROM ph_wm2 WHERE job_name = 'job_a')\n    AND updated_at <= TIMESTAMPTZ '2026-03-01 11:30:00+00'\n  RETURNING updated_at\n)\nUPDATE ph_wm2\nSET last_ts = (SELECT MAX(updated_at) FROM loaded)\nWHERE job_name = 'job_a'\n  AND EXISTS (SELECT 1 FROM loaded);`,
      explanation: 'Data-modifying CTE (`INSERT ... RETURNING` → `UPDATE watermark`) đảm bảo watermark luôn khớp tuyệt đối với dữ liệu đã commit!'
    },
    {
      id: 'L9-H3', level: 9, diff: 'hard', type: 'query', orderMatters: true,
      title: '[Reconciliation] Đối chiếu Source (orders) vs Target (fact_orders)',
      tags: ['FULL OUTER JOIN', 'Reconciliation', 'Audit'],
      tables: ['orders', 'order_items', 'fact_orders'],
      prompt: 'So sánh Source (`orders + order_items`, `COMPLETED & is_test = 0`) với Target (`fact_orders`, hiện chỉ có 3 đơn `1001–1003`) bằng **`FULL OUTER JOIN`** trên `order_id`. Chỉ trả về các dòng **bị lệch** với `diff_status`: `\'MISSING_IN_TARGET\'`, `\'EXTRA_IN_TARGET\'`, `\'AMOUNT_MISMATCH\'`. Trả về `order_id, src_rev, tgt_rev, diff_status`, sắp xếp `order_id ASC`.',
      edgeCases: 'Nhớ bọc `COALESCE(s.order_id, t.order_id)` và làm tròn 2 chữ số `ROUND(...::numeric, 2)` trước khi so sánh tiền!',
      hints: ['Dùng CTE src tính net_rev từng đơn rồi FULL OUTER JOIN fact_orders t ON t.order_id = s.order_id.'],
      starter: 'WITH src AS (\n  \n)\n',
      solution: `WITH src AS (\n  SELECT o.order_id,\n    ROUND(SUM(oi.qty * oi.unit_price * (1 - COALESCE(o.discount_pct, 0) / 100.0))::numeric, 2) AS src_rev\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'COMPLETED' AND o.is_test = 0\n  GROUP BY o.order_id\n)\nSELECT COALESCE(s.order_id, t.order_id) AS order_id,\n  s.src_rev, t.net_revenue AS tgt_rev,\n  CASE\n    WHEN t.order_id IS NULL THEN 'MISSING_IN_TARGET'\n    WHEN s.order_id IS NULL THEN 'EXTRA_IN_TARGET'\n    ELSE 'AMOUNT_MISMATCH'\n  END AS diff_status\nFROM src s\nFULL OUTER JOIN fact_orders t ON t.order_id = s.order_id\nWHERE t.order_id IS NULL OR s.order_id IS NULL OR s.src_rev IS DISTINCT FROM t.net_revenue\nORDER BY order_id ASC;`,
      explanation: 'Reconciliation giúp bắt sớm dòng rơi mất, dòng mồ côi hoặc lệch công thức giảm giá giữa OLTP và kho DWH.'
    },
    {
      id: 'L9-C1', level: 9, diff: 'combo', type: 'query', orderMatters: true,
      title: '[DQ Gate] Bảng kiểm tra chất lượng dữ liệu PASS/FAIL trước khi publish',
      tags: ['Data Quality', 'UNION ALL'],
      tables: ['raw_orders_dirty'],
      prompt: 'Xây 1 truy vấn **DQ Gate** trên `raw_orders_dirty` trả về 3 dòng (`check_name, failed_rows, status`): `\'null_amount\'`, `\'non_positive_amount\'`, `\'invalid_or_null_email\'` (thiếu `@` hoặc `NULL`). Nếu `failed_rows = 0` thì `\'PASS\'`, ngược lại `\'FAIL\'`. Sắp xếp `check_name ASC`.',
      edgeCases: 'Đây chính là kiểu SQL Test mà dbt / Airflow `SQLCheckOperator` chạy mỗi sáng!',
      hints: ['Dùng 3 SELECT ... UNION ALL gom từ raw_orders_dirty.'],
      starter: 'WITH checks AS (\n  \n)\n',
      solution: `WITH checks AS (\n  SELECT 'invalid_or_null_email' AS check_name,\n    COUNT(*) FILTER (WHERE customer_email IS NULL OR customer_email NOT LIKE '%@%')::int AS failed_rows\n  FROM raw_orders_dirty\n  UNION ALL\n  SELECT 'non_positive_amount',\n    COUNT(*) FILTER (WHERE raw_amount <= 0)::int\n  FROM raw_orders_dirty\n  UNION ALL\n  SELECT 'null_amount',\n    COUNT(*) FILTER (WHERE raw_amount IS NULL)::int\n  FROM raw_orders_dirty\n)\nSELECT check_name, failed_rows,\n  CASE WHEN failed_rows = 0 THEN 'PASS' ELSE 'FAIL' END AS status\nFROM checks\nORDER BY check_name ASC;`,
      explanation: 'Bảng kiểm `PASS`/`FAIL` dạng chuẩn giúp pipeline tự động ngắt cảnh báo thay vì đẩy số liệu sai lên dashboard CEO.'
    },
    {
      id: 'L9-C2', level: 9, diff: 'combo', type: 'state', noOuterTx: true,
      title: '[Combo] Tách Staging → Quarantine + Core Upsert từ raw_orders_dirty',
      tags: ['STAGING', 'Quarantine', 'Upsert'],
      tables: ['raw_orders_dirty'],
      prompt: 'Từ `raw_orders_dirty`: (1) đổ dòng lỗi (`raw_amount IS NULL OR raw_amount <= 0 OR customer_email IS NULL OR customer_email NOT LIKE \'%@%\'`) vào `ph_quar(raw_id, order_ref)`, (2) dedup dòng sạch giữ bản mới nhất (`DISTINCT ON (order_ref)` theo `ingested_at DESC, raw_id DESC`), chuẩn hóa email/status rồi upsert vào `ph_core(order_ref, email, amount, status)`.',
      edgeCases: '`ph_quar` phải có đúng `3` dòng (`4, 5, 6`), `ph_core` phải có đúng `3` dòng (`ORD-1001, ORD-1002, ORD-1003`)!',
      hints: ['Dùng 2 lệnh INSERT riêng trong cùng BEGIN ... COMMIT.'],
      setupSql: 'CREATE TABLE ph_quar (raw_id INT PRIMARY KEY, order_ref TEXT); CREATE TABLE ph_core (order_ref TEXT PRIMARY KEY, email TEXT, amount NUMERIC(10,2), status TEXT);',
      cleanupSql: 'DROP TABLE IF EXISTS ph_core, ph_quar;',
      verifySql: "SELECT 'core' AS tbl, order_ref AS k, amount::text AS v FROM ph_core UNION ALL SELECT 'quar', raw_id::text, order_ref FROM ph_quar ORDER BY tbl, k;",
      starter: 'BEGIN;\n  -- 1. Quarantine\n  \n  -- 2. Core upsert\n  \nCOMMIT;\n',
      solution: `BEGIN;\n  INSERT INTO ph_quar (raw_id, order_ref)\n  SELECT raw_id, order_ref FROM raw_orders_dirty\n  WHERE raw_amount IS NULL OR raw_amount <= 0\n     OR customer_email IS NULL OR customer_email NOT LIKE '%@%'\n  ON CONFLICT (raw_id) DO NOTHING;\n\n  INSERT INTO ph_core (order_ref, email, amount, status)\n  SELECT DISTINCT ON (order_ref)\n    order_ref, LOWER(TRIM(customer_email)), raw_amount, UPPER(TRIM(raw_status))\n  FROM raw_orders_dirty\n  WHERE raw_amount > 0 AND customer_email LIKE '%@%'\n  ORDER BY order_ref, ingested_at DESC, raw_id DESC\n  ON CONFLICT (order_ref) DO UPDATE SET\n    email = EXCLUDED.email, amount = EXCLUDED.amount, status = EXCLUDED.status;\nCOMMIT;`,
      explanation: 'Một batch ETL chuẩn mực: không làm rơi dữ liệu bẩn (vào Quarantine) và giữ bảng Core sạch, không trùng khóa.'
    },
    {
      id: 'L9-R1', level: 9, diff: 'real', type: 'state', noOuterTx: true,
      title: '[Thực tế] Pipeline RAW → CORE → MART hoàn chỉnh & Idempotent (từ sql.xlsx)',
      tags: ['Pipeline', 'CORE', 'MART', 'Idempotency'],
      tables: ['orders', 'order_items'],
      prompt: 'Đúng chuẩn `sql.xlsx` Level 9: trong `BEGIN ... COMMIT`, (1) nạp/upsert đơn `COMPLETED & is_test = 0` vào `ph_r1_core(order_id, month_key, net_rev)` (dùng `TO_CHAR(order_date, \'YYYY-MM\')`), (2) dựng lại bảng `ph_r1_mart(month_key, ord_cnt, total_rev, aov)` bằng `TRUNCATE ph_r1_mart` + `INSERT INTO ... SELECT` (từ `ph_r1_core`, `aov` làm tròn 2 chữ số). Đảm bảo chạy lại vẫn ra đúng y hệt!',
      edgeCases: 'Dùng `ON CONFLICT DO UPDATE` cho `CORE` và `TRUNCATE + INSERT` trong cùng transaction cho `MART`.',
      hints: ['ROUND(AVG(net_rev), 2) AS aov'],
      setupSql: 'CREATE TABLE ph_r1_core (order_id INT PRIMARY KEY, month_key TEXT, net_rev NUMERIC(10,2)); CREATE TABLE ph_r1_mart (month_key TEXT PRIMARY KEY, ord_cnt INT, total_rev NUMERIC(10,2), aov NUMERIC(10,2));',
      cleanupSql: 'DROP TABLE IF EXISTS ph_r1_mart, ph_r1_core;',
      verifySql: 'SELECT month_key, ord_cnt, total_rev, aov FROM ph_r1_mart ORDER BY month_key;',
      starter: 'BEGIN;\n  -- 1. CORE upsert\n  \n  -- 2. MART rebuild\n  \nCOMMIT;\n',
      solution: `BEGIN;\n  INSERT INTO ph_r1_core (order_id, month_key, net_rev)\n  SELECT o.order_id, TO_CHAR(o.order_date, 'YYYY-MM'),\n    ROUND(SUM(oi.qty * oi.unit_price * (1 - COALESCE(o.discount_pct, 0) / 100.0))::numeric, 2)\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'COMPLETED' AND o.is_test = 0\n  GROUP BY o.order_id, TO_CHAR(o.order_date, 'YYYY-MM')\n  ON CONFLICT (order_id) DO UPDATE SET\n    month_key = EXCLUDED.month_key, net_rev = EXCLUDED.net_rev\n  WHERE ph_r1_core.net_rev IS DISTINCT FROM EXCLUDED.net_rev;\n\n  TRUNCATE TABLE ph_r1_mart;\n  INSERT INTO ph_r1_mart (month_key, ord_cnt, total_rev, aov)\n  SELECT month_key, COUNT(*)::int, SUM(net_rev), ROUND(AVG(net_rev), 2)\n  FROM ph_r1_core\n  GROUP BY month_key;\nCOMMIT;`,
      explanation: 'Nhờ bọc trong 1 transaction, dashboard đọc `ph_r1_mart` không bao giờ thấy trạng thái bảng trống giữa `TRUNCATE` và `INSERT`!'
    },
    {
      id: 'L9-R2', level: 9, diff: 'real', type: 'state', noOuterTx: true,
      title: '[Thực tế] Incremental Fact Load bằng Watermark + Upsert (từ sql.xlsx)',
      tags: ['Incremental', 'Watermark', 'Upsert'],
      tables: ['orders', 'order_items', 'fact_orders', 'etl_watermark'],
      prompt: 'Mô phỏng nightly job: `ph_r2_fact` đã có sẵn 3 đơn tháng 1 (`1001, 1002, 1003`) và `ph_r2_wm(\'orders_inc\')` = `2026-02-01 00:00:00+00`. Hãy: (1) upsert chỉ các đơn **`COMPLETED & is_test = 0`** có `updated_at > last_ts` vào `ph_r2_fact(order_id, customer_id, order_date, net_revenue)`, (2) đẩy `ph_r2_wm.last_ts` lên `MAX(updated_at)` của các đơn mới đã nạp.',
      edgeCases: 'Lưu ý các đơn đã có ở tháng 1 (như `1005` ngày `2026-01-20` chưa nằm trong `ph_r2_fact`!) giữ nguyên vì `< 2026-02-01` — đó là lý do thực tế đôi khi phải chạy **full backfill** khi sửa logic!',
      hints: ['Dùng WITH wm AS (...) rồi INSERT INTO ph_r2_fact ... ON CONFLICT DO UPDATE; sau đó UPDATE ph_r2_wm với MAX(updated_at) > last_ts.'],
      setupSql: "CREATE TABLE ph_r2_fact (order_id INT PRIMARY KEY, customer_id INT, order_date DATE, net_revenue NUMERIC(10,2)); INSERT INTO ph_r2_fact VALUES (1001, 1, '2026-01-05', 2376), (1002, 2, '2026-01-06', 770), (1003, 3, '2026-01-12', 323); CREATE TABLE ph_r2_wm (job_name TEXT PRIMARY KEY, last_ts TIMESTAMPTZ); INSERT INTO ph_r2_wm VALUES ('orders_inc', '2026-02-01 00:00:00+00');",
      cleanupSql: 'DROP TABLE IF EXISTS ph_r2_wm, ph_r2_fact;',
      verifySql: "SELECT 'wm' AS tbl, 0 AS id, TO_CHAR(last_ts AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS') AS val FROM ph_r2_wm UNION ALL SELECT 'fact', order_id, net_revenue::text FROM ph_r2_fact ORDER BY tbl, id;",
      starter: "BEGIN;\n  -- 1. Upsert delta sau watermark\n  \n  -- 2. Tiến watermark\n  \nCOMMIT;\n",
      solution: `BEGIN;\n  INSERT INTO ph_r2_fact (order_id, customer_id, order_date, net_revenue)\n  SELECT o.order_id, o.customer_id, o.order_date,\n    ROUND(SUM(oi.qty * oi.unit_price * (1 - COALESCE(o.discount_pct, 0) / 100.0))::numeric, 2)\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'COMPLETED' AND o.is_test = 0\n    AND o.updated_at > (SELECT last_ts FROM ph_r2_wm WHERE job_name = 'orders_inc')\n  GROUP BY o.order_id, o.customer_id, o.order_date\n  ON CONFLICT (order_id) DO UPDATE SET\n    net_revenue = EXCLUDED.net_revenue\n  WHERE ph_r2_fact.net_revenue IS DISTINCT FROM EXCLUDED.net_revenue;\n\n  UPDATE ph_r2_wm\n  SET last_ts = COALESCE((\n    SELECT MAX(updated_at) FROM orders\n    WHERE status = 'COMPLETED' AND is_test = 0\n      AND updated_at > (SELECT last_ts FROM ph_r2_wm WHERE job_name = 'orders_inc')\n  ), last_ts)\n  WHERE job_name = 'orders_inc';\nCOMMIT;`,
      explanation: 'Pipeline Incremental thực chiến chuẩn DE: kết hợp watermark + upsert có điều kiện `IS DISTINCT FROM` + bảo toàn trạng thái khi batch rỗng.'
    }
  ]
};
