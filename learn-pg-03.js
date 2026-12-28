'use strict';
/* Giáo trình PostgreSQL kiểu W3Schools — Phần 3 (Chương 15–17, 20 bài chuyên sâu bổ sung) */
window.TEXTBOOK_TRACKS = window.TEXTBOOK_TRACKS || {};
window.TEXTBOOK_TRACKS['pg_part3'] = [
  /* ======================================================================
   * CHƯƠNG 15 · Truy vấn Nâng cao & Kỹ thuật PostgreSQL (6 bài, Level 3–10)
   * ====================================================================== */
  {
    id: 'ch-15',
    name: 'Chương 15 · Truy vấn Nâng cao & Kỹ thuật PostgreSQL',
    summary: 'LATERAL JOIN, bảng inline VALUES & TABLESAMPLE, GROUPING SETS/ROLLUP/CUBE, tối ưu CTE PG12+, bulk load COPY và Prepared Statements.',
    levelRef: 3,
    lessons: [
      {
        id: 'pg-lateral',
        levelRef: 3,
        title: 'LATERAL JOIN (Top-N mỗi nhóm)',
        lvl: 'Trung cấp',
        intro: '`LATERAL` cho phép subquery bên phải **nhìn thấy cột của bảng bên trái** trên từng dòng — giống một vòng lặp `for-each` cực gọn ngay trong SQL.',
        syntax: `SELECT a.*, sub.*\nFROM bang_trai a\nLEFT JOIN LATERAL (\n  SELECT *\n  FROM bang_phai b\n  WHERE b.a_id = a.id\n  ORDER BY b.created_at DESC\n  LIMIT 2\n) sub ON true;`,
        sections: [
          {
            heading: 'Khi nào LATERAL tốt hơn Window Function?',
            bullets: [
              '**Top-N mỗi nhóm** có composite index `(customer_id, order_date DESC)`: `LATERAL` chỉ đọc đúng N dòng mới nhất của từng khách thay vì quét rồi sort toàn bộ bảng `orders`.',
              'Dùng `LEFT JOIN LATERAL (...) ON true` để **giữ nguyên** khách chưa có đơn nào (giống `LEFT JOIN`).',
              'Dùng `CROSS JOIN LATERAL (...)` (hoặc dấu phẩy `, LATERAL`) khi muốn **bỏ** các dòng trái không khớp.',
              'Kết hợp tốt với set-returning functions (`unnest`, `jsonb_array_elements`, `generate_series`).'
            ]
          },
          {
            heading: 'Ví dụ 1: Đơn COMPLETED mới nhất của từng khách hàng',
            text: 'Lấy đúng **1 đơn hoàn tất (không phải test) mới nhất** kèm doanh thu thuần cho toàn bộ 10 khách trong `customers`. Khách chưa mua vẫn hiển thị `NULL`.',
            example: {
              title: 'LEFT JOIN LATERAL tìm đơn mới nhất mỗi khách',
              desc: 'Subquery bên phải tham chiếu trực tiếp `c.customer_id` từ bảng trái.',
              sql: `SELECT c.customer_id, c.full_name, c.city,\n  lat.order_id, lat.order_date, lat.net_rev\nFROM customers c\nLEFT JOIN LATERAL (\n  SELECT o.order_id, o.order_date,\n    ROUND((SUM(oi.qty * oi.unit_price) * (1 - COALESCE(o.discount_pct, 0) / 100.0))::numeric, 2) AS net_rev\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.customer_id = c.customer_id\n    AND o.status = 'COMPLETED' AND o.is_test = 0\n  GROUP BY o.order_id, o.order_date, o.discount_pct\n  ORDER BY o.order_date DESC, o.order_id DESC\n  LIMIT 1\n) lat ON true\nORDER BY c.customer_id;`,
              output: {
                cols: ['customer_id', 'full_name', 'city', 'order_id', 'order_date', 'net_rev'],
                rows: [
                  [1, 'Minh An', 'TP.HCM', 1010, '2026-02-14', '1035.00'],
                  [2, 'Thu Trang', 'Hà Nội', 1017, '2026-03-05', '970.00'],
                  [3, 'Quốc Huy', 'TP.HCM', 1003, '2026-01-12', '323.00'],
                  [4, 'Ngọc Ánh', 'Đà Nẵng', null, null, null],
                  [5, 'Hoàng Nam', null, 1006, '2026-02-02', '1728.00'],
                  [6, 'Khánh Linh', 'TP.HCM', 1015, '2026-03-02', '620.00'],
                  [7, 'Tuấn Anh', 'Cần Thơ', 1009, '2026-02-10', '240.00'],
                  [8, 'Gia Bảo', 'Hà Nội', null, null, null],
                  [9, 'Phương Mai', 'TP.HCM', null, null, null],
                  [10, 'Đức Thịnh', 'Hà Nội', null, null, null]
                ]
              }
            }
          },
          {
            heading: 'Ví dụ 2: Top 2 sản phẩm giá cao nhất mỗi danh mục',
            text: 'Chạy trên các danh mục đang có sản phẩm `is_active = 1`. Nhóm `Phần mềm` và `Âm thanh` chỉ có 1 sản phẩm active nên `LIMIT 2` tự trả đúng 1 dòng.',
            example: {
              title: 'CROSS JOIN LATERAL lấy Top 2 theo category',
              sql: `SELECT cat.category, tp.product_id, tp.product_name, tp.unit_price\nFROM (SELECT DISTINCT category FROM products WHERE is_active = 1) cat\nCROSS JOIN LATERAL (\n  SELECT p.product_id, p.product_name, p.unit_price\n  FROM products p\n  WHERE p.category = cat.category AND p.is_active = 1\n  ORDER BY p.unit_price DESC, p.product_id\n  LIMIT 2\n) tp\nORDER BY tp.unit_price DESC, tp.product_id;`,
              output: {
                cols: ['category', 'product_id', 'product_name', 'unit_price'],
                rows: [
                  ['Laptop', 101, 'Laptop Pro 14', '2400.00'],
                  ['Laptop', 102, 'Laptop Air 13', '1600.00'],
                  ['Màn hình', 103, 'Màn hình 27 4K', '650.00'],
                  ['Màn hình', 104, 'Màn hình 24 FHD', '280.00'],
                  ['Phần mềm', 108, 'Gói BI Pro', '500.00'],
                  ['Âm thanh', 107, 'Tai nghe ANC', '320.00'],
                  ['Phụ kiện', 105, 'Bàn phím cơ', '120.00'],
                  ['Phụ kiện', 109, 'Hub USB-C', '85.00']
                ]
              }
            },
            note: {
              kind: 'tip',
              title: 'Mẹo chọn Index cho LATERAL',
              text: 'Nếu bảng `orders` có hàng chục triệu dòng nhưng mỗi khách chỉ vài đơn, tạo index `(customer_id, order_date DESC, order_id DESC) WHERE status = \'COMPLETED\' AND is_test = 0` sẽ giúp `LATERAL` nhanh gấp nhiều lần `ROW_NUMBER()`.'
            }
          }
        ],
        quiz: {
          prompt: 'Điền từ khóa cho phép subquery trong `JOIN` tham chiếu cột của bảng nằm bên trái:',
          code: 'SELECT c.full_name, o.order_id FROM customers c LEFT JOIN ______ (SELECT order_id FROM orders WHERE customer_id = c.customer_id ORDER BY order_date DESC LIMIT 1) o ON true;',
          answer: 'LATERAL',
          hint: 'Từ tiếng Anh nghĩa là "ngang hàng / bên cạnh".',
          explain: '`LATERAL` cho phép subquery phía sau truy cập cột của các bảng đứng trước nó trong mệnh đề `FROM`.'
        },
        practice: {
          prompt: 'Dùng `LEFT JOIN LATERAL` để lấy 1 đơn `COMPLETED` (không phải test) mới nhất và `net_rev` cho các khách hàng ở `TP.HCM`.',
          starter: "SELECT c.customer_id, c.full_name, lat.order_id, lat.order_date, lat.net_rev\nFROM customers c\nLEFT JOIN LATERAL (\n  -- viết subquery lấy 1 đơn mới nhất của c.customer_id\n) lat ON true\nWHERE c.city = 'TP.HCM'\nORDER BY c.customer_id;",
          hint: 'Lọc `o.customer_id = c.customer_id AND o.status = \'COMPLETED\' AND o.is_test = 0`, sắp xếp `order_date DESC, order_id DESC` và `LIMIT 1`.',
          sql: `SELECT c.customer_id, c.full_name, lat.order_id, lat.order_date, lat.net_rev\nFROM customers c\nLEFT JOIN LATERAL (\n  SELECT o.order_id, o.order_date,\n    ROUND((SUM(oi.qty * oi.unit_price) * (1 - COALESCE(o.discount_pct, 0) / 100.0))::numeric, 2) AS net_rev\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.customer_id = c.customer_id AND o.status = 'COMPLETED' AND o.is_test = 0\n  GROUP BY o.order_id, o.order_date, o.discount_pct\n  ORDER BY o.order_date DESC, o.order_id DESC\n  LIMIT 1\n) lat ON true\nWHERE c.city = 'TP.HCM'\nORDER BY c.customer_id;`
        }
      },
      {
        id: 'pg-values-tablesample',
        levelRef: 3,
        title: 'Bảng inline VALUES & TABLESAMPLE',
        lvl: 'Trung cấp',
        intro: '`VALUES` dựng một bảng ảo gọn nhẹ ngay giữa câu truy vấn mà không cần `CREATE TABLE`. `TABLESAMPLE` giúp lấy mẫu ngẫu nhiên siêu nhanh từ bảng khổng lồ.',
        syntax: `-- Bảng ảo inline\nSELECT v.code, v.label\nFROM (VALUES ('Direct', 'Trực tiếp'), ('Web', 'Website')) AS v(code, label);\n\n-- Lấy mẫu ngẫu nhiên 10% (ổn định theo seed)\nSELECT * FROM orders TABLESAMPLE BERNOULLI (10) REPEATABLE (42);`,
        sections: [
          {
            heading: 'Hai chế độ lấy mẫu của TABLESAMPLE',
            table: {
              headers: ['Phương thức', 'Cách chọn', 'Ưu / Nhược điểm'],
              rows: [
                ['BERNOULLI (pct)', 'Tung xúc xắc từng **dòng**', 'Đồng đều cao nhưng vẫn phải đọc các block đĩa'],
                ['SYSTEM (pct)', 'Tung xúc xắc từng **page 8KB**', 'Rất nhanh trên bảng lớn, nhưng kết quả dễ lệch nếu dữ liệu gom cụm (và bảng nhỏ 1 page có thể trả 0% hoặc 100%!)'],
                ['REPEATABLE (seed)', 'Cố định hạt giống ngẫu nhiên', 'Chạy lại cùng `seed` cho ra cùng mẫu (chừng nào bảng chưa bị đổi/vacuum)']
              ]
            }
          },
          {
            heading: 'Ví dụ 1: Mapping mã kênh bán bằng bảng inline VALUES',
            text: 'Gắn nhãn tiếng Việt và cam kết SLA (giờ) cho `channel` mà không phải viết nhiều `CASE WHEN` hay tạo bảng phụ.',
            example: {
              title: 'VALUES inline LEFT JOIN với orders (loại đơn test)',
              sql: `SELECT m.channel, m.ten_kenh, m.sla_gio,\n  COUNT(o.order_id) AS tong_don,\n  COUNT(o.order_id) FILTER (WHERE o.status = 'COMPLETED') AS don_hoan_tat\nFROM (VALUES\n  ('Direct',  'Trực tiếp', 2),\n  ('Partner', 'Đối tác',   4),\n  ('Web',     'Website',   6),\n  ('Ads',     'Quảng cáo', 8)\n) AS m(channel, ten_kenh, sla_gio)\nLEFT JOIN orders o\n  ON o.channel = m.channel AND o.is_test = 0\nGROUP BY m.channel, m.ten_kenh, m.sla_gio\nORDER BY m.sla_gio;`,
              output: {
                cols: ['channel', 'ten_kenh', 'sla_gio', 'tong_don', 'don_hoan_tat'],
                rows: [
                  ['Direct', 'Trực tiếp', 2, 6, 6],
                  ['Partner', 'Đối tác', 4, 3, 2],
                  ['Web', 'Website', 6, 5, 2],
                  ['Ads', 'Quảng cáo', 8, 3, 2]
                ]
              }
            }
          },
          {
            heading: 'Ví dụ 2: Lấy mẫu BERNOULLI 50% có REPEATABLE',
            text: 'Thử nghiệm trực tiếp trên `orders` — không kèm bảng kết quả cố định vì thuật toán ngẫu nhiên nội bộ của PostgreSQL phụ thuộc vào bố cục page/heap.',
            example: {
              title: 'Lấy mẫu ngẫu nhiên khoảng 50% số dòng bảng orders',
              sql: `SELECT order_id, customer_id, order_date, status\nFROM orders TABLESAMPLE BERNOULLI (50) REPEATABLE (42)\nORDER BY order_id;`,
              desc: 'Với bảng nhỏ 18 dòng, số dòng trả về dao động quanh 9 dòng; trên bảng 10 triệu dòng sẽ rất sát 5 triệu.'
            },
            note: {
              kind: 'warn',
              title: 'Không dùng ORDER BY RANDOM() LIMIT N trên bảng lớn',
              text: '`ORDER BY random()` buộc PostgreSQL đọc và sort **100% số dòng** rồi mới cắt. Khi chỉ cần ước lượng nhanh hoặc QA mẫu dữ liệu, hãy dùng `TABLESAMPLE SYSTEM (1)`.'
            }
          }
        ],
        quiz: {
          prompt: 'Điền phương thức `TABLESAMPLE` chọn ngẫu nhiên theo **từng page đĩa** (nhanh nhất trên bảng hàng chục GB):',
          code: 'SELECT * FROM app_events TABLESAMPLE ______ (1) REPEATABLE (7);',
          answer: 'SYSTEM',
          hint: 'Đối lập với BERNOULLI.',
          explain: '`SYSTEM` lấy mẫu ở mức block/page vật lý nên tránh đọc toàn bảng, rất nhanh cho dataset lớn.'
        },
        practice: {
          prompt: 'Dùng `VALUES` tạo bảng hệ số điểm `(\'Enterprise\', 1.2), (\'VIP\', 1.1), (\'Standard\', 1.0)` và JOIN với `customers` (coi `segment IS NULL` là `\'Standard\'`).',
          starter: "SELECT c.customer_id, c.full_name, COALESCE(c.segment, 'Standard') AS seg, t.he_so\nFROM customers c\nJOIN (\n  VALUES -- bổ sung 3 dòng hệ số\n) AS t(seg, he_so) ON t.seg = COALESCE(c.segment, 'Standard')\nORDER BY c.customer_id;",
          hint: 'Dùng `VALUES (\'Enterprise\', 1.2::numeric), (\'VIP\', 1.1), (\'Standard\', 1.0)`.',
          sql: `SELECT c.customer_id, c.full_name, COALESCE(c.segment, 'Standard') AS seg, t.he_so\nFROM customers c\nJOIN (\n  VALUES ('Enterprise', 1.2::numeric), ('VIP', 1.1::numeric), ('Standard', 1.0::numeric)\n) AS t(seg, he_so) ON t.seg = COALESCE(c.segment, 'Standard')\nORDER BY c.customer_id;`
        }
      },
      {
        id: 'pg-grouping-sets',
        levelRef: 10,
        title: 'GROUPING SETS, ROLLUP, CUBE & GROUPING()',
        lvl: 'Nâng cao',
        intro: 'Tính đồng thời chi tiết, subtotal từng cấp và grand total chỉ trong **1 lần quét dữ liệu**, thay vì ghép nhiều `GROUP BY` bằng `UNION ALL`.',
        syntax: `-- Tổ hợp tùy chọn\nGROUP BY GROUPING SETS ((a, b), (a), ())\n\n-- Phân cấp cha -> con -> tổng\nGROUP BY ROLLUP (a, b)      -- = (a,b), (a), ()\n\n-- Mọi tổ hợp có thể\nGROUP BY CUBE (a, b)        -- = (a,b), (a), (b), ()`,
        sections: [
          {
            heading: 'Bẫy NULL thật vs NULL do tổng phụ — Hàm GROUPING()',
            text: [
              'Trong `customers`, khách **Hoàng Nam** có `city IS NULL` thật sự. Khi chạy `ROLLUP (city, segment)`, cả dòng của Hoàng Nam lẫn dòng Grand Total đều hiển thị `city = NULL`!',
              'Hàm `GROUPING(col)` giải quyết triệt để: trả về **`0`** nếu cột là giá trị thật (kể cả `NULL` thật trong dữ liệu), và **`1`** nếu dòng đó đang gom tổng qua cột đó.'
            ],
            table: {
              headers: ['Cấp dòng', 'city', 'GROUPING(city)', 'GROUPING(segment)'],
              rows: [
                ['Chi tiết TP.HCM · Enterprise', 'TP.HCM', '0', '0'],
                ['Chi tiết của Hoàng Nam', 'NULL (thật!)', '0', '0'],
                ['Subtotal của nhóm city = NULL', 'NULL (thật!)', '0', '1'],
                ['Grand Total toàn công ty', 'NULL (tổng)', '1', '1']
              ]
            }
          },
          {
            heading: 'Ví dụ 1: ROLLUP doanh thu thuần theo Thành phố → Phân khúc',
            example: {
              title: 'Phân biệt rõ NULL thật và Grand Total bằng GROUPING()',
              sql: `WITH order_rev AS (\n  SELECT o.order_id, o.customer_id,\n    SUM(oi.qty * oi.unit_price) * (1 - COALESCE(o.discount_pct, 0) / 100.0) AS net_rev\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'COMPLETED' AND o.is_test = 0\n  GROUP BY o.order_id, o.customer_id, o.discount_pct\n)\nSELECT c.city, c.segment,\n  GROUPING(c.city) AS g_city,\n  GROUPING(c.segment) AS g_seg,\n  COUNT(*) AS so_don,\n  ROUND(SUM(r.net_rev)::numeric, 2) AS tong_net\nFROM order_rev r\nJOIN customers c ON c.customer_id = r.customer_id\nGROUP BY ROLLUP (c.city, c.segment)\nORDER BY g_city, g_seg, tong_net DESC;`,
              output: {
                cols: ['city', 'segment', 'g_city', 'g_seg', 'so_don', 'tong_net'],
                rows: [
                  ['TP.HCM', 'Enterprise', 0, 0, 6, '12460.00'],
                  ['Hà Nội', 'VIP', 0, 0, 3, '2060.00'],
                  [null, 'VIP', 0, 0, 1, '1728.00'],
                  ['TP.HCM', 'Standard', 0, 0, 1, '323.00'],
                  ['Cần Thơ', 'Standard', 0, 0, 1, '240.00'],
                  ['TP.HCM', null, 0, 1, 7, '12783.00'],
                  ['Hà Nội', null, 0, 1, 3, '2060.00'],
                  [null, null, 0, 1, 1, '1728.00'],
                  ['Cần Thơ', null, 0, 1, 1, '240.00'],
                  [null, null, 1, 1, 12, '16811.00']
                ]
              }
            }
          },
          {
            heading: 'Ví dụ 2: CUBE đếm đơn theo Kênh × Trạng thái',
            example: {
              title: 'Dùng CASE WHEN GROUPING(...) = 1 để gắn nhãn TẤT CẢ',
              sql: `SELECT\n  CASE WHEN GROUPING(channel) = 1 THEN 'TẤT CẢ' ELSE channel END AS kenh,\n  CASE WHEN GROUPING(status) = 1 THEN 'TẤT CẢ' ELSE status END AS trang_thai,\n  COUNT(*) AS so_don\nFROM orders\nWHERE is_test = 0\nGROUP BY CUBE (channel, status)\nORDER BY GROUPING(channel), GROUPING(status), so_don DESC, kenh, trang_thai;`,
              output: {
                cols: ['kenh', 'trang_thai', 'so_don'],
                rows: [
                  ['Direct', 'COMPLETED', 6],
                  ['Ads', 'COMPLETED', 2],
                  ['Partner', 'COMPLETED', 2],
                  ['Web', 'CANCELLED', 2],
                  ['Web', 'COMPLETED', 2],
                  ['Ads', 'CANCELLED', 1],
                  ['Partner', 'PENDING', 1],
                  ['Web', 'PENDING', 1],
                  ['Direct', 'TẤT CẢ', 6],
                  ['Web', 'TẤT CẢ', 5],
                  ['Ads', 'TẤT CẢ', 3],
                  ['Partner', 'TẤT CẢ', 3],
                  ['TẤT CẢ', 'COMPLETED', 12],
                  ['TẤT CẢ', 'CANCELLED', 3],
                  ['TẤT CẢ', 'PENDING', 2],
                  ['TẤT CẢ', 'TẤT CẢ', 17]
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Hàm nào trả về `1` nếu cột đang là dòng tổng phụ (subtotal/grand total) và `0` nếu là dữ liệu gốc (kể cả `NULL` thật)?',
          code: "SELECT CASE WHEN ______(city) = 1 THEN 'TẤT CẢ' ELSE COALESCE(city, 'Không rõ') END FROM customers GROUP BY ROLLUP(city);",
          answer: 'GROUPING',
          hint: 'Tên hàm trùng với đầu cụm GROUPING SETS.',
          explain: '`GROUPING(col)` là bitmask giúp phân biệt chắc chắn `NULL` sinh ra từ aggregation với `NULL` thật trong bảng.'
        },
        practice: {
          prompt: 'Dùng `GROUPING SETS ((p.category), (o.channel), ())` để tính tổng số lượng `qty` và doanh thu gộp `SUM(oi.qty * oi.unit_price)` của các đơn `COMPLETED` không phải test.',
          starter: "SELECT\n  CASE WHEN GROUPING(p.category) = 1 THEN 'TẤT CẢ' ELSE p.category END AS category,\n  CASE WHEN GROUPING(o.channel) = 1 THEN 'TẤT CẢ' ELSE o.channel END AS channel,\n  SUM(oi.qty) AS tong_sl,\n  ROUND(SUM(oi.qty * oi.unit_price)::numeric, 2) AS doanh_thu_gop\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nJOIN products p ON p.product_id = oi.product_id\nWHERE o.status = 'COMPLETED' AND o.is_test = 0\n-- bổ sung GROUP BY GROUPING SETS\n;",
          hint: 'Viết `GROUP BY GROUPING SETS ((p.category), (o.channel), ())` rồi sắp xếp theo `GROUPING(p.category), GROUPING(o.channel), doanh_thu_gop DESC`.',
          sql: `SELECT\n  CASE WHEN GROUPING(p.category) = 1 THEN 'TẤT CẢ' ELSE p.category END AS category,\n  CASE WHEN GROUPING(o.channel) = 1 THEN 'TẤT CẢ' ELSE o.channel END AS channel,\n  SUM(oi.qty) AS tong_sl,\n  ROUND(SUM(oi.qty * oi.unit_price)::numeric, 2) AS doanh_thu_gop\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nJOIN products p ON p.product_id = oi.product_id\nWHERE o.status = 'COMPLETED' AND o.is_test = 0\nGROUP BY GROUPING SETS ((p.category), (o.channel), ())\nORDER BY GROUPING(p.category), GROUPING(o.channel), doanh_thu_gop DESC;`
        }
      },
      {
        id: 'pg-cte-mat',
        levelRef: 7,
        title: 'CTE MATERIALIZED vs NOT MATERIALIZED',
        lvl: 'Nâng cao',
        intro: 'Từ PostgreSQL 12+, CTE không còn luôn là "bức tường chặn tối ưu" (optimization fence). Hiểu `MATERIALIZED` và `NOT MATERIALIZED` giúp bạn kiểm soát chính xác plan thực thi.',
        syntax: `-- Ép tính 1 lần rồi lưu tạm (chặn push-down WHERE)\nWITH cte AS MATERIALIZED (\n  SELECT ... FROM orders\n)\n-- Ép gộp thẳng vào truy vấn ngoài (cho phép đẩy WHERE + dùng Index)\nWITH cte AS NOT MATERIALIZED (\n  SELECT ... FROM orders\n)\nSELECT * FROM cte WHERE order_date >= DATE '2026-03-01';`,
        sections: [
          {
            heading: 'Quy tắc mặc định từ PostgreSQL 12 trở lên',
            table: {
              headers: ['Tình huống CTE', 'Hành vi mặc định PG12+', 'Ý nghĩa'],
              rows: [
                ['Được gọi **1 lần**, không đệ quy, không side-effect', '`NOT MATERIALIZED` (inline)', 'Đẩy `WHERE` xuống trong CTE, tận dụng Index'],
                ['Được gọi **>= 2 lần**', '`MATERIALIZED`', 'Tính đúng 1 lần rồi đọc lại từ bộ đệm CTE'],
                ['Có DML (`INSERT`/`UPDATE`/`DELETE`) hoặc `RECURSIVE`', '`MATERIALIZED`', 'Bắt buộc giữ ranh giới thực thi'],
                ['Bạn chỉ định rõ từ khóa', 'Tuân theo bạn', 'Chủ động ép fence hoặc ép inline khi planner chọn sai']
              ]
            }
          },
          {
            heading: 'Ví dụ 1: Tách CTE tính doanh thu rồi lọc tháng 3/2026',
            example: {
              title: 'Dùng NOT MATERIALIZED cho phép đẩy điều kiện order_date vào trong',
              sql: `WITH order_rev AS NOT MATERIALIZED (\n  SELECT o.order_id, o.customer_id, o.order_date,\n    ROUND(SUM(oi.qty * oi.unit_price)::numeric, 2) AS gross_rev,\n    ROUND((SUM(oi.qty * oi.unit_price) * (1 - COALESCE(o.discount_pct, 0) / 100.0))::numeric, 2) AS net_rev\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'COMPLETED' AND o.is_test = 0\n  GROUP BY o.order_id, o.customer_id, o.order_date, o.discount_pct\n)\nSELECT order_id, customer_id, order_date, gross_rev, net_rev\nFROM order_rev\nWHERE order_date >= DATE '2026-03-01'\nORDER BY order_id;`,
              output: {
                cols: ['order_id', 'customer_id', 'order_date', 'gross_rev', 'net_rev'],
                rows: [
                  [1013, 6, '2026-03-01', '2400.00', '2040.00'],
                  [1015, 6, '2026-03-02', '620.00', '620.00'],
                  [1017, 2, '2026-03-05', '970.00', '970.00']
                ]
              }
            }
          },
          {
            heading: 'Ví dụ 2: Kiểm chứng khác biệt ngay bằng EXPLAIN (COSTS OFF)',
            text: 'Đổi `MATERIALIZED` ↔ `NOT MATERIALIZED` rồi chạy để tự mắt thấy node `CTE Scan` xuất hiện hay biến mất.',
            example: {
              title: 'So sánh query plan khi ép MATERIALIZED',
              sql: `EXPLAIN (COSTS OFF)\nWITH ord_m AS MATERIALIZED (\n  SELECT order_id, customer_id, order_date\n  FROM orders\n  WHERE is_test = 0\n)\nSELECT * FROM ord_m\nWHERE order_date >= DATE '2026-03-01';`,
              desc: 'Plan sẽ hiển thị `CTE Scan on ord_m` kèm `Filter: (order_date >= \'2026-03-01\')` ở lớp ngoài.'
            },
            note: {
              kind: 'tip',
              title: 'Khi nào nên cố ý dùng MATERIALIZED?',
              text: 'Khi CTE gọi hàm tốn CPU (regex nặng, JSON parse phức tạp) hoặc hàm **volatile** như `random()` / `clock_timestamp()` mà bạn muốn giữ nguyên giá trị giữa các lần tham chiếu.'
            }
          }
        ],
        quiz: {
          prompt: 'Điền cụm từ khóa (PG12+) để ép PostgreSQL **tính CTE đúng 1 lần** và không đẩy `WHERE` bên ngoài vào trong:',
          code: 'WITH heavy_calc AS ______ (SELECT * FROM app_events) SELECT * FROM heavy_calc WHERE event_name = \'purchase\';',
          answer: 'MATERIALIZED',
          hint: 'Gồm 1 từ, nghĩa là "vật chất hóa".',
          explain: '`AS MATERIALIZED` giữ ranh giới tối ưu (optimization fence) để CTE được tính riêng 1 lần.'
        },
        practice: {
          prompt: 'Dùng `WITH base AS NOT MATERIALIZED (...)` tính `gross_rev` mỗi đơn `COMPLETED` không test, rồi lọc `order_date >= DATE \'2026-03-01\'` ở query ngoài.',
          starter: "WITH base AS NOT MATERIALIZED (\n  -- join orders & order_items\n)\nSELECT order_id, order_date, gross_rev\nFROM base\nWHERE order_date >= DATE '2026-03-01'\nORDER BY order_id;",
          hint: 'Nhớ nhóm `GROUP BY o.order_id, o.order_date` và làm tròn `ROUND(SUM(oi.qty * oi.unit_price)::numeric, 2)`.',
          sql: `WITH base AS NOT MATERIALIZED (\n  SELECT o.order_id, o.order_date,\n    ROUND(SUM(oi.qty * oi.unit_price)::numeric, 2) AS gross_rev\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'COMPLETED' AND o.is_test = 0\n  GROUP BY o.order_id, o.order_date\n)\nSELECT order_id, order_date, gross_rev\nFROM base\nWHERE order_date >= DATE '2026-03-01'\nORDER BY order_id;`
        }
      },
      {
        id: 'pg-copy-bulk',
        levelRef: 9,
        title: 'COPY & Bulk Load tốc độ cao',
        lvl: 'Nâng cao',
        intro: 'Nạp 1 triệu dòng bằng `INSERT` từng dòng có thể mất hàng phút; `COPY` truyền luồng nhị phân/CSV thẳng vào storage nên thường chỉ mất **vài giây**.',
        syntax: `-- Chạy phía PG SERVER (đọc file trên ổ đĩa server):\nCOPY orders FROM '/data/orders.csv'\nWITH (FORMAT csv, HEADER true, DELIMITER ',', NULL '');\n\n-- Chạy từ terminal psql (đọc file trên MÁY CLIENT, dùng được với RDS/Cloud):\n\\copy orders FROM './orders.csv' WITH (FORMAT csv, HEADER true);\n\n-- Xuất kết quả query ra CSV:\nCOPY (SELECT * FROM orders WHERE is_test = 0) TO '/tmp/orders.csv' WITH (FORMAT csv, HEADER true);`,
        sections: [
          {
            heading: 'Server COPY vs Client \\copy (psql)',
            table: {
              headers: ['Đặc điểm', 'SQL `COPY ... FROM \'/path\'`', 'psql `\\copy ... FROM \'local\'`'],
              rows: [
                ['Nơi đọc file', 'Trên máy chủ PostgreSQL', 'Trên máy bạn (client chạy `psql`)'],
                ['Quyền yêu cầu', 'Superuser hoặc role `pg_read_server_files`', 'Chỉ cần quyền `INSERT` trên bảng đích'],
                ['Dùng trên RDS / Supabase / Cloud?', 'Không (không SSH vào server)', '**Có** — lựa chọn chuẩn cho DE'],
                ['Tùy chọn tăng tốc', '`FORMAT binary`, `FREEZE`, bỏ index phụ trước khi nạp', 'Tương tự qua `STDIN`/`STDOUT`']
              ]
            },
            note: {
              kind: 'info',
              title: 'Lưu ý môi trường thực thi',
              text: 'Các lệnh `COPY FROM \'/path\'` và `\\copy` chạy trên **PG server hoặc terminal `psql`**. Ở trình duyệt này ta dùng SQL chuẩn để mô phỏng bước xuất/chuẩn hóa CSV an toàn.'
            }
          },
          {
            heading: 'Checklist nạp 10 triệu dòng nhanh & an toàn (ETL)',
            bullets: [
              'Tạo bảng staging **`UNLOGGED`** (hoặc `TEMP`), **không có index phụ và FK** khi `COPY` thô.',
              'Dùng `TRUNCATE` + `COPY ... WITH (FREEZE)` (PG9.3+) trong cùng transaction để nạp sẵn tuple đã frozen, giảm gánh nặng `autovacuum`.',
              'Với PG17+, có thể dùng `ON_ERROR ignore` để bỏ qua dòng CSV hỏng mà không fail cả file (kèm `LOG_VERBOSITY verbose`).',
              'Sau khi load xong: **validate → dedup → upsert** sang bảng chính → chạy **`ANALYZE`** ngay lập tức!'
            ]
          },
          {
            heading: 'Ví dụ: Mô phỏng xuất CSV an toàn từ bảng departments',
            example: {
              title: 'Định dạng dòng CSV có trích dẫn giống COPY ... TO STDOUT WITH CSV',
              sql: `SELECT dept_id,\n  format('%s,"%s","%s"', dept_id, replace(dept_name, '"', '""'), replace(city, '"', '""')) AS csv_line\nFROM departments\nORDER BY dept_id;`,
              output: {
                cols: ['dept_id', 'csv_line'],
                rows: [
                  [1, '1,"Kỹ thuật","TP.HCM"'],
                  [2, '2,"Kinh doanh","TP.HCM"'],
                  [3, '3,"Dữ liệu","Hà Nội"'],
                  [4, '4,"Nhân sự","Hà Nội"'],
                  [5, '5,"Pháp chế","Đà Nẵng"']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Trong `psql`, dùng lệnh nào (có dấu gạch chéo ngược) để nạp file CSV từ **máy tính cá nhân** lên database cloud (AWS RDS, Supabase)?',
          code: "______ orders FROM './orders_local.csv' WITH (FORMAT csv, HEADER true);",
          answer: ['\\copy', '\\COPY'],
          hint: 'Meta-command của psql bắt đầu bằng dấu \\.',
          explain: '`\\copy` chạy ở phía client nên không đòi quyền truy cập filesystem của server hay superuser.'
        },
        practice: {
          prompt: 'Tạo chuỗi CSV `sku,product_name,unit_price` cho các sản phẩm đang bán (`is_active = 1`), thoát dấu `"` nếu có, sắp xếp theo `product_id`.',
          starter: "SELECT product_id,\n  format('%s,\"%s\",%s', sku, replace(product_name, '\"', '\"\"'), unit_price) AS csv_line\nFROM products\n-- lọc is_active = 1 và ORDER BY\n;",
          hint: 'Thêm `WHERE is_active = 1 ORDER BY product_id;`.',
          sql: `SELECT product_id,\n  format('%s,"%s",%s', sku, replace(product_name, '"', '""'), unit_price) AS csv_line\nFROM products\nWHERE is_active = 1\nORDER BY product_id;`
        }
      },
      {
        id: 'pg-prepare',
        levelRef: 8,
        title: 'PREPARE, EXECUTE & Chống SQL Injection',
        lvl: 'Trung cấp',
        intro: 'Prepared Statement tách hoàn toàn **cấu trúc câu lệnh SQL** khỏi **dữ liệu tham số (`$1`, `$2`)** — vừa giảm chi phí parse lặp lại, vừa triệt tiêu lỗ hổng SQL Injection.',
        syntax: `PREPARE tim_don (text, int) AS\n  SELECT order_id, order_date, status\n  FROM orders\n  WHERE status = $1 AND is_test = $2;\n\nEXECUTE tim_don('PENDING', 0);\nDEALLOCATE tim_don;   -- hoặc DEALLOCATE ALL;`,
        sections: [
          {
            heading: 'Tại sao tham số $1 chống SQL Injection tuyệt đối?',
            table: {
              headers: ['Cách viết', 'Khi user nhập `\' OR \'1\'=\'1`', 'Hệ quả'],
              rows: [
                ['Nối chuỗi string', '`WHERE email = \'\' OR \'1\'=\'1\'`', 'Bị lộ toàn bộ dữ liệu (**SQL Injection**)!'],
                ['Prepared (`$1`)', 'Cây cú pháp đã cố định; toàn bộ chuỗi chỉ là **1 giá trị chữ**', 'An toàn tuyệt đối, không bao giờ đổi logic SQL']
              ]
            }
          },
          {
            heading: 'Bẫy Plan Cache: Custom Plan vs Generic Plan',
            bullets: [
              'Mặc định `plan_cache_mode = auto`: 5 lần chạy đầu PostgreSQL tạo **custom plan** theo giá trị `$1` cụ thể; từ lần 6 nó ước lượng xem **generic plan** dùng chung có rẻ hơn không.',
              'Với dữ liệu **lệch (skew)** — ví dụ `status = \'COMPLETED\'` (95%) vs `\'PENDING\'` (0.1%) — generic plan có thể chọn sai `Seq Scan` hoặc `Index Scan`.',
              'Nếu gặp hiện tượng query lặp lúc nhanh lúc chậm, hãy kiểm tra `SET plan_cache_mode = force_custom_plan;` và theo dõi qua `pg_prepared_statements`.'
            ],
            note: {
              kind: 'warn',
              title: 'Lưu ý với Connection Pooler (PgBouncer)',
              text: 'Prepared Statement sống theo **session**. Khi dùng PgBouncer chế độ *transaction pooling*, các lệnh `PREPARE` đặt tên thủ công có thể gây lỗi *prepared statement already exists* nếu pooler không hỗ trợ protocol-level prepared statements (PgBouncer 1.21+ mới hỗ trợ).'
            }
          },
          {
            heading: 'Ví dụ: Chạy PREPARE & EXECUTE tìm đơn PENDING',
            example: {
              title: 'Chuẩn bị plan có tham số ($1, $2) và thực thi',
              desc: 'Gọi `DEALLOCATE ALL;` trước để chạy lại nhiều lần không báo trùng tên.',
              sql: `DEALLOCATE ALL;\nPREPARE find_orders_by_status (text, int) AS\n  SELECT o.order_id, c.full_name, o.order_date,\n    ROUND(SUM(oi.qty * oi.unit_price)::numeric, 2) AS gross_rev\n  FROM orders o\n  JOIN customers c ON c.customer_id = o.customer_id\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = $1 AND o.is_test = $2\n  GROUP BY o.order_id, c.full_name, o.order_date\n  ORDER BY o.order_id;\n\nEXECUTE find_orders_by_status('PENDING', 0);`,
              output: {
                cols: ['order_id', 'full_name', 'order_date', 'gross_rev'],
                rows: [
                  [1014, 'Đức Thịnh', '2026-03-02', '1600.00'],
                  [1018, 'Ngọc Ánh', '2026-03-10', '280.00']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Điền lệnh để giải phóng (hủy) một Prepared Statement tên `find_orders` khỏi session hiện tại:',
          code: '______ find_orders;',
          answer: 'DEALLOCATE',
          hint: 'Đối lập với ALLOCATE.',
          explain: '`DEALLOCATE name;` xóa prepared statement khỏi bộ nhớ session (`DEALLOCATE ALL;` xóa toàn bộ).'
        },
        practice: {
          prompt: 'Tạo Prepared Statement `emp_by_dept (int)` lọc nhân viên `is_active = 1` thuộc `dept_id = $1`, sau đó thực thi cho phòng Dữ liệu (`dept_id = 3`).',
          starter: "DEALLOCATE ALL;\nPREPARE emp_by_dept (int) AS\n  SELECT emp_id, full_name, title, salary\n  FROM employees\n  -- lọc dept_id = $1 và is_active = 1\n;\nEXECUTE emp_by_dept(3);",
          hint: 'Đừng quên `DEALLOCATE ALL;` ở đầu và `EXECUTE emp_by_dept(3);` ở cuối để hiện bảng kết quả.',
          sql: `DEALLOCATE ALL;\nPREPARE emp_by_dept (int) AS\n  SELECT emp_id, full_name, title, salary\n  FROM employees\n  WHERE dept_id = $1 AND is_active = 1\n  ORDER BY emp_id;\n\nEXECUTE emp_by_dept(3);`
        }
      }
    ]
  },

  /* ======================================================================
   * CHƯƠNG 16 · Thiết kế Nâng cao, Kiểu đặc biệt & Search (7 bài, Level 6–7)
   * ====================================================================== */
  {
    id: 'ch-16',
    name: 'Chương 16 · Thiết kế Nâng cao, Kiểu đặc biệt & Search',
    summary: 'SEQUENCE/IDENTITY/Generated columns, ENUM/DOMAIN/Composite, CTAS/LIKE/TEMP/UNLOGGED, Full-Text Search, Range types, Extensions và System Catalogs.',
    levelRef: 6,
    lessons: [
      {
        id: 'pg-seq-gen',
        levelRef: 6,
        title: 'SEQUENCE, SERIAL vs IDENTITY & Generated',
        lvl: 'Trung cấp',
        intro: 'Dùng **`IDENTITY`** thay cho `SERIAL` cho mọi bảng mới (chuẩn SQL, phân quyền sạch), và dùng **Generated Column** để cột tính toán luôn nhất quán tuyệt đối.',
        syntax: `CREATE TABLE invoice_lines (\n  line_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,\n  qty INT NOT NULL,\n  unit_price NUMERIC(10,2) NOT NULL,\n  line_total NUMERIC(12,2) GENERATED ALWAYS AS (qty * unit_price) STORED\n);`,
        sections: [
          {
            heading: 'So sánh SERIAL vs GENERATED AS IDENTITY (PG10+)',
            table: {
              headers: ['Tiêu chí', '`SERIAL` (cũ)', '`GENERATED ALWAYS AS IDENTITY`'],
              rows: [
                ['Chuẩn SQL', 'Riêng của PostgreSQL', 'Chuẩn SQL quốc tế'],
                ['Chặn ghi đè ID nhầm?', 'Không — dễ làm lệch sequence', '**Có** (muốn backfill dùng `OVERRIDING SYSTEM VALUE`)'],
                ['Quyền truy cập sequence', 'Dễ dính lỗi permission thiếu `USAGE`', 'Tự kế thừa quyền gọn gàng hơn'],
                ['Khuyến nghị dự án mới', 'Hạn chế dùng', '**Khuyên dùng mặc định**']
              ]
            },
            note: {
              kind: 'warn',
              title: 'SEQUENCE không bao giờ roll back!',
              text: 'Mỗi lần gọi `nextval()` đều tăng số ngay cả khi `INSERT` sau đó bị `ROLLBACK`. Vì vậy **bị hổng số (gap: 1, 2, 5, 6)** là bình thường. Đừng bao giờ dùng `SEQUENCE` nếu kế toán đòi số hóa đơn liên tục tuyệt đối không gap!'
            }
          },
          {
            heading: 'Ví dụ: Bảng có IDENTITY + Cột Generated STORED',
            text: 'Cột `margin` tự động tính `unit_price - cost` và lưu sẵn trên đĩa; chỉ chấp nhận biểu thức **IMMUTABLE** (không gọi `now()` hay subquery).',
            example: {
              title: 'Tạo bảng tạm với IDENTITY và GENERATED ALWAYS AS ... STORED',
              desc: 'Chạy an toàn bên trong `BEGIN; ...; ROLLBACK;`.',
              sql: `CREATE TEMP TABLE demo_prod_margin (\n  id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,\n  sku TEXT NOT NULL,\n  unit_price NUMERIC(10,2) NOT NULL,\n  cost NUMERIC(10,2) NOT NULL,\n  margin NUMERIC(10,2) GENERATED ALWAYS AS (unit_price - cost) STORED\n);\n\nINSERT INTO demo_prod_margin (sku, unit_price, cost)\nSELECT sku, unit_price, cost\nFROM products\nWHERE product_id IN (101, 105, 108)\nORDER BY product_id;\n\nSELECT * FROM demo_prod_margin ORDER BY id;`,
              output: {
                cols: ['id', 'sku', 'unit_price', 'cost', 'margin'],
                rows: [
                  [1, 'LAP-01', '2400.00', '1800.00', '600.00'],
                  [2, 'ACC-01', '120.00', '65.00', '55.00'],
                  [3, 'SW-01', '500.00', '50.00', '450.00']
                ]
              }
            }
          },
          {
            heading: 'Các hàm điều khiển SEQUENCE hay dùng',
            bullets: [
              '`nextval(\'seq_name\')`: cấp phát giá trị tiếp theo (an toàn khi nhiều kết nối cùng gọi).',
              '`currval(\'seq_name\')`: xem số vừa cấp trong **chính session hiện tại**.',
              '`setval(\'seq_name\', (SELECT COALESCE(MAX(id), 1) FROM tbl))`: đồng bộ lại sequence sau khi nạp dữ liệu có sẵn ID!'
            ]
          }
        ],
        quiz: {
          prompt: 'Điền từ khóa chỉ rõ kiểu cột tự động tính và **lưu kết quả trên đĩa** trong PostgreSQL:',
          code: 'total NUMERIC(12,2) GENERATED ALWAYS AS (qty * unit_price) ______',
          answer: 'STORED',
          hint: 'Nghĩa là "được lưu trữ".',
          explain: 'PostgreSQL 12–17 hỗ trợ `GENERATED ALWAYS AS (expr) STORED` — tính sẵn khi `INSERT`/`UPDATE` và có thể đánh index.'
        },
        practice: {
          prompt: 'Tạo bảng tạm `demo_line` có `line_id INT GENERATED BY DEFAULT AS IDENTITY`, `qty INT`, `unit_price NUMERIC(10,2)` và cột generated `amount = qty * unit_price`. Nạp các dòng `order_id = 1001` từ `order_items` rồi `SELECT *`.',
          starter: "CREATE TEMP TABLE demo_line (\n  line_id INT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,\n  qty INT NOT NULL,\n  unit_price NUMERIC(10,2) NOT NULL,\n  amount NUMERIC(12,2) GENERATED ALWAYS AS (qty * unit_price) STORED\n);\n-- INSERT từ order_items WHERE order_id = 1001\nSELECT * FROM demo_line ORDER BY line_id;",
          hint: 'Dùng `INSERT INTO demo_line (qty, unit_price) SELECT qty, unit_price FROM order_items WHERE order_id = 1001 ORDER BY product_id;`.',
          sql: `CREATE TEMP TABLE demo_line (\n  line_id INT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,\n  qty INT NOT NULL,\n  unit_price NUMERIC(10,2) NOT NULL,\n  amount NUMERIC(12,2) GENERATED ALWAYS AS (qty * unit_price) STORED\n);\nINSERT INTO demo_line (qty, unit_price)\nSELECT qty, unit_price FROM order_items WHERE order_id = 1001 ORDER BY product_id;\nSELECT * FROM demo_line ORDER BY line_id;`
        }
      },
      {
        id: 'pg-enum-domain',
        levelRef: 6,
        title: 'ENUM, DOMAIN & Composite Types',
        lvl: 'Trung cấp',
        intro: 'PostgreSQL cho phép tự định nghĩa kiểu dữ liệu nghiệp vụ ngay trong schema: danh sách cố định (`ENUM`), kiểu kèm ràng buộc tái sử dụng (`DOMAIN`), và kiểu cấu trúc nhiều trường (`Composite`).',
        syntax: `CREATE TYPE order_stage AS ENUM ('PENDING', 'COMPLETED', 'CANCELLED');\nCREATE DOMAIN pct_0_100 AS NUMERIC(5,2) CHECK (VALUE >= 0 AND VALUE <= 100);\nCREATE TYPE money_pair AS (gross NUMERIC(12,2), net NUMERIC(12,2));`,
        sections: [
          {
            heading: 'Nên chọn ENUM, TEXT + CHECK hay Lookup Table?',
            table: {
              headers: ['Cách làm', 'Ưu điểm', 'Hạn chế / Khi nào chọn'],
              rows: [
                ['`ENUM`', 'Chỉ tốn 4 byte, giữ **đúng thứ tự khai báo** (`PENDING < COMPLETED`)', 'Khó xóa/đổi tên giá trị; hợp danh sách **rất ít đổi** (giới tính, loại bút toán)'],
                ['`TEXT + CHECK`', 'Dễ `ALTER` thêm/bớt giá trị, đơn giản với ORM', 'Lặp ràng buộc nếu nhiều bảng cùng dùng (khắc phục bằng `DOMAIN`!)'],
                ['Lookup Table (FK)', 'Gắn thêm mô tả, màu, cờ active, đổi linh hoạt qua `INSERT`', 'Tốt nhất cho danh mục động (trạng thái đơn SaaS, phân khúc)']
              ]
            }
          },
          {
            heading: 'Ví dụ: Sắp xếp trạng thái đúng vòng đời bằng ENUM',
            text: 'Nếu sort cột `TEXT`, thứ tự chữ cái sẽ là `CANCELLED → COMPLETED → PENDING`. Khi ép sang `ENUM` khai báo theo vòng đời, PostgreSQL sort đúng `PENDING → COMPLETED → CANCELLED`!',
            example: {
              title: 'Tạo ENUM & DOMAIN trong transaction rồi áp dụng lên orders',
              desc: 'DDL trong PostgreSQL hỗ trợ transactional nên toàn bộ `CREATE TYPE`/`DOMAIN` sẽ tự động `ROLLBACK` sạch sau khi chạy.',
              sql: `CREATE TYPE order_stage AS ENUM ('PENDING', 'COMPLETED', 'CANCELLED');\nCREATE DOMAIN pct_0_100 AS NUMERIC(5,2) CHECK (VALUE >= 0 AND VALUE <= 100);\n\nSELECT status::order_stage AS giai_doan,\n  COUNT(*) AS so_don,\n  MAX(COALESCE(discount_pct, 0)::pct_0_100) AS max_ck_hop_le\nFROM orders\nWHERE is_test = 0\nGROUP BY giai_doan\nORDER BY giai_doan;`,
              output: {
                cols: ['giai_doan', 'so_don', 'max_ck_hop_le'],
                rows: [
                  ['PENDING', 2, '10.00'],
                  ['COMPLETED', 12, '15.00'],
                  ['CANCELLED', 3, '5.00']
                ]
              }
            },
            note: {
              kind: 'tip',
              title: 'Truy cập trường của Composite Type',
              text: 'Nếu có cột `pair money_pair`, hãy **bọc ngoặc đơn** quanh tên cột: `(pair).gross` và `(pair).net` — nếu thiếu ngoặc, PostgreSQL hiểu `pair` là tên bảng!'
            }
          }
        ],
        quiz: {
          prompt: 'Điền lệnh tạo kiểu scalar tái sử dụng kèm điều kiện `CHECK` dùng chung cho nhiều bảng:',
          code: 'CREATE ______ positive_money AS NUMERIC(12,2) CHECK (VALUE >= 0);',
          answer: 'DOMAIN',
          hint: 'Nghĩa là "miền giá trị".',
          explain: '`DOMAIN` bọc một kiểu gốc kèm `NOT NULL` / `DEFAULT` / `CHECK` để tái sử dụng nhất quán trên toàn schema.'
        },
        practice: {
          prompt: 'Tạo kiểu composite `money_pair AS (gross NUMERIC, net NUMERIC)` và ép `ROW(SUM(qty * unit_price), SUM(qty * unit_price) * 0.9)::money_pair` cho đơn `1001`, sau đó xuất 2 cột `(mp).gross` và `(mp).net`.',
          starter: "CREATE TYPE money_pair AS (gross NUMERIC, net NUMERIC);\nSELECT\n  -- truy cập (mp).gross và (mp).net\nFROM (\n  SELECT ROW(SUM(qty * unit_price), ROUND((SUM(qty * unit_price) * 0.9)::numeric, 2))::money_pair AS mp\n  FROM order_items WHERE order_id = 1001\n) t;",
          hint: 'Dùng `(mp).gross AS gross_amt, (mp).net AS net_amt`.',
          sql: `CREATE TYPE money_pair AS (gross NUMERIC, net NUMERIC);\nSELECT (mp).gross AS gross_amt, (mp).net AS net_amt\nFROM (\n  SELECT ROW(SUM(qty * unit_price), ROUND((SUM(qty * unit_price) * 0.9)::numeric, 2))::money_pair AS mp\n  FROM order_items WHERE order_id = 1001\n) t;`
        }
      },
      {
        id: 'pg-ctas-like',
        levelRef: 6,
        title: 'CTAS, CREATE TABLE LIKE, TEMP & UNLOGGED',
        lvl: 'Trung cấp',
        intro: 'Nhân bản cấu trúc bảng, lưu snapshot báo cáo hay dựng bảng staging siêu tốc đều dựa vào 4 công cụ này — nhưng **mỗi loại có một cạm bẫy riêng** cần nhớ.',
        syntax: `-- 1. CTAS (có dữ liệu, KHÔNG copy PK/Index/FK/DEFAULT)\nCREATE TABLE mart_kpi AS SELECT ...;\n\n-- 2. LIKE (giữ cấu trúc, Index, Constraint, DEFAULT; KHÔNG có dữ liệu)\nCREATE TABLE orders_staging (LIKE orders INCLUDING ALL);\n\n-- 3. TEMP (tự mất khi đóng session) & UNLOGGED (tắt WAL, nhanh, mất khi crash)\nCREATE TEMP TABLE tmp_work (...);\nCREATE UNLOGGED TABLE cache_daily (...);`,
        sections: [
          {
            heading: 'Bảng so sánh 4 kỹ thuật tạo bảng nhanh',
            table: {
              headers: ['Cú pháp', 'Copy dữ liệu?', 'Giữ PK/Index/DEFAULT?', 'Ghi WAL / Replication?'],
              rows: [
                ['`CREATE TABLE ... AS SELECT`', 'Có (hoặc `WITH NO DATA`)', '**Không**!', 'Có'],
                ['`(LIKE tbl INCLUDING ALL)`', 'Không', 'Có (trừ FK)', 'Có'],
                ['`TEMP TABLE`', 'Tùy cách nạp', 'Tùy cách khai báo', 'Không (chỉ sống trong session)'],
                ['`UNLOGGED TABLE`', 'Tùy cách nạp', 'Có đủ', '**Không** (tự `TRUNCATE` sau crash!)']
              ]
            },
            note: {
              kind: 'warn',
              title: 'Bẫy UNLOGGED trên Production',
              text: '`UNLOGGED` ghi nhanh gấp 2–3 lần vì bỏ qua WAL, nhưng nếu DB crash hoặc failover sang standby, **toàn bộ dữ liệu bị xóa trắng**. Chỉ dùng cho cache, bảng staging ETL có thể dựng lại từ nguồn.'
            }
          },
          {
            heading: 'Ví dụ: Snapshot KPI khách hàng vào bảng TEMP (CTAS)',
            example: {
              title: 'Tạo bản copy cấu trúc bằng LIKE và snapshot tổng hợp bằng CTAS',
              sql: `CREATE TEMP TABLE tmp_orders_skel (LIKE orders INCLUDING DEFAULTS INCLUDING CONSTRAINTS);\n\nCREATE TEMP TABLE tmp_cust_kpi AS\nSELECT c.customer_id, c.full_name,\n  COALESCE(c.segment, 'Chưa phân loại') AS segment,\n  COUNT(DISTINCT o.order_id) AS so_don,\n  ROUND(SUM(oi.qty * oi.unit_price * (1 - COALESCE(o.discount_pct, 0) / 100.0))::numeric, 2) AS tong_net\nFROM orders o\nJOIN customers c ON c.customer_id = o.customer_id\nJOIN order_items oi ON oi.order_id = o.order_id\nWHERE o.status = 'COMPLETED' AND o.is_test = 0\nGROUP BY c.customer_id, c.full_name, c.segment;\n\nSELECT * FROM tmp_cust_kpi ORDER BY tong_net DESC, customer_id;`,
              output: {
                cols: ['customer_id', 'full_name', 'segment', 'so_don', 'tong_net'],
                rows: [
                  [6, 'Khánh Linh', 'Enterprise', 3, '8049.00'],
                  [1, 'Minh An', 'Enterprise', 3, '4411.00'],
                  [2, 'Thu Trang', 'VIP', 3, '2060.00'],
                  [5, 'Hoàng Nam', 'Chưa phân loại', 1, '1728.00'],
                  [3, 'Quốc Huy', 'Standard', 1, '323.00'],
                  [7, 'Tuấn Anh', 'Standard', 1, '240.00']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Loại bảng vĩnh viễn (mọi session đều thấy) bỏ qua WAL để ghi nhanh nhưng sẽ tự động trống rỗng sau crash là gì?',
          code: 'CREATE ______ TABLE stg_bulk_load (id BIGINT, payload JSONB);',
          answer: 'UNLOGGED',
          hint: 'Không ghi log WAL -> UN...ED.',
          explain: '`UNLOGGED TABLE` không ghi WAL nên tăng tốc nạp staging/cache rất mạnh, nhưng không bền khi crash và không replicate.'
        },
        practice: {
          prompt: 'Dùng `CREATE TEMP TABLE tmp_vip AS` chụp danh sách khách hàng có `segment IN (\'VIP\', \'Enterprise\')`, rồi đếm số khách theo từng `segment`.',
          starter: "CREATE TEMP TABLE tmp_vip AS\nSELECT customer_id, full_name, segment\nFROM customers\nWHERE segment IN ('VIP', 'Enterprise');\n\n-- SELECT đếm theo segment\n;",
          hint: 'Chạy `SELECT segment, COUNT(*) AS so_khach FROM tmp_vip GROUP BY segment ORDER BY segment;`.',
          sql: `CREATE TEMP TABLE tmp_vip AS\nSELECT customer_id, full_name, segment\nFROM customers\nWHERE segment IN ('VIP', 'Enterprise');\n\nSELECT segment, COUNT(*) AS so_khach\nFROM tmp_vip\nGROUP BY segment\nORDER BY segment;`
        }
      },
      {
        id: 'pg-fts',
        levelRef: 7,
        title: 'Full-Text Search (tsvector, tsquery & GIN)',
        lvl: 'Nâng cao',
        intro: 'Khi `LIKE \'%laptop%\'` chậm rề và không xếp hạng được độ liên quan, Full-Text Search tích hợp sẵn của PostgreSQL giải quyết gọn nhẹ mà chưa cần dựng Elasticsearch.',
        syntax: `-- Tìm kiếm + đánh index GIN\nCREATE INDEX idx_prod_fts ON products\n  USING gin (to_tsvector('simple', product_name || ' ' || category));\n\nSELECT product_id, product_name,\n  ts_rank(to_tsvector('simple', product_name), q) AS rank\nFROM products, websearch_to_tsquery('simple', 'laptop OR màn') q\nWHERE to_tsvector('simple', product_name) @@ q\nORDER BY rank DESC;`,
        sections: [
          {
            heading: 'Bộ 4 hàm cốt lõi của Full-Text Search',
            table: {
              headers: ['Hàm / Toán tử', 'Vai trò', 'Lưu ý quan trọng'],
              rows: [
                ['`to_tsvector(cfg, doc)`', 'Tách tài liệu thành danh sách từ gốc (lexeme) kèm vị trí', 'Dùng `\'simple\'` cho tiếng Việt (hoặc `unaccent` + `\'simple\'`)'],
                ['`websearch_to_tsquery(cfg, q)`', 'Đọc query giống ô Google (`"màn hình" -fhd OR laptop`)', 'An toàn cho user input (không lỗi syntax như `to_tsquery`)'],
                ['`@@`', 'Toán tử kiểm tra `tsvector` khớp `tsquery`', 'Bắt buộc biểu thức khớp định nghĩa **GIN index** để tăng tốc'],
                ['`ts_rank()` / `ts_headline()`', 'Chấm điểm liên quan / tô đậm đoạn trích', 'Đặt `ts_headline` ở bước hiển thị cuối (sau `LIMIT`)']
              ]
            },
            note: {
              kind: 'info',
              title: 'Tìm tiếng Việt không dấu trên Production',
              text: 'PostgreSQL không có sẵn dictionary stemming tiếng Việt. Thực tế thường kết hợp extension **`unaccent`** (`to_tsvector(\'simple\', unaccent(col))`) và lưu thành cột **generated `tsvector`** đánh **GIN index**. Trong WASM/PGlite dùng sẵn cấu hình `\'simple\'`.'
            }
          },
          {
            heading: 'Ví dụ: Tìm kiếm toàn văn sản phẩm với websearch_to_tsquery',
            example: {
              title: 'Tìm sản phẩm khớp "laptop OR màn" trong products',
              sql: `SELECT p.product_id, p.product_name, p.category,\n  (to_tsvector('simple', p.product_name || ' ' || p.category) @@ q) AS khop\nFROM products p\nCROSS JOIN websearch_to_tsquery('simple', 'laptop OR màn') q\nWHERE to_tsvector('simple', p.product_name || ' ' || p.category) @@ q\nORDER BY p.product_id;`,
              output: {
                cols: ['product_id', 'product_name', 'category', 'khop'],
                rows: [
                  [101, 'Laptop Pro 14', 'Laptop', 'true'],
                  [102, 'Laptop Air 13', 'Laptop', 'true'],
                  [103, 'Màn hình 27 4K', 'Màn hình', 'true'],
                  [104, 'Màn hình 24 FHD', 'Màn hình', 'true']
                ]
              }
            }
          },
          {
            heading: 'Ví dụ 2: Xếp hạng kết quả với ts_rank',
            example: {
              title: 'Tính điểm độ liên quan cho từ khóa "laptop pro"',
              sql: `SELECT p.product_id, p.product_name,\n  ROUND(ts_rank(to_tsvector('simple', p.product_name || ' ' || p.category), q)::numeric, 4) AS diem\nFROM products p\nCROSS JOIN websearch_to_tsquery('simple', 'laptop pro') q\nWHERE to_tsvector('simple', p.product_name || ' ' || p.category) @@ q\nORDER BY diem DESC, p.product_id;`,
              desc: 'Sản phẩm khớp cả `"laptop"` và `"pro"` (`Laptop Pro 14`) đứng đầu; giá trị float cụ thể của `ts_rank` phụ thuộc trọng số chuẩn hóa của PG.'
            }
          }
        ],
        quiz: {
          prompt: 'Điền toán tử kiểm tra `tsvector` có khớp với `tsquery` trong PostgreSQL Full-Text Search:',
          code: "SELECT * FROM products WHERE to_tsvector('simple', product_name) ______ plainto_tsquery('simple', 'tai nghe');",
          answer: '@@',
          hint: 'Hai ký tự @ liên tiếp.',
          explain: 'Toán tử `@@` nối `tsvector` và `tsquery` và có thể tăng tốc bằng GIN hoặc GiST index.'
        },
        practice: {
          prompt: 'Tìm nhân viên trong `employees` có `full_name || \' \' || title` khớp `websearch_to_tsquery(\'simple\', \'data OR engineer\')`, trả `emp_id, full_name, title`.',
          starter: "SELECT e.emp_id, e.full_name, e.title\nFROM employees e\nCROSS JOIN websearch_to_tsquery('simple', 'data OR engineer') q\n-- điều kiện @@ q\nORDER BY e.emp_id;",
          hint: 'Lọc `WHERE to_tsvector(\'simple\', e.full_name || \' \' || e.title) @@ q`.',
          sql: `SELECT e.emp_id, e.full_name, e.title\nFROM employees e\nCROSS JOIN websearch_to_tsquery('simple', 'data OR engineer') q\nWHERE to_tsvector('simple', e.full_name || ' ' || e.title) @@ q\nORDER BY e.emp_id;`
        }
      },
      {
        id: 'pg-range-types',
        levelRef: 6,
        title: 'Kiểu Range (daterange, int4range, tstzrange)',
        lvl: 'Trung cấp',
        intro: 'Thay vì lưu rời `valid_from` / `valid_to` rồi viết điều kiện `<=` và `>=` dễ sai biên, kiểu **Range** gói cả khoảng giá trị vào 1 cột và chống chồng lấn trực tiếp ở tầng database.',
        syntax: `-- Khởi tạo khoảng nửa mở [start, end)\ndaterange('2026-01-01', '2026-02-01', '[)')\n\n-- Ràng buộc CẤM 2 khoảng hiệu lực chồng lấn cho cùng customer_id (cần btree_gist)\nCREATE EXTENSION IF NOT EXISTS btree_gist;\nALTER TABLE dim_cust ADD CONSTRAINT no_overlap\n  EXCLUDE USING gist (customer_id WITH =, validity WITH &&);`,
        sections: [
          {
            heading: 'Các toán tử Range quan trọng nhất',
            table: {
              headers: ['Toán tử', 'Ý nghĩa', 'Ví dụ'],
              rows: [
                ['`&&`', 'Có giao nhau (overlap) không?', '`r1 && r2` (kiểm tra trùng lịch đặt phòng / SCD2)'],
                ['`@>` / `<@`', 'Chứa / nằm trong', '`validity @> DATE \'2026-01-15\'`'],
                ['`-|-`', 'Liền kề (adjacent) không hở ngày', '`daterange(\'2026-01-01\',\'2026-01-16\') -|- daterange(\'2026-01-16\',\'2026-02-01\')`'],
                ['`*` / `+`', 'Phần giao / hợp (nếu liền hoặc chồng)', '`r1 * r2`']
              ]
            },
            note: {
              kind: 'info',
              title: 'Dạng chuẩn nửa mở [a, b) cho kiểu rời rạc',
              text: 'Với `int4range` và `daterange`, PostgreSQL tự chuẩn hóa `[2025-10-01, 2026-01-31]` thành **`[2025-10-01, 2026-02-01)`**! Đặt `upper = NULL` để biểu diễn "còn hiệu lực vô hạn" thay vì mốc giả `9999-12-31`.'
            }
          },
          {
            heading: 'Ví dụ: Kiểm tra chồng lấn & tra cứu lịch sử dim_customer_scd',
            example: {
              title: 'Dựng daterange từ valid_from / valid_to và so khớp bằng && và @>',
              sql: `WITH scd_rng AS (\n  SELECT scd_id, customer_id, segment,\n    daterange(\n      valid_from,\n      CASE WHEN valid_to = DATE '9999-12-31' THEN NULL ELSE valid_to END,\n      '[]'\n    ) AS validity\n  FROM dim_customer_scd\n)\nSELECT scd_id, customer_id, segment, validity::text AS khoang_hl,\n  (validity && daterange('2026-01-10', '2026-01-20', '[]')) AS trung_10_20_t1,\n  (validity @> DATE '2026-01-20') AS hl_ngay_20_t1\nFROM scd_rng\nORDER BY scd_id;`,
              output: {
                cols: ['scd_id', 'customer_id', 'segment', 'khoang_hl', 'trung_10_20_t1', 'hl_ngay_20_t1'],
                rows: [
                  [1, 1, 'VIP', '[2025-10-01,2026-02-01)', 'true', 'true'],
                  [2, 1, 'Enterprise', '[2026-02-01,)', 'false', 'false'],
                  [3, 2, 'Standard', '[2025-11-05,2026-01-16)', 'true', 'false'],
                  [4, 2, 'VIP', '[2026-01-16,)', 'true', 'true'],
                  [5, 3, 'Standard', '[2025-11-20,)', 'true', 'true'],
                  [6, 5, 'VIP', '[2025-12-15,)', 'true', 'true'],
                  [7, 6, 'Enterprise', '[2026-01-03,)', 'true', 'true']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Điền toán tử kiểm tra 2 khoảng `Range` có **giao nhau / chồng lấn** hay không:',
          code: "SELECT daterange('2026-01-01','2026-01-15') ______ daterange('2026-01-10','2026-01-20');",
          answer: '&&',
          hint: 'Hai dấu & (ampersand).',
          explain: 'Toán tử `&&` trả `true` khi hai range chia sẻ ít nhất 1 giá trị — nền tảng của ràng buộc `EXCLUDE USING gist`.'
        },
        practice: {
          prompt: 'Chuyển `dim_customer_scd` sang `daterange` (với `9999-12-31` đổi thành `NULL`) và lọc đúng các bản ghi đang hiệu lực tại ngày `2026-01-15` bằng `@>`.',
          starter: "SELECT scd_id, customer_id, segment, validity::text\nFROM (\n  SELECT scd_id, customer_id, segment,\n    daterange(valid_from, CASE WHEN valid_to = DATE '9999-12-31' THEN NULL ELSE valid_to END, '[]') AS validity\n  FROM dim_customer_scd\n) t\n-- lọc @> DATE '2026-01-15'\nORDER BY customer_id;",
          hint: 'Thêm `WHERE validity @> DATE \'2026-01-15\'`.',
          sql: `SELECT scd_id, customer_id, segment, validity::text AS khoang_hl\nFROM (\n  SELECT scd_id, customer_id, segment,\n    daterange(valid_from, CASE WHEN valid_to = DATE '9999-12-31' THEN NULL ELSE valid_to END, '[]') AS validity\n  FROM dim_customer_scd\n) t\nWHERE validity @> DATE '2026-01-15'\nORDER BY customer_id;`
        }
      },
      {
        id: 'pg-extensions',
        levelRef: 7,
        title: 'Extensions PostgreSQL (pg_trgm, pgcrypto...)',
        lvl: 'Nâng cao',
        intro: 'Sức mạnh thật sự khiến PostgreSQL vượt xa SQL truyền thống nằm ở hệ sinh thái **Extensions** — cài thêm tính năng như tìm kiếm mờ, mã hóa, thống kê query chậm, vector AI hay bản đồ PostGIS.',
        syntax: `-- Xem các extension đã cài & khả dụng\nSELECT extname, extversion FROM pg_extension ORDER BY extname;\nSELECT name, default_version, comment FROM pg_available_extensions;\n\n-- Cài đặt (nếu binary đã có trên server / RDS cho phép)\nCREATE EXTENSION IF NOT EXISTS pg_trgm;`,
        sections: [
          {
            heading: 'Top 8 extension "phải biết" cho DE & Backend',
            table: {
              headers: ['Extension', 'Chức năng nổi bật', 'Lưu ý'],
              rows: [
                ['`pg_stat_statements`', 'Thống kê query chậm nhất, tốn I/O nhất toàn DB', 'Phải thêm vào `shared_preload_libraries` + restart'],
                ['`pg_trgm`', 'Tìm mờ (`%`), `similarity()`, tăng tốc `ILIKE \'%abc%\'` bằng GIN', 'Rất hữu ích cho ô search gõ sai chính tả'],
                ['`pgcrypto`', 'Hash/mã hóa (`digest`, `crypt`, `gen_random_bytes`)', '`gen_random_uuid()` đã **tích hợp sẵn từ PG13+**'],
                ['`uuid-ossp`', 'Sinh UUID v1/v3/v5/v4', 'Dự án mới PG13+ ưu tiên `gen_random_uuid()`'],
                ['`btree_gist`', 'Cho phép kết hợp `=` (int/text) với `&&` (range) trong `EXCLUDE`', 'Bắt buộc cho chống trùng lịch / SCD2'],
                ['`unaccent`', 'Bỏ dấu tiếng Việt phục vụ tìm kiếm', 'Dùng chung với `to_tsvector(\'simple\', ...)`'],
                ['`postgis`', 'Dữ liệu không gian GPS / Polygon / bản đồ', 'Xem track riêng PostGIS trong app này'],
                ['`vector` (pgvector)', 'Lưu embedding & tìm kiếm gần đúng cho AI / RAG', 'Hỗ trợ HNSW / IVFFlat index']
              ]
            }
          },
          {
            heading: 'Ví dụ: Liệt kê các Extension đang cài trong DB hiện tại',
            example: {
              title: 'Truy vấn pg_extension & sinh UUID tích hợp sẵn',
              sql: `SELECT e.extname, n.nspname AS schema_name, e.extversion,\n  gen_random_uuid()::text AS sample_uuid\nFROM pg_extension e\nJOIN pg_namespace n ON n.oid = e.extnamespace\nORDER BY e.extname;`,
              desc: 'Danh sách phụ thuộc vào môi trường (PGlite mặc định có `plpgsql`; bản PostGIS có thêm `postgis`).'
            },
            note: {
              kind: 'info',
              title: 'Không phải extension nào cũng sẵn trên WASM',
              text: 'Ở server PostgreSQL tự cài / AWS RDS / Supabase, bạn bật extension bằng `CREATE EXTENSION`. Trong PGlite trên trình duyệt, chỉ các extension đã biên dịch kèm gói WASM (như `plpgsql`, `postgis`) mới bật được.'
            }
          }
        ],
        quiz: {
          prompt: 'Extension nào giúp tăng tốc tìm kiếm chuỗi chứa dấu `%` hai đầu (`ILIKE \'%nguyen%\'`) bằng chỉ mục **trigram** GIN?',
          code: 'CREATE EXTENSION IF NOT EXISTS ______;',
          answer: 'pg_trgm',
          hint: 'Viết tắt của PostgreSQL Trigram.',
          explain: '`pg_trgm` tách chuỗi thành các bộ 3 ký tự liên tiếp, giúp GIN/GiST index tăng tốc cả `LIKE`/`ILIKE` lẫn tìm mờ.'
        },
        practice: {
          prompt: 'Truy vấn `pg_extension` JOIN `pg_namespace` để xem tên extension, schema chứa nó và phiên bản (`extversion`), sắp xếp theo `extname`.',
          starter: "SELECT e.extname, n.nspname, e.extversion\nFROM pg_extension e\n-- JOIN pg_namespace\nORDER BY e.extname;",
          hint: 'Điều kiện nối là `JOIN pg_namespace n ON n.oid = e.extnamespace`.',
          sql: `SELECT e.extname, n.nspname, e.extversion\nFROM pg_extension e\nJOIN pg_namespace n ON n.oid = e.extnamespace\nORDER BY e.extname;`
        }
      },
      {
        id: 'pg-catalogs',
        levelRef: 6,
        title: 'Tự khám phá DB: pg_catalog & information_schema',
        lvl: 'Trung cấp',
        intro: 'Mọi bảng, cột, view, ràng buộc, kích thước đĩa đều được PostgreSQL lưu như những bảng bình thường trong **`pg_catalog`** và **`information_schema`**.',
        syntax: `-- Chuẩn SQL (độc lập DBMS, gọn dễ đọc)\nSELECT table_name, column_name, data_type\nFROM information_schema.columns\nWHERE table_schema = 'public';\n\n-- Riêng PostgreSQL (đầy đủ hơn: kích thước, index, partition, relkind)\nSELECT c.relname, c.relkind, pg_size_pretty(pg_total_relation_size(c.oid))\nFROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace\nWHERE n.nspname = 'public';`,
        sections: [
          {
            heading: 'Mã relkind cần thuộc lòng trong pg_class',
            table: {
              headers: ['relkind', 'Đối tượng', 'Hàm helper hay đi kèm'],
              rows: [
                ['`r`', 'Bảng thường (ordinary table)', '`pg_total_relation_size(oid)`'],
                ['`p`', 'Bảng cha có partition (partitioned table)', '`pg_get_partkeydef(oid)` / `pg_inherits`'],
                ['`v` / `m`', 'View thường / Materialized View', '`pg_get_viewdef(oid, true)`'],
                ['`i` / `S`', 'Index / Sequence', '`pg_get_indexdef(oid)`'],
                ['`f`', 'Foreign Table (FDW)', '`pg_foreign_table`']
              ]
            }
          },
          {
            heading: 'Ví dụ 1: Liệt kê đúng 12 bảng chuẩn của pg_roadmap',
            example: {
              title: 'Đọc danh sách base table trong schema public qua information_schema',
              sql: `SELECT table_name, table_type\nFROM information_schema.tables\nWHERE table_schema = 'public' AND table_type = 'BASE TABLE'\nORDER BY table_name;`,
              output: {
                cols: ['table_name', 'table_type'],
                rows: [
                  ['app_events', 'BASE TABLE'],
                  ['cdc_events', 'BASE TABLE'],
                  ['customers', 'BASE TABLE'],
                  ['departments', 'BASE TABLE'],
                  ['dim_customer_scd', 'BASE TABLE'],
                  ['employees', 'BASE TABLE'],
                  ['etl_watermark', 'BASE TABLE'],
                  ['fact_orders', 'BASE TABLE'],
                  ['order_items', 'BASE TABLE'],
                  ['orders', 'BASE TABLE'],
                  ['products', 'BASE TABLE'],
                  ['raw_orders_dirty', 'BASE TABLE']
                ]
              }
            }
          },
          {
            heading: 'Ví dụ 2: Kiểm tra dung lượng bảng + index bằng pg_catalog',
            example: {
              title: 'Xem dung lượng thực tế (gồm cả TOAST và Index)',
              sql: `SELECT c.relname, c.relkind,\n  pg_size_pretty(pg_relation_size(c.oid)) AS table_only,\n  pg_size_pretty(pg_total_relation_size(c.oid)) AS total_with_idx\nFROM pg_class c\nJOIN pg_namespace n ON n.oid = c.relnamespace\nWHERE n.nspname = 'public' AND c.relkind IN ('r', 'p')\nORDER BY pg_total_relation_size(c.oid) DESC, c.relname;`,
              desc: 'Không gắn output tĩnh vì kích thước vật lý (byte/kB) thay đổi theo phiên bản PG và trạng thái `VACUUM`.'
            }
          }
        ],
        quiz: {
          prompt: 'Trong bảng hệ thống `pg_class`, giá trị `relkind` nào đại diện cho **bảng cha được chia partition**?',
          code: "SELECT relname FROM pg_class WHERE relkind = '______';",
          answer: 'p',
          hint: 'Chữ cái đầu của Partitioned.',
          explain: 'Trong `pg_class`, `\'r\'` là bảng thường, `\'p\'` là partitioned table, `\'v\'` là view, `\'m\'` là materialized view.'
        },
        practice: {
          prompt: 'Truy vấn `information_schema.columns` lấy toàn bộ cột của bảng `orders` (`ordinal_position, column_name, data_type, is_nullable`) theo đúng thứ tự định nghĩa.',
          starter: "SELECT ordinal_position, column_name, data_type, is_nullable\nFROM information_schema.columns\n-- lọc table_schema và table_name\nORDER BY ordinal_position;",
          hint: 'Lọc `WHERE table_schema = \'public\' AND table_name = \'orders\'`.',
          sql: `SELECT ordinal_position, column_name, data_type, is_nullable\nFROM information_schema.columns\nWHERE table_schema = 'public' AND table_name = 'orders'\nORDER BY ordinal_position;`
        }
      }
    ]
  },

  /* ======================================================================
   * CHƯƠNG 17 · Quản trị, MVCC, Bảo mật & Vận hành Production (7 bài, Level 11)
   * ====================================================================== */
  {
    id: 'ch-17',
    name: 'Chương 17 · Quản trị, MVCC, Bảo mật & Vận hành Production',
    summary: 'Bản chất MVCC (dead tuples & bloat), VACUUM/ANALYZE/autovacuum, chẩn đoán Locks & Deadlock, phân quyền ROLE & RLS, WAL/CDC, Backup/PITR và vận hành Partition.',
    levelRef: 11,
    lessons: [
      {
        id: 'pg-mvcc',
        levelRef: 11,
        title: 'Cơ chế MVCC (xmin, xmax & Bloat)',
        lvl: 'Nâng cao',
        intro: 'Nhờ **MVCC** (Multi-Version Concurrency Control), trong PostgreSQL **người đọc không bao giờ chặn người ghi và người ghi không bao giờ chặn người đọc** — đổi lại, mỗi `UPDATE` tạo thêm một bản sao dòng cũ gọi là **dead tuple**.',
        syntax: `-- Các cột ẩn vật lý có sẵn trên MỌI bảng heap PostgreSQL:\nSELECT ctid, xmin, xmax, order_id, status\nFROM orders\nLIMIT 5;`,
        sections: [
          {
            heading: 'Ý nghĩa 3 cột hệ thống ẩn & vòng đời UPDATE',
            table: {
              headers: ['Cột ẩn', 'Lưu thông tin gì', 'Khi UPDATE 1 dòng xảy ra'],
              rows: [
                ['`ctid`', 'Vị trí vật lý `(page_number, slot_number)`', 'Bản mới có **`ctid` khác** bản cũ (trỏ sang slot mới)'],
                ['`xmin`', 'Transaction ID (`xid`) đã **tạo** dòng này', 'Bản mới ghi `xmin` = tx hiện tại'],
                ['`xmax`', 'Transaction ID đã **xóa/thay thế** dòng (`0` nếu còn sống)', 'Bản cũ bị đóng dấu `xmax` = tx hiện tại -> thành **dead tuple**']
              ]
            },
            bullets: [
              '**Table & Index Bloat**: Nếu `UPDATE`/`DELETE` liên tục mà `VACUUM` không theo kịp, dead tuples chiếm phình đĩa và làm `Seq Scan` chậm đi rõ rệt.',
              '**HOT Update (Heap-Only Tuple)**: Nếu bạn `UPDATE` cột **không có index** và cùng page còn chỗ trống (nhờ giảm `fillfactor = 80`), PostgreSQL không phải sửa index — giảm write amplification cực mạnh!',
              '**TXID Wraparound**: `xid` là số 32-bit (~2 tỷ giao dịch nhìn thấy). `VACUUM FREEZE` đánh dấu các dòng rất cũ là *frozen* để không bao giờ bị "trở về tương lai" làm mất dữ liệu.'
            ]
          },
          {
            heading: 'Ví dụ 1: Quan sát trực tiếp ctid, xmin, xmax khi UPDATE',
            example: {
              title: 'Chứng minh UPDATE thực chất là INSERT bản mới + đánh dấu xmax bản cũ',
              sql: `CREATE TEMP TABLE mvcc_demo (id INT, note TEXT);\nINSERT INTO mvcc_demo VALUES (1, 'v1');\nCREATE TEMP TABLE mvcc_snap AS\n  SELECT 'before'::text AS step, ctid::text, xmin::text, xmax::text, note FROM mvcc_demo;\nUPDATE mvcc_demo SET note = 'v2' WHERE id = 1;\nSELECT * FROM mvcc_snap\nUNION ALL\nSELECT 'after', ctid::text, xmin::text, xmax::text, note FROM mvcc_demo;`,
              desc: 'Sau `UPDATE`, `ctid` đổi sang slot mới (vd. `(0,1)` → `(0,2)`) và bản cũ trở thành dead tuple; `xmin`/`xmax` thay đổi động theo session nên không gắn output tĩnh.'
            }
          },
          {
            heading: 'Ví dụ 2: Kiểm tra trực tiếp ctid trên bảng orders',
            example: {
              title: 'Đọc vị trí vật lý (page, slot) và transaction ID của 5 đơn đầu',
              sql: `SELECT ctid, xmin, xmax, order_id, status\nFROM orders\nORDER BY order_id\nLIMIT 5;`,
              desc: 'Tất cả dòng đang sống và chưa từng sửa thường có `xmax = 0` và `ctid` kiểu `(0,1)`, `(0,2)`...'
            }
          }
        ],
        quiz: {
          prompt: 'Cột hệ thống ẩn nào trong PostgreSQL lưu địa chỉ vật lý `(page, slot)` của một dòng trên đĩa?',
          code: 'SELECT ______, xmin, xmax FROM orders LIMIT 5;',
          answer: 'ctid',
          hint: 'Viết tắt của Current Tuple ID.',
          explain: '`ctid` chỉ ra số page 8KB và số thứ tự tuple bên trong page đó; mỗi lần `UPDATE`, `ctid` của dòng thường đổi sang vị trí mới.'
        },
        practice: {
          prompt: 'Quan sát `ctid, xmin, xmax` cùng `dept_id, dept_name` của bảng `departments`, sắp xếp theo `dept_id`.',
          starter: "SELECT /* các cột ẩn */ , dept_id, dept_name\nFROM departments\nORDER BY dept_id;",
          hint: 'Dùng `SELECT ctid, xmin, xmax, dept_id, dept_name FROM departments ORDER BY dept_id;`.',
          sql: `SELECT ctid, xmin, xmax, dept_id, dept_name\nFROM departments\nORDER BY dept_id;`
        }
      },
      {
        id: 'pg-vacuum',
        levelRef: 11,
        title: 'VACUUM, ANALYZE & autovacuum',
        lvl: 'Nâng cao',
        intro: 'Nếu MVCC là động cơ thì **`VACUUM`** là đội vệ sinh giữ cho PostgreSQL luôn nhanh: dọn dead tuples, cập nhật **Visibility Map** cho Index-Only Scan và chống wraparound.',
        syntax: `-- Chạy NGOÀI transaction block (không bọc BEGIN...COMMIT):\nVACUUM (VERBOSE, ANALYZE) orders;\n\n-- Chỉ cập nhật thống kê planner (chạy được trong transaction):\nANALYZE orders;\n\n-- Tinh chỉnh autovacuum cho bảng update dồn dập:\nALTER TABLE orders SET (autovacuum_vacuum_scale_factor = 0.02, autovacuum_vacuum_threshold = 500);`,
        sections: [
          {
            heading: 'So sánh VACUUM, VACUUM FULL và ANALYZE',
            table: {
              headers: ['Lệnh', 'Khóa bảng?', 'Trả dung lượng về OS?', 'Công dụng chính'],
              rows: [
                ['`VACUUM`', 'Không chặn đọc/ghi', 'Không (đưa vào FSM để tái dùng)', 'Dọn dead tuple, cập nhật Visibility Map, freeze `xmin`'],
                ['`VACUUM FULL`', '**`ACCESS EXCLUSIVE`** (đứng app!)', 'Có (viết lại cả bảng)', 'Chỉ dùng khi đĩa đầy cực đoan — production nên dùng **`pg_repack`**'],
                ['`ANALYZE`', 'Không chặn đọc/ghi', 'Không', 'Cập nhật histogram/MCV trong `pg_statistic` để planner chọn đúng Index/Join']
              ]
            },
            note: {
              kind: 'warn',
              title: 'Công thức kích hoạt autovacuum & bẫy bảng 100M dòng',
              text: 'Mặc định `autovacuum` chỉ chạy khi dead tuples đạt **`50 + 0.2 × reltuples`**. Với bảng **100 triệu dòng**, nghĩa là phải chờ **20 triệu dead tuples** mới dọn! Với bảng lớn hay update, hãy hạ `autovacuum_vacuum_scale_factor` xuống `0.01` hoặc `0.005`. Lưu ý: `VACUUM` không thể chạy bên trong `BEGIN ... ROLLBACK`.'
            }
          },
          {
            heading: 'Ví dụ: Theo dõi dead tuples & lần vacuum gần nhất',
            example: {
              title: 'Dashboard nhanh từ pg_stat_user_tables',
              sql: `SELECT relname, n_live_tup, n_dead_tup,\n  ROUND((100.0 * n_dead_tup / NULLIF(n_live_tup + n_dead_tup, 0))::numeric, 2) AS dead_pct,\n  last_vacuum, last_autovacuum, last_analyze, last_autoanalyze\nFROM pg_stat_user_tables\nWHERE schemaname = 'public'\nORDER BY n_dead_tup DESC, relname;`,
              desc: 'Số liệu thống kê runtime phụ thuộc lịch sử chạy của engine hiện tại nên không đặt output cố định.'
            }
          }
        ],
        quiz: {
          prompt: 'Mặc định PostgreSQL `autovacuum_vacuum_scale_factor` là `0.2` (20%). Công cụ ngoài nào thường dùng thay thế `VACUUM FULL` trên production để thu nhỏ bảng **mà không khóa ứng dụng**?',
          code: 'Thay thế VACUUM FULL online: ______',
          answer: 'pg_repack',
          hint: 'Tên gồm tiền tố pg_ và động từ "đóng gói lại".',
          explain: '`pg_repack` tạo bảng bóng (shadow table) online bằng trigger rồi đổi tên rất nhanh, tránh khóa `ACCESS EXCLUSIVE` kéo dài như `VACUUM FULL`.'
        },
        practice: {
          prompt: 'Truy vấn `pg_stat_user_tables` cho schema `public`, tính phần trăm `dead_pct` có bảo vệ chia cho 0 bằng `NULLIF(..., 0)` và `ROUND(...::numeric, 2)`.',
          starter: "SELECT relname, n_live_tup, n_dead_tup,\n  -- tính dead_pct an toàn\nFROM pg_stat_user_tables\nWHERE schemaname = 'public'\nORDER BY dead_pct DESC NULLS LAST, relname;",
          hint: 'Dùng `ROUND((100.0 * n_dead_tup / NULLIF(n_live_tup + n_dead_tup, 0))::numeric, 2) AS dead_pct`.',
          sql: `SELECT relname, n_live_tup, n_dead_tup,\n  ROUND((100.0 * n_dead_tup / NULLIF(n_live_tup + n_dead_tup, 0))::numeric, 2) AS dead_pct\nFROM pg_stat_user_tables\nWHERE schemaname = 'public'\nORDER BY dead_pct DESC NULLS LAST, relname;`
        }
      },
      {
        id: 'pg-locks-diag',
        levelRef: 11,
        title: 'pg_stat_activity, Locks & Xử lý Deadlock',
        lvl: 'Nâng cao',
        intro: 'Khi API bỗng dưng treo cứng hoặc migration `ALTER TABLE` đứng yên, 90% thủ phạm nằm ở `pg_stat_activity` và hàng đợi khóa (`pg_locks`).',
        syntax: `-- Tìm query đang chặn người khác\nSELECT pid, state, wait_event_type, wait_event,\n  pg_blocking_pids(pid) AS blocked_by,\n  now() - query_start AS duration, query\nFROM pg_stat_activity\nWHERE state <> 'idle'\nORDER BY query_start;\n\n-- Hủy query nhẹ nhàng vs ngắt hẳn kết nối:\nSELECT pg_cancel_backend(12345);\nSELECT pg_terminate_backend(12345);`,
        sections: [
          {
            heading: 'Các mức khóa nguy hiểm cần nhận diện',
            table: {
              headers: ['Mức Lock', 'Lệnh tiêu biểu', 'Tác động'],
              rows: [
                ['`ACCESS SHARE`', '`SELECT`', 'Chỉ xung đột với `ACCESS EXCLUSIVE`'],
                ['`ROW EXCLUSIVE`', '`INSERT`, `UPDATE`, `DELETE`', 'Các lệnh DML không chặn `SELECT`'],
                ['`SHARE`', '`CREATE INDEX` (không có `CONCURRENTLY`)', 'Chặn mọi ghi (`INSERT/UPDATE/DELETE`)!'],
                ['`ACCESS EXCLUSIVE`', '`ALTER TABLE`, `DROP`, `TRUNCATE`, `VACUUM FULL`', 'Chặn **tất cả** kể cả `SELECT`!']
              ]
            },
            bullets: [
              '**`idle in transaction`** là sát thủ âm thầm: giữ nguyên row lock và chặn `VACUUM` dọn dead tuples trên toàn database! Luôn đặt `idle_in_transaction_session_timeout = \'60s\'`.',
              '**Chống Deadlock**: Khi 2 transaction cùng sửa nhiều dòng, luôn khóa theo **thứ tự ID tăng dần** (`ORDER BY id FOR UPDATE`). Giữ transaction ngắn nhất có thể.',
              '**Chống kẹt DDL**: Luôn chạy `SET LOCAL lock_timeout = \'3s\';` trước `ALTER TABLE` để nếu không xin được khóa thì tự fail thay vì làm nghẽn cả ứng dụng phía sau.'
            ]
          },
          {
            heading: 'Ví dụ 1: Kiểm tra phiên làm việc hiện tại (pg_stat_activity)',
            example: {
              title: 'Xem các kết nối, trạng thái và PID đang chặn',
              sql: `SELECT pid, usename, state, wait_event_type, wait_event,\n  pg_blocking_pids(pid) AS blocked_by,\n  left(query, 80) AS sql_preview\nFROM pg_stat_activity\nORDER BY query_start NULLS LAST;`,
              desc: 'View động thay đổi từng mili-giây theo session thực tế nên không đặt bảng output cố định.'
            }
          },
          {
            heading: 'Ví dụ 2: Soi khóa đang giữ trên bảng bằng pg_locks',
            example: {
              title: 'Liệt kê các lock hiện tại gắn với tên bảng trong public',
              sql: `SELECT l.pid, c.relname, l.locktype, l.mode, l.granted\nFROM pg_locks l\nLEFT JOIN pg_class c ON c.oid = l.relation\nWHERE l.pid = pg_backend_pid()\nORDER BY l.granted, c.relname NULLS LAST;`,
              desc: 'Trên production, đổi `WHERE NOT l.granted` để săn ngay các session đang phải xếp hàng chờ khóa.'
            }
          }
        ],
        quiz: {
          prompt: 'Hàm nào trả về mảng `PID` của các session **đang chặn** một `pid` cụ thể trong PostgreSQL?',
          code: 'SELECT pid, ______(pid) AS blockers FROM pg_stat_activity WHERE wait_event_type = \'Lock\';',
          answer: 'pg_blocking_pids',
          hint: 'Gồm 3 từ nối bằng gạch dưới: pg_blocking_...',
          explain: '`pg_blocking_pids(pid)` là công cụ chẩn đoán nhanh nhất khi xảy ra lock queue mà không cần tự JOIN phức tạp `pg_locks`.'
        },
        practice: {
          prompt: 'Truy vấn `pg_stat_activity` lấy `pid, state, wait_event_type, now() - query_start AS duration, left(query, 80) AS sql_preview` sắp xếp theo `query_start`.',
          starter: "SELECT pid, state, wait_event_type,\n  -- tính thời gian chạy & xem trước 80 ký tự query\nFROM pg_stat_activity\nORDER BY query_start NULLS LAST;",
          hint: 'Dùng `now() - query_start AS duration, left(query, 80) AS sql_preview`.',
          sql: `SELECT pid, state, wait_event_type,\n  now() - query_start AS duration,\n  left(query, 80) AS sql_preview\nFROM pg_stat_activity\nORDER BY query_start NULLS LAST;`
        }
      },
      {
        id: 'pg-roles-rls',
        levelRef: 11,
        title: 'ROLE, GRANT, REVOKE & Row-Level Security',
        lvl: 'Nâng cao',
        intro: 'Nguyên tắc bảo mật số 1 trên production là **ít quyền nhất (least privilege)**: tạo group `ROLE` chỉ đọc cho BI/analyst và bật **RLS** để cô lập dữ liệu từng khách thuê (multi-tenant) ngay tại tầng DB.',
        syntax: `-- 1. Group role chỉ đọc (chuẩn PG15+: public mặc định không cấp CREATE cho PUBLIC)\nCREATE ROLE bi_readonly NOLOGIN;\nGRANT USAGE ON SCHEMA public TO bi_readonly;\nGRANT SELECT ON ALL TABLES IN SCHEMA public TO bi_readonly;\nALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO bi_readonly;\nCREATE ROLE analyst_minh LOGIN PASSWORD '***';\nGRANT bi_readonly TO analyst_minh;\n\n-- 2. Row-Level Security (RLS) cho SaaS nhiều tenant\nALTER TABLE tenant_orders ENABLE ROW LEVEL SECURITY;\nCREATE POLICY p_tenant ON tenant_orders\n  USING (tenant_id = current_setting('app.tenant_id', true)::int);`,
        sections: [
          {
            heading: '3 lớp bảo vệ cần nhớ khi vận hành PostgreSQL',
            bullets: [
              '**Tách role**: Không bao giờ cho ứng dụng hay BI đăng nhập bằng `postgres` (superuser). Dùng role `NOLOGIN` gom quyền rồi gán vào user cá nhân.',
              '**`ALTER DEFAULT PRIVILEGES`**: `GRANT SELECT ON ALL TABLES` chỉ áp dụng cho bảng **đã tồn tại**; phải có `DEFAULT PRIVILEGES` thì bảng tạo mới sau này mới tự được cấp quyền!',
              '**`RLS` (Row-Level Security)**: Khi bật `ENABLE ROW LEVEL SECURITY`, mặc định **chặn toàn bộ** (deny-by-default) với mọi role thường cho tới khi có `CREATE POLICY`. Riêng superuser và owner luôn bypass trừ khi thêm `FORCE ROW LEVEL SECURITY`.'
            ],
            note: {
              kind: 'warn',
              title: 'Thay đổi quan trọng từ PostgreSQL 15+',
              text: 'Từ PG15, schema `public` đã **thu hồi quyền `CREATE` của nhóm `PUBLIC`**. Điều này giúp ngăn người dùng thường tạo object độc hại đánh cắp truy vấn (search_path attack).'
            }
          },
          {
            heading: 'Ví dụ: Kiểm toán owner, index và trạng thái RLS của mọi bảng',
            example: {
              title: 'Xem user hiện tại và trạng thái rowsecurity trên schema public',
              sql: `SELECT current_user, tablename, tableowner, hasindexes, rowsecurity\nFROM pg_tables\nWHERE schemaname = 'public'\nORDER BY tablename;`,
              desc: 'Kiểm tra cột `rowsecurity = true` để biết bảng nào đã bật RLS; tên `tableowner` và `current_user` phụ thuộc cấu hình DB.'
            }
          }
        ],
        quiz: {
          prompt: 'Điền lệnh để tự động cấp `SELECT` cho các bảng **sẽ được tạo trong tương lai** bởi user hiện tại:',
          code: 'ALTER ______ PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO bi_readonly;',
          answer: 'DEFAULT',
          hint: 'Nghĩa là "mặc định".',
          explain: '`ALTER DEFAULT PRIVILEGES` đảm bảo bảng mới sinh từ migration/ETL tự kế thừa quyền mà không cần chạy lại `GRANT` thủ công.'
        },
        practice: {
          prompt: 'Kiểm toán bảo mật bảng trong schema `public` bằng cách truy vấn `pg_tables`: `tablename, tableowner, hasindexes, rowsecurity`, sắp xếp theo `tablename`.',
          starter: "SELECT tablename, tableowner, hasindexes, rowsecurity\nFROM pg_tables\n-- lọc schemaname = 'public'\nORDER BY tablename;",
          hint: 'Thêm `WHERE schemaname = \'public\'`.',
          sql: `SELECT tablename, tableowner, hasindexes, rowsecurity\nFROM pg_tables\nWHERE schemaname = 'public'\nORDER BY tablename;`
        }
      },
      {
        id: 'pg-wal-repl',
        levelRef: 11,
        title: 'WAL, Streaming & Logical Replication (CDC)',
        lvl: 'Nâng cao',
        intro: '**WAL** (Write-Ahead Log) là nhật ký tuần tự ghi xuống đĩa **trước** khi sửa page dữ liệu — giúp PostgreSQL không mất dữ liệu khi mất điện, nhân bản HA và phát luồng **CDC** (Debezium/Kafka).',
        syntax: `-- Bật logical replication trong postgresql.conf (cần restart):\n-- wal_level = logical\n\n-- Tạo publication cho CDC / Kafka / replica khác phiên bản:\nCREATE PUBLICATION pub_orders FOR TABLE orders, order_items;\n\n-- Cần old image khi UPDATE/DELETE:\nALTER TABLE orders REPLICA IDENTITY FULL;`,
        sections: [
          {
            heading: 'So sánh Streaming (Physical) vs Logical Replication',
            table: {
              headers: ['Tiêu chí', 'Streaming Replication (Physical)', 'Logical Replication / CDC'],
              rows: [
                ['Cấp sao chép', 'Nguyên khối byte-for-byte **cả cluster**', 'Theo từng **bảng** và dòng (`I` / `U` / `D`)'],
                ['`wal_level`', '`replica` (mặc định)', '`logical`'],
                ['Phiên bản PG / Index riêng?', 'Phải cùng major version; replica chỉ đọc', 'Khác version được; đích có thể tự tạo index/biến đổi'],
                ['Ứng dụng thực tế', 'HA failover, Read Replica gánh `SELECT`', '**CDC** sang Kafka/Debezium → Data Warehouse / Iceberg']
              ]
            },
            note: {
              kind: 'warn',
              title: 'Cảnh báo Replication Slot làm đầy đĩa!',
              text: 'Nếu Debezium/replica ngừng tiêu thụ mà **logical replication slot** vẫn còn sống, Primary **không dám xóa WAL cũ** -> đầy ổ cứng -> sập toàn bộ DB! Luôn giám sát `pg_replication_slots` và đặt `max_slot_wal_keep_size`.'
            }
          },
          {
            heading: 'Ví dụ 1: Tiêu thụ luồng CDC bằng LSN trên bảng cdc_events',
            text: 'LSN (Log Sequence Number) là tọa độ byte tăng dần duy nhất trong WAL. Khi replay sự kiện CDC, luôn **dedup theo `lsn DESC`** để lấy trạng thái mới nhất của mỗi khóa.',
            example: {
              title: 'Giải mã thao tác I/U/D và chọn bản ghi mới nhất theo LSN',
              sql: `WITH ranked AS (\n  SELECT lsn, op, customer_id, full_name, segment, changed_at,\n    CASE op WHEN 'I' THEN 'INSERT' WHEN 'U' THEN 'UPDATE' WHEN 'D' THEN 'DELETE' END AS hanh_dong,\n    ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY lsn DESC) AS rn\n  FROM cdc_events\n)\nSELECT lsn, hanh_dong, customer_id, full_name, segment, (rn = 1) AS la_moi_nhat\nFROM ranked\nORDER BY lsn;`,
              output: {
                cols: ['lsn', 'hanh_dong', 'customer_id', 'full_name', 'segment', 'la_moi_nhat'],
                rows: [
                  [101, 'UPDATE', 3, 'Quốc Huy', 'VIP', 'false'],
                  [102, 'UPDATE', 3, 'Quốc Huy', 'Enterprise', 'true'],
                  [103, 'DELETE', 8, 'Gia Bảo', 'Standard', 'true'],
                  [104, 'INSERT', 11, 'Hải Đăng', 'VIP', 'true']
                ]
              }
            }
          },
          {
            heading: 'Ví dụ 2: Kiểm tra cấu hình WAL hiện tại của server',
            example: {
              title: 'Đọc wal_level, max_wal_senders và synchronous_commit từ pg_settings',
              sql: `SELECT name, setting, unit, short_desc\nFROM pg_settings\nWHERE name IN ('wal_level', 'max_wal_senders', 'max_replication_slots', 'synchronous_commit')\nORDER BY name;`,
              desc: 'Giá trị phụ thuộc cấu hình `postgresql.conf` của từng môi trường.'
            }
          }
        ],
        quiz: {
          prompt: 'Giá trị nào của tham số `wal_level` là **bắt buộc** để chạy Logical Replication / Debezium CDC?',
          code: 'wal_level = ______',
          answer: 'logical',
          hint: 'Đối lập với physical / replica.',
          explain: 'Đặt `wal_level = logical` giúp PostgreSQL ghi thêm metadata bảng/dòng vào WAL để plugin như `pgoutput` giải mã thành sự kiện CDC.'
        },
        practice: {
          prompt: 'Từ bảng `cdc_events`, gắn nhãn tiếng Việt cho cột `op` (`I`→`Thêm`, `U`→`Cập nhật`, `D`→`Xóa`) và đánh `ROW_NUMBER()` giảm dần theo `lsn` cho mỗi `customer_id`.',
          starter: "SELECT lsn, customer_id, full_name, segment,\n  CASE op WHEN 'I' THEN 'Thêm' WHEN 'U' THEN 'Cập nhật' WHEN 'D' THEN 'Xóa' END AS thao_tac,\n  -- ROW_NUMBER theo customer_id ORDER BY lsn DESC\nFROM cdc_events\nORDER BY lsn;",
          hint: 'Thêm `ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY lsn DESC) AS rn`.',
          sql: `SELECT lsn, customer_id, full_name, segment,\n  CASE op WHEN 'I' THEN 'Thêm' WHEN 'U' THEN 'Cập nhật' WHEN 'D' THEN 'Xóa' END AS thao_tac,\n  ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY lsn DESC) AS rn\nFROM cdc_events\nORDER BY lsn;`
        }
      },
      {
        id: 'pg-backup',
        levelRef: 11,
        title: 'Sao lưu & Khôi phục (pg_dump, pg_restore, PITR)',
        lvl: 'Nâng cao',
        intro: 'Nguyên tắc vàng của DBA: **"Một bản backup chưa bao giờ test restore thì KHÔNG phải là backup."** Hiểu rõ 2 chiến lược Logical (`pg_dump`) và Physical (`PITR`) giúp bạn ngủ ngon.',
        syntax: `# Chạy ở TERMINAL (không phải trong SQL editor):\n# 1. Logical backup định dạng custom nén (-Fc), khôi phục song song được:\npg_dump -Fc -d appdb -f appdb_2026_03.dump\npg_dumpall --globals-only > globals_roles.sql\n\n# 2. Khôi phục song song 4 luồng (chỉ bảng cụ thể thêm -t orders):\npg_restore -j 4 -d appdb_restore --no-owner appdb_2026_03.dump\n\n# 3. Physical base backup (dùng cho PITR cùng WAL archive):\npg_basebackup -D /backup/base -Ft -z -P --wal-method=stream`,
        sections: [
          {
            heading: 'Logical Backup vs Physical Backup + PITR',
            table: {
              headers: ['Phương pháp', 'Công cụ', 'Phù hợp khi', 'Khôi phục đến đúng 1 giây trước lỗi?'],
              rows: [
                ['**Logical**', '`pg_dump -Fc` + `pg_restore`', 'DB < ~100GB, migrate major version, restore lẻ 1 bảng', 'Không (chỉ về đúng thời điểm chụp)'],
                ['**Physical + PITR**', '`pg_basebackup` / `pgBackRest` / `WAL-G`', 'Production lớn, cần **RPO vài giây**, khôi phục `DROP TABLE` nhầm', '**Có** (`recovery_target_time`)']
              ]
            },
            note: {
              kind: 'info',
              title: 'RPO vs RTO & lệnh CLI',
              text: '`pg_dump`, `pg_restore`, `pg_basebackup` chạy ở **terminal/OS**, không phải SQL. Luôn thống nhất 2 chỉ số trước khi thiết kế backup: **RPO** (chấp nhận mất tối đa bao nhiêu phút dữ liệu) và **RTO** (chấp nhận downtime tối đa bao lâu). Nhớ dump riêng `--globals-only` để không mất danh sách `ROLE`!'
            }
          },
          {
            heading: 'Ví dụ: Truy vấn đối soát số dòng trước/sau restore',
            text: 'Sau khi `pg_restore` xong, bước QA bắt buộc là so sánh `COUNT(*)` từng bảng giữa nguồn và bản khôi phục.',
            example: {
              title: 'Checksum số dòng 6 bảng lõi của pg_roadmap',
              sql: `SELECT 'departments' AS tbl, COUNT(*) AS row_cnt FROM departments\nUNION ALL SELECT 'employees', COUNT(*) FROM employees\nUNION ALL SELECT 'customers', COUNT(*) FROM customers\nUNION ALL SELECT 'products', COUNT(*) FROM products\nUNION ALL SELECT 'orders', COUNT(*) FROM orders\nUNION ALL SELECT 'order_items', COUNT(*) FROM order_items;`,
              output: {
                cols: ['tbl', 'row_cnt'],
                rows: [
                  ['departments', 5],
                  ['employees', 12],
                  ['customers', 10],
                  ['products', 10],
                  ['orders', 18],
                  ['order_items', 28]
                ]
              }
            }
          },
          {
            heading: 'Kiểm tra dung lượng toàn DB trước khi lên lịch backup',
            example: {
              title: 'Đo pg_database_size và số bảng user',
              sql: `SELECT current_database() AS db_name,\n  pg_size_pretty(pg_database_size(current_database())) AS db_size,\n  (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE') AS num_tables;`,
              desc: 'Dung lượng vật lý thay đổi theo engine/môi trường nên không đặt output cố định.'
            }
          }
        ],
        quiz: {
          prompt: 'Cờ nào của `pg_dump` xuất file backup ở định dạng **Custom** (nén sẵn, cho phép `pg_restore -j 4` và chọn lẻ bảng `-t`)?',
          code: 'pg_dump ______ -d appdb -f appdb.dump',
          answer: '-Fc',
          hint: 'Format Custom viết tắt 3 ký tự bắt đầu bằng dấu gạch ngang.',
          explain: '`-Fc` tạo archive custom format tương thích tốt nhất với `pg_restore`, hỗ trợ khôi phục đa luồng và chọn lọc object.'
        },
        practice: {
          prompt: 'Viết câu lệnh đối soát `UNION ALL` số dòng của 5 bảng còn lại: `app_events`, `raw_orders_dirty`, `cdc_events`, `dim_customer_scd`, `fact_orders`.',
          starter: "SELECT 'app_events' AS tbl, COUNT(*) AS row_cnt FROM app_events\n-- bổ sung 4 bảng còn lại bằng UNION ALL\n;",
          hint: 'Nối thêm 4 nhánh `UNION ALL SELECT \'...\', COUNT(*) FROM ...`.',
          sql: `SELECT 'app_events' AS tbl, COUNT(*) AS row_cnt FROM app_events\nUNION ALL SELECT 'raw_orders_dirty', COUNT(*) FROM raw_orders_dirty\nUNION ALL SELECT 'cdc_events', COUNT(*) FROM cdc_events\nUNION ALL SELECT 'dim_customer_scd', COUNT(*) FROM dim_customer_scd\nUNION ALL SELECT 'fact_orders', COUNT(*) FROM fact_orders;`
        }
      },
      {
        id: 'pg-partition-ops',
        levelRef: 11,
        title: 'Vận hành Partition (RANGE, LIST, HASH & Retention)',
        lvl: 'Nâng cao',
        intro: 'Khi bảng log/đơn hàng vượt vài chục GB, **Declarative Partitioning** biến thao tác xóa dữ liệu cũ (`DELETE` chậm + bão dead tuples) thành `DROP TABLE` hoặc `DETACH` mất **vài mili-giây**.',
        syntax: `CREATE TABLE orders_p (\n  order_id INT NOT NULL,\n  order_date DATE NOT NULL,\n  PRIMARY KEY (order_id, order_date)  -- bắt buộc chứa partition key!\n) PARTITION BY RANGE (order_date);\n\nCREATE TABLE orders_p_2026_01 PARTITION OF orders_p\n  FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');\n\n-- Vận hành retention zero-downtime (PG14+):\nALTER TABLE orders_p DETACH PARTITION orders_p_2025_01 CONCURRENTLY;`,
        sections: [
          {
            heading: '3 chiến lược chia Partition phổ biến',
            table: {
              headers: ['Chiến lược', 'Cột phù hợp', 'Ứng dụng thực tế'],
              rows: [
                ['`RANGE`', 'Ngày/tháng (`order_date`, `event_time`)', 'Phổ biến nhất! Partition pruning theo ngày & xóa retention theo tháng'],
                ['`LIST`', 'Miền, tenant, mã quốc gia, `status`', 'Tách dữ liệu từng vùng địa lý hoặc khách hàng lớn'],
                ['`HASH`', 'ID phân tán đều (`customer_id`)', 'Chia đều tải I/O khi không có cột thời gian tự nhiên']
              ]
            },
            bullets: [
              '**Quy tắc PK/UNIQUE**: Mọi ràng buộc `PRIMARY KEY` và `UNIQUE` trên bảng partition **bắt buộc phải chứa cột partition key**.',
              '**Tạo trước + cẩn thận `DEFAULT` partition**: Chạy job định kỳ tạo trước partition 2–3 tháng tới. Nếu dùng `DEFAULT` để hứng dữ liệu lạc, nó sẽ bị quét kiểm tra toàn bộ mỗi khi bạn gắn partition tháng mới!',
              '**`ATTACH` không khóa lâu**: Thêm `CHECK (order_date >= ... AND order_date < ...)` với `NOT VALID` → `VALIDATE CONSTRAINT` trước, rồi mới `ATTACH PARTITION` để tránh giữ `ACCESS EXCLUSIVE` khi quét kiểm chứng.'
            ]
          },
          {
            heading: 'Ví dụ: Chia bảng orders theo RANGE tháng và kiểm tra phân bố',
            example: {
              title: 'Tạo bảng tạm partitioned theo tháng, nạp từ orders và kiểm tra tableoid',
              desc: 'Cột hệ thống `tableoid::regclass` cho biết chính xác từng dòng đang nằm ở partition vật lý nào.',
              sql: `CREATE TEMP TABLE orders_part (\n  order_id INT NOT NULL,\n  customer_id INT NOT NULL,\n  order_date DATE NOT NULL,\n  status TEXT NOT NULL,\n  PRIMARY KEY (order_id, order_date)\n) PARTITION BY RANGE (order_date);\n\nCREATE TEMP TABLE orders_part_2026_01 PARTITION OF orders_part\n  FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');\nCREATE TEMP TABLE orders_part_2026_02 PARTITION OF orders_part\n  FOR VALUES FROM ('2026-02-01') TO ('2026-03-01');\nCREATE TEMP TABLE orders_part_2026_03 PARTITION OF orders_part\n  FOR VALUES FROM ('2026-03-01') TO ('2026-04-01');\n\nINSERT INTO orders_part (order_id, customer_id, order_date, status)\nSELECT order_id, customer_id, order_date, status FROM orders;\n\nSELECT tableoid::regclass::text AS phan_vung, COUNT(*) AS so_don\nFROM orders_part\nGROUP BY phan_vung\nORDER BY phan_vung;`,
              output: {
                cols: ['phan_vung', 'so_don'],
                rows: [
                  ['orders_part_2026_01', 5],
                  ['orders_part_2026_02', 7],
                  ['orders_part_2026_03', 6]
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Từ PostgreSQL 14+, từ khóa nào thêm cuối `ALTER TABLE ... DETACH PARTITION ...` để tháo partition cũ mà **không chặn query đang chạy**?',
          code: 'ALTER TABLE orders_p DETACH PARTITION orders_p_2025_01 ______;',
          answer: 'CONCURRENTLY',
          hint: 'Giống từ khóa dùng với CREATE INDEX online.',
          explain: '`DETACH PARTITION ... CONCURRENTLY` tách partition trong 2 pha ngắn để tránh giữ khóa `ACCESS EXCLUSIVE` kéo dài.'
        },
        practice: {
          prompt: 'Tạo bảng tạm `orders_by_status` chia theo `LIST (status)` với 3 partition (`COMPLETED`, `PENDING`, `CANCELLED`), nạp từ `orders` và đếm số dòng theo `tableoid::regclass::text`.',
          starter: "CREATE TEMP TABLE orders_by_status (\n  order_id INT NOT NULL,\n  status TEXT NOT NULL,\n  PRIMARY KEY (order_id, status)\n) PARTITION BY LIST (status);\n-- tạo 3 partition con\n-- INSERT từ orders\nSELECT tableoid::regclass::text AS phan_vung, COUNT(*) AS so_don\nFROM orders_by_status\nGROUP BY phan_vung\nORDER BY phan_vung;",
          hint: 'Dùng `FOR VALUES IN (\'COMPLETED\')`, `(\'PENDING\')`, `(\'CANCELLED\')`.',
          sql: `CREATE TEMP TABLE orders_by_status (\n  order_id INT NOT NULL,\n  status TEXT NOT NULL,\n  PRIMARY KEY (order_id, status)\n) PARTITION BY LIST (status);\n\nCREATE TEMP TABLE orders_st_cancelled PARTITION OF orders_by_status FOR VALUES IN ('CANCELLED');\nCREATE TEMP TABLE orders_st_completed PARTITION OF orders_by_status FOR VALUES IN ('COMPLETED');\nCREATE TEMP TABLE orders_st_pending   PARTITION OF orders_by_status FOR VALUES IN ('PENDING');\n\nINSERT INTO orders_by_status (order_id, status)\nSELECT order_id, status FROM orders;\n\nSELECT tableoid::regclass::text AS phan_vung, COUNT(*) AS so_don\nFROM orders_by_status\nGROUP BY phan_vung\nORDER BY phan_vung;`
        }
      }
    ]
  }
];
