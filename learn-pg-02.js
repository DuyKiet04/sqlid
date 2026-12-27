'use strict';
/* Giáo trình PostgreSQL kiểu W3Schools — Phần 2 (Chương 8–14, 30 bài học) */
window.TEXTBOOK_TRACKS = window.TEXTBOOK_TRACKS || {};
window.TEXTBOOK_TRACKS['pg_part2'] = [
  /* ======================================================================
   * CHƯƠNG 8 · Ngày giờ, Chuỗi & Làm sạch dữ liệu (6 bài, Level 5)
   * ====================================================================== */
  {
    id: 'ch-08',
    name: 'Chương 8 · Ngày giờ, Chuỗi & Làm sạch dữ liệu',
    summary: 'Xử lý múi giờ, gom theo tháng, tạo lịch ngày đủ 0 đơn, tách chuỗi, regex và khử trùng dữ liệu bẩn.',
    levelRef: 5,
    lessons: [
      {
        id: 'pg-tz',
        levelRef: 5,
        title: 'DATE, TIMESTAMP & Múi giờ',
        lvl: 'Trung cấp',
        intro: 'Chọn sai kiểu thời gian dễ làm báo cáo lệch cả một ngày. Trong PostgreSQL, đi làm hầu như luôn dùng `TIMESTAMPTZ` để lưu mốc thời điểm chuẩn UTC.',
        syntax: `-- Đổi TIMESTAMPTZ (UTC) sang giờ Việt Nam (trả về TIMESTAMP)\nSELECT updated_at AT TIME ZONE 'Asia/Ho_Chi_Minh' AS gio_vn\nFROM orders;\n\n-- Gắn múi giờ cho TIMESTAMP chưa có timezone (trả về TIMESTAMPTZ)\nSELECT TIMESTAMP '2026-03-01 09:00:00' AT TIME ZONE 'Asia/Ho_Chi_Minh';`,
        sections: [
          {
            heading: 'Chọn đúng kiểu ngày giờ',
            text: 'Ba kiểu phổ biến nhất khác nhau ở độ chi tiết và việc có lưu múi giờ hay không.',
            table: {
              headers: ['Kiểu', 'Lưu gì', 'Khi nào dùng'],
              rows: [
                ['DATE', 'Chỉ năm-tháng-ngày (`2026-03-05`)', 'Ngày sinh, `order_date`, ngày nghỉ'],
                ['TIMESTAMP', 'Ngày + giờ, **không** gắn múi giờ', 'Hiển thị giờ địa phương đã cố định'],
                ['TIMESTAMPTZ', 'Thời điểm chuẩn UTC, tự đổi theo múi giờ phiên', 'Log, `updated_at`, `event_time` (khuyên dùng)']
              ]
            }
          },
          {
            heading: 'Ví dụ: Lệch ngày giữa UTC và giờ Việt Nam (+07)',
            text: 'Các đơn buổi tối UTC (17:00 trở đi) thực ra đã bước sang **ngày hôm sau** ở Việt Nam. Nhìn đơn `1016` và `1017` bên dưới!',
            example: {
              title: 'Đổi updated_at sang Asia/Ho_Chi_Minh',
              desc: 'Chạy trên các đơn tháng 3/2026 của `orders` để thấy 2 đơn đổi ngày.',
              sql: `SELECT order_id,\n  updated_at AS gio_utc,\n  (updated_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS ngay_vn,\n  (updated_at AT TIME ZONE 'UTC')::date AS ngay_utc\nFROM orders\nWHERE order_date >= DATE '2026-03-01'\nORDER BY order_id;`,
              output: {
                cols: ['order_id', 'gio_utc', 'ngay_vn', 'ngay_utc'],
                rows: [
                  [1013, '2026-03-01 09:00:00+00', '2026-03-01', '2026-03-01'],
                  [1014, '2026-03-02 10:30:00+00', '2026-03-02', '2026-03-02'],
                  [1015, '2026-03-02 15:40:00+00', '2026-03-02', '2026-03-02'],
                  [1016, '2026-03-03 17:15:00+00', '2026-03-04', '2026-03-03'],
                  [1017, '2026-03-05 22:00:00+00', '2026-03-06', '2026-03-05'],
                  [1018, '2026-03-10 08:00:00+00', '2026-03-10', '2026-03-10']
                ]
              }
            },
            note: {
              kind: 'warn',
              title: 'Cẩn thận đảo chiều AT TIME ZONE',
              text: '`AT TIME ZONE` trên `TIMESTAMPTZ` trả về `TIMESTAMP` (bỏ timezone). Nếu áp `AT TIME ZONE` lên `TIMESTAMP` thô, PostgreSQL lại **gắn** timezone đó vào và đổi ra `TIMESTAMPTZ`.'
            }
          }
        ],
        quiz: {
          prompt: 'Điền cụm từ khóa để chuyển cột `updated_at` (`TIMESTAMPTZ`) sang giờ Việt Nam:',
          code: "SELECT updated_at ______ 'Asia/Ho_Chi_Minh' FROM orders;",
          answer: 'AT TIME ZONE',
          hint: 'Gồm 3 từ tiếng Anh, bắt đầu bằng AT.',
          explain: '`AT TIME ZONE` chuyển đổi `TIMESTAMPTZ` sang giờ địa phương tương ứng.'
        }
      },
      {
        id: 'pg-date-funcs',
        levelRef: 5,
        title: 'DATE_TRUNC, EXTRACT, AGE, TO_CHAR & INTERVAL',
        lvl: 'Trung cấp',
        intro: 'Năm hàm này xử lý gần như mọi bài toán báo cáo theo tháng, quý, thâm niên và cộng trừ khoảng thời gian.',
        syntax: `DATE_TRUNC('month', order_date)            -- đầu tháng\nEXTRACT(YEAR FROM hire_date)::int          -- tách số năm\nAGE(DATE '2026-03-10', hire_date)          -- khoảng cách người đọc\nTO_CHAR(order_date, 'YYYY-MM')             -- định dạng thành chuỗi\norder_date + INTERVAL '7 days'             -- cộng thêm 7 ngày`,
        sections: [
          {
            heading: 'Bảng tra nhanh 5 công cụ ngày giờ',
            table: {
              headers: ['Hàm / Kiểu', 'Trả về', 'Ví dụ thực tế'],
              rows: [
                ['DATE_TRUNC(unit, ts)', 'Timestamp/Date đầu kỳ', 'Gom doanh thu theo `month`, `week`, `day`'],
                ['EXTRACT(field FROM ts)', 'Số thực (`numeric`)', 'Lấy thứ (`dow`), giờ (`hour`), năm (`year`)'],
                ['AGE(t2, t1)', 'INTERVAL năm-tháng-ngày', 'Tính tuổi, thâm niên nhân viên'],
                ['TO_CHAR(ts, fmt)', 'Chuỗi (`TEXT`)', 'Hiển thị `YYYY-MM` hoặc `DD/MM/YYYY`'],
                ['INTERVAL', 'Khoảng thời gian', 'Trừ `INTERVAL \'30 days\'` tìm khách cũ']
              ]
            }
          },
          {
            heading: 'Ví dụ 1: Doanh thu thuần theo tháng',
            text: 'Dùng `DATE_TRUNC(\'month\', ...)` để gom đúng thứ tự thời gian, sau đó định dạng bằng `TO_CHAR`.',
            example: {
              title: 'Gom đơn COMPLETED (không phải đơn test) theo tháng',
              desc: 'Luôn ép `::numeric` trước khi `ROUND(..., 2)`.',
              sql: `WITH order_rev AS (\n  SELECT o.order_id, o.order_date,\n    SUM(oi.qty * oi.unit_price) * (1 - COALESCE(o.discount_pct, 0) / 100.0) AS net_rev\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'COMPLETED' AND o.is_test = 0\n  GROUP BY o.order_id, o.order_date, o.discount_pct\n)\nSELECT\n  TO_CHAR(DATE_TRUNC('month', order_date), 'YYYY-MM') AS thang,\n  COUNT(*) AS so_don,\n  ROUND(SUM(net_rev)::numeric, 2) AS doanh_thu_thuan\nFROM order_rev\nGROUP BY DATE_TRUNC('month', order_date)\nORDER BY DATE_TRUNC('month', order_date);`,
              output: {
                cols: ['thang', 'so_don', 'doanh_thu_thuan'],
                rows: [
                  ['2026-01', 4, '4469.00'],
                  ['2026-02', 5, '8712.00'],
                  ['2026-03', 3, '3630.00']
                ]
              }
            }
          },
          {
            heading: 'Ví dụ 2: Tính thâm niên nhân viên bằng AGE',
            text: 'Truyền mốc cố định để kết quả ổn định khi đối soát báo cáo.',
            example: {
              title: 'Thâm niên 5 nhân viên đầu tiên tính đến 2026-03-10',
              sql: `SELECT emp_id, full_name, hire_date,\n  EXTRACT(YEAR FROM AGE(DATE '2026-03-10', hire_date))::int AS so_nam,\n  (hire_date + INTERVAL '3 years')::date AS moc_3_nam\nFROM employees\nORDER BY emp_id\nLIMIT 5;`,
              output: {
                cols: ['emp_id', 'full_name', 'hire_date', 'so_nam', 'moc_3_nam'],
                rows: [
                  [1, 'Nguyễn Quang Minh', '2021-01-10', 5, '2024-01-10'],
                  [2, 'Trần Đức Huy', '2021-06-01', 4, '2024-06-01'],
                  [3, 'Lê Thu Trang', '2022-01-15', 4, '2025-01-15'],
                  [4, 'Phạm Hoàng Long', '2021-09-20', 4, '2024-09-20'],
                  [5, 'Hoàng Minh Anh', '2023-03-10', 3, '2026-03-10']
                ]
              }
            },
            note: {
              kind: 'tip',
              title: 'Mẹo sắp xếp',
              text: '`TO_CHAR(d, \'DD/MM/YYYY\')` là chuỗi nên sắp xếp sai theo chữ cái (`02/03` đứng trước `15/01`). Hãy `ORDER BY DATE_TRUNC(...)` hoặc dùng định dạng `YYYY-MM-DD`.'
            }
          }
        ],
        quiz: {
          prompt: 'Điền tên hàm để cắt ngày `order_date` về ngày đầu tiên của tháng:',
          code: "SELECT ______('month', order_date) FROM orders;",
          answer: 'DATE_TRUNC',
          hint: 'Viết tắt của date truncate.',
          explain: '`DATE_TRUNC(\'month\', ...)` đưa mọi ngày trong tháng về mốc ngày 01 00:00.'
        }
      },
      {
        id: 'pg-date-spine',
        levelRef: 5,
        title: 'Lọc ngày SARGable & generate_series (Date Spine)',
        lvl: 'Trung cấp',
        intro: 'Dùng `GROUP BY order_date` sẽ làm mất hẳn những ngày không có đơn hàng. `generate_series` tạo trục ngày liên tục để biểu đồ không bị gãy.',
        syntax: `-- Trục ngày liên tục (Date Spine)\nSELECT generate_series(DATE '2026-03-01', DATE '2026-03-05', INTERVAL '1 day')::date AS ngay;\n\n-- Lọc khoảng nửa mở SARGable (ăn Index)\nWHERE order_date >= DATE '2026-03-01'\n  AND order_date <  DATE '2026-04-01'`,
        sections: [
          {
            heading: 'Tại sao dùng khoảng nửa mở [bắt đầu, kết thúc)?',
            text: 'Khoảng nửa mở giúp PostgreSQL dùng trực tiếp B-Tree Index và không bao giờ bỏ sót mili-giây cuối ngày.',
            table: {
              headers: ['Cách viết', 'Vấn đề', 'Đánh giá'],
              rows: [
                ['EXTRACT(MONTH FROM d) = 3', 'Bọc hàm lên cột -> mất Index', 'Chậm'],
                ['d BETWEEN \'2026-03-01\' AND \'2026-03-31\'', 'Với `TIMESTAMPTZ` sẽ mất mọi đơn sau `00:00` ngày 31', 'Sai dữ liệu'],
                ['d >= \'2026-03-01\' AND d < \'2026-04-01\'', 'Đúng tuyệt đối cho cả `DATE` và `TIMESTAMPTZ`, ăn Index', 'Chuẩn nhất']
              ]
            }
          },
          {
            heading: 'Ví dụ: Date Spine hiện đủ ngày 0 đơn',
            text: 'Từ 01/03 đến 05/03/2026 có 2 ngày không có đơn hoàn thành (`03/03`, `04/03`). `LEFT JOIN` vào spine giữ lại cả hai với giá trị `0`.',
            example: {
              title: 'Báo cáo doanh thu 5 ngày đầu tháng 3/2026',
              sql: `WITH spine AS (\n  SELECT generate_series(DATE '2026-03-01', DATE '2026-03-05', INTERVAL '1 day')::date AS ngay\n),\ndaily_rev AS (\n  SELECT o.order_date,\n    COUNT(DISTINCT o.order_id) AS so_don,\n    SUM(oi.qty * oi.unit_price * (1 - COALESCE(o.discount_pct, 0) / 100.0)) AS net_rev\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'COMPLETED' AND o.is_test = 0\n    AND o.order_date >= DATE '2026-03-01'\n    AND o.order_date < DATE '2026-03-06'\n  GROUP BY o.order_date\n)\nSELECT s.ngay,\n  COALESCE(d.so_don, 0) AS so_don,\n  ROUND(COALESCE(d.net_rev, 0)::numeric, 2) AS doanh_thu\nFROM spine s\nLEFT JOIN daily_rev d ON d.order_date = s.ngay\nORDER BY s.ngay;`,
              output: {
                cols: ['ngay', 'so_don', 'doanh_thu'],
                rows: [
                  ['2026-03-01', 1, '2040.00'],
                  ['2026-03-02', 1, '620.00'],
                  ['2026-03-03', 0, '0.00'],
                  ['2026-03-04', 0, '0.00'],
                  ['2026-03-05', 1, '970.00']
                ]
              }
            },
            note: {
              kind: 'warn',
              title: 'Tránh BETWEEN với TIMESTAMPTZ',
              text: '`BETWEEN \'2026-03-01\' AND \'2026-03-31\'` hiểu ngày kết thúc là `2026-03-31 00:00:00`. Mọi đơn phát sinh từ `00:00:01` đến `23:59:59` ngày 31 đều bị loại bỏ âm thầm!'
            }
          }
        ],
        quiz: {
          prompt: 'Điền tên hàm PostgreSQL tạo ra dãy ngày liên tục từ ngày bắt đầu đến ngày kết thúc:',
          code: "SELECT ______(DATE '2026-03-01', DATE '2026-03-05', INTERVAL '1 day')::date;",
          answer: 'generate_series',
          hint: 'Bắt đầu bằng generate_.',
          explain: '`generate_series(start, stop, step)` sinh dãy số hoặc ngày/giờ rất nhanh ngay trong SQL.'
        }
      },
      {
        id: 'pg-strings',
        levelRef: 5,
        title: 'Hàm chuỗi (TRIM, LOWER, UPPER, SPLIT_PART, LPAD)',
        lvl: 'Cơ bản',
        intro: 'Email dư khoảng trắng hay viết hoa lộn xộn làm hỏng `JOIN` và `GROUP BY`. Các hàm chuỗi chuẩn giúp làm sạch nhanh gọn ngay trong SELECT.',
        syntax: `TRIM(col)                         -- bỏ dấu cách đầu/cuối\nLOWER(col) / UPPER(col)           -- chữ thường / chữ hoa\nSPLIT_PART(email, '@', 2)         -- tách chuỗi lấy phần thứ 2\nSUBSTRING(col FROM 1 FOR 3)       -- cắt 3 ký tự đầu\nLPAD(id::text, 3, '0')            -- chèn '0' bên trái đủ 3 ký tự`,
        sections: [
          {
            heading: 'Các hàm xử lý chuỗi hay dùng nhất',
            table: {
              headers: ['Hàm', 'Công dụng', 'Ví dụ'],
              rows: [
                ['TRIM / BTRIM', 'Xóa khoảng trắng (hoặc ký tự chỉ định) 2 đầu', '`TRIM(\'  abc \')` → `abc`'],
                ['LOWER / UPPER', 'Đưa về chữ thường / HOA đồng nhất', '`LOWER(\'An@G.COM\')` → `an@g.com`'],
                ['SPLIT_PART(s, d, n)', 'Tách theo dấu phân cách `d`, lấy mảnh `n`', '`SPLIT_PART(\'a@b.vn\', \'@\', 2)` → `b.vn`'],
                ['SUBSTRING(s FROM i FOR k)', 'Cắt `k` ký tự từ vị trí `i` (đếm từ 1)', '`SUBSTRING(\'LAP-01\' FROM 1 FOR 3)` → `LAP`'],
                ['LPAD / RPAD', 'Đệm ký tự trái/phải tới độ dài cố định', '`LPAD(\'7\', 3, \'0\')` → `007`'],
                ['CONCAT_WS(sep, ...)', 'Ghép chuỗi bỏ qua `NULL`', '`CONCAT_WS(\'-\', \'VN\', NULL, \'01\')` → `VN-01`']
              ]
            }
          },
          {
            heading: 'Ví dụ: Chuẩn hóa email & mã khách hàng',
            text: 'Khách hàng số 1 trong bảng `customers` có email gốc là `\'  An.Nguyen@Gmail.COM \'`. Chuẩn hóa trước khi phân tích domain!',
            example: {
              title: 'Làm sạch email & tạo mã KH-xxx',
              sql: `SELECT customer_id,\n  'KH-' || LPAD(customer_id::text, 3, '0') AS ma_kh,\n  LOWER(TRIM(email)) AS email_sach,\n  SPLIT_PART(LOWER(TRIM(email)), '@', 2) AS domain\nFROM customers\nWHERE customer_id <= 5\nORDER BY customer_id;`,
              output: {
                cols: ['customer_id', 'ma_kh', 'email_sach', 'domain'],
                rows: [
                  [1, 'KH-001', 'an.nguyen@gmail.com', 'gmail.com'],
                  [2, 'KH-002', 'trang.tran@corp.vn', 'corp.vn'],
                  [3, 'KH-003', 'huy.le@yahoo.com', 'yahoo.com'],
                  [4, 'KH-004', 'anh.pham@gmail.com', 'gmail.com'],
                  [5, 'KH-005', 'nam.vo@outlook.com', 'outlook.com']
                ]
              }
            },
            note: {
              kind: 'info',
              title: 'TRIM chỉ xóa dấu cách thường',
              text: 'Mặc định `TRIM()` chỉ bỏ dấu cách (`\' \'`), **không** bỏ ký tự tab (`\\t`) hay xuống dòng (`\\n`). Khi xử lý file bẩn, hãy dùng `regexp_replace(col, \'^\\s+|\\s+$\', \'\', \'g\')`.'
            }
          }
        ],
        quiz: {
          prompt: 'Điền tên hàm tách lấy tên miền sau dấu `@` của email:',
          code: "SELECT ______(LOWER(TRIM(email)), '@', 2) AS domain FROM customers;",
          answer: 'SPLIT_PART',
          hint: 'Tách chuỗi thành nhiều phần (split part).',
          explain: '`SPLIT_PART(string, delimiter, field)` trả về mảnh thứ `field` (bắt đầu từ 1).'
        }
      },
      {
        id: 'pg-regex',
        levelRef: 5,
        title: 'Regex trong PostgreSQL (~, ~*, regexp_replace)',
        lvl: 'Trung cấp',
        intro: 'Khi `LIKE` quá yếu để kiểm tra định dạng email, số điện thoại hay trích số từ mã đơn hàng, Regex (POSIX) sẽ giải quyết gọn trong 1 dòng.',
        syntax: `col ~  'pattern'                          -- khớp có phân biệt HOA/thường\ncol ~* 'pattern'                          -- khớp KHÔNG phân biệt HOA/thường\ncol !~ 'pattern'                          -- không khớp\nregexp_replace(col, '[^0-9]', '', 'g')    -- xóa mọi ký tự không phải số`,
        sections: [
          {
            heading: 'Toán tử và hàm Regex cốt lõi',
            table: {
              headers: ['Cú pháp', 'Ý nghĩa', 'Ghi chú'],
              rows: [
                ['~ / !~', 'Khớp / không khớp Regex (phân biệt hoa thường)', 'Nhanh, đọc gọn hơn `SIMILAR TO`'],
                ['~* / !~*', 'Khớp / không khớp (không phân biệt hoa thường)', 'Rất hợp để validate email'],
                ['regexp_replace(s, pat, rep, \'g\')', 'Thay thế chuỗi theo mẫu Regex', 'Nhớ cờ `\'g\'` để thay **tất cả** vị trí'],
                ['regexp_match(s, pat)', 'Trích nhóm con dạng mảng `TEXT[]`', 'Trả `NULL` nếu không khớp']
              ]
            }
          },
          {
            heading: 'Ví dụ: Kiểm tra email & tách số từ order_ref',
            text: 'Bảng `raw_orders_dirty` chứa cả email sai định dạng (`bad-email`) lẫn `NULL`. Ta kiểm tra định dạng và lấy phần số của mã đơn.',
            example: {
              title: 'Validate email bằng ~* và lọc số bằng regexp_replace',
              sql: `SELECT raw_id, order_ref,\n  regexp_replace(order_ref, '[^0-9]', '', 'g') AS order_num,\n  LOWER(TRIM(customer_email)) AS email_clean,\n  COALESCE(TRIM(customer_email) ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}$', false) AS email_ok\nFROM raw_orders_dirty\nORDER BY raw_id;`,
              output: {
                cols: ['raw_id', 'order_ref', 'order_num', 'email_clean', 'email_ok'],
                rows: [
                  [1, 'ORD-1001', '1001', 'an.nguyen@gmail.com', 'true'],
                  [2, 'ORD-1001', '1001', 'an.nguyen@gmail.com', 'true'],
                  [3, 'ORD-1002', '1002', 'trang.tran@corp.vn', 'true'],
                  [4, 'ORD-9001', '9001', 'bad-email', 'false'],
                  [5, 'ORD-9002', '9002', null, 'false'],
                  [6, 'ORD-9003', '9003', 'linh.dang@corp.vn', 'true'],
                  [7, 'ORD-1003', '1003', 'huy.le@yahoo.com', 'true'],
                  [8, 'ORD-1003', '1003', 'huy.le@yahoo.com', 'true']
                ]
              }
            },
            note: {
              kind: 'warn',
              title: 'Quên cờ \'g\' trong regexp_replace',
              text: 'Nếu bỏ qua tham số thứ 4 là `\'g\'`, `regexp_replace` chỉ thay thế **lần xuất hiện đầu tiên**! Ví dụ `\'a-b-c\'` chỉ thành `\'ab-c\'` thay vì `\'abc\'`.'
            }
          }
        ],
        quiz: {
          prompt: 'Điền toán tử Regex KHÔNG phân biệt chữ hoa/thường trong PostgreSQL:',
          code: "SELECT * FROM raw_orders_dirty WHERE TRIM(customer_email) ______ '^[^@]+@[^@]+\\.[^@]+$';",
          answer: '~*',
          hint: 'Dấu ngã kèm dấu sao.',
          explain: '`~*` kiểm tra khớp Regex bỏ qua chữ hoa/thường; `~` thì có phân biệt.'
        }
      },
      {
        id: 'pg-cleaning',
        levelRef: 5,
        title: 'Khử trùng & chuẩn hóa dữ liệu bẩn (raw_orders_dirty)',
        lvl: 'Trung cấp',
        intro: 'Dữ liệu nạp từ API hay CSV thường bị gửi lặp, thiếu email, số tiền âm hoặc khoảng trắng thừa. Ta kết hợp 4 bước ngắn bằng CTE để làm sạch chuẩn pipeline.',
        syntax: `WITH cleaned AS (\n  SELECT *, ROW_NUMBER() OVER (\n    PARTITION BY order_ref ORDER BY ingested_at DESC\n  ) AS rn\n  FROM raw_orders_dirty\n)\nSELECT * FROM cleaned WHERE rn = 1;`,
        sections: [
          {
            heading: 'Quy trình 4 bước làm sạch chuẩn DE',
            bullets: [
              '**Bước 1 · Chuẩn hóa text**: `TRIM`, `LOWER` cho email, `UPPER` cho trạng thái (`completed ` → `COMPLETED`).',
              '**Bước 2 · Khử trùng (Dedup)**: Dùng `ROW_NUMBER() OVER (PARTITION BY order_ref ORDER BY ingested_at DESC)` giữ bản mới nhất (`rn = 1`).',
              '**Bước 3 · Kiểm tra hợp lệ**: Gắn cờ email hợp lệ và `raw_amount > 0` thay vì xóa mù.',
              '**Bước 4 · Phân luồng**: Dòng đạt đưa vào staging/core; dòng lỗi đẩy sang bảng cách ly (`quarantine`).'
            ]
          },
          {
            heading: 'Ví dụ: Làm sạch & gắn cờ raw_orders_dirty',
            text: 'Từ 8 dòng bẩn ban đầu, sau khi khử trùng còn 6 mã đơn duy nhất — 3 đơn sạch và 3 đơn có lỗi dữ liệu.',
            example: {
              title: 'Dedup mới nhất & gắn nhãn chất lượng dữ liệu',
              sql: `WITH ranked AS (\n  SELECT raw_id, order_ref,\n    NULLIF(LOWER(TRIM(customer_email)), '') AS email_clean,\n    raw_amount,\n    UPPER(TRIM(raw_status)) AS status_clean,\n    ingested_at,\n    ROW_NUMBER() OVER (PARTITION BY order_ref ORDER BY ingested_at DESC, raw_id DESC) AS rn\n  FROM raw_orders_dirty\n)\nSELECT raw_id, order_ref, email_clean, raw_amount, status_clean,\n  (email_clean IS NOT NULL\n    AND email_clean ~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\\.[a-z]{2,}$'\n    AND raw_amount IS NOT NULL\n    AND raw_amount > 0) AS is_valid\nFROM ranked\nWHERE rn = 1\nORDER BY raw_id;`,
              output: {
                cols: ['raw_id', 'order_ref', 'email_clean', 'raw_amount', 'status_clean', 'is_valid'],
                rows: [
                  [2, 'ORD-1001', 'an.nguyen@gmail.com', '2640.00', 'COMPLETED', 'true'],
                  [3, 'ORD-1002', 'trang.tran@corp.vn', '770.00', 'COMPLETED', 'true'],
                  [4, 'ORD-9001', 'bad-email', '-100.00', 'PENDING', 'false'],
                  [5, 'ORD-9002', null, '500.00', 'COMPLETED', 'false'],
                  [6, 'ORD-9003', 'linh.dang@corp.vn', null, 'CANCELLED', 'false'],
                  [8, 'ORD-1003', 'huy.le@yahoo.com', '340.00', 'COMPLETED', 'true']
                ]
              }
            },
            note: {
              kind: 'tip',
              title: 'Giữ nguyên tầng RAW',
              text: 'Đừng `DELETE` trực tiếp trong `raw_orders_dirty`! Luôn giữ dữ liệu gốc bất biến để khi phát hiện bug logic, bạn có thể chạy lại pipeline (backfill) mà không mất dấu vết.'
            }
          }
        ],
        quiz: {
          prompt: 'Điền hàm Window đánh số 1, 2, 3... để giữ đúng 1 bản ghi mới nhất cho mỗi `order_ref`:',
          code: 'SELECT *, ______ OVER (PARTITION BY order_ref ORDER BY ingested_at DESC) AS rn FROM raw_orders_dirty;',
          answer: ['ROW_NUMBER()', 'ROW_NUMBER'],
          hint: 'Khác RANK ở chỗ luôn đánh số liên tiếp duy nhất 1, 2, 3.',
          explain: '`ROW_NUMBER()` luôn gán duy nhất 1 dòng `rn = 1` cho mỗi nhóm dù có 2 bản ghi trùng thời gian.'
        }
      }
    ]
  },

  /* ======================================================================
   * CHƯƠNG 9 · JSONB & ARRAY (4 bài, Level 5)
   * ====================================================================== */
  {
    id: 'ch-09',
    name: 'Chương 9 · JSONB & ARRAY',
    summary: 'Đọc, lọc, đóng gói dữ liệu bán cấu trúc từ API/Tracking log bằng JSONB và thao tác mảng ARRAY.',
    levelRef: 5,
    lessons: [
      {
        id: 'pg-jsonb-ops',
        levelRef: 5,
        title: 'Toán tử JSONB (->, ->>, #>, @>, ?)',
        lvl: 'Trung cấp',
        intro: 'Trong PostgreSQL, luôn ưu tiên `JSONB` thay vì `JSON`: nó lưu dạng nhị phân đã parse sẵn, đọc nhanh và hỗ trợ GIN Index cực mạnh.',
        syntax: `payload->'utm_source'                    -- trả về JSONB (có dấu nháy kép)\npayload->>'utm_source'                   -- trả về TEXT (dùng thường xuyên)\npayload#>>'{user,city}'                  -- đi sâu theo đường dẫn mảng\npayload @> '{"device":"mobile"}'::jsonb  -- chứa cặp key-value (ăn GIN Index)\npayload ? 'retry'                        -- kiểm tra key có tồn tại`,
        sections: [
          {
            heading: 'Bảng toán tử JSONB cần thuộc lòng',
            table: {
              headers: ['Toán tử', 'Trả về', 'Ví dụ'],
              rows: [
                ['->', 'JSONB', 'Truy cập sâu nhiều tầng: `payload->\'a\'->\'b\'`'],
                ['->>', 'TEXT', 'Lấy giá trị chuỗi/số để `GROUP BY` hoặc ép kiểu'],
                ['#> / #>>', 'JSONB / TEXT', 'Đọc đường dẫn lồng: `col#>>\'{meta,os}\'`'],
                ['@>', 'BOOLEAN', 'Kiểm tra chứa cấu trúc con (tối ưu bằng GIN)'],
                ['?', 'BOOLEAN', 'Kiểm tra key cấp 1 có tồn tại không'],
                ['?| / ?&', 'BOOLEAN', 'Có ít nhất 1 key / có đủ mọi key trong mảng']
              ]
            }
          },
          {
            heading: 'Ví dụ 1: Thống kê event theo nguồn & thiết bị',
            text: 'Cột `payload` của bảng `app_events` là `JSONB` chứa `utm_source` và `device`.',
            example: {
              title: 'Đếm app_events theo utm_source và device',
              sql: `SELECT\n  payload->>'utm_source' AS utm_source,\n  payload->>'device' AS device,\n  COUNT(*) AS so_event\nFROM app_events\nGROUP BY 1, 2\nORDER BY so_event DESC, utm_source, device;`,
              output: {
                cols: ['utm_source', 'device', 'so_event'],
                rows: [
                  ['google', 'desktop', 4],
                  ['direct', 'mobile', 3],
                  ['direct', 'desktop', 2],
                  ['facebook', 'mobile', 2],
                  ['partner', 'desktop', 2],
                  ['google', 'mobile', 1]
                ]
              }
            }
          },
          {
            heading: 'Ví dụ 2: Tìm event gửi lặp bằng toán tử ?',
            text: 'Toán tử `?` kiểm tra nhanh khóa `retry` có xuất hiện trong JSON hay không.',
            example: {
              title: 'Lọc event retry',
              sql: `SELECT event_id, customer_id, event_name,\n  payload->>'order_id' AS order_id,\n  (payload->>'retry')::boolean AS is_retry\nFROM app_events\nWHERE payload ? 'retry';`,
              output: {
                cols: ['event_id', 'customer_id', 'event_name', 'order_id', 'is_retry'],
                rows: [
                  [4, 1, 'purchase', '1001', 'true']
                ]
              }
            },
            note: {
              kind: 'warn',
              title: 'Nhớ ép kiểu sau ->>',
              text: '`payload->>\'product_id\'` luôn trả về `TEXT`. Muốn cộng trừ hay JOIN với `products.product_id`, phải ép `(payload->>\'product_id\')::int`.'
            }
          }
        ],
        quiz: {
          prompt: 'Điền toán tử JSONB trả về giá trị dạng `TEXT` (không có dấu nháy kép bao ngoài):',
          code: "SELECT payload______'device' FROM app_events;",
          answer: '->>',
          hint: 'Hai dấu mũi tên lớn hơn.',
          explain: '`->` trả JSONB, còn `->>` trả TEXT sẵn sàng cho so sánh chuỗi, `GROUP BY` hoặc ép kiểu.'
        }
      },
      {
        id: 'pg-jsonb-build',
        levelRef: 5,
        title: 'Dựng & Bung JSONB (jsonb_build_object, jsonb_agg)',
        lvl: 'Trung cấp',
        intro: 'Khi cần xuất dữ liệu SQL thẳng ra payload API hoặc bung 1 mảng JSON thành nhiều dòng phẳng để phân tích, đây là bộ hàm chủ lực.',
        syntax: `jsonb_build_object('k1', v1, 'k2', v2)   -- đóng gói thành object JSONB\njsonb_agg(DISTINCT col)                  -- gom nhiều dòng thành mảng JSONB\njsonb_array_elements(arr)                -- bung mảng JSONB thành từng dòng (JSONB)\njsonb_array_elements_text(arr)           -- bung mảng thành từng dòng (TEXT)`,
        sections: [
          {
            heading: 'Các hàm dựng và bung JSONB',
            table: {
              headers: ['Hàm', 'Chiều', 'Công dụng'],
              rows: [
                ['jsonb_build_object(...)', 'Cột → Object', 'Tạo JSON dạng `{"key": val}` không cần ghép chuỗi'],
                ['jsonb_agg(expr)', 'Nhiều dòng → Array', 'Gom kết quả nhóm thành mảng JSON'],
                ['jsonb_array_elements(j)', 'Array → Nhiều dòng', 'Bung mảng JSONB (kết hợp `CROSS JOIN LATERAL`)'],
                ['jsonb_each_text(j)', 'Object → (key, val)', 'Xoay từng cặp key-value thành dòng']
              ]
            }
          },
          {
            heading: 'Ví dụ: Đóng gói hồ sơ mua hàng dạng JSONB',
            text: 'Gom các đơn đã mua và thiết bị sử dụng của từng khách trong `app_events` thành 1 cột JSON gọn nhẹ.',
            example: {
              title: 'Tạo profile_json cho từng khách có event purchase',
              sql: `SELECT c.customer_id, c.full_name,\n  jsonb_build_object(\n    'orders', jsonb_agg(DISTINCT (e.payload->>'order_id')::int),\n    'devices', jsonb_agg(DISTINCT e.payload->>'device')\n  ) AS profile_json\nFROM app_events e\nJOIN customers c ON c.customer_id = e.customer_id\nWHERE e.event_name = 'purchase'\nGROUP BY c.customer_id, c.full_name\nORDER BY c.customer_id;`,
              output: {
                cols: ['customer_id', 'full_name', 'profile_json'],
                rows: [
                  [1, 'Minh An', '{"orders": [1001], "devices": ["desktop"]}'],
                  [2, 'Thu Trang', '{"orders": [1002], "devices": ["desktop"]}'],
                  [3, 'Quốc Huy', '{"orders": [1003], "devices": ["mobile"]}'],
                  [6, 'Khánh Linh', '{"orders": [1013], "devices": ["desktop"]}']
                ]
              }
            },
            note: {
              kind: 'tip',
              title: 'Chọn _text khi bung mảng chuỗi',
              text: 'Dùng `jsonb_array_elements_text()` thay vì `jsonb_array_elements()` nếu bạn muốn giá trị sạch kiểu `TEXT` (ví dụ `mobile`) thay vì JSON string có dấu ngoặc kép (`"mobile"`).'
            }
          }
        ],
        quiz: {
          prompt: 'Điền tên hàm gom nhiều dòng trong 1 nhóm thành một mảng JSONB:',
          code: "SELECT customer_id, ______(DISTINCT event_name) FROM app_events GROUP BY customer_id;",
          answer: 'jsonb_agg',
          hint: 'Tương tự STRING_AGG nhưng cho JSONB.',
          explain: '`jsonb_agg()` gom tất cả giá trị trong nhóm thành một JSONB array.'
        }
      },
      {
        id: 'pg-array-core',
        levelRef: 5,
        title: 'Kiểu ARRAY (ARRAY_AGG, UNNEST WITH ORDINALITY, ANY)',
        lvl: 'Trung cấp',
        intro: 'Mảng `ARRAY` giúp gom danh sách giá trị theo nhóm, bung mảng giữ nguyên vị trí phần tử, và lọc bằng `= ANY(arr)` sạch hơn `IN` rất nhiều.',
        syntax: `ARRAY['Laptop', 'Phụ kiện']              -- khai báo mảng\narr[1]                                   -- lấy phần tử đầu (ĐẾM TỪ 1!)\nARRAY_AGG(sku ORDER BY sku)              -- gom thành mảng\nUNNEST(arr) WITH ORDINALITY AS t(val, i) -- bung mảng kèm thứ tự 1, 2, 3\nWHERE category = ANY(ARRAY['Laptop'])    -- kiểm tra nằm trong mảng`,
        sections: [
          {
            heading: 'Ví dụ 1: Gom danh sách SKU đang bán theo danh mục',
            text: '`ARRAY_AGG` hỗ trợ `ORDER BY` ngay bên trong ngoặc để mảng luôn theo thứ tự cố định.',
            example: {
              title: 'Danh sách SKU active của từng category',
              sql: `SELECT category,\n  ARRAY_AGG(sku ORDER BY sku) AS ds_sku,\n  ARRAY_LENGTH(ARRAY_AGG(sku), 1) AS so_sp\nFROM products\nWHERE is_active = 1\nGROUP BY category\nORDER BY so_sp DESC, MIN(sku);`,
              output: {
                cols: ['category', 'ds_sku', 'so_sp'],
                rows: [
                  ['Phụ kiện', '{ACC-01,ACC-02,ACC-03}', 3],
                  ['Laptop', '{LAP-01,LAP-02}', 2],
                  ['Màn hình', '{MON-01,MON-02}', 2],
                  ['Âm thanh', '{AUD-01}', 1],
                  ['Phần mềm', '{SW-01}', 1]
                ]
              }
            }
          },
          {
            heading: 'Ví dụ 2: Bung mảng kèm số thứ tự bằng UNNEST',
            text: '`WITH ORDINALITY` tự động trả thêm cột vị trí (`1, 2, 3...`), không cần tự viết `ROW_NUMBER()`.',
            example: {
              title: 'Bung mảng danh mục ưu tiên',
              sql: `SELECT thu_tu, danh_muc\nFROM UNNEST(ARRAY['Laptop', 'Màn hình', 'Phụ kiện']) WITH ORDINALITY AS t(danh_muc, thu_tu);`,
              output: {
                cols: ['thu_tu', 'danh_muc'],
                rows: [
                  [1, 'Laptop'],
                  [2, 'Màn hình'],
                  [3, 'Phụ kiện']
                ]
              }
            },
            note: {
              kind: 'warn',
              title: 'Mảng PostgreSQL bắt đầu từ 1!',
              text: 'Khác Python/JavaScript (đếm từ 0), trong PostgreSQL `arr[1]` là phần tử đầu tiên. Ngoài ra gọi `arr[0]` không báo lỗi mà trả về `NULL`!'
            }
          }
        ],
        quiz: {
          prompt: 'Điền tên hàm bung một mảng thành nhiều dòng riêng biệt:',
          code: "SELECT * FROM ______(ARRAY['a', 'b', 'c']) WITH ORDINALITY AS t(val, idx);",
          answer: 'UNNEST',
          hint: 'Ngược nghĩa với lồng (nest).',
          explain: '`UNNEST(array)` trải phẳng mảng thành tập dòng; thêm `WITH ORDINALITY` để lấy vị trí từng phần tử.'
        }
      },
      {
        id: 'pg-array-funcs',
        levelRef: 5,
        title: 'STRING_TO_ARRAY, ARRAY_TO_STRING & Lọc mảng @>, &&',
        lvl: 'Trung cấp',
        intro: 'Dữ liệu gắn tag hay chuỗi phân cách bằng dấu phẩy rất dễ tách thành mảng rồi lọc nhanh bằng toán tử chứa (`@>`) và giao nhau (`&&`).',
        syntax: `STRING_TO_ARRAY('Laptop,Phần mềm', ',')   -- chuỗi -> mảng\nARRAY_TO_STRING(arr, ' | ')               -- mảng -> chuỗi\narr @> ARRAY['Laptop']                    -- chứa TẤT CẢ phần tử bên phải\narr && ARRAY['Laptop', 'Phần mềm']        -- có ÍT NHẤT 1 phần tử chung`,
        sections: [
          {
            heading: 'Bảng hàm & toán tử so sánh mảng',
            table: {
              headers: ['Cú pháp', 'Ý nghĩa', 'Ví dụ'],
              rows: [
                ['STRING_TO_ARRAY(s, sep)', 'Tách chuỗi thành `TEXT[]`', '`\'a,b\'` → `{a,b}`'],
                ['ARRAY_TO_STRING(a, sep)', 'Ghép mảng thành chuỗi (bỏ `NULL`)', '`{a,b}` → `a | b`'],
                ['@> / <@', 'Chứa toàn bộ / nằm gọn trong', '`{a,b} @> {a}` → `true`'],
                ['&&', 'Giao nhau (overlap ≥ 1 phần tử)', '`{a,b} && {b,c}` → `true`'],
                ['ARRAY_REMOVE(a, val)', 'Loại bỏ phần tử trùng `val`', 'Rất tiện bỏ `NULL` hoặc tag rỗng']
              ]
            }
          },
          {
            heading: 'Ví dụ: Lọc các đơn có mua Laptop hoặc Phần mềm',
            text: 'Gom danh mục của từng đơn thành mảng rồi dùng toán tử `&&` (overlap) đối chiếu với danh sách mục tiêu.',
            example: {
              title: 'Dùng STRING_TO_ARRAY + && + ARRAY_TO_STRING',
              sql: `WITH ord_cats AS (\n  SELECT oi.order_id,\n    ARRAY_AGG(DISTINCT p.category ORDER BY p.category) AS cats\n  FROM order_items oi\n  JOIN products p ON p.product_id = oi.product_id\n  JOIN orders o ON o.order_id = oi.order_id\n  WHERE o.status = 'COMPLETED' AND o.is_test = 0\n  GROUP BY oi.order_id\n)\nSELECT order_id,\n  ARRAY_TO_STRING(cats, ' | ') AS nhom_sp\nFROM ord_cats\nWHERE cats && STRING_TO_ARRAY('Laptop,Phần mềm', ',')\nORDER BY order_id;`,
              output: {
                cols: ['order_id', 'nhom_sp'],
                rows: [
                  [1001, 'Laptop | Phụ kiện'],
                  [1005, 'Phần mềm'],
                  [1006, 'Laptop | Âm thanh'],
                  [1007, 'Laptop | Màn hình | Phụ kiện'],
                  [1010, 'Màn hình | Phần mềm'],
                  [1013, 'Laptop'],
                  [1015, 'Phần mềm | Phụ kiện']
                ]
              }
            },
            note: {
              kind: 'tip',
              title: 'Tăng tốc với GIN Index',
              text: 'Khi bảng lớn có cột `tags TEXT[]`, đánh **GIN Index** sẽ giúp các truy vấn lọc `tags @> ...` và `tags && ...` chạy nhanh hơn quét toàn bảng rất nhiều.'
            }
          }
        ],
        quiz: {
          prompt: 'Điền toán tử kiểm tra hai mảng có ÍT NHẤT MỘT phần tử chung (overlap):',
          code: "SELECT * FROM articles WHERE tags ______ ARRAY['sql', 'postgres'];",
          answer: '&&',
          hint: 'Hai dấu và.',
          explain: '`&&` trả về `true` nếu hai mảng giao nhau ít nhất một phần tử; `@>` yêu cầu chứa toàn bộ.'
        }
      }
    ]
  },

  /* ======================================================================
   * CHƯƠNG 10 · DDL, Ràng buộc & Giao dịch (5 bài, Level 6)
   * ====================================================================== */
  {
    id: 'ch-10',
    name: 'Chương 10 · DDL, Ràng buộc & Giao dịch',
    summary: 'Thiết kế bảng chuẩn với IDENTITY và Constraints, sửa/xóa dữ liệu kèm RETURNING, quản lý giao dịch ACID và locks.',
    levelRef: 6,
    lessons: [
      {
        id: 'pg-ddl',
        levelRef: 6,
        title: 'CREATE, ALTER, DROP TABLE & IDENTITY',
        lvl: 'Cơ bản',
        intro: 'Trong PostgreSQL hiện đại (PG 10+), hãy dùng `GENERATED ... AS IDENTITY` thay cho `SERIAL` cũ khi cần khóa chính tự tăng.',
        syntax: `CREATE TABLE ph_doc_accounts (\n  id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,\n  email TEXT NOT NULL\n);\n\nALTER TABLE ph_doc_accounts ADD COLUMN tier TEXT DEFAULT 'free';\nDROP TABLE IF EXISTS ph_doc_accounts;`,
        sections: [
          {
            heading: 'So sánh SERIAL và IDENTITY',
            table: {
              headers: ['Cách khai báo', 'Đặc điểm', 'Khuyên dùng?'],
              rows: [
                ['SERIAL', 'Tạo sequence ngầm kiểu cũ, không chuẩn SQL', 'Hạn chế cho bảng mới'],
                ['GENERATED ALWAYS AS IDENTITY', 'Chặn ghi đè id bừa bãi (phải ghi `OVERRIDING SYSTEM VALUE`)', 'Chuẩn nhất cho PK'],
                ['GENERATED BY DEFAULT AS IDENTITY', 'Tự tăng nhưng vẫn cho phép chèn id cụ thể khi migrate', 'Tiện khi backfill/import']
              ]
            }
          },
          {
            heading: 'Ví dụ an toàn: Tạo và chỉnh sửa bảng tạm ph_doc_accounts',
            text: 'Nút "Chạy ngay" tự bọc `BEGIN ... ROLLBACK` nên dữ liệu thật của bạn luôn được giữ nguyên.',
            example: {
              title: 'CREATE TABLE + ALTER TABLE ADD COLUMN',
              sql: `CREATE TABLE ph_doc_accounts (\n  id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,\n  email TEXT NOT NULL\n);\nALTER TABLE ph_doc_accounts ADD COLUMN tier TEXT NOT NULL DEFAULT 'free';\nINSERT INTO ph_doc_accounts (email) VALUES ('an@sqlab.vn'), ('trang@sqlab.vn');\nSELECT * FROM ph_doc_accounts ORDER BY id;`,
              output: {
                cols: ['id', 'email', 'tier'],
                rows: [
                  [1, 'an@sqlab.vn', 'free'],
                  [2, 'trang@sqlab.vn', 'free']
                ]
              }
            },
            note: {
              kind: 'warn',
              title: 'Cẩn thận DROP TABLE ... CASCADE',
              text: 'Thêm `CASCADE` sẽ **âm thầm xóa luôn** mọi `VIEW` và khóa ngoại phụ thuộc bảng đó. Trước khi xóa bảng production, hãy chạy `DROP TABLE ... RESTRICT` (mặc định) để PostgreSQL cảnh báo.'
            }
          }
        ],
        quiz: {
          prompt: 'Điền từ khóa chuẩn SQL để tạo khóa chính tự tăng thay cho `SERIAL`:',
          code: 'id INT GENERATED ALWAYS AS ______ PRIMARY KEY',
          answer: 'IDENTITY',
          hint: 'Bắt đầu bằng IDENT...',
          explain: '`GENERATED ALWAYS AS IDENTITY` là chuẩn ANSI SQL được PostgreSQL khuyến nghị thay cho `SERIAL`.'
        }
      },
      {
        id: 'pg-dml',
        levelRef: 6,
        title: 'INSERT, UPDATE, DELETE & RETURNING',
        lvl: 'Cơ bản',
        intro: 'PostgreSQL cho phép gắn `RETURNING` vào cuối `INSERT`, `UPDATE`, `DELETE` để lấy ngay dữ liệu vừa thay đổi mà không cần chạy thêm 1 câu `SELECT`.',
        syntax: `INSERT INTO t (col) VALUES ('x') RETURNING id;\n\nUPDATE t SET price = price * 1.1\nWHERE category = 'Laptop'\nRETURNING sku, price;\n\nDELETE FROM t WHERE is_active = 0 RETURNING id;`,
        sections: [
          {
            heading: 'Các mẹo DML thực chiến',
            bullets: [
              '**Multi-row INSERT**: Gộp nhiều dòng vào một `INSERT ... VALUES (...), (...);` nhanh hơn nhiều câu rời.',
              '**UPDATE ... FROM**: Cập nhật từ bảng khác (`UPDATE target t SET x = s.x FROM src s WHERE t.id = s.id;`).',
              '**DELETE ... USING**: Xóa theo điều kiện JOIN với bảng khác.',
              '**RETURNING**: Lấy id mới sinh ra, log giá trị sau cập nhật hoặc kiểm tra đúng các dòng vừa xóa.'
            ]
          },
          {
            heading: 'Ví dụ: Tăng giảm giá mã VIP và xem ngay bằng RETURNING',
            text: 'Chạy trên bảng tạm `ph_doc_coupons` để an toàn tuyệt đối.',
            example: {
              title: 'UPDATE kèm RETURNING',
              setup: `CREATE TABLE ph_doc_coupons (\n  code TEXT PRIMARY KEY,\n  discount_pct NUMERIC(5,2) NOT NULL\n);\nINSERT INTO ph_doc_coupons VALUES ('VIP10', 10), ('VIP15', 15), ('SALE5', 5);`,
              sql: `UPDATE ph_doc_coupons\nSET discount_pct = discount_pct + 2\nWHERE code LIKE 'VIP%'\nRETURNING code, discount_pct;`,
              output: {
                cols: ['code', 'discount_pct'],
                rows: [
                  ['VIP10', '12.00'],
                  ['VIP15', '17.00']
                ]
              }
            },
            note: {
              kind: 'warn',
              title: 'Quy tắc vàng trước UPDATE / DELETE',
              text: 'Luôn chạy `SELECT` với **đúng mệnh đề `WHERE` đó** trước khi sửa hoặc xóa. Trên production, bọc trong `BEGIN; ... RETURNING ...; ROLLBACK;` để kiểm đếm số dòng trước khi `COMMIT`.'
            }
          }
        ],
        quiz: {
          prompt: 'Điền mệnh đề đặc trưng của PostgreSQL giúp trả về ngay các dòng vừa được `INSERT`/`UPDATE`/`DELETE`:',
          code: "DELETE FROM ph_doc_coupons WHERE code = 'SALE5' ______ code;",
          answer: 'RETURNING',
          hint: 'Nghĩa tiếng Anh là trả về.',
          explain: '`RETURNING` giúp giảm 1 vòng gọi database và lấy chính xác id/giá trị vừa bị tác động.'
        }
      },
      {
        id: 'pg-constraints',
        levelRef: 6,
        title: 'Constraints (PK, FK CASCADE, UNIQUE, NOT NULL, CHECK, DEFAULT)',
        lvl: 'Trung cấp',
        intro: 'Code backend có thể có bug, nhưng Constraints ngay trong database là chốt chặn cuối cùng giúp dữ liệu không bao giờ sai lệch.',
        syntax: `CREATE TABLE ph_doc_orders (\n  order_id INT PRIMARY KEY,\n  customer_id INT NOT NULL REFERENCES customers(customer_id) ON DELETE CASCADE,\n  code TEXT UNIQUE,\n  amount NUMERIC(10,2) CHECK (amount > 0),\n  status TEXT NOT NULL DEFAULT 'PENDING'\n);`,
        sections: [
          {
            heading: '6 ràng buộc nền tảng',
            table: {
              headers: ['Constraint', 'Tác dụng', 'Lưu ý'],
              rows: [
                ['PRIMARY KEY', 'Định danh duy nhất mỗi dòng (`UNIQUE + NOT NULL`)', 'Mỗi bảng chỉ có 1 PK (có thể ghép nhiều cột)'],
                ['FOREIGN KEY', 'Bắt buộc giá trị tồn tại ở bảng cha', '`ON DELETE CASCADE` xóa con; `SET NULL` đặt null; `RESTRICT` chặn xóa'],
                ['UNIQUE', 'Không cho phép trùng lặp', 'Mặc định cho phép **nhiều giá trị `NULL`**'],
                ['NOT NULL', 'Cấm để trống (`NULL`)', 'Kiểm tra rất nhanh khi ghi'],
                ['CHECK (cond)', 'Chặn giá trị vô lý (`amount > 0`, `status IN (...)`)', 'Cho qua nếu biểu thức là `NULL`!'],
                ['DEFAULT val', 'Gán giá trị tự động nếu `INSERT` bỏ qua cột', 'Hay dùng `NOW()`, `0`, `\'PENDING\'`']
              ]
            }
          },
          {
            heading: 'Ví dụ: FK ON DELETE CASCADE tự dọn dòng con',
            text: 'Xóa 1 khách hàng cha sẽ tự động xóa đơn hàng con liên kết nhờ `ON DELETE CASCADE`.',
            example: {
              title: 'Tạo bảng cha/con có PK, FK CASCADE, CHECK, DEFAULT',
              sql: `CREATE TABLE ph_doc_parent (\n  id INT PRIMARY KEY,\n  email TEXT UNIQUE NOT NULL\n);\nCREATE TABLE ph_doc_child (\n  cid INT PRIMARY KEY,\n  pid INT NOT NULL REFERENCES ph_doc_parent(id) ON DELETE CASCADE,\n  amount NUMERIC(10,2) NOT NULL CHECK (amount > 0),\n  status TEXT NOT NULL DEFAULT 'PENDING'\n);\nINSERT INTO ph_doc_parent VALUES (1, 'a@sqlab.vn'), (2, 'b@sqlab.vn');\nINSERT INTO ph_doc_child (cid, pid, amount) VALUES (10, 1, 500), (11, 2, 300);\nDELETE FROM ph_doc_parent WHERE id = 1;\nSELECT cid, pid, amount, status FROM ph_doc_child ORDER BY cid;`,
              output: {
                cols: ['cid', 'pid', 'amount', 'status'],
                rows: [
                  [11, 2, '300.00', 'PENDING']
                ]
              }
            },
            note: {
              kind: 'info',
              title: 'UNIQUE và NULL trong PostgreSQL',
              text: 'Vì SQL coi hai `NULL` không bằng nhau, cột `UNIQUE` mặc định vẫn cho phép chèn nhiều dòng `NULL`. Từ PG 15+, dùng `UNIQUE NULLS NOT DISTINCT` nếu muốn chỉ có tối đa 1 `NULL`.'
            }
          }
        ],
        quiz: {
          prompt: 'Điền ràng buộc để chặn người dùng chèn `salary <= 0`:',
          code: 'salary NUMERIC(10,2) NOT NULL ______ (salary > 0)',
          answer: 'CHECK',
          hint: 'Nghĩa là kiểm tra điều kiện.',
          explain: '`CHECK (điều kiện)` từ chối mọi thao tác `INSERT`/`UPDATE` làm điều kiện thành `FALSE`.'
        }
      },
      {
        id: 'pg-tx',
        levelRef: 6,
        title: 'BEGIN, COMMIT, ROLLBACK & SAVEPOINT',
        lvl: 'Trung cấp',
        intro: 'Giao dịch (Transaction) gom nhiều câu SQL thành 1 khối duy nhất: hoặc **thành công tất cả**, hoặc **hủy sạch về như cũ** — không bao giờ có dữ liệu dở dang.',
        syntax: `BEGIN;\n  UPDATE wallet SET balance = balance - 100 WHERE id = 1;\n  SAVEPOINT sp1;\n  -- thao tác lỗi hoặc nhầm...\n  ROLLBACK TO SAVEPOINT sp1;\n  UPDATE wallet SET balance = balance + 100 WHERE id = 2;\nCOMMIT; -- hoặc ROLLBACK;`,
        sections: [
          {
            heading: '4 lệnh điều khiển giao dịch',
            table: {
              headers: ['Lệnh', 'Tác dụng'],
              rows: [
                ['BEGIN', 'Mở giao dịch mới (mọi thay đổi chưa lưu vĩnh viễn)'],
                ['COMMIT', 'Chốt toàn bộ thay đổi xuống đĩa để session khác thấy'],
                ['ROLLBACK', 'Hủy toàn bộ thay đổi kể từ `BEGIN`'],
                ['SAVEPOINT sp / ROLLBACK TO SAVEPOINT sp', 'Đánh dấu điểm lưu giữa chừng để chỉ lùi lại 1 phần']
              ]
            }
          },
          {
            heading: 'Ví dụ: Hoàn tác 1 bước bằng SAVEPOINT',
            text: 'Chuyển nhầm +9999 nhưng nhờ `SAVEPOINT` ta quay lại đúng trạng thái trước đó mà vẫn giữ được giao dịch cộng +50 hợp lệ.',
            example: {
              title: 'SAVEPOINT & ROLLBACK TO SAVEPOINT trên bảng tạm',
              setup: `CREATE TABLE ph_doc_wallet (\n  user_name TEXT PRIMARY KEY,\n  balance NUMERIC(10,2) NOT NULL\n);\nINSERT INTO ph_doc_wallet VALUES ('An', 1000), ('Trang', 500);`,
              sql: `UPDATE ph_doc_wallet SET balance = balance + 50 WHERE user_name = 'An';\nSAVEPOINT sp_before_mistake;\nUPDATE ph_doc_wallet SET balance = balance + 9999 WHERE user_name = 'Trang';\nROLLBACK TO SAVEPOINT sp_before_mistake;\nSELECT user_name, balance FROM ph_doc_wallet ORDER BY user_name;`,
              output: {
                cols: ['user_name', 'balance'],
                rows: [
                  ['An', '1050.00'],
                  ['Trang', '500.00']
                ]
              }
            },
            note: {
              kind: 'warn',
              title: 'Lỗi giữa chừng khóa cả transaction!',
              text: 'Trong PostgreSQL, chỉ 1 lỗi SQL nhỏ trong `BEGIN ... COMMIT` (như chia cho 0 hay trùng PK) sẽ đưa cả transaction vào trạng thái aborted (`25P02`). Mọi câu sau đó đều lỗi cho đến khi bạn `ROLLBACK` hoặc `ROLLBACK TO SAVEPOINT`.'
            }
          }
        ],
        quiz: {
          prompt: 'Điền cụm lệnh để hủy riêng phần thay đổi tính từ điểm lưu `sp1` mà không hủy cả transaction:',
          code: '______ sp1;',
          answer: 'ROLLBACK TO SAVEPOINT',
          hint: 'Quay lại savepoint (4 từ tiếng Anh).',
          explain: '`ROLLBACK TO SAVEPOINT sp1` chỉ hoàn tác về đúng mốc `sp1`, giữ nguyên các bước hợp lệ trước đó.'
        }
      },
      {
        id: 'pg-acid',
        levelRef: 6,
        title: 'ACID, Isolation Levels, Locks & lock_timeout',
        lvl: 'Nâng cao',
        intro: 'Khi hàng trăm request cùng đọc và ghi một bảng, ACID và Isolation Levels quyết định ai thấy dữ liệu nào — và `lock_timeout` cứu production khỏi treo hệ thống.',
        syntax: `-- Luôn đặt trước khi chạy migration DDL trên production\nSET LOCAL lock_timeout = '3s';\nALTER TABLE orders ADD COLUMN note TEXT;\n\n-- Worker queue không chặn nhau\nSELECT * FROM jobs WHERE status = 'NEW'\nFOR UPDATE SKIP LOCKED LIMIT 10;`,
        sections: [
          {
            heading: 'ACID tóm gọn trong 4 dòng',
            table: {
              headers: ['Chữ cái', 'Ý nghĩa dễ hiểu'],
              rows: [
                ['A · Atomicity', 'Hoặc xong hết, hoặc hoàn tác hết (nhờ Transaction)'],
                ['C · Consistency', 'Dữ liệu luôn giữ đúng `PK`, `FK`, `CHECK`, `NOT NULL`'],
                ['I · Isolation', 'Giao dịch đang chạy không thấy dữ liệu rác của giao dịch khác'],
                ['D · Durability', 'Đã `COMMIT` là ghi xuống WAL — mất điện cũng không mất dữ liệu']
              ]
            }
          },
          {
            heading: '3 mức Isolation trong PostgreSQL',
            table: {
              headers: ['Mức Isolation', 'Dirty Read', 'Non-Repeatable Read', 'Ghi chú'],
              rows: [
                ['READ COMMITTED', 'Không', 'Có', 'Mặc định PG: mỗi câu SELECT thấy ảnh dữ liệu mới nhất đã commit'],
                ['REPEATABLE READ', 'Không', 'Không', 'Giữ nguyên snapshot đầu transaction (hợp cho báo cáo/pg_dump)'],
                ['SERIALIZABLE', 'Không', 'Không', 'An toàn nhất nhưng có thể ném lỗi serialization — app phải retry']
              ]
            }
          },
          {
            heading: 'Ví dụ: Xem mức Isolation và đặt lock_timeout an toàn',
            text: 'Dùng `SET LOCAL` để cài đặt chỉ áp dụng cho transaction hiện tại, không ảnh hưởng các câu query khác trên cùng connection pool.',
            example: {
              title: 'Kiểm tra Isolation & lock_timeout cục bộ',
              sql: `SET LOCAL lock_timeout = '3s';\nSELECT\n  current_setting('transaction_isolation') AS muc_isolation,\n  current_setting('lock_timeout') AS gioi_han_cho_lock;`,
              output: {
                cols: ['muc_isolation', 'gioi_han_cho_lock'],
                rows: [
                  ['read committed', '3s']
                ]
              }
            },
            note: {
              kind: 'tip',
              title: 'Tại sao thiếu lock_timeout gây sập web?',
              text: '`ALTER TABLE` cần khóa mạnh `ACCESS EXCLUSIVE`. Nếu 1 query báo cáo chậm đang giữ khóa đọc, `ALTER TABLE` đứng chờ — và mọi query `SELECT` mới đến sau lại **xếp hàng sau `ALTER TABLE`**, làm treo cả ứng dụng!'
            }
          }
        ],
        quiz: {
          prompt: 'Điền 2 từ khóa đi sau `FOR UPDATE` để nhiều worker cùng bốc job mà không chặn hay trùng nhau:',
          code: "SELECT id FROM jobs WHERE status = 'NEW' FOR UPDATE ______ LIMIT 1;",
          answer: 'SKIP LOCKED',
          hint: 'Bỏ qua các dòng đang bị khóa.',
          explain: '`FOR UPDATE SKIP LOCKED` cho phép worker bỏ qua dòng worker khác đang xử lý và lấy ngay job kế tiếp.'
        }
      }
    ]
  },

  /* ======================================================================
   * CHƯƠNG 11 · Index & Tối ưu EXPLAIN (4 bài, Level 7)
   * ====================================================================== */
  {
    id: 'ch-11',
    name: 'Chương 11 · Index & Tối ưu EXPLAIN',
    summary: 'Thiết kế đúng loại Index (B-Tree, Partial, Expression, Covering, GIN, BRIN), đọc EXPLAIN ANALYZE và viết SQL SARGable.',
    levelRef: 7,
    lessons: [
      {
        id: 'pg-idx-btree',
        levelRef: 7,
        title: 'B-Tree, Composite (Leftmost Prefix), Partial & Expression Index',
        lvl: 'Trung cấp',
        intro: 'Index giống mục lục cuối sách: thay vì lật từng trang (`Seq Scan`), PostgreSQL nhảy thẳng tới đúng dòng cần tìm. Nhưng chọn sai cột hoặc thứ tự sẽ tốn dung lượng mà không được dùng.',
        syntax: `-- Composite (quy tắc Leftmost Prefix)\nCREATE INDEX idx_ord_cust_date ON orders (customer_id, order_date);\n\n-- Partial Index (nhỏ & nhanh, chỉ đánh trên tập hay lọc)\nCREATE INDEX idx_ord_pending ON orders (order_date) WHERE status = 'PENDING';\n\n-- Expression Index (phục vụ WHERE LOWER(email) = ...)\nCREATE INDEX idx_cust_email_lower ON customers (LOWER(email));`,
        sections: [
          {
            heading: '4 biến thể B-Tree hay dùng nhất',
            table: {
              headers: ['Loại Index', 'Khi nào dùng', 'Lưu ý'],
              rows: [
                ['Single B-Tree', 'Lọc `=`, `<`, `>`, `BETWEEN`, `ORDER BY` 1 cột', 'Loại mặc định của `CREATE INDEX`'],
                ['Composite `(a, b)`', 'Thường lọc cả `a` lẫn `b` (ưu tiên cột `=` đứng trước khoảng)', 'Áp dụng **Leftmost Prefix**: có ích cho `(a)` và `(a, b)`, không dùng cho riêng `(b)`'],
                ['Partial (`WHERE ...`)', 'Chỉ hay truy vấn một phần nhỏ (vd: `status = \'PENDING\'`)', 'Câu query **phải chứa** điều kiện `WHERE` khớp'],
                ['Expression', 'Tìm không phân biệt hoa thường `LOWER(email)`', 'Hàm phải là `IMMUTABLE`']
              ]
            }
          },
          {
            heading: 'Ví dụ: Tạo Partial & Expression Index và kiểm tra trong pg_indexes',
            text: 'Thực hành tạo hai index trên bảng tạm `ph_doc_ord` để xem định nghĩa PostgreSQL tự lưu lại.',
            example: {
              title: 'Kiểm tra Partial & Expression Index vừa tạo',
              setup: `CREATE TABLE ph_doc_ord (\n  id INT PRIMARY KEY,\n  email TEXT NOT NULL,\n  status TEXT NOT NULL,\n  order_date DATE NOT NULL\n);`,
              sql: `CREATE INDEX idx_ph_ord_pending ON ph_doc_ord (order_date) WHERE status = 'PENDING';\nCREATE INDEX idx_ph_ord_email_lc ON ph_doc_ord (LOWER(email));\nSELECT indexname, indexdef\nFROM pg_indexes\nWHERE tablename = 'ph_doc_ord' AND indexname LIKE 'idx_ph_%'\nORDER BY indexname;`,
              output: {
                cols: ['indexname', 'indexdef'],
                rows: [
                  ['idx_ph_ord_email_lc', 'CREATE INDEX idx_ph_ord_email_lc ON public.ph_doc_ord USING btree (lower(email))'],
                  ['idx_ph_ord_pending', "CREATE INDEX idx_ph_ord_pending ON public.ph_doc_ord USING btree (order_date) WHERE (status = 'PENDING'::text)"]
                ]
              }
            },
            note: {
              kind: 'warn',
              title: 'Đừng quên Leftmost Prefix',
              text: 'Index `(customer_id, order_date)` tăng tốc `WHERE customer_id = 1` và `WHERE customer_id = 1 AND order_date >= ...`, nhưng **không** hiệu quả nếu chỉ lọc mỗi `WHERE order_date >= ...`!'
            }
          }
        ],
        quiz: {
          prompt: 'Điền từ khóa để tạo Partial Index chỉ đánh dấu cho các đơn đang `PENDING`:',
          code: "CREATE INDEX idx_pending ON orders (order_date) ______ status = 'PENDING';",
          answer: 'WHERE',
          hint: 'Giống mệnh đề lọc dòng trong SELECT.',
          explain: 'Partial Index dùng mệnh đề `WHERE` để thu nhỏ kích thước index chỉ còn các dòng hay truy vấn.'
        }
      },
      {
        id: 'pg-idx-adv',
        levelRef: 7,
        title: 'Covering (INCLUDE), GIN (JSONB/ARRAY) & BRIN',
        lvl: 'Nâng cao',
        intro: 'Ngoài B-Tree truyền thống, PostgreSQL có các loại index chuyên biệt giúp bỏ hẳn bước quay về bảng gốc (`Index Only Scan`), tăng tốc JSONB/mảng và thu nhỏ 100× trên bảng log khổng lồ.',
        syntax: `-- Covering Index (hỗ trợ Index Only Scan)\nCREATE INDEX idx_ord_cov ON orders (customer_id) INCLUDE (order_date, status);\n\n-- GIN Index cho JSONB / ARRAY\nCREATE INDEX idx_ev_payload ON app_events USING gin (payload);\n\n-- BRIN Index cho bảng log append-only cực lớn\nCREATE INDEX idx_ev_time_brin ON app_events USING brin (event_time);`,
        sections: [
          {
            heading: 'Chọn đúng loại index nâng cao',
            table: {
              headers: ['Loại Index', 'Dành cho', 'Điểm mạnh'],
              rows: [
                ['Covering (`INCLUDE`)', 'Query chỉ đọc vài cột cố định', 'Trả thẳng từ Index (`Index Only Scan`), không chạm bảng Heap'],
                ['GIN', '`JSONB` (`@>`, `?`), `ARRAY` (`@>`, `&&`), Full-text', 'Tìm kiếm sâu trong JSON/mảng cực nhanh (nhưng ghi chậm hơn B-Tree)'],
                ['BRIN', 'Bảng log/time-series hàng trăm triệu dòng xếp theo thời gian', 'Dung lượng nhỏ hơn B-Tree ~100–1000×'],
                ['GiST', 'PostGIS (`geometry`/`geography`), `daterange`', 'Hỗ trợ lọc giao nhau, bán kính, KNN']
              ]
            }
          },
          {
            heading: 'Ví dụ: Tạo Covering Index & GIN Index trên bảng tạm',
            text: 'Chạy để xem PostgreSQL biên dịch cú pháp `INCLUDE` và `USING gin` thành định nghĩa thực tế.',
            example: {
              title: 'Tạo INCLUDE + GIN Index và tra pg_indexes',
              setup: `CREATE TABLE ph_doc_events (\n  id INT PRIMARY KEY,\n  customer_id INT,\n  status TEXT,\n  payload JSONB\n);`,
              sql: `CREATE INDEX idx_ph_ev_cov ON ph_doc_events (customer_id) INCLUDE (status);\nCREATE INDEX idx_ph_ev_gin ON ph_doc_events USING gin (payload);\nSELECT indexname, indexdef\nFROM pg_indexes\nWHERE tablename = 'ph_doc_events' AND indexname LIKE 'idx_ph_%'\nORDER BY indexname;`,
              output: {
                cols: ['indexname', 'indexdef'],
                rows: [
                  ['idx_ph_ev_cov', 'CREATE INDEX idx_ph_ev_cov ON public.ph_doc_events USING btree (customer_id) INCLUDE (status)'],
                  ['idx_ph_ev_gin', 'CREATE INDEX idx_ph_ev_gin ON public.ph_doc_events USING gin (payload)']
                ]
              }
            },
            note: {
              kind: 'tip',
              title: 'Điều kiện bắt buộc của BRIN',
              text: '`BRIN` chỉ hiệu quả khi dữ liệu **nằm vật lý trên đĩa gần như theo thứ tự** (ví dụ `created_at` chỉ `INSERT` tăng dần). Nếu dữ liệu xáo trộn ngẫu nhiên, BRIN không bỏ qua được block nào!'
            }
          }
        ],
        quiz: {
          prompt: 'Điền từ khóa để đính kèm cột `status` vào B-Tree Index nhằm đạt `Index Only Scan` (không làm phình khóa sắp xếp):',
          code: 'CREATE INDEX idx_ord_cov ON orders (customer_id) ______ (status);',
          answer: 'INCLUDE',
          hint: 'Nghĩa là bao gồm thêm.',
          explain: '`INCLUDE (col)` lưu thêm cột ở nút lá để PostgreSQL trả thẳng kết quả mà không cần đọc bảng chính.'
        }
      },
      {
        id: 'pg-explain',
        levelRef: 7,
        title: 'Đọc EXPLAIN (ANALYZE, BUFFERS)',
        lvl: 'Nâng cao',
        intro: 'Đừng đoán mò query chậm ở đâu. `EXPLAIN (ANALYZE, BUFFERS)` cho bạn thấy chính xác từng bước đọc bảng, số dòng ước lượng vs thực tế và lượng RAM/đĩa đã tiêu tốn.',
        syntax: `EXPLAIN (ANALYZE, BUFFERS)\nSELECT o.order_id, SUM(oi.qty * oi.unit_price)\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nWHERE o.order_date >= DATE '2026-03-01'\nGROUP BY o.order_id;`,
        sections: [
          {
            heading: 'Từ điển nhanh các node trong Execution Plan',
            table: {
              headers: ['Node', 'Ý nghĩa', 'Khi nào bình thường / cần xem lại'],
              rows: [
                ['Seq Scan', 'Đọc tuần tự toàn bộ bảng', 'Tốt với bảng nhỏ (< vài nghìn dòng) hoặc đọc > 20% bảng; chậm với bảng lớn lọc ít dòng'],
                ['Index Scan', 'Tra index rồi nhảy về bảng lấy thêm cột', 'Rất tốt khi trả về ít dòng'],
                ['Index Only Scan', 'Đọc đủ mọi cột ngay trong index', 'Nhanh nhất! Cần Covering Index + VACUUM sạch'],
                ['Bitmap Heap Scan', 'Gom nhiều vị trí từ index rồi đọc bảng 1 lượt', 'Rất tốt khi khớp vài % số dòng'],
                ['Hash / Merge / Nested Loop', 'Chiến lược JOIN của PostgreSQL', 'Nested Loop nguy hiểm nếu vòng lặp ngoài lớn!'],
                ['External Merge Disk', 'Sort tràn khỏi `work_mem` ra ổ đĩa', 'Tối ưu bằng index đúng `ORDER BY` hoặc tăng `work_mem`']
              ]
            }
          },
          {
            heading: '4 chỉ số vàng cần soi trước tiên',
            bullets: [
              '**`actual time` & `loops`**: Nhớ **nhân `actual time` với `loops`** để biết tổng thời gian thực sự của node đó.',
              '**`rows` ước lượng vs thực tế**: Lệch 10× trở lên là thống kê cũ — chạy `ANALYZE ten_bang;`.',
              '**`Rows Removed by Filter`**: Quá lớn nghĩa là index chưa chặt hoặc đang quét thừa.',
              '**`Buffers: shared hit` vs `read`**: `hit` = đọc từ RAM (nhanh); `read` = phải đọc từ đĩa (chậm).'
            ]
          },
          {
            heading: 'Ví dụ: Chạy EXPLAIN (ANALYZE, BUFFERS) trực tiếp',
            text: 'Vì `orders` chỉ có 18 dòng nên PostgreSQL thường chọn `Seq Scan` (rẻ hơn đọc thêm index). Thử bấm Chạy ngay để xem plan thực tế trên máy bạn!',
            example: {
              title: 'Xem Execution Plan của truy vấn tháng 3/2026',
              desc: 'Thời gian `ms` và `buffers` thay đổi tùy môi trường chạy nên không đóng cứng bảng kết quả mẫu.',
              sql: `EXPLAIN (ANALYZE, BUFFERS)\nSELECT o.order_id, SUM(oi.qty * oi.unit_price) AS gross\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nWHERE o.order_date >= DATE '2026-03-01'\n  AND o.status = 'COMPLETED' AND o.is_test = 0\nGROUP BY o.order_id;`
            },
            note: {
              kind: 'warn',
              title: 'EXPLAIN ANALYZE CHẠY THẬT câu lệnh!',
              text: 'Nếu bạn chạy `EXPLAIN ANALYZE DELETE FROM orders;`, toàn bộ đơn hàng **sẽ bị xóa thật**! Với `INSERT`/`UPDATE`/`DELETE`, luôn bọc trong `BEGIN; EXPLAIN ANALYZE ...; ROLLBACK;`.'
            }
          }
        ],
        quiz: {
          prompt: 'Điền tùy chọn đi sau `EXPLAIN` để PostgreSQL thực thi thật và in thời gian thực tế:',
          code: 'EXPLAIN (______, BUFFERS) SELECT * FROM orders;',
          answer: 'ANALYZE',
          hint: 'Nghĩa tiếng Anh là phân tích.',
          explain: '`EXPLAIN` chỉ ước lượng; thêm `ANALYZE` mới chạy thật để đo `actual time` và `actual rows`.'
        }
      },
      {
        id: 'pg-sargable',
        levelRef: 7,
        title: 'Quy tắc viết SQL SARGable & Kiểm toán Index dư/thiếu',
        lvl: 'Trung cấp',
        intro: 'SARGable nghĩa là viết điều kiện `WHERE` đủ "sạch" để PostgreSQL có thể tận dụng Index thay vì quét mù toàn bộ bảng.',
        syntax: `-- ❌ Không SARGable (bọc hàm lên cột)\nWHERE EXTRACT(YEAR FROM order_date) = 2026\n\n-- ✅ SARGable (giữ nguyên cột bên trái toán tử)\nWHERE order_date >= DATE '2026-01-01'\n  AND order_date <  DATE '2027-01-01'`,
        sections: [
          {
            heading: '4 lỗi mất Index kinh điển và cách sửa',
            table: {
              headers: ['Chậm (Non-SARGable)', 'Nhanh (SARGable)'],
              rows: [
                ['EXTRACT(YEAR FROM d) = 2026', '`d >= \'2026-01-01\' AND d < \'2027-01-01\'`'],
                ['order_id::text = \'1001\'', '`order_id = 1001` (đúng kiểu dữ liệu!)'],
                ['LOWER(email) = \'a@b.vn\' (không có index biểu thức)', 'Tạo Expression Index trên `(LOWER(email))` hoặc dùng `citext`'],
                ['sku LIKE \'%01\'', 'Tìm tiền tố `\'LAP%\'` hoặc dùng `pg_trgm` GIN Index']
              ]
            }
          },
          {
            heading: 'Ví dụ 1: Lọc đơn tháng 3/2026 đúng chuẩn SARGable',
            example: {
              title: 'Truy vấn khoảng nửa mở giữ nguyên cột order_date',
              sql: `SELECT order_id, customer_id, order_date, channel\nFROM orders\nWHERE order_date >= DATE '2026-03-01'\n  AND order_date < DATE '2026-04-01'\n  AND status = 'COMPLETED' AND is_test = 0\nORDER BY order_id;`,
              output: {
                cols: ['order_id', 'customer_id', 'order_date', 'channel'],
                rows: [
                  [1013, 6, '2026-03-01', 'Direct'],
                  [1015, 6, '2026-03-02', 'Direct'],
                  [1017, 2, '2026-03-05', 'Web']
                ]
              }
            }
          },
          {
            heading: 'Ví dụ 2: Kiểm toán Index không bao giờ được dùng',
            text: 'Chạy định kỳ trên production để phát hiện index thừa (`idx_scan = 0`, bỏ qua PK/Unique constraint).',
            example: {
              title: 'Tìm index chưa từng quét trong pg_stat_user_indexes',
              sql: `SELECT relname AS bang, indexrelname AS ten_index, idx_scan\nFROM pg_stat_user_indexes\nWHERE schemaname = 'public'\nORDER BY idx_scan ASC, relname\nLIMIT 10;`
            },
            note: {
              kind: 'tip',
              title: 'Index thừa làm chậm mọi lệnh ghi',
              text: 'Mỗi `INSERT`/`UPDATE`/`DELETE` đều phải cập nhật **mọi index** trên bảng. Đừng đánh index "phòng xa" cho cột không bao giờ lọc.'
            }
          }
        ],
        quiz: {
          prompt: 'Điền toán tử đúng để hoàn thiện điều kiện lọc SARGable cho toàn bộ tháng 3/2026:',
          code: "WHERE order_date >= DATE '2026-03-01' AND order_date ______ DATE '2026-04-01'",
          answer: '<',
          hint: 'Nhỏ hơn nghiêm ngặt để không lấn sang ngày 01/04.',
          explain: 'Khoảng nửa mở `>= ngày đầu` và `< ngày đầu kỳ sau` vừa chính xác tuyệt đối vừa ăn B-Tree Index.'
        }
      }
    ]
  },

  /* ======================================================================
   * CHƯƠNG 12 · View, Function, Procedure & Trigger (4 bài, Level 8)
   * ====================================================================== */
  {
    id: 'ch-12',
    name: 'Chương 12 · View, Function, Procedure & Trigger',
    summary: 'Đóng gói logic dùng chung trong database bằng VIEW, Materialized View, SQL Function, PL/pgSQL Procedure và Trigger.',
    levelRef: 8,
    lessons: [
      {
        id: 'pg-views',
        levelRef: 8,
        title: 'VIEW (WITH CHECK OPTION) & MATERIALIZED VIEW',
        lvl: 'Trung cấp',
        intro: 'Dùng `VIEW` khi muốn che bớt join phức tạp và luôn thấy dữ liệu tươi mới; dùng `MATERIALIZED VIEW` khi báo cáo nặng và chấp nhận làm mới định kỳ.',
        syntax: `CREATE OR REPLACE VIEW v_valid_orders AS\nSELECT * FROM orders WHERE status = 'COMPLETED' AND is_test = 0;\n\nCREATE MATERIALIZED VIEW mv_monthly_rev AS\nSELECT DATE_TRUNC('month', order_date) AS m, COUNT(*) AS cnt\nFROM orders GROUP BY 1;\n\n-- Làm mới không khóa đọc (bắt buộc có UNIQUE INDEX trên MV)\nREFRESH MATERIALIZED VIEW CONCURRENTLY mv_monthly_rev;`,
        sections: [
          {
            heading: 'VIEW vs MATERIALIZED VIEW',
            table: {
              headers: ['Tiêu chí', 'VIEW', 'MATERIALIZED VIEW'],
              rows: [
                ['Lưu dữ liệu?', 'Không (chỉ lưu câu SQL)', 'Có (lưu kết quả vật lý trên đĩa)'],
                ['Độ tươi mới', 'Luôn mới 100%', 'Cũ dần cho tới khi chạy `REFRESH`'],
                ['Đánh Index được?', 'Không (dùng index bảng gốc)', 'Có (tăng tốc BI dashboard rất mạnh)'],
                ['Làm mới không chặn đọc', 'Không cần', '`REFRESH ... CONCURRENTLY` (cần Unique Index)']
              ]
            }
          },
          {
            heading: 'Ví dụ: Tạo VIEW đơn hợp lệ kèm doanh thu thuần',
            text: 'Gói sẵn bộ lọc `COMPLETED` + `is_test = 0` và công thức chiết khấu để BI/Analyst chỉ cần `SELECT` đơn giản.',
            example: {
              title: 'VIEW ph_doc_v_valid_orders',
              sql: `CREATE OR REPLACE VIEW ph_doc_v_valid_orders AS\nSELECT o.order_id, o.order_date, o.customer_id,\n  ROUND((SUM(oi.qty * oi.unit_price) * (1 - COALESCE(o.discount_pct, 0) / 100.0))::numeric, 2) AS net_revenue\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nWHERE o.status = 'COMPLETED' AND o.is_test = 0\nGROUP BY o.order_id, o.order_date, o.customer_id, o.discount_pct;\n\nSELECT * FROM ph_doc_v_valid_orders ORDER BY order_date, order_id LIMIT 3;`,
              output: {
                cols: ['order_id', 'order_date', 'customer_id', 'net_revenue'],
                rows: [
                  [1001, '2026-01-05', 1, '2376.00'],
                  [1002, '2026-01-06', 2, '770.00'],
                  [1003, '2026-01-12', 3, '323.00']
                ]
              }
            },
            note: {
              kind: 'warn',
              title: 'WITH CHECK OPTION bảo vệ View ghi được',
              text: 'Với View đơn giản cho phép `INSERT`/`UPDATE`, thêm `WITH CHECK OPTION` sẽ chặn việc người dùng chèn/sửa một dòng không còn thỏa điều kiện `WHERE` của chính View đó.'
            }
          }
        ],
        quiz: {
          prompt: 'Điền từ khóa để `REFRESH MATERIALIZED VIEW` không khóa thao tác đọc của BI dashboard:',
          code: 'REFRESH MATERIALIZED VIEW ______ mv_monthly_rev;',
          answer: 'CONCURRENTLY',
          hint: 'Nghĩa là đồng thời (đã nhắc trong bảng trên).',
          explain: '`CONCURRENTLY` cho phép dashboard vẫn đọc dữ liệu cũ trong lúc làm mới, miễn là MV đã có `UNIQUE INDEX`.'
        }
      },
      {
        id: 'pg-sql-fn',
        levelRef: 8,
        title: 'SQL FUNCTION (IMMUTABLE / STABLE, RETURNS TABLE)',
        lvl: 'Trung cấp',
        intro: 'Khi một công thức lặp đi lặp lại ở nhiều báo cáo (như tính tiền sau chiết khấu), hãy gói thành `SQL FUNCTION` ngắn gọn và gắn đúng nhãn volatility.',
        syntax: `CREATE OR REPLACE FUNCTION ph_doc_net_amt(gross NUMERIC, disc_pct NUMERIC)\nRETURNS NUMERIC\nLANGUAGE sql\nIMMUTABLE\nAS $$\n  SELECT ROUND((gross * (1 - COALESCE(disc_pct, 0) / 100.0))::numeric, 2);\n$$;`,
        sections: [
          {
            heading: '3 nhãn Volatility bắt buộc hiểu',
            table: {
              headers: ['Nhãn', 'Ý nghĩa', 'Ví dụ'],
              rows: [
                ['IMMUTABLE', 'Cùng đầu vào luôn trả cùng 1 kết quả mãi mãi', 'Tính chiết khấu, đổi đơn vị, chuẩn hóa chuỗi'],
                ['STABLE', 'Ổn định trong 1 câu query, nhưng đổi giữa các phiên', 'Đọc bảng tra cứu, `CURRENT_DATE`'],
                ['VOLATILE', 'Mỗi lần gọi có thể khác (mặc định nếu bỏ qua)', '`random()`, `clock_timestamp()`, ghi bảng']
              ]
            }
          },
          {
            heading: 'Ví dụ: Hàm tính doanh thu thuần dùng lại trên orders',
            text: 'Bọc thân hàm trong `$$ ... $$` (dollar quoting) để không phải escape dấu nháy đơn.',
            example: {
              title: 'Gọi SQL Function IMMUTABLE trên đơn tháng 1/2026',
              sql: `CREATE OR REPLACE FUNCTION ph_doc_net_amt(gross NUMERIC, disc_pct NUMERIC)\nRETURNS NUMERIC LANGUAGE sql IMMUTABLE AS $$\n  SELECT ROUND((gross * (1 - COALESCE(disc_pct, 0) / 100.0))::numeric, 2);\n$$;\n\nSELECT o.order_id, SUM(oi.qty * oi.unit_price) AS gross,\n  ph_doc_net_amt(SUM(oi.qty * oi.unit_price), o.discount_pct) AS net_rev\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nWHERE o.status = 'COMPLETED' AND o.is_test = 0\n  AND o.order_date < DATE '2026-02-01'\nGROUP BY o.order_id, o.discount_pct\nORDER BY o.order_id;`,
              output: {
                cols: ['order_id', 'gross', 'net_rev'],
                rows: [
                  [1001, '2640.00', '2376.00'],
                  [1002, '770.00', '770.00'],
                  [1003, '340.00', '323.00'],
                  [1005, '1000.00', '1000.00']
                ]
              }
            },
            note: {
              kind: 'tip',
              title: 'Chỉ IMMUTABLE mới vào được Expression Index',
              text: 'Nếu muốn đánh Index biểu thức trên hàm tự viết, PostgreSQL bắt buộc hàm đó phải khai báo `IMMUTABLE`. Ngoài ra hàm `RETURNS TABLE (...)` rất tiện khi cần trả nhiều cột như một View có tham số!'
            }
          }
        ],
        quiz: {
          prompt: 'Điền nhãn volatility cho hàm thuần toán học (cùng tham số luôn trả đúng 1 kết quả):',
          code: 'CREATE FUNCTION add_tax(amt NUMERIC) RETURNS NUMERIC LANGUAGE sql ______ AS $$ SELECT amt * 1.1 $$;',
          answer: 'IMMUTABLE',
          hint: 'Nghĩa là bất biến.',
          explain: '`IMMUTABLE` báo cho query planner biết có thể cache/tối ưu kết quả và cho phép dùng trong Expression Index.'
        }
      },
      {
        id: 'pg-plpgsql',
        levelRef: 8,
        title: 'PL/pgSQL (IF/ELSIF, EXCEPTION) & PROCEDURE (CALL)',
        lvl: 'Nâng cao',
        intro: 'Khi SQL thuần không đủ (cần `IF/ELSIF`, vòng lặp, bắt lỗi `EXCEPTION` hay `COMMIT` giữa từng batch), bạn dùng ngôn ngữ thủ tục `PL/pgSQL` và `PROCEDURE`.',
        syntax: `CREATE OR REPLACE PROCEDURE pr_archive_old(p_days INT)\nLANGUAGE plpgsql AS $$\nBEGIN\n  DELETE FROM temp_logs WHERE created_at < NOW() - make_interval(days => p_days);\n  COMMIT;\nEND;\n$$;\n\nCALL pr_archive_old(90);`,
        sections: [
          {
            heading: 'FUNCTION vs PROCEDURE',
            table: {
              headers: ['Tiêu chí', 'FUNCTION', 'PROCEDURE (PG 11+)'],
              rows: [
                ['Cách gọi', 'Trong `SELECT fn(...)`, `WHERE`', 'Gọi riêng bằng lệnh `CALL proc(...)`'],
                ['Trả giá trị?', 'Bắt buộc có `RETURNS` (hoặc `VOID`)', 'Không dùng trong `SELECT` (chỉ có `OUT`/`INOUT`)'],
                ['`COMMIT` / `ROLLBACK` bên trong?', '**Không** được phép', '**Có** (rất hợp chạy batch/backfill lớn)']
              ]
            }
          },
          {
            heading: 'Ví dụ: Phân hạng đơn hàng bằng PL/pgSQL IF / ELSIF',
            text: 'Kết hợp nhánh `IF / ELSIF / ELSE` rõ ràng trong `LANGUAGE plpgsql` để gắn nhãn giá trị đơn.',
            example: {
              title: 'Hàm PL/pgSQL phân loại đơn tháng 1/2026',
              sql: `CREATE OR REPLACE FUNCTION ph_doc_tier_label(p_amt NUMERIC)\nRETURNS TEXT LANGUAGE plpgsql IMMUTABLE AS $$\nBEGIN\n  IF p_amt >= 2000 THEN\n    RETURN 'Lớn';\n  ELSIF p_amt >= 500 THEN\n    RETURN 'Vừa';\n  ELSE\n    RETURN 'Nhỏ';\n  END IF;\nEND;\n$$;\n\nSELECT o.order_id,\n  SUM(oi.qty * oi.unit_price) AS gross,\n  ph_doc_tier_label(SUM(oi.qty * oi.unit_price)) AS phan_hang\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nWHERE o.status = 'COMPLETED' AND o.is_test = 0\n  AND o.order_date < DATE '2026-02-01'\nGROUP BY o.order_id\nORDER BY o.order_id;`,
              output: {
                cols: ['order_id', 'gross', 'phan_hang'],
                rows: [
                  [1001, '2640.00', 'Lớn'],
                  [1002, '770.00', 'Vừa'],
                  [1003, '340.00', 'Nhỏ'],
                  [1005, '1000.00', 'Vừa']
                ]
              }
            },
            note: {
              kind: 'info',
              title: 'Bắt lỗi bằng EXCEPTION',
              text: 'Bên trong khối `BEGIN ... EXCEPTION WHEN division_by_zero THEN RETURN 0; END;`, PostgreSQL ngầm tạo một subtransaction (tương tự `SAVEPOINT`). Tránh bọc trong vòng lặp hàng triệu dòng vì tốn hiệu năng!'
            }
          }
        ],
        quiz: {
          prompt: 'Điền câu lệnh dùng để thực thi một `PROCEDURE` trong PostgreSQL:',
          code: '______ pr_archive_old(90);',
          answer: 'CALL',
          hint: 'Khác SELECT dùng cho Function.',
          explain: 'Trong PostgreSQL, `FUNCTION` gọi qua `SELECT`, còn `PROCEDURE` thực thi qua `CALL`.'
        }
      },
      {
        id: 'pg-triggers',
        levelRef: 8,
        title: 'TRIGGER (BEFORE / AFTER, TG_OP, OLD / NEW)',
        lvl: 'Nâng cao',
        intro: 'Trigger tự động chạy một hàm mỗi khi có `INSERT`, `UPDATE`, hoặc `DELETE` trên bảng — lý tưởng để ghi lịch sử audit hoặc tự cập nhật `updated_at`.',
        syntax: `CREATE TRIGGER trg_log_price\nAFTER UPDATE ON products\nFOR EACH ROW\nEXECUTE FUNCTION fn_log_price();`,
        sections: [
          {
            heading: 'OLD, NEW & TG_OP hoạt động thế nào?',
            table: {
              headers: ['Sự kiện (`TG_OP`)', 'Biến `OLD`', 'Biến `NEW`'],
              rows: [
                ['INSERT', '`NULL`', 'Dòng sắp/vừa chèn'],
                ['UPDATE', 'Dòng trước khi sửa', 'Dòng sau khi sửa'],
                ['DELETE', 'Dòng bị xóa', '`NULL`']
              ]
            }
          },
          {
            heading: 'Ví dụ: Trigger tự ghi audit log khi đổi giá sản phẩm',
            text: 'Bất cứ ai chạy `UPDATE` giá trên `ph_doc_items`, trigger `AFTER UPDATE` tự lưu giá cũ, giá mới và `TG_OP` vào `ph_doc_audit`.',
            example: {
              title: 'Tạo trigger audit và kiểm tra log',
              setup: `CREATE TABLE ph_doc_items (sku TEXT PRIMARY KEY, price NUMERIC(10,2) NOT NULL);\nCREATE TABLE ph_doc_audit (sku TEXT, op TEXT, old_price NUMERIC(10,2), new_price NUMERIC(10,2));\nINSERT INTO ph_doc_items VALUES ('LAP-01', 2400);`,
              sql: `CREATE OR REPLACE FUNCTION ph_doc_log_price()\nRETURNS TRIGGER LANGUAGE plpgsql AS $$\nBEGIN\n  INSERT INTO ph_doc_audit (sku, op, old_price, new_price)\n  VALUES (NEW.sku, TG_OP, OLD.price, NEW.price);\n  RETURN NEW;\nEND;\n$$;\n\nCREATE TRIGGER trg_ph_doc_price\nAFTER UPDATE OF price ON ph_doc_items\nFOR EACH ROW\nWHEN (OLD.price IS DISTINCT FROM NEW.price)\nEXECUTE FUNCTION ph_doc_log_price();\n\nUPDATE ph_doc_items SET price = 2500 WHERE sku = 'LAP-01';\nSELECT * FROM ph_doc_audit;`,
              output: {
                cols: ['sku', 'op', 'old_price', 'new_price'],
                rows: [
                  ['LAP-01', 'UPDATE', '2400.00', '2500.00']
                ]
              }
            },
            note: {
              kind: 'warn',
              title: 'Bẫy RETURN NULL ở BEFORE Trigger',
              text: 'Trong `BEFORE ... FOR EACH ROW` trigger, **quên `RETURN NEW`** (hoặc cố tình `RETURN NULL`) sẽ **âm thầm hủy bỏ** thao tác `INSERT`/`UPDATE` dòng đó mà không ném bất kỳ lỗi nào!'
            }
          }
        ],
        quiz: {
          prompt: 'Điền tên biến đặc biệt trong PL/pgSQL trigger cho biết thao tác đang là `INSERT`, `UPDATE` hay `DELETE`:',
          code: 'INSERT INTO audit_log (action) VALUES (______);',
          answer: 'TG_OP',
          hint: 'Viết tắt của trigger operation.',
          explain: 'Biến hệ thống `TG_OP` luôn chứa chuỗi `\'INSERT\'`, `\'UPDATE\'`, `\'DELETE\'` hoặc `\'TRUNCATE\'`.'
        }
      }
    ]
  },

  /* ======================================================================
   * CHƯƠNG 13 · ETL, Data Warehouse & Advanced DE (5 bài, Level 9–11)
   * ====================================================================== */
  {
    id: 'ch-13',
    name: 'Chương 13 · ETL, Data Warehouse & Advanced DE',
    summary: 'Xây pipeline idempotent (Upsert/MERGE, Watermark), mô hình Star Schema + ROLLUP, SCD Type 2, Sessionization và CDC.',
    levelRef: 9,
    lessons: [
      {
        id: 'pg-upsert-merge',
        levelRef: 9,
        title: 'ON CONFLICT DO UPDATE (IS DISTINCT FROM) & MERGE INTO',
        lvl: 'Nâng cao',
        intro: 'Chạy lại pipeline ETL (retry) không được làm trùng dòng. Upsert (`ON CONFLICT`) và `MERGE INTO` (PG 15+) biến tác vụ nạp dữ liệu thành idempotent.',
        syntax: `-- Idempotent Upsert tránh ghi thừa khi giá trị không đổi\nINSERT INTO dim_prod (sku, price)\nVALUES ('LAP-01', 2400)\nON CONFLICT (sku) DO UPDATE\nSET price = EXCLUDED.price\nWHERE dim_prod.price IS DISTINCT FROM EXCLUDED.price;`,
        sections: [
          {
            heading: 'ON CONFLICT vs MERGE INTO',
            table: {
              headers: ['Tiêu chí', 'INSERT ... ON CONFLICT', 'MERGE INTO (PG 15+)'],
              rows: [
                ['Hành động', 'Chỉ `INSERT` hoặc `UPDATE` / `DO NOTHING`', 'Đầy đủ `INSERT`, `UPDATE` và **`DELETE`** trong 1 lệnh'],
                ['Khóa đối chiếu', 'Bắt buộc có PK / Unique Index', 'Khớp theo bất kỳ điều kiện `ON` nào'],
                ['Độ phổ biến', 'Gọn nhẹ, chuẩn PG mọi bản 9.5+', 'Chuẩn ANSI SQL, cực mạnh cho CDC sync']
              ]
            }
          },
          {
            heading: 'Ví dụ: Upsert thông minh chỉ cập nhật khi có thay đổi',
            text: 'Nhờ `IS DISTINCT FROM`, dòng `MON-01` giống hệt cũ không bị ghi đè vô ích (giảm dead tuples và WAL!).',
            example: {
              title: 'Upsert 3 SKU vào bảng tạm ph_doc_dim_prod',
              setup: `CREATE TABLE ph_doc_dim_prod (sku TEXT PRIMARY KEY, price NUMERIC(10,2));\nINSERT INTO ph_doc_dim_prod VALUES ('LAP-01', 2400), ('MON-01', 650);`,
              sql: `INSERT INTO ph_doc_dim_prod (sku, price) VALUES\n  ('LAP-01', 2500),\n  ('MON-01', 650),\n  ('ACC-01', 120)\nON CONFLICT (sku) DO UPDATE\nSET price = EXCLUDED.price\nWHERE ph_doc_dim_prod.price IS DISTINCT FROM EXCLUDED.price;\n\nSELECT * FROM ph_doc_dim_prod ORDER BY sku;`,
              output: {
                cols: ['sku', 'price'],
                rows: [
                  ['ACC-01', '120.00'],
                  ['LAP-01', '2500.00'],
                  ['MON-01', '650.00']
                ]
              }
            },
            note: {
              kind: 'warn',
              title: 'Trùng khóa ngay trong cùng 1 batch INSERT',
              text: '`ON CONFLICT DO UPDATE` sẽ báo lỗi `ON CONFLICT DO UPDATE command cannot affect row a second time` nếu nguồn `VALUES`/`SELECT` có 2 dòng cùng khóa! Luôn khử trùng nguồn trước khi upsert.'
            }
          }
        ],
        quiz: {
          prompt: 'Điền toán tử so sánh an toàn với `NULL` giúp bỏ qua UPDATE khi dữ liệu cũ và mới giống hệt nhau:',
          code: 'WHERE dim_prod.price ______ EXCLUDED.price;',
          answer: 'IS DISTINCT FROM',
          hint: 'Gồm 3 từ tiếng Anh, bắt đầu bằng IS.',
          explain: 'Khác `<>` (trả về `UNKNOWN` khi gặp `NULL`), `IS DISTINCT FROM` coi hai `NULL` là bằng nhau và khác với mọi giá trị khác.'
        }
      },
      {
        id: 'pg-watermark',
        levelRef: 9,
        title: 'Watermark Incremental, Quarantine & Delete-Insert Backfill',
        lvl: 'Nâng cao',
        intro: 'Quét lại toàn bộ bảng tỷ dòng mỗi giờ rất tốn kém. Watermark chỉ nạp các bản ghi thay đổi sau mốc `last_ts`, kết hợp quarantine dòng lỗi và backfill an toàn.',
        syntax: `-- 1. Chỉ lấy dữ liệu mới hơn watermark (kèm lookback chống sót)\nSELECT o.*\nFROM orders o, etl_watermark w\nWHERE w.job_name = 'orders_inc'\n  AND o.updated_at > w.last_ts - INTERVAL '10 minutes';`,
        sections: [
          {
            heading: '3 mẫu ETL/ELT cốt lõi đi làm',
            table: {
              headers: ['Pattern', 'Cách làm', 'Lợi ích'],
              rows: [
                ['Watermark Incremental', 'Lưu `MAX(updated_at)` vào bảng `etl_watermark` sau khi nạp xong', 'Chỉ xử lý phần dữ liệu mới (delta)'],
                ['Quarantine', 'Đẩy dòng lỗi schema/email/âm vào bảng `_quarantine` kèm `err_reason`', 'Pipeline không chết giữa đêm, dễ kiểm tra lại'],
                ['Delete-Insert Backfill', '`DELETE WHERE order_date = \'2026-03-01\'` rồi `INSERT` lại trong 1 `BEGIN...COMMIT`', 'Chạy lại 10 lần kết quả vẫn y hệt (idempotent)']
              ]
            }
          },
          {
            heading: 'Ví dụ: Lấy delta đơn hợp lệ sau watermark',
            text: 'Bảng `etl_watermark` hiện giữ `last_ts = 2026-02-01 00:00:00+00` cho job `orders_inc`.',
            example: {
              title: 'Lọc các đơn mới hoàn thành kể từ watermark',
              sql: `SELECT o.order_id, o.updated_at,\n  ROUND((SUM(oi.qty * oi.unit_price) * (1 - COALESCE(o.discount_pct, 0) / 100.0))::numeric, 2) AS net_rev\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nJOIN etl_watermark w ON w.job_name = 'orders_inc'\nWHERE o.updated_at > w.last_ts\n  AND o.status = 'COMPLETED' AND o.is_test = 0\nGROUP BY o.order_id, o.updated_at, o.discount_pct\nORDER BY o.updated_at;`,
              output: {
                cols: ['order_id', 'updated_at', 'net_rev'],
                rows: [
                  [1006, '2026-02-02 14:20:00+00', '1728.00'],
                  [1007, '2026-02-03 07:10:00+00', '5389.00'],
                  [1008, '2026-02-04 09:50:00+00', '320.00'],
                  [1009, '2026-02-10 18:05:00+00', '240.00'],
                  [1010, '2026-02-14 12:00:00+00', '1035.00'],
                  [1013, '2026-03-01 09:00:00+00', '2040.00'],
                  [1015, '2026-03-02 15:40:00+00', '620.00'],
                  [1017, '2026-03-05 22:00:00+00', '970.00']
                ]
              }
            },
            note: {
              kind: 'warn',
              title: 'Cập nhật watermark SAU KHI nạp thành công',
              text: 'Chỉ `UPDATE etl_watermark` ở cuối cùng (trong cùng transaction nạp fact). Đồng thời nên lùi `last_ts - INTERVAL \'10 minutes\'` + `ON CONFLICT` để không bỏ lỡ các giao dịch commit trễ.'
            }
          }
        ],
        quiz: {
          prompt: 'Điền lệnh đầu tiên trong mẫu backfill idempotent theo ngày (`______-Insert`):',
          code: "BEGIN;\n  ______ FROM fact_orders WHERE order_date = DATE '2026-03-01';\n  INSERT INTO fact_orders SELECT ...;\nCOMMIT;",
          answer: 'DELETE',
          hint: 'Xóa sạch phân vùng ngày đó trước khi nạp lại.',
          explain: 'Mô hình Delete-Insert trong cùng một transaction đảm bảo dù chạy lại bao nhiêu lần vẫn không bị nhân đôi số liệu.'
        }
      },
      {
        id: 'pg-star-schema',
        levelRef: 10,
        title: 'Star Schema, Fact/Dimension, Grain & ROLLUP/CUBE/GROUPING SETS',
        lvl: 'Nâng cao',
        intro: 'Kho dữ liệu (OLAP) ưu tiên đọc nhanh qua **Star Schema**: bảng `Fact` ở giữa chứa số đo, bao quanh bởi các bảng `Dimension` mô tả ai, ở đâu, khi nào.',
        syntax: `GROUP BY ROLLUP (channel, thang)            -- tổng theo cặp -> theo kênh -> tổng toàn bộ\nGROUP BY CUBE (channel, thang)              -- mọi tổ hợp có thể\nGROUP BY GROUPING SETS ((channel), (thang)) -- tự chọn đúng các nhóm cần tính`,
        sections: [
          {
            heading: 'Nền tảng Star Schema phải rõ',
            bullets: [
              '**Grain (độ mịn)**: Phải tuyên bố ngay từ đầu — *"1 dòng của `fact_orders` = 1 đơn hàng"* (không trộn lẫn cấp đơn hàng với cấp dòng sản phẩm!).',
              '**Fact vs Dimension**: `Fact` dài, chứa khóa ngoại + số đo (`net_revenue`, `qty`); `Dimension` rộng, chứa thuộc tính lọc/nhóm (`city`, `segment`, `category`).',
              '**Natural Key vs Surrogate Key**: `customer_id` từ hệ nguồn là natural key; `scd_id` tự sinh trong DW là surrogate key để lưu được nhiều phiên bản lịch sử.'
            ]
          },
          {
            heading: 'Ví dụ: Báo cáo đa tầng bằng ROLLUP',
            text: '1 câu query duy nhất ra cả doanh thu từng kênh × tháng, tổng từng kênh và tổng cộng toàn công ty (`16811.00`).',
            example: {
              title: 'ROLLUP(channel, thang) trên đơn hợp lệ',
              sql: `WITH base AS (\n  SELECT o.channel,\n    TO_CHAR(o.order_date, 'YYYY-MM') AS thang,\n    SUM(oi.qty * oi.unit_price * (1 - COALESCE(o.discount_pct, 0) / 100.0)) AS net_rev\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'COMPLETED' AND o.is_test = 0\n  GROUP BY o.order_id, o.channel, o.order_date, o.discount_pct\n)\nSELECT\n  CASE WHEN GROUPING(channel) = 1 THEN 'ALL' ELSE channel END AS kenh,\n  CASE WHEN GROUPING(thang) = 1 THEN 'ALL' ELSE thang END AS thang,\n  ROUND(SUM(net_rev)::numeric, 2) AS doanh_thu\nFROM base\nGROUP BY ROLLUP (channel, thang)\nORDER BY GROUPING(channel), channel, GROUPING(thang), thang;`,
              output: {
                cols: ['kenh', 'thang', 'doanh_thu'],
                rows: [
                  ['Ads', '2026-02', '1968.00'],
                  ['Ads', 'ALL', '1968.00'],
                  ['Direct', '2026-01', '3376.00'],
                  ['Direct', '2026-02', '6424.00'],
                  ['Direct', '2026-03', '2660.00'],
                  ['Direct', 'ALL', '12460.00'],
                  ['Partner', '2026-01', '770.00'],
                  ['Partner', '2026-02', '320.00'],
                  ['Partner', 'ALL', '1090.00'],
                  ['Web', '2026-01', '323.00'],
                  ['Web', '2026-03', '970.00'],
                  ['Web', 'ALL', '1293.00'],
                  ['ALL', 'ALL', '16811.00']
                ]
              }
            },
            note: {
              kind: 'warn',
              title: 'Phân biệt NULL tổng hợp vs NULL thật',
              text: 'Ở dòng tổng cộng của `ROLLUP`, PostgreSQL điền `NULL` vào cột bị gộp. Luôn dùng hàm **`GROUPING(col) = 1`** để phân biệt dòng tổng với dữ liệu thật vốn bị `NULL`!'
            }
          }
        ],
        quiz: {
          prompt: 'Điền toán tử `GROUP BY` tạo tự động tổng chi tiết, tổng phụ phân cấp và tổng toàn bộ:',
          code: 'GROUP BY ______ (channel, thang);',
          answer: 'ROLLUP',
          hint: 'Khác CUBE (mọi tổ hợp), toán tử này cuộn theo phân cấp từ phải sang trái.',
          explain: '`ROLLUP(a, b)` sinh 3 cấp nhóm: `(a, b)`, `(a)` và `()` (tổng toàn bộ).'
        }
      },
      {
        id: 'pg-scd2',
        levelRef: 10,
        title: 'SCD Type 1 / 2 / 3 & Bẫy AS-OF Join',
        lvl: 'Nâng cao',
        intro: 'Khách hàng lên hạng từ `VIP` lên `Enterprise`. Nếu ghi đè mất lịch sử, doanh thu tháng trước sẽ bị báo nhầm là của nhóm `Enterprise`!',
        syntax: `-- AS-OF Join chuẩn vào SCD Type 2\nSELECT o.order_id, o.order_date, d.segment\nFROM orders o\nLEFT JOIN dim_customer_scd d\n  ON d.customer_id = o.customer_id\n AND o.order_date BETWEEN d.valid_from AND d.valid_to;`,
        sections: [
          {
            heading: 'So sánh 3 kiểu Slowly Changing Dimension (SCD)',
            table: {
              headers: ['Loại', 'Cách lưu thay đổi', 'Ưu / Nhược'],
              rows: [
                ['SCD Type 1', 'Ghi đè trực tiếp giá trị mới', 'Đơn giản nhưng mất sạch lịch sử cũ'],
                ['SCD Type 2', 'Đóng dòng cũ (`valid_to`), thêm dòng mới (`is_current = 1`)', 'Giữ lịch sử chuẩn xác nhất; cần AS-OF Join'],
                ['SCD Type 3', 'Thêm cột `prev_segment` ngay trên cùng dòng', 'Chỉ nhớ được 1 (hoặc vài) lần đổi gần nhất']
              ]
            }
          },
          {
            heading: 'Ví dụ: AS-OF Join vs lỗi JOIN is_current = 1',
            text: 'Nhìn đơn `1001`, `1005` (khách 1) và `1002` (khách 2): phân khúc **lúc mua** khác hẳn phân khúc hiện tại! Và khách 7 chưa có trong `dim_customer_scd` nên `LEFT JOIN` giữ nguyên dòng đơn `1009`.',
            example: {
              title: 'Đối chiếu hạng khách hàng tại thời điểm mua vs hiện tại',
              sql: `SELECT o.order_id, o.customer_id, o.order_date,\n  d_asof.segment AS seg_luc_mua,\n  d_cur.segment AS seg_hien_tai\nFROM orders o\nLEFT JOIN dim_customer_scd d_asof\n  ON d_asof.customer_id = o.customer_id\n AND o.order_date BETWEEN d_asof.valid_from AND d_asof.valid_to\nLEFT JOIN dim_customer_scd d_cur\n  ON d_cur.customer_id = o.customer_id\n AND d_cur.is_current = 1\nWHERE o.status = 'COMPLETED' AND o.is_test = 0\nORDER BY o.order_id;`,
              output: {
                cols: ['order_id', 'customer_id', 'order_date', 'seg_luc_mua', 'seg_hien_tai'],
                rows: [
                  [1001, 1, '2026-01-05', 'VIP', 'Enterprise'],
                  [1002, 2, '2026-01-06', 'Standard', 'VIP'],
                  [1003, 3, '2026-01-12', 'Standard', 'Standard'],
                  [1005, 1, '2026-01-20', 'VIP', 'Enterprise'],
                  [1006, 5, '2026-02-02', 'VIP', 'VIP'],
                  [1007, 6, '2026-02-03', 'Enterprise', 'Enterprise'],
                  [1008, 2, '2026-02-04', 'VIP', 'VIP'],
                  [1009, 7, '2026-02-10', null, null],
                  [1010, 1, '2026-02-14', 'Enterprise', 'Enterprise'],
                  [1013, 6, '2026-03-01', 'Enterprise', 'Enterprise'],
                  [1015, 6, '2026-03-02', 'Enterprise', 'Enterprise'],
                  [1017, 2, '2026-03-05', 'VIP', 'VIP']
                ]
              }
            },
            note: {
              kind: 'warn',
              title: 'Quên lọc ngày khi JOIN SCD2',
              text: 'Nếu bạn chỉ viết `JOIN dim_customer_scd d ON d.customer_id = o.customer_id`, khách 1 có 2 phiên bản sẽ làm **mỗi đơn của khách 1 nhân đôi** và tổng doanh thu bị thổi phồng!'
            }
          }
        ],
        quiz: {
          prompt: 'Điền toán tử nối khoảng hiệu lực thời gian trong điều kiện AS-OF Join với bảng SCD Type 2:',
          code: 'AND o.order_date ______ d.valid_from AND d.valid_to',
          answer: 'BETWEEN',
          hint: 'Kiểm tra nằm trong khoảng từ valid_from đến valid_to.',
          explain: '`BETWEEN valid_from AND valid_to` đảm bảo khớp đúng 1 phiên bản lịch sử duy nhất đang hiệu lực tại ngày đặt đơn.'
        }
      },
      {
        id: 'pg-adv-de',
        levelRef: 11,
        title: 'Gaps & Islands, Sessionization, CDC & Partitioning',
        lvl: 'Nâng cao',
        intro: 'Bốn bài toán phỏng vấn và thực chiến Data Engineer kinh điển nhất đều xoay quanh Window Functions, khử trùng theo `LSN` và phân vùng bảng lớn.',
        syntax: `-- Declarative Partitioning (PostgreSQL)\nCREATE TABLE fact_orders_p (\n  order_id INT NOT NULL,\n  order_date DATE NOT NULL,\n  net_revenue NUMERIC(10,2)\n) PARTITION BY RANGE (order_date);\n\nCREATE TABLE fact_orders_2026_03\n  PARTITION OF fact_orders_p\n  FOR VALUES FROM ('2026-03-01') TO ('2026-04-01');`,
        sections: [
          {
            heading: 'Tóm tắt 4 kỹ thuật nâng cao',
            table: {
              headers: ['Kỹ thuật', 'Ý tưởng cốt lõi'],
              rows: [
                ['Gaps & Islands', 'Trừ `order_date - ROW_NUMBER()::int` -> các ngày liên tiếp cho ra **cùng 1 khóa nhóm**'],
                ['Sessionization', 'Dùng `LAG(event_time)` -> nếu khoảng nghỉ > 30 phút thì bật cờ `1`, rồi `SUM() OVER`'],
                ['CDC Log Replay', 'Giữ bản ghi có `lsn` lớn nhất theo khóa chính (`op`: `I`/`U`/`D`)'],
                ['Partitioning', 'Chia bảng lớn theo `RANGE`/`LIST`/`HASH` để PostgreSQL bật **Partition Pruning**']
              ]
            }
          },
          {
            heading: 'Ví dụ 1: Gaps & Islands — Chuỗi ngày liên tục có đơn',
            text: 'Tìm các "đảo" ngày liên tiếp có đơn hàng hoàn thành (ví dụ `02/02`–`04/02` dài 3 ngày!).',
            example: {
              title: 'Gom đảo ngày có đơn hợp lệ bằng DATE - ROW_NUMBER',
              sql: `WITH distinct_days AS (\n  SELECT DISTINCT order_date\n  FROM orders\n  WHERE status = 'COMPLETED' AND is_test = 0\n),\nislands AS (\n  SELECT order_date,\n    order_date - (ROW_NUMBER() OVER (ORDER BY order_date))::int AS grp\n  FROM distinct_days\n)\nSELECT MIN(order_date) AS tu_ngay,\n  MAX(order_date) AS den_ngay,\n  COUNT(*) AS so_ngay_lien_tiep\nFROM islands\nGROUP BY grp\nORDER BY tu_ngay;`,
              output: {
                cols: ['tu_ngay', 'den_ngay', 'so_ngay_lien_tiep'],
                rows: [
                  ['2026-01-05', '2026-01-06', 2],
                  ['2026-01-12', '2026-01-12', 1],
                  ['2026-01-20', '2026-01-20', 1],
                  ['2026-02-02', '2026-02-04', 3],
                  ['2026-02-10', '2026-02-10', 1],
                  ['2026-02-14', '2026-02-14', 1],
                  ['2026-03-01', '2026-03-02', 2],
                  ['2026-03-05', '2026-03-05', 1]
                ]
              }
            }
          },
          {
            heading: 'Ví dụ 2: Sessionization (cắt phiên khi nghỉ > 30 phút)',
            text: 'Khách 5 có 2 event cùng `session_id = s04` nhưng cách nhau 45 phút (`14:00` vs `14:45`) nên phải tách thành **2 phiên riêng**!',
            example: {
              title: 'Tách session 30 phút cho khách 1 và khách 5',
              sql: `WITH flagged AS (\n  SELECT customer_id, event_id, event_time, event_name,\n    CASE WHEN event_time - LAG(event_time) OVER (PARTITION BY customer_id ORDER BY event_time, event_id) > INTERVAL '30 minutes'\n           OR LAG(event_time) OVER (PARTITION BY customer_id ORDER BY event_time, event_id) IS NULL\n         THEN 1 ELSE 0 END AS is_new_sess\n  FROM app_events\n  WHERE customer_id IN (1, 5)\n)\nSELECT customer_id, event_id, event_name,\n  SUM(is_new_sess) OVER (PARTITION BY customer_id ORDER BY event_time, event_id) AS sess_num\nFROM flagged\nORDER BY customer_id, event_time, event_id;`,
              output: {
                cols: ['customer_id', 'event_id', 'event_name', 'sess_num'],
                rows: [
                  [1, 1, 'view_item', 1],
                  [1, 2, 'add_to_cart', 1],
                  [1, 3, 'purchase', 1],
                  [1, 4, 'purchase', 1],
                  [5, 10, 'view_item', 1],
                  [5, 11, 'view_item', 2]
                ]
              }
            }
          },
          {
            heading: 'Ví dụ 3: Khử trùng CDC theo LSN mới nhất',
            text: 'Trong `cdc_events`, khách 3 bị sửa 2 lần (`lsn = 101` và `102`). Ta chỉ giữ `lsn` lớn nhất để áp vào bảng đích.',
            example: {
              title: 'Lấy trạng thái CDC cuối cùng của mỗi customer_id',
              sql: `WITH latest AS (\n  SELECT *, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY lsn DESC) AS rn\n  FROM cdc_events\n)\nSELECT lsn, op, customer_id, full_name, segment\nFROM latest\nWHERE rn = 1\nORDER BY customer_id;`,
              output: {
                cols: ['lsn', 'op', 'customer_id', 'full_name', 'segment'],
                rows: [
                  [102, 'U', 3, 'Quốc Huy', 'Enterprise'],
                  [103, 'D', 8, 'Gia Bảo', 'Standard'],
                  [104, 'I', 11, 'Hải Đăng', 'VIP']
                ]
              }
            },
            note: {
              kind: 'tip',
              title: 'Mẹo Partition Pruning',
              text: 'Khi phân vùng theo `order_date`, mọi câu query phải lọc **trực tiếp cột `order_date`** (SARGable!) thì PostgreSQL mới bỏ qua được các phân vùng cũ không liên quan.'
            }
          }
        ],
        quiz: {
          prompt: 'Điền hàm Window lấy thời điểm của event NGAY TRƯỚC ĐÓ để tính khoảng nghỉ 30 phút:',
          code: 'SELECT event_time - ______(event_time) OVER (PARTITION BY customer_id ORDER BY event_time) FROM app_events;',
          answer: 'LAG',
          hint: 'Ngược với LEAD (dòng tiếp theo).',
          explain: '`LAG()` lấy giá trị ở dòng liền trước trong cùng partition; `LEAD()` lấy dòng liền sau.'
        }
      }
    ]
  },

  /* ======================================================================
   * CHƯƠNG 14 · Bảng Tra cứu Nhanh (Reference) (2 bài)
   * ====================================================================== */
  {
    id: 'ch-14',
    name: 'Chương 14 · Bảng Tra cứu Nhanh (Reference)',
    summary: 'Cẩm nang hàm & toán tử đi làm mỗi ngày và Top 12 bẫy phỏng vấn / production cần tránh bằng mọi giá.',
    lessons: [
      {
        id: 'pg-ref-cheatsheet',
        title: 'Tra cứu nhanh Hàm & Toán tử PostgreSQL đi làm',
        lvl: 'Cơ bản',
        intro: 'Đánh dấu trang này để tra nhanh mỗi khi chuyển qua lại giữa PostgreSQL, MySQL, BigQuery hoặc ôn trước buổi phỏng vấn!',
        sections: [
          {
            heading: '1. Ngày giờ & Chuỗi',
            table: {
              headers: ['Cần làm', 'Cú pháp PostgreSQL'],
              rows: [
                ['Gom về đầu tháng / tuần', '`DATE_TRUNC(\'month\', col)` / `\'week\'`'],
                ['Đổi UTC sang giờ VN', '`ts AT TIME ZONE \'Asia/Ho_Chi_Minh\'`'],
                ['Tạo dãy ngày liên tục', '`generate_series(d1, d2, \'1 day\'::interval)::date`'],
                ['Định dạng ngày / tách năm', '`TO_CHAR(d, \'YYYY-MM\')` / `EXTRACT(YEAR FROM d)::int`'],
                ['Làm sạch email / tách domain', '`LOWER(TRIM(email))` / `SPLIT_PART(email, \'@\', 2)`'],
                ['Khớp / xóa Regex', '`col ~* pat` / `regexp_replace(col, pat, \'\', \'g\')`']
              ]
            }
          },
          {
            heading: '2. JSONB & ARRAY',
            table: {
              headers: ['Cần làm', 'Cú pháp PostgreSQL'],
              rows: [
                ['Đọc key JSONB ra TEXT', '`payload->>\'key\'` (ép kiểu `(payload->>\'n\')::int`)'],
                ['Kiểm tra chứa / có key', '`payload @> \'{"a":1}\'::jsonb` / `payload ? \'retry\'`'],
                ['Gom / bung JSONB array', '`jsonb_agg(x)` / `jsonb_array_elements_text(arr)`'],
                ['Gom / bung ARRAY', '`ARRAY_AGG(x ORDER BY x)` / `UNNEST(arr) WITH ORDINALITY`'],
                ['Chuỗi ↔ mảng / giao nhau', '`STRING_TO_ARRAY` / `ARRAY_TO_STRING` / `&&`, `@>`']
              ]
            }
          },
          {
            heading: '3. NULL, Số học & ETL',
            table: {
              headers: ['Cần làm', 'Cú pháp PostgreSQL'],
              rows: [
                ['Tránh chia cho 0', '`num::numeric / NULLIF(den, 0)`'],
                ['Làm tròn float an toàn', '`ROUND(val::numeric, 2)`'],
                ['Thay `NULL` bằng mặc định', '`COALESCE(bonus, 0)`'],
                ['So sánh an toàn với `NULL`', '`a IS DISTINCT FROM b`'],
                ['Xếp hạng / dedup mới nhất', '`ROW_NUMBER() OVER (PARTITION BY id ORDER BY ts DESC)`'],
                ['Upsert tránh ghi thừa', '`ON CONFLICT (id) DO UPDATE SET ... WHERE t.v IS DISTINCT FROM EXCLUDED.v`']
              ]
            }
          },
          {
            heading: 'Ví dụ tổng hợp: Top 5 khách hàng theo doanh thu thuần',
            example: {
              title: 'Kết hợp JOIN, làm sạch email, ROUND::numeric',
              sql: `WITH order_rev AS (\n  SELECT o.order_id, o.customer_id, o.order_date,\n    SUM(oi.qty * oi.unit_price) * (1 - COALESCE(o.discount_pct, 0) / 100.0) AS net_rev\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'COMPLETED' AND o.is_test = 0\n  GROUP BY o.order_id, o.customer_id, o.order_date, o.discount_pct\n)\nSELECT c.customer_id, c.full_name,\n  LOWER(TRIM(c.email)) AS email_sach,\n  COUNT(*) AS so_don,\n  ROUND(SUM(r.net_rev)::numeric, 2) AS tong_net,\n  MAX(r.order_date) AS don_gan_nhat\nFROM order_rev r\nJOIN customers c ON c.customer_id = r.customer_id\nGROUP BY c.customer_id, c.full_name, c.email\nORDER BY tong_net DESC\nLIMIT 5;`,
              output: {
                cols: ['customer_id', 'full_name', 'email_sach', 'so_don', 'tong_net', 'don_gan_nhat'],
                rows: [
                  [6, 'Khánh Linh', 'linh.dang@corp.vn', 3, '8049.00', '2026-03-02'],
                  [1, 'Minh An', 'an.nguyen@gmail.com', 3, '4411.00', '2026-02-14'],
                  [2, 'Thu Trang', 'trang.tran@corp.vn', 3, '2060.00', '2026-03-05'],
                  [5, 'Hoàng Nam', 'nam.vo@outlook.com', 1, '1728.00', '2026-02-02'],
                  [3, 'Quốc Huy', 'huy.le@yahoo.com', 1, '323.00', '2026-01-12']
                ]
              }
            },
            note: {
              kind: 'tip',
              title: 'Mẹo đọc nhanh',
              text: 'Nhớ 3 trụ cột PostgreSQL sạch: luôn tách bước bằng **CTE**, tính toán tiền tệ bằng **`NUMERIC`**, và lưu mốc thời điểm bằng **`TIMESTAMPTZ`**!'
            }
          }
        ],
        quiz: {
          prompt: 'Điền hàm chống lỗi chia cho 0 bằng cách biến số `0` ở mẫu thành `NULL`:',
          code: 'SELECT revenue::numeric / ______(orders_cnt, 0) FROM kpi_daily;',
          answer: 'NULLIF',
          hint: 'Trả NULL nếu 2 tham số bằng nhau.',
          explain: '`NULLIF(x, 0)` trả về `NULL` khi `x = 0`, khiến phép chia trả `NULL` an toàn thay vì crash.'
        }
      },
      {
        id: 'pg-ref-traps',
        title: 'Top 12 Bẫy Phỏng vấn & Production PostgreSQL',
        lvl: 'Nâng cao',
        intro: 'Hầu hết bug sai số báo cáo và sự cố treo database đều rơi vào đúng 12 cái bẫy quen thuộc này.',
        sections: [
          {
            heading: 'Danh sách 12 bẫy kinh điển & cách sửa chuẩn',
            table: {
              headers: ['# · Bẫy', 'Hậu quả / Lỗi', 'Cách sửa chuẩn'],
              rows: [
                ['1. Chia số nguyên', '`1 / 2` ra `0` thay vì `0.5`', 'Dùng `1.0 / 2` hoặc ép `::numeric`'],
                ['2. `ROUND(float, 2)`', 'Lỗi `function round(double precision, integer) does not exist`', 'Ép `ROUND(val::numeric, 2)`'],
                ['3. `NOT IN (subquery)` có `NULL`', 'Trả về **0 dòng** một cách bí ẩn', 'Dùng `NOT EXISTS` hoặc lọc `IS NOT NULL`'],
                ['4. `COUNT(col)` vs `COUNT(*)`', 'Bỏ qua dòng `NULL`, làm sai mẫu số trung bình/tỷ lệ', 'Đếm dòng dùng `COUNT(*)`; `AVG(COALESCE(col, 0))` nếu tính cả 0'],
                ['5. Lọc bảng phải trong `WHERE`', 'Biến `LEFT JOIN` thành `INNER JOIN` mất khách chưa mua', 'Đưa điều kiện bảng phải lên mệnh đề `ON`'],
                ['6. JOIN Fan-out', 'Ghép 1-N trước khi `SUM` gây nhân đôi doanh thu', 'Gom `GROUP BY` đúng grain trước khi JOIN'],
                ['7. `BETWEEN` trên `TIMESTAMPTZ`', 'Mất sạch dữ liệu từ `00:00:01` ngày cuối', 'Dùng `>= start AND < next_day`'],
                ['8. `WHERE` bọc hàm lên cột', 'Mất B-Tree Index, ép `Seq Scan` toàn bảng', 'Viết SARGable hoặc tạo Expression Index'],
                ['9. `ON CONFLICT` trùng batch', 'Báo lỗi `cannot affect row a second time`', 'Khử trùng nguồn bằng `ROW_NUMBER()` trước khi upsert'],
                ['10. SCD2 thiếu lọc ngày', 'Nhân đôi dòng Fact cho khách có nhiều phiên bản', 'Luôn `BETWEEN valid_from AND valid_to` hoặc `is_current = 1`'],
                ['11. `EXPLAIN ANALYZE` DML', 'Chạy xóa/sửa **thật** trên production!', 'Luôn bọc `BEGIN; EXPLAIN ANALYZE ...; ROLLBACK;`'],
                ['12. `ALTER TABLE` thiếu timeout', 'Chờ khóa `ACCESS EXCLUSIVE` làm kẹt cả ứng dụng', 'Luôn `SET LOCAL lock_timeout = \'3s\';` trước DDL']
              ]
            }
          },
          {
            heading: 'Ví dụ: So sánh trực tiếp 3 bẫy số học & NULL trên employees',
            text: 'Chạy 1 dòng duy nhất để thấy sự chênh lệch rõ ràng giữa `1/2` vs `1.0/2`, `COUNT(*)` vs `COUNT(bonus)`, và `AVG(bonus)` vs `AVG(COALESCE(bonus, 0))`.',
            example: {
              title: 'Minh họa chia nguyên, NULLIF, COUNT và AVG trên employees',
              sql: `SELECT\n  1 / 2 AS chia_nguyen_sai,\n  ROUND(1.0 / 2, 2) AS chia_thap_phan_dung,\n  COUNT(*) AS tong_nv,\n  COUNT(bonus) AS nv_co_thuong,\n  ROUND(AVG(bonus)::numeric, 2) AS avg_bo_qua_null,\n  ROUND(AVG(COALESCE(bonus, 0))::numeric, 2) AS avg_co_tinh_0,\n  ROUND((100::numeric / NULLIF(0, 0)), 2) AS chia_0_an_toan\nFROM employees;`,
              output: {
                cols: ['chia_nguyen_sai', 'chia_thap_phan_dung', 'tong_nv', 'nv_co_thuong', 'avg_bo_qua_null', 'avg_co_tinh_0', 'chia_0_an_toan'],
                rows: [
                  [0, '0.50', 12, 9, '688.89', '516.67', null]
                ]
              }
            },
            note: {
              kind: 'warn',
              title: 'Quy tắc debug số liệu sai 80/20',
              text: 'Khi sếp báo số lệch trên dashboard, hãy kiểm tra 3 thứ đầu tiên trước khi đọc sâu logic: **(1) Ngữ nghĩa `NULL`**, **(2) Fan-out do `JOIN`**, và **(3) Lệch múi giờ UTC vs +07**.'
            }
          }
        ],
        quiz: {
          prompt: 'Điền toán tử thay thế `NOT IN (subquery)` để không bao giờ bị bẫy trả về 0 dòng khi tập con có `NULL`:',
          code: 'SELECT * FROM customers c WHERE ______ (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id);',
          answer: 'NOT EXISTS',
          hint: 'Gồm 2 từ tiếng Anh, kiểm tra sự tồn tại.',
          explain: '`NOT EXISTS` an toàn tuyệt đối với `NULL` và thường được PostgreSQL tối ưu bằng Anti Join nhanh hơn.'
        }
      }
    ]
  }
];
