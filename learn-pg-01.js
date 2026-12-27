'use strict';
/* Giáo trình PostgreSQL kiểu W3Schools — Phần 1 (Chương 1–7, 43 bài học) */
window.TEXTBOOK_TRACKS = window.TEXTBOOK_TRACKS || {};
window.TEXTBOOK_TRACKS['pg_part1'] = [
  /* =====================================================================
   * CHƯƠNG 1 · GIỚI THIỆU & BẮT ĐẦU (4 bài)
   * ===================================================================== */
  {
    id: 'ch-01',
    name: 'Chương 1 · Giới thiệu & Bắt đầu',
    levelRef: 1,
    summary: 'Hiểu nhanh PostgreSQL, các kiểu dữ liệu cốt lõi, thứ tự thực thi SQL và 12 bảng chuẩn pg_roadmap.',
    lessons: [
      {
        id: 'pg-intro',
        levelRef: 1,
        title: 'PostgreSQL là gì?',
        lvl: 'Cơ bản',
        intro: 'PostgreSQL (gọi tắt là PG) là hệ quản trị cơ sở dữ liệu quan hệ mã nguồn mở mạnh mẽ, tuân thủ chuẩn SQL chặt chẽ và rất được ưa chuộng trong Backend lẫn Data Engineering.',
        syntax: 'SELECT cot_1, cot_2\nFROM ten_bang;\n\n-- Xem phiên bản PostgreSQL hiện tại:\nSELECT version();',
        sections: [
          {
            heading: 'Điểm mạnh nổi bật của PostgreSQL',
            bullets: [
              '**Chuẩn xác và an toàn:** Tuân thủ ACID, hỗ trợ giao dịch (transaction) và kiểm tra kiểu dữ liệu nghiêm ngặt.',
              '**Giàu tính năng phân tích:** Có sẵn `CTE`, `Window Functions`, `FILTER (WHERE ...)`, `DISTINCT ON`, `GENERATE_SERIES`.',
              '**Mở rộng linh hoạt:** Hỗ trợ `JSONB`, mảng (`ARRAY`), tìm kiếm văn bản và không gian địa lý (PostGIS).'
            ]
          },
          {
            heading: 'So sánh nhanh PostgreSQL, SQLite và MySQL',
            table: {
              headers: ['Tiêu chí', 'PostgreSQL', 'SQLite', 'MySQL'],
              rows: [
                ['Mô hình chạy', 'Client–Server', '1 file duy nhất, không server', 'Client–Server'],
                ['Kiểm kiểu dữ liệu', 'Rất chặt chẽ', 'Linh hoạt (động)', 'Trung bình (tùy mode)'],
                ['Thế mạnh chính', 'Phân tích, DE, GIS, JSONB', 'App nhỏ, thiết bị, prototype', 'Web CRUD phổ thông'],
                ['Đặc sản SQL', 'DISTINCT ON, FILTER, LATERAL', 'Nhẹ, chạy mọi nơi', 'Đọc đơn giản, phổ biến rộng']
              ]
            },
            note: {
              kind: 'info',
              title: 'Ghi chú học tập',
              text: 'Mọi ví dụ trong giáo trình này đều chạy trực tiếp trên bộ dữ liệu mẫu `pg_roadmap` bằng engine PostgreSQL (PGlite) ngay trong trình duyệt.'
            }
          },
          {
            heading: 'Câu truy vấn đầu tiên',
            text: 'Bạn có thể dùng `SELECT` để kiểm tra nhanh số dòng của các bảng trong `pg_roadmap`.',
            example: {
              title: 'Kiểm tra nhanh dữ liệu mẫu pg_roadmap',
              desc: 'Đếm số phòng ban, nhân viên và đơn hàng hiện có.',
              sql: `SELECT
  (SELECT COUNT(*) FROM departments) AS so_phong_ban,
  (SELECT COUNT(*) FROM employees) AS so_nhan_vien,
  (SELECT COUNT(*) FROM orders) AS so_don_hang;`,
              output: {
                cols: ['so_phong_ban', 'so_nhan_vien', 'so_don_hang'],
                rows: [[5, 12, 18]]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Hoàn thiện câu lệnh để xem phiên bản PostgreSQL đang chạy:',
          code: 'SELECT ____();',
          answer: 'version',
          hint: 'Tên hàm tiếng Anh nghĩa là "phiên bản".',
          explain: 'Hàm `version()` trả về thông tin chi tiết phiên bản PostgreSQL và môi trường biên dịch.'
        }
      },
      {
        id: 'pg-datatypes',
        levelRef: 1,
        title: 'Kiểu dữ liệu cốt lõi',
        lvl: 'Cơ bản',
        intro: 'Chọn đúng kiểu dữ liệu giúp PostgreSQL lưu trữ gọn nhẹ, tính toán chính xác và ngăn dữ liệu rác ngay từ đầu.',
        syntax: 'CREATE TABLE vi_du (\n  id INT PRIMARY KEY,\n  gia NUMERIC(10,2),\n  ten TEXT,\n  ngay DATE,\n  tao_luc TIMESTAMPTZ,\n  dang_hoat_dong BOOLEAN,\n  meta JSONB,\n  tags TEXT[]\n);',
        sections: [
          {
            heading: '8 kiểu dữ liệu dùng nhiều nhất',
            table: {
              headers: ['Kiểu', 'Dùng để lưu gì', 'Lưu ý thực tế'],
              rows: [
                ['INT / BIGINT', 'Số nguyên (ID, số lượng)', 'Dùng `BIGINT` khi ID hoặc lượt event lớn hơn 2 tỷ.'],
                ['NUMERIC(p, s)', 'Số thập phân chính xác (tiền, %)', 'Không bị sai số làm tròn như `FLOAT`/`DOUBLE`.'],
                ['TEXT', 'Chuỗi văn bản bất kỳ', 'Trong PG, `TEXT` nhanh ngang `VARCHAR(n)`.'],
                ['DATE', 'Ngày (không gồm giờ)', 'Ví dụ `2026-01-05`. Tốt cho `order_date`, `hire_date`.'],
                ['TIMESTAMPTZ', 'Ngày giờ có múi giờ', 'Chuẩn mực cho `event_time`, `updated_at`.'],
                ['BOOLEAN', 'Đúng / Sai (`true` / `false`)', 'Khác với `1` / `0` kiểu số nguyên (PG không tự ép).'],
                ['JSONB', 'JSON dạng nhị phân có index', 'Truy cập nhanh bằng `->` (JSON) và `->>` (TEXT).'],
                ['ARRAY (vd TEXT[])', 'Mảng nhiều giá trị cùng kiểu', 'Tiện lưu danh sách tag hoặc gom nhóm nhanh.']
              ]
            },
            note: {
              kind: 'tip',
              title: 'Mẹo tiền tệ & thời gian',
              text: 'Luôn ưu tiên `NUMERIC` cho tiền bạc và `TIMESTAMPTZ` cho dấu thời gian hệ thống để tránh lỗi sai số lẻ và lệch múi giờ.'
            }
          },
          {
            heading: 'Đọc nhanh trường JSONB trong thực tế',
            text: 'Bảng `app_events` lưu cột `payload` kiểu `JSONB`. Toán tử `->>` lấy giá trị của khóa dưới dạng `TEXT`.',
            example: {
              title: 'Lấy thuộc tính từ cột JSONB',
              desc: 'Tách `utm_source` và `device` từ 4 sự kiện đầu tiên.',
              sql: `SELECT event_id, event_name,
  payload->>'utm_source' AS utm_source,
  payload->>'device' AS device
FROM app_events
ORDER BY event_id
LIMIT 4;`,
              output: {
                cols: ['event_id', 'event_name', 'utm_source', 'device'],
                rows: [
                  [1, 'view_item', 'google', 'desktop'],
                  [2, 'add_to_cart', 'google', 'desktop'],
                  [3, 'purchase', 'google', 'desktop'],
                  [4, 'purchase', 'google', 'desktop']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Điền kiểu dữ liệu chuẩn trong PostgreSQL để lưu số tiền cần chính xác tuyệt đối đến 2 số lẻ (vd `2400.00`):',
          code: 'unit_price ____(10, 2) NOT NULL',
          answer: ['NUMERIC', 'DECIMAL'],
          hint: 'Không dùng FLOAT hay REAL vì dễ sai số dấu phẩy động.',
          explain: '`NUMERIC(10, 2)` (hoặc `DECIMAL`) lưu số thập phân chính xác tuyệt đối, rất phù hợp cho giá bán và doanh thu.'
        }
      },
      {
        id: 'pg-exec-order',
        levelRef: 1,
        title: 'Thứ tự thực thi logic SQL',
        lvl: 'Cơ bản',
        intro: 'Bạn viết `SELECT` ở dòng đầu tiên, nhưng PostgreSQL không chạy `SELECT` trước. Hiểu đúng thứ tự thực thi giúp bạn tránh 80% lỗi bí danh (alias) và lọc nhóm.',
        syntax: 'SELECT cot, HAM_TONG_HOP(x) AS alias  -- 5. Chọn & đặt tên cột\nFROM bang                              -- 1. Đọc bảng / JOIN\nWHERE dieu_kien_dong                   -- 2. Lọc từng dòng\nGROUP BY cot                           -- 3. Gom nhóm\nHAVING dieu_kien_nhom                  -- 4. Lọc sau khi gom nhóm\nORDER BY alias DESC                    -- 6. Sắp xếp\nLIMIT 3;                               -- 7. Giới hạn số dòng',
        sections: [
          {
            heading: '7 bước PostgreSQL xử lý truy vấn',
            table: {
              headers: ['Bước', 'Mệnh đề', 'Ý nghĩa ngắn gọn'],
              rows: [
                ['1', 'FROM / JOIN', 'Xác định bảng nguồn và ghép các bảng lại.'],
                ['2', 'WHERE', 'Loại các dòng không thỏa điều kiện (chưa thấy alias ở `SELECT`).'],
                ['3', 'GROUP BY', 'Gom các dòng còn lại thành từng nhóm.'],
                ['4', 'HAVING', 'Loại các nhóm không thỏa điều kiện tổng hợp.'],
                ['5', 'SELECT', 'Tính biểu thức, hàm cửa sổ (`Window`) và gán alias cột.'],
                ['6', 'ORDER BY', 'Sắp xếp kết quả (được phép dùng alias từ `SELECT`).'],
                ['7', 'LIMIT / OFFSET', 'Cắt lấy đúng số dòng cần hiển thị.']
              ]
            },
            note: {
              kind: 'warn',
              title: 'Lỗi kinh điển về alias',
              text: 'Không thể dùng alias tạo ở `SELECT` trong `WHERE` hoặc `HAVING`, vì hai mệnh đề đó chạy trước `SELECT`. Nhưng `ORDER BY` thì dùng được!'
            }
          },
          {
            heading: 'Minh họa đủ 7 bước trên bảng employees',
            text: 'Chú ý trong câu dưới đây, `HAVING` phải viết `COUNT(*) >= 2` chứ không dùng được `so_nv`, còn `ORDER BY` thì dùng thẳng `luong_tb`.',
            example: {
              title: 'Lọc nhân viên active, gom nhóm và xếp hạng',
              desc: 'Tìm tối đa 3 phòng ban có từ 2 nhân viên đang làm việc trở lên.',
              sql: `SELECT dept_id,
  COUNT(*) AS so_nv,
  ROUND(AVG(salary)::numeric, 2) AS luong_tb
FROM employees
WHERE is_active = 1
GROUP BY dept_id
HAVING COUNT(*) >= 2
ORDER BY luong_tb DESC, dept_id
LIMIT 3;`,
              output: {
                cols: ['dept_id', 'so_nv', 'luong_tb'],
                rows: [
                  [2, 3, '3933.33'],
                  [1, 3, '3233.33'],
                  [3, 4, '2725.00']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Mệnh đề nào được chạy ngay SAU `GROUP BY` và TRƯỚC `SELECT`?',
          code: 'FROM -> WHERE -> GROUP BY -> ____ -> SELECT -> ORDER BY -> LIMIT',
          answer: 'HAVING',
          hint: 'Dùng để lọc kết quả sau khi đã gom nhóm.',
          explain: '`HAVING` chạy ở bước 4 (ngay sau `GROUP BY`), dùng để lọc theo điều kiện của hàm tổng hợp.'
        }
      },
      {
        id: 'pg-roadmap-schema',
        levelRef: 1,
        title: 'Làm quen 12 bảng chuẩn pg_roadmap',
        lvl: 'Cơ bản',
        intro: 'Bộ dữ liệu `pg_roadmap` gồm 12 bảng mô phỏng đầy đủ một công ty bán hàng và hệ thống Data Engineering, có sẵn các tình huống bẫy như `NULL`, dòng trùng và đơn test.',
        syntax: '-- Liệt kê bảng public trong PostgreSQL\nSELECT table_name\nFROM information_schema.tables\nWHERE table_schema = \'public\'\nORDER BY table_name;',
        sections: [
          {
            heading: 'Nhóm 1: 6 bảng nghiệp vụ cốt lõi (OLTP)',
            table: {
              headers: ['Bảng', 'Dòng', 'Vai trò & edge case đáng chú ý'],
              rows: [
                ['departments', '5', 'Phòng ban. `dept_id = 5` (Pháp chế) chưa có nhân viên.'],
                ['employees', '12', 'Nhân viên. Có `bonus NULL`, `email NULL`, 1 người `is_active = 0`, cây `manager_id`.'],
                ['customers', '10', 'Khách hàng. Có `city NULL`, `segment NULL`, email bẩn, chuỗi `referred_by`.'],
                ['products', '10', 'Sản phẩm. 2 mã chưa từng bán (109, 110); mã 110 đã ngưng bán.'],
                ['orders', '18', 'Đơn hàng. Có `is_test = 1` (1012), `sales_emp_id NULL` (1017), `discount_pct` 0 và NULL.'],
                ['order_items', '28', 'Chi tiết đơn (khóa kép `order_id, product_id`). Dễ gây fan-out khi JOIN.']
              ]
            }
          },
          {
            heading: 'Nhóm 2: 6 bảng sự kiện & Data Engineering',
            table: {
              headers: ['Bảng', 'Dòng', 'Vai trò'],
              rows: [
                ['app_events', '14', 'Sự kiện clickstream dạng `JSONB` (có event `retry` trùng).'],
                ['raw_orders_dirty', '8', 'Đơn hàng thô bẩn: trùng `order_ref`, email sai, số tiền âm/NULL.'],
                ['etl_watermark', '1', 'Mốc thời gian `last_ts` cho incremental load.'],
                ['cdc_events', '4', 'Luồng thay đổi `I / U / D` (có khách `11` chưa nằm trong `customers`).'],
                ['dim_customer_scd', '7', 'Bảng chiều khách hàng theo lịch sử SCD Type 2.'],
                ['fact_orders', '3', 'Bảng fact mẫu chứa doanh thu ròng đã tính sẵn.']
              ]
            },
            note: {
              kind: 'tip',
              title: 'Nạp dữ liệu nhanh',
              text: 'Bấm nút **Nạp pg_roadmap** ở thanh trên cùng bất cứ lúc nào để tạo đủ 12 bảng này trong PostgreSQL của bạn.'
            }
          },
          {
            heading: 'Kiểm tra số dòng từng bảng',
            text: 'Chạy truy vấn dưới đây để xác nhận đủ 12 bảng và số dòng chuẩn.',
            example: {
              title: 'Đếm số dòng 12 bảng pg_roadmap',
              desc: 'Dùng `UNION ALL` ghép số dòng thực tế của từng bảng.',
              sql: `SELECT 'departments' AS ten_bang, COUNT(*) AS so_dong FROM departments
UNION ALL SELECT 'employees', COUNT(*) FROM employees
UNION ALL SELECT 'customers', COUNT(*) FROM customers
UNION ALL SELECT 'products', COUNT(*) FROM products
UNION ALL SELECT 'orders', COUNT(*) FROM orders
UNION ALL SELECT 'order_items', COUNT(*) FROM order_items
UNION ALL SELECT 'app_events', COUNT(*) FROM app_events
UNION ALL SELECT 'raw_orders_dirty', COUNT(*) FROM raw_orders_dirty
UNION ALL SELECT 'etl_watermark', COUNT(*) FROM etl_watermark
UNION ALL SELECT 'cdc_events', COUNT(*) FROM cdc_events
UNION ALL SELECT 'dim_customer_scd', COUNT(*) FROM dim_customer_scd
UNION ALL SELECT 'fact_orders', COUNT(*) FROM fact_orders;`,
              output: {
                cols: ['ten_bang', 'so_dong'],
                rows: [
                  ['departments', 5], ['employees', 12], ['customers', 10],
                  ['products', 10], ['orders', 18], ['order_items', 28],
                  ['app_events', 14], ['raw_orders_dirty', 8], ['etl_watermark', 1],
                  ['cdc_events', 4], ['dim_customer_scd', 7], ['fact_orders', 3]
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Trong `pg_roadmap`, bảng nào lưu chi tiết từng sản phẩm của mỗi đơn hàng?',
          code: 'SELECT * FROM ____;',
          answer: 'order_items',
          hint: 'Tên bảng ghép từ "order" và "items".',
          explain: '`order_items` là bảng trung gian N-N giữa `orders` và `products`, chứa `qty` và `unit_price`.'
        }
      }
    ]
  },

  /* =====================================================================
   * CHƯƠNG 2 · TRUY VẤN & LỌC CƠ BẢN (10 bài)
   * ===================================================================== */
  {
    id: 'ch-02',
    name: 'Chương 2 · Truy vấn & Lọc cơ bản',
    levelRef: 1,
    summary: 'Lấy đúng cột, loại trùng với DISTINCT/DISTINCT ON, lọc điều kiện chuẩn xác và sắp xếp/phân trang.',
    lessons: [
      {
        id: 'pg-select',
        levelRef: 1,
        title: 'SELECT & AS (Đặt bí danh)',
        lvl: 'Cơ bản',
        intro: '`SELECT` chọn các cột và biểu thức bạn muốn hiển thị. `AS` đặt tên bí danh (alias) ngắn gọn, dễ đọc cho cột hoặc bảng.',
        syntax: 'SELECT cot_1 AS bi_danh_1,\n       cot_2 - cot_3 AS hieu\nFROM ten_bang AS t;',
        sections: [
          {
            heading: 'Quy tắc dùng SELECT & AS',
            bullets: [
              'Chỉ chọn đúng cột cần dùng thay vì `SELECT *` để query nhanh và rõ ý.',
              'Từ khóa `AS` là tùy chọn, nhưng nên ghi rõ cho cột tính toán để dễ đọc.',
              'Bí danh cột có khoảng trắng hoặc chữ hoa cần bọc bằng ngoặc kép `"Tên cột"`, còn tên `snake_case` không cần.'
            ],
            note: {
              kind: 'tip',
              title: 'Bí danh bảng ngắn gọn',
              text: 'Khi viết `JOIN`, đặt alias bảng như `FROM orders AS o` hoặc `FROM orders o` giúp viết `o.order_date` gọn hơn rất nhiều.'
            }
          },
          {
            heading: 'Tính cột mới và đặt bí danh',
            text: 'Ta có thể trừ trực tiếp `unit_price - cost` ngay trong `SELECT` để tính lợi nhuận mỗi sản phẩm.',
            example: {
              title: 'Top 5 sản phẩm có lợi nhuận đơn vị cao nhất',
              desc: 'Đặt alias tiếng Việt không dấu `ten_sp`, `gia_ban`, `gia_von`, `loi_nhuan`.',
              sql: `SELECT product_name AS ten_sp,
  unit_price AS gia_ban,
  cost AS gia_von,
  (unit_price - cost) AS loi_nhuan
FROM products
ORDER BY loi_nhuan DESC, product_id ASC
LIMIT 5;`,
              output: {
                cols: ['ten_sp', 'gia_ban', 'gia_von', 'loi_nhuan'],
                rows: [
                  ['Laptop Pro 14', '2400.00', '1800.00', '600.00'],
                  ['Laptop Air 13', '1600.00', '1150.00', '450.00'],
                  ['Gói BI Pro', '500.00', '50.00', '450.00'],
                  ['Màn hình 27 4K', '650.00', '420.00', '230.00'],
                  ['Tai nghe ANC', '320.00', '190.00', '130.00']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Điền từ khóa dùng để đặt tên bí danh cho cột tính toán:',
          code: 'SELECT unit_price - cost ____ loi_nhuan FROM products;',
          answer: 'AS',
          hint: 'Từ khóa tiếng Anh chỉ có 2 chữ cái.',
          explain: 'Từ khóa `AS` gán tên mới cho cột hoặc biểu thức trong tập kết quả.'
        }
      },
      {
        id: 'pg-distinct',
        levelRef: 1,
        title: 'SELECT DISTINCT & DISTINCT ON',
        lvl: 'Cơ bản',
        intro: '`SELECT DISTINCT` loại bỏ các dòng trùng lặp hoàn toàn. Riêng PostgreSQL có thêm `DISTINCT ON (...)` cực tiện để giữ lại 1 dòng đầu tiên cho mỗi nhóm.',
        syntax: '-- Loại trùng toàn bộ các cột chọn\nSELECT DISTINCT cot_1 FROM bang;\n\n-- Đặc sản PG: giữ 1 dòng đầu mỗi nhóm\nSELECT DISTINCT ON (nhom) nhom, cot_khac\nFROM bang\nORDER BY nhom, tieu_chi DESC;',
        sections: [
          {
            heading: 'SELECT DISTINCT xử lý NULL thế nào?',
            text: 'Trong `SELECT DISTINCT`, PostgreSQL gom tất cả giá trị `NULL` lại thành **một nhóm duy nhất**. Ví dụ cột `segment` của `customers` có 2 dòng `NULL`, kết quả chỉ còn 1 dòng `NULL`.',
            example: {
              title: 'Liệt kê các phân khúc khách hàng khác nhau',
              desc: 'Sắp xếp để `NULL` nằm cuối cùng.',
              sql: `SELECT DISTINCT segment
FROM customers
ORDER BY segment NULLS LAST;`,
              output: {
                cols: ['segment'],
                rows: [['Enterprise'], ['Standard'], ['VIP'], [null]]
              }
            }
          },
          {
            heading: 'DISTINCT ON: đặc sản chỉ có ở PostgreSQL',
            text: 'Muốn lấy **đúng 1 nhân viên lương cao nhất mỗi phòng ban** mà chưa cần `Window Function`? Dùng `DISTINCT ON (dept_id)`.',
            example: {
              title: 'Nhân viên lương cao nhất từng phòng ban',
              desc: 'Cột trong `DISTINCT ON (...)` bắt buộc đứng đầu trong `ORDER BY`.',
              sql: `SELECT DISTINCT ON (dept_id)
  dept_id, full_name, salary
FROM employees
ORDER BY dept_id, salary DESC, emp_id;`,
              output: {
                cols: ['dept_id', 'full_name', 'salary'],
                rows: [
                  [1, 'Trần Đức Huy', '4500.00'],
                  [2, 'Nguyễn Quang Minh', '6000.00'],
                  [3, 'Lê Thu Trang', '4200.00'],
                  [4, 'Phan Thảo Vy', '2400.00']
                ]
              }
            },
            note: {
              kind: 'warn',
              title: 'Quy tắc bắt buộc của DISTINCT ON',
              text: 'Các biểu thức trong `DISTINCT ON (a, b)` phải khớp chính xác với những cột đầu tiên trong `ORDER BY a, b, ...`, nếu không PG sẽ báo lỗi cú pháp.'
            }
          }
        ],
        quiz: {
          prompt: 'Điền cú pháp đặc sản PostgreSQL để chỉ giữ 1 dòng đầu tiên cho mỗi `dept_id`:',
          code: 'SELECT ____ (dept_id) dept_id, full_name, salary FROM employees ORDER BY dept_id, salary DESC;',
          answer: 'DISTINCT ON',
          hint: 'Gồm 2 từ: loại trùng + ON.',
          explain: '`DISTINCT ON (dept_id)` giữ lại đúng dòng đầu tiên của mỗi `dept_id` theo thứ tự `ORDER BY`.'
        }
      },
      {
        id: 'pg-where',
        levelRef: 1,
        title: 'WHERE & Toán tử so sánh',
        lvl: 'Cơ bản',
        intro: '`WHERE` lọc từng dòng dữ liệu trước khi gom nhóm hoặc sắp xếp. Chỉ những dòng có điều kiện đúng (`TRUE`) mới được giữ lại.',
        syntax: 'SELECT cot_1, cot_2\nFROM ten_bang\nWHERE dieu_kien;',
        sections: [
          {
            heading: 'Các toán tử so sánh phổ biến',
            table: {
              headers: ['Toán tử', 'Ý nghĩa', 'Ví dụ'],
              rows: [
                ['=', 'Bằng nhau', "status = 'COMPLETED'"],
                ['<> hoặc !=', 'Khác nhau', "channel <> 'Web'"],
                ['<, <=', 'Nhỏ hơn, nhỏ hơn hoặc bằng', 'unit_price <= 120'],
                ['>, >=', 'Lớn hơn, lớn hơn hoặc bằng', 'salary >= 3000']
              ]
            },
            note: {
              kind: 'warn',
              title: 'Phân biệt dấu nháy đơn và nháy kép',
              text: 'Trong PostgreSQL, chuỗi chữ luôn dùng **nháy đơn** `\'Phụ kiện\'`. Nháy kép `"..."` dùng cho tên cột hoặc tên bảng!'
            }
          },
          {
            heading: 'Lọc sản phẩm theo danh mục và giá',
            example: {
              title: 'Phụ kiện có giá từ 80 trở lên',
              desc: 'Lọc đồng thời theo `category` và `unit_price`.',
              sql: `SELECT product_id, product_name, unit_price
FROM products
WHERE category = 'Phụ kiện' AND unit_price >= 80
ORDER BY product_id;`,
              output: {
                cols: ['product_id', 'product_name', 'unit_price'],
                rows: [
                  [105, 'Bàn phím cơ', '120.00'],
                  [109, 'Hub USB-C', '85.00']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Điền toán tử so sánh "khác nhau" chuẩn SQL:',
          code: "SELECT * FROM orders WHERE status ____ 'CANCELLED';",
          answer: ['<>', '!='],
          hint: 'Có thể dùng hai dấu ngoặc nhọn ngược nhau hoặc dấu chấm than bằng.',
          explain: 'Cả `<>` và `!=` đều hợp lệ trong PostgreSQL; `<>` là chuẩn ANSI SQL.'
        }
      },
      {
        id: 'pg-and-or-not',
        levelRef: 1,
        title: 'AND, OR, NOT & Độ ưu tiên dấu ngoặc',
        lvl: 'Cơ bản',
        intro: 'Dùng `AND`, `OR`, `NOT` để kết hợp nhiều điều kiện trong `WHERE`. Thứ tự ưu tiên luôn là `NOT` → `AND` → `OR`.',
        syntax: 'SELECT *\nFROM ten_bang\nWHERE dieu_kien_1 AND (dieu_kien_2 OR dieu_kien_3);',
        sections: [
          {
            heading: 'Vì sao dấu ngoặc () cực kỳ quan trọng?',
            text: [
              'Nếu bạn viết `is_test = 0 AND status = \'PENDING\' OR channel = \'Ads\'`, PostgreSQL hiểu là `(is_test = 0 AND status = \'PENDING\') OR channel = \'Ads\'`.',
              'Như vậy các đơn `Ads` là **đơn test** (`is_test = 1`) vẫn có thể lọt vào báo cáo! Luôn bọc ngoặc quanh cụm `OR`.'
            ],
            note: {
              kind: 'warn',
              title: 'Quy tắc vàng',
              text: 'Mỗi khi `WHERE` có cả `AND` lẫn `OR`, hãy luôn đặt dấu ngoặc `(...)` để làm rõ ý định, đừng trông chờ vào trí nhớ về độ ưu tiên.'
            }
          },
          {
            heading: 'Kết hợp AND và OR đúng cách',
            example: {
              title: 'Lọc đơn thật đang chờ xử lý hoặc đến từ Ads',
              desc: 'Loại trừ đơn test trước rồi mới xét `PENDING` hoặc `Ads`.',
              sql: `SELECT order_id, customer_id, status, channel
FROM orders
WHERE is_test = 0
  AND (status = 'PENDING' OR channel = 'Ads')
ORDER BY order_id;`,
              output: {
                cols: ['order_id', 'customer_id', 'status', 'channel'],
                rows: [
                  [1006, 5, 'COMPLETED', 'Ads'],
                  [1009, 7, 'COMPLETED', 'Ads'],
                  [1014, 10, 'PENDING', 'Partner'],
                  [1016, 5, 'CANCELLED', 'Ads'],
                  [1018, 4, 'PENDING', 'Web']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Trong 3 toán tử logic `AND`, `OR`, `NOT`, toán tử nào có độ ưu tiên THẤP nhất?',
          code: 'Thứ tự ưu tiên: NOT  >  AND  >  ____',
          answer: 'OR',
          hint: 'Toán tử nối hai nhánh lựa chọn.',
          explain: '`OR` có độ ưu tiên thấp nhất, vì vậy hãy bọc ngoặc quanh biểu thức `OR` khi đi cùng `AND`.'
        }
      },
      {
        id: 'pg-in',
        levelRef: 1,
        title: 'IN & NOT IN (Bẫy NULL!)',
        lvl: 'Cơ bản',
        intro: '`IN` kiểm tra một giá trị có nằm trong danh sách hay không — gọn gàng hơn nhiều so với chuỗi `OR`. Tuy nhiên `NOT IN` có một cái bẫy chết người với `NULL`.',
        syntax: 'SELECT * FROM customers\nWHERE city IN (\'TP.HCM\', \'Đà Nẵng\');',
        sections: [
          {
            heading: 'Dùng IN thay cho nhiều OR',
            example: {
              title: 'Khách hàng ở TP.HCM hoặc Đà Nẵng',
              desc: 'Dễ đọc và dễ mở rộng khi danh sách tăng lên.',
              sql: `SELECT customer_id, full_name, city
FROM customers
WHERE city IN ('TP.HCM', 'Đà Nẵng')
ORDER BY customer_id;`,
              output: {
                cols: ['customer_id', 'full_name', 'city'],
                rows: [
                  [1, 'Minh An', 'TP.HCM'],
                  [3, 'Quốc Huy', 'TP.HCM'],
                  [4, 'Ngọc Ánh', 'Đà Nẵng'],
                  [6, 'Khánh Linh', 'TP.HCM'],
                  [9, 'Phương Mai', 'TP.HCM']
                ]
              }
            }
          },
          {
            heading: 'Cẩn thận bẫy NOT IN khi có NULL!',
            text: [
              'Trong `orders`, đơn `1017` có `sales_emp_id = NULL`. Nếu bạn chạy `WHERE emp_id NOT IN (SELECT sales_emp_id FROM orders)`, kết quả sẽ trả về **0 dòng**!',
              'Lý do: `x NOT IN (4, 10, 12, NULL)` được hiểu là `x <> 4 AND x <> 10 AND x <> 12 AND x <> NULL`. Mà `x <> NULL` luôn là `UNKNOWN`, kéo cả phép `AND` thành không bao giờ `TRUE`.'
            ],
            note: {
              kind: 'warn',
              title: 'Cách né bẫy an toàn',
              text: 'Khi danh sách đến từ subquery, hãy luôn dùng `NOT EXISTS` (học ở Chương 6) hoặc thêm `WHERE col IS NOT NULL` bên trong subquery.'
            }
          }
        ],
        quiz: {
          prompt: 'Nếu cột `sales_emp_id` trong subquery có chứa `NULL`, toán tử nào trả về **0 dòng** dù thực tế có nhân viên chưa từng chốt đơn?',
          code: 'WHERE emp_id ____ (SELECT sales_emp_id FROM orders)',
          answer: 'NOT IN',
          hint: 'Phủ định của `IN`.',
          explain: '`NOT IN` bị phá hỏng khi danh sách chứa dù chỉ 1 giá trị `NULL`. Hãy đổi sang `NOT EXISTS`.'
        }
      },
      {
        id: 'pg-between',
        levelRef: 1,
        title: 'BETWEEN (Bao gồm cả 2 đầu)',
        lvl: 'Cơ bản',
        intro: '`BETWEEN a AND b` lọc các giá trị nằm trong đoạn từ `a` đến `b`, **bao gồm cả hai đầu mút** `a` và `b`.',
        syntax: 'SELECT * FROM orders\nWHERE order_date BETWEEN \'2026-02-01\' AND \'2026-02-14\';',
        sections: [
          {
            heading: 'Cách hoạt động của BETWEEN',
            bullets: [
              '**Số học:** `salary BETWEEN 2000 AND 4000` tương đương `salary >= 2000 AND salary <= 4000` (giá trị nhỏ đứng trước!).',
              '**Ngày (`DATE`):** Rất gọn và chính xác vì `DATE` không có phần giờ.',
              '**Ngày giờ (`TIMESTAMPTZ`):** Tránh `BETWEEN` vì dễ bỏ sót các bản ghi sau `00:00:00` của ngày cuối — hãy dùng `>= \'2026-02-01\' AND < \'2026-03-01\'`.'
            ],
            note: {
              kind: 'warn',
              title: 'Bẫy BETWEEN với TIMESTAMPTZ',
              text: 'Với cột có giờ như `updated_at`, viết `BETWEEN \'2026-02-01\' AND \'2026-02-28\'` sẽ bỏ sót các dòng lúc `2026-02-28 09:00:00`! Hãy dùng khoảng nửa mở `>=` và `<`.'
            }
          },
          {
            heading: 'Lọc đơn hàng theo khoảng ngày',
            text: 'Chú ý đơn ngày `2026-02-14` vẫn được giữ lại vì `BETWEEN` bao gồm cả hai đầu mút.',
            example: {
              title: 'Các đơn hàng thật nửa đầu tháng 2/2026',
              desc: 'Lọc `order_date` từ `2026-02-01` đến hết `2026-02-14`.',
              sql: `SELECT order_id, order_date, status, channel
FROM orders
WHERE is_test = 0
  AND order_date BETWEEN '2026-02-01' AND '2026-02-14'
ORDER BY order_date, order_id;`,
              output: {
                cols: ['order_id', 'order_date', 'status', 'channel'],
                rows: [
                  [1006, '2026-02-02', 'COMPLETED', 'Ads'],
                  [1007, '2026-02-03', 'COMPLETED', 'Direct'],
                  [1008, '2026-02-04', 'COMPLETED', 'Partner'],
                  [1009, '2026-02-10', 'COMPLETED', 'Ads'],
                  [1010, '2026-02-14', 'COMPLETED', 'Direct']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Hoàn thiện điều kiện lọc lương từ `2000` đến `4000` (lấy cả hai mức này):',
          code: 'WHERE salary ____ 2000 AND 4000;',
          answer: 'BETWEEN',
          hint: 'Từ khóa tiếng Anh nghĩa là "ở giữa".',
          explain: '`BETWEEN 2000 AND 4000` tương đương `salary >= 2000 AND salary <= 4000`.'
        }
      },
      {
        id: 'pg-like',
        levelRef: 1,
        title: 'LIKE, ILIKE & Ký tự đại diện',
        lvl: 'Cơ bản',
        intro: '`LIKE` tìm kiếm chuỗi theo mẫu có phân biệt hoa/thường. Riêng PostgreSQL có `ILIKE` để tìm kiếm không phân biệt hoa/thường rất tiện lợi.',
        syntax: '-- % khớp 0 hoặc nhiều ký tự\n-- _ khớp đúng 1 ký tự\nSELECT * FROM customers\nWHERE email ILIKE \'%gmail.com%\';',
        sections: [
          {
            heading: '2 ký tự đại diện (Wildcards)',
            table: {
              headers: ['Ký tự', 'Ý nghĩa', 'Ví dụ'],
              rows: [
                ['%', 'Khớp 0, 1 hoặc nhiều ký tự bất kỳ', "`'LAP-%'` khớp `'LAP-01'`, `'LAP-02'`"],
                ['_', 'Khớp đúng 1 ký tự bất kỳ', "`'ACC-0_'` khớp `'ACC-01'`, không khớp `'ACC-100'`"]
              ]
            }
          },
          {
            heading: 'So sánh LIKE vs ILIKE trên email bẩn',
            text: 'Khách hàng 1 (`Minh An`) có email là `\'  An.Nguyen@Gmail.COM \'`. Dùng `LIKE \'%gmail.com%\'` sẽ **bỏ sót** anh ấy, còn `ILIKE` thì bắt trúng cả 4 khách!',
            example: {
              title: 'Tìm tất cả khách dùng Gmail',
              desc: 'Dùng `ILIKE` để không bỏ lỡ chữ hoa `Gmail.COM`.',
              sql: `SELECT customer_id, full_name, email
FROM customers
WHERE email ILIKE '%gmail.com%'
ORDER BY customer_id;`,
              output: {
                cols: ['customer_id', 'full_name', 'email'],
                rows: [
                  [1, 'Minh An', '  An.Nguyen@Gmail.COM '],
                  [4, 'Ngọc Ánh', 'anh.pham@gmail.com'],
                  [7, 'Tuấn Anh', 'anh.bui@gmail.com'],
                  [8, 'Gia Bảo', 'bao.ngo@gmail.com']
                ]
              }
            },
            note: {
              kind: 'tip',
              title: 'Mẹo hiệu năng',
              text: 'Mẫu có `%` ở đầu (`\'%gmail%\'`) không dùng được B-tree index thông thường. Khi cần tìm kiếm nhanh trên bảng lớn, chuẩn hóa email bằng `LOWER(TRIM(email))` hoặc dùng index `pg_trgm`.'
            }
          }
        ],
        quiz: {
          prompt: 'Từ khóa nào trong PostgreSQL lọc chuỗi theo mẫu mà KHÔNG phân biệt chữ hoa/thường?',
          code: "SELECT * FROM customers WHERE email ____ '%gmail.com%';",
          answer: 'ILIKE',
          hint: 'Thêm chữ cái `I` (insensitive) vào trước `LIKE`.',
          explain: '`ILIKE` là phần mở rộng cực hữu ích của PostgreSQL cho so khớp mẫu không phân biệt hoa/thường.'
        }
      },
      {
        id: 'pg-null',
        levelRef: 1,
        title: 'IS NULL, IS NOT NULL & Logic 3 giá trị',
        lvl: 'Cơ bản',
        intro: '`NULL` nghĩa là **chưa rõ / thiếu dữ liệu**, không phải số `0` hay chuỗi rỗng `\'\'`. Vì thế bạn không thể so sánh `= NULL` hoặc `<> NULL`.',
        syntax: 'SELECT * FROM employees WHERE bonus IS NULL;\nSELECT * FROM employees WHERE bonus IS NOT NULL;',
        sections: [
          {
            heading: 'Logic 3 giá trị: TRUE, FALSE, UNKNOWN',
            text: [
              'Mọi phép so sánh bình thường (`=`, `<>`, `<`, `>`) với `NULL` đều trả về `UNKNOWN`, không phải `TRUE` hay `FALSE`.',
              'Mệnh đề `WHERE` chỉ giữ lại dòng cho kết quả `TRUE` — nên `WHERE bonus = NULL` luôn trả về **0 dòng**.'
            ],
            note: {
              kind: 'warn',
              title: 'Sai lầm số 1 của người mới',
              text: 'Luôn viết `IS NULL` hoặc `IS NOT NULL`. Tuyệt đối không viết `= NULL` hay `!= NULL`.'
            }
          },
          {
            heading: 'Tìm nhân viên chưa có tiền thưởng',
            example: {
              title: 'Lọc các nhân viên có bonus IS NULL',
              desc: 'Phát hiện 3 nhân viên chưa được ghi nhận tiền thưởng.',
              sql: `SELECT emp_id, full_name, title, bonus
FROM employees
WHERE bonus IS NULL
ORDER BY emp_id;`,
              output: {
                cols: ['emp_id', 'full_name', 'title', 'bonus'],
                rows: [
                  [5, 'Hoàng Minh Anh', 'Backend Dev', null],
                  [8, 'Bùi Tuấn Kiệt', 'Data Analyst', null],
                  [11, 'Phan Thảo Vy', 'HR Lead', null]
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Sửa lại câu lọc đúng để tìm khách hàng chưa điền thành phố (`city`):',
          code: 'SELECT * FROM customers WHERE city ____;',
          answer: 'IS NULL',
          hint: 'Không dùng dấu `=`.',
          explain: 'Phải dùng `IS NULL` để kiểm tra giá trị chưa xác định trong SQL.'
        }
      },
      {
        id: 'pg-order-by',
        levelRef: 1,
        title: 'ORDER BY & NULLS FIRST / LAST',
        lvl: 'Cơ bản',
        intro: '`ORDER BY` sắp xếp kết quả tăng dần (`ASC`, mặc định) hoặc giảm dần (`DESC`). Trong PostgreSQL, mặc định `DESC` sẽ đẩy `NULL` lên **đầu tiên**!',
        syntax: 'SELECT cot_1, cot_2\nFROM ten_bang\nORDER BY cot_1 DESC NULLS LAST, cot_2 ASC;',
        sections: [
          {
            heading: 'Mặc định vị trí NULL trong PostgreSQL',
            table: {
              headers: ['Hướng sắp xếp', 'Vị trí NULL mặc định ở PG', 'Cách đảo lại'],
              rows: [
                ['ASC (tăng dần)', 'Cuối cùng (`NULLS LAST`)', 'Thêm `NULLS FIRST`'],
                ['DESC (giảm dần)', 'Đầu tiên (`NULLS FIRST`)', 'Thêm `NULLS LAST`']
              ]
            },
            note: {
              kind: 'warn',
              title: 'Khác biệt với SQLite và MySQL',
              text: 'Ở SQLite/MySQL, `ORDER BY bonus DESC` xếp `NULL` ở cuối. Còn ở PostgreSQL, `NULL` nhảy lên **đầu bảng**! Làm bảng xếp hạng nhớ luôn thêm `NULLS LAST`.'
            }
          },
          {
            heading: 'Xếp hạng nhân viên theo tiền thưởng',
            example: {
              title: 'Top 6 nhân viên có tiền thưởng cao nhất',
              desc: 'Thêm `NULLS LAST` để 3 người thưởng `NULL` không chiếm đầu bảng.',
              sql: `SELECT emp_id, full_name, bonus
FROM employees
ORDER BY bonus DESC NULLS LAST, emp_id ASC
LIMIT 6;`,
              output: {
                cols: ['emp_id', 'full_name', 'bonus'],
                rows: [
                  [1, 'Nguyễn Quang Minh', '1500.00'],
                  [4, 'Phạm Hoàng Long', '1200.00'],
                  [2, 'Trần Đức Huy', '900.00'],
                  [3, 'Lê Thu Trang', '800.00'],
                  [10, 'Đỗ Gia Huy', '600.00'],
                  [7, 'Đặng Thu Hà', '500.00']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Điền cụm từ để đẩy các dòng `NULL` xuống cuối khi sắp xếp giảm dần trong PostgreSQL:',
          code: 'SELECT full_name, bonus FROM employees ORDER BY bonus DESC ____;',
          answer: 'NULLS LAST',
          hint: 'Gồm 2 từ: các giá trị NULL nằm cuối.',
          explain: 'Trong PostgreSQL, `ORDER BY ... DESC NULLS LAST` đảm bảo những người có thưởng thật xuất hiện trước.'
        }
      },
      {
        id: 'pg-limit',
        levelRef: 1,
        title: 'LIMIT, OFFSET & FETCH FIRST ... WITH TIES',
        lvl: 'Cơ bản',
        intro: '`LIMIT` giới hạn số dòng trả về, `OFFSET` bỏ qua N dòng đầu để phân trang. Đặc biệt, chuẩn SQL `FETCH FIRST ... WITH TIES` giúp bạn không cắt nhầm người đồng hạng!',
        syntax: '-- Phân trang kiểu phổ biến\nSELECT * FROM employees ORDER BY salary DESC LIMIT 3 OFFSET 3;\n\n-- Chuẩn SQL giữ cả người đồng hạng\nSELECT * FROM employees\nORDER BY salary DESC\nFETCH FIRST 6 ROWS WITH TIES;',
        sections: [
          {
            heading: 'Phân trang với LIMIT và OFFSET',
            table: {
              headers: ['Cú pháp', 'Ý nghĩa'],
              rows: [
                ['LIMIT 3', 'Chỉ lấy tối đa 3 dòng đầu tiên.'],
                ['LIMIT 3 OFFSET 3', 'Bỏ qua 3 dòng đầu, lấy 3 dòng tiếp theo (trang 2).'],
                ['FETCH FIRST 6 ROWS WITH TIES', 'Lấy 6 dòng đầu **kèm mọi dòng đồng hạng** với dòng thứ 6.']
              ]
            },
            note: {
              kind: 'tip',
              title: 'Luôn đi kèm ORDER BY',
              text: '`LIMIT` hay `FETCH FIRST` mà thiếu `ORDER BY` sẽ trả về thứ tự ngẫu nhiên. Ngoài ra `OFFSET` rất lớn sẽ chậm vì PG vẫn phải quét qua các dòng bị bỏ qua.'
            }
          },
          {
            heading: 'Không cắt nhầm người đồng hạng với WITH TIES',
            text: [
              'Trong `employees`, cả `Hoàng Minh Anh` (ID 5) và `Vũ Quốc Bảo` (ID 6) đều lương `2600.00`.',
              'Nếu viết `LIMIT 6`, `Vũ Quốc Bảo` bị cắt mất dù lương ngang `Hoàng Minh Anh`. `FETCH FIRST 6 ROWS WITH TIES` tự động lấy **cả 7 dòng**.'
            ],
            example: {
              title: 'Top 6 mức lương cao nhất (giữ người đồng hạng)',
              desc: 'Không thêm `emp_id` vào `ORDER BY`, vì `WITH TIES` so sánh mọi cột trong `ORDER BY`.',
              sql: `SELECT emp_id, full_name, salary
FROM employees
ORDER BY salary DESC
FETCH FIRST 6 ROWS WITH TIES;`,
              output: {
                cols: ['emp_id', 'full_name', 'salary'],
                rows: [
                  [1, 'Nguyễn Quang Minh', '6000.00'],
                  [2, 'Trần Đức Huy', '4500.00'],
                  [3, 'Lê Thu Trang', '4200.00'],
                  [4, 'Phạm Hoàng Long', '3800.00'],
                  [7, 'Đặng Thu Hà', '3000.00'],
                  [5, 'Hoàng Minh Anh', '2600.00'],
                  [6, 'Vũ Quốc Bảo', '2600.00']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Điền 2 từ khóa cuối để giữ lại tất cả các dòng đồng hạng ở vị trí thứ 6:',
          code: 'SELECT full_name, salary FROM employees ORDER BY salary DESC FETCH FIRST 6 ROWS ____;',
          answer: 'WITH TIES',
          hint: 'Tiếng Anh nghĩa là "kèm các trường hợp hòa/đồng hạng".',
          explain: '`WITH TIES` mở rộng kết quả vượt quá N dòng nếu các dòng kế tiếp bằng giá trị `ORDER BY` với dòng thứ N.'
        }
      }
    ]
  },

  /* =====================================================================
   * CHƯƠNG 3 · BIỂU THỨC, NULL & ĐIỀU KIỆN (5 bài)
   * ===================================================================== */
  {
    id: 'ch-03',
    name: 'Chương 3 · Biểu thức, NULL & Điều kiện',
    levelRef: 1,
    summary: 'Xử lý NULL gọn gàng với COALESCE/NULLIF/IS DISTINCT FROM, rẽ nhánh CASE WHEN và tránh bẫy chia nguyên.',
    lessons: [
      {
        id: 'pg-coalesce',
        levelRef: 1,
        title: 'COALESCE & NULLIF',
        lvl: 'Cơ bản',
        intro: '`COALESCE` trả về giá trị đầu tiên khác `NULL`. `NULLIF` biến một giá trị thành `NULL` khi hai vế bằng nhau — cặp bài trùng chống lỗi chia cho 0!',
        syntax: 'COALESCE(a, b, 0)         -- thay NULL bằng 0\na / NULLIF(b, 0)          -- nếu b = 0 thì trả NULL thay vì lỗi',
        sections: [
          {
            heading: 'Hai công cụ dọn NULL nhanh nhất',
            bullets: [
              '**Thay thế NULL:** `COALESCE(bonus, 0)` biến `NULL` thành `0` để cộng trừ không bị biến mất thành `NULL`.',
              '**Chặn chia 0:** Trong PG, `100 / 0` báo lỗi `division by zero` làm sập query. Viết `100 / NULLIF(mau_so, 0)` sẽ trả về `NULL` êm ái.'
            ],
            note: {
              kind: 'tip',
              title: 'Gộp nhiều phương án dự phòng',
              text: 'Bạn có thể truyền nhiều tham số: `COALESCE(so_dt_1, so_dt_2, \'Chưa có\')` — PostgreSQL sẽ lấy giá trị khác `NULL` đầu tiên từ trái sang.'
            }
          },
          {
            heading: 'Tính tỷ lệ thưởng trên lương an toàn',
            example: {
              title: 'Thay thưởng NULL bằng 0 và bảo vệ mẫu số',
              desc: 'Kết hợp `COALESCE(bonus, 0)` và `NULLIF(salary, 0)` cho 4 nhân viên tiêu biểu.',
              sql: `SELECT emp_id, full_name, salary,
  COALESCE(bonus, 0) AS bonus_thuc,
  ROUND((COALESCE(bonus, 0) * 100.0 / NULLIF(salary, 0))::numeric, 2) AS ty_le_thuong_pct
FROM employees
WHERE emp_id IN (4, 5, 8, 10)
ORDER BY emp_id;`,
              output: {
                cols: ['emp_id', 'full_name', 'salary', 'bonus_thuc', 'ty_le_thuong_pct'],
                rows: [
                  [4, 'Phạm Hoàng Long', '3800.00', '1200.00', '31.58'],
                  [5, 'Hoàng Minh Anh', '2600.00', '0.00', '0.00'],
                  [8, 'Bùi Tuấn Kiệt', '2200.00', '0.00', '0.00'],
                  [10, 'Đỗ Gia Huy', '2000.00', '600.00', '30.00']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Điền tên hàm để tránh lỗi chia cho 0 khi cột `mau_so` bằng 0:',
          code: 'SELECT doanh_thu / ____(mau_so, 0) FROM bao_cao;',
          answer: 'NULLIF',
          hint: 'Trả về NULL nếu hai đối số bằng nhau.',
          explain: '`NULLIF(mau_so, 0)` trả về `NULL` khi `mau_so = 0`, khiến phép chia cho `NULL` thay vì crash.'
        }
      },
      {
        id: 'pg-distinct-from',
        levelRef: 1,
        title: 'IS DISTINCT FROM (So sánh NULL an toàn)',
        lvl: 'Cơ bản',
        intro: 'Khi so sánh hai cột có thể chứa `NULL`, `<>` làm rớt mất các dòng `NULL`. `IS DISTINCT FROM` coi `NULL` như một giá trị bình thường để so sánh chính xác.',
        syntax: 'cot_a IS DISTINCT FROM cot_b      -- giống <> nhưng an toàn với NULL\ncot_a IS NOT DISTINCT FROM cot_b  -- giống =  nhưng NULL = NULL là TRUE',
        sections: [
          {
            heading: 'So sánh <> vs IS DISTINCT FROM',
            table: {
              headers: ['Biểu thức', 'Kết quả khi a = NULL, b = 0', 'Kết quả khi a = NULL, b = NULL'],
              rows: [
                ['a <> b', 'UNKNOWN (bị lọc mất!)', 'UNKNOWN'],
                ['a IS DISTINCT FROM b', 'TRUE (giữ lại!)', 'FALSE'],
                ['a IS NOT DISTINCT FROM b', 'FALSE', 'TRUE (bằng nhau!)']
              ]
            },
            note: {
              kind: 'info',
              title: 'Cực kỳ hữu ích trong ETL / CDC',
              text: 'Khi so sánh dữ liệu cũ và mới để phát hiện khách hàng đổi `segment` (từ `NULL` sang `\'VIP\'`), `IS DISTINCT FROM` không bao giờ bỏ sót dòng đổi từ `NULL`.'
            }
          },
          {
            heading: 'Lọc đơn có mức giảm khác 0 (giữ cả NULL)',
            text: 'Trong 17 đơn thật (`is_test = 0`), có 4 đơn `discount_pct = 0`, 8 đơn `> 0` và 5 đơn `NULL`. Dùng `discount_pct <> 0` chỉ ra 8 dòng; `IS DISTINCT FROM 0` ra đủ 13 dòng!',
            example: {
              title: 'Xem 8 đơn đầu có discount_pct khác 0 (kể cả NULL)',
              desc: 'So sánh trực tiếp hành vi của `IS DISTINCT FROM 0`.',
              sql: `SELECT order_id, coupon_code, discount_pct
FROM orders
WHERE is_test = 0
  AND discount_pct IS DISTINCT FROM 0
ORDER BY order_id
LIMIT 8;`,
              output: {
                cols: ['order_id', 'coupon_code', 'discount_pct'],
                rows: [
                  [1001, 'VIP10', '10.00'],
                  [1002, null, null],
                  [1003, 'SALE5', '5.00'],
                  [1004, null, null],
                  [1006, 'NEW10', '10.00'],
                  [1007, 'VIP15', '15.00'],
                  [1008, null, null],
                  [1010, 'VIP10', '10.00']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Điền toán tử chuẩn SQL coi `NULL` bằng `NULL` là `TRUE` khi so sánh hai cột:',
          code: 'WHERE old_seg ____ new_seg',
          answer: 'IS NOT DISTINCT FROM',
          hint: 'Phủ định của `IS DISTINCT FROM`.',
          explain: '`IS NOT DISTINCT FROM` trả về `TRUE` khi hai giá trị bằng nhau hoặc cùng là `NULL`.'
        }
      },
      {
        id: 'pg-case',
        levelRef: 1,
        title: 'CASE WHEN (Rẽ nhánh điều kiện)',
        lvl: 'Cơ bản',
        intro: '`CASE WHEN` hoạt động giống `if / else if / else` ngay bên trong SQL: phân loại nhãn, gắn cờ, hoặc tính tổng có điều kiện.',
        syntax: 'CASE\n  WHEN dieu_kien_1 THEN ket_qua_1\n  WHEN dieu_kien_2 THEN ket_qua_2\n  ELSE ket_qua_mac_dinh\nEND',
        sections: [
          {
            heading: 'Lưu ý thứ tự kiểm tra',
            bullets: [
              'PostgreSQL kiểm tra từ trên xuống và **dừng ngay ở `WHEN` đầu tiên đúng**.',
              'Nếu không có nhánh `ELSE` và không `WHEN` nào đúng, kết quả mặc định là `NULL`.',
              'Mọi nhánh `THEN` và `ELSE` phải có cùng nhóm kiểu dữ liệu (không trộn chữ với số).'
            ],
            note: {
              kind: 'tip',
              title: 'Gắn cờ nhanh 1 / 0',
              text: 'Bạn có thể dùng `SUM(CASE WHEN status = \'COMPLETED\' THEN 1 ELSE 0 END)` để đếm có điều kiện (ở Chương 4 PG có `FILTER` còn gọn hơn!).'
            }
          },
          {
            heading: 'Phân bậc lương nhân viên',
            example: {
              title: 'Gắn nhãn bậc lương cho 6 nhân viên active cao nhất',
              desc: 'Chia thành `Cao cấp` (>= 4000), `Trung bình` (>= 2500), và `Khởi điểm`.',
              sql: `SELECT emp_id, full_name, salary,
  CASE
    WHEN salary >= 4000 THEN 'Cao cấp'
    WHEN salary >= 2500 THEN 'Trung bình'
    ELSE 'Khởi điểm'
  END AS bac_luong
FROM employees
WHERE is_active = 1
ORDER BY salary DESC, emp_id ASC
LIMIT 6;`,
              output: {
                cols: ['emp_id', 'full_name', 'salary', 'bac_luong'],
                rows: [
                  [1, 'Nguyễn Quang Minh', '6000.00', 'Cao cấp'],
                  [2, 'Trần Đức Huy', '4500.00', 'Cao cấp'],
                  [3, 'Lê Thu Trang', '4200.00', 'Cao cấp'],
                  [4, 'Phạm Hoàng Long', '3800.00', 'Trung bình'],
                  [7, 'Đặng Thu Hà', '3000.00', 'Trung bình'],
                  [5, 'Hoàng Minh Anh', '2600.00', 'Trung bình']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Điền từ khóa kết thúc biểu thức `CASE WHEN ... THEN ... ELSE ...`:',
          code: "CASE WHEN salary >= 4000 THEN 'Cao' ELSE 'Khác' ____ AS bac",
          answer: 'END',
          hint: 'Luôn đóng lại mỗi khối `CASE`.',
          explain: 'Mọi biểu thức `CASE` bắt buộc kết thúc bằng từ khóa `END`.'
        }
      },
      {
        id: 'pg-math-cast',
        levelRef: 1,
        title: 'Toán số học, chia nguyên 5 / 2 & Ép kiểu ::',
        lvl: 'Cơ bản',
        intro: 'Trong PostgreSQL, chia hai số nguyên luôn trả về **số nguyên bị cắt phần lẻ** (`5 / 2 = 2`!). Dùng `::numeric` hoặc `2.0` để lấy số thập phân đúng.',
        syntax: 'SELECT 5 / 2;            -- kết quả: 2 (CẮT PHẦN LẺ!)\nSELECT 5 / 2.0;          -- kết quả: 2.5\nSELECT 5::numeric / 2;   -- kết quả: 2.5',
        sections: [
          {
            heading: 'Toán tử số học & cú pháp ép kiểu ::',
            table: {
              headers: ['Cú pháp', 'Kết quả / Ý nghĩa'],
              rows: [
                ['+, -, *, /', 'Cộng, trừ, nhân, chia (cẩn thận chia nguyên!)'],
                ['%', 'Chia lấy dư (`7 % 3 = 1`)'],
                ["'123'::int", 'Ép chuỗi thành số nguyên kiểu PG ngắn gọn'],
                ['val::numeric', 'Bắt buộc ép sang `numeric` trước `ROUND(x, 2)` trên số thực float']
              ]
            },
            note: {
              kind: 'warn',
              title: 'Bẫy ROUND() trên DOUBLE PRECISION',
              text: 'Trong PG, `ROUND(double_val, 2)` báo lỗi **function round(double precision, integer) does not exist**. Luôn ép `ROUND((bieu_thuc)::numeric, 2)`!'
            }
          },
          {
            heading: 'Tính biên lợi nhuận sản phẩm',
            example: {
              title: 'Lãi gộp và biên lợi nhuận (%)',
              desc: 'Nhân `100.0`, bảo vệ mẫu số bằng `NULLIF` và ép `::numeric` trước khi `ROUND`.',
              sql: `SELECT product_name, unit_price, cost,
  (unit_price - cost) AS lai_gop,
  ROUND(((unit_price - cost) * 100.0 / NULLIF(unit_price, 0))::numeric, 2) AS bien_lai_pct
FROM products
WHERE product_id IN (101, 105, 108)
ORDER BY product_id;`,
              output: {
                cols: ['product_name', 'unit_price', 'cost', 'lai_gop', 'bien_lai_pct'],
                rows: [
                  ['Laptop Pro 14', '2400.00', '1800.00', '600.00', '25.00'],
                  ['Bàn phím cơ', '120.00', '65.00', '55.00', '45.83'],
                  ['Gói BI Pro', '500.00', '50.00', '450.00', '90.00']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Trong PostgreSQL, câu lệnh `SELECT 5 / 2;` trả về giá trị bao nhiêu?',
          code: 'SELECT 5 / 2;  -- => ____',
          answer: '2',
          hint: 'Cả 5 và 2 đều là số nguyên `INT`.',
          explain: 'Phép chia giữa hai số nguyên trong PG sẽ cắt bỏ phần thập phân (`5 / 2 = 2`). Hãy dùng `5.0 / 2` hoặc `5::numeric / 2`.'
        }
      },
      {
        id: 'pg-greatest-least',
        levelRef: 1,
        title: 'GREATEST, LEAST & CAST()',
        lvl: 'Cơ bản',
        intro: '`GREATEST` và `LEAST` tìm giá trị lớn nhất / nhỏ nhất **giữa nhiều cột trên cùng một dòng**. `CAST(x AS type)` là cách ép kiểu chuẩn ANSI SQL tương đương `x::type`.',
        syntax: 'SELECT GREATEST(a, b, 300), LEAST(x, 3500);\nSELECT CAST(\'2026-01-05\' AS DATE);',
        sections: [
          {
            heading: 'Khác gì MAX() / MIN()?',
            bullets: [
              '**`MAX()` / `MIN()`:** Chạy theo **chiều dọc** (nhiều dòng gom thành 1 giá trị).',
              '**`GREATEST()` / `LEAST()`:** Chạy theo **chiều ngang** (nhiều giá trị trên cùng 1 dòng) và tự **bỏ qua `NULL`** trong PostgreSQL!',
              '**`CAST(x AS type)` vs `x::type`:** Làm y hệt nhau; `CAST()` chạy được trên cả MySQL/DuckDB/SQLite, còn `::` ngắn gọn đặc trưng PostgreSQL.'
            ],
            note: {
              kind: 'info',
              title: 'Ghi nhớ nhanh về NULL',
              text: 'Trong PostgreSQL, `GREATEST(NULL, 300)` trả về `300` (khác MySQL trả `NULL`). Dù vậy, viết rõ `COALESCE(bonus, 0)` vẫn giúp code dễ hiểu hơn trên mọi DB.'
            }
          },
          {
            heading: 'Áp sàn thưởng & trần lương',
            example: {
              title: 'Thưởng tối thiểu 300 và giới hạn lương hiển thị ở mức 3500',
              desc: 'Dùng `GREATEST` làm mức sàn và `LEAST` làm mức trần.',
              sql: `SELECT emp_id, full_name, salary,
  GREATEST(COALESCE(bonus, 0), 300) AS thuong_thuc,
  LEAST(salary, 3500) AS luong_tran_3500
FROM employees
WHERE emp_id IN (1, 5, 6, 9)
ORDER BY emp_id;`,
              output: {
                cols: ['emp_id', 'full_name', 'salary', 'thuong_thuc', 'luong_tran_3500'],
                rows: [
                  [1, 'Nguyễn Quang Minh', '6000.00', '1500.00', '3500.00'],
                  [5, 'Hoàng Minh Anh', '2600.00', '300.00', '2600.00'],
                  [6, 'Vũ Quốc Bảo', '2600.00', '400.00', '2600.00'],
                  [9, 'Ngô Ngọc Lan', '1500.00', '300.00', '1500.00']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Điền hàm lấy giá trị **nhỏ hơn** giữa `salary` và mức trần `3500` trên cùng một dòng:',
          code: 'SELECT ____(salary, 3500) AS luong_tran FROM employees;',
          answer: 'LEAST',
          hint: 'Không dùng `MIN`, đó là hàm tổng hợp theo cột.',
          explain: '`LEAST(a, b)` chọn giá trị nhỏ nhất theo chiều ngang trên cùng một dòng.'
        }
      }
    ]
  },

  /* =====================================================================
   * CHƯƠNG 4 · HÀM TỔNG HỢP & NHÓM DỮ LIỆU (6 bài)
   * ===================================================================== */
  {
    id: 'ch-04',
    name: 'Chương 4 · Hàm tổng hợp & Nhóm dữ liệu',
    levelRef: 1,
    summary: 'Đếm, tính tổng/trung bình không bị lừa bởi NULL, gom nhóm GROUP BY/HAVING và xoay bảng ngang bằng FILTER.',
    lessons: [
      {
        id: 'pg-count',
        levelRef: 1,
        title: 'COUNT(*), COUNT(col) & COUNT(DISTINCT)',
        lvl: 'Cơ bản',
        intro: 'Ba cách viết `COUNT` cho ba con số hoàn toàn khác nhau — đặc biệt khi dữ liệu có `NULL` hoặc giá trị lặp lại.',
        syntax: 'SELECT\n  COUNT(*) AS tong_dong,\n  COUNT(bonus) AS dong_co_bonus,\n  COUNT(DISTINCT dept_id) AS so_phong\nFROM employees;',
        sections: [
          {
            heading: 'Phân biệt nhanh 3 biến thể COUNT',
            table: {
              headers: ['Cú pháp', 'Đếm gì?'],
              rows: [
                ['COUNT(*)', 'Đếm **mọi dòng**, kể cả dòng chứa toàn `NULL`.'],
                ['COUNT(col)', 'Chỉ đếm các dòng có `col IS NOT NULL`.'],
                ['COUNT(DISTINCT col)', 'Đếm số giá trị **khác nhau** và khác `NULL`.']
              ]
            },
            note: {
              kind: 'tip',
              title: 'Mẹo kiểm tra dữ liệu thiếu',
              text: 'Chênh lệch `COUNT(*) - COUNT(email)` cho bạn biết ngay có bao nhiêu bản ghi đang bị thiếu `email`!'
            }
          },
          {
            heading: 'So sánh 3 biến thể trên bảng employees',
            example: {
              title: 'Tổng nhân viên vs có thưởng vs có email vs số phòng ban',
              desc: '3 nhân viên có `bonus NULL`, 1 nhân viên có `email NULL`.',
              sql: `SELECT
  COUNT(*) AS tong_dong,
  COUNT(bonus) AS co_thuong,
  COUNT(email) AS co_email,
  COUNT(DISTINCT dept_id) AS so_phong_ban
FROM employees;`,
              output: {
                cols: ['tong_dong', 'co_thuong', 'co_email', 'so_phong_ban'],
                rows: [[12, 9, 11, 4]]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Viết biểu thức đếm số phòng ban **khác nhau** trong bảng `employees`:',
          code: 'SELECT COUNT(____ dept_id) FROM employees;',
          answer: 'DISTINCT',
          hint: 'Từ khóa loại giá trị trùng lặp.',
          explain: '`COUNT(DISTINCT dept_id)` trả về `4` thay vì `12`.'
        }
      },
      {
        id: 'pg-sum-avg',
        levelRef: 1,
        title: 'SUM, AVG, MIN, MAX & ROUND',
        lvl: 'Cơ bản',
        intro: 'Các hàm tổng hợp tính toán trên nhiều dòng cùng lúc và tự động **bỏ qua `NULL`**. Nhớ ép `::numeric` trước khi dùng `ROUND(..., 2)`.',
        syntax: 'SELECT\n  SUM(salary) AS tong,\n  ROUND(AVG(salary)::numeric, 2) AS tb,\n  MIN(salary) AS thap_nhat,\n  MAX(salary) AS cao_nhat\nFROM employees;',
        sections: [
          {
            heading: 'Cảnh báo ngầm của AVG()',
            text: [
              'Vì `AVG(bonus)` bỏ qua các dòng `NULL`, nó chia cho **9** (số người có thưởng), không phải **12** (tổng nhân viên).',
              'Nếu bạn muốn tính mức thưởng trung bình trên toàn bộ công ty (coi người không có thưởng là 0), hãy viết `AVG(COALESCE(bonus, 0))`.'
            ],
            note: {
              kind: 'warn',
              title: 'Đừng quên ép kiểu khi làm tròn',
              text: 'Trong PostgreSQL, luôn viết `ROUND(AVG(x)::numeric, 2)` để đảm bảo chạy ổn định dù cột `x` là `NUMERIC`, `INT` hay `DOUBLE PRECISION`.'
            }
          },
          {
            heading: 'Thống kê quỹ lương nhân viên active',
            example: {
              title: 'Tổng, trung bình, thấp nhất và cao nhất',
              desc: 'Tính trên 11 nhân viên đang làm việc (`is_active = 1`).',
              sql: `SELECT
  SUM(salary) AS tong_luong,
  ROUND(AVG(salary)::numeric, 2) AS luong_tb,
  MIN(salary) AS thap_nhat,
  MAX(salary) AS cao_nhat
FROM employees
WHERE is_active = 1;`,
              output: {
                cols: ['tong_luong', 'luong_tb', 'thap_nhat', 'cao_nhat'],
                rows: [['34800.00', '3163.64', '1500.00', '6000.00']]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Điền phép ép kiểu kiểu PostgreSQL trước khi gọi `ROUND(..., 2)` cho giá trị trung bình:',
          code: 'SELECT ROUND(AVG(salary)____, 2) FROM employees;',
          answer: '::numeric',
          hint: 'Gồm hai dấu hai chấm và tên kiểu số thập phân chính xác.',
          explain: 'Ép `::numeric` đảm bảo hàm `ROUND(numeric, int)` luôn tồn tại trong PostgreSQL.'
        }
      },
      {
        id: 'pg-group-by',
        levelRef: 1,
        title: 'GROUP BY (Quy tắc gom nhóm)',
        lvl: 'Cơ bản',
        intro: '`GROUP BY` gom các dòng có cùng giá trị vào một nhóm để tính `COUNT`, `SUM`, `AVG` riêng cho từng nhóm đó.',
        syntax: 'SELECT dept_id, COUNT(*) AS so_nv, SUM(salary) AS tong_luong\nFROM employees\nWHERE is_active = 1\nGROUP BY dept_id\nORDER BY dept_id;',
        sections: [
          {
            heading: 'Quy tắc vàng của GROUP BY',
            bullets: [
              'Mọi cột xuất hiện trong `SELECT` mà **không nằm trong hàm tổng hợp** (`SUM`, `COUNT`...) đều **bắt buộc** phải có mặt trong `GROUP BY`.',
              'Nếu không có, PostgreSQL sẽ báo lỗi `must appear in the GROUP BY clause`.',
              'PostgreSQL gom tất cả giá trị `NULL` của cột nhóm lại thành 1 nhóm riêng.'
            ],
            note: {
              kind: 'info',
              title: 'Gom theo nhiều cột',
              text: 'Bạn có thể gom theo `GROUP BY status, channel` để xem số lượng theo từng cặp trạng thái × kênh bán.'
            }
          },
          {
            heading: 'Quỹ lương active theo phòng ban',
            example: {
              title: 'Số nhân viên và tổng lương từng phòng ban',
              desc: 'Phòng 5 chưa có nhân viên nên chưa xuất hiện khi chỉ đọc bảng `employees`.',
              sql: `SELECT dept_id,
  COUNT(*) AS so_nv,
  SUM(salary) AS tong_luong
FROM employees
WHERE is_active = 1
GROUP BY dept_id
ORDER BY dept_id;`,
              output: {
                cols: ['dept_id', 'so_nv', 'tong_luong'],
                rows: [
                  [1, 3, '9700.00'],
                  [2, 3, '11800.00'],
                  [3, 4, '10900.00'],
                  [4, 1, '2400.00']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Nếu bạn viết `SELECT dept_id, title, COUNT(*) FROM employees GROUP BY ____;`, cần điền gì để không lỗi?',
          code: 'GROUP BY ____;',
          answer: 'dept_id, title',
          hint: 'Mọi cột không nằm trong hàm tổng hợp.',
          explain: 'Cả `dept_id` và `title` đều không nằm trong `COUNT(*)`, nên cả hai phải được liệt kê trong `GROUP BY`.'
        }
      },
      {
        id: 'pg-having',
        levelRef: 1,
        title: 'HAVING (Khác gì WHERE?)',
        lvl: 'Cơ bản',
        intro: '`WHERE` lọc **từng dòng** trước khi gom nhóm; `HAVING` lọc **từng nhóm** sau khi đã `GROUP BY` và tính hàm tổng hợp.',
        syntax: 'SELECT customer_id, COUNT(*) AS so_don\nFROM orders\nWHERE is_test = 0\nGROUP BY customer_id\nHAVING COUNT(*) >= 2;',
        sections: [
          {
            heading: 'So sánh nhanh WHERE vs HAVING',
            table: {
              headers: ['Tiêu chí', 'WHERE', 'HAVING'],
              rows: [
                ['Lọc ở đâu?', 'Từng dòng dữ liệu gốc', 'Từng nhóm sau `GROUP BY`'],
                ['Dùng được `SUM`/`COUNT`?', 'KHÔNG (sẽ báo lỗi)', 'CÓ'],
                ['Thời điểm chạy', 'Trước `GROUP BY` (nhanh hơn!)', 'Sau `GROUP BY`']
              ]
            },
            note: {
              kind: 'tip',
              title: 'Tối ưu tốc độ',
              text: 'Điều kiện lọc dòng thường như `is_test = 0` luôn đặt ở `WHERE` để giảm số dòng phải gom nhóm, chỉ để điều kiện tổng hợp (`COUNT(*) >= 2`) ở `HAVING`.'
            }
          },
          {
            heading: 'Tìm khách đặt nhiều đơn thật',
            example: {
              title: 'Khách hàng có từ 2 đơn thật trở lên',
              desc: 'Lọc `is_test = 0` ở `WHERE`, rồi lọc `COUNT(*) >= 2` ở `HAVING`.',
              sql: `SELECT customer_id, COUNT(*) AS so_don
FROM orders
WHERE is_test = 0
GROUP BY customer_id
HAVING COUNT(*) >= 2
ORDER BY so_don DESC, customer_id ASC;`,
              output: {
                cols: ['customer_id', 'so_don'],
                rows: [
                  [1, 3], [2, 3], [6, 3],
                  [3, 2], [4, 2], [5, 2]
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Điền mệnh đề đúng để chỉ giữ các phòng ban có lương trung bình trên 3000:',
          code: 'SELECT dept_id, AVG(salary) FROM employees GROUP BY dept_id ____ AVG(salary) > 3000;',
          answer: 'HAVING',
          hint: 'Không thể dùng `WHERE` với `AVG()`.',
          explain: 'Mọi điều kiện dựa trên kết quả hàm tổng hợp phải đặt trong `HAVING`.'
        }
      },
      {
        id: 'pg-filter',
        levelRef: 1,
        title: 'FILTER (WHERE ...) — Pivot ngang kiểu PG',
        lvl: 'Trung cấp',
        intro: 'PostgreSQL cho phép gắn `FILTER (WHERE ...)` ngay sau hàm tổng hợp để xoay dữ liệu thành nhiều cột báo cáo — ngắn và sạch hơn `SUM(CASE WHEN ...)` rất nhiều!',
        syntax: 'COUNT(*) FILTER (WHERE status = \'COMPLETED\') AS completed',
        sections: [
          {
            heading: 'Vì sao dân Data thích FILTER?',
            bullets: [
              'Đọc tự nhiên như câu tiếng Anh: "đếm các dòng lọc theo trạng thái COMPLETED".',
              'Dùng được với mọi hàm tổng hợp: `COUNT`, `SUM`, `AVG`, `STRING_AGG`, `ARRAY_AGG`.',
              'Nhớ: `COUNT(*) FILTER (...)` trả `0` khi không có dòng khớp (rất đẹp cho bảng báo cáo!), còn `SUM(...) FILTER (...)` trả `NULL` nếu không gói `COALESCE`.'
            ],
            note: {
              kind: 'info',
              title: 'Đặc sản chuẩn SQL trong PostgreSQL',
              text: '`FILTER (WHERE ...)` thuộc chuẩn SQL:2003 nhưng không có trên MySQL — là một trong những tính năng được yêu thích nhất của PostgreSQL.'
            }
          },
          {
            heading: 'Pivot đơn hàng theo kênh bán',
            example: {
              title: 'Thống kê số đơn theo trạng thái cho mỗi kênh',
              desc: 'Từ 1 bảng dọc `orders`, xoay thành 4 cột `tong_don`, `completed`, `pending`, `cancelled`.',
              sql: `SELECT channel,
  COUNT(*) AS tong_don,
  COUNT(*) FILTER (WHERE status = 'COMPLETED') AS completed,
  COUNT(*) FILTER (WHERE status = 'PENDING') AS pending,
  COUNT(*) FILTER (WHERE status = 'CANCELLED') AS cancelled
FROM orders
WHERE is_test = 0
GROUP BY channel
ORDER BY tong_don DESC, channel ASC;`,
              output: {
                cols: ['channel', 'tong_don', 'completed', 'pending', 'cancelled'],
                rows: [
                  ['Direct', 6, 6, 0, 0],
                  ['Web', 5, 2, 1, 2],
                  ['Ads', 3, 2, 0, 1],
                  ['Partner', 3, 2, 1, 0]
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Điền từ khóa gắn điều kiện lọc trực tiếp vào sau `COUNT(*)` trong PostgreSQL:',
          code: "SELECT COUNT(*) ____ (WHERE status = 'COMPLETED') FROM orders;",
          answer: 'FILTER',
          hint: 'Tiếng Anh nghĩa là "lọc".',
          explain: 'Cú pháp `COUNT(*) FILTER (WHERE ...)` giúp tạo báo cáo pivot ngang cực gọn trong PostgreSQL.'
        }
      },
      {
        id: 'pg-string-agg',
        levelRef: 1,
        title: 'STRING_AGG, BOOL_AND & BOOL_OR',
        lvl: 'Trung cấp',
        intro: 'Ngoài đếm và cộng số, PostgreSQL còn có `STRING_AGG` để nối chuỗi trong nhóm và `BOOL_AND` / `BOOL_OR` để kiểm tra điều kiện logic toàn nhóm.',
        syntax: 'SELECT dept_id,\n  STRING_AGG(full_name, \', \' ORDER BY emp_id) AS nhan_su,\n  BOOL_AND(is_active = 1) AS tat_ca_active,\n  BOOL_OR(bonus IS NULL) AS co_nguoi_ko_thuong\nFROM employees\nGROUP BY dept_id;',
        sections: [
          {
            heading: 'Ý nghĩa 3 hàm tổng hợp hữu ích',
            table: {
              headers: ['Hàm', 'Kết quả trả về'],
              rows: [
                ["STRING_AGG(col, ', ')", 'Nối mọi giá trị khác `NULL` thành 1 chuỗi (có thể kèm `ORDER BY`).'],
                ['BOOL_AND(điều_kiện)', 'Trả `true` chỉ khi **MỌI** dòng trong nhóm đều đúng.'],
                ['BOOL_OR(điều_kiện)', 'Trả `true` nếu có **ÍT NHẤT 1** dòng trong nhóm đúng.']
              ]
            },
            note: {
              kind: 'tip',
              title: 'Luôn thêm ORDER BY trong STRING_AGG',
              text: 'Viết `STRING_AGG(full_name, \', \' ORDER BY emp_id)` đảm bảo thứ tự tên luôn ổn định mỗi lần chạy query.'
            }
          },
          {
            heading: 'Tóm tắt nhân sự từng phòng ban trên 1 dòng',
            example: {
              title: 'Danh sách tên & kiểm tra cờ logic từng phòng',
              desc: 'Nhìn nhanh phòng 2 có nhân viên nghỉ việc (`tat_ca_active = false`) và đủ thưởng.',
              sql: `SELECT dept_id,
  STRING_AGG(full_name, ', ' ORDER BY emp_id) AS nhan_su,
  BOOL_AND(is_active = 1) AS tat_ca_active,
  BOOL_OR(bonus IS NULL) AS co_nguoi_ko_thuong
FROM employees
GROUP BY dept_id
ORDER BY dept_id;`,
              output: {
                cols: ['dept_id', 'nhan_su', 'tat_ca_active', 'co_nguoi_ko_thuong'],
                rows: [
                  [1, 'Trần Đức Huy, Hoàng Minh Anh, Vũ Quốc Bảo', 'true', 'true'],
                  [2, 'Nguyễn Quang Minh, Phạm Hoàng Long, Đỗ Gia Huy, Lý Quốc Đức', 'false', 'false'],
                  [3, 'Lê Thu Trang, Đặng Thu Hà, Bùi Tuấn Kiệt, Ngô Ngọc Lan', 'true', 'true'],
                  [4, 'Phan Thảo Vy', 'true', 'true']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Điền tên hàm PostgreSQL trả về `true` nếu có **ít nhất một** dòng trong nhóm thỏa điều kiện:',
          code: 'SELECT dept_id, ____(bonus IS NULL) FROM employees GROUP BY dept_id;',
          answer: 'BOOL_OR',
          hint: 'Kết hợp giữa kiểu boolean và phép `OR`.',
          explain: '`BOOL_OR` đúng khi tối thiểu 1 dòng đúng; còn `BOOL_AND` đòi hỏi tất cả các dòng đều đúng.'
        }
      }
    ]
  },

  /* =====================================================================
   * CHƯƠNG 5 · JOIN & QUAN HỆ BẢNG (6 bài)
   * ===================================================================== */
  {
    id: 'ch-05',
    name: 'Chương 5 · JOIN & Quan hệ bảng',
    levelRef: 2,
    summary: 'Hiểu PK/FK, ghép nhiều bảng với INNER/LEFT/RIGHT/FULL/CROSS/SELF JOIN và tránh bẫy nhân bản dòng.',
    lessons: [
      {
        id: 'pg-pk-fk',
        levelRef: 2,
        title: 'Khóa PK / FK & Quan hệ 1-1, 1-N, N-N',
        lvl: 'Cơ bản',
        intro: 'Để ghép nhiều bảng mà không bị sai số liệu, trước tiên bạn cần biết mỗi dòng trong bảng đại diện cho gì (grain) và hai bảng liên kết bằng khóa nào.',
        syntax: 'CREATE TABLE orders (\n  order_id INT PRIMARY KEY,                        -- PK\n  customer_id INT REFERENCES customers(customer_id) -- FK\n);',
        sections: [
          {
            heading: 'PK, FK và 3 kiểu quan hệ bảng',
            table: {
              headers: ['Khái niệm', 'Ý nghĩa ngắn gọn', 'Ví dụ trong pg_roadmap'],
              rows: [
                ['Primary Key (PK)', 'Định danh duy nhất từng dòng, không `NULL`, không trùng.', '`orders.order_id`'],
                ['Foreign Key (FK)', 'Trỏ về PK của bảng khác để đảm bảo toàn vẹn.', '`orders.customer_id` → `customers`'],
                ['Quan hệ 1-1', '1 dòng bảng A ứng với tối đa 1 dòng bảng B.', 'Hồ sơ cơ bản ↔ hồ sơ bảo mật'],
                ['Quan hệ 1-N', '1 dòng bên A có nhiều dòng bên B.', '1 `customer` → nhiều `orders`'],
                ['Quan hệ N-N', 'Nhiều A nối nhiều B qua **bảng trung gian**.', '`orders` ↔ `order_items` ↔ `products`']
              ]
            },
            note: {
              kind: 'tip',
              title: 'Luôn hỏi grain trước khi JOIN',
              text: 'Trước khi viết `JOIN`, hãy tự hỏi: "1 dòng của kết quả sau khi ghép sẽ đại diện cho 1 khách, 1 đơn hàng hay 1 dòng sản phẩm?"'
            }
          },
          {
            heading: 'Quan hệ 1-N giữa orders và order_items',
            example: {
              title: 'Đếm số dòng sản phẩm trên từng đơn',
              desc: '1 đơn hàng (`orders`) ứng với nhiều dòng chi tiết (`order_items`).',
              sql: `SELECT o.order_id, o.customer_id,
  COUNT(oi.product_id) AS so_dong_san_pham
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
WHERE o.order_id IN (1001, 1002, 1007)
GROUP BY o.order_id, o.customer_id
ORDER BY o.order_id;`,
              output: {
                cols: ['order_id', 'customer_id', 'so_dong_san_pham'],
                rows: [
                  [1001, 1, 2],
                  [1002, 2, 2],
                  [1007, 6, 3]
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Trong mô hình quan hệ, quan hệ `N-N` giữa `orders` và `products` được triển khai thông qua một ____:',
          code: 'orders (1) ---- (N) [order_items] (N) ---- (1) products  -->  bảng ____',
          answer: ['trung gian', 'junction', 'bridge'],
          hint: 'Cụm 2 từ tiếng Việt chỉ bảng nằm ở giữa hai bảng.',
          explain: 'Bảng trung gian (`order_items`) tách quan hệ N-N thành hai quan hệ 1-N bằng khóa chính kép `(order_id, product_id)`.'
        }
      },
      {
        id: 'pg-inner-join',
        levelRef: 2,
        title: 'INNER JOIN (Khớp hai bảng)',
        lvl: 'Cơ bản',
        intro: '`INNER JOIN` (hoặc viết gọn `JOIN`) chỉ trả về những dòng **khớp được ở cả hai bảng**. Dòng không tìm thấy cặp sẽ bị loại bỏ.',
        syntax: 'SELECT e.full_name, d.dept_name\nFROM employees e\nINNER JOIN departments d ON d.dept_id = e.dept_id;',
        sections: [
          {
            heading: 'Khi nào dùng INNER JOIN?',
            bullets: [
              'Khi bạn chắc chắn chỉ quan tâm các bản ghi có mặt ở cả hai bên (vd đơn hàng kèm tên khách hàng).',
              'Cẩn thận: nếu bảng bên kia thiếu bản ghi (như phòng 5 `Pháp chế` không có nhân viên), `INNER JOIN` sẽ làm phòng đó biến mất.'
            ],
            note: {
              kind: 'info',
              title: 'Nên ghi rõ cột nguồn',
              text: 'Khi cả hai bảng đều có cột cùng tên (như `city` hoặc `unit_price`), luôn ghi kèm alias `d.city`, `oi.unit_price` để tránh lỗi ambiguous column.'
            }
          },
          {
            heading: 'Ghép nhân viên với phòng ban',
            example: {
              title: 'Lấy tên phòng ban và thành phố làm việc',
              desc: 'Hiển thị 5 nhân viên active đầu tiên kèm thông tin phòng ban.',
              sql: `SELECT e.emp_id, e.full_name, d.dept_name, d.city
FROM employees e
INNER JOIN departments d ON d.dept_id = e.dept_id
WHERE e.is_active = 1
ORDER BY e.emp_id
LIMIT 5;`,
              output: {
                cols: ['emp_id', 'full_name', 'dept_name', 'city'],
                rows: [
                  [1, 'Nguyễn Quang Minh', 'Kinh doanh', 'TP.HCM'],
                  [2, 'Trần Đức Huy', 'Kỹ thuật', 'TP.HCM'],
                  [3, 'Lê Thu Trang', 'Dữ liệu', 'Hà Nội'],
                  [4, 'Phạm Hoàng Long', 'Kinh doanh', 'TP.HCM'],
                  [5, 'Hoàng Minh Anh', 'Kỹ thuật', 'TP.HCM']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Từ khóa nối bảng nào chỉ trả về những dòng khớp điều kiện ở **cả hai** bảng?',
          code: 'SELECT * FROM employees e ____ departments d ON d.dept_id = e.dept_id;',
          answer: ['INNER JOIN', 'JOIN'],
          hint: 'Khác với `LEFT JOIN` hay `FULL JOIN`.',
          explain: '`INNER JOIN` (viết tắt `JOIN`) chỉ giữ lại giao điểm khớp khóa giữa hai bảng.'
        }
      },
      {
        id: 'pg-left-join',
        levelRef: 2,
        title: 'LEFT JOIN & Bẫy đặt điều kiện ở WHERE',
        lvl: 'Cơ bản',
        intro: '`LEFT JOIN` giữ lại **toàn bộ dòng của bảng bên trái**, kể cả khi không khớp được bảng bên phải (khi đó cột bảng phải sẽ nhận `NULL`).',
        syntax: '-- ĐÚNG: lọc bảng phải ngay trong ON\nSELECT d.dept_name, COUNT(e.emp_id) AS so_nv\nFROM departments d\nLEFT JOIN employees e ON e.dept_id = d.dept_id AND e.is_active = 1\nGROUP BY d.dept_id, d.dept_name;',
        sections: [
          {
            heading: 'Bẫy kinh điển: lọc bảng phải ở WHERE',
            text: [
              'Nếu bạn viết `WHERE e.is_active = 1` sau `LEFT JOIN`, dòng phòng 5 (`Pháp chế`) vốn có `e.is_active = NULL` sẽ **bị loại bỏ**. Lúc đó `LEFT JOIN` âm thầm biến thành `INNER JOIN`!',
              'Cách sửa: đẩy điều kiện `AND e.is_active = 1` lên ngay trong mệnh đề `ON`.'
            ],
            note: {
              kind: 'warn',
              title: 'Cũng nhớ dùng COUNT(e.emp_id)',
              text: 'Đừng dùng `COUNT(*)` cho phòng không có nhân viên vì `LEFT JOIN` vẫn sinh ra 1 dòng toàn `NULL` — `COUNT(*)` sẽ đếm thành `1`, còn `COUNT(e.emp_id)` đếm đúng `0`!'
            }
          },
          {
            heading: 'Giữ nguyên cả phòng Pháp chế (0 nhân viên)',
            example: {
              title: 'Đếm nhân viên active của đủ 5 phòng ban',
              desc: 'Điều kiện `e.is_active = 1` nằm ở `ON`, dùng `COUNT(e.emp_id)`.',
              sql: `SELECT d.dept_name,
  COUNT(e.emp_id) AS so_nv_active
FROM departments d
LEFT JOIN employees e
  ON e.dept_id = d.dept_id AND e.is_active = 1
GROUP BY d.dept_id, d.dept_name
ORDER BY d.dept_id;`,
              output: {
                cols: ['dept_name', 'so_nv_active'],
                rows: [
                  ['Kỹ thuật', 3],
                  ['Kinh doanh', 3],
                  ['Dữ liệu', 4],
                  ['Nhân sự', 1],
                  ['Pháp chế', 0]
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Khi `LEFT JOIN departments d` sang `employees e`, để đếm ra `0` cho phòng chưa có ai thì viết gì?',
          code: 'SELECT d.dept_name, ____ AS so_nv FROM departments d LEFT JOIN employees e ON e.dept_id = d.dept_id GROUP BY d.dept_name;',
          answer: 'COUNT(e.emp_id)',
          hint: 'Đếm khóa chính của bảng bên phải thay vì `*`.',
          explain: '`COUNT(e.emp_id)` bỏ qua giá trị `NULL` do `LEFT JOIN` tạo ra nên trả đúng `0` cho phòng trống.'
        }
      },
      {
        id: 'pg-right-full',
        levelRef: 2,
        title: 'RIGHT JOIN & FULL OUTER JOIN',
        lvl: 'Trung cấp',
        intro: '`RIGHT JOIN` giữ toàn bộ bảng bên phải (ngược lại của `LEFT JOIN`). `FULL OUTER JOIN` giữ **mọi dòng của cả hai bảng**, rất hữu ích khi đối soát dữ liệu.',
        syntax: 'SELECT COALESCE(c.customer_id, e.customer_id) AS customer_id,\n  c.full_name, e.op\nFROM customers c\nFULL OUTER JOIN cdc_events e ON e.customer_id = c.customer_id;',
        sections: [
          {
            heading: 'Chọn loại JOIN nào khi đi làm?',
            bullets: [
              '**`RIGHT JOIN`:** Ít dùng vì chỉ cần đảo vị trí bảng rồi viết `LEFT JOIN` cho dễ đọc từ trái sang phải.',
              '**`FULL OUTER JOIN`:** Cực mạnh khi **đối soát 2 nguồn** (bảng đích vs bảng CDC / staging) để thấy dòng chỉ có bên trái, chỉ có bên phải hoặc khớp cả hai.'
            ],
            note: {
              kind: 'tip',
              title: 'Dùng COALESCE ở khóa chung',
              text: 'Trong `FULL OUTER JOIN`, một bên khóa có thể là `NULL`. Luôn viết `COALESCE(a.id, b.id)` để không bị hổng cột ID.'
            }
          },
          {
            heading: 'Đối soát customers với luồng cdc_events',
            text: 'Khách `11` (`Hải Đăng`) mới chỉ có trong `cdc_events` (`op = I`), còn khách `9`, `10` chưa có sự kiện CDC nào.',
            example: {
              title: 'FULL OUTER JOIN đối soát khách hàng và CDC',
              desc: 'Giữ lại cả dòng chỉ có ở `customers` (9, 10) và chỉ có ở `cdc_events` (11).',
              sql: `SELECT COALESCE(c.customer_id, e.customer_id) AS customer_id,
  c.full_name AS khach_hien_tai,
  e.op AS cdc_op,
  e.full_name AS ten_trong_cdc
FROM customers c
FULL OUTER JOIN cdc_events e ON e.customer_id = c.customer_id
WHERE COALESCE(c.customer_id, e.customer_id) >= 8 OR e.lsn IS NOT NULL
ORDER BY COALESCE(c.customer_id, e.customer_id), e.lsn;`,
              output: {
                cols: ['customer_id', 'khach_hien_tai', 'cdc_op', 'ten_trong_cdc'],
                rows: [
                  [3, 'Quốc Huy', 'U', 'Quốc Huy'],
                  [3, 'Quốc Huy', 'U', 'Quốc Huy'],
                  [8, 'Gia Bảo', 'D', 'Gia Bảo'],
                  [9, 'Phương Mai', null, null],
                  [10, 'Đức Thịnh', null, null],
                  [11, null, 'I', 'Hải Đăng']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Loại `JOIN` nào giữ lại **tất cả** các dòng không khớp ở cả bảng bên trái lẫn bảng bên phải?',
          code: 'SELECT * FROM customers c ____ cdc_events e ON e.customer_id = c.customer_id;',
          answer: ['FULL OUTER JOIN', 'FULL JOIN'],
          hint: 'Chữ tiếng Anh nghĩa là "đầy đủ bên ngoài".',
          explain: '`FULL OUTER JOIN` (viết gọn `FULL JOIN`) giữ toàn bộ cả hai bảng, rất chuẩn để đối soát dữ liệu.'
        }
      },
      {
        id: 'pg-cross-self',
        levelRef: 2,
        title: 'CROSS JOIN & SELF JOIN',
        lvl: 'Trung cấp',
        intro: '`CROSS JOIN` tạo tích Đề-các (mọi tổ hợp A × B). `SELF JOIN` ghép một bảng với **chính nó** để đọc quan hệ quản lý hoặc người giới thiệu.',
        syntax: '-- CROSS JOIN: 5 phòng × 2 kênh = 10 tổ hợp\nSELECT d.dept_name, c.channel FROM departments d CROSS JOIN (VALUES (\'Web\'), (\'Ads\')) AS c(channel);\n\n-- SELF JOIN: nhân viên và quản lý\nSELECT e.full_name, m.full_name AS quan_ly\nFROM employees e\nLEFT JOIN employees m ON m.emp_id = e.manager_id;',
        sections: [
          {
            heading: 'Khi nào dùng hai kiểu JOIN này?',
            bullets: [
              '**`CROSS JOIN`:** Sinh khung báo cáo đủ tổ hợp (ví dụ: tất cả ngày × tất cả kênh bán) để những ngày không có đơn vẫn hiện `0`.',
              '**`SELF JOIN`:** Đọc cột tự tham chiếu như `employees.manager_id` hoặc `customers.referred_by`. Nhớ dùng **`LEFT JOIN`** để không làm mất CEO (`manager_id IS NULL`)!'
            ],
            note: {
              kind: 'warn',
              title: 'Cẩn thận quy mô CROSS JOIN',
              text: '`CROSS JOIN` hai bảng 10.000 dòng sẽ tạo ra **100 triệu dòng**! Luôn kiểm tra số dòng trước khi chạy.'
            }
          },
          {
            heading: 'Tra tên quản lý trực tiếp bằng SELF JOIN',
            example: {
              title: 'Ai báo cáo cho ai?',
              desc: 'Ghép bảng `employees` với chính nó bằng hai alias `e` (nhân viên) và `m` (manager).',
              sql: `SELECT e.full_name AS nhan_vien,
  e.title AS chuc_vu,
  m.full_name AS quan_ly
FROM employees e
LEFT JOIN employees m ON m.emp_id = e.manager_id
WHERE e.emp_id IN (1, 2, 5, 7, 9)
ORDER BY e.emp_id;`,
              output: {
                cols: ['nhan_vien', 'chuc_vu', 'quan_ly'],
                rows: [
                  ['Nguyễn Quang Minh', 'CEO', null],
                  ['Trần Đức Huy', 'VP Engineering', 'Nguyễn Quang Minh'],
                  ['Hoàng Minh Anh', 'Backend Dev', 'Trần Đức Huy'],
                  ['Đặng Thu Hà', 'Data Engineer', 'Lê Thu Trang'],
                  ['Ngô Ngọc Lan', 'Junior DE', 'Đặng Thu Hà']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Khi `SELF JOIN` bảng `employees` tìm quản lý, vì sao nên dùng `LEFT JOIN` thay vì `INNER JOIN`?',
          code: 'FROM employees e ____ employees m ON m.emp_id = e.manager_id',
          answer: 'LEFT JOIN',
          hint: 'Nhớ đến CEO có `manager_id IS NULL`.',
          explain: 'Dùng `LEFT JOIN` giữ lại cả CEO (`manager_id IS NULL`); nếu dùng `INNER JOIN` dòng CEO sẽ biến mất.'
        }
      },
      {
        id: 'pg-anti-fanout',
        levelRef: 2,
        title: 'Anti-Join & Bẫy Fan-out (Nhân bản dòng)',
        lvl: 'Trung cấp',
        intro: 'Anti-Join tìm các dòng **chưa từng xuất hiện** ở bảng khác. Fan-out là lỗi nhân bản số dòng khi `JOIN` bảng cha với bảng con rồi cộng nhầm cột của bảng cha!',
        syntax: '-- Anti-Join (LEFT JOIN ... WHERE right.pk IS NULL)\nSELECT c.customer_id, c.full_name\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.customer_id\nWHERE o.order_id IS NULL;',
        sections: [
          {
            heading: 'Anti-Join: tìm khách chưa từng mua hàng',
            example: {
              title: 'Khách hàng chưa có đơn nào trong bảng orders',
              desc: 'Kết hợp `LEFT JOIN` với `WHERE o.order_id IS NULL` (an toàn hơn `NOT IN`).',
              sql: `SELECT c.customer_id, c.full_name, c.city
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
WHERE o.order_id IS NULL
ORDER BY c.customer_id;`,
              output: {
                cols: ['customer_id', 'full_name', 'city'],
                rows: [
                  [8, 'Gia Bảo', 'Hà Nội'],
                  [9, 'Phương Mai', 'TP.HCM']
                ]
              }
            }
          },
          {
            heading: 'Bẫy Fan-out: vì sao tổng bị phóng đại?',
            text: [
              'Khách hàng `1` (`Minh An`) có **3 đơn completed** (`1001`, `1005`, `1010`). Sau khi `JOIN` sang `order_items`, đơn `1001` và `1010` nhân đôi dòng nên 3 đơn phình thành **5 dòng**!'
            ],
            table: {
              headers: ['Số đơn gốc', 'Số dòng sau JOIN', 'SUM(discount_pct) SAI', 'SUM(discount_pct) ĐÚNG'],
              rows: [
                ['3', '5', '40.00', '20.00']
              ]
            },
            note: {
              kind: 'warn',
              title: 'Cách tránh fan-out tuyệt đối',
              text: 'Luôn kiểm tra `COUNT(*)` vs `COUNT(DISTINCT o.order_id)`. Nếu cần cộng cả cột bảng `orders` lẫn `order_items`, hãy **gom nhóm `order_items` theo `order_id` trước** (bằng CTE) rồi mới `JOIN` lại với `orders`!'
            }
          }
        ],
        quiz: {
          prompt: 'Khi dùng Anti-Join (`LEFT JOIN orders o ON ...`) để tìm khách chưa đặt đơn, ta lọc điều kiện nào ở `WHERE`?',
          code: 'WHERE o.order_id ____;',
          answer: 'IS NULL',
          hint: 'Khóa chính bảng phải không có cặp khớp sẽ mang giá trị gì?',
          explain: 'Những dòng bên trái không tìm được cặp ở `orders` sẽ có `o.order_id IS NULL`.'
        }
      }
    ]
  },

  /* =====================================================================
   * CHƯƠNG 6 · SUBQUERY, TẬP HỢP & CTE (6 bài)
   * ===================================================================== */
  {
    id: 'ch-06',
    name: 'Chương 6 · Subquery, Tập hợp & CTE',
    levelRef: 3,
    summary: 'Gộp tập dữ liệu theo chiều dọc, viết truy vấn con EXISTS/ANY/ALL và tổ chức pipeline sạch bằng WITH / WITH RECURSIVE.',
    lessons: [
      {
        id: 'pg-union',
        levelRef: 3,
        title: 'UNION, UNION ALL, INTERSECT & EXCEPT',
        lvl: 'Trung cấp',
        intro: 'Các phép tập hợp ghép kết quả của hai câu `SELECT` theo **chiều dọc** (cùng số lượng và tương thích kiểu cột).',
        syntax: 'SELECT city FROM customers WHERE city IS NOT NULL\nUNION        -- gộp & loại trùng (UNION ALL giữ nguyên dòng trùng)\nSELECT city FROM departments;',
        sections: [
          {
            heading: '4 phép tập hợp cơ bản',
            table: {
              headers: ['Toán tử', 'Giữ lại những gì?'],
              rows: [
                ['UNION ALL', 'Gộp tất cả (nhanh nhất, giữ nguyên dòng trùng).'],
                ['UNION', 'Gộp và **loại trùng** (chậm hơn vì phải sort/hash).'],
                ['INTERSECT', 'Chỉ giữ dòng **xuất hiện ở cả 2** tập.'],
                ['EXCEPT', 'Giữ dòng có ở tập 1 nhưng **không có** ở tập 2.']
              ]
            },
            note: {
              kind: 'tip',
              title: 'Ưu tiên UNION ALL nếu chắc không trùng',
              text: 'Mặc định hãy dùng `UNION ALL` khi ghép các luồng log/partition để đỡ tốn CPU khử trùng thừa.'
            }
          },
          {
            heading: 'So sánh thành phố khách hàng và văn phòng',
            example: {
              title: 'Tìm thành phố có khách hàng nhưng chưa có văn phòng (EXCEPT)',
              desc: 'Loại `NULL` khỏi `customers.city` trước để kết quả sạch.',
              sql: `SELECT city FROM customers WHERE city IS NOT NULL
EXCEPT
SELECT city FROM departments
ORDER BY city;`,
              output: {
                cols: ['city'],
                rows: [['Cần Thơ']]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Điền phép tập hợp ghép 2 bảng theo chiều dọc **nhanh nhất** vì không thực hiện loại bỏ dòng trùng:',
          code: 'SELECT city FROM customers ____ SELECT city FROM departments;',
          answer: 'UNION ALL',
          hint: 'Thêm từ khóa `ALL` sau `UNION`.',
          explain: '`UNION ALL` nối trực tiếp hai tập kết quả mà không tốn bước loại trùng.'
        }
      },
      {
        id: 'pg-subquery',
        levelRef: 3,
        title: 'Scalar Subquery & Subquery trong FROM',
        lvl: 'Trung cấp',
        intro: 'Subquery là câu `SELECT` nằm lồng trong câu `SELECT` khác: trả về **1 ô duy nhất** (Scalar) để so sánh, hoặc đóng vai trò một bảng tạm trong `FROM`.',
        syntax: 'SELECT full_name, salary\nFROM employees\nWHERE salary > (SELECT AVG(salary) FROM employees);',
        sections: [
          {
            heading: 'Hai dạng Subquery phổ biến nhất',
            bullets: [
              '**Scalar Subquery:** Trả về đúng **1 dòng × 1 cột** (vd `AVG(salary)`). Nếu trả về > 1 dòng, PG sẽ báo lỗi!',
              '**Subquery trong `FROM` (Derived Table):** Hoạt động như bảng tạm; trong PostgreSQL **bắt buộc phải đặt alias** (vd `) AS t`).'
            ],
            note: {
              kind: 'info',
              title: 'Khi nào đổi sang CTE?',
              text: 'Subquery ngắn 1–2 dòng thì rất gọn; nếu phải lồng 2–3 tầng, hãy tách thành `WITH` CTE (bài `pg-cte`) cho dễ đọc.'
            }
          },
          {
            heading: 'So sánh lương từng người với trung bình công ty',
            example: {
              title: 'Nhân viên có lương cao hơn mức trung bình toàn công ty',
              desc: 'Trung bình lương của 12 nhân viên là `3050.00`.',
              sql: `SELECT emp_id, full_name, salary,
  ROUND((salary - (SELECT AVG(salary) FROM employees))::numeric, 2) AS chenh_lech
FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees)
ORDER BY salary DESC, emp_id;`,
              output: {
                cols: ['emp_id', 'full_name', 'salary', 'chenh_lech'],
                rows: [
                  [1, 'Nguyễn Quang Minh', '6000.00', '2950.00'],
                  [2, 'Trần Đức Huy', '4500.00', '1450.00'],
                  [3, 'Lê Thu Trang', '4200.00', '1150.00'],
                  [4, 'Phạm Hoàng Long', '3800.00', '750.00']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Trong PostgreSQL, một subquery đặt trong mệnh đề `FROM` bắt buộc phải có ____:',
          code: 'SELECT * FROM (SELECT dept_id, COUNT(*) c FROM employees GROUP BY dept_id) ____;',
          answer: ['AS t', 'alias', 'bí danh'],
          hint: 'Tên thay thế cho bảng tạm đó (vd `AS t`).',
          explain: 'Mọi bảng con trong `FROM` đều bắt buộc phải có tên bí danh (alias) trong PostgreSQL.'
        }
      },
      {
        id: 'pg-exists',
        levelRef: 3,
        title: 'EXISTS & NOT EXISTS',
        lvl: 'Trung cấp',
        intro: '`EXISTS` kiểm tra xem subquery có trả về **ít nhất 1 dòng** hay không. `NOT EXISTS` là giải pháp **an toàn tuyệt đối với `NULL`** để thay thế `NOT IN`.',
        syntax: 'SELECT c.customer_id, c.full_name\nFROM customers c\nWHERE NOT EXISTS (\n  SELECT 1 FROM orders o\n  WHERE o.customer_id = c.customer_id\n    AND o.status = \'COMPLETED\' AND o.is_test = 0\n);',
        sections: [
          {
            heading: 'Vì sao EXISTS tốt hơn IN / NOT IN?',
            bullets: [
              '**Dừng sớm (Short-circuit):** Gặp đúng 1 dòng khớp đầu tiên là dừng ngay, không cần quét hết bảng con.',
              '**Không sợ `NULL`:** `NOT EXISTS` chỉ kiểm tra "có tồn tại dòng nào không", nên không bị sập về 0 dòng như `NOT IN`.',
              '**`SELECT 1`:** Cột trong `SELECT` của `EXISTS` không quan trọng, người ta thường viết `SELECT 1` cho gọn.'
            ],
            note: {
              kind: 'tip',
              title: 'Quy tắc DE',
              text: 'Mỗi khi muốn viết `WHERE id NOT IN (SELECT ...)`, hãy phản xạ đổi ngay sang `WHERE NOT EXISTS (SELECT 1 ...)`.'
            }
          },
          {
            heading: 'Khách chưa từng có đơn hoàn thành thật',
            example: {
              title: 'Lọc khách chưa có đơn COMPLETED (loại đơn test)',
              desc: 'Ngọc Ánh (chỉ có CANCELLED/PENDING) và Đức Thịnh (PENDING) cũng được liệt kê cùng Gia Bảo, Phương Mai.',
              sql: `SELECT c.customer_id, c.full_name, c.segment
FROM customers c
WHERE NOT EXISTS (
  SELECT 1 FROM orders o
  WHERE o.customer_id = c.customer_id
    AND o.status = 'COMPLETED'
    AND o.is_test = 0
)
ORDER BY c.customer_id;`,
              output: {
                cols: ['customer_id', 'full_name', 'segment'],
                rows: [
                  [4, 'Ngọc Ánh', null],
                  [8, 'Gia Bảo', 'Standard'],
                  [9, 'Phương Mai', null],
                  [10, 'Đức Thịnh', 'VIP']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Điền toán tử thay thế an toàn cho `NOT IN` khi subquery có thể chứa `NULL`:',
          code: 'SELECT * FROM employees e WHERE ____ (SELECT 1 FROM orders o WHERE o.sales_emp_id = e.emp_id);',
          answer: 'NOT EXISTS',
          hint: 'Kiểm tra không tồn tại dòng nào.',
          explain: '`NOT EXISTS` miễn nhiễm hoàn toàn với bẫy `NULL` của `NOT IN`.'
        }
      },
      {
        id: 'pg-any-all',
        levelRef: 3,
        title: 'ANY / SOME & ALL',
        lvl: 'Trung cấp',
        intro: '`ANY` (tương đương `SOME`) đúng khi thỏa với **ít nhất 1** giá trị trong tập con. `ALL` chỉ đúng khi thỏa với **tất cả** giá trị trong tập con.',
        syntax: 'WHERE salary > ANY (SELECT salary FROM employees WHERE dept_id = 3)\nWHERE salary > ALL (SELECT salary FROM employees WHERE dept_id = 3)',
        sections: [
          {
            heading: 'So sánh dễ nhớ',
            table: {
              headers: ['Biểu thức', 'Tương đương với'],
              rows: [
                ['x > ANY (danh_sach)', 'Lớn hơn **giá trị nhỏ nhất** (`MIN`)'],
                ['x > ALL (danh_sach)', 'Lớn hơn **giá trị lớn nhất** (`MAX`)'],
                ['x = ANY (ARRAY[1, 2])', 'Đặc sản PG: kiểm tra phần tử có trong **mảng**!']
              ]
            },
            note: {
              kind: 'warn',
              title: 'Cẩn thận NULL với ALL',
              text: 'Giống `NOT IN`, nếu danh sách bên trong `> ALL (...)` chứa `NULL`, phép so sánh sẽ không trả về dòng nào!'
            }
          },
          {
            heading: 'Sản phẩm đắt hơn TẤT CẢ màn hình',
            example: {
              title: 'Tìm sản phẩm có giá vượt mọi sản phẩm danh mục Màn hình',
              desc: 'Hai mẫu màn hình có giá `650` và `280`, nên `> ALL` chỉ giữ sản phẩm `> 650`.',
              sql: `SELECT product_id, product_name, category, unit_price
FROM products
WHERE unit_price > ALL (
  SELECT unit_price FROM products WHERE category = 'Màn hình'
)
ORDER BY unit_price DESC, product_id;`,
              output: {
                cols: ['product_id', 'product_name', 'category', 'unit_price'],
                rows: [
                  [101, 'Laptop Pro 14', 'Laptop', '2400.00'],
                  [102, 'Laptop Air 13', 'Laptop', '1600.00']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Điền từ khóa đúng để lọc nhân viên có lương lớn hơn **mọi** nhân viên phòng Dữ liệu (`dept_id = 3`):',
          code: 'WHERE salary > ____ (SELECT salary FROM employees WHERE dept_id = 3);',
          answer: 'ALL',
          hint: 'Khác với `ANY` (chỉ cần lớn hơn 1 người).',
          explain: '`> ALL (...)` đòi hỏi giá trị phải vượt qua toàn bộ danh sách (tức là lớn hơn `MAX`).'
        }
      },
      {
        id: 'pg-cte',
        levelRef: 3,
        title: 'WITH CTE & Chaining pipeline nhiều bước',
        lvl: 'Trung cấp',
        intro: 'CTE (`WITH`) đặt tên cho các bước truy vấn trung gian, giúp biến một query dài rối rắm thành **pipeline đọc xuôi từ trên xuống dưới**.',
        syntax: 'WITH buoc_1 AS (\n  SELECT ... FROM orders WHERE ...\n),\nbuoc_2 AS (\n  SELECT ... FROM buoc_1 GROUP BY ...\n)\nSELECT * FROM buoc_2;',
        sections: [
          {
            heading: 'Tại sao Data Engineer luôn dùng CTE?',
            bullets: [
              '**Dễ đọc và debug:** Chạy kiểm tra riêng từng bước (`clean_orders` → `order_totals` → `customer_rev`).',
              '**Chống fan-out:** Gom `order_items` về cấp `order_id` ở CTE 1 trước khi nhân với `discount_pct` ở CTE 2.',
              '**Tái sử dụng:** Bước sau có thể gọi lại tên CTE bước trước nhiều lần.'
            ],
            note: {
              kind: 'info',
              title: 'Lưu ý hiệu năng PostgreSQL 12+',
              text: 'Từ PG 12, CTE chỉ tham chiếu 1 lần sẽ được planner tự tối ưu inline. Bạn cũng có thể viết `AS MATERIALIZED` hoặc `AS NOT MATERIALIZED` nếu muốn ép rõ ràng.'
            }
          },
          {
            heading: 'Pipeline 2 bước tính doanh thu ròng theo khách',
            example: {
              title: 'Từ orders → doanh thu mỗi đơn → tổng theo khách hàng',
              desc: 'Gom `order_items` theo đơn trước khi áp `discount_pct`, tránh hoàn toàn lỗi fan-out!',
              sql: `WITH order_net AS (
  SELECT o.order_id, o.customer_id,
    SUM(oi.qty * oi.unit_price) * (1 - COALESCE(o.discount_pct, 0) / 100.0) AS net_rev
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'COMPLETED' AND o.is_test = 0
  GROUP BY o.order_id, o.customer_id, o.discount_pct
),
customer_rev AS (
  SELECT customer_id,
    COUNT(*) AS so_don,
    ROUND(SUM(net_rev)::numeric, 2) AS doanh_thu_rong
  FROM order_net
  GROUP BY customer_id
)
SELECT c.full_name, cr.so_don, cr.doanh_thu_rong
FROM customer_rev cr
JOIN customers c ON c.customer_id = cr.customer_id
ORDER BY cr.doanh_thu_rong DESC, c.full_name;`,
              output: {
                cols: ['full_name', 'so_don', 'doanh_thu_rong'],
                rows: [
                  ['Khánh Linh', 3, '8049.00'],
                  ['Minh An', 3, '4411.00'],
                  ['Thu Trang', 3, '2060.00'],
                  ['Hoàng Nam', 1, '1728.00'],
                  ['Quốc Huy', 1, '323.00'],
                  ['Tuấn Anh', 1, '240.00']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Điền từ khóa mở đầu khối khai báo một hoặc nhiều CTE trong SQL:',
          code: '____ clean_orders AS (SELECT * FROM orders WHERE is_test = 0) SELECT * FROM clean_orders;',
          answer: 'WITH',
          hint: 'Từ khóa tiếng Anh 4 chữ cái nghĩa là "với".',
          explain: 'Mỗi chuỗi CTE bắt đầu bằng đúng một từ khóa `WITH`, các CTE tiếp theo cách nhau bởi dấu phẩy.'
        }
      },
      {
        id: 'pg-recursive',
        levelRef: 3,
        title: 'WITH RECURSIVE (Chuỗi & cây tổ chức)',
        lvl: 'Nâng cao',
        intro: '`WITH RECURSIVE` cho phép một CTE tự gọi lại chính nó để duyệt cây phân cấp không biết trước độ sâu (cây nhân sự, danh mục cha-con, chuỗi giới thiệu).',
        syntax: 'WITH RECURSIVE cay AS (\n  -- 1. Điểm gốc (Anchor)\n  SELECT id, parent_id, 0 AS cap FROM bang WHERE parent_id IS NULL\n  UNION ALL\n  -- 2. Bước đệ quy (Recursive)\n  SELECT b.id, b.parent_id, c.cap + 1\n  FROM bang b\n  JOIN cay c ON b.parent_id = c.id\n)\nSELECT * FROM cay;',
        sections: [
          {
            heading: '2 phần bắt buộc của đệ quy',
            bullets: [
              '**Anchor (điểm gốc):** Ví dụ CEO (`manager_id IS NULL`), chạy đúng 1 lần lúc đầu.',
              '**Recursive (lặp):** Nối với tên CTE để tìm cấp con, tự dừng khi **không sinh thêm dòng mới** nào.',
              'Hai phần nối nhau bằng `UNION ALL` (hoặc `UNION` để tự chặn chu trình lặp vô hạn).'
            ],
            note: {
              kind: 'warn',
              title: 'Chặn vòng lặp vô hạn',
              text: 'Nếu dữ liệu bẩn có A quản lý B rồi B lại quản lý A, đệ quy sẽ chạy mãi. Trong PG nên thêm điều kiện giới hạn độ sâu `WHERE c.cap_bac < 10`.'
            }
          },
          {
            heading: 'Dựng sơ đồ tổ chức 4 cấp từ employees',
            example: {
              title: 'Cây báo cáo nhân sự active (từ CEO đến Junior DE)',
              desc: 'Tính tự động `cap_bac` và đường dẫn `duong_dan` cho 11 nhân viên active.',
              sql: `WITH RECURSIVE org AS (
  SELECT emp_id, full_name, title, 0 AS cap_bac,
    full_name::text AS duong_dan
  FROM employees
  WHERE manager_id IS NULL AND is_active = 1
  UNION ALL
  SELECT e.emp_id, e.full_name, e.title, o.cap_bac + 1,
    o.duong_dan || ' > ' || e.full_name
  FROM employees e
  JOIN org o ON e.manager_id = o.emp_id
  WHERE e.is_active = 1 AND o.cap_bac < 10
)
SELECT emp_id, full_name, title, cap_bac, duong_dan
FROM org
ORDER BY cap_bac, emp_id;`,
              output: {
                cols: ['emp_id', 'full_name', 'title', 'cap_bac', 'duong_dan'],
                rows: [
                  [1, 'Nguyễn Quang Minh', 'CEO', 0, 'Nguyễn Quang Minh'],
                  [2, 'Trần Đức Huy', 'VP Engineering', 1, 'Nguyễn Quang Minh > Trần Đức Huy'],
                  [3, 'Lê Thu Trang', 'Head of Data', 1, 'Nguyễn Quang Minh > Lê Thu Trang'],
                  [4, 'Phạm Hoàng Long', 'Sales Manager', 1, 'Nguyễn Quang Minh > Phạm Hoàng Long'],
                  [11, 'Phan Thảo Vy', 'HR Lead', 1, 'Nguyễn Quang Minh > Phan Thảo Vy'],
                  [5, 'Hoàng Minh Anh', 'Backend Dev', 2, 'Nguyễn Quang Minh > Trần Đức Huy > Hoàng Minh Anh'],
                  [6, 'Vũ Quốc Bảo', 'Backend Dev', 2, 'Nguyễn Quang Minh > Trần Đức Huy > Vũ Quốc Bảo'],
                  [7, 'Đặng Thu Hà', 'Data Engineer', 2, 'Nguyễn Quang Minh > Lê Thu Trang > Đặng Thu Hà'],
                  [8, 'Bùi Tuấn Kiệt', 'Data Analyst', 2, 'Nguyễn Quang Minh > Lê Thu Trang > Bùi Tuấn Kiệt'],
                  [10, 'Đỗ Gia Huy', 'Account Exec', 2, 'Nguyễn Quang Minh > Phạm Hoàng Long > Đỗ Gia Huy'],
                  [9, 'Ngô Ngọc Lan', 'Junior DE', 3, 'Nguyễn Quang Minh > Lê Thu Trang > Đặng Thu Hà > Ngô Ngọc Lan']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Điền từ khóa bổ sung ngay sau `WITH` để cho phép CTE tự gọi lại chính nó:',
          code: 'WITH ____ org AS (SELECT ... UNION ALL SELECT ... FROM org) SELECT * FROM org;',
          answer: 'RECURSIVE',
          hint: 'Tiếng Anh nghĩa là "đệ quy".',
          explain: '`WITH RECURSIVE` là cú pháp chuẩn PostgreSQL để duyệt dữ liệu dạng cây và chuỗi liên kết.'
        }
      }
    ]
  },

  /* =====================================================================
   * CHƯƠNG 7 · WINDOW FUNCTIONS (6 bài)
   * ===================================================================== */
  {
    id: 'ch-07',
    name: 'Chương 7 · Window Functions',
    levelRef: 4,
    summary: 'Phân tích theo nhóm mà không làm mất từng dòng: OVER, ranking, NTILE, LAG/LEAD, lũy kế và Window Frame.',
    lessons: [
      {
        id: 'pg-win-over',
        levelRef: 4,
        title: 'Cú pháp OVER (PARTITION BY ... ORDER BY ...)',
        lvl: 'Trung cấp',
        intro: 'Khác với `GROUP BY` nén nhiều dòng thành 1, **Window Function** tính toán trên một "cửa sổ" dòng liên quan mà vẫn **giữ nguyên từng dòng gốc**!',
        syntax: 'HAM(...) OVER (\n  PARTITION BY cot_nhom     -- chia nhóm (không gộp dòng)\n  ORDER BY cot_sap_xep      -- sắp xếp trong từng nhóm\n)',
        sections: [
          {
            heading: 'So sánh GROUP BY vs Window OVER()',
            table: {
              headers: ['Tiêu chí', 'GROUP BY', 'Window OVER()'],
              rows: [
                ['Số dòng kết quả', 'Giảm còn 1 dòng / nhóm', '**Giữ nguyên** mọi dòng gốc'],
                ['Dùng trong WHERE?', 'Không (dùng `HAVING`)', 'Không! Phải bọc ngoài bằng CTE / Subquery'],
                ['Ứng dụng', 'Báo cáo tổng hợp', 'So sánh dòng với TB nhóm, xếp hạng, lũy kế']
              ]
            },
            note: {
              kind: 'warn',
              title: 'Không lọc Window Function trực tiếp ở WHERE',
              text: 'Window chạy ở bước `SELECT` (sau `WHERE`). Muốn lọc `WHERE rnk = 1`, hãy đưa Window vào 1 CTE rồi lọc ở `SELECT` ngoài.'
            }
          },
          {
            heading: 'So sánh lương từng người với TB phòng ban',
            example: {
              title: 'Hiện lương gốc bên cạnh lương TB phòng',
              desc: 'Phòng 1 và 3 có tổng 7 nhân viên active — đủ cả 7 dòng vẫn được giữ nguyên.',
              sql: `SELECT full_name, dept_id, salary,
  ROUND(AVG(salary) OVER (PARTITION BY dept_id)::numeric, 2) AS luong_tb_phong
FROM employees
WHERE is_active = 1 AND dept_id IN (1, 3)
ORDER BY dept_id, salary DESC, emp_id;`,
              output: {
                cols: ['full_name', 'dept_id', 'salary', 'luong_tb_phong'],
                rows: [
                  ['Trần Đức Huy', 1, '4500.00', '3233.33'],
                  ['Hoàng Minh Anh', 1, '2600.00', '3233.33'],
                  ['Vũ Quốc Bảo', 1, '2600.00', '3233.33'],
                  ['Lê Thu Trang', 3, '4200.00', '2725.00'],
                  ['Đặng Thu Hà', 3, '3000.00', '2725.00'],
                  ['Bùi Tuấn Kiệt', 3, '2200.00', '2725.00'],
                  ['Ngô Ngọc Lan', 3, '1500.00', '2725.00']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Điền mệnh đề chia "cửa sổ" theo phòng ban trong `OVER (...)` mà không làm gộp dòng:',
          code: 'AVG(salary) OVER (____ dept_id)',
          answer: 'PARTITION BY',
          hint: 'Tương tự `GROUP BY` nhưng dành riêng cho Window Function.',
          explain: '`PARTITION BY` chia tập dữ liệu thành các phân vùng độc lập để tính toán cửa sổ trên từng nhóm.'
        }
      },
      {
        id: 'pg-rank',
        levelRef: 4,
        title: 'ROW_NUMBER(), RANK() & DENSE_RANK()',
        lvl: 'Trung cấp',
        intro: 'Ba hàm xếp hạng xử lý **đồng hạng** rất khác nhau. Biết chọn đúng hàm giúp bạn giải quyết chuẩn xác cả bài toán **dedup** lẫn **Top N mỗi nhóm**.',
        syntax: 'ROW_NUMBER() OVER (ORDER BY salary DESC, emp_id)  -- 1, 2, 3, 4\nRANK()       OVER (ORDER BY salary DESC)          -- 1, 2, 2, 4\nDENSE_RANK() OVER (ORDER BY salary DESC)          -- 1, 2, 2, 3',
        sections: [
          {
            heading: 'Khác nhau ở vị trí đồng hạng',
            bullets: [
              '**`ROW_NUMBER()`:** Luôn duy nhất `1, 2, 3, 4...` — lý tưởng để **loại trùng (dedup)** giữ đúng 1 dòng mới nhất.',
              '**`RANK()`:** Đồng hạng cùng số, nhưng **nhảy cóc** số kế (`6, 6, 8`).',
              '**`DENSE_RANK()`:** Đồng hạng cùng số, **không nhảy cóc** (`6, 6, 7`) — chuẩn cho "Top 3 mức lương khác nhau".'
            ],
            note: {
              kind: 'tip',
              title: 'Mẹo dedup bằng ROW_NUMBER',
              text: 'Thêm cột tie-breaker như `emp_id` hoặc `ingested_at DESC, raw_id DESC` để kết quả luôn ổn định 100%.'
            }
          },
          {
            heading: 'So sánh trực tiếp trên mức lương 2600 đồng hạng',
            example: {
              title: 'Xem rõ sự khác biệt tại Hoàng Minh Anh & Vũ Quốc Bảo (2600)',
              desc: 'Đến Phan Thảo Vy (2400): `rn = 8`, `rnk = 8`, `dense_rnk = 7`.',
              sql: `SELECT full_name, salary,
  ROW_NUMBER() OVER (ORDER BY salary DESC, emp_id) AS rn,
  RANK() OVER (ORDER BY salary DESC) AS rnk,
  DENSE_RANK() OVER (ORDER BY salary DESC) AS dense_rnk
FROM employees
WHERE is_active = 1
ORDER BY salary DESC, emp_id
LIMIT 8;`,
              output: {
                cols: ['full_name', 'salary', 'rn', 'rnk', 'dense_rnk'],
                rows: [
                  ['Nguyễn Quang Minh', '6000.00', 1, 1, 1],
                  ['Trần Đức Huy', '4500.00', 2, 2, 2],
                  ['Lê Thu Trang', '4200.00', 3, 3, 3],
                  ['Phạm Hoàng Long', '3800.00', 4, 4, 4],
                  ['Đặng Thu Hà', '3000.00', 5, 5, 5],
                  ['Hoàng Minh Anh', '2600.00', 6, 6, 6],
                  ['Vũ Quốc Bảo', '2600.00', 7, 6, 6],
                  ['Phan Thảo Vy', '2400.00', 8, 8, 7]
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Khi hai người cùng hạng `6`, hàm nào gán người tiếp theo là hạng `7` (không nhảy cóc)?',
          code: 'SELECT full_name, ____() OVER (ORDER BY salary DESC) FROM employees;',
          answer: 'DENSE_RANK',
          hint: 'Chữ `DENSE` nghĩa là "dày đặc / liền mạch".',
          explain: '`DENSE_RANK()` không để khoảng trống thứ hạng sau các dòng đồng hạng.'
        }
      },
      {
        id: 'pg-ntile',
        levelRef: 4,
        title: 'NTILE(), PERCENT_RANK() & CUME_DIST()',
        lvl: 'Trung cấp',
        intro: 'Nhóm hàm phân phối giúp chia dữ liệu thành **các nhóm đều nhau** (tứ phân vị, thập phân vị) hoặc tính vị trí phần trăm của từng bản ghi.',
        syntax: 'NTILE(4) OVER (ORDER BY salary)       -- chia làm 4 nhóm (1..4)\nPERCENT_RANK() OVER (ORDER BY salary) -- vị trí tương đối 0..1\nCUME_DIST() OVER (ORDER BY salary)    -- tỷ lệ dòng <= hiện tại',
        sections: [
          {
            heading: 'Ý nghĩa thực tế của 3 hàm',
            table: {
              headers: ['Hàm', 'Khoảng giá trị', 'Ứng dụng hay gặp'],
              rows: [
                ['NTILE(k)', 'Số nguyên `1` đến `k`', 'Chia khách hàng thành 4–5 nhóm RFM (VIP → thấp).'],
                ['PERCENT_RANK()', '`0.0` đến `1.0`', '`(rank - 1) / (N - 1)`: vị trí tương đối so với cả nhóm.'],
                ['CUME_DIST()', '`> 0.0` đến `1.0`', 'Phần trăm số người có giá trị **≤** người hiện tại.']
              ]
            },
            note: {
              kind: 'info',
              title: 'Khi N không chia hết cho k',
              text: '`NTILE(k)` tự phân phần dư vào các nhóm đầu tiên (1, 2...). Ở đây 12 nhân viên chia đều đúng 3 người mỗi nhóm!'
            }
          },
          {
            heading: 'Chia 12 nhân viên thành 4 nhóm lương',
            example: {
              title: 'Tứ phân vị lương với NTILE(4), PERCENT_RANK & CUME_DIST',
              desc: 'Hai nhân viên lương `2600` có cùng `pct_rank = 0.45` và `cume_dist = 0.58`.',
              sql: `SELECT full_name, salary,
  NTILE(4) OVER (ORDER BY salary, emp_id) AS nhom_luong,
  ROUND(PERCENT_RANK() OVER (ORDER BY salary)::numeric, 2) AS pct_rank,
  ROUND(CUME_DIST() OVER (ORDER BY salary)::numeric, 2) AS cume_dist
FROM employees
ORDER BY salary, emp_id;`,
              output: {
                cols: ['full_name', 'salary', 'nhom_luong', 'pct_rank', 'cume_dist'],
                rows: [
                  ['Ngô Ngọc Lan', '1500.00', 1, '0.00', '0.08'],
                  ['Lý Quốc Đức', '1800.00', 1, '0.09', '0.17'],
                  ['Đỗ Gia Huy', '2000.00', 1, '0.18', '0.25'],
                  ['Bùi Tuấn Kiệt', '2200.00', 2, '0.27', '0.33'],
                  ['Phan Thảo Vy', '2400.00', 2, '0.36', '0.42'],
                  ['Hoàng Minh Anh', '2600.00', 2, '0.45', '0.58'],
                  ['Vũ Quốc Bảo', '2600.00', 3, '0.45', '0.58'],
                  ['Đặng Thu Hà', '3000.00', 3, '0.64', '0.67'],
                  ['Phạm Hoàng Long', '3800.00', 3, '0.73', '0.75'],
                  ['Lê Thu Trang', '4200.00', 4, '0.82', '0.83'],
                  ['Trần Đức Huy', '4500.00', 4, '0.91', '0.92'],
                  ['Nguyễn Quang Minh', '6000.00', 4, '1.00', '1.00']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Điền hàm chia tập nhân viên thành **4 nhóm** có số lượng đều nhau:',
          code: 'SELECT full_name, ____(4) OVER (ORDER BY salary) AS nhom FROM employees;',
          answer: 'NTILE',
          hint: 'Gợi ý từ chữ "quartile / percentile".',
          explain: '`NTILE(4)` chia đều tập dữ liệu thành 4 bucket đánh số từ `1` đến `4`.'
        }
      },
      {
        id: 'pg-lag-lead',
        levelRef: 4,
        title: 'LAG() & LEAD() (So sánh trước / sau, MoM)',
        lvl: 'Trung cấp',
        intro: '`LAG` đọc giá trị ở **dòng phía trước**, còn `LEAD` đọc giá trị ở **dòng phía sau** — không cần `SELF JOIN` phức tạp!',
        syntax: 'LAG(cot, 1, 0)  OVER (ORDER BY thang)  -- dòng trước (mặc định 0 nếu NULL)\nLEAD(cot, 1)    OVER (ORDER BY thang)  -- dòng kế tiếp',
        sections: [
          {
            heading: 'Tham số của LAG và LEAD',
            bullets: [
              '**Tham số 1:** Cột cần lấy giá trị.',
              '**Tham số 2:** Lùi/tiến bao nhiêu dòng (mặc định là `1`).',
              '**Tham số 3 (tùy chọn):** Giá trị mặc định khi không có dòng trước/sau (nếu bỏ qua sẽ trả `NULL`).'
            ],
            note: {
              kind: 'tip',
              title: 'Công thức tăng trưởng MoM an toàn',
              text: 'Luôn bọc mẫu số tháng trước bằng `NULLIF(thang_truoc, 0)` để không sập query nếu tháng trước doanh thu bằng 0!'
            }
          },
          {
            heading: 'Tính doanh thu theo tháng & tăng trưởng MoM',
            example: {
              title: 'So sánh doanh thu ròng tháng này với tháng trước',
              desc: 'Doanh thu tháng 2 tăng vọt `+94.94%`, còn tháng 3 (mới đến ngày 10) giảm `-58.33%`.',
              sql: `WITH monthly AS (
  SELECT TO_CHAR(o.order_date, 'YYYY-MM') AS thang,
    SUM(oi.qty * oi.unit_price * (1 - COALESCE(o.discount_pct, 0) / 100.0)) AS doanh_thu
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'COMPLETED' AND o.is_test = 0
  GROUP BY TO_CHAR(o.order_date, 'YYYY-MM')
),
with_prev AS (
  SELECT thang, doanh_thu,
    LAG(doanh_thu) OVER (ORDER BY thang) AS thang_truoc
  FROM monthly
)
SELECT thang,
  ROUND(doanh_thu::numeric, 2) AS doanh_thu,
  ROUND(thang_truoc::numeric, 2) AS thang_truoc,
  ROUND(((doanh_thu - thang_truoc) * 100.0 / NULLIF(thang_truoc, 0))::numeric, 2) AS mom_pct
FROM with_prev
ORDER BY thang;`,
              output: {
                cols: ['thang', 'doanh_thu', 'thang_truoc', 'mom_pct'],
                rows: [
                  ['2026-01', '4469.00', null, null],
                  ['2026-02', '8712.00', '4469.00', '94.94'],
                  ['2026-03', '3630.00', '8712.00', '-58.33']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Điền tên hàm cửa sổ để lấy doanh thu của **tháng trước đó**:',
          code: 'SELECT thang, ____(doanh_thu) OVER (ORDER BY thang) AS thang_truoc FROM monthly;',
          answer: 'LAG',
          hint: 'Chữ tiếng Anh 3 ký tự nghĩa là "trễ / đi sau".',
          explain: '`LAG()` lấy giá trị từ dòng đứng trước, còn `LEAD()` lấy từ dòng đứng sau.'
        }
      },
      {
        id: 'pg-win-agg',
        levelRef: 4,
        title: 'SUM / AVG / COUNT OVER & Running Total',
        lvl: 'Trung cấp',
        intro: 'Khi thêm `ORDER BY` vào bên trong `OVER (...)` của `SUM`, `AVG` hay `COUNT`, PostgreSQL tự động tính **lũy kế (running total)** từ đầu phân vùng đến dòng hiện tại!',
        syntax: 'SUM(doanh_thu) OVER (\n  PARTITION BY customer_id\n  ORDER BY order_date, order_id\n) AS luy_ke',
        sections: [
          {
            heading: 'Hai kiểu dùng phổ biến nhất',
            bullets: [
              '**Không có `ORDER BY`:** `SUM(x) OVER (PARTITION BY nhom)` = tổng **cả nhóm** (tiện tính % đóng góp từng dòng).',
              '**Có `ORDER BY`:** `SUM(x) OVER (PARTITION BY nhom ORDER BY ngay, id)` = **tổng lũy kế** cộng dồn dần theo thời gian.'
            ],
            note: {
              kind: 'tip',
              title: 'Luôn thêm tie-breaker vào ORDER BY',
              text: 'Nếu cùng 1 khách đặt 2 đơn trong cùng 1 ngày, thêm `order_id` sau `order_date` để số lũy kế cộng lần lượt từng đơn rõ ràng.'
            }
          },
          {
            heading: 'Chi tiêu lũy kế của khách hàng 1 & 2',
            example: {
              title: 'Running total doanh thu ròng theo từng khách',
              desc: 'Tổng lũy kế tự reset về 0 khi sang `customer_id = 2`.',
              sql: `WITH order_rev AS (
  SELECT o.customer_id, o.order_id, o.order_date,
    SUM(oi.qty * oi.unit_price * (1 - COALESCE(o.discount_pct, 0) / 100.0)) AS doanh_thu
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'COMPLETED' AND o.is_test = 0
    AND o.customer_id IN (1, 2)
  GROUP BY o.customer_id, o.order_id, o.order_date
)
SELECT customer_id, order_id, order_date,
  ROUND(doanh_thu::numeric, 2) AS doanh_thu,
  ROUND(SUM(doanh_thu) OVER (
    PARTITION BY customer_id
    ORDER BY order_date, order_id
  )::numeric, 2) AS luy_ke
FROM order_rev
ORDER BY customer_id, order_date, order_id;`,
              output: {
                cols: ['customer_id', 'order_id', 'order_date', 'doanh_thu', 'luy_ke'],
                rows: [
                  [1, 1001, '2026-01-05', '2376.00', '2376.00'],
                  [1, 1005, '2026-01-20', '1000.00', '3376.00'],
                  [1, 1010, '2026-02-14', '1035.00', '4411.00'],
                  [2, 1002, '2026-01-06', '770.00', '770.00'],
                  [2, 1008, '2026-02-04', '320.00', '1090.00'],
                  [2, 1017, '2026-03-05', '970.00', '2060.00']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Điền 2 từ khóa cần thêm vào trong `OVER (PARTITION BY customer_id ____ order_date, order_id)` để `SUM` chuyển thành **tổng lũy kế**:',
          code: 'SUM(doanh_thu) OVER (PARTITION BY customer_id ____ order_date, order_id)',
          answer: 'ORDER BY',
          hint: 'Cần xác định thứ tự cộng dồn.',
          explain: 'Thêm `ORDER BY` kích hoạt frame mặc định từ đầu phân vùng tới dòng hiện tại, tạo thành running total.'
        }
      },
      {
        id: 'pg-win-frame',
        levelRef: 4,
        title: 'Window Frame (ROWS vs RANGE & bẫy LAST_VALUE)',
        lvl: 'Nâng cao',
        intro: 'Khi viết `OVER (ORDER BY ...)`, frame mặc định là `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`. Hiểu sự khác nhau giữa `ROWS` và `RANGE` giúp bạn tránh sai số khi có dòng trùng giá trị và né bẫy `LAST_VALUE`!',
        syntax: '-- Đếm đúng từng dòng vật lý (kể cả khi trùng giá trị ORDER BY)\nROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW\n\n-- Lấy đúng giá trị cuối cùng toàn phân vùng với LAST_VALUE\nROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING',
        sections: [
          {
            heading: 'ROWS khác RANGE chỗ nào?',
            table: {
              headers: ['Loại frame', 'Cách tính dòng bằng giá trị ORDER BY'],
              rows: [
                ['ROWS', 'Tính **chính xác theo vị trí dòng vật lý** (dòng 1 cộng dòng 1, không gom dòng đồng hạng).'],
                ['RANGE (mặc định)', 'Gom **tất cả dòng đồng hạng** vào cùng một bước cộng!']
              ]
            },
            note: {
              kind: 'warn',
              title: 'Bẫy kinh điển LAST_VALUE()',
              text: 'Do frame mặc định dừng lại tại `CURRENT ROW`, gọi `LAST_VALUE(x) OVER (ORDER BY y)` chỉ trả về **chính dòng hiện tại** (hoặc dòng cuối cùng của nhóm đồng hạng) — muốn lấy dòng cuối thật sự, luôn ghi `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING`!'
            }
          },
          {
            heading: 'So sánh ROWS, RANGE và LAST_VALUE trên phòng Kỹ thuật',
            text: 'Phòng `dept_id = 1` có hai người đồng mức lương `2600.00` (`Hoàng Minh Anh` và `Vũ Quốc Bảo`) — thấy rõ ngay `tong_rows = 2600` vs `tong_range = 5200` và `last_mac_dinh` bị sai!',
            example: {
              title: 'Kiểm chứng ROWS vs RANGE và sửa lỗi LAST_VALUE',
              desc: 'So sánh 4 biểu thức frame ngay cạnh nhau trên cùng 3 dòng dữ liệu.',
              sql: `SELECT full_name, salary,
  SUM(salary) OVER (
    ORDER BY salary, emp_id
    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
  ) AS tong_rows,
  SUM(salary) OVER (
    ORDER BY salary
    RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
  ) AS tong_range,
  LAST_VALUE(full_name) OVER (ORDER BY salary) AS last_mac_dinh,
  LAST_VALUE(full_name) OVER (
    ORDER BY salary, emp_id
    ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING
  ) AS last_dung
FROM employees
WHERE dept_id = 1
ORDER BY salary, emp_id;`,
              output: {
                cols: ['full_name', 'salary', 'tong_rows', 'tong_range', 'last_mac_dinh', 'last_dung'],
                rows: [
                  ['Hoàng Minh Anh', '2600.00', '2600.00', '5200.00', 'Vũ Quốc Bảo', 'Trần Đức Huy'],
                  ['Vũ Quốc Bảo', '2600.00', '5200.00', '5200.00', 'Vũ Quốc Bảo', 'Trần Đức Huy'],
                  ['Trần Đức Huy', '4500.00', '9700.00', '9700.00', 'Trần Đức Huy', 'Trần Đức Huy']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Điền cụm 2 từ khóa cuối để `LAST_VALUE()` nhìn thấy đến tận **dòng cuối cùng** của phân vùng:',
          code: 'ROWS BETWEEN UNBOUNDED PRECEDING AND ____',
          answer: 'UNBOUNDED FOLLOWING',
          hint: 'Đối xứng với `UNBOUNDED PRECEDING`.',
          explain: '`UNBOUNDED FOLLOWING` mở rộng khung cửa sổ đến tận dòng cuối cùng của phân vùng để `LAST_VALUE()` trả về đúng giá trị cuối.'
        }
      }
    ]
  }
];
