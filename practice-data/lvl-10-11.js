'use strict';
/* Đợt 4: Full kiến thức & 30 bài tập PostgreSQL (Level 10, Level 11) — đủ 5 dạng: Dễ, Trung bình, Nâng cao, Tổng hợp, Thực tế */

window.PRACTICE_CHUNKS['lvl-10-11'] = {
  theory: {
    10: {
      headline: 'Level 10 · Data Warehouse: Star/Snowflake Schema, Grain & SCD Type 1/2',
      sections: [
        {
          title: '1. OLTP vs OLAP & Kiến trúc Star Schema vs Snowflake Schema',
          table: {
            headers: ['Tiêu chí', 'OLTP (App DB)', 'OLAP / Data Warehouse'],
            rows: [
              ['Mục đích', 'Ghi nhanh giao dịch từng dòng (CRUD)', 'Đọc/tổng hợp hàng triệu dòng cho BI & phân tích'],
              ['Thiết kế', 'Chuẩn hóa 3NF (giảm trùng lặp)', 'Phi chuẩn hóa **Star Schema** (ít JOIN, query nhanh)'],
              ['Fact Table', 'Chưa tồn tại', 'Lưu **số đo** (`net_revenue, qty`) + FK tới Dimension ở **1 Grain rõ ràng**'],
              ['Dimension Table', 'Bảng danh mục chuẩn hóa', 'Lưu **ngữ cảnh** (`customer, product, date`), **Surrogate Key** riêng']
            ]
          },
          paragraphs: [
            '**Star Schema** giữ bảng Dimension phẳng (vd `dim_employee` có sẵn `dept_name`, `manager_name`) để giảm số `JOIN`. **Snowflake Schema** tách tiếp Dimension thành nhiều bảng phụ (giống 3NF) — tiết kiệm dung lượng nhưng tốn thêm `JOIN`.'
          ]
        },
        {
          title: '2. Grain & 3 loại chỉ số (Additive / Semi-Additive / Non-Additive)',
          bullets: [
            '**Grain** là câu trả lời bắt buộc trước khi tạo Fact: *"1 dòng đại diện cho cái gì?"* (vd `1 đơn hàng` hay `1 sản phẩm trong 1 đơn`?). Trộn 2 grain = fan-out sai số!',
            '**Additive** (cộng được theo mọi chiều: `qty, net_revenue`) · **Semi-Additive** (không cộng theo thời gian: `account_balance, stock`) · **Non-Additive** (không cộng thẳng: `margin_pct, AOV` — phải lưu tử số/mẫu số rồi chia lại!).',
            '**Natural Key** (khóa từ hệ nguồn, vd `customer_id = 3`) có thể xuất hiện **nhiều dòng** trong SCD Type 2. Vì vậy luôn dùng **Surrogate Key** (`scd_id INT GENERATED ALWAYS AS IDENTITY`) làm `PRIMARY KEY` của Dimension!'
          ]
        },
        {
          title: '3. SCD Type 1 vs SCD Type 2 & Bẫy Point-in-Time (AS-OF) Join',
          table: {
            headers: ['Kiểu SCD', 'Cách xử lý khi đổi thuộc tính', 'Khi nào dùng'],
            rows: [
              ['Type 1 (Overwrite)', 'Ghi đè giá trị mới, mất lịch sử cũ', 'Sửa lỗi chính tả, email, thông tin không cần audit lịch sử'],
              ['Type 2 (Add Row)', 'Đóng dòng cũ (`valid_to = change_date - 1`, `is_current = 0`) + mở dòng mới (`valid_to = \'9999-12-31\'`, `is_current = 1`)', 'Hạng khách (`segment`), phòng ban nhân viên, giá bán theo thời kỳ']
            ]
          },
          code: "-- Point-in-Time (AS-OF) Join: lấy ĐÚNG hạng khách tại ngày đặt đơn!\nSELECT o.order_id, o.order_date, COALESCE(d.segment, 'Unknown') AS segment_at_order\nFROM orders o\nLEFT JOIN dim_customer_scd d\n  ON d.customer_id = o.customer_id\n AND o.order_date BETWEEN d.valid_from AND d.valid_to\nWHERE o.status = 'COMPLETED' AND o.is_test = 0;"
        }
      ]
    },
    11: {
      headline: 'Level 11 · Advanced Data Engineering SQL: Recursive, Gaps & Islands, Sessionization, CDC & Partitioning',
      sections: [
        {
          title: '1. Recursive CTE & Mẫu Gaps & Islands / Sessionization',
          bullets: [
            '**Recursive CTE (`WITH RECURSIVE`)**: luôn gồm **Anchor** (`SELECT` gốc) `UNION ALL` **Recursive term** (tự gọi lại chính CTE) + **điều kiện dừng** (nếu dữ liệu có chu trình vòng lặp, nhớ thêm mảng `path` và kiểm tra `NOT id = ANY(path)`!).',
            '**Gaps & Islands**: mẹo kinh điển tìm chuỗi ngày liên tiếp: **`grp = activity_date - (ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY activity_date))::int`**. Mọi ngày liền kề có **cùng giá trị `grp`**!',
            '**Sessionization (timeout 30 phút)**: tính `prev_time = LAG(event_time)`, gắn cờ `is_new = CASE WHEN event_time - prev_time > INTERVAL \'30 min\' OR prev_time IS NULL THEN 1 ELSE 0 END`, rồi **`SUM(is_new) OVER (...)`** để sinh `session_seq`!'
          ],
          code: "WITH flags AS (\n  SELECT customer_id, event_time,\n    CASE WHEN event_time - LAG(event_time) OVER w > INTERVAL '30 minutes'\n           OR LAG(event_time) OVER w IS NULL THEN 1 ELSE 0 END AS is_new\n  FROM app_events\n  WINDOW w AS (PARTITION BY customer_id ORDER BY event_time, event_id)\n)\nSELECT customer_id, event_time,\n  SUM(is_new) OVER (PARTITION BY customer_id ORDER BY event_time) AS session_seq\nFROM flags;"
        },
        {
          title: '2. CDC, Late-Arriving Data & Lookback Window',
          paragraphs: [
            'Trong hệ thống thực tế, event thường đến **trễ (late-arriving)** do mạng rớt hoặc retry queue. Nếu chỉ lọc `event_time > watermark`, bạn sẽ **đánh rơi vĩnh viễn** các event đến muộn!',
            '**Giải pháp chuẩn DE**: tách biệt `event_time` (lúc hành động xảy ra) với `ingested_at` (lúc hạ cánh vào RAW). Mỗi batch **quét lùi một cửa sổ Lookback** (`WHERE event_time >= watermark - INTERVAL \'3 days\'`) kết hợp **`ON CONFLICT (id) DO UPDATE`** (idempotent)!'
          ]
        },
        {
          title: '3. Declarative Table Partitioning & Partition Pruning (PostgreSQL)',
          table: {
            headers: ['Kiểu Partition', 'Khóa điển hình', 'Lợi ích chính'],
            rows: [
              ['RANGE', '`order_date` / `event_time` theo tháng hoặc ngày', 'Partition Pruning siêu nhanh + xóa dữ liệu cũ tức thì bằng `DROP TABLE child_part`'],
              ['LIST', '`country`, `region`, `tenant_id`', 'Cô lập dữ liệu theo khu vực / khách lớn'],
              ['HASH', '`user_id`', 'Chia đều dung lượng khi không có khóa thời gian']
            ]
          },
          paragraphs: [
            '**Lưu ý sống còn**: Partition Pruning chỉ chạy khi mệnh đề `WHERE` **SARGable** trên **đúng partition key** (`order_date >= \'2026-02-01\' AND order_date < \'2026-03-01\'`). Nếu bọc hàm `DATE_TRUNC(\'month\', order_date)`, PostgreSQL phải quét **tất cả** partition!'
          ],
          code: "CREATE TABLE ph_part_orders (\n  order_id INT NOT NULL,\n  order_date DATE NOT NULL,\n  amount NUMERIC(10,2)\n) PARTITION BY RANGE (order_date);\nCREATE TABLE ph_part_orders_2026_02 PARTITION OF ph_part_orders\n  FOR VALUES FROM ('2026-02-01') TO ('2026-03-01');"
        }
      ]
    }
  },

  problems: [
    /* ================= LEVEL 10: DATA WAREHOUSE (15 bài) ================= */
    {
      id: 'L10-E1', level: 10, diff: 'easy', type: 'query', orderMatters: true,
      title: '[Grain Check] Kiểm chứng độ mịn (Grain) của orders vs order_items',
      tags: ['Grain', 'Data Warehouse'],
      tables: ['orders', 'order_items'],
      prompt: 'Kiểm tra grain của 2 bảng: trả về 2 dòng (`tbl, total_rows, distinct_order_ids, is_order_grain`) dùng `UNION ALL` cho `\'orders\'` và `\'order_items\'`. Cột `is_order_grain` là `\'YES\'` nếu `COUNT(*) = COUNT(DISTINCT order_id)`, ngược lại `\'NO\'`. Sắp xếp `tbl ASC`.',
      edgeCases: '`orders` có 18/18 unique `order_id` (`YES`); `order_items` có 28 dòng / 18 `order_id` (`NO` — grain là `order_id, product_id`).',
      hints: ['Dùng COUNT(*) = COUNT(DISTINCT order_id) để phát hiện 1-N trước khi JOIN!'],
      starter: "SELECT 'orders' AS tbl, COUNT(*) AS total_rows, COUNT(DISTINCT order_id) AS distinct_order_ids\nFROM orders\n",
      solution: `SELECT 'order_items' AS tbl, COUNT(*)::int AS total_rows, COUNT(DISTINCT order_id)::int AS distinct_order_ids,\n  CASE WHEN COUNT(*) = COUNT(DISTINCT order_id) THEN 'YES' ELSE 'NO' END AS is_order_grain\nFROM order_items\nUNION ALL\nSELECT 'orders', COUNT(*)::int, COUNT(DISTINCT order_id)::int,\n  CASE WHEN COUNT(*) = COUNT(DISTINCT order_id) THEN 'YES' ELSE 'NO' END\nFROM orders\nORDER BY tbl ASC;`,
      explanation: 'Luôn kiểm chứng grain trước khi xây Fact hoặc JOIN — 90% lỗi nhân đôi doanh thu đến từ việc nhầm grain!'
    },
    {
      id: 'L10-E2', level: 10, diff: 'easy', type: 'query', orderMatters: true,
      title: '[SCD2 Current] Lấy trạng thái hiện tại (is_current = 1) của khách hàng',
      tags: ['SCD2', 'is_current'],
      tables: ['dim_customer_scd', 'customers'],
      prompt: 'Từ `dim_customer_scd` nối `customers`, lấy hạng phân khúc **hiện tại** (`is_current = 1`) của từng khách có trong bảng SCD. Trả về `customer_id, full_name, segment, valid_from`, sắp xếp `customer_id ASC`.',
      edgeCases: 'Lọc `d.is_current = 1` đảm bảo không bị nhân bản dòng với khách đã từng đổi hạng (`cust 1, 2`).',
      hints: ['WHERE d.is_current = 1'],
      starter: 'SELECT d.customer_id, c.full_name, d.segment, d.valid_from\nFROM dim_customer_scd d\nJOIN customers c ON c.customer_id = d.customer_id\n',
      solution: `SELECT d.customer_id, c.full_name, d.segment, d.valid_from\nFROM dim_customer_scd d\nJOIN customers c ON c.customer_id = d.customer_id\nWHERE d.is_current = 1\nORDER BY d.customer_id ASC;`,
      explanation: 'Khi báo cáo cần trạng thái *hôm nay*, luôn lọc `is_current = 1`; khi phân tích quá khứ phải dùng **AS-OF Join** (`L10-M1`).'
    },
    {
      id: 'L10-E3', level: 10, diff: 'easy', type: 'state', noOuterTx: true,
      title: '[Dimension DDL] Tạo bảng Dimension dùng Surrogate Key IDENTITY & Natural Key UNIQUE',
      tags: ['Surrogate Key', 'Natural Key', 'IDENTITY'],
      tables: [],
      prompt: 'Tạo bảng tạm `ph_dim_prod` theo chuẩn DW: `prod_sk INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY` (Surrogate Key), `product_id INT NOT NULL UNIQUE` (Natural Key), `product_name TEXT NOT NULL`, `category TEXT NOT NULL`. Chèn 2 dòng: `(101, \'Laptop Pro 14\', \'Laptop\')` và `(103, \'Màn hình 27 4K\', \'Màn hình\')` (để DB tự cấp `prod_sk`).',
      edgeCases: 'Không truyền `prod_sk` trong câu `INSERT` khi dùng `GENERATED ALWAYS AS IDENTITY`.',
      hints: ['CREATE TEMP TABLE ph_dim_prod (prod_sk INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, product_id INT NOT NULL UNIQUE, ...);'],
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.ph_dim_prod;',
      verifySql: 'SELECT prod_sk, product_id, product_name, category FROM ph_dim_prod ORDER BY prod_sk;',
      starter: 'CREATE TEMP TABLE ph_dim_prod (\n  \n);\n',
      solution: `CREATE TEMP TABLE ph_dim_prod (\n  prod_sk INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,\n  product_id INT NOT NULL UNIQUE,\n  product_name TEXT NOT NULL,\n  category TEXT NOT NULL\n);\nINSERT INTO ph_dim_prod (product_id, product_name, category) VALUES\n  (101, 'Laptop Pro 14', 'Laptop'),\n  (103, 'Màn hình 27 4K', 'Màn hình');`,
      explanation: 'Surrogate Key tách biệt kho DW khỏi sự thay đổi/tái sử dụng khóa ở hệ nguồn OLTP.'
    },
    {
      id: 'L10-E4', level: 10, diff: 'easy', type: 'query', orderMatters: true,
      title: '[Star Mart] Tổng hợp doanh thu gộp & số lượng bán theo danh mục sản phẩm',
      tags: ['Star Schema', 'Fact', 'Dimension'],
      tables: ['orders', 'order_items', 'products'],
      prompt: 'Xây truy vấn tổng hợp kiểu Star Mart cho đơn `COMPLETED & is_test = 0`: nối `order_items` (Fact line-item) với `orders` và `products` (Dimension), gom theo `p.category` tính `tong_sl` (`SUM(oi.qty)`), `gross_rev` (`SUM(oi.qty * oi.unit_price)`), `gross_profit` (`SUM(oi.qty * (oi.unit_price - p.cost))`). Sắp xếp `gross_rev DESC`.',
      edgeCases: 'Mọi phép nhân/trừ ở cấp `order_items` rồi `SUM` nên `gross_rev` & `gross_profit` là chỉ số **Additive** chuẩn!',
      hints: ['WHERE o.status = \'COMPLETED\' AND o.is_test = 0'],
      starter: 'SELECT p.category\nFROM order_items oi\nJOIN orders o ON o.order_id = oi.order_id\nJOIN products p ON p.product_id = oi.product_id\n',
      solution: `SELECT p.category,\n  SUM(oi.qty)::int AS tong_sl,\n  SUM(oi.qty * oi.unit_price) AS gross_rev,\n  SUM(oi.qty * (oi.unit_price - p.cost)) AS gross_profit\nFROM order_items oi\nJOIN orders o ON o.order_id = oi.order_id\nJOIN products p ON p.product_id = oi.product_id\nWHERE o.status = 'COMPLETED' AND o.is_test = 0\nGROUP BY p.category\nORDER BY gross_rev DESC;`,
      explanation: 'Fact giữ khóa + số đo ở mức chi tiết; Dimension `products` cung cấp `category` & `cost` để tính biên lợi nhuận.'
    },
    {
      id: 'L10-M1', level: 10, diff: 'medium', type: 'query', orderMatters: true,
      title: '[AS-OF Join] Nối orders với dim_customer_scd đúng thời điểm đặt đơn',
      tags: ['SCD2', 'AS-OF Join', 'LEFT JOIN'],
      tables: ['orders', 'dim_customer_scd'],
      prompt: 'Với đơn `COMPLETED & is_test = 0`, thực hiện **Point-in-Time (AS-OF) Join** sang `dim_customer_scd` sao cho `o.order_date BETWEEN d.valid_from AND d.valid_to`. Trả về `order_id, customer_id, order_date, segment_at_order` (`COALESCE(d.segment, \'Unknown\')`), sắp xếp `order_id ASC`.',
      edgeCases: 'Khách `1` đơn `1001` (`2026-01-05`) phải là **`VIP`** (không phải `Enterprise` hiện tại!). Khách `7` (`order_id 1009`) chưa có trong SCD nên phải là **`Unknown`**!',
      hints: ['LEFT JOIN dim_customer_scd d ON d.customer_id = o.customer_id AND o.order_date BETWEEN d.valid_from AND d.valid_to'],
      starter: 'SELECT o.order_id, o.customer_id, o.order_date\nFROM orders o\n',
      solution: `SELECT o.order_id, o.customer_id, o.order_date,\n  COALESCE(d.segment, 'Unknown') AS segment_at_order\nFROM orders o\nLEFT JOIN dim_customer_scd d\n  ON d.customer_id = o.customer_id\n AND o.order_date BETWEEN d.valid_from AND d.valid_to\nWHERE o.status = 'COMPLETED' AND o.is_test = 0\nORDER BY o.order_id ASC;`,
      explanation: 'Point-in-Time Join bảo toàn sự thật lịch sử — báo cáo tháng 1 sẽ không bao giờ bị nhảy số khi khách nâng hạng vào tháng 2!'
    },
    {
      id: 'L10-M2', level: 10, diff: 'medium', type: 'state', noOuterTx: true,
      title: '[SCD Type 1] Ghi đè thuộc tính không lưu lịch sử bằng Upsert',
      tags: ['SCD1', 'ON CONFLICT'],
      tables: [],
      prompt: 'Bảng `ph_dim_s1(customer_id INT PRIMARY KEY, full_name TEXT, city TEXT)` có `(1,\'Minh An\',\'TP.HCM\'), (2,\'Thu Trang\',\'Hà Nội\')`. Đồng bộ batch SCD Type 1: `(1,\'Nguyễn Minh An\',\'Đà Nẵng\')` và `(3,\'Quốc Huy\',\'TP.HCM\')` dùng `ON CONFLICT (customer_id) DO UPDATE` ghi đè cả `full_name` & `city`.',
      edgeCases: 'Dùng `IS DISTINCT FROM` tránh update dòng không thay đổi.',
      hints: ['ON CONFLICT (customer_id) DO UPDATE SET full_name = EXCLUDED.full_name, city = EXCLUDED.city'],
      setupSql: "CREATE TEMP TABLE ph_dim_s1 (customer_id INT PRIMARY KEY, full_name TEXT, city TEXT); INSERT INTO ph_dim_s1 VALUES (1, 'Minh An', 'TP.HCM'), (2, 'Thu Trang', 'Hà Nội');",
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.ph_dim_s1;',
      verifySql: 'SELECT customer_id, full_name, city FROM ph_dim_s1 ORDER BY customer_id;',
      starter: "INSERT INTO ph_dim_s1 (customer_id, full_name, city) VALUES\n  (1, 'Nguyễn Minh An', 'Đà Nẵng'),\n  (3, 'Quốc Huy', 'TP.HCM')\n",
      solution: `INSERT INTO ph_dim_s1 (customer_id, full_name, city) VALUES\n  (1, 'Nguyễn Minh An', 'Đà Nẵng'),\n  (3, 'Quốc Huy', 'TP.HCM')\nON CONFLICT (customer_id) DO UPDATE SET\n  full_name = EXCLUDED.full_name,\n  city = EXCLUDED.city\nWHERE (ph_dim_s1.full_name, ph_dim_s1.city) IS DISTINCT FROM (EXCLUDED.full_name, EXCLUDED.city);`,
      explanation: 'SCD Type 1 đơn giản, nhỏ gọn, chỉ nên dùng khi business xác nhận không cần tra lại giá trị cũ theo thời gian.'
    },
    {
      id: 'L10-M3', level: 10, diff: 'medium', type: 'query', orderMatters: true,
      title: '[Non-Additive Metric] Tính đúng AOV & Biên lợi nhuận % ở cấp tổng hợp',
      tags: ['Non-Additive', 'AOV', 'CTE'],
      tables: ['orders', 'order_items', 'products'],
      prompt: 'Không bao giờ tính `AVG(pct)` hay `AVG(line_item)` làm AOV! Với đơn `COMPLETED & is_test = 0`, tính `tong_don` (`COUNT(DISTINCT order_id)`), `total_gross`, `aov` (`total_gross / tong_don`, làm tròn 2 chữ số), `margin_pct` (`SUM(qty*(unit_price-cost))*100.0 / NULLIF(total_gross,0)`, làm tròn 2 chữ số) gom theo `o.channel`. Sắp xếp `total_gross DESC`.',
      edgeCases: 'Tính `SUM(tử) / SUM(mẫu)` thay vì `AVG(tử/mẫu)`!',
      hints: ['COUNT(DISTINCT o.order_id) AS tong_don'],
      starter: 'SELECT o.channel\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nJOIN products p ON p.product_id = oi.product_id\n',
      solution: `SELECT o.channel,\n  COUNT(DISTINCT o.order_id)::int AS tong_don,\n  SUM(oi.qty * oi.unit_price) AS total_gross,\n  ROUND((SUM(oi.qty * oi.unit_price) / NULLIF(COUNT(DISTINCT o.order_id), 0))::numeric, 2) AS aov,\n  ROUND((SUM(oi.qty * (oi.unit_price - p.cost)) * 100.0 / NULLIF(SUM(oi.qty * oi.unit_price), 0))::numeric, 2) AS margin_pct\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nJOIN products p ON p.product_id = oi.product_id\nWHERE o.status = 'COMPLETED' AND o.is_test = 0\nGROUP BY o.channel\nORDER BY total_gross DESC;`,
      explanation: 'Với chỉ số **Non-Additive** (`AOV`, `margin_pct`, `CVR`), luôn cộng dồn tử số & mẫu số trước rồi mới chia ở bước cuối.'
    },
    {
      id: 'L10-M4', level: 10, diff: 'medium', type: 'query', orderMatters: true,
      title: '[SCD2 Duration] Tính số ngày khách hàng giữ từng phân khúc (mốc 2026-03-15)',
      tags: ['SCD2', 'DATE', 'CASE WHEN'],
      tables: ['dim_customer_scd'],
      prompt: 'Từ `dim_customer_scd`, tính `days_in_segment`: nếu `valid_to = DATE \'9999-12-31\'` thì lấy `DATE \'2026-03-15\' - valid_from + 1`, ngược lại `valid_to - valid_from + 1` (tính cả ngày đầu & ngày cuối). Trả về `scd_id, customer_id, segment, days_in_segment`, sắp xếp `customer_id ASC, valid_from ASC`.',
      edgeCases: 'Thay sentinel date `9999-12-31` bằng ngày báo cáo cố định trước khi trừ ngày!',
      hints: ["(LEAST(valid_to, DATE '2026-03-15') - valid_from + 1) AS days_in_segment"],
      starter: 'SELECT scd_id, customer_id, segment\nFROM dim_customer_scd\n',
      solution: `SELECT scd_id, customer_id, segment,\n  (LEAST(valid_to, DATE '2026-03-15') - valid_from + 1) AS days_in_segment\nFROM dim_customer_scd\nORDER BY customer_id ASC, valid_from ASC;`,
      explanation: 'Dùng `LEAST(valid_to, DATE \'2026-03-15\')` xử lý gọn sentinel date `9999-12-31` trong 1 biểu thức!'
    },
    {
      id: 'L10-H1', level: 10, diff: 'hard', type: 'state', noOuterTx: true,
      title: '[SCD Type 2 Pipeline] Đóng bản cũ & mở bản mới (bỏ qua dòng không đổi)',
      tags: ['SCD2', 'Transaction', 'Pipeline'],
      tables: ['dim_customer_scd'],
      prompt: 'Bảng `ph_scd` sao chép từ `dim_customer_scd` (PK `scd_id GENERATED BY DEFAULT AS IDENTITY`). Batch ngày **`2026-03-01`** trong `ph_scd_chg` có: `(3, \'Enterprise\')` *(đổi từ Standard)* và `(6, \'Enterprise\')` *(KHÔNG đổi)*. Trong 1 `BEGIN ... COMMIT`: (1) đóng bản cũ `is_current = 1` của các khách **thực sự đổi segment** (`valid_to = \'2026-02-28\', is_current = 0`), (2) chèn bản mới (`valid_from = \'2026-03-01\', valid_to = \'9999-12-31\', is_current = 1`). Không được tạo thêm dòng cho khách `6`!',
      edgeCases: 'Nhớ điều kiện `d.segment IS DISTINCT FROM s.segment` ở CẢ 2 bước (hoặc dùng `UPDATE ... RETURNING` trong data-modifying CTE!).',
      hints: ['Dùng UPDATE ph_scd ... SET valid_to = \'2026-02-28\', is_current = 0 FROM ph_scd_chg ... WHERE d.segment IS DISTINCT FROM s.segment'],
      setupSql: "CREATE TEMP TABLE ph_scd (scd_id INT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY, customer_id INT NOT NULL, segment TEXT NOT NULL, valid_from DATE NOT NULL, valid_to DATE NOT NULL, is_current INT NOT NULL); INSERT INTO ph_scd (customer_id, segment, valid_from, valid_to, is_current) SELECT customer_id, segment, valid_from, valid_to, is_current FROM dim_customer_scd ORDER BY scd_id; CREATE TEMP TABLE ph_scd_chg (customer_id INT PRIMARY KEY, segment TEXT NOT NULL); INSERT INTO ph_scd_chg VALUES (3, 'Enterprise'), (6, 'Enterprise');",
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.ph_scd_chg, pg_temp.ph_scd;',
      verifySql: 'SELECT customer_id, segment, valid_from, valid_to, is_current FROM ph_scd WHERE customer_id IN (3, 6) ORDER BY customer_id, valid_from;',
      starter: 'BEGIN;\n  -- 1. Đóng dòng cũ bị đổi\n  \n  -- 2. Chèn dòng mới cho khách đổi\n  \nCOMMIT;\n',
      solution: `BEGIN;\n  WITH closed AS (\n    UPDATE ph_scd d\n    SET valid_to = DATE '2026-02-28', is_current = 0\n    FROM ph_scd_chg s\n    WHERE d.customer_id = s.customer_id\n      AND d.is_current = 1\n      AND d.segment IS DISTINCT FROM s.segment\n    RETURNING s.customer_id, s.segment\n  )\n  INSERT INTO ph_scd (customer_id, segment, valid_from, valid_to, is_current)\n  SELECT customer_id, segment, DATE '2026-03-01', DATE '9999-12-31', 1\n  FROM closed;\nCOMMIT;`,
      explanation: 'Data-modifying CTE (`WITH closed AS (UPDATE ... RETURNING) INSERT ...`) đảm bảo cực kỳ gọn, atomic và không thể chèn dòng thừa cho khách không đổi!'
    },
    {
      id: 'L10-H2', level: 10, diff: 'hard', type: 'query', orderMatters: true,
      title: '[SCD2 Audit] Phát hiện chồng lấn ngày (Overlap) & trùng is_current = 1',
      tags: ['SCD2', 'Data Quality', 'LAG'],
      tables: [],
      prompt: 'Cho bảng SCD2 mẫu trong CTE `bad_scd(cust_id, valid_from, valid_to, is_current)`. Hãy tìm các khách hàng bị lỗi: gắn `OVERLAP` nếu `valid_from <= LAG(valid_to)` (chồng lấn ngày liên tiếp), `GAP` nếu `valid_from > LAG(valid_to) + 1` (bị hở ngày), `MULTI_CURRENT` nếu `SUM(is_current) OVER (PARTITION BY cust_id) > 1`. Chỉ trả về các dòng có lỗi: `cust_id, valid_from, issue`, sắp xếp `cust_id ASC, valid_from ASC`.',
      edgeCases: 'Một khách có thể bị đồng thời 2 lỗi trên các dòng khác nhau — kiểm tra theo thứ tự `OVERLAP`, `GAP`, `MULTI_CURRENT`.',
      hints: ['Dùng LAG(valid_to) OVER (PARTITION BY cust_id ORDER BY valid_from) và SUM(is_current) OVER (PARTITION BY cust_id).'],
      starter: `WITH bad_scd(cust_id, valid_from, valid_to, is_current) AS (\n  VALUES\n    (1, DATE '2026-01-01', DATE '2026-01-31', 0),\n    (1, DATE '2026-01-25', DATE '9999-12-31', 1),\n    (2, DATE '2026-01-01', DATE '2026-01-10', 0),\n    (2, DATE '2026-01-15', DATE '9999-12-31', 1),\n    (3, DATE '2026-01-01', DATE '2026-02-01', 1),\n    (3, DATE '2026-02-02', DATE '9999-12-31', 1)\n)\n`,
      solution: `WITH bad_scd(cust_id, valid_from, valid_to, is_current) AS (\n  VALUES\n    (1, DATE '2026-01-01', DATE '2026-01-31', 0),\n    (1, DATE '2026-01-25', DATE '9999-12-31', 1),\n    (2, DATE '2026-01-01', DATE '2026-01-10', 0),\n    (2, DATE '2026-01-15', DATE '9999-12-31', 1),\n    (3, DATE '2026-01-01', DATE '2026-02-01', 1),\n    (3, DATE '2026-02-02', DATE '9999-12-31', 1)\n),\nw AS (\n  SELECT *,\n    LAG(valid_to) OVER (PARTITION BY cust_id ORDER BY valid_from) AS prev_to,\n    SUM(is_current) OVER (PARTITION BY cust_id) AS cur_cnt\n  FROM bad_scd\n),\nflagged AS (\n  SELECT cust_id, valid_from,\n    CASE\n      WHEN prev_to IS NOT NULL AND valid_from <= prev_to THEN 'OVERLAP'\n      WHEN prev_to IS NOT NULL AND valid_from > prev_to + 1 THEN 'GAP'\n      WHEN cur_cnt > 1 THEN 'MULTI_CURRENT'\n    END AS issue\n  FROM w\n)\nSELECT cust_id, valid_from, issue\nFROM flagged\nWHERE issue IS NOT NULL\nORDER BY cust_id ASC, valid_from ASC;`,
      explanation: 'Mọi kho DW nghiêm túc đều có unit test tự động rà 3 lỗi tử huyệt này của bảng SCD2 (`OVERLAP`, `GAP`, `MULTI_CURRENT`).'
    },
    {
      id: 'L10-H3', level: 10, diff: 'hard', type: 'state', noOuterTx: true,
      title: '[Star Schema DDL] Dựng fact_sales_line đúng grain kèm date_key & gross_margin',
      tags: ['Star Schema', 'date_key', 'Fact'],
      tables: ['orders', 'order_items', 'products'],
      prompt: 'Tạo bảng tạm `ph_fact_line(order_id INT, product_id INT, date_key INT, qty INT, net_line_rev NUMERIC(10,2), gross_margin NUMERIC(10,2), PRIMARY KEY (order_id, product_id))`. Nạp các đơn `COMPLETED & is_test = 0` với `date_key = TO_CHAR(o.order_date, \'YYYYMMDD\')::int`, `net_line_rev = ROUND(oi.qty * oi.unit_price * (1 - COALESCE(o.discount_pct,0)/100.0)::numeric, 2)`, `gross_margin = net_line_rev - oi.qty * p.cost` (làm tròn 2 chữ số).',
      edgeCases: '`date_key` dạng `YYYYMMDD` kiểu `INT` (vd `20260105`) là chuẩn join nhanh sang `dim_date`.',
      hints: ['Dùng ROUND(((oi.qty * oi.unit_price * (1 - COALESCE(o.discount_pct,0)/100.0)) - oi.qty * p.cost)::numeric, 2)'],
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.ph_fact_line;',
      verifySql: 'SELECT order_id, product_id, date_key, qty, net_line_rev, gross_margin FROM ph_fact_line ORDER BY order_id, product_id;',
      starter: 'CREATE TEMP TABLE ph_fact_line (\n  order_id INT NOT NULL,\n  product_id INT NOT NULL,\n  date_key INT NOT NULL,\n  qty INT NOT NULL,\n  net_line_rev NUMERIC(10,2) NOT NULL,\n  gross_margin NUMERIC(10,2) NOT NULL,\n  PRIMARY KEY (order_id, product_id)\n);\n',
      solution: `CREATE TEMP TABLE ph_fact_line (\n  order_id INT NOT NULL,\n  product_id INT NOT NULL,\n  date_key INT NOT NULL,\n  qty INT NOT NULL,\n  net_line_rev NUMERIC(10,2) NOT NULL,\n  gross_margin NUMERIC(10,2) NOT NULL,\n  PRIMARY KEY (order_id, product_id)\n);\nINSERT INTO ph_fact_line (order_id, product_id, date_key, qty, net_line_rev, gross_margin)\nSELECT o.order_id, oi.product_id,\n  TO_CHAR(o.order_date, 'YYYYMMDD')::int,\n  oi.qty,\n  ROUND((oi.qty * oi.unit_price * (1 - COALESCE(o.discount_pct, 0) / 100.0))::numeric, 2),\n  ROUND(((oi.qty * oi.unit_price * (1 - COALESCE(o.discount_pct, 0) / 100.0)) - oi.qty * p.cost)::numeric, 2)\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nJOIN products p ON p.product_id = oi.product_id\nWHERE o.status = 'COMPLETED' AND o.is_test = 0;`,
      explanation: 'Tách rõ grain `order_id, product_id` + khóa ngày `date_key` cho phép slice & dice tức thì trên mọi chiều sản phẩm, khách hàng, thời gian.'
    },
    {
      id: 'L10-C1', level: 10, diff: 'combo', type: 'query', orderMatters: true,
      title: '[Combo] Chứng minh độ lệch doanh thu khi join nhầm is_current thay vì AS-OF',
      tags: ['SCD2', 'AS-OF Join', 'Audit'],
      tables: ['orders', 'order_items', 'dim_customer_scd'],
      prompt: 'Với đơn `COMPLETED & is_test = 0` trong **tháng 01/2026**, so sánh doanh thu gộp (`gross_rev`) theo `segment` giữa **cách SAI (`is_current = 1`)** (`cur_rev`) và **cách ĐÚNG (AS-OF `BETWEEN valid_from AND valid_to`)** (`asof_rev`). Dùng `FULL OUTER JOIN` trên `segment`, trả về `segment, cur_rev, asof_rev, chenh_lech` (`COALESCE(asof_rev,0) - COALESCE(cur_rev,0)`). Sắp xếp `segment ASC`.',
      edgeCases: 'Tháng 1, khách `1` đặt `3.640` khi đang là `VIP` (hiện tại `Enterprise`) — join nhầm `is_current` làm `Enterprise` bị thổi phồng ảo!',
      hints: ['Dựng 2 CTE: by_cur và by_asof rồi FULL OUTER JOIN trên segment.'],
      starter: 'WITH ord AS (\n  \n)\n',
      solution: `WITH ord AS (\n  SELECT o.order_id, o.customer_id, o.order_date, SUM(oi.qty * oi.unit_price) AS gross_rev\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'COMPLETED' AND o.is_test = 0\n    AND o.order_date >= DATE '2026-01-01' AND o.order_date < DATE '2026-02-01'\n  GROUP BY o.order_id, o.customer_id, o.order_date\n),\nby_cur AS (\n  SELECT COALESCE(d.segment, 'Unknown') AS segment, SUM(o.gross_rev) AS cur_rev\n  FROM ord o LEFT JOIN dim_customer_scd d ON d.customer_id = o.customer_id AND d.is_current = 1\n  GROUP BY 1\n),\nby_asof AS (\n  SELECT COALESCE(d.segment, 'Unknown') AS segment, SUM(o.gross_rev) AS asof_rev\n  FROM ord o LEFT JOIN dim_customer_scd d ON d.customer_id = o.customer_id AND o.order_date BETWEEN d.valid_from AND d.valid_to\n  GROUP BY 1\n)\nSELECT COALESCE(c.segment, a.segment) AS segment,\n  COALESCE(c.cur_rev, 0) AS cur_rev,\n  COALESCE(a.asof_rev, 0) AS asof_rev,\n  COALESCE(a.asof_rev, 0) - COALESCE(c.cur_rev, 0) AS chenh_lech\nFROM by_cur c\nFULL OUTER JOIN by_asof a ON a.segment = c.segment\nORDER BY segment ASC;`,
      explanation: 'Con số lệch thực tế giúp giải thích ngay cho PM/Stakeholder vì sao phải đầu tư SCD Type 2.'
    },
    {
      id: 'L10-C2', level: 10, diff: 'combo', type: 'query', orderMatters: true,
      title: '[Combo] Làm phẳng Snowflake thành Star Dimension: dim_employee_flat',
      tags: ['Star Schema', 'SELF JOIN', 'LEFT JOIN'],
      tables: ['employees', 'departments'],
      prompt: 'Chuyển mô hình chuẩn hóa `employees` + `departments` thành Dimension phẳng cho BI: `emp_id, full_name, title, dept_name, city, manager_name` (`COALESCE(m.full_name, \'TOP_LEVEL\')`). Lấy nhân viên `is_active = 1`, sắp xếp `emp_id ASC`.',
      edgeCases: 'Phải dùng `LEFT JOIN` tự nối `employees m` để không làm rơi CEO (`manager_id IS NULL`)!',
      hints: ['LEFT JOIN employees m ON m.emp_id = e.manager_id'],
      starter: 'SELECT e.emp_id, e.full_name, e.title, d.dept_name, d.city\nFROM employees e\nJOIN departments d ON d.dept_id = e.dept_id\n',
      solution: `SELECT e.emp_id, e.full_name, e.title, d.dept_name, d.city,\n  COALESCE(m.full_name, 'TOP_LEVEL') AS manager_name\nFROM employees e\nJOIN departments d ON d.dept_id = e.dept_id\nLEFT JOIN employees m ON m.emp_id = e.manager_id\nWHERE e.is_active = 1\nORDER BY e.emp_id ASC;`,
      explanation: 'Làm phẳng (denormalize) Dimension sẵn ở tầng DW giúp mọi tool BI kéo thả chỉ cần 1 JOIN duy nhất tới Fact.'
    },
    {
      id: 'L10-R1', level: 10, diff: 'real', type: 'state', noOuterTx: true,
      title: '[Thực tế] Job SCD Type 2 hàng loạt: Đổi hạng + Khách mới + Bỏ qua không đổi (sql.xlsx)',
      tags: ['SCD2', 'Batch ETL', 'Data Warehouse'],
      tables: ['dim_customer_scd'],
      prompt: 'Đúng chuẩn `sql.xlsx` Level 10: trên `ph_r1_scd` (chép từ `dim_customer_scd`), batch ngày **`2026-03-10`** gồm `(3, \'Enterprise\')` *(đổi)*, `(5, \'VIP\')` *(giữ nguyên)*, `(7, \'Standard\')` *(khách mới tinh chưa có trong SCD!)*. Hãy trong 1 `BEGIN ... COMMIT`: (1) đóng bản cũ & mở bản mới cho khách **đổi** (`3`), (2) chèn mới cho khách **chưa tồn tại** (`7`), (3) **không tạo thêm dòng** cho khách `5`!',
      edgeCases: 'Cả `3` (đổi) và `7` (mới) đều được xử lý sạch; `5` giữ nguyên đúng 1 dòng gốc.',
      hints: ['Bước 1: WITH closed AS (UPDATE ... RETURNING) INSERT ... cho khách đổi.', 'Bước 2: INSERT ... WHERE NOT EXISTS (...) cho khách mới tinh.'],
      setupSql: "CREATE TEMP TABLE ph_r1_scd (scd_id INT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY, customer_id INT NOT NULL, segment TEXT NOT NULL, valid_from DATE NOT NULL, valid_to DATE NOT NULL, is_current INT NOT NULL); INSERT INTO ph_r1_scd (customer_id, segment, valid_from, valid_to, is_current) SELECT customer_id, segment, valid_from, valid_to, is_current FROM dim_customer_scd ORDER BY scd_id; CREATE TEMP TABLE ph_r1_src (customer_id INT PRIMARY KEY, segment TEXT NOT NULL); INSERT INTO ph_r1_src VALUES (3, 'Enterprise'), (5, 'VIP'), (7, 'Standard');",
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.ph_r1_src, pg_temp.ph_r1_scd;',
      verifySql: 'SELECT customer_id, segment, valid_from, valid_to, is_current FROM ph_r1_scd WHERE customer_id IN (3, 5, 7) ORDER BY customer_id, valid_from;',
      starter: 'BEGIN;\n  -- 1. Khách đổi thuộc tính\n  \n  -- 2. Khách mới chưa có trong dim\n  \nCOMMIT;\n',
      solution: `BEGIN;\n  WITH closed AS (\n    UPDATE ph_r1_scd d\n    SET valid_to = DATE '2026-03-09', is_current = 0\n    FROM ph_r1_src s\n    WHERE d.customer_id = s.customer_id\n      AND d.is_current = 1\n      AND d.segment IS DISTINCT FROM s.segment\n    RETURNING s.customer_id, s.segment\n  )\n  INSERT INTO ph_r1_scd (customer_id, segment, valid_from, valid_to, is_current)\n  SELECT customer_id, segment, DATE '2026-03-10', DATE '9999-12-31', 1\n  FROM closed;\n\n  INSERT INTO ph_r1_scd (customer_id, segment, valid_from, valid_to, is_current)\n  SELECT s.customer_id, s.segment, DATE '2026-03-10', DATE '9999-12-31', 1\n  FROM ph_r1_src s\n  WHERE NOT EXISTS (\n    SELECT 1 FROM ph_r1_scd d WHERE d.customer_id = s.customer_id\n  );\nCOMMIT;`,
      explanation: 'Đủ 3 nhánh thực chiến của SCD2 loader (Insert new / Expire+Insert changed / Ignore unchanged) chạy atomic trong 1 transaction.'
    },
    {
      id: 'L10-R2', level: 10, diff: 'real', type: 'query', orderMatters: true,
      title: '[Thực tế] Báo cáo Doanh thu & Biên lợi nhuận theo Segment lịch sử (AS-OF) × Category',
      tags: ['SCD2', 'AS-OF Join', 'Star Schema'],
      tables: ['orders', 'order_items', 'products', 'dim_customer_scd'],
      prompt: 'Xây báo cáo phân tích cấp C-level cho đơn `COMPLETED & is_test = 0`: nối `order_items` → `orders` → `products` và **AS-OF `LEFT JOIN` `dim_customer_scd`** (`o.order_date BETWEEN d.valid_from AND d.valid_to`). Gom theo `(segment_at_order, p.category)` tính `net_rev` (`ROUND(SUM(oi.qty * oi.unit_price * (1 - COALESCE(o.discount_pct,0)/100.0))::numeric, 2)`) và `gross_profit` (dựa trên `net_rev - qty * cost`). Sắp xếp `segment_at_order ASC, net_rev DESC, p.category ASC`.',
      edgeCases: 'Khách `7` chưa có SCD rơi gọn vào nhóm `\'Unknown\'`, không bị mất doanh thu do `INNER JOIN`!',
      hints: ["COALESCE(d.segment, 'Unknown') AS segment_at_order"],
      starter: "SELECT COALESCE(d.segment, 'Unknown') AS segment_at_order, p.category\nFROM order_items oi\n",
      solution: `SELECT COALESCE(d.segment, 'Unknown') AS segment_at_order, p.category,\n  ROUND(SUM(oi.qty * oi.unit_price * (1 - COALESCE(o.discount_pct, 0) / 100.0))::numeric, 2) AS net_rev,\n  ROUND(SUM(oi.qty * oi.unit_price * (1 - COALESCE(o.discount_pct, 0) / 100.0) - oi.qty * p.cost)::numeric, 2) AS gross_profit\nFROM order_items oi\nJOIN orders o ON o.order_id = oi.order_id\nJOIN products p ON p.product_id = oi.product_id\nLEFT JOIN dim_customer_scd d\n  ON d.customer_id = o.customer_id\n AND o.order_date BETWEEN d.valid_from AND d.valid_to\nWHERE o.status = 'COMPLETED' AND o.is_test = 0\nGROUP BY 1, p.category\nORDER BY segment_at_order ASC, net_rev DESC, p.category ASC;`,
      explanation: 'Kết hợp Star Schema + SCD2 AS-OF + xử lý Unknown Member tạo ra báo cáo chuẩn phân tích ban điều hành.'
    },

    /* ================= LEVEL 11: ADVANCED DATA ENGINEERING SQL (15 bài) ================= */
    {
      id: 'L11-E1', level: 11, diff: 'easy', type: 'query', orderMatters: true,
      title: '[Recursive CTE] Khởi động: Sinh chuỗi 1..7 kèm tổng cộng dồn',
      tags: ['WITH RECURSIVE'],
      tables: [],
      prompt: 'Dùng `WITH RECURSIVE` sinh bảng gồm 7 dòng (`n, cum_sum`): `(1, 1), (2, 3), (3, 6), ..., (7, 28)`. Sắp xếp `n ASC`.',
      edgeCases: 'Luôn kiểm tra điều kiện dừng (`WHERE n < 7`) để tránh lặp vô hạn!',
      hints: ['SELECT n + 1, cum_sum + (n + 1) FROM r WHERE n < 7'],
      starter: 'WITH RECURSIVE r(n, cum_sum) AS (\n  SELECT 1, 1\n  UNION ALL\n  \n)\n',
      solution: `WITH RECURSIVE r(n, cum_sum) AS (\n  SELECT 1, 1\n  UNION ALL\n  SELECT n + 1, cum_sum + (n + 1)\n  FROM r\n  WHERE n < 7\n)\nSELECT n, cum_sum FROM r ORDER BY n ASC;`,
      explanation: 'Khung cơ bản của mọi `WITH RECURSIVE`: Anchor (điểm xuất phát) `UNION ALL` bước lặp + điều kiện dừng.'
    },
    {
      id: 'L11-E2', level: 11, diff: 'easy', type: 'query', orderMatters: true,
      title: '[Gaps] Tìm các mã order_id bị thiếu trong dãy 1001..1020',
      tags: ['Gaps', 'generate_series', 'LEFT JOIN'],
      tables: ['orders'],
      prompt: 'Sinh dãy số nguyên `1001..1020` bằng `generate_series(1001, 1020) AS expected_id` và tìm các mã **chưa tồn tại** trong `orders`. Trả về `missing_id`, sắp xếp `missing_id ASC`.',
      edgeCases: 'Trong `pg_roadmap`, `orders` có đủ `1001..1018` nên 2 mã thiếu là `1019, 1020`.',
      hints: ['WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.order_id = g.expected_id)'],
      starter: 'SELECT g.expected_id AS missing_id\nFROM generate_series(1001, 1020) AS g(expected_id)\n',
      solution: `SELECT g.expected_id AS missing_id\nFROM generate_series(1001, 1020) AS g(expected_id)\nWHERE NOT EXISTS (\n  SELECT 1 FROM orders o WHERE o.order_id = g.expected_id\n)\nORDER BY missing_id ASC;`,
      explanation: 'Kiểm tra missing sequence IDs cực kỳ hữu ích khi audit mất mát giao dịch từ webhook/payment gateway.'
    },
    {
      id: 'L11-E3', level: 11, diff: 'easy', type: 'query', orderMatters: true,
      title: '[Advanced Frame] RANGE theo INTERVAL 6 ngày lịch thực sự (PG11+)',
      tags: ['RANGE', 'INTERVAL', 'Window Frame'],
      tables: ['orders'],
      prompt: 'Không cần Date Spine nếu chỉ đếm trên các ngày có giao dịch! Trên `orders` (`COMPLETED & is_test = 0`), với mỗi dòng hãy tính `don_7d` = số đơn có `order_date` nằm trong **`[order_date - 6 ngày, order_date]`** dùng **`RANGE BETWEEN INTERVAL \'6 days\' PRECEDING AND CURRENT ROW`** (chú ý PG yêu cầu ép `order_date::timestamp` cho `RANGE INTERVAL`!). Trả về `order_id, order_date, don_7d`, sắp xếp `order_date ASC, order_id ASC`.',
      edgeCases: 'PostgreSQL 11+ hỗ trợ `RANGE` theo `INTERVAL` trực tiếp trên cột `TIMESTAMP` / `TIMESTAMPTZ`!',
      hints: ["COUNT(*) OVER (ORDER BY order_date::timestamp RANGE BETWEEN INTERVAL '6 days' PRECEDING AND CURRENT ROW) AS don_7d"],
      starter: 'SELECT order_id, order_date\nFROM orders\n',
      solution: `SELECT order_id, order_date,\n  COUNT(*) OVER (\n    ORDER BY order_date::timestamp\n    RANGE BETWEEN INTERVAL '6 days' PRECEDING AND CURRENT ROW\n  )::int AS don_7d\nFROM orders\nWHERE status = 'COMPLETED' AND is_test = 0\nORDER BY order_date ASC, order_id ASC;`,
      explanation: '`RANGE ... INTERVAL` trong PostgreSQL xử lý khoảng ngày lịch chính xác ngay cả khi có ngày bị khuyết dữ liệu.'
    },
    {
      id: 'L11-E4', level: 11, diff: 'easy', type: 'query', orderMatters: true,
      title: '[Late Data] Phát hiện bản ghi đến muộn hơn 10 phút so với event_time',
      tags: ['Late Data', 'INTERVAL'],
      tables: [],
      prompt: 'Cho 4 sự kiện trong CTE `ev(id, event_time, ingested_at)`. Hãy tính `delay_min = EXTRACT(EPOCH FROM (ingested_at - event_time))::int / 60` và chỉ trả về các sự kiện **đến muộn (`delay_min > 10`)**: `id, delay_min`, sắp xếp `delay_min DESC, id ASC`.',
      edgeCases: 'Chênh lệch giữa `ingested_at` (thời điểm hạ cánh RAW) và `event_time` (thời điểm phát sinh thật) chính là ingestion lag.',
      hints: ['EXTRACT(EPOCH FROM (ingested_at - event_time))::int / 60 AS delay_min'],
      starter: `WITH ev(id, event_time, ingested_at) AS (\n  VALUES\n    (1, TIMESTAMPTZ '2026-03-01 09:00+00', TIMESTAMPTZ '2026-03-01 09:02+00'),\n    (2, TIMESTAMPTZ '2026-03-01 09:00+00', TIMESTAMPTZ '2026-03-01 09:45+00'),\n    (3, TIMESTAMPTZ '2026-03-01 10:00+00', TIMESTAMPTZ '2026-03-01 10:08+00'),\n    (4, TIMESTAMPTZ '2026-03-01 08:00+00', TIMESTAMPTZ '2026-03-01 11:30+00')\n)\n`,
      solution: `WITH ev(id, event_time, ingested_at) AS (\n  VALUES\n    (1, TIMESTAMPTZ '2026-03-01 09:00+00', TIMESTAMPTZ '2026-03-01 09:02+00'),\n    (2, TIMESTAMPTZ '2026-03-01 09:00+00', TIMESTAMPTZ '2026-03-01 09:45+00'),\n    (3, TIMESTAMPTZ '2026-03-01 10:00+00', TIMESTAMPTZ '2026-03-01 10:08+00'),\n    (4, TIMESTAMPTZ '2026-03-01 08:00+00', TIMESTAMPTZ '2026-03-01 11:30+00')\n),\nlagged AS (\n  SELECT id, (EXTRACT(EPOCH FROM (ingested_at - event_time)) / 60)::int AS delay_min\n  FROM ev\n)\nSELECT id, delay_min\nFROM lagged\nWHERE delay_min > 10\nORDER BY delay_min DESC, id ASC;`,
      explanation: 'Theo dõi ingestion lag (`ingested_at - event_time`) giúp đội DE quyết định kích thước **Lookback Window** phù hợp!'
    },
    {
      id: 'L11-M1', level: 11, diff: 'medium', type: 'query', orderMatters: true,
      title: '[Recursive CTE] Duyệt cây quản lý nhân sự (Org Chart + depth + path)',
      tags: ['WITH RECURSIVE', 'Hierarchy'],
      tables: ['employees'],
      prompt: 'Duyệt cây tổ chức của nhân viên `is_active = 1` bắt đầu từ CEO (`manager_id IS NULL`, `depth = 0`, `path = full_name`). Mỗi cấp con nối thêm `\' > \' || e.full_name` và `depth + 1`. Trả về `emp_id, full_name, depth, path`, sắp xếp `depth ASC, emp_id ASC`.',
      edgeCases: 'Lọc `is_active = 1` ở cả anchor và nhánh đệ quy (`emp_id 12` nghỉ việc sẽ bị loại!).',
      hints: ["SELECT e.emp_id, e.full_name, t.depth + 1, t.path || ' > ' || e.full_name FROM employees e JOIN tree t ON e.manager_id = t.emp_id WHERE e.is_active = 1"],
      starter: 'WITH RECURSIVE tree AS (\n  SELECT emp_id, full_name, 0 AS depth, full_name::text AS path\n  FROM employees\n  WHERE manager_id IS NULL AND is_active = 1\n  UNION ALL\n  \n)\n',
      solution: `WITH RECURSIVE tree AS (\n  SELECT emp_id, full_name, 0 AS depth, full_name::text AS path\n  FROM employees\n  WHERE manager_id IS NULL AND is_active = 1\n  UNION ALL\n  SELECT e.emp_id, e.full_name, t.depth + 1, t.path || ' > ' || e.full_name\n  FROM employees e\n  JOIN tree t ON e.manager_id = t.emp_id\n  WHERE e.is_active = 1\n)\nSELECT emp_id, full_name, depth, path\nFROM tree\nORDER BY depth ASC, emp_id ASC;`,
      explanation: 'Nhân viên `9 (Ngô Ngọc Lan)` ở tầng sâu nhất `depth = 3` dưới `CEO > Lê Thu Trang > Đặng Thu Hà > Ngô Ngọc Lan`.'
    },
    {
      id: 'L11-M2', level: 11, diff: 'medium', type: 'query', orderMatters: true,
      title: '[Gaps & Islands] Tìm chuỗi ngày đăng nhập liên tiếp (User Streak)',
      tags: ['Gaps & Islands', 'ROW_NUMBER'],
      tables: [],
      prompt: 'Cho log đăng nhập trong CTE `logins(user_id, d)` (chưa trùng). Dùng mẹo **`grp = d - (ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY d))::int`** để gom các chuỗi ngày liên tiếp thành từng đảo (`streak_start, streak_end, streak_len`). Trả về `user_id, streak_start, streak_end, streak_len`, sắp xếp `user_id ASC, streak_start ASC`.',
      edgeCases: 'Nếu dữ liệu thực tế có nhiều login cùng ngày, nhớ `SELECT DISTINCT user_id, d` trước khi đánh `ROW_NUMBER()`!',
      hints: ['GROUP BY user_id, grp rồi lấy MIN(d), MAX(d), COUNT(*)::int.'],
      starter: `WITH logins(user_id, d) AS (\n  VALUES\n    (1, DATE '2026-03-01'), (1, DATE '2026-03-02'), (1, DATE '2026-03-03'),\n    (1, DATE '2026-03-05'), (1, DATE '2026-03-06'),\n    (2, DATE '2026-03-01'), (2, DATE '2026-03-03')\n)\n`,
      solution: `WITH logins(user_id, d) AS (\n  VALUES\n    (1, DATE '2026-03-01'), (1, DATE '2026-03-02'), (1, DATE '2026-03-03'),\n    (1, DATE '2026-03-05'), (1, DATE '2026-03-06'),\n    (2, DATE '2026-03-01'), (2, DATE '2026-03-03')\n),\ngrp_cte AS (\n  SELECT user_id, d,\n    d - (ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY d))::int AS grp\n  FROM logins\n)\nSELECT user_id, MIN(d) AS streak_start, MAX(d) AS streak_end, COUNT(*)::int AS streak_len\nFROM grp_cte\nGROUP BY user_id, grp\nORDER BY user_id ASC, streak_start ASC;`,
      explanation: 'Khi ngày tăng 1 và `ROW_NUMBER` cũng tăng 1, hiệu số `d - rn` giữ nguyên không đổi trên toàn bộ 1 chuỗi liên tiếp!'
    },
    {
      id: 'L11-M3', level: 11, diff: 'medium', type: 'query', orderMatters: true,
      title: '[Sessionization] Tách phiên 30 phút không hoạt động trên app_events',
      tags: ['Sessionization', 'LAG', 'SUM OVER'],
      tables: ['app_events'],
      prompt: 'Tự tính lại phiên dựa trên **khoảng lặng > 30 phút** (`INTERVAL \'30 minutes\'`) theo từng `customer_id` trong `app_events` (không dựa cột `session_id` gốc!). Gắn `sess_num = SUM(is_new) OVER (PARTITION BY customer_id ORDER BY event_time, event_id)`. Trả về `customer_id, event_id, event_time, sess_num`, sắp xếp `customer_id ASC, event_time ASC, event_id ASC`.',
      edgeCases: 'Khách `5` có `event_id 10` (`14:00`) và `event_id 11` (`14:45`) cách **45 phút** nên tự tách thành `sess_num = 1` và `sess_num = 2`!',
      hints: ['Bước 1: tính prev_t = LAG(event_time). Bước 2: is_new = 1 nếu prev_t IS NULL hoặc event_time - prev_t > INTERVAL \'30 minutes\'. Bước 3: SUM(is_new) OVER (...).'],
      starter: 'WITH lagged AS (\n  \n)\n',
      solution: `WITH lagged AS (\n  SELECT customer_id, event_id, event_time,\n    LAG(event_time) OVER (PARTITION BY customer_id ORDER BY event_time, event_id) AS prev_t\n  FROM app_events\n),\nflags AS (\n  SELECT customer_id, event_id, event_time,\n    CASE WHEN prev_t IS NULL OR event_time - prev_t > INTERVAL '30 minutes' THEN 1 ELSE 0 END AS is_new\n  FROM lagged\n)\nSELECT customer_id, event_id, event_time,\n  SUM(is_new) OVER (PARTITION BY customer_id ORDER BY event_time, event_id)::int AS sess_num\nFROM flags\nORDER BY customer_id ASC, event_time ASC, event_id ASC;`,
      explanation: 'Mẫu `LAG` → cờ `is_new` → `SUM() OVER` là câu hỏi phỏng vấn Data Engineer phổ biến bậc nhất (GA4/Mixpanel clickstream).'
    },
    {
      id: 'L11-M4', level: 11, diff: 'medium', type: 'state', noOuterTx: true,
      title: '[Partitioning] Tạo bảng Declarative RANGE Partition theo tháng & kiểm routing',
      tags: ['PARTITION BY RANGE', 'tableoid'],
      tables: ['orders'],
      prompt: 'Tạo bảng `ph_part_ord(order_id INT NOT NULL, order_date DATE NOT NULL, status TEXT, PRIMARY KEY (order_id, order_date)) PARTITION BY RANGE (order_date)`. Tạo 3 partition: `ph_part_ord_2026_01` (`2026-01-01`..`2026-02-01`), `ph_part_ord_2026_02`, `ph_part_ord_2026_03` + `ph_part_ord_def DEFAULT`. Nạp toàn bộ `orders` (`is_test = 0`) vào `ph_part_ord`.',
      edgeCases: 'PostgreSQL bắt buộc **mọi cột trong `PRIMARY KEY` phải chứa `partition key` (`order_date`)**!',
      hints: ["FOR VALUES FROM ('2026-01-01') TO ('2026-02-01')", 'PARTITION OF ph_part_ord DEFAULT;'],
      cleanupSql: 'DROP TABLE IF EXISTS ph_part_ord CASCADE;',
      verifySql: "SELECT tableoid::regclass::text AS part_name, COUNT(*)::int AS cnt FROM ph_part_ord GROUP BY 1 ORDER BY 1;",
      starter: 'CREATE TABLE ph_part_ord (\n  order_id INT NOT NULL,\n  order_date DATE NOT NULL,\n  status TEXT,\n  PRIMARY KEY (order_id, order_date)\n) PARTITION BY RANGE (order_date);\n',
      solution: `CREATE TABLE ph_part_ord (\n  order_id INT NOT NULL,\n  order_date DATE NOT NULL,\n  status TEXT,\n  PRIMARY KEY (order_id, order_date)\n) PARTITION BY RANGE (order_date);\nCREATE TABLE ph_part_ord_2026_01 PARTITION OF ph_part_ord FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');\nCREATE TABLE ph_part_ord_2026_02 PARTITION OF ph_part_ord FOR VALUES FROM ('2026-02-01') TO ('2026-03-01');\nCREATE TABLE ph_part_ord_2026_03 PARTITION OF ph_part_ord FOR VALUES FROM ('2026-03-01') TO ('2026-04-01');\nCREATE TABLE ph_part_ord_def PARTITION OF ph_part_ord DEFAULT;\nINSERT INTO ph_part_ord (order_id, order_date, status)\nSELECT order_id, order_date, status FROM orders WHERE is_test = 0;`,
      explanation: 'Dùng `tableoid::regclass` kiểm chứng chính xác PostgreSQL đã tự định tuyến từng dòng vào đúng bảng con tháng 1, 2, 3.'
    },
    {
      id: 'L11-H1', level: 11, diff: 'hard', type: 'query', orderMatters: true,
      title: '[Recursive CTE] Truy vết chuỗi giới thiệu khách hàng (Referral Root & Depth)',
      tags: ['WITH RECURSIVE', 'Referral'],
      tables: ['customers'],
      prompt: 'Từ `customers` (cột `referred_by`), bắt đầu từ các khách tự đến (`referred_by IS NULL`, `root_id = customer_id`, `depth = 0`), đệ quy tìm toàn bộ cây giới thiệu. Trả về `customer_id, full_name, root_id, depth`, sắp xếp `root_id ASC, depth ASC, customer_id ASC`.',
      edgeCases: 'Khách `1` là gốc của cả nhánh `2, 3, 6` (depth 1) và `4, 7, 9, 10` (depth 2)!',
      hints: ['Anchor: WHERE referred_by IS NULL', 'Recursive: JOIN ref r ON c.referred_by = r.customer_id'],
      starter: 'WITH RECURSIVE ref AS (\n  SELECT customer_id, full_name, customer_id AS root_id, 0 AS depth\n  FROM customers\n  WHERE referred_by IS NULL\n  UNION ALL\n  \n)\n',
      solution: `WITH RECURSIVE ref AS (\n  SELECT customer_id, full_name, customer_id AS root_id, 0 AS depth\n  FROM customers\n  WHERE referred_by IS NULL\n  UNION ALL\n  SELECT c.customer_id, c.full_name, r.root_id, r.depth + 1\n  FROM customers c\n  JOIN ref r ON c.referred_by = r.customer_id\n)\nSELECT customer_id, full_name, root_id, depth\nFROM ref\nORDER BY root_id ASC, depth ASC, customer_id ASC;`,
      explanation: 'Giúp tính attribution doanh thu thực sự của chương trình Referral/Affiliate theo gốc giới thiệu ban đầu.'
    },
    {
      id: 'L11-H2', level: 11, diff: 'hard', type: 'state', noOuterTx: true,
      title: '[CDC → SCD2] Nén cdc_events theo LSN & áp trực tiếp vào bảng SCD Type 2',
      tags: ['CDC', 'SCD2', 'LSN'],
      tables: ['cdc_events', 'dim_customer_scd'],
      prompt: 'Trong `ph_cdc_scd` (chép từ `dim_customer_scd`): đọc **`cdc_events`**, nén lấy trạng thái cuối theo **`lsn DESC`** cho từng `customer_id` (`eff_dt = (changed_at AT TIME ZONE \'UTC\')::date`). Sau đó áp vào `ph_cdc_scd` trong 1 `BEGIN ... COMMIT`: (1) `op = \'D\'` → đóng dòng `is_current = 1` nếu tồn tại (`valid_to = eff_dt - 1, is_current = 0`), (2) `op IN (\'I\', \'U\')` → đóng dòng cũ nếu đổi `segment` (`valid_to = eff_dt - 1, is_current = 0`), và mở dòng mới với `valid_from = eff_dt`, `valid_to = \'9999-12-31\'`, `is_current = 1`.',
      edgeCases: 'Nhớ xử lý `cust 3` (đổi sang `Enterprise` ngày `2026-03-01` từ `lsn 102`, bỏ qua `lsn 101`!) và `cust 11` (chèn mới `VIP` ngày `2026-03-02`).',
      hints: ['Dùng TEMP TABLE ph_cdc_lat để chứa bản CDC đã nén rồi áp lần lượt đóng D/U và chèn I/U.'],
      setupSql: "CREATE TEMP TABLE ph_cdc_scd (scd_id INT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY, customer_id INT NOT NULL, segment TEXT NOT NULL, valid_from DATE NOT NULL, valid_to DATE NOT NULL, is_current INT NOT NULL); INSERT INTO ph_cdc_scd (customer_id, segment, valid_from, valid_to, is_current) SELECT customer_id, segment, valid_from, valid_to, is_current FROM dim_customer_scd ORDER BY scd_id;",
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.ph_cdc_lat, pg_temp.ph_cdc_scd;',
      verifySql: 'SELECT customer_id, segment, valid_from, valid_to, is_current FROM ph_cdc_scd WHERE customer_id IN (3, 8, 11) ORDER BY customer_id, valid_from;',
      starter: 'BEGIN;\n  CREATE TEMP TABLE ph_cdc_lat AS\n  SELECT DISTINCT ON (customer_id) customer_id, op, segment, (changed_at AT TIME ZONE \'UTC\')::date AS eff_dt\n  FROM cdc_events\n  ORDER BY customer_id, lsn DESC;\n  \nCOMMIT;\n',
      solution: `BEGIN;\n  CREATE TEMP TABLE ph_cdc_lat AS\n  SELECT DISTINCT ON (customer_id) customer_id, op, segment, (changed_at AT TIME ZONE 'UTC')::date AS eff_dt\n  FROM cdc_events\n  ORDER BY customer_id, lsn DESC;\n\n  UPDATE ph_cdc_scd d\n  SET valid_to = c.eff_dt - 1, is_current = 0\n  FROM ph_cdc_lat c\n  WHERE d.customer_id = c.customer_id\n    AND d.is_current = 1\n    AND (c.op = 'D' OR (c.op IN ('I', 'U') AND d.segment IS DISTINCT FROM c.segment));\n\n  INSERT INTO ph_cdc_scd (customer_id, segment, valid_from, valid_to, is_current)\n  SELECT c.customer_id, c.segment, c.eff_dt, DATE '9999-12-31', 1\n  FROM ph_cdc_lat c\n  WHERE c.op IN ('I', 'U')\n    AND NOT EXISTS (\n      SELECT 1 FROM ph_cdc_scd d\n      WHERE d.customer_id = c.customer_id AND d.is_current = 1 AND d.segment = c.segment\n    );\nCOMMIT;`,
      explanation: 'Pipeline chuẩn kết nối Debezium/WAL CDC thẳng vào Dimension SCD Type 2 — idempotent và miễn nhiễm trùng lặp theo LSN!'
    },
    {
      id: 'L11-H3', level: 11, diff: 'hard', type: 'plan', noOuterTx: true, rewriteQuery: true, orderMatters: true,
      noSeqScanOn: 'ph_pp_2026_01',
      title: '[Partition Pruning] Viết lại WHERE để cắt bỏ partition tháng 01 & 03',
      tags: ['Partition Pruning', 'EXPLAIN', 'SARGable'],
      tables: [],
      prompt: 'Bảng partitioned `ph_pp` có 3 partition: `ph_pp_2026_01`, `ph_pp_2026_02`, `ph_pp_2026_03`. Câu gốc dùng **`WHERE DATE_TRUNC(\'month\', order_date) = DATE \'2026-02-01\'`** nên PostgreSQL **quét cả 3 partition!** Hãy viết lại thành khoảng nửa mở SARGable (`order_date >= DATE \'2026-02-01\' AND order_date < DATE \'2026-03-01\'`) để **Partition Pruning** loại bỏ hoàn toàn `ph_pp_2026_01`! Trả về `order_id, order_date`, sắp xếp `order_id ASC`.',
      edgeCases: 'Chỉ cần khoảng nửa mở trực tiếp trên `order_date`, không bọc hàm!',
      hints: ["WHERE order_date >= DATE '2026-02-01' AND order_date < DATE '2026-03-01'"],
      setupSql: "CREATE TABLE ph_pp (order_id INT NOT NULL, order_date DATE NOT NULL) PARTITION BY RANGE (order_date); CREATE TABLE ph_pp_2026_01 PARTITION OF ph_pp FOR VALUES FROM ('2026-01-01') TO ('2026-02-01'); CREATE TABLE ph_pp_2026_02 PARTITION OF ph_pp FOR VALUES FROM ('2026-02-01') TO ('2026-03-01'); CREATE TABLE ph_pp_2026_03 PARTITION OF ph_pp FOR VALUES FROM ('2026-03-01') TO ('2026-04-01'); INSERT INTO ph_pp SELECT i, DATE '2026-01-01' + (i % 89) FROM generate_series(1, 3000) AS i; ANALYZE ph_pp;",
      cleanupSql: 'DROP TABLE IF EXISTS ph_pp CASCADE;',
      starter: "SELECT order_id, order_date\nFROM ph_pp\nWHERE DATE_TRUNC('month', order_date) = DATE '2026-02-01'\nORDER BY order_id ASC;\n",
      solution: "SELECT order_id, order_date\nFROM ph_pp\nWHERE order_date >= DATE '2026-02-01'\n  AND order_date < DATE '2026-03-01'\nORDER BY order_id ASC;",
      explanation: 'Với bảng hàng trăm triệu dòng chia theo ngày/tháng, Partition Pruning giúp giảm 95–99% I/O ngay cả trước khi cần tới Index!'
    },
    {
      id: 'L11-C1', level: 11, diff: 'combo', type: 'query', orderMatters: true,
      title: '[Combo] Bảng Retention Cohort theo tháng mua đầu tiên',
      tags: ['Cohort', 'Retention', 'DATE_TRUNC'],
      tables: ['orders'],
      prompt: 'Với đơn `COMPLETED & is_test = 0`: xác định `cohort_month` (tháng mua **đầu tiên** của từng `customer_id`), tính `month_offset` = số tháng chênh lệch từ `cohort_month` đến tháng mua (`(EXTRACT(YEAR FROM m) - EXTRACT(YEAR FROM c))*12 + (EXTRACT(MONTH FROM m) - EXTRACT(MONTH FROM c))`). Đếm `active_customers = COUNT(DISTINCT customer_id)`. Trả về `cohort_month, month_offset, active_customers`, sắp xếp `cohort_month ASC, month_offset ASC`.',
      edgeCases: 'Dùng `COUNT(DISTINCT customer_id)` vì 1 khách có thể mua nhiều đơn trong cùng 1 tháng!',
      hints: ['Dùng CTE cust_months gom distinct (customer_id, DATE_TRUNC(\'month\', order_date)::date) rồi MIN(m) OVER (PARTITION BY customer_id).'],
      starter: 'WITH cm AS (\n  \n)\n',
      solution: `WITH cm AS (\n  SELECT DISTINCT customer_id,\n    DATE_TRUNC('month', order_date)::date AS ord_month\n  FROM orders\n  WHERE status = 'COMPLETED' AND is_test = 0\n),\nch AS (\n  SELECT customer_id, ord_month,\n    MIN(ord_month) OVER (PARTITION BY customer_id) AS cohort_month\n  FROM cm\n)\nSELECT cohort_month,\n  ((EXTRACT(YEAR FROM ord_month) - EXTRACT(YEAR FROM cohort_month)) * 12\n   + (EXTRACT(MONTH FROM ord_month) - EXTRACT(MONTH FROM cohort_month)))::int AS month_offset,\n  COUNT(DISTINCT customer_id)::int AS active_customers\nFROM ch\nGROUP BY cohort_month, month_offset\nORDER BY cohort_month ASC, month_offset ASC;`,
      explanation: 'Cohort Retention là báo cáo chiến lược để đo mức độ giữ chân khách hàng của sản phẩm SaaS / E-commerce.'
    },
    {
      id: 'L11-C2', level: 11, diff: 'combo', type: 'query', orderMatters: true,
      title: '[Combo] Phát hiện đơn hàng giá trị đột biến (Outlier Detection >= 2× AVG)',
      tags: ['Data Quality', 'AVG OVER', 'Anomaly'],
      tables: ['orders', 'order_items'],
      prompt: 'Với đơn `COMPLETED & is_test = 0`, tính `gross_rev` mỗi đơn, so với trung bình toàn bộ đơn (`AVG(gross_rev) OVER ()`). Lọc ra các đơn bất thường có `gross_rev >= 2 * avg_rev`. Trả về `order_id, customer_id, gross_rev, avg_rev, ratio` (cả `avg_rev, ratio` làm tròn 2 chữ số). Sắp xếp `gross_rev DESC, order_id ASC`.',
      edgeCases: 'Dùng Window `AVG(...) OVER ()` giữ được chi tiết từng `order_id` mà không cần `SELF JOIN`.',
      hints: ['Dùng 2 CTE: ord_rev -> scored, rồi WHERE gross_rev >= 2 * avg_rev_raw.'],
      starter: 'WITH ord_rev AS (\n  \n)\n',
      solution: `WITH ord_rev AS (\n  SELECT o.order_id, o.customer_id, SUM(oi.qty * oi.unit_price) AS gross_rev\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'COMPLETED' AND o.is_test = 0\n  GROUP BY o.order_id, o.customer_id\n),\nscored AS (\n  SELECT order_id, customer_id, gross_rev,\n    AVG(gross_rev) OVER () AS avg_raw\n  FROM ord_rev\n)\nSELECT order_id, customer_id, gross_rev,\n  ROUND(avg_raw::numeric, 2) AS avg_rev,\n  ROUND((gross_rev / NULLIF(avg_raw, 0))::numeric, 2) AS ratio\nFROM scored\nWHERE gross_rev >= 2 * avg_raw\nORDER BY gross_rev DESC, order_id ASC;`,
      explanation: 'Áp dụng anomaly check tương tự trên doanh thu/số dòng mỗi ngày để cảnh báo sớm sự cố pipeline hoặc gian lận đơn hàng.'
    },
    {
      id: 'L11-R1', level: 11, diff: 'real', type: 'query', orderMatters: true,
      title: '[Thực tế] Gaps & Islands giám sát SLA: Gom các giai đoạn UP/DOWN liên tiếp',
      tags: ['Gaps & Islands', 'ROW_NUMBER', 'Monitoring'],
      tables: [],
      prompt: 'Hệ thống health-check ghi mỗi 5 phút (`ts, status` chỉ có `UP`/`DOWN`). Dùng kỹ thuật **Difference of Row Numbers** (`rn_all - rn_status`) để gom các chuỗi `status` **giống nhau liên tiếp** thành từng khoảng (`status, started_at, ended_at, tick_cnt`). Sắp xếp `started_at ASC`.',
      edgeCases: 'Một dịch vụ có thể `UP` → `DOWN` → `UP` lại, nên `GROUP BY status` thông thường sẽ gộp nhầm 2 lần `UP`! Mẹo `rn_all - rn_status` giữ tách biệt chính xác từng đợt.',
      hints: ['ROW_NUMBER() OVER (ORDER BY ts) - ROW_NUMBER() OVER (PARTITION BY status ORDER BY ts) AS grp'],
      starter: `WITH checks(ts, status) AS (\n  VALUES\n    (TIMESTAMPTZ '2026-03-01 09:00+00', 'UP'),\n    (TIMESTAMPTZ '2026-03-01 09:05+00', 'UP'),\n    (TIMESTAMPTZ '2026-03-01 09:10+00', 'DOWN'),\n    (TIMESTAMPTZ '2026-03-01 09:15+00', 'DOWN'),\n    (TIMESTAMPTZ '2026-03-01 09:20+00', 'DOWN'),\n    (TIMESTAMPTZ '2026-03-01 09:25+00', 'UP'),\n    (TIMESTAMPTZ '2026-03-01 09:30+00', 'DOWN')\n)\n`,
      solution: `WITH checks(ts, status) AS (\n  VALUES\n    (TIMESTAMPTZ '2026-03-01 09:00+00', 'UP'),\n    (TIMESTAMPTZ '2026-03-01 09:05+00', 'UP'),\n    (TIMESTAMPTZ '2026-03-01 09:10+00', 'DOWN'),\n    (TIMESTAMPTZ '2026-03-01 09:15+00', 'DOWN'),\n    (TIMESTAMPTZ '2026-03-01 09:20+00', 'DOWN'),\n    (TIMESTAMPTZ '2026-03-01 09:25+00', 'UP'),\n    (TIMESTAMPTZ '2026-03-01 09:30+00', 'DOWN')\n),\nnumbered AS (\n  SELECT ts, status,\n    ROW_NUMBER() OVER (ORDER BY ts) - ROW_NUMBER() OVER (PARTITION BY status ORDER BY ts) AS grp\n  FROM checks\n)\nSELECT status, MIN(ts) AS started_at, MAX(ts) AS ended_at, COUNT(*)::int AS tick_cnt\nFROM numbered\nGROUP BY status, grp\nORDER BY started_at ASC;`,
      explanation: 'Mẫu `rn_all - rn_status` là công cụ giải **mọi** bài toán gom trạng thái liên tiếp (trạng thái xe, SLA server, hành trình đơn hàng).'
    },
    {
      id: 'L11-R2', level: 11, diff: 'real', type: 'state', noOuterTx: true,
      title: '[Thực tế] Pipeline bắt Late-Arriving Data bằng Lookback Window 3 ngày + Upsert',
      tags: ['Late Data', 'Lookback Window', 'Idempotency'],
      tables: [],
      prompt: 'Đúng chuẩn `sql.xlsx` Level 11: watermark `ph_late_wm(\'ev\')` đang ở **`2026-03-10`**. Bảng RAW `ph_late_raw` có 4 dòng: `id=1` (`2026-03-05`, quá cũ ngoài lookback 3 ngày — giữ nguyên ở đích không nạp lại), **`id=2` (`2026-03-08`, về muộn TRONG lookback 3 ngày `[2026-03-07, ...)`)**, `id=3` (`2026-03-10`, sửa `val=35` so với đích `30`), `id=4` (`2026-03-11`, mới). Hãy chạy batch `event_dt >= watermark - INTERVAL \'3 days\'` upsert vào `ph_late_tgt` (dùng `IS DISTINCT FROM`) và đẩy watermark lên `MAX(event_dt)`!',
      edgeCases: 'Kết quả: `ph_late_tgt` có `id=2` (về muộn vẫn bắt được!), `id=3` cập nhật thành `35`, `id=4` mới (`40`), watermark tiến lên `2026-03-11`!',
      hints: ["WHERE event_dt >= (SELECT last_dt FROM ph_late_wm WHERE job_name = 'ev') - INTERVAL '3 days'"],
      setupSql: "CREATE TEMP TABLE ph_late_raw (id INT PRIMARY KEY, event_dt DATE, val INT); INSERT INTO ph_late_raw VALUES (1, '2026-03-05', 10), (2, '2026-03-08', 20), (3, '2026-03-10', 35), (4, '2026-03-11', 40); CREATE TEMP TABLE ph_late_tgt (id INT PRIMARY KEY, event_dt DATE, val INT); INSERT INTO ph_late_tgt VALUES (1, '2026-03-05', 10), (3, '2026-03-10', 30); CREATE TEMP TABLE ph_late_wm (job_name TEXT PRIMARY KEY, last_dt DATE); INSERT INTO ph_late_wm VALUES ('ev', '2026-03-10');",
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.ph_late_wm, pg_temp.ph_late_tgt, pg_temp.ph_late_raw;',
      verifySql: "SELECT 'wm' AS tbl, 0 AS id, last_dt::text AS val FROM ph_late_wm UNION ALL SELECT 'tgt', id, val::text FROM ph_late_tgt ORDER BY tbl, id;",
      starter: 'BEGIN;\n  -- 1. Upsert với lookback 3 ngày\n  \n  -- 2. Tiến watermark\n  \nCOMMIT;\n',
      solution: `BEGIN;\n  INSERT INTO ph_late_tgt (id, event_dt, val)\n  SELECT id, event_dt, val\n  FROM ph_late_raw\n  WHERE event_dt >= ((SELECT last_dt FROM ph_late_wm WHERE job_name = 'ev') - 3)\n  ON CONFLICT (id) DO UPDATE SET\n    val = EXCLUDED.val\n  WHERE ph_late_tgt.val IS DISTINCT FROM EXCLUDED.val;\n\n  UPDATE ph_late_wm\n  SET last_dt = GREATEST(last_dt, COALESCE((SELECT MAX(event_dt) FROM ph_late_raw), last_dt))\n  WHERE job_name = 'ev';\nCOMMIT;`,
      explanation: 'Lookback Window (3–7 ngày tùy SLA hệ nguồn) + Upsert Idempotent là thiết kế chuẩn thực tế nhất để vừa tiết kiệm chi phí quét vừa bắt đủ late-arriving data.'
    }
  ]
};
