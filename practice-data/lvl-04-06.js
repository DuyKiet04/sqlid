'use strict';
/* Đợt 2: Full kiến thức & 45 bài tập PostgreSQL (Level 4, Level 5, Level 6) — đủ 5 dạng: Dễ, Trung bình, Nâng cao, Tổng hợp, Thực tế */

window.PRACTICE_CHUNKS['lvl-04-06'] = {
  theory: {
    4: {
      headline: 'Level 4 · Window Functions: Phân tích theo nhóm mà KHÔNG mất từng dòng',
      sections: [
        {
          title: '1. Tư duy khác biệt: OVER() vs GROUP BY',
          paragraphs: [
            '`GROUP BY` **gộp nát các dòng chi tiết** thành 1 dòng cho mỗi nhóm. **`Window Function` (`func() OVER (...)`)** giữ nguyên **toàn bộ số dòng gốc**, đồng thời nhìn sang các dòng khác trong cùng cửa sổ (`PARTITION BY`) để đánh số, xếp hạng, so dòng trước/sau hoặc tính lũy kế!',
            'Thứ tự thực thi: Window Function chạy **sau `WHERE`, `GROUP BY`, `HAVING`**, nhưng **trước `ORDER BY` và `LIMIT`** — vì vậy **KHÔNG lọc trực tiếp `WHERE rn = 1` được**, phải bọc qua **CTE** (hoặc subquery)!'
          ],
          code: "SELECT order_id, customer_id, order_date,\n  ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date, order_id) AS ord_seq,\n  COUNT(*) OVER (PARTITION BY customer_id) AS tong_don_khach\nFROM orders\nWHERE status = 'COMPLETED' AND is_test = 0;"
        },
        {
          title: '2. So sánh các nhóm Window Functions cốt lõi',
          table: {
            headers: ['Nhóm hàm', 'Đại diện', 'Lưu ý quan trọng'],
            rows: [
              ['Xếp hạng', 'ROW_NUMBER / RANK / DENSE_RANK / NTILE(n)', 'Với [100,100,90]: ROW=1,2,3 · RANK=1,1,3 · DENSE=1,1,2'],
              ['So dòng trước/sau', 'LAG(x, n, def) / LEAD(x, n, def)', 'Cực mạnh cho MoM, YoY, gap giữa 2 event'],
              ['Đầu / cuối cửa sổ', 'FIRST_VALUE / LAST_VALUE', 'LAST_VALUE BẮT BUỘC khai báo UNBOUNDED FOLLOWING!'],
              ['Gộp trượt', 'SUM / AVG / COUNT / MIN / MAX OVER (...)', 'Chạy tổng lũy kế (running total) & moving average']
            ]
          }
        },
        {
          title: '3. Window Frame: Bẫy `ROWS` vs `RANGE` & `LAST_VALUE`',
          paragraphs: [
            'Khi có `ORDER BY` trong `OVER (...)`, khung mặc định của PostgreSQL là **`RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`**. Điều này gây ra 2 bẫy lớn:',
            '1) **`LAST_VALUE()`** chỉ nhìn tới dòng hiện tại nên trả nhầm chính dòng đó! Phải viết rõ **`ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING`**.',
            '2) **`RANGE`** gộp tất cả các dòng **đồng hạng `ORDER BY`** vào chung 1 bước (khi tính running total có ngày/giá trị trùng nhau, kết quả sẽ nhảy cục!). Muốn cộng từng dòng một, luôn chỉ rõ **`ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`**.'
          ],
          code: "SELECT order_date, order_id, gross_rev,\n  SUM(gross_rev) OVER (ORDER BY order_date, order_id\n    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS luy_ke,\n  AVG(gross_rev) OVER (ORDER BY order_date, order_id\n    ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS ma_3_don\nFROM order_rev;"
        }
      ]
    },
    5: {
      headline: 'Level 5 · Date/Time, Data Cleaning, JSONB & ARRAY (PostgreSQL)',
      sections: [
        {
          title: '1. Thời gian chuẩn Production: TIMESTAMPTZ & Lọc nửa mở SARGable',
          paragraphs: [
            'Luôn lưu sự kiện/giao dịch bằng **`TIMESTAMPTZ`** (PostgreSQL lưu UTC bên trong và tự quy đổi theo múi giờ khi đọc bằng `AT TIME ZONE \'Asia/Ho_Chi_Minh\'`). Tránh `TIMESTAMP` không múi giờ vì rất dễ lệch 7 tiếng giữa server UTC và báo cáo VN!',
            '**Nguyên tắc SARGable**: đừng viết `WHERE DATE_TRUNC(\'month\', order_date) = \'2026-02-01\'` (làm vô hiệu B-Tree Index!). Hãy viết khoảng nửa mở **`WHERE order_date >= DATE \'2026-02-01\' AND order_date < DATE \'2026-03-01\'`**.'
          ],
          table: {
            headers: ['Hàm / Biểu thức', 'Mục đích', 'Ví dụ'],
            rows: [
              ["DATE_TRUNC('month', d)", 'Cắt về đầu tháng/tuần/ngày/giờ', "DATE_TRUNC('month', order_date)::date"],
              ["EXTRACT(ISODOW FROM d)", 'Tách thứ (1=T2..7=CN), năm, quý', "EXTRACT(HOUR FROM ts AT TIME ZONE 'Asia/Ho_Chi_Minh')"],
              ["AGE(ts1, ts2)", 'Khoảng cách năm/tháng/ngày chuẩn lịch', "AGE(DATE '2026-03-15', hire_date)"],
              ["TO_CHAR(d, 'YYYY-MM')", 'Format hiển thị chuỗi', "TO_CHAR(order_date, 'YYYY-MM')"],
              ["GENERATE_SERIES(a, b, step)", 'Sinh Date Spine lấp ngày trống', "generate_series(DATE '2026-03-01', DATE '2026-03-10', '1 day')"]
            ]
          }
        },
        {
          title: '2. Làm sạch dữ liệu bẩn (ETL Cleaning) & Khử trùng bằng DISTINCT ON',
          bullets: [
            'Chuẩn hóa text: `LOWER(TRIM(email))`, `UPPER(TRIM(status))`, `NULLIF(TRIM(col), \'\')`, kiểm tra định dạng bằng regex `~*` (`customer_email ~* \'^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$\'`).',
            '**`DISTINCT ON (key)`**: đặc sản PostgreSQL khử trùng cực gọn — quy tắc bắt buộc: các cột trong `DISTINCT ON (...)` **phải đứng đầu** trong `ORDER BY key, tie_breaker DESC`!'
          ],
          code: "SELECT DISTINCT ON (order_ref) order_ref, LOWER(TRIM(customer_email)) AS email,\n  raw_amount, UPPER(TRIM(raw_status)) AS status, ingested_at\nFROM raw_orders_dirty\nWHERE raw_amount > 0 AND customer_email ~ '@'\nORDER BY order_ref, ingested_at DESC;"
        },
        {
          title: '3. JSONB & ARRAY trong dữ liệu API / Event Log',
          paragraphs: [
            'Phân biệt toán tử JSONB: **`->`** trả về `JSONB` (để truy sâu tiếp hoặc lọc **`@>`** ăn **GIN Index**!), còn **`->>`** trả về **`TEXT`** (để hiển thị, `GROUP BY` hoặc ép `::int`). Với mảng `ARRAY`, dùng `STRING_TO_ARRAY` + **`UNNEST(...) WITH ORDINALITY`** để bung thành nhiều dòng có giữ đúng vị trí phần tử.'
          ],
          code: "SELECT payload->>'utm_source' AS utm,\n  COUNT(*) AS cnt\nFROM app_events\nWHERE payload @> '{\"device\": \"desktop\"}'\nGROUP BY 1;"
        }
      ]
    },
    6: {
      headline: 'Level 6 · Database Fundamentals: Constraints, ACID, Transaction & Locks',
      sections: [
        {
          title: '1. Bảo vệ chất lượng dữ liệu ngay ở tầng Schema (Constraints)',
          table: {
            headers: ['Constraint', 'Tác dụng', 'Mẹo PostgreSQL thực chiến'],
            rows: [
              ['PRIMARY KEY', 'Định danh duy nhất, tự NOT NULL + B-Tree Index', 'Ưu tiên INT GENERATED ALWAYS AS IDENTITY'],
              ['FOREIGN KEY', 'Toàn vẹn tham chiếu cha-con', 'PG KHÔNG tự tạo index cho cột FK — nhớ tự đánh index!'],
              ['UNIQUE', 'Chống trùng giá trị', 'PG15+ có UNIQUE NULLS NOT DISTINCT để chặn 2 NULL trùng nhau'],
              ['CHECK (...)', 'Kiểm tra domain rule (giá > 0, % 0..100)', 'CHECK (qty > 0), CHECK (valid_to > valid_from)'],
              ['NOT NULL / DEFAULT', 'Chặn thiếu & tự gán mặc định', 'Thêm cột DEFAULT trên PG11+ là metadata-only (siêu nhanh)']
            ]
          }
        },
        {
          title: '2. Transaction, SAVEPOINT & ACID trong PostgreSQL',
          paragraphs: [
            'Trong PostgreSQL, **ngay cả DDL (`CREATE`, `ALTER`, `DROP TABLE`) cũng chạy trong Transaction và `ROLLBACK` được!** (`BEGIN ... COMMIT / ROLLBACK`).',
            '**`SAVEPOINT`** cho phép rollback cục bộ một dòng/bước lỗi giữa batch dài mà không mất toàn bộ công việc hợp lệ phía trước.',
            '**ACID**: *Atomicity* (được ăn cả, ngã về không) · *Consistency* (giữ nguyên mọi constraint) · *Isolation* (cô lập giao dịch song song qua **MVCC**) · *Durability* (ghi WAL trước khi báo COMMIT).'
          ],
          code: "BEGIN;\n  UPDATE tmp_accounts SET balance = balance - 200 WHERE id = 1;\n  SAVEPOINT sp_after_debit;\n  -- nếu bước sau lỗi: ROLLBACK TO SAVEPOINT sp_after_debit;\n  UPDATE tmp_accounts SET balance = balance + 200 WHERE id = 2;\nCOMMIT;"
        },
        {
          title: '3. Isolation Levels, Locks & Deadlock (Timeline Session A ↔ Session B)',
          paragraphs: [
            '*(Lưu ý: PGlite WASM chạy 1 kết nối nên không mở 2 session đồng thời được — bảng dưới đây là tình huống thực tế bạn cần nắm vững khi đi làm trên PostgreSQL Server!)*'
          ],
          table: {
            headers: ['Hiện tượng / Mức Isolation', 'Kịch bản Session A ↔ Session B', 'Cách xử lý chuẩn PG'],
            rows: [
              ['Read Committed (mặc định PG)', 'A đọc lần 1 = 100, B COMMIT sửa 200, A đọc lần 2 = 200 (Non-repeatable read)', 'Ổn cho CRUD; báo cáo cần nhất quán dùng Repeatable Read'],
              ['Repeatable Read', 'A luôn thấy snapshot tại thời điểm đầu TX; 2 TX cùng sửa 1 dòng -> lỗi serialization', 'Bắt lỗi & retry giao dịch'],
              ['Lock Queue Blocking', 'A chạy SELECT chậm 5p -> B đòi ALTER TABLE (ACCESS EXCLUSIVE) -> chặn toàn bộ C, D phía sau!', 'Luôn đặt SET LOCAL lock_timeout = \'3s\' trước DDL!'],
              ['Deadlock', 'A khóa dòng 1 chờ dòng 2, B khóa dòng 2 chờ dòng 1 -> PG tự kill 1 TX sau deadlock_timeout (1s)', 'Luôn UPDATE các dòng theo CÙNG 1 THỨ TỰ ID (ORDER BY id)']
            ]
          }
        }
      ]
    }
  },

  problems: [
    /* ================= LEVEL 4: WINDOW FUNCTIONS (15 bài) ================= */
    {
      id: 'L4-E1', level: 4, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Đánh số thứ tự đơn hàng của từng khách (ROW_NUMBER)',
      tags: ['ROW_NUMBER', 'PARTITION BY'],
      tables: ['orders'],
      prompt: 'Với các đơn `COMPLETED & is_test = 0`, đánh số thứ tự đơn mua (`ord_seq`: 1, 2, 3...) theo thời gian của từng `customer_id`. Trả về `customer_id, order_id, order_date, ord_seq`, sắp xếp `customer_id ASC, ord_seq ASC`.',
      edgeCases: 'Thêm `order_id` vào `ORDER BY` trong `OVER (...)` để đảm bảo thứ tự xác định nếu 1 khách đặt 2 đơn cùng ngày.',
      hints: ['ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date, order_id) AS ord_seq'],
      starter: "SELECT customer_id, order_id, order_date\nFROM orders\nWHERE status = 'COMPLETED' AND is_test = 0\n",
      solution: `SELECT customer_id, order_id, order_date,\n  ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date, order_id) AS ord_seq\nFROM orders\nWHERE status = 'COMPLETED' AND is_test = 0\nORDER BY customer_id ASC, ord_seq ASC;`,
      explanation: '`PARTITION BY customer_id` tách cửa sổ riêng cho mỗi khách và reset bộ đếm `ROW_NUMBER()` về 1.'
    },
    {
      id: 'L4-E2', level: 4, diff: 'easy', type: 'query', orderMatters: true,
      title: 'So sánh ROW_NUMBER vs RANK vs DENSE_RANK trên bảng lương',
      tags: ['ROW_NUMBER', 'RANK', 'DENSE_RANK'],
      tables: ['employees'],
      prompt: 'Với nhân viên active (`is_active = 1`), xếp hạng lương giảm dần (`salary DESC, emp_id ASC` cho `ROW_NUMBER`, `salary DESC` cho `RANK` & `DENSE_RANK`). Trả về `emp_id, full_name, salary, rn, rnk, drnk`, sắp xếp `salary DESC, emp_id ASC`.',
      edgeCases: 'Để ý 2 nhân viên lương `2600` (`emp_id 5, 6`) để thấy rõ sự khác biệt giữa `RANK` (nhảy số) và `DENSE_RANK` (liền mạch)!',
      hints: ['Dùng 3 hàm OVER (...) song song trong cùng SELECT.'],
      starter: 'SELECT emp_id, full_name, salary\nFROM employees\nWHERE is_active = 1\n',
      solution: `SELECT emp_id, full_name, salary,\n  ROW_NUMBER() OVER (ORDER BY salary DESC, emp_id ASC) AS rn,\n  RANK() OVER (ORDER BY salary DESC) AS rnk,\n  DENSE_RANK() OVER (ORDER BY salary DESC) AS drnk\nFROM employees\nWHERE is_active = 1\nORDER BY salary DESC, emp_id ASC;`,
      explanation: 'Khi gặp đồng hạng `2600`, `RANK` nhảy cóc còn `DENSE_RANK` giữ số hạng liên tiếp.'
    },
    {
      id: 'L4-E3', level: 4, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Tỷ trọng lương từng nhân viên trong toàn công ty (SUM OVER)',
      tags: ['SUM OVER', 'ROUND'],
      tables: ['employees'],
      prompt: 'Với nhân viên active (`is_active = 1`), tính `emp_id, full_name, salary, tong_quy, ty_trong_pct` (`salary * 100.0 / SUM(salary) OVER ()`, làm tròn 2 chữ số). Sắp xếp `salary DESC, emp_id ASC`.',
      edgeCases: '`SUM(salary) OVER ()` (ngoặc trống) tính tổng toàn bộ cửa sổ mà không gộp dòng!',
      hints: ['ROUND((salary * 100.0 / NULLIF(SUM(salary) OVER (), 0))::numeric, 2) AS ty_trong_pct'],
      starter: 'SELECT emp_id, full_name, salary\nFROM employees\nWHERE is_active = 1\n',
      solution: `SELECT emp_id, full_name, salary,\n  SUM(salary) OVER () AS tong_quy,\n  ROUND((salary * 100.0 / NULLIF(SUM(salary) OVER (), 0))::numeric, 2) AS ty_trong_pct\nFROM employees\nWHERE is_active = 1\nORDER BY salary DESC, emp_id ASC;`,
      explanation: 'Gộp tổng toàn công ty song song với từng dòng nhân viên chỉ trong 1 truy vấn.'
    },
    {
      id: 'L4-E4', level: 4, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Chia sản phẩm đang bán thành 3 phân khúc giá (NTILE)',
      tags: ['NTILE'],
      tables: ['products'],
      prompt: 'Với sản phẩm active (`is_active = 1`), dùng `NTILE(3)` sắp xếp `unit_price DESC, product_id ASC` để gắn nhãn `tier` (`1` = đắt nhất, `3` = rẻ nhất). Trả về `product_id, product_name, unit_price, tier`, sắp xếp `unit_price DESC, product_id ASC`.',
      edgeCases: 'Nhớ truyền `product_id ASC` làm tie-breaker để thứ tự chia giỏ cố định.',
      hints: ['NTILE(3) OVER (ORDER BY unit_price DESC, product_id ASC) AS tier'],
      starter: 'SELECT product_id, product_name, unit_price\nFROM products\nWHERE is_active = 1\n',
      solution: `SELECT product_id, product_name, unit_price,\n  NTILE(3) OVER (ORDER BY unit_price DESC, product_id ASC) AS tier\nFROM products\nWHERE is_active = 1\nORDER BY unit_price DESC, product_id ASC;`,
      explanation: '`NTILE(n)` chia đều tập dữ liệu thành `n` nhóm quantile (ứng dụng nhiều trong phân khúc RFM).'
    },
    {
      id: 'L4-M1', level: 4, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Khử trùng app_events retry bằng ROW_NUMBER (giữ bản mới nhất)',
      tags: ['ROW_NUMBER', 'Dedup', 'CTE'],
      tables: ['app_events'],
      prompt: 'Trong `app_events` có sự kiện `purchase` bị retry trùng ở cùng `(session_id, event_name)`. Dùng `ROW_NUMBER()` giữ lại **duy nhất 1 dòng mới nhất** (`event_time DESC, event_id DESC`) cho mỗi `(session_id, event_name)`. Trả về `event_id, session_id, event_name, event_time`, sắp xếp `event_id ASC`.',
      edgeCases: 'Nhớ `WHERE rn = 1` phải đặt bên ngoài CTE vì không lọc Window Function trong `WHERE` trực tiếp được.',
      hints: ['PARTITION BY session_id, event_name ORDER BY event_time DESC, event_id DESC'],
      starter: 'WITH ranked AS (\n  \n)\n',
      solution: `WITH ranked AS (\n  SELECT event_id, session_id, event_name, event_time,\n    ROW_NUMBER() OVER (PARTITION BY session_id, event_name ORDER BY event_time DESC, event_id DESC) AS rn\n  FROM app_events\n)\nSELECT event_id, session_id, event_name, event_time\nFROM ranked\nWHERE rn = 1\nORDER BY event_id ASC;`,
      explanation: 'Mẫu dedup chuẩn nhất trên PostgreSQL/Snowflake/BigQuery/Spark: `ROW_NUMBER() = 1`.'
    },
    {
      id: 'L4-M2', level: 4, diff: 'medium', type: 'query', orderMatters: true,
      title: 'So sánh giá trị đơn hiện tại với đơn trước của cùng khách (LAG)',
      tags: ['LAG', 'CTE'],
      tables: ['orders', 'order_items'],
      prompt: 'Với các đơn `COMPLETED & is_test = 0`, tính `gross_rev` mỗi đơn, sau đó dùng **`LAG()`** lấy `prev_rev` của đơn liền trước thuộc cùng `customer_id` (để `NULL` nếu là đơn đầu) và `chenh_lech = gross_rev - prev_rev`. Trả về `customer_id, order_id, order_date, gross_rev, prev_rev, chenh_lech`, sắp xếp `customer_id ASC, order_date ASC, order_id ASC`.',
      edgeCases: 'Pre-aggregate `order_items` về grain `order_id` trước khi gọi `LAG()`!',
      hints: ['LAG(gross_rev) OVER (PARTITION BY customer_id ORDER BY order_date, order_id)'],
      starter: 'WITH ord_rev AS (\n  \n)\n',
      solution: `WITH ord_rev AS (\n  SELECT o.customer_id, o.order_id, o.order_date, SUM(oi.qty * oi.unit_price) AS gross_rev\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'COMPLETED' AND o.is_test = 0\n  GROUP BY o.customer_id, o.order_id, o.order_date\n)\nSELECT customer_id, order_id, order_date, gross_rev,\n  LAG(gross_rev) OVER (PARTITION BY customer_id ORDER BY order_date, order_id) AS prev_rev,\n  gross_rev - LAG(gross_rev) OVER (PARTITION BY customer_id ORDER BY order_date, order_id) AS chenh_lech\nFROM ord_rev\nORDER BY customer_id ASC, order_date ASC, order_id ASC;`,
      explanation: '`LAG` cho phép đối chiếu lịch sử trực tiếp mà không cần `SELF JOIN`.'
    },
    {
      id: 'L4-M3', level: 4, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Hành trình event trong session & thời gian tới bước kế tiếp (LEAD)',
      tags: ['LEAD', 'EPOCH'],
      tables: ['app_events'],
      prompt: 'Với `app_events`, dùng **`LEAD()`** theo từng `session_id` (`ORDER BY event_time, event_id`) lấy `next_event` và `giay_cho` = số giây tới sự kiện kế tiếp (`EXTRACT(EPOCH FROM (LEAD(event_time) - event_time))::int`). Trả về `session_id, event_id, event_name, next_event, giay_cho`, sắp xếp `session_id ASC, event_time ASC, event_id ASC`.',
      edgeCases: 'Bước cuối trong session có `next_event = NULL` và `giay_cho = NULL`.',
      hints: ['EXTRACT(EPOCH FROM (LEAD(event_time) OVER w - event_time))::int AS giay_cho'],
      starter: 'SELECT session_id, event_id, event_name\nFROM app_events\n',
      solution: `SELECT session_id, event_id, event_name,\n  LEAD(event_name) OVER w AS next_event,\n  EXTRACT(EPOCH FROM (LEAD(event_time) OVER w - event_time))::int AS giay_cho\nFROM app_events\nWINDOW w AS (PARTITION BY session_id ORDER BY event_time, event_id)\nORDER BY session_id ASC, event_time ASC, event_id ASC;`,
      explanation: 'Dùng mệnh đề `WINDOW w AS (...)` vừa gọn vừa tránh lặp biểu thức `OVER (...)`.'
    },
    {
      id: 'L4-M4', level: 4, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Tổng chi tiêu lũy kế (Running Total) của từng khách hàng',
      tags: ['SUM OVER', 'ROWS'],
      tables: ['orders', 'order_items'],
      prompt: 'Với các đơn `COMPLETED & is_test = 0`, tính `gross_rev` mỗi đơn và **`luy_ke`** cộng dồn theo `order_date, order_id` trong từng `customer_id` (chỉ rõ frame **`ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`**). Trả về `customer_id, order_id, order_date, gross_rev, luy_ke`, sắp xếp `customer_id ASC, order_date ASC, order_id ASC`.',
      edgeCases: 'Dùng `ROWS` thay vì mặc định `RANGE` để không cộng dồn sai khi có cùng ngày đặt hàng.',
      hints: ['SUM(gross_rev) OVER (PARTITION BY customer_id ORDER BY order_date, order_id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)'],
      starter: 'WITH ord_rev AS (\n  \n)\n',
      solution: `WITH ord_rev AS (\n  SELECT o.customer_id, o.order_id, o.order_date, SUM(oi.qty * oi.unit_price) AS gross_rev\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'COMPLETED' AND o.is_test = 0\n  GROUP BY o.customer_id, o.order_id, o.order_date\n)\nSELECT customer_id, order_id, order_date, gross_rev,\n  SUM(gross_rev) OVER (\n    PARTITION BY customer_id\n    ORDER BY order_date, order_id\n    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW\n  ) AS luy_ke\nFROM ord_rev\nORDER BY customer_id ASC, order_date ASC, order_id ASC;`,
      explanation: 'Luôn ghi rõ `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` cho running total.'
    },
    {
      id: 'L4-H1', level: 4, diff: 'hard', type: 'query', orderMatters: true,
      title: 'Bẫy LAST_VALUE: Lấy người lương cao nhất & thấp nhất mỗi phòng ban',
      tags: ['FIRST_VALUE', 'LAST_VALUE', 'Window Frame'],
      tables: ['employees'],
      prompt: 'Với nhân viên active (`is_active = 1`), dùng **`FIRST_VALUE`** và **`LAST_VALUE`** (sắp xếp `salary DESC, emp_id ASC` trong từng `dept_id`) lấy `nguoi_cao_nhat` và `nguoi_thap_nhat` của phòng ban. Trả về `dept_id, emp_id, full_name, salary, nguoi_cao_nhat, nguoi_thap_nhat`, sắp xếp `dept_id ASC, salary DESC, emp_id ASC`.',
      edgeCases: 'Nếu quên `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING`, `LAST_VALUE` sẽ trả sai thành chính tên nhân viên hiện tại!',
      hints: ['Khai báo frame ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING trong WINDOW w.'],
      starter: 'SELECT dept_id, emp_id, full_name, salary\nFROM employees\nWHERE is_active = 1\n',
      solution: `SELECT dept_id, emp_id, full_name, salary,\n  FIRST_VALUE(full_name) OVER w AS nguoi_cao_nhat,\n  LAST_VALUE(full_name) OVER w AS nguoi_thap_nhat\nFROM employees\nWHERE is_active = 1\nWINDOW w AS (\n  PARTITION BY dept_id\n  ORDER BY salary DESC, emp_id ASC\n  ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING\n)\nORDER BY dept_id ASC, salary DESC, emp_id ASC;`,
      explanation: 'Bài kiểm tra kinh điển nhất về Window Frame: mở rộng frame tới `UNBOUNDED FOLLOWING` thì `LAST_VALUE` mới đúng.'
    },
    {
      id: 'L4-H2', level: 4, diff: 'hard', type: 'query', orderMatters: true,
      title: 'Moving Average 3 đơn hàng liền kề (Rolling 3 orders)',
      tags: ['AVG OVER', 'ROWS'],
      tables: ['orders', 'order_items'],
      prompt: 'Với các đơn `COMPLETED & is_test = 0`, sắp xếp theo thời gian `order_date, order_id` toàn hệ thống và tính **`ma_3_don`** = trung bình `gross_rev` của đơn hiện tại và tối đa **2 đơn ngay trước đó** (làm tròn 2 chữ số). Trả về `order_id, order_date, gross_rev, ma_3_don`, sắp xếp `order_date ASC, order_id ASC`.',
      edgeCases: 'Frame chuẩn là `ROWS BETWEEN 2 PRECEDING AND CURRENT ROW`.',
      hints: ['ROUND(AVG(gross_rev) OVER (ORDER BY order_date, order_id ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)::numeric, 2)'],
      starter: 'WITH ord_rev AS (\n  \n)\n',
      solution: `WITH ord_rev AS (\n  SELECT o.order_id, o.order_date, SUM(oi.qty * oi.unit_price) AS gross_rev\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'COMPLETED' AND o.is_test = 0\n  GROUP BY o.order_id, o.order_date\n)\nSELECT order_id, order_date, gross_rev,\n  ROUND(AVG(gross_rev) OVER (\n    ORDER BY order_date, order_id\n    ROWS BETWEEN 2 PRECEDING AND CURRENT ROW\n  )::numeric, 2) AS ma_3_don\nFROM ord_rev\nORDER BY order_date ASC, order_id ASC;`,
      explanation: '`2 PRECEDING AND CURRENT ROW` gom đúng 3 dòng gần nhất (dòng 1 chia 1, dòng 2 chia 2, từ dòng 3 trở đi chia 3).'
    },
    {
      id: 'L4-H3', level: 4, diff: 'hard', type: 'query', orderMatters: true,
      title: 'Top 2 mức lương cao nhất mỗi phòng ban (DENSE_RANK giữ đồng hạng)',
      tags: ['DENSE_RANK', 'CTE'],
      tables: ['employees', 'departments'],
      prompt: 'Tìm các nhân viên active nằm trong **Top 2 mức lương cao nhất** của từng phòng ban (dùng `DENSE_RANK()` để giữ đủ người đồng hạng). Trả về `dept_name, emp_id, full_name, salary, drnk`, sắp xếp `dept_name ASC, drnk ASC, emp_id ASC`.',
      edgeCases: 'Ở phòng Kỹ thuật, `emp_id 5` và `6` cùng lương `2600` (đều `drnk = 2`) nên **phải giữ cả 2 người!**',
      hints: ['DENSE_RANK() OVER (PARTITION BY e.dept_id ORDER BY e.salary DESC) AS drnk', 'WHERE drnk <= 2'],
      starter: 'WITH ranked AS (\n  \n)\n',
      solution: `WITH ranked AS (\n  SELECT d.dept_name, e.emp_id, e.full_name, e.salary,\n    DENSE_RANK() OVER (PARTITION BY e.dept_id ORDER BY e.salary DESC) AS drnk\n  FROM employees e\n  JOIN departments d ON d.dept_id = e.dept_id\n  WHERE e.is_active = 1\n)\nSELECT dept_name, emp_id, full_name, salary, drnk\nFROM ranked\nWHERE drnk <= 2\nORDER BY dept_name ASC, drnk ASC, emp_id ASC;`,
      explanation: 'Khi đề hỏi "Top N *mức* giá trị (giữ đồng hạng)", luôn chọn `DENSE_RANK` thay vì `ROW_NUMBER`.'
    },
    {
      id: 'L4-C1', level: 4, diff: 'combo', type: 'query', orderMatters: true,
      title: 'Tỷ trọng mỗi đơn trong khách hàng & toàn hệ thống (2 Window song song)',
      tags: ['CTE', 'SUM OVER', 'PARTITION BY'],
      tables: ['orders', 'order_items'],
      prompt: 'Với đơn `COMPLETED & is_test = 0`, tính `order_id, customer_id, gross_rev`, `pct_of_cust` (% đóng góp đơn trong tổng khách đó), `pct_of_total` (% trên tổng công ty), cả hai làm tròn 2 chữ số. Sắp xếp `customer_id ASC, order_id ASC`.',
      edgeCases: 'Dùng `SUM(gross_rev) OVER (PARTITION BY customer_id)` và `SUM(gross_rev) OVER ()` trong cùng truy vấn.',
      hints: ['Tạo CTE ord_rev rồi chia cho 2 cửa sổ khác nhau.'],
      starter: 'WITH ord_rev AS (\n  \n)\n',
      solution: `WITH ord_rev AS (\n  SELECT o.order_id, o.customer_id, SUM(oi.qty * oi.unit_price) AS gross_rev\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'COMPLETED' AND o.is_test = 0\n  GROUP BY o.order_id, o.customer_id\n)\nSELECT order_id, customer_id, gross_rev,\n  ROUND((gross_rev * 100.0 / NULLIF(SUM(gross_rev) OVER (PARTITION BY customer_id), 0))::numeric, 2) AS pct_of_cust,\n  ROUND((gross_rev * 100.0 / NULLIF(SUM(gross_rev) OVER (), 0))::numeric, 2) AS pct_of_total\nFROM ord_rev\nORDER BY customer_id ASC, order_id ASC;`,
      explanation: 'Sức mạnh lớn nhất của Window Function là tính nhiều tầng tỷ trọng khác nhau chỉ trong 1 lần đọc CTE.'
    },
    {
      id: 'L4-C2', level: 4, diff: 'combo', type: 'query', orderMatters: true,
      title: 'Khoảng cách số ngày giữa 2 đơn liên tiếp của từng khách (LAG DATE)',
      tags: ['LAG', 'CTE', 'Date Diff'],
      tables: ['orders'],
      prompt: 'Với đơn `COMPLETED & is_test = 0`, tính `customer_id, order_id, order_date, prev_date, days_gap` (`order_date - prev_date`). Chỉ trả về **các đơn quay lại** (`prev_date IS NOT NULL`), sắp xếp `customer_id ASC, order_date ASC, order_id ASC`.',
      edgeCases: 'Trong PostgreSQL, hiệu hai cột `DATE` trả về trực tiếp số nguyên `integer` ngày!',
      hints: ['Tạo CTE tính LAG(order_date) OVER (PARTITION BY customer_id ORDER BY order_date, order_id) rồi WHERE prev_date IS NOT NULL.'],
      starter: 'WITH seq AS (\n  \n)\n',
      solution: `WITH seq AS (\n  SELECT customer_id, order_id, order_date,\n    LAG(order_date) OVER (PARTITION BY customer_id ORDER BY order_date, order_id) AS prev_date\n  FROM orders\n  WHERE status = 'COMPLETED' AND is_test = 0\n)\nSELECT customer_id, order_id, order_date, prev_date,\n  (order_date - prev_date) AS days_gap\nFROM seq\nWHERE prev_date IS NOT NULL\nORDER BY customer_id ASC, order_date ASC, order_id ASC;`,
      explanation: 'Chuẩn bị nền tảng trực tiếp cho bài toán phân tích chu kỳ mua lại (Repeat Cycle).'
    },
    {
      id: 'L4-R1', level: 4, diff: 'real', type: 'query', orderMatters: true,
      title: '[Thực tế] Top 3 khách hàng doanh thu ròng cao nhất mỗi tháng (từ sql.xlsx)',
      tags: ['CTE', 'ROW_NUMBER', 'DATE_TRUNC'],
      tables: ['orders', 'order_items', 'customers'],
      prompt: 'Đúng chuẩn `sql.xlsx` Level 4: với đơn `COMPLETED & is_test = 0`, tính `net_rev = qty * unit_price * (1 - COALESCE(discount_pct,0)/100.0)` gom theo `(thang, customer_id)` (`DATE_TRUNC(\'month\', order_date)::date AS thang`), sau đó lấy **Top 3 khách mỗi tháng** (`rn <= 3`). Trả về `thang, rn, customer_id, full_name, net_rev` (làm tròn 2 chữ số), sắp xếp `thang ASC, rn ASC`.',
      edgeCases: 'Xếp hạng theo `net_rev DESC, customer_id ASC` trong từng `thang`.',
      hints: ['CTE 1: monthly_cust gom SUM theo (thang, customer_id).', 'CTE 2: đánh ROW_NUMBER() PARTITION BY thang ORDER BY net_rev DESC, customer_id ASC.'],
      starter: 'WITH monthly_cust AS (\n  \n)\n',
      solution: `WITH monthly_cust AS (\n  SELECT DATE_TRUNC('month', o.order_date)::date AS thang,\n    o.customer_id, c.full_name,\n    ROUND(SUM(oi.qty * oi.unit_price * (1 - COALESCE(o.discount_pct, 0) / 100.0))::numeric, 2) AS net_rev\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  JOIN customers c ON c.customer_id = o.customer_id\n  WHERE o.status = 'COMPLETED' AND o.is_test = 0\n  GROUP BY 1, o.customer_id, c.full_name\n),\nranked AS (\n  SELECT *,\n    ROW_NUMBER() OVER (PARTITION BY thang ORDER BY net_rev DESC, customer_id ASC) AS rn\n  FROM monthly_cust\n)\nSELECT thang, rn, customer_id, full_name, net_rev\nFROM ranked\nWHERE rn <= 3\nORDER BY thang ASC, rn ASC;`,
      explanation: 'Mẫu SQL Top-N-per-group kinh điển nhất trong báo cáo BI & phỏng vấn Data Engineer.'
    },
    {
      id: 'L4-R2', level: 4, diff: 'real', type: 'query', orderMatters: true,
      title: '[Thực tế] Doanh thu tháng + tháng trước bằng LAG() (từ sql.xlsx)',
      tags: ['LAG', 'DATE_TRUNC', 'ROUND'],
      tables: ['orders', 'order_items'],
      prompt: 'Tính doanh thu gộp (`gross_rev`) theo từng tháng cho đơn `COMPLETED & is_test = 0`, kèm doanh thu tháng trước (`prev_month_rev`) và chênh lệch `delta` (`gross_rev - prev_month_rev`). Trả về `thang, gross_rev, prev_month_rev, delta`, sắp xếp `thang ASC`.',
      edgeCases: 'Tháng đầu tiên (`2026-01-01`) có `prev_month_rev = NULL` và `delta = NULL`.',
      hints: ['Dùng DATE_TRUNC(\'month\', o.order_date)::date AS thang.', 'Dùng LAG(gross_rev) OVER (ORDER BY thang).'],
      starter: 'WITH m AS (\n  \n)\n',
      solution: `WITH m AS (\n  SELECT DATE_TRUNC('month', o.order_date)::date AS thang,\n    SUM(oi.qty * oi.unit_price) AS gross_rev\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'COMPLETED' AND o.is_test = 0\n  GROUP BY 1\n)\nSELECT thang, gross_rev,\n  LAG(gross_rev) OVER (ORDER BY thang) AS prev_month_rev,\n  gross_rev - LAG(gross_rev) OVER (ORDER BY thang) AS delta\nFROM m\nORDER BY thang ASC;`,
      explanation: 'Kết hợp `DATE_TRUNC` và `LAG` dựng báo cáo MoM cơ bản không cần tự nối bảng.'
    },

    /* ================= LEVEL 5: DATE/TIME & DATA CLEANING (15 bài) ================= */
    {
      id: 'L5-E1', level: 5, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Gom số đơn hàng theo tháng bằng TO_CHAR & DATE_TRUNC',
      tags: ['DATE_TRUNC', 'TO_CHAR'],
      tables: ['orders'],
      prompt: 'Với đơn `is_test = 0`, gom theo `thang` dạng `\'YYYY-MM\'` (`TO_CHAR(order_date, \'YYYY-MM\')`) và đếm `so_don` (mọi trạng thái). Sắp xếp `thang ASC`.',
      edgeCases: '`\'YYYY-MM\'` luôn sắp xếp đúng thứ tự thời gian theo alphabet!',
      hints: ["TO_CHAR(order_date, 'YYYY-MM') AS thang"],
      starter: "SELECT TO_CHAR(order_date, 'YYYY-MM') AS thang, COUNT(*) AS so_don\nFROM orders\n",
      solution: `SELECT TO_CHAR(order_date, 'YYYY-MM') AS thang, COUNT(*) AS so_don\nFROM orders\nWHERE is_test = 0\nGROUP BY 1\nORDER BY thang ASC;`,
      explanation: '`TO_CHAR(..., \'YYYY-MM\')` tiện cho nhãn hiển thị BI; tính toán ngày vẫn nên dùng `DATE_TRUNC` kiểu `DATE`.'
    },
    {
      id: 'L5-E2', level: 5, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Thống kê đơn hàng theo thứ trong tuần (EXTRACT ISODOW)',
      tags: ['EXTRACT'],
      tables: ['orders'],
      prompt: 'Với đơn `COMPLETED & is_test = 0`, trích xuất thứ ISO (`1` = Thứ 2 .. `7` = Chủ nhật bằng `EXTRACT(ISODOW FROM order_date)::int AS thu_iso`) và đếm `so_don`. Sắp xếp `thu_iso ASC`.',
      edgeCases: 'Phân biệt `DOW` (`0` = CN) với `ISODOW` (`1` = T2, `7` = CN) — chuẩn VN dùng `ISODOW` rõ ràng hơn!',
      hints: ['EXTRACT(ISODOW FROM order_date)::int AS thu_iso'],
      starter: 'SELECT EXTRACT(ISODOW FROM order_date)::int AS thu_iso, COUNT(*) AS so_don\nFROM orders\n',
      solution: `SELECT EXTRACT(ISODOW FROM order_date)::int AS thu_iso, COUNT(*) AS so_don\nFROM orders\nWHERE status = 'COMPLETED' AND is_test = 0\nGROUP BY 1\nORDER BY thu_iso ASC;`,
      explanation: '`EXTRACT` là chuẩn SQL tách thành phần ngày/giờ/quý/thứ.'
    },
    {
      id: 'L5-E3', level: 5, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Làm sạch email & tách domain bằng LOWER / TRIM / SPLIT_PART',
      tags: ['Cleaning', 'SPLIT_PART'],
      tables: ['customers'],
      prompt: 'Chuẩn hóa `email` của `customers` thành chữ thường bỏ khoảng trắng đầu/cuối (`email_clean`), tách `domain` (`SPLIT_PART(..., \'@\', 2)`). Trả về `customer_id, email_clean, domain`, sắp xếp `customer_id ASC`.',
      edgeCases: 'Khách 1 có khoảng trắng thừa hai đầu và chữ hoa hỗn hợp.',
      hints: ["SPLIT_PART(LOWER(TRIM(email)), '@', 2) AS domain"],
      starter: 'SELECT customer_id\nFROM customers\n',
      solution: `SELECT customer_id,\n  LOWER(TRIM(email)) AS email_clean,\n  SPLIT_PART(LOWER(TRIM(email)), '@', 2) AS domain\nFROM customers\nORDER BY customer_id ASC;`,
      explanation: '`LOWER(TRIM(...))` là bước làm sạch khóa join text bắt buộc trong mọi staging layer.'
    },
    {
      id: 'L5-E4', level: 5, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Quy đổi timestamp UTC sang giờ Việt Nam (AT TIME ZONE)',
      tags: ['TIMESTAMPTZ', 'Timezone'],
      tables: ['app_events'],
      prompt: 'Với các sự kiện trong `app_events`, hiển thị `event_id, event_name`, ngày theo giờ Việt Nam (`(event_time AT TIME ZONE \'Asia/Ho_Chi_Minh\')::date AS ngay_vn`) và giờ (`EXTRACT(HOUR FROM event_time AT TIME ZONE \'Asia/Ho_Chi_Minh\')::int AS gio_vn`). Sắp xếp `event_id ASC`.',
      edgeCases: 'Chú ý `event_id 14` (`05:00+00` → `12:00 VN`) hoặc `orders` `22:00+00` sẽ nhảy sang **ngày hôm sau ở VN**!',
      hints: ["(event_time AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS ngay_vn"],
      starter: 'SELECT event_id, event_name\nFROM app_events\n',
      solution: `SELECT event_id, event_name,\n  (event_time AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS ngay_vn,\n  EXTRACT(HOUR FROM event_time AT TIME ZONE 'Asia/Ho_Chi_Minh')::int AS gio_vn\nFROM app_events\nORDER BY event_id ASC;`,
      explanation: 'Quên chuyển `AT TIME ZONE` sang giờ địa phương gây sai số doanh thu cuối ngày (đơn 22h–24h UTC rơi nhầm ngày!).'
    },
    {
      id: 'L5-M1', level: 5, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Tính thâm niên nhân viên bằng AGE() tại mốc 2026-03-15',
      tags: ['AGE', 'EXTRACT'],
      tables: ['employees'],
      prompt: 'Với nhân viên active (`is_active = 1`), tính số năm tròn thâm niên (`so_nam = EXTRACT(YEAR FROM AGE(DATE \'2026-03-15\', hire_date))::int`) và số tháng lẻ (`so_thang_le = EXTRACT(MONTH FROM AGE(DATE \'2026-03-15\', hire_date))::int`). Trả về `emp_id, full_name, hire_date, so_nam, so_thang_le`, sắp xếp `hire_date ASC, emp_id ASC`.',
      edgeCases: 'Dùng mốc cố định `DATE \'2026-03-15\'` thay vì `CURRENT_DATE` để kết quả luôn ổn định.',
      hints: ["AGE(DATE '2026-03-15', hire_date)"],
      starter: 'SELECT emp_id, full_name, hire_date\nFROM employees\nWHERE is_active = 1\n',
      solution: `SELECT emp_id, full_name, hire_date,\n  EXTRACT(YEAR FROM AGE(DATE '2026-03-15', hire_date))::int AS so_nam,\n  EXTRACT(MONTH FROM AGE(DATE '2026-03-15', hire_date))::int AS so_thang_le\nFROM employees\nWHERE is_active = 1\nORDER BY hire_date ASC, emp_id ASC;`,
      explanation: '`AGE(ts1, ts2)` tính chính xác số năm/tháng/ngày theo lịch (xử lý cả năm nhuận và số ngày từng tháng).'
    },
    {
      id: 'L5-M2', level: 5, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Lọc khoảng thời gian nửa mở SARGable (tháng 02/2026)',
      tags: ['SARGable', 'INTERVAL'],
      tables: ['orders'],
      prompt: 'Lấy `order_id, order_date, status, channel` của các đơn `is_test = 0` trong **tháng 02/2026** bằng điều kiện **SARGable nửa mở** (`>= DATE \'2026-02-01\' AND < DATE \'2026-03-01\'`, không bọc `order_date` trong hàm!). Sắp xếp `order_date ASC, order_id ASC`.',
      edgeCases: 'Không dùng `DATE_TRUNC` hay `EXTRACT` trong `WHERE` để tận dụng được B-Tree Index.',
      hints: ["WHERE is_test = 0 AND order_date >= DATE '2026-02-01' AND order_date < DATE '2026-03-01'"],
      starter: 'SELECT order_id, order_date, status, channel\nFROM orders\n',
      solution: `SELECT order_id, order_date, status, channel\nFROM orders\nWHERE is_test = 0\n  AND order_date >= DATE '2026-02-01'\n  AND order_date < DATE '2026-03-01'\nORDER BY order_date ASC, order_id ASC;`,
      explanation: 'Lọc nửa mở `[start, next_month_start)` vừa ăn index 100% vừa không bỏ sót phần giờ `23:59:59.999` với cột `TIMESTAMP`.'
    },
    {
      id: 'L5-M3', level: 5, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Bóc tách JSONB & lọc bằng toán tử @> (ăn GIN Index)',
      tags: ['JSONB', '@>'],
      tables: ['app_events'],
      prompt: 'Từ `app_events`, lọc các event có `payload @> \'{"device":"desktop"}\'` và thống kê theo `utm_source` (`payload->>\'utm_source\' AS utm_source`): `so_event` và `so_session` (`COUNT(DISTINCT session_id)`). Sắp xếp `so_event DESC, utm_source ASC`.',
      edgeCases: 'Dùng toán tử `@>` để tương thích GIN Index JSONB thay vì `->> \'device\' = \'desktop\'`.',
      hints: ['WHERE payload @> \'{"device":"desktop"}\'::jsonb'],
      starter: "SELECT payload->>'utm_source' AS utm_source\nFROM app_events\n",
      solution: `SELECT payload->>'utm_source' AS utm_source,\n  COUNT(*) AS so_event,\n  COUNT(DISTINCT session_id) AS so_session\nFROM app_events\nWHERE payload @> '{"device":"desktop"}'::jsonb\nGROUP BY 1\nORDER BY so_event DESC, utm_source ASC;`,
      explanation: '`@>` là toán tử chuẩn để kích hoạt GIN index trên cột `JSONB` trong PostgreSQL.'
    },
    {
      id: 'L5-M4', level: 5, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Tách chuỗi thành mảng & bung dòng có thứ tự (UNNEST WITH ORDINALITY)',
      tags: ['ARRAY', 'UNNEST'],
      tables: [],
      prompt: 'Tách chuỗi tag `\'sql,postgresql,postgis,etl\'` thành nhiều dòng kèm vị trí (`pos, tag`) bằng `STRING_TO_ARRAY` + **`UNNEST(...) WITH ORDINALITY`**. Sắp xếp `pos ASC`.',
      edgeCases: '`WITH ORDINALITY` giữ đúng thứ tự gốc 1, 2, 3, 4 của mảng.',
      hints: ["SELECT pos::int, tag FROM UNNEST(STRING_TO_ARRAY('sql,postgresql,postgis,etl', ',')) WITH ORDINALITY AS t(tag, pos)"],
      starter: "SELECT *\nFROM UNNEST(STRING_TO_ARRAY('sql,postgresql,postgis,etl', ',')) WITH ORDINALITY AS t(tag, pos)\n",
      solution: `SELECT pos::int AS pos, tag\nFROM UNNEST(STRING_TO_ARRAY('sql,postgresql,postgis,etl', ',')) WITH ORDINALITY AS t(tag, pos)\nORDER BY pos ASC;`,
      explanation: 'Khi ETL gặp cột tags/categories ngăn dấu phẩy, `UNNEST WITH ORDINALITY` bung dòng chuẩn xác.'
    },
    {
      id: 'L5-H1', level: 5, diff: 'hard', type: 'query', orderMatters: true,
      title: 'Dựng Date Spine bằng generate_series() lấp ngày trống dữ liệu',
      tags: ['generate_series', 'LEFT JOIN'],
      tables: ['orders', 'order_items'],
      prompt: 'Sinh đủ **10 ngày liên tục** từ `2026-03-01` đến `2026-03-10` bằng `generate_series`, ghép doanh thu gộp (`gross_rev`, để `0` nếu không có đơn) của đơn `COMPLETED & is_test = 0`. Trả về `ngay, gross_rev`, sắp xếp `ngay ASC`.',
      edgeCases: 'Nhớ tổng hợp `order_items` theo `order_date` trước khi `LEFT JOIN` để tránh fan-out!',
      hints: ["generate_series(DATE '2026-03-01', DATE '2026-03-10', INTERVAL '1 day')::date AS ngay"],
      starter: "WITH spine AS (\n  SELECT generate_series(DATE '2026-03-01', DATE '2026-03-10', INTERVAL '1 day')::date AS ngay\n)\n",
      solution: `WITH spine AS (\n  SELECT generate_series(DATE '2026-03-01', DATE '2026-03-10', INTERVAL '1 day')::date AS ngay\n),\ndaily AS (\n  SELECT o.order_date, SUM(oi.qty * oi.unit_price) AS gross_rev\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'COMPLETED' AND o.is_test = 0\n  GROUP BY o.order_date\n)\nSELECT s.ngay, COALESCE(d.gross_rev, 0) AS gross_rev\nFROM spine s\nLEFT JOIN daily d ON d.order_date = s.ngay\nORDER BY s.ngay ASC;`,
      explanation: '`generate_series` là chuẩn PostgreSQL dựng Date Spine nhanh gấp nhiều lần `WITH RECURSIVE`.'
    },
    {
      id: 'L5-H2', level: 5, diff: 'hard', type: 'query', orderMatters: true,
      title: 'Phân loại chất lượng dữ liệu raw_orders_dirty bằng Regex & Rule',
      tags: ['Regex', 'Cleaning', 'CASE WHEN'],
      tables: ['raw_orders_dirty'],
      prompt: 'Rà soát từng dòng `raw_orders_dirty`, gắn `dq_error` theo thứ tự ưu tiên: `raw_amount IS NULL` → `\'MISSING_AMOUNT\'`, `raw_amount <= 0` → `\'NEGATIVE_AMOUNT\'`, `customer_email IS NULL` → `\'MISSING_EMAIL\'`, email sau `TRIM` không khớp regex `\'^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$\'` → `\'INVALID_EMAIL\'`, còn lại `\'OK\'`. Trả về `raw_id, order_ref, dq_error`, sắp xếp `raw_id ASC`.',
      edgeCases: 'Dùng `~*` (regex không phân biệt hoa/thường) trên `TRIM(customer_email)`.',
      hints: ["WHEN TRIM(customer_email) !~* '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$' THEN 'INVALID_EMAIL'"],
      starter: 'SELECT raw_id, order_ref\nFROM raw_orders_dirty\n',
      solution: `SELECT raw_id, order_ref,\n  CASE\n    WHEN raw_amount IS NULL THEN 'MISSING_AMOUNT'\n    WHEN raw_amount <= 0 THEN 'NEGATIVE_AMOUNT'\n    WHEN customer_email IS NULL THEN 'MISSING_EMAIL'\n    WHEN TRIM(customer_email) !~* '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$' THEN 'INVALID_EMAIL'\n    ELSE 'OK'\n  END AS dq_error\nFROM raw_orders_dirty\nORDER BY raw_id ASC;`,
      explanation: 'Mẫu quarantine validation cực kỳ thực tế ở tầng Raw → Staging trước khi nạp bảng đích.'
    },
    {
      id: 'L5-H3', level: 5, diff: 'hard', type: 'query', orderMatters: true,
      title: 'DISTINCT ON: Khử trùng & chuẩn hóa raw_orders_dirty (giữ bản mới nhất)',
      tags: ['DISTINCT ON', 'Cleaning'],
      tables: ['raw_orders_dirty'],
      prompt: 'Dùng **`DISTINCT ON (order_ref)`** lấy bản ghi hợp lệ **mới nhất** (`ingested_at DESC, raw_id DESC`) cho mỗi `order_ref` trong `raw_orders_dirty` (loại bỏ dòng `raw_amount IS NULL`, `<= 0`, `customer_email IS NULL`, hoặc thiếu `@`). Chuẩn hóa `email = LOWER(TRIM(customer_email))`, `status = UPPER(TRIM(raw_status))`. Trả về `order_ref, email, raw_amount, status, raw_id`, sắp xếp `order_ref ASC`.',
      edgeCases: 'Trong PostgreSQL, `ORDER BY` bắt buộc phải bắt đầu bằng `order_ref`, sau đó mới tới `ingested_at DESC, raw_id DESC`!',
      hints: ['SELECT DISTINCT ON (order_ref) ... ORDER BY order_ref ASC, ingested_at DESC, raw_id DESC'],
      starter: 'SELECT DISTINCT ON (order_ref)\n  order_ref\nFROM raw_orders_dirty\n',
      solution: `SELECT DISTINCT ON (order_ref)\n  order_ref,\n  LOWER(TRIM(customer_email)) AS email,\n  raw_amount,\n  UPPER(TRIM(raw_status)) AS status,\n  raw_id\nFROM raw_orders_dirty\nWHERE raw_amount IS NOT NULL AND raw_amount > 0\n  AND customer_email IS NOT NULL AND customer_email LIKE '%@%'\nORDER BY order_ref ASC, ingested_at DESC, raw_id DESC;`,
      explanation: '`DISTINCT ON` giúp lấy đúng bản retry sau cùng (`raw_id = 2` cho `ORD-1001`, `raw_id = 8` cho `ORD-1003`) gọn gàng.'
    },
    {
      id: 'L5-C1', level: 5, diff: 'combo', type: 'query', orderMatters: true,
      title: 'Phễu chuyển đổi theo utm_source (JSONB + FILTER + NULLIF)',
      tags: ['JSONB', 'FILTER', 'ROUND'],
      tables: ['app_events'],
      prompt: 'Từ `app_events`, bóc `utm_source` (`payload->>\'utm_source\'`) và đếm số **`session_id` duy nhất** từng bước: `view_s` (`view_item`), `buy_s` (`purchase`), `cvr_pct` (`buy_s * 100.0 / NULLIF(view_s, 0)` làm tròn 1 chữ số). Sắp xếp `cvr_pct DESC NULLS LAST, utm_source ASC`.',
      edgeCases: 'Dùng `COUNT(DISTINCT session_id)` để không bị thổi phồng do event `purchase` retry!',
      hints: ["COUNT(DISTINCT session_id) FILTER (WHERE event_name = 'purchase') AS buy_s"],
      starter: "SELECT payload->>'utm_source' AS utm_source\nFROM app_events\n",
      solution: `SELECT payload->>'utm_source' AS utm_source,\n  COUNT(DISTINCT session_id) FILTER (WHERE event_name = 'view_item') AS view_s,\n  COUNT(DISTINCT session_id) FILTER (WHERE event_name = 'purchase') AS buy_s,\n  ROUND((COUNT(DISTINCT session_id) FILTER (WHERE event_name = 'purchase') * 100.0 / NULLIF(COUNT(DISTINCT session_id) FILTER (WHERE event_name = 'view_item'), 0))::numeric, 1) AS cvr_pct\nFROM app_events\nGROUP BY 1\nORDER BY cvr_pct DESC NULLS LAST, utm_source ASC;`,
      explanation: 'Kết hợp bóc JSONB, lọc `FILTER`, chống retry và `NULLS LAST` chuẩn PostgreSQL.'
    },
    {
      id: 'L5-C2', level: 5, diff: 'combo', type: 'query', orderMatters: true,
      title: 'Phân bố đơn hàng theo khung giờ Việt Nam (Timezone + CASE)',
      tags: ['Timezone', 'EXTRACT', 'CASE WHEN'],
      tables: ['orders'],
      prompt: 'Chuyển `orders.updated_at` sang múi giờ `Asia/Ho_Chi_Minh`. Chia khung giờ: `0–11` → `\'Sáng\'`, `12–17` → `\'Chiều\'`, `18–23` → `\'Tối\'`. Với đơn `is_test = 0`, đếm `so_don` theo `khung_gio`. Sắp xếp `so_don DESC, khung_gio ASC`.',
      edgeCases: 'Dùng `EXTRACT(HOUR FROM updated_at AT TIME ZONE \'Asia/Ho_Chi_Minh\')`.',
      hints: ['Đặt phép phân loại khung giờ trong CTE rồi GROUP BY khung_gio.'],
      starter: "WITH h AS (\n  SELECT EXTRACT(HOUR FROM updated_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::int AS gio\n  FROM orders WHERE is_test = 0\n)\n",
      solution: `WITH h AS (\n  SELECT EXTRACT(HOUR FROM updated_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::int AS gio\n  FROM orders WHERE is_test = 0\n)\nSELECT CASE WHEN gio <= 11 THEN 'Sáng' WHEN gio <= 17 THEN 'Chiều' ELSE 'Tối' END AS khung_gio,\n  COUNT(*) AS so_don\nFROM h\nGROUP BY 1\nORDER BY so_don DESC, khung_gio ASC;`,
      explanation: 'Tách múi giờ chính xác giúp báo cáo khung giờ cao điểm cho đội vận hành VN không bị lệch 7 tiếng.'
    },
    {
      id: 'L5-R1', level: 5, diff: 'real', type: 'query', orderMatters: true,
      title: '[Thực tế] Doanh thu tháng & % tăng trưởng MoM chuẩn (từ sql.xlsx)',
      tags: ['DATE_TRUNC', 'LAG', 'NULLIF', 'ROUND'],
      tables: ['orders', 'order_items'],
      prompt: 'Đúng chuẩn `sql.xlsx` Level 5: gom doanh thu ròng (`net_rev = SUM(oi.qty * oi.unit_price * (1 - COALESCE(o.discount_pct,0)/100.0))`) theo tháng (`DATE_TRUNC(\'month\', o.order_date)::date AS thang`) cho đơn `COMPLETED & is_test = 0`. Tính `prev_rev` (`LAG`), `mom_pct` (`(net_rev - prev_rev) * 100.0 / NULLIF(prev_rev, 0)` làm tròn 1 chữ số). Sắp xếp `thang ASC`.',
      edgeCases: 'Dùng `ROUND(...::numeric, 2)` cho `net_rev` & `prev_rev`, và `1` chữ số cho `mom_pct`.',
      hints: ['CTE 1: monthly net_rev. CTE 2: lấy LAG(net_rev). Query ngoài: tính mom_pct.'],
      starter: 'WITH monthly AS (\n  \n)\n',
      solution: `WITH monthly AS (\n  SELECT DATE_TRUNC('month', o.order_date)::date AS thang,\n    ROUND(SUM(oi.qty * oi.unit_price * (1 - COALESCE(o.discount_pct, 0) / 100.0))::numeric, 2) AS net_rev\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'COMPLETED' AND o.is_test = 0\n  GROUP BY 1\n),\nwl AS (\n  SELECT thang, net_rev, LAG(net_rev) OVER (ORDER BY thang) AS prev_rev\n  FROM monthly\n)\nSELECT thang, net_rev, prev_rev,\n  ROUND(((net_rev - prev_rev) * 100.0 / NULLIF(prev_rev, 0))::numeric, 1) AS mom_pct\nFROM wl\nORDER BY thang ASC;`,
      explanation: 'Báo cáo MoM kinh điển: kết hợp `DATE_TRUNC`, `COALESCE`, `LAG`, `NULLIF` và ép `::numeric`.'
    },
    {
      id: 'L5-R2', level: 5, diff: 'real', type: 'query', orderMatters: true,
      title: '[Thực tế] Rolling 7 Days doanh thu trên Date Spine liên tục (từ sql.xlsx)',
      tags: ['generate_series', 'Window Frame', 'ROWS'],
      tables: ['orders', 'order_items'],
      prompt: 'Sinh Date Spine **`2026-03-01` → `2026-03-10`**, nối doanh thu gộp mỗi ngày (`daily_rev`, ngày trống = `0`) của đơn `COMPLETED & is_test = 0`, rồi tính **`rolling_7d`** = tổng `daily_rev` của ngày hiện tại và **6 ngày lịch trước đó** (`ROWS BETWEEN 6 PRECEDING AND CURRENT ROW`). Trả về `ngay, daily_rev, rolling_7d`, sắp xếp `ngay ASC`.',
      edgeCases: 'Phải có Date Spine trước khi tính `6 PRECEDING` — nếu không sẽ cộng nhầm 7 ngày *có đơn* cách nhau cả tháng!',
      hints: ['Dựng spine 10 ngày -> LEFT JOIN daily -> SUM(daily_rev) OVER (ORDER BY ngay ROWS BETWEEN 6 PRECEDING AND CURRENT ROW).'],
      starter: "WITH spine AS (\n  SELECT generate_series(DATE '2026-03-01', DATE '2026-03-10', INTERVAL '1 day')::date AS ngay\n)\n",
      solution: `WITH spine AS (\n  SELECT generate_series(DATE '2026-03-01', DATE '2026-03-10', INTERVAL '1 day')::date AS ngay\n),\ndaily AS (\n  SELECT o.order_date, SUM(oi.qty * oi.unit_price) AS rev\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'COMPLETED' AND o.is_test = 0\n  GROUP BY o.order_date\n),\nfilled AS (\n  SELECT s.ngay, COALESCE(d.rev, 0) AS daily_rev\n  FROM spine s\n  LEFT JOIN daily d ON d.order_date = s.ngay\n)\nSELECT ngay, daily_rev,\n  SUM(daily_rev) OVER (ORDER BY ngay ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) AS rolling_7d\nFROM filled\nORDER BY ngay ASC;`,
      explanation: 'Đi làm DE, Rolling 7/30 Days **luôn đi kèm Date Spine** để không sai lệch khi có ngày nghỉ/mất dữ liệu.'
    },

    /* ================= LEVEL 6: DATABASE FUNDAMENTALS (15 bài) ================= */
    {
      id: 'L6-E1', level: 6, diff: 'easy', type: 'state', noOuterTx: true,
      title: '[DDL] Tạo bảng tạm tmp_members với PK, NOT NULL, UNIQUE & DEFAULT',
      tags: ['PRIMARY KEY', 'UNIQUE', 'DEFAULT'],
      tables: [],
      prompt: 'Tạo bảng tạm `tmp_members` gồm: `id INT PRIMARY KEY`, `email TEXT NOT NULL UNIQUE`, `role TEXT NOT NULL DEFAULT \'viewer\'`. Sau đó chèn 1 dòng `(1, \'a@sqlab.vn\')` (dùng giá trị mặc định cho `role`).',
      edgeCases: 'Phải để `role` tự lấy giá trị mặc định `\'viewer\'`.',
      hints: ["CREATE TEMP TABLE tmp_members (id INT PRIMARY KEY, email TEXT NOT NULL UNIQUE, role TEXT NOT NULL DEFAULT 'viewer');"],
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.tmp_members;',
      starter: 'CREATE TEMP TABLE tmp_members (\n  \n);\nINSERT INTO tmp_members (id, email) VALUES (1, \'a@sqlab.vn\');\n',
      solution: `CREATE TEMP TABLE tmp_members (\n  id INT PRIMARY KEY,\n  email TEXT NOT NULL UNIQUE,\n  role TEXT NOT NULL DEFAULT 'viewer'\n);\nINSERT INTO tmp_members (id, email) VALUES (1, 'a@sqlab.vn');`,
      verifySql: 'SELECT id, email, role FROM tmp_members ORDER BY id;',
      explanation: 'Tổ hợp 4 ràng buộc nền tảng bảo vệ schema: `PRIMARY KEY`, `NOT NULL`, `UNIQUE`, `DEFAULT`.'
    },
    {
      id: 'L6-E2', level: 6, diff: 'easy', type: 'state', noOuterTx: true,
      title: '[Constraint] Kiểm tra CHECK chặn giá trị âm',
      tags: ['CHECK'],
      tables: [],
      prompt: 'Bảng tạm `tmp_prices` đã tạo với `CHECK (price > 0)`. Hãy thử `INSERT` 1 dòng giá âm (`price = -50`) để kiểm chứng PostgreSQL **từ chối bằng lỗi `check constraint`**!',
      edgeCases: 'Bài này đạt `Accepted` khi DB ném đúng lỗi vi phạm `CHECK`.',
      hints: ['INSERT INTO tmp_prices (id, price) VALUES (1, -50);'],
      setupSql: 'CREATE TEMP TABLE tmp_prices (id INT PRIMARY KEY, price NUMERIC(10,2) NOT NULL CHECK (price > 0));',
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.tmp_prices;',
      expectErrorRe: 'check constraint|violates check',
      starter: '-- Chèn giá âm để xác nhận ràng buộc CHECK hoạt động\nINSERT INTO tmp_prices (id, price) VALUES (1, -50);\n',
      solution: `INSERT INTO tmp_prices (id, price) VALUES (1, -50);`,
      explanation: 'Ràng buộc `CHECK` chặn dữ liệu sai logic nghiệp vụ ngay tại cổng ghi vào DB.'
    },
    {
      id: 'L6-E3', level: 6, diff: 'easy', type: 'state', noOuterTx: true,
      title: '[Constraint] Kiểm tra UNIQUE chặn email trùng lặp',
      tags: ['UNIQUE'],
      tables: [],
      prompt: 'Bảng tạm `tmp_users` đã có sẵn dòng `(1, \'an@sqlab.vn\')` với cột `email UNIQUE`. Hãy viết `INSERT` thêm user `id = 2` dùng trùng email `\'an@sqlab.vn\'` để xác nhận lỗi `duplicate key`!',
      edgeCases: 'Hệ thống chấm đạt khi DB ném đúng lỗi `unique constraint`.',
      hints: ["INSERT INTO tmp_users (id, email) VALUES (2, 'an@sqlab.vn');"],
      setupSql: "CREATE TEMP TABLE tmp_users (id INT PRIMARY KEY, email TEXT UNIQUE); INSERT INTO tmp_users VALUES (1, 'an@sqlab.vn');",
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.tmp_users;',
      expectErrorRe: 'duplicate key|unique constraint',
      starter: "INSERT INTO tmp_users (id, email) VALUES (2, 'an@sqlab.vn');\n",
      solution: `INSERT INTO tmp_users (id, email) VALUES (2, 'an@sqlab.vn');`,
      explanation: 'PostgreSQL tự tạo B-Tree Unique Index đằng sau mọi ràng buộc `UNIQUE`.'
    },
    {
      id: 'L6-E4', level: 6, diff: 'easy', type: 'state', noOuterTx: true,
      title: '[Constraint] Kiểm tra FOREIGN KEY chặn bản ghi mồ côi (orphan)',
      tags: ['FOREIGN KEY'],
      tables: [],
      prompt: 'Bảng `tmp_orders` có khóa ngoại `cust_id REFERENCES tmp_cust(id)` (chỉ có `cust_id = 1`). Hãy thử `INSERT` đơn hàng `cust_id = 999` để thấy PostgreSQL chặn orphan record!',
      edgeCases: 'Bài đạt `Accepted` khi DB ném lỗi `foreign key constraint`.',
      hints: ['INSERT INTO tmp_orders (id, cust_id) VALUES (10, 999);'],
      setupSql: 'CREATE TEMP TABLE tmp_cust (id INT PRIMARY KEY); INSERT INTO tmp_cust VALUES (1); CREATE TEMP TABLE tmp_orders (id INT PRIMARY KEY, cust_id INT NOT NULL REFERENCES tmp_cust(id));',
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.tmp_orders, pg_temp.tmp_cust;',
      expectErrorRe: 'foreign key constraint|violates foreign key',
      starter: 'INSERT INTO tmp_orders (id, cust_id) VALUES (10, 999);\n',
      solution: `INSERT INTO tmp_orders (id, cust_id) VALUES (10, 999);`,
      explanation: '`FOREIGN KEY` bảo toàn liên kết giữa bảng con và bảng cha ở mức database.'
    },
    {
      id: 'L6-M1', level: 6, diff: 'medium', type: 'state', noOuterTx: true,
      title: '[FK Cascade] Thiết kế ON DELETE CASCADE khi xóa khách hàng',
      tags: ['FOREIGN KEY', 'ON DELETE CASCADE'],
      tables: [],
      prompt: 'Bảng `tmp_p(id)` có sẵn `(1)` và `(2)`. Tạo bảng con `tmp_c(id INT PRIMARY KEY, pid INT REFERENCES tmp_p(id) ON DELETE CASCADE)`, chèn `(10, 1), (11, 2)`, sau đó `DELETE FROM tmp_p WHERE id = 1;`.',
      edgeCases: 'Khi xóa `tmp_p.id = 1`, dòng con `(10, 1)` phải tự động bị xóa theo!',
      hints: ['Khai báo REFERENCES tmp_p(id) ON DELETE CASCADE.'],
      setupSql: 'CREATE TEMP TABLE tmp_p (id INT PRIMARY KEY); INSERT INTO tmp_p VALUES (1), (2);',
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.tmp_c, pg_temp.tmp_p;',
      starter: 'CREATE TEMP TABLE tmp_c (\n  id INT PRIMARY KEY,\n  pid INT REFERENCES tmp_p(id) ON DELETE CASCADE\n);\n',
      solution: `CREATE TEMP TABLE tmp_c (\n  id INT PRIMARY KEY,\n  pid INT REFERENCES tmp_p(id) ON DELETE CASCADE\n);\nINSERT INTO tmp_c VALUES (10, 1), (11, 2);\nDELETE FROM tmp_p WHERE id = 1;`,
      verifySql: 'SELECT id, pid FROM tmp_c ORDER BY id;',
      explanation: 'Dùng `ON DELETE CASCADE` cẩn trọng (cực nguy hiểm nếu lỡ `DELETE` nhầm bảng cha!).'
    },
    {
      id: 'L6-M2', level: 6, diff: 'medium', type: 'state', noOuterTx: true,
      title: '[Transaction] Chuyển 300 từ tài khoản 1 sang tài khoản 2 nguyên tử',
      tags: ['BEGIN', 'COMMIT', 'ACID'],
      tables: [],
      prompt: 'Bảng `tmp_acc` có `(1, 1000)` và `(2, 500)`. Bọc trong **`BEGIN; ... COMMIT;`**: trừ `300` của `id = 1` và cộng `300` vào `id = 2`.',
      edgeCases: 'Tổng số dư 2 tài khoản trước và sau phải luôn giữ nguyên `1500`!',
      hints: ['BEGIN; UPDATE tmp_acc SET bal = bal - 300 WHERE id = 1; UPDATE tmp_acc SET bal = bal + 300 WHERE id = 2; COMMIT;'],
      setupSql: 'CREATE TEMP TABLE tmp_acc (id INT PRIMARY KEY, bal INT NOT NULL CHECK (bal >= 0)); INSERT INTO tmp_acc VALUES (1, 1000), (2, 500);',
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.tmp_acc;',
      starter: 'BEGIN;\n  \nCOMMIT;\n',
      solution: `BEGIN;\n  UPDATE tmp_acc SET bal = bal - 300 WHERE id = 1;\n  UPDATE tmp_acc SET bal = bal + 300 WHERE id = 2;\nCOMMIT;`,
      verifySql: 'SELECT id, bal FROM tmp_acc ORDER BY id;',
      explanation: 'Mọi nghiệp vụ ghi nhiều dòng liên quan tiền tệ bắt buộc nằm trọn trong 1 transaction.'
    },
    {
      id: 'L6-M3', level: 6, diff: 'medium', type: 'state', noOuterTx: true,
      title: '[SAVEPOINT] Rollback cục bộ 1 dòng lỗi giữa Transaction',
      tags: ['SAVEPOINT', 'ROLLBACK TO'],
      tables: [],
      prompt: 'Trên bảng `tmp_log(id INT PRIMARY KEY, note TEXT)`: mở `BEGIN`, chèn `(1, \'ok1\')`, đặt `SAVEPOINT sp1`, chèn `(2, \'nham\')`, **`ROLLBACK TO SAVEPOINT sp1`**, chèn `(3, \'ok2\')` rồi `COMMIT`.',
      edgeCases: 'Kết quả cuối cùng chỉ được có dòng `1` và `3` (dòng `2` đã bị hoàn nguyên cục bộ!).',
      hints: ['ROLLBACK TO SAVEPOINT sp1; trước khi chèn dòng 3.'],
      setupSql: 'CREATE TEMP TABLE tmp_log (id INT PRIMARY KEY, note TEXT);',
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.tmp_log;',
      starter: "BEGIN;\n  INSERT INTO tmp_log VALUES (1, 'ok1');\n  \nCOMMIT;\n",
      solution: `BEGIN;\n  INSERT INTO tmp_log VALUES (1, 'ok1');\n  SAVEPOINT sp1;\n  INSERT INTO tmp_log VALUES (2, 'nham');\n  ROLLBACK TO SAVEPOINT sp1;\n  INSERT INTO tmp_log VALUES (3, 'ok2');\nCOMMIT;`,
      verifySql: 'SELECT id, note FROM tmp_log ORDER BY id;',
      explanation: '`SAVEPOINT` giúp cô lập phần rủi ro trong 1 batch dài mà không làm mất dữ liệu hợp lệ trước đó.'
    },
    {
      id: 'L6-M4', level: 6, diff: 'medium', type: 'query', orderMatters: true,
      title: '[Catalog] Kiểm tra danh sách PK & FK của bảng orders qua pg_constraint',
      tags: ['pg_constraint', 'Metadata'],
      tables: ['orders'],
      prompt: 'Truy vấn system catalog `pg_constraint` để liệt kê mọi ràng buộc `PRIMARY KEY` (`\'p\'`) và `FOREIGN KEY` (`\'f\'`) của bảng `orders`: `contype, def` (`pg_get_constraintdef(oid)`). Sắp xếp `contype DESC, def ASC`.',
      edgeCases: 'Lọc `conrelid = \'orders\'::regclass AND contype IN (\'p\', \'f\')`.',
      hints: ["SELECT contype, pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conrelid = 'orders'::regclass AND contype IN ('p','f')"],
      starter: "SELECT contype, pg_get_constraintdef(oid) AS def\nFROM pg_constraint\n",
      solution: `SELECT contype, pg_get_constraintdef(oid) AS def\nFROM pg_constraint\nWHERE conrelid = 'orders'::regclass\n  AND contype IN ('p', 'f')\nORDER BY contype DESC, def ASC;`,
      explanation: 'Biết đọc `pg_constraint`, `pg_class`, `pg_indexes` giúp debug schema trên production cực nhanh.'
    },
    {
      id: 'L6-H1', level: 6, diff: 'hard', type: 'state', noOuterTx: true,
      title: '[Schema] Ràng buộc Composite PK & CHECK logic đa cột',
      tags: ['Composite PK', 'CHECK'],
      tables: [],
      prompt: 'Tạo bảng tạm `tmp_scd_range` gồm: `cust_id INT`, `valid_from DATE`, `valid_to DATE`, `tier TEXT`, **`PRIMARY KEY (cust_id, valid_from)`**, **`CHECK (valid_to > valid_from)`** và **`CHECK (tier IN (\'Silver\',\'Gold\',\'VIP\'))`**. Chèn 2 dòng hợp lệ: `(1, \'2026-01-01\', \'2026-02-01\', \'Silver\')` và `(1, \'2026-02-01\', \'9999-12-31\', \'Gold\')`.',
      edgeCases: 'Ràng buộc đa cột phải viết ở mức bảng (cuối `CREATE TABLE`).',
      hints: ['PRIMARY KEY (cust_id, valid_from), CHECK (valid_to > valid_from)'],
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.tmp_scd_range;',
      starter: 'CREATE TEMP TABLE tmp_scd_range (\n  \n);\n',
      solution: `CREATE TEMP TABLE tmp_scd_range (\n  cust_id INT NOT NULL,\n  valid_from DATE NOT NULL,\n  valid_to DATE NOT NULL,\n  tier TEXT NOT NULL,\n  PRIMARY KEY (cust_id, valid_from),\n  CHECK (valid_to > valid_from),\n  CHECK (tier IN ('Silver', 'Gold', 'VIP'))\n);\nINSERT INTO tmp_scd_range VALUES\n  (1, '2026-01-01', '2026-02-01', 'Silver'),\n  (1, '2026-02-01', '9999-12-31', 'Gold');`,
      verifySql: 'SELECT cust_id, valid_from, valid_to, tier FROM tmp_scd_range ORDER BY valid_from;',
      explanation: 'Tư duy thiết kế constraint đa cột là nền móng trước khi làm bảng SCD Type 2 ở Level 10.'
    },
    {
      id: 'L6-H2', level: 6, diff: 'hard', type: 'state', noOuterTx: true,
      title: '[PG 15+] UNIQUE NULLS NOT DISTINCT chặn 2 dòng trùng NULL',
      tags: ['UNIQUE', 'NULL'],
      tables: [],
      prompt: 'Mặc định trong SQL, `UNIQUE (code)` **cho phép chèn nhiều dòng `NULL`**. Hãy tạo bảng tạm `tmp_cfg(id INT PRIMARY KEY, code TEXT)` dùng **`UNIQUE NULLS NOT DISTINCT (code)`** rồi thử chèn `(1, NULL)` và `(2, NULL)` để thấy PG15+ chặn lại!',
      edgeCases: 'Đạt `Accepted` khi câu chèn dòng `NULL` thứ 2 bị báo lỗi `duplicate key`!',
      hints: ['CREATE TEMP TABLE tmp_cfg (id INT PRIMARY KEY, code TEXT UNIQUE NULLS NOT DISTINCT);'],
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.tmp_cfg;',
      expectErrorRe: 'duplicate key|unique constraint',
      starter: 'CREATE TEMP TABLE tmp_cfg (\n  id INT PRIMARY KEY,\n  code TEXT UNIQUE NULLS NOT DISTINCT\n);\nINSERT INTO tmp_cfg VALUES (1, NULL), (2, NULL);\n',
      solution: `CREATE TEMP TABLE tmp_cfg (\n  id INT PRIMARY KEY,\n  code TEXT UNIQUE NULLS NOT DISTINCT\n);\nINSERT INTO tmp_cfg VALUES (1, NULL), (2, NULL);`,
      explanation: 'Tính năng đắt giá của PostgreSQL 15+ giúp chặn duplicate tự nhiên khi cột natural key có thể NULL.'
    },
    {
      id: 'L6-H3', level: 6, diff: 'hard', type: 'state', noOuterTx: true,
      title: '[Migration Safety] SET LOCAL lock_timeout & Atomic Rename Swap',
      tags: ['lock_timeout', 'DDL Transaction'],
      tables: [],
      prompt: 'Trên bảng cũ `tmp_live(v TEXT)` đang chứa `(\'v1\')` và bảng mới `tmp_next(v TEXT)` chứa `(\'v2\')`: mở `BEGIN`, đặt **`SET LOCAL lock_timeout = \'3s\'`**, hoán đổi (`DROP TABLE tmp_live; ALTER TABLE tmp_next RENAME TO tmp_live;`) rồi `COMMIT`.',
      edgeCases: 'Đặt `lock_timeout` giúp DDL fail nhanh trong 3s thay vì khóa dây chuyền làm sập app!',
      hints: ["SET LOCAL lock_timeout = '3s'; bên trong BEGIN ... COMMIT."],
      setupSql: "CREATE TEMP TABLE tmp_live (v TEXT); INSERT INTO tmp_live VALUES ('v1'); CREATE TEMP TABLE tmp_next (v TEXT); INSERT INTO tmp_next VALUES ('v2');",
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.tmp_live, pg_temp.tmp_next;',
      starter: "BEGIN;\n  SET LOCAL lock_timeout = '3s';\n  \nCOMMIT;\n",
      solution: `BEGIN;\n  SET LOCAL lock_timeout = '3s';\n  DROP TABLE tmp_live;\n  ALTER TABLE tmp_next RENAME TO tmp_live;\nCOMMIT;`,
      verifySql: 'SELECT v FROM tmp_live;',
      explanation: 'Trong PostgreSQL, `ALTER TABLE ... RENAME` chạy trong transaction tạo atomic swap gần như zero-downtime.'
    },
    {
      id: 'L6-C1', level: 6, diff: 'combo', type: 'state', noOuterTx: true,
      title: 'Ví điện tử: Thiết kế Schema + Constraint + Batch nạp/chuyển hợp lệ',
      tags: ['CHECK', 'FK', 'Transaction'],
      tables: [],
      prompt: 'Tạo `tmp_wallet(uid INT PRIMARY KEY, bal INT NOT NULL CHECK (bal >= 0))` và `tmp_tx(tid INT PRIMARY KEY, uid INT NOT NULL REFERENCES tmp_wallet(uid), amt INT NOT NULL CHECK (amt <> 0))`. Nạp ví `(1, 500), (2, 100)`, rồi trong 1 `BEGIN ... COMMIT` chuyển `200` từ ví 1 sang ví 2 và ghi 2 dòng lịch sử `(101, 1, -200), (102, 2, 200)`.',
      edgeCases: 'Dùng `verifySql` kiểm tra cả số dư cuối lẫn sổ cái `tmp_tx`.',
      hints: ['Kết hợp CREATE TEMP TABLE + INSERT + BEGIN/UPDATE/INSERT/COMMIT.'],
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.tmp_tx, pg_temp.tmp_wallet;',
      starter: 'CREATE TEMP TABLE tmp_wallet (\n  uid INT PRIMARY KEY,\n  bal INT NOT NULL CHECK (bal >= 0)\n);\n',
      solution: `CREATE TEMP TABLE tmp_wallet (\n  uid INT PRIMARY KEY,\n  bal INT NOT NULL CHECK (bal >= 0)\n);\nCREATE TEMP TABLE tmp_tx (\n  tid INT PRIMARY KEY,\n  uid INT NOT NULL REFERENCES tmp_wallet(uid),\n  amt INT NOT NULL CHECK (amt <> 0)\n);\nINSERT INTO tmp_wallet VALUES (1, 500), (2, 100);\nBEGIN;\n  UPDATE tmp_wallet SET bal = bal - 200 WHERE uid = 1;\n  UPDATE tmp_wallet SET bal = bal + 200 WHERE uid = 2;\n  INSERT INTO tmp_tx VALUES (101, 1, -200), (102, 2, 200);\nCOMMIT;`,
      verifySql: "SELECT 'wallet' AS tbl, uid AS id, uid AS ref_uid, bal AS val FROM tmp_wallet UNION ALL SELECT 'tx', tid, uid, amt FROM tmp_tx ORDER BY tbl, id;",
      explanation: 'Đảm bảo song song: Schema constraints (`CHECK/FK`) + Ledger audit + Atomic Transaction.'
    },
    {
      id: 'L6-C2', level: 6, diff: 'combo', type: 'query', orderMatters: true,
      title: 'Audit trước khi gắn Constraint: Đếm dòng vi phạm CHECK/NOT NULL trên raw_orders_dirty',
      tags: ['Data Quality', 'FILTER'],
      tables: ['raw_orders_dirty'],
      prompt: 'Trước khi áp `NOT NULL` & `CHECK (raw_amount > 0)` lên `raw_orders_dirty`, hãy viết 1 dòng báo cáo gồm: `tong_dong`, `loi_null_amount`, `loi_am_hoac_0`, `loi_null_email`.',
      edgeCases: 'Dùng `COUNT(*) FILTER (WHERE ...)` để quét cả 4 lỗi trong 1 lượt.',
      hints: ['FILTER (WHERE raw_amount IS NULL), FILTER (WHERE raw_amount <= 0), FILTER (WHERE customer_email IS NULL)'],
      starter: 'SELECT COUNT(*) AS tong_dong\nFROM raw_orders_dirty;\n',
      solution: `SELECT COUNT(*) AS tong_dong,\n  COUNT(*) FILTER (WHERE raw_amount IS NULL) AS loi_null_amount,\n  COUNT(*) FILTER (WHERE raw_amount <= 0) AS loi_am_hoac_0,\n  COUNT(*) FILTER (WHERE customer_email IS NULL) AS loi_null_email\nFROM raw_orders_dirty;`,
      explanation: 'Trên production trước khi `ALTER TABLE ADD CONSTRAINT`, luôn audit trước để biết bao nhiêu dòng cũ vi phạm.'
    },
    {
      id: 'L6-R1', level: 6, diff: 'real', type: 'state', noOuterTx: true,
      title: '[Thực tế] Batch update đa bảng: Lỗi ở giữa phải ROLLBACK toàn bộ (từ sql.xlsx)',
      tags: ['ROLLBACK', 'ACID', 'Multi-table'],
      tables: [],
      prompt: 'Đúng chuẩn `sql.xlsx` Level 6: `tmp_inv` có `(1, 10)` (tồn kho 10) và `tmp_ord` rỗng. Hãy chạy `BEGIN`: trừ `tmp_inv` đi `5` (còn 5), chèn đơn `(100, 1, 5)` vào `tmp_ord`, rồi giả lập phát hiện lỗi nghiệp vụ giữa chừng bằng **`ROLLBACK;`** — đảm bảo cả 2 bảng **vẫn nguyên trạng ban đầu (tồn kho 10, không có đơn dở dang)**!',
      edgeCases: 'Kết thúc bằng `ROLLBACK;`, tuyệt đối không `COMMIT;`.',
      hints: ['BEGIN; UPDATE tmp_inv ...; INSERT INTO tmp_ord ...; ROLLBACK;'],
      setupSql: 'CREATE TEMP TABLE tmp_inv (pid INT PRIMARY KEY, stock INT NOT NULL CHECK (stock >= 0)); INSERT INTO tmp_inv VALUES (1, 10); CREATE TEMP TABLE tmp_ord (oid INT PRIMARY KEY, pid INT, qty INT);',
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.tmp_ord, pg_temp.tmp_inv;',
      starter: 'BEGIN;\n  UPDATE tmp_inv SET stock = stock - 5 WHERE pid = 1;\n  INSERT INTO tmp_ord VALUES (100, 1, 5);\n  \n',
      solution: `BEGIN;\n  UPDATE tmp_inv SET stock = stock - 5 WHERE pid = 1;\n  INSERT INTO tmp_ord VALUES (100, 1, 5);\nROLLBACK;`,
      verifySql: 'SELECT stock, (SELECT COUNT(*) FROM tmp_ord) AS ord_cnt FROM tmp_inv WHERE pid = 1;',
      explanation: 'Khi 1 batch thất bại ở bước giữa, `ROLLBACK` trả cả 2 bảng về trạng thái nhất quán trước đó.'
    },
    {
      id: 'L6-R2', level: 6, diff: 'real', type: 'state', noOuterTx: true,
      title: '[Thực tế] Batch Import an toàn với SAVEPOINT: bỏ qua dòng lỗi, ghi log & giữ dòng đúng',
      tags: ['SAVEPOINT', 'Batch ETL'],
      tables: [],
      prompt: 'Trên bảng `tmp_good(id INT PRIMARY KEY, qty INT CHECK (qty > 0))` và `tmp_err(id INT, reason TEXT)`: trong 1 `BEGIN ... COMMIT`, chèn `(1, 5)` hợp lệ, đặt `SAVEPOINT sp_bad`, giả lập hoàn nguyên dòng lỗi `(2, -3)` bằng `ROLLBACK TO SAVEPOINT sp_bad` (không chèn lỗi trực tiếp để tránh ngắt chuỗi batch SQL), ghi `(2, \'qty<=0\')` vào `tmp_err`, rồi chèn `(3, 8)` vào `tmp_good` và `COMMIT`.',
      edgeCases: 'Dùng `SAVEPOINT` để vẫn giữ được dòng 1 & 3 mà không hỏng cả batch.',
      hints: ['Lưu ý: ghi (2, \'qty<=0\') vào tmp_err SAU khi ROLLBACK TO SAVEPOINT sp_bad!'],
      setupSql: 'CREATE TEMP TABLE tmp_good (id INT PRIMARY KEY, qty INT CHECK (qty > 0)); CREATE TEMP TABLE tmp_err (id INT, reason TEXT);',
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.tmp_err, pg_temp.tmp_good;',
      starter: "BEGIN;\n  INSERT INTO tmp_good VALUES (1, 5);\n  SAVEPOINT sp_bad;\n  \nCOMMIT;\n",
      solution: `BEGIN;\n  INSERT INTO tmp_good VALUES (1, 5);\n  SAVEPOINT sp_bad;\n  ROLLBACK TO SAVEPOINT sp_bad;\n  INSERT INTO tmp_err VALUES (2, 'qty<=0');\n  INSERT INTO tmp_good VALUES (3, 8);\nCOMMIT;`,
      verifySql: "SELECT 'good' AS tbl, id, qty::text AS val FROM tmp_good UNION ALL SELECT 'err', id, reason FROM tmp_err ORDER BY tbl, id;",
      explanation: 'Kỹ thuật dead-letter / error quarantine: giữ toàn bộ bản ghi sạch và cô lập bản ghi bẩn vào bảng lỗi.'
    }
  ]
};
