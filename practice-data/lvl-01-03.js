'use strict';
/* Đợt 1: Full kiến thức & 45 bài tập PostgreSQL (Level 1, Level 2, Level 3) — đủ 5 dạng: Dễ, Trung bình, Nâng cao, Tổng hợp, Thực tế */

window.PRACTICE_CHUNKS['lvl-01-03'] = {
  theory: {
    1: {
      headline: 'Level 1 · SQL Foundation (PostgreSQL): Đọc đúng, lọc sạch & tổng hợp chuẩn',
      sections: [
        {
          title: '1. Thứ tự thực thi logic (rất khác thứ tự viết!)',
          paragraphs: [
            'Người mới hay viết `SELECT` trước nên tưởng DB chạy từ trên xuống. Thực tế PostgreSQL thực thi theo thứ tự: **`FROM` → `WHERE` → `GROUP BY` → `HAVING` → `SELECT` → `DISTINCT` → `ORDER BY` → `LIMIT / OFFSET`**.',
            'Hệ quả quan trọng: bạn **KHÔNG dùng được bí danh (alias) tạo ở `SELECT` bên trong `WHERE`**, nhưng dùng được trong `ORDER BY`! Và `WHERE` lọc **từng dòng trước khi gộp nhóm**, còn `HAVING` lọc **từng nhóm sau khi `GROUP BY`**.'
          ],
          code: "SELECT channel, COUNT(*) AS so_don\nFROM orders\nWHERE is_test = 0 AND status = 'COMPLETED' -- lọc dòng trước\nGROUP BY channel\nHAVING COUNT(*) >= 3                       -- lọc nhóm sau\nORDER BY so_don DESC\nLIMIT 5;"
        },
        {
          title: '2. Logic 3 giá trị (TRUE / FALSE / UNKNOWN) & xử lý NULL',
          paragraphs: [
            'Trong SQL, **`NULL` không bằng bất kỳ giá trị nào, kể cả `NULL`** (`NULL = NULL` trả về `UNKNOWN`). Vì vậy không bao giờ viết `= NULL` hay `<> NULL` — phải dùng **`IS NULL`**, **`IS NOT NULL`** hoặc **`IS DISTINCT FROM`** (coi 2 giá trị NULL là bằng nhau!).',
            'Lưu ý `COUNT(*)`: đếm mọi dòng (kể cả NULL); `COUNT(col)`: bỏ qua NULL; `SUM / AVG / MIN / MAX`: bỏ qua NULL (nên `AVG(bonus)` sẽ cao giả tạo nếu quên `COALESCE(bonus, 0)`!).'
          ],
          table: {
            headers: ['Biểu thức', 'Kết quả khi x = NULL', 'Ghi chú thực tế'],
            rows: [
              ['x = NULL', 'UNKNOWN (không lấy!)', 'Sai kinh điển — luôn dùng IS NULL'],
              ['x IS DISTINCT FROM 10', 'TRUE', 'So sánh an toàn kể cả khi x NULL'],
              ['COALESCE(x, 0)', '0', 'Thay NULL bằng giá trị mặc định'],
              ['NULLIF(y, 0)', 'Trả NULL nếu y = 0', 'Chặn lỗi division by zero'],
              ['COUNT(x) vs COUNT(*)', '0 vs 1', 'Dùng COUNT(*) để đếm số dòng thật']
            ]
          }
        },
        {
          title: '3. Phân biệt nhanh các bẫy PostgreSQL ở Level 1',
          bullets: [
            '**Chia số nguyên**: `5 / 2` trong PostgreSQL trả về **`2`** (cắt phần thập phân). Luôn viết `5.0 / 2` hoặc `5::numeric / 2`.',
            '**`ROUND(double precision, 2)` bị báo lỗi**: luôn ép **`ROUND((expr)::numeric, 2)`**!',
            '**`FILTER (WHERE ...)`**: vũ khí đặc sản của PostgreSQL gọn và dễ đọc hơn hẳn `SUM(CASE WHEN ... THEN 1 ELSE 0 END)`.',
            '**DML an toàn (`INSERT / UPDATE / DELETE`)**: luôn viết `SELECT` kiểm tra đúng tập dòng trước khi chạy `UPDATE / DELETE` có `WHERE`, hoặc bọc trong `BEGIN; ... ROLLBACK;`!'
          ],
          code: "SELECT channel,\n  COUNT(*) AS tong_don,\n  COUNT(*) FILTER (WHERE status = 'COMPLETED') AS don_thanh_cong,\n  ROUND((COUNT(*) FILTER (WHERE status = 'COMPLETED') * 100.0 / NULLIF(COUNT(*), 0))::numeric, 1) AS ty_le_pct\nFROM orders\nWHERE is_test = 0\nGROUP BY channel;"
        }
      ]
    },
    2: {
      headline: 'Level 2 · JOIN & Relational Thinking: Giữ đúng Grain & Chống Fan-out',
      sections: [
        {
          title: '1. Hiểu quan hệ 1-1, 1-N, N-N & khái niệm Grain (hạt dữ liệu)',
          paragraphs: [
            '**Grain** trả lời câu hỏi: *"Mỗi dòng trong kết quả đại diện cho 1 cái gì?"* (1 khách hàng? 1 đơn hàng? 1 dòng sản phẩm trong đơn?).',
            'Lỗi nặng nhất khi đi làm là **Fan-out (nhân bản dòng)**: bảng `orders` có 1 dòng/đơn (`order_id = 1007`), ghép sang `order_items` có 3 sản phẩm thì `order_id = 1007` biến thành **3 dòng**. Nếu lúc này bạn gọi `SUM(o.discount_pct)` hay `COUNT(*)` tưởng là số đơn thì **bị nhân 3 sai bét!**'
          ],
          table: {
            headers: ['Kiểu JOIN', 'Giữ dòng không khớp?', 'Ứng dụng chính'],
            rows: [
              ['INNER JOIN', 'Không', 'Chỉ lấy bản ghi khớp cả 2 bảng'],
              ['LEFT JOIN', 'Giữ bảng TRÁI (phải = NULL)', 'Liệt kê đủ khách (kể cả chưa mua đơn)'],
              ['RIGHT JOIN', 'Giữ bảng PHẢI', 'Ít dùng (thường đảo thứ tự viết LEFT JOIN)'],
              ['FULL OUTER JOIN', 'Giữ cả 2 bên', 'Đối soát dữ liệu 2 nguồn (reconciliation)'],
              ['CROSS JOIN', 'Tích Đề-các A × B', 'Sinh ma trận ngày × danh mục / kịch bản'],
              ['SELF JOIN', 'Nối bảng với chính nó', 'Sếp ↔ nhân viên, người giới thiệu, so cặp']
            ]
          }
        },
        {
          title: '2. Bẫy kinh điển: LEFT JOIN + lọc bảng phải ở WHERE',
          paragraphs: [
            'Khi viết `LEFT JOIN orders o ON o.customer_id = c.customer_id WHERE o.status = \'COMPLETED\'`, các khách chưa mua hàng có `o.status = NULL` → bị `WHERE` loại sạch → **`LEFT JOIN` âm thầm biến thành `INNER JOIN`!**',
            '**Cách sửa chuẩn:** chuyển điều kiện bảng phải vào trong **`ON (... AND o.status = \'COMPLETED\' AND o.is_test = 0)`**.'
          ],
          code: "-- ĐÚNG: vẫn giữ đủ 10 khách hàng (khách chưa có đơn COMPLETED -> so_don = 0)\nSELECT c.customer_id, c.full_name,\n  COUNT(o.order_id) AS so_don_ok\nFROM customers c\nLEFT JOIN orders o\n  ON o.customer_id = c.customer_id\n AND o.status = 'COMPLETED'\n AND o.is_test = 0\nGROUP BY c.customer_id, c.full_name\nORDER BY c.customer_id;"
        },
        {
          title: '3. Mẹo kiểm tra số dòng sau JOIN (Sanity Check)',
          bullets: [
            'Trước khi `JOIN`, ước lượng trước số dòng bảng gốc. Sau `JOIN`, nếu số dòng **tăng bất thường** → có quan hệ 1-N hoặc khóa join bị trùng!',
            'Khi muốn ghép 2 bảng con `1-N` độc lập (vd. `orders` và `app_events`) vào `customers`: **tổng hợp (aggregate) từng bảng con trước** về cùng grain `customer_id`, rồi mới `LEFT JOIN` lại — triệt tiêu 100% fan-out!',
            'Dùng **`LEFT JOIN ... WHERE right.id IS NULL`** (Anti-Join) để tìm bản ghi chưa phát sinh quan hệ (khách chưa mua, phòng ban chưa có nhân viên, sản phẩm tồn kho 0 lượt bán).'
          ]
        }
      ]
    },
    3: {
      headline: 'Level 3 · Subquery & CTE: Chia nhỏ Pipeline SQL sạch, dễ debug',
      sections: [
        {
          title: '1. Khi nào dùng Subquery, EXISTS hay NOT IN?',
          paragraphs: [
            '**Scalar Subquery** trả 1 ô (vd. `WHERE salary > (SELECT AVG(salary) FROM employees)`). **Correlated Subquery** tham chiếu ngược bảng ngoài (`WHERE e2.dept_id = e.dept_id`).',
            '**Quy tắc vàng `NOT EXISTS` vs `NOT IN`**: Nếu subquery của `NOT IN` chứa dù chỉ **1 giá trị `NULL`**, toàn bộ câu query trả về **0 dòng (rỗng)** vì `x <> NULL` là `UNKNOWN`! Đi làm hầu như luôn ưu tiên **`NOT EXISTS`** (vừa an toàn NULL vừa tối ưu Semi-Join / Anti-Join trong PostgreSQL).'
          ],
          table: {
            headers: ['Toán tử', 'An toàn với NULL?', 'Khi nào nên dùng'],
            rows: [
              ['EXISTS (SELECT 1 ...)', 'Có', 'Kiểm tra tồn tại nhanh — dừng ngay khi gặp dòng đầu'],
              ['NOT EXISTS (...)', 'Có (100% an toàn)', 'Thay thế bắt buộc cho NOT IN (SELECT ...)'],
              ['IN (...)', 'Có (khớp khác NULL)', 'Danh sách giá trị cố định hoặc nhỏ không NULL'],
              ['NOT IN (SELECT ...)', 'KHÔNG! (Bẫy rỗng)', 'Tránh dùng với subquery có thể chứa NULL'],
              ['ANY / ALL', 'Cẩn thận ALL với NULL', 'So sánh với cả tập (vd. > ALL (SELECT ...))']
            ]
          }
        },
        {
          title: '2. CTE (`WITH`) & Tư duy Pipeline nhiều tầng kiểu dbt',
          paragraphs: [
            '**CTE (`WITH`)** biến 1 câu SQL rối rắm lồng 4 lớp ngoặc thành các bước tuyến tính dễ đọc & dễ debug (trong SQLab có sẵn nút **`▶`** ở lề dòng để chạy thử riêng từng CTE!).',
            'Lưu ý PostgreSQL 12+: PG mặc định có thể *inline* CTE nếu chỉ dùng 1 lần. Thêm `AS MATERIALIZED (...)` khi muốn ép tính 1 lần rồi tái sử dụng nhiều chỗ (hoặc `NOT MATERIALIZED` để optimizer đẩy `WHERE` vào trong CTE).'
          ],
          code: "WITH clean_orders AS (\n  SELECT order_id, customer_id, order_date, discount_pct\n  FROM orders\n  WHERE status = 'COMPLETED' AND is_test = 0\n),\norder_totals AS (\n  SELECT o.order_id, o.customer_id,\n    SUM(oi.qty * oi.unit_price) * (1 - COALESCE(o.discount_pct, 0) / 100.0) AS net_rev\n  FROM clean_orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  GROUP BY o.order_id, o.customer_id, o.discount_pct\n)\nSELECT customer_id, ROUND(SUM(net_rev)::numeric, 2) AS total_rev\nFROM order_totals\nGROUP BY customer_id;"
        },
        {
          title: '3. Recursive CTE (`WITH RECURSIVE`): Cây tổ chức & Chuỗi số',
          paragraphs: [
            'Mọi `WITH RECURSIVE` gồm 2 phần nối bằng `UNION ALL`: **Anchor** (gốc, vd. CEO có `manager_id IS NULL`) và **Recursive Member** (bước lặp tham chiếu chính tên CTE đó). Luôn đặt **điều kiện dừng** rõ ràng (vd. `depth < 10`) để tránh vòng lặp vô hạn nếu dữ liệu có cycle!'
          ],
          code: "WITH RECURSIVE org AS (\n  SELECT emp_id, full_name, manager_id, 0 AS depth\n  FROM employees WHERE manager_id IS NULL\n  UNION ALL\n  SELECT e.emp_id, e.full_name, e.manager_id, o.depth + 1\n  FROM employees e\n  JOIN org o ON e.manager_id = o.emp_id\n  WHERE o.depth < 10\n)\nSELECT * FROM org ORDER BY depth, emp_id;"
        }
      ]
    }
  },

  problems: [
    /* ================= LEVEL 1: SQL FOUNDATION (15 bài) ================= */
    {
      id: 'L1-E1', level: 1, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Danh sách đơn hàng hợp lệ đang hoạt động',
      tags: ['SELECT', 'WHERE', 'ORDER BY'],
      tables: ['orders'],
      prompt: 'Từ bảng `orders` (danh sách đơn hàng), hãy lọc ra các **đơn hàng đã hoàn tất và KHÔNG phải đơn test**:\n- Điều kiện lọc: `status = \'COMPLETED\'` **và** `is_test = 0`.\n- Cột cần trả về: `order_id`, `customer_id`, `order_date`, `channel`.\n- Sắp xếp: `order_date` tăng dần, nếu cùng ngày thì `order_id` tăng dần.',
      edgeCases: 'Nhớ loại bỏ đơn test (`is_test = 1`) — đây là bẫy rất phổ biến ở DB production.',
      hints: ['Dùng WHERE status = \'COMPLETED\' AND is_test = 0.', 'ORDER BY order_date, order_id đảm bảo thứ tự ổn định.'],
      starter: 'SELECT order_id, customer_id, order_date, channel\nFROM orders\n',
      solution: `SELECT order_id, customer_id, order_date, channel\nFROM orders\nWHERE status = 'COMPLETED' AND is_test = 0\nORDER BY order_date ASC, order_id ASC;`,
      explanation: 'Lọc 2 điều kiện đồng thời bằng `AND` trên `orders` trước khi sắp xếp tăng dần theo ngày và mã đơn.'
    },
    {
      id: 'L1-E2', level: 1, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Danh sách thành phố khách hàng duy nhất (bỏ NULL)',
      tags: ['DISTINCT', 'IS NOT NULL'],
      tables: ['customers'],
      prompt: 'Từ bảng `customers`, hãy liệt kê danh sách các **thành phố khác nhau** của khách hàng:\n- Loại bỏ các dòng có `city IS NULL` (chưa có thông tin thành phố).\n- Loại bỏ trùng lặp (`DISTINCT`).\n- Cột cần trả về: `city`.\n- Sắp xếp: theo bảng chữ cái tăng dần (`city ASC`).',
      edgeCases: '`DISTINCT` giữ lại 1 dòng `NULL` nếu bạn quên lọc `WHERE city IS NOT NULL`.',
      hints: ['Thêm WHERE city IS NOT NULL trước khi SELECT DISTINCT city.', 'ORDER BY city ASC.'],
      starter: 'SELECT DISTINCT city\nFROM customers\n',
      solution: `SELECT DISTINCT city\nFROM customers\nWHERE city IS NOT NULL\nORDER BY city ASC;`,
      explanation: 'Loại dòng NULL ở `WHERE` giúp tập giá trị `DISTINCT` sạch sẽ thay vì có 1 ô NULL ở cuối.'
    },
    {
      id: 'L1-E3', level: 1, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Top 3 sản phẩm có giá bán cao nhất',
      tags: ['ORDER BY', 'LIMIT'],
      tables: ['products'],
      prompt: 'Từ bảng `products`, hãy tìm **3 sản phẩm đang kinh doanh có giá bán cao nhất**:\n- Điều kiện lọc: `is_active = 1` (bỏ sản phẩm ngừng bán).\n- Cột cần trả về: `product_id`, `product_name`, `category`, `unit_price`.\n- Sắp xếp: `unit_price` giảm dần; nếu bằng giá thì `product_id` tăng dần.\n- Giới hạn: chỉ lấy `3` dòng đầu (`LIMIT 3`).',
      edgeCases: 'Chỉ tính sản phẩm `is_active = 1` và luôn thêm cột phụ `product_id` khi `ORDER BY` để tránh tie-break ngẫu nhiên.',
      hints: ['WHERE is_active = 1', 'ORDER BY unit_price DESC, product_id ASC LIMIT 3'],
      starter: 'SELECT product_id, product_name, category, unit_price\nFROM products\n',
      solution: `SELECT product_id, product_name, category, unit_price\nFROM products\nWHERE is_active = 1\nORDER BY unit_price DESC, product_id ASC\nLIMIT 3;`,
      explanation: '`ORDER BY ... DESC LIMIT 3` là mẫu lấy Top-N cơ bản; thêm `product_id` giúp kết quả xác định khi có giá bằng nhau.'
    },
    {
      id: 'L1-E4', level: 1, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Tổng hợp nhân viên đang làm việc toàn công ty',
      tags: ['COUNT', 'SUM', 'AVG', 'MIN', 'MAX'],
      tables: ['employees'],
      prompt: 'Từ bảng `employees`, chỉ xét các nhân viên **đang làm việc (`is_active = 1`)** *(không tính nhân viên đã nghỉ có `is_active = 0`!)*.\nHãy trả về **đúng 1 dòng tổng hợp toàn công ty** gồm 5 cột:\n- `so_nv`: tổng số nhân viên đang làm việc (`COUNT(*)`).\n- `tong_luong`: tổng cột `salary` (`SUM(salary)`).\n- `luong_tb`: trung bình cộng cột `salary`, làm tròn **2 chữ số thập phân** (`ROUND(AVG(salary)::numeric, 2)`).\n- `luong_min`: mức lương `salary` thấp nhất (`MIN(salary)`).\n- `luong_max`: mức lương `salary` cao nhất (`MAX(salary)`).',
      edgeCases: 'Trong PostgreSQL, luôn ép `::numeric` trước khi `ROUND(..., 2)`.',
      hints: ['Lọc WHERE is_active = 1.', 'ROUND(AVG(salary)::numeric, 2) AS luong_tb.'],
      starter: 'SELECT COUNT(*) AS so_nv\nFROM employees\n',
      solution: `SELECT COUNT(*) AS so_nv,\n  SUM(salary) AS tong_luong,\n  ROUND(AVG(salary)::numeric, 2) AS luong_tb,\n  MIN(salary) AS luong_min,\n  MAX(salary) AS luong_max\nFROM employees\nWHERE is_active = 1;`,
      explanation: 'Các hàm aggregate tính trên toàn bộ tập dòng đã qua `WHERE is_active = 1`.'
    },
    {
      id: 'L1-M1', level: 1, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Tổng thu nhập nhân viên có xử lý thưởng NULL',
      tags: ['COALESCE', 'NULL'],
      tables: ['employees'],
      prompt: 'Từ bảng `employees`, lọc các nhân viên đang làm việc (`is_active = 1`) và tính **tổng thu nhập** cho từng người:\n- `emp_id`, `full_name`, `salary`: lấy nguyên từ bảng.\n- `bonus_chuan`: tiền thưởng `bonus`, nếu đang `NULL` thì quy về `0` (`COALESCE(bonus, 0)`).\n- `tong_thu_nhap`: `salary + COALESCE(bonus, 0)`.\n- Sắp xếp: `tong_thu_nhap` giảm dần; nếu bằng nhau thì `emp_id` tăng dần.',
      edgeCases: '`salary + NULL` sẽ trả về **`NULL`**, làm mất hoàn toàn tiền lương của nhân viên!',
      hints: ['Dùng COALESCE(bonus, 0) cho cả bonus_chuan và phép cộng.'],
      starter: 'SELECT emp_id, full_name, salary\nFROM employees\nWHERE is_active = 1\n',
      solution: `SELECT emp_id, full_name, salary,\n  COALESCE(bonus, 0) AS bonus_chuan,\n  salary + COALESCE(bonus, 0) AS tong_thu_nhap\nFROM employees\nWHERE is_active = 1\nORDER BY tong_thu_nhap DESC, emp_id ASC;`,
      explanation: '`COALESCE(bonus, 0)` bảo vệ phép cộng khỏi cơ chế lan truyền `NULL`.'
    },
    {
      id: 'L1-M2', level: 1, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Phân loại mức lương nhân viên bằng CASE WHEN',
      tags: ['CASE WHEN'],
      tables: ['employees'],
      prompt: 'Từ bảng `employees`, lọc các nhân viên đang làm việc (`is_active = 1`) và gắn nhãn cấp bậc `cap_bac` theo mức lương `salary`:\n- `salary >= 4000` → `\'Senior/Lead\'`\n- `2500 <= salary < 4000` → `\'Mid\'`\n- `salary < 2500` → `\'Junior\'`\n- Cột cần trả về: `emp_id`, `full_name`, `salary`, `cap_bac`.\n- Sắp xếp: `salary` giảm dần, `emp_id` tăng dần.',
      edgeCases: 'Thứ tự nhánh `WHEN` chạy từ trên xuống — nếu đặt `>= 2500` trước `>= 4000` thì nhóm `4000+` sẽ bị xếp nhầm thành `Mid`!',
      hints: ['Kiểm tra điều kiện salary >= 4000 trước salary >= 2500.', 'Đừng quên kết thúc biểu thức bằng END AS cap_bac.'],
      starter: 'SELECT emp_id, full_name, salary,\n  CASE\n    \n  END AS cap_bac\nFROM employees\nWHERE is_active = 1\n',
      solution: `SELECT emp_id, full_name, salary,\n  CASE\n    WHEN salary >= 4000 THEN 'Senior/Lead'\n    WHEN salary >= 2500 THEN 'Mid'\n    ELSE 'Junior'\n  END AS cap_bac\nFROM employees\nWHERE is_active = 1\nORDER BY salary DESC, emp_id ASC;`,
      explanation: '`CASE WHEN` dừng ở nhánh đúng đầu tiên nên luôn xếp ngưỡng lớn nhất lên trước.'
    },
    {
      id: 'L1-M3', level: 1, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Thống kê kênh bán hàng có tối thiểu 3 đơn thực',
      tags: ['GROUP BY', 'HAVING'],
      tables: ['orders'],
      prompt: 'Từ bảng `orders`, chỉ xét **đơn thật (`is_test = 0`)**. Hãy đếm số đơn theo từng kênh bán (`channel`) và chỉ giữ lại các kênh có **tối thiểu 3 đơn**:\n- Cột cần trả về: `channel`, `so_don` (`COUNT(*)`).\n- Điều kiện nhóm: `HAVING COUNT(*) >= 3`.\n- Sắp xếp: `so_don` giảm dần, `channel` tăng dần.',
      edgeCases: 'Không thể lọc `COUNT(*) >= 3` trong `WHERE` vì `WHERE` chạy trước `GROUP BY`.',
      hints: ['WHERE is_test = 0', 'GROUP BY channel HAVING COUNT(*) >= 3'],
      starter: 'SELECT channel, COUNT(*) AS so_don\nFROM orders\n',
      solution: `SELECT channel, COUNT(*) AS so_don\nFROM orders\nWHERE is_test = 0\nGROUP BY channel\nHAVING COUNT(*) >= 3\nORDER BY so_don DESC, channel ASC;`,
      explanation: '`WHERE` loại đơn test ở cấp dòng, `GROUP BY` gom theo kênh và `HAVING` giữ nhóm đạt tối thiểu 3 đơn.'
    },
    {
      id: 'L1-M4', level: 1, diff: 'medium', type: 'state',
      title: '[DML] Bổ sung thưởng khởi điểm 150 cho nhân viên active bị NULL bonus',
      tags: ['UPDATE', 'IS NULL'],
      tables: ['employees'],
      prompt: 'Viết câu lệnh **`UPDATE`** trên bảng `employees` để **cấp thưởng khởi điểm `150`** cho các nhân viên đáp ứng cả 2 điều kiện:\n- Đang làm việc: `is_active = 1`.\n- Chưa có thưởng: `bonus IS NULL`.\n*(Hệ thống tự chấm trong giao dịch `ROLLBACK` nên bảng gốc không bị thay đổi!)*',
      edgeCases: 'Đừng quên `is_active = 1` và đừng viết nhầm `bonus = NULL`!',
      hints: ['UPDATE employees SET bonus = 150 WHERE is_active = 1 AND bonus IS NULL;'],
      starter: '-- Viết câu UPDATE (chấm trong transaction an toàn ROLLBACK)\nUPDATE employees\nSET bonus = 150\n',
      solution: `UPDATE employees\nSET bonus = 150\nWHERE is_active = 1 AND bonus IS NULL;`,
      verifySql: `SELECT emp_id, bonus FROM employees ORDER BY emp_id;`,
      explanation: 'Khi cập nhật production, luôn lọc rõ điều kiện `is_active = 1 AND bonus IS NULL` và test trước trong transaction.'
    },
    {
      id: 'L1-H1', level: 1, diff: 'hard', type: 'query', orderMatters: true,
      title: 'Tỷ lệ biên lợi nhuận sản phẩm (%) an toàn chia 0',
      tags: ['NULLIF', 'ROUND', '::numeric'],
      tables: ['products'],
      prompt: 'Từ bảng `products`, xét các sản phẩm **đang bán (`is_active = 1`)**, hãy tính lợi nhuận và **biên lợi nhuận (%)**:\n- `product_id`, `product_name`, `category`: lấy nguyên từ bảng.\n- `loi_nhuan_sp`: `unit_price - cost`.\n- `bien_ln_pct`: `(unit_price - cost) * 100.0 / NULLIF(unit_price, 0)`, làm tròn **2 chữ số thập phân**.\n- Sắp xếp: `bien_ln_pct` giảm dần, `product_id` tăng dần.',
      edgeCases: 'Tránh chia số nguyên và tránh `division by zero` bằng `NULLIF(unit_price, 0)`.',
      hints: ['Dùng NULLIF(unit_price, 0) ở mẫu số.', 'Nhân 100.0 và ép ::numeric trước ROUND(..., 2).'],
      starter: 'SELECT product_id, product_name, category\nFROM products\nWHERE is_active = 1\n',
      solution: `SELECT product_id, product_name, category,\n  (unit_price - cost) AS loi_nhuan_sp,\n  ROUND(((unit_price - cost) * 100.0 / NULLIF(unit_price, 0))::numeric, 2) AS bien_ln_pct\nFROM products\nWHERE is_active = 1\nORDER BY bien_ln_pct DESC, product_id ASC;`,
      explanation: 'Mẫu chuẩn DE tính phần trăm: `ROUND((tu * 100.0 / NULLIF(mau, 0))::numeric, 2)`.'
    },
    {
      id: 'L1-H2', level: 1, diff: 'hard', type: 'query', orderMatters: true,
      title: 'So sánh an toàn IS DISTINCT FROM với discount_pct',
      tags: ['IS DISTINCT FROM', 'NULL'],
      tables: ['orders'],
      prompt: 'Từ bảng `orders`, xét các **đơn thật (`is_test = 0`)**. Hãy tìm mọi đơn có `discount_pct` **khác `0`** — **bao gồm cả các đơn chưa nhập giảm giá (`discount_pct IS NULL`)**:\n- Cột cần trả về: `order_id`, `customer_id`, `discount_pct`.\n- Gợi ý: dùng toán tử `IS DISTINCT FROM 0` (vì `<> 0` sẽ vô tình bỏ sót dòng `NULL`!).\n- Sắp xếp: `order_id` tăng dần.',
      edgeCases: 'Nếu viết `WHERE discount_pct <> 0` sẽ bị **rớt toàn bộ dòng `NULL`**!',
      hints: ['Dùng WHERE is_test = 0 AND discount_pct IS DISTINCT FROM 0.'],
      starter: 'SELECT order_id, customer_id, discount_pct\nFROM orders\n',
      solution: `SELECT order_id, customer_id, discount_pct\nFROM orders\nWHERE is_test = 0 AND discount_pct IS DISTINCT FROM 0\nORDER BY order_id ASC;`,
      explanation: '`IS DISTINCT FROM` coi `NULL` là một giá trị khác với `0` nên bắt đủ cả đơn NULL và đơn > 0.'
    },
    {
      id: 'L1-H3', level: 1, diff: 'hard', type: 'query', orderMatters: true,
      title: 'Bảng đếm chéo trạng thái đơn theo kênh (FILTER WHERE)',
      tags: ['FILTER', 'GROUP BY'],
      tables: ['orders'],
      prompt: 'Từ bảng `orders`, xét các **đơn thật (`is_test = 0`)**. Gom theo từng kênh bán (`channel`) và đếm số đơn theo từng trạng thái (pivot ngang trong 1 lượt quét):\n- `channel`: tên kênh bán.\n- `tong_don`: tổng số đơn của kênh (`COUNT(*)`).\n- `sl_completed`: số đơn `status = \'COMPLETED\'`.\n- `sl_cancelled`: số đơn `status = \'CANCELLED\'`.\n- `sl_pending`: số đơn `status = \'PENDING\'`.\n- Sắp xếp: `channel` tăng dần.',
      edgeCases: 'Dùng `FILTER (WHERE ...)` gọn hơn và không cần lo `NULL` như `CASE WHEN`.',
      hints: ["COUNT(*) FILTER (WHERE status = 'COMPLETED') AS sl_completed"],
      starter: 'SELECT channel, COUNT(*) AS tong_don\nFROM orders\nWHERE is_test = 0\nGROUP BY channel\n',
      solution: `SELECT channel,\n  COUNT(*) AS tong_don,\n  COUNT(*) FILTER (WHERE status = 'COMPLETED') AS sl_completed,\n  COUNT(*) FILTER (WHERE status = 'CANCELLED') AS sl_cancelled,\n  COUNT(*) FILTER (WHERE status = 'PENDING') AS sl_pending\nFROM orders\nWHERE is_test = 0\nGROUP BY channel\nORDER BY channel ASC;`,
      explanation: '`FILTER (WHERE ...)` là chuẩn ANSI/PostgreSQL giúp pivot nhiều điều kiện ngay trong 1 lần quét bảng.'
    },
    {
      id: 'L1-C1', level: 1, diff: 'combo', type: 'query', orderMatters: true,
      title: 'Phân loại khách hàng làm sạch NULL segment & city',
      tags: ['COALESCE', 'CASE WHEN', 'GROUP BY'],
      tables: ['customers'],
      prompt: 'Từ bảng `customers`, hãy thống kê khách hàng theo **phân khúc đã chuẩn hóa**:\n- `segment_chuan`: giá trị `segment`, nếu `NULL` thì thay bằng `\'Unknown\'` (`COALESCE(segment, \'Unknown\')`).\n- `so_khach`: tổng số khách thuộc nhóm (`COUNT(*)`).\n- `so_co_city`: số khách **có điền thành phố** (`COUNT(city)` — tự bỏ qua `NULL`).\n- Sắp xếp: `so_khach` giảm dần, `segment_chuan` tăng dần.',
      edgeCases: '`COUNT(city)` tự bỏ qua `NULL`, khác với `COUNT(*)`!',
      hints: ['Dùng COALESCE(segment, \'Unknown\') AS segment_chuan.', 'Dùng COUNT(city) AS so_co_city trước khi đổi NULL.'],
      starter: "SELECT COALESCE(segment, 'Unknown') AS segment_chuan\nFROM customers\n",
      solution: `SELECT COALESCE(segment, 'Unknown') AS segment_chuan,\n  COUNT(*) AS so_khach,\n  COUNT(city) AS so_co_city\nFROM customers\nGROUP BY COALESCE(segment, 'Unknown')\nORDER BY so_khach DESC, segment_chuan ASC;`,
      explanation: 'Kết hợp `COALESCE` cho nhóm và `COUNT(col)` để đếm chính xác mức độ đầy đủ dữ liệu (`city`).'
    },
    {
      id: 'L1-C2', level: 1, diff: 'combo', type: 'query', orderMatters: true,
      title: 'Chênh lệch lương TB thật (AVG COALESCE) vs AVG bỏ NULL',
      tags: ['COALESCE', 'AVG', 'HAVING', 'GROUP BY'],
      tables: ['employees'],
      prompt: 'Từ bảng `employees`, xét nhân viên **đang làm việc (`is_active = 1`)**. Gom theo phòng ban `dept_id` và **chỉ giữ phòng có từ 2 nhân viên trở lên**, để so sánh 2 cách tính thưởng trung bình:\n- `dept_id`: mã phòng ban.\n- `so_nv`: số nhân viên active của phòng.\n- `bonus_tb_bo_null`: `ROUND(AVG(bonus)::numeric, 2)` *(SQL tự bỏ dòng NULL khỏi mẫu số)*.\n- `bonus_tb_thuc`: `ROUND(AVG(COALESCE(bonus, 0))::numeric, 2)` *(coi NULL = 0 khi tính TB)*.\n- Sắp xếp: `dept_id` tăng dần.',
      edgeCases: 'Thấy rõ bẫy `AVG(bonus)` luôn cao hơn thực tế khi có nhân viên nhận thưởng `NULL`!',
      hints: ['WHERE is_active = 1 GROUP BY dept_id HAVING COUNT(*) >= 2.'],
      starter: 'SELECT dept_id, COUNT(*) AS so_nv\nFROM employees\n',
      solution: `SELECT dept_id,\n  COUNT(*) AS so_nv,\n  ROUND(AVG(bonus)::numeric, 2) AS bonus_tb_bo_null,\n  ROUND(AVG(COALESCE(bonus, 0))::numeric, 2) AS bonus_tb_thuc\nFROM employees\nWHERE is_active = 1\nGROUP BY dept_id\nHAVING COUNT(*) >= 2\nORDER BY dept_id ASC;`,
      explanation: 'Phân biệt `AVG(col)` và `AVG(COALESCE(col, 0))` giúp tránh báo cáo sai KPI thưởng/doanh số.'
    },
    {
      id: 'L1-R1', level: 1, diff: 'real', type: 'query', orderMatters: true,
      title: '[Thực tế] Báo cáo quỹ lương & thưởng theo phòng ban (từ sql.xlsx)',
      tags: ['GROUP BY', 'HAVING', 'COALESCE', 'FILTER'],
      tables: ['employees'],
      prompt: '[Bài thực tế theo sql.xlsx] Từ bảng `employees`, sếp yêu cầu báo cáo quỹ thu nhập theo phòng ban (`dept_id`) cho nhân viên **đang làm việc (`is_active = 1`)**, chỉ hiện các phòng có **tổng thu nhập >= 5000**:\n- `dept_id`: mã phòng ban.\n- `so_nv`: số nhân viên active trong phòng.\n- `so_nv_thieu_bonus`: số nhân viên đang bị `bonus IS NULL`.\n- `tong_quy_thu_nhap`: `SUM(salary + COALESCE(bonus, 0))`.\n- Sắp xếp: `tong_quy_thu_nhap` giảm dần, `dept_id` tăng dần.',
      edgeCases: 'Nhân viên không có thưởng (`bonus IS NULL`) vẫn phải tính đủ `salary` vào `tong_quy_thu_nhap`.',
      hints: ['COUNT(*) FILTER (WHERE bonus IS NULL) AS so_nv_thieu_bonus', 'HAVING SUM(salary + COALESCE(bonus, 0)) >= 5000'],
      starter: 'SELECT dept_id,\n  COUNT(*) AS so_nv\nFROM employees\nWHERE is_active = 1\nGROUP BY dept_id\n',
      solution: `SELECT dept_id,\n  COUNT(*) AS so_nv,\n  COUNT(*) FILTER (WHERE bonus IS NULL) AS so_nv_thieu_bonus,\n  SUM(salary + COALESCE(bonus, 0)) AS tong_quy_thu_nhap\nFROM employees\nWHERE is_active = 1\nGROUP BY dept_id\nHAVING SUM(salary + COALESCE(bonus, 0)) >= 5000\nORDER BY tong_quy_thu_nhap DESC, dept_id ASC;`,
      explanation: 'Đúng chuẩn bài toán thực tế Level 1 trong `sql.xlsx`: lọc active → xử lý NULL → đếm thiếu dữ liệu → gộp & lọc HAVING.'
    },
    {
      id: 'L1-R2', level: 1, diff: 'real', type: 'query', orderMatters: true,
      title: '[Thực tế] KPI tỷ lệ hoàn thành & dùng coupon theo kênh bán hàng',
      tags: ['FILTER', 'COALESCE', 'NULLIF', 'ROUND'],
      tables: ['orders'],
      prompt: '[Bài thực tế] Từ bảng `orders`, xét **đơn thật (`is_test = 0`)**. Gom theo kênh bán (`channel`), chỉ giữ kênh có **tổng đơn >= 3**, trả về 5 cột KPI:\n- `channel`: tên kênh bán.\n- `tong_don`: tổng số đơn thật.\n- `don_completed`: số đơn `status = \'COMPLETED\'`.\n- `don_co_coupon`: số đơn có mã giảm giá (`COUNT(coupon_code)`).\n- `ty_le_completed_pct`: phần trăm hoàn thành `don_completed * 100.0 / tong_don`, làm tròn **1 chữ số thập phân**.\n- Sắp xếp: `ty_le_completed_pct` giảm dần, `channel` tăng dần.',
      edgeCases: '`COUNT(coupon_code)` tự đếm đúng số đơn có mã giảm giá (bỏ NULL).',
      hints: ['Nhân 100.0 / NULLIF(COUNT(*), 0) rồi ép ::numeric trước ROUND(..., 1).'],
      starter: 'SELECT channel, COUNT(*) AS tong_don\nFROM orders\nWHERE is_test = 0\nGROUP BY channel\n',
      solution: `SELECT channel,\n  COUNT(*) AS tong_don,\n  COUNT(*) FILTER (WHERE status = 'COMPLETED') AS don_completed,\n  COUNT(coupon_code) AS don_co_coupon,\n  ROUND((COUNT(*) FILTER (WHERE status = 'COMPLETED') * 100.0 / NULLIF(COUNT(*), 0))::numeric, 1) AS ty_le_completed_pct\nFROM orders\nWHERE is_test = 0\nGROUP BY channel\nHAVING COUNT(*) >= 3\nORDER BY ty_le_completed_pct DESC, channel ASC;`,
      explanation: 'KPI theo kênh là báo cáo hằng ngày của DE/DA: đảm bảo loại test order và chống chia 0.'
    },

    /* ================= LEVEL 2: JOIN & RELATIONAL THINKING (15 bài) ================= */
    {
      id: 'L2-E1', level: 2, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Danh sách đơn hàng kèm tên & thành phố khách hàng',
      tags: ['INNER JOIN'],
      tables: ['orders', 'customers'],
      prompt: 'Ghép `orders` với `customers` để lấy `order_id, order_date, full_name, city, status` của các đơn `is_test = 0`. Sắp xếp `order_id ASC`.',
      edgeCases: 'Lưu ý khách `Hoàng Nam` có `city = NULL` vẫn phải xuất hiện (vì join theo `customer_id`, không lọc `city`).',
      hints: ['FROM orders o INNER JOIN customers c ON c.customer_id = o.customer_id'],
      starter: 'SELECT o.order_id, o.order_date, c.full_name, c.city, o.status\nFROM orders o\n',
      solution: `SELECT o.order_id, o.order_date, c.full_name, c.city, o.status\nFROM orders o\nINNER JOIN customers c ON c.customer_id = o.customer_id\nWHERE o.is_test = 0\nORDER BY o.order_id ASC;`,
      explanation: '`INNER JOIN` theo khóa ngoại `customer_id` nối đúng quan hệ 1-N mà không làm tăng số dòng đơn hàng.'
    },
    {
      id: 'L2-E2', level: 2, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Liệt kê toàn bộ phòng ban kể cả phòng chưa có nhân viên',
      tags: ['LEFT JOIN'],
      tables: ['departments', 'employees'],
      prompt: 'Liệt kê **mọi phòng ban** trong `departments` kèm số nhân viên đang làm việc (`is_active = 1`): `dept_id, dept_name, so_nv`. Sắp xếp `dept_id ASC`.',
      edgeCases: 'Đặt điều kiện `e.is_active = 1` ở **`WHERE`** sẽ làm mất phòng `Pháp chế` (0 nhân viên)! Phải đặt trong `ON`.',
      hints: ['LEFT JOIN employees e ON e.dept_id = d.dept_id AND e.is_active = 1', 'Dùng COUNT(e.emp_id) thay vì COUNT(*) để phòng trống trả 0!'],
      starter: 'SELECT d.dept_id, d.dept_name, COUNT(e.emp_id) AS so_nv\nFROM departments d\n',
      solution: `SELECT d.dept_id, d.dept_name, COUNT(e.emp_id) AS so_nv\nFROM departments d\nLEFT JOIN employees e ON e.dept_id = d.dept_id AND e.is_active = 1\nGROUP BY d.dept_id, d.dept_name\nORDER BY d.dept_id ASC;`,
      explanation: 'Hai nguyên tắc vàng của `LEFT JOIN`: điều kiện lọc bảng phải đặt ở `ON` và đếm bằng `COUNT(e.pk)` chứ không `COUNT(*)`.'
    },
    {
      id: 'L2-E3', level: 2, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Khách hàng chưa từng đặt bất kỳ đơn hàng nào (Anti-Join)',
      tags: ['LEFT JOIN', 'IS NULL'],
      tables: ['customers', 'orders'],
      prompt: 'Tìm các khách hàng **chưa từng có đơn hàng thật** (`is_test = 0`). Trả về `customer_id, full_name, city`, sắp xếp `customer_id ASC`.',
      edgeCases: 'Dùng `LEFT JOIN orders o ON o.customer_id = c.customer_id AND o.is_test = 0 WHERE o.order_id IS NULL`.',
      hints: ['Kiểm tra o.order_id IS NULL ở WHERE sau khi đã lọc is_test = 0 trong ON.'],
      starter: 'SELECT c.customer_id, c.full_name, c.city\nFROM customers c\n',
      solution: `SELECT c.customer_id, c.full_name, c.city\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.customer_id AND o.is_test = 0\nWHERE o.order_id IS NULL\nORDER BY c.customer_id ASC;`,
      explanation: 'Mẫu Anti-Join kinh điển: tìm dòng ở bảng trái không khớp dòng nào ở bảng phải.'
    },
    {
      id: 'L2-E4', level: 2, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Chi tiết từng dòng sản phẩm của đơn COMPLETED',
      tags: ['INNER JOIN'],
      tables: ['orders', 'order_items', 'products'],
      prompt: 'Ghép 3 bảng `orders → order_items → products` cho đơn `status = \'COMPLETED\' AND is_test = 0`. Trả về `order_id, product_name, qty, unit_price, line_total` (`qty * oi.unit_price`), sắp xếp `order_id ASC, product_name ASC`.',
      edgeCases: 'Luôn lấy `oi.unit_price` (giá bán tại thời điểm đặt đơn) chứ không lấy `p.unit_price` (giá hiện tại).',
      hints: ['Dùng alias o, oi, p và nhân oi.qty * oi.unit_price AS line_total.'],
      starter: 'SELECT o.order_id, p.product_name, oi.qty, oi.unit_price\nFROM orders o\n',
      solution: `SELECT o.order_id, p.product_name, oi.qty, oi.unit_price,\n  (oi.qty * oi.unit_price) AS line_total\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nJOIN products p ON p.product_id = oi.product_id\nWHERE o.status = 'COMPLETED' AND o.is_test = 0\nORDER BY o.order_id ASC, p.product_name ASC;`,
      explanation: 'Grain của kết quả là **1 dòng trên mỗi sản phẩm trong đơn (`order_id, product_id`)**.'
    },
    {
      id: 'L2-M1', level: 2, diff: 'medium', type: 'query', orderMatters: true,
      title: 'SELF JOIN: Danh sách nhân viên kèm tên quản lý trực tiếp',
      tags: ['SELF JOIN', 'LEFT JOIN'],
      tables: ['employees'],
      prompt: 'Với nhân viên active (`is_active = 1`), trả về `emp_id, full_name, title, manager_name` (nếu `manager_id IS NULL` như CEO thì ghi `\'(Không có)\'`). Sắp xếp `emp_id ASC`.',
      edgeCases: 'Nếu dùng `INNER JOIN` tự nối, CEO (`manager_id = NULL`) sẽ bị biến mất!',
      hints: ['LEFT JOIN employees m ON m.emp_id = e.manager_id', "COALESCE(m.full_name, '(Không có)') AS manager_name"],
      starter: 'SELECT e.emp_id, e.full_name, e.title\nFROM employees e\n',
      solution: `SELECT e.emp_id, e.full_name, e.title,\n  COALESCE(m.full_name, '(Không có)') AS manager_name\nFROM employees e\nLEFT JOIN employees m ON m.emp_id = e.manager_id\nWHERE e.is_active = 1\nORDER BY e.emp_id ASC;`,
      explanation: '`SELF JOIN` dùng 2 bí danh khác nhau (`e` nhân viên, `m` quản lý) trên cùng bảng `employees`.'
    },
    {
      id: 'L2-M2', level: 2, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Sản phẩm chưa từng được mua trong bất kỳ đơn COMPLETED nào',
      tags: ['LEFT JOIN', 'Anti-Join'],
      tables: ['products', 'order_items', 'orders'],
      prompt: 'Tìm các sản phẩm (cả active/inactive) chưa từng xuất hiện trong đơn `COMPLETED` & `is_test = 0`. Trả về `product_id, product_name, category`, sắp xếp `product_id ASC`.',
      edgeCases: 'Nhớ nối `orders` cùng điều kiện `COMPLETED` & `is_test = 0` trong phần subquery/LEFT JOIN để không tính nhầm đơn `CANCELLED`.',
      hints: ['Lọc order_items thuộc đơn COMPLETED & is_test=0 trong subquery hoặc join trước rồi LEFT JOIN từ products.'],
      starter: 'SELECT p.product_id, p.product_name, p.category\nFROM products p\n',
      solution: `SELECT p.product_id, p.product_name, p.category\nFROM products p\nLEFT JOIN (\n  SELECT DISTINCT oi.product_id\n  FROM order_items oi\n  JOIN orders o ON o.order_id = oi.order_id\n  WHERE o.status = 'COMPLETED' AND o.is_test = 0\n) sold ON sold.product_id = p.product_id\nWHERE sold.product_id IS NULL\nORDER BY p.product_id ASC;`,
      explanation: 'Tập `sold` chỉ gồm sản phẩm thực sự bán thành công; Anti-Join giữ đúng các mã ế hàng.'
    },
    {
      id: 'L2-M3', level: 2, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Giữ nguyên toàn bộ khách hàng & đếm số đơn COMPLETED (bẫy WHERE!)',
      tags: ['LEFT JOIN', 'ON vs WHERE'],
      tables: ['customers', 'orders'],
      prompt: 'Liệt kê **đủ 10 khách hàng** (`customer_id, full_name, so_don_completed`). Khách chưa mua hoặc chỉ có đơn hủy/pending vẫn phải hiện với `so_don_completed = 0`. Sắp xếp `so_don_completed DESC, customer_id ASC`.',
      edgeCases: 'Chính là bẫy kinh điển `LEFT JOIN ... WHERE o.status = \'COMPLETED\'` làm rớt mất khách `4, 8, 9, 10`!',
      hints: ["Đặt o.status = 'COMPLETED' AND o.is_test = 0 ngay bên trong ON (...)."],
      starter: 'SELECT c.customer_id, c.full_name, COUNT(o.order_id) AS so_don_completed\nFROM customers c\n',
      solution: `SELECT c.customer_id, c.full_name, COUNT(o.order_id) AS so_don_completed\nFROM customers c\nLEFT JOIN orders o\n  ON o.customer_id = c.customer_id\n AND o.status = 'COMPLETED'\n AND o.is_test = 0\nGROUP BY c.customer_id, c.full_name\nORDER BY so_don_completed DESC, c.customer_id ASC;`,
      explanation: 'Đưa bộ lọc của bảng phải vào `ON` giữ nguyên toàn bộ 10 dòng `customers`.'
    },
    {
      id: 'L2-M4', level: 2, diff: 'medium', type: 'query', orderMatters: true,
      title: 'SELF JOIN tìm nhân viên lương cao hơn quản lý trực tiếp',
      tags: ['SELF JOIN'],
      tables: ['employees'],
      prompt: 'Tìm các cặp nhân viên active có `e.salary > m.salary` (nếu không có dòng nào trả rỗng đúng cấu trúc cột): `emp_name, emp_salary, mgr_name, mgr_salary`. Sắp xếp `emp_name ASC`.',
      edgeCases: 'Trong dữ liệu hiện tại có thể là 0 dòng — đảm bảo đúng cú pháp & tên cột.',
      hints: ['INNER JOIN employees m ON m.emp_id = e.manager_id AND e.salary > m.salary.'],
      starter: 'SELECT e.full_name AS emp_name, e.salary AS emp_salary, m.full_name AS mgr_name, m.salary AS mgr_salary\nFROM employees e\n',
      solution: `SELECT e.full_name AS emp_name, e.salary AS emp_salary,\n  m.full_name AS mgr_name, m.salary AS mgr_salary\nFROM employees e\nJOIN employees m ON m.emp_id = e.manager_id\nWHERE e.is_active = 1 AND e.salary > m.salary\nORDER BY emp_name ASC;`,
      explanation: 'Bài phỏng vấn SQL kinh điển kiểm tra phản xạ `SELF JOIN` (kể cả edge case 0 kết quả).'
    },
    {
      id: 'L2-H1', level: 2, diff: 'hard', type: 'query', orderMatters: true,
      title: 'Đối soát Orders ↔ App Events bằng FULL OUTER JOIN',
      tags: ['FULL OUTER JOIN'],
      tables: ['orders', 'app_events'],
      prompt: 'So khớp tập đơn `COMPLETED` & `is_test = 0` trong `orders` với tập `order_id` duy nhất có event `purchase` trong `app_events` (`(payload->>\'order_id\')::int`). Trả về `order_id, recon_status` (`\'MATCHED\'`, `\'MISSING_EVENT\'`, `\'ORPHAN_EVENT\'`), sắp xếp `order_id ASC`.',
      edgeCases: 'Nhớ `SELECT DISTINCT` ở `app_events` trước khi `FULL OUTER JOIN` vì `order_id = 1001` có 2 event retry!',
      hints: ['Dùng COALESCE(o.order_id, e.order_id) AS order_id.', 'CASE WHEN o.order_id IS NULL ... WHEN e.order_id IS NULL ... ELSE ... END.'],
      starter: "SELECT COALESCE(o.order_id, e.order_id) AS order_id\nFROM (SELECT order_id FROM orders WHERE status = 'COMPLETED' AND is_test = 0) o\nFULL OUTER JOIN (\n  SELECT DISTINCT (payload->>'order_id')::int AS order_id\n  FROM app_events WHERE event_name = 'purchase'\n) e ON e.order_id = o.order_id\n",
      solution: `SELECT COALESCE(o.order_id, e.order_id) AS order_id,\n  CASE\n    WHEN o.order_id IS NULL THEN 'ORPHAN_EVENT'\n    WHEN e.order_id IS NULL THEN 'MISSING_EVENT'\n    ELSE 'MATCHED'\n  END AS recon_status\nFROM (SELECT order_id FROM orders WHERE status = 'COMPLETED' AND is_test = 0) o\nFULL OUTER JOIN (\n  SELECT DISTINCT (payload->>'order_id')::int AS order_id\n  FROM app_events WHERE event_name = 'purchase'\n) e ON e.order_id = o.order_id\nORDER BY order_id ASC;`,
      explanation: 'Khử trùng bảng `app_events` trước khi `FULL OUTER JOIN` đảm bảo grain `1 dòng = 1 order_id`.'
    },
    {
      id: 'L2-H2', level: 2, diff: 'hard', type: 'query', orderMatters: true,
      title: 'CROSS JOIN: Ma trận Kênh bán hàng × Danh mục sản phẩm',
      tags: ['CROSS JOIN', 'LEFT JOIN'],
      tables: ['orders', 'order_items', 'products'],
      prompt: 'Tạo ma trận mọi cặp `(channel, category)` có thể có (từ `DISTINCT channel` trong `orders WHERE is_test = 0` và `DISTINCT category` trong `products`), kèm tổng doanh thu gộp `gross_rev` (`0` nếu cặp đó chưa phát sinh đơn `COMPLETED`). Sắp xếp `channel ASC, category ASC`.',
      edgeCases: 'Phải `CROSS JOIN` 2 tập `DISTINCT` trước rồi mới `LEFT JOIN` dữ liệu đã gộp để không rớt ô `0`!',
      hints: ['Dựng tập `grid` bằng CROSS JOIN giữa DISTINCT channel và DISTINCT category.', 'LEFT JOIN bảng đã tính SUM(qty*unit_price) theo (channel, category).'],
      starter: 'WITH ch AS (SELECT DISTINCT channel FROM orders WHERE is_test = 0),\ncat AS (SELECT DISTINCT category FROM products)\n',
      solution: `SELECT ch.channel, cat.category,\n  COALESCE(s.gross_rev, 0) AS gross_rev\nFROM (SELECT DISTINCT channel FROM orders WHERE is_test = 0) ch\nCROSS JOIN (SELECT DISTINCT category FROM products) cat\nLEFT JOIN (\n  SELECT o.channel, p.category, SUM(oi.qty * oi.unit_price) AS gross_rev\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  JOIN products p ON p.product_id = oi.product_id\n  WHERE o.status = 'COMPLETED' AND o.is_test = 0\n  GROUP BY o.channel, p.category\n) s ON s.channel = ch.channel AND s.category = cat.category\nORDER BY ch.channel ASC, cat.category ASC;`,
      explanation: '`CROSS JOIN` cực hữu ích để lấp đầy ma trận báo cáo BI mà không để thiếu cặp có doanh thu 0.'
    },
    {
      id: 'L2-H3', level: 2, diff: 'hard', type: 'query', orderMatters: true,
      title: 'Phát hiện lỗi nhân bản Fan-out khi JOIN Orders ↔ Order_Items',
      tags: ['Fan-out', 'Grain', 'COUNT DISTINCT'],
      tables: ['orders', 'order_items'],
      prompt: 'Chứng minh hiện tượng Fan-out trên đơn `COMPLETED` & `is_test = 0`: trả về 1 dòng gồm `so_dong_sau_join` (`COUNT(*)`), `so_don_thuc_te` (`COUNT(DISTINCT o.order_id)`) và `so_dong_bi_nhan_ban` (`COUNT(*) - COUNT(DISTINCT o.order_id)`).',
      edgeCases: 'Thấy ngay chênh lệch giữa số dòng sau join và số đơn hàng gốc!',
      hints: ['COUNT(*) đếm theo grain order_items; COUNT(DISTINCT o.order_id) đếm theo grain orders.'],
      starter: "SELECT COUNT(*) AS so_dong_sau_join\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nWHERE o.status = 'COMPLETED' AND o.is_test = 0;\n",
      solution: `SELECT COUNT(*) AS so_dong_sau_join,\n  COUNT(DISTINCT o.order_id) AS so_don_thuc_te,\n  COUNT(*) - COUNT(DISTINCT o.order_id) AS so_dong_bi_nhan_ban\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nWHERE o.status = 'COMPLETED' AND o.is_test = 0;`,
      explanation: 'Khi `COUNT(*) > COUNT(DISTINCT pk)`, join đã thay đổi grain sang cấp chi tiết hơn — tuyệt đối không `SUM` cột cấp `orders` trực tiếp!'
    },
    {
      id: 'L2-C1', level: 2, diff: 'combo', type: 'query', orderMatters: true,
      title: 'Khách hàng + số đơn + doanh thu + số event (không Fan-out!)',
      tags: ['LEFT JOIN', 'Anti Fan-out', 'GROUP BY'],
      tables: ['customers', 'orders', 'order_items', 'app_events'],
      prompt: 'Với **đủ 10 khách hàng**, tính: `customer_id, full_name, so_don_ok` (đơn `COMPLETED`, `is_test = 0`), `gross_rev` (doanh thu gộp từ `order_items`), `so_events` (số dòng trong `app_events`). **Tuyệt đối không bị nhân chéo giữa `order_items` và `app_events`!** Sắp xếp `gross_rev DESC, customer_id ASC`.',
      edgeCases: 'Nếu JOIN thẳng `customers → orders → order_items → app_events`, cả `gross_rev` lẫn `so_events` sẽ bị nhân lên gấp nhiều lần!',
      hints: ['Tạo 2 subquery/CTE riêng: `rev` gộp theo customer_id, `evt` gộp theo customer_id.', 'LEFT JOIN cả hai vào bảng `customers`.'],
      starter: 'SELECT c.customer_id, c.full_name\nFROM customers c\n',
      solution: `SELECT c.customer_id, c.full_name,\n  COALESCE(r.so_don_ok, 0) AS so_don_ok,\n  COALESCE(r.gross_rev, 0) AS gross_rev,\n  COALESCE(e.so_events, 0) AS so_events\nFROM customers c\nLEFT JOIN (\n  SELECT o.customer_id,\n    COUNT(DISTINCT o.order_id) AS so_don_ok,\n    SUM(oi.qty * oi.unit_price) AS gross_rev\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'COMPLETED' AND o.is_test = 0\n  GROUP BY o.customer_id\n) r ON r.customer_id = c.customer_id\nLEFT JOIN (\n  SELECT customer_id, COUNT(*) AS so_events\n  FROM app_events\n  GROUP BY customer_id\n) e ON e.customer_id = c.customer_id\nORDER BY gross_rev DESC, c.customer_id ASC;`,
      explanation: 'Pre-aggregate từng bảng `1-N` về đúng grain `customer_id` trước khi `LEFT JOIN` là cách duy nhất triệt tiêu fan-out.'
    },
    {
      id: 'L2-C2', level: 2, diff: 'combo', type: 'query', orderMatters: true,
      title: 'Phân tích chương trình giới thiệu (Referral SELF JOIN)',
      tags: ['SELF JOIN', 'LEFT JOIN', 'GROUP BY'],
      tables: ['customers'],
      prompt: 'Đếm xem mỗi khách hàng đã giới thiệu được bao nhiêu người mới (`referred_by`). Chỉ giữ người giới thiệu được **>= 1 người**, trả về `referrer_id, referrer_name, so_nguoi_gt`. Sắp xếp `so_nguoi_gt DESC, referrer_id ASC`.',
      edgeCases: 'Join `c.customer_id = r.referred_by` (người đi giới thiệu = `c`, người được giới thiệu = `r`).',
      hints: ['FROM customers c JOIN customers r ON r.referred_by = c.customer_id'],
      starter: 'SELECT c.customer_id AS referrer_id, c.full_name AS referrer_name\nFROM customers c\n',
      solution: `SELECT c.customer_id AS referrer_id,\n  c.full_name AS referrer_name,\n  COUNT(r.customer_id) AS so_nguoi_gt\nFROM customers c\nJOIN customers r ON r.referred_by = c.customer_id\nGROUP BY c.customer_id, c.full_name\nORDER BY so_nguoi_gt DESC, referrer_id ASC;`,
      explanation: '`SELF JOIN` 1-N trên cột `referred_by` đếm chính xác độ phủ giới thiệu của từng khách.'
    },
    {
      id: 'L2-R1', level: 2, diff: 'real', type: 'query', orderMatters: true,
      title: '[Thực tế] Báo cáo doanh thu & lợi nhuận ròng theo danh mục (từ sql.xlsx)',
      tags: ['INNER JOIN', 'ROUND', 'SUM'],
      tables: ['orders', 'order_items', 'products'],
      prompt: 'Ghép `orders → order_items → products` cho đơn `COMPLETED` & `is_test = 0`. Tính theo `p.category`: `so_don` (`COUNT(DISTINCT o.order_id)`!), `tong_sl`, `doanh_thu_sau_giam` (`SUM(oi.qty * oi.unit_price * (1 - COALESCE(o.discount_pct, 0) / 100.0))`, làm tròn 2 chữ số), `loi_nhuan_gop` (`SUM(oi.qty * (oi.unit_price * (1 - COALESCE(o.discount_pct, 0) / 100.0) - p.cost))`, làm tròn 2 chữ số). Sắp xếp `doanh_thu_sau_giam DESC`.',
      edgeCases: 'Chú ý dùng `COUNT(DISTINCT o.order_id)` chứ không `COUNT(o.order_id)` vì 1 đơn có thể mua nhiều sản phẩm cùng danh mục!',
      hints: ['Dùng COALESCE(o.discount_pct, 0) / 100.0 để không mất đơn không có giảm giá.'],
      starter: 'SELECT p.category\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nJOIN products p ON p.product_id = oi.product_id\n',
      solution: `SELECT p.category,\n  COUNT(DISTINCT o.order_id) AS so_don,\n  SUM(oi.qty) AS tong_sl,\n  ROUND(SUM(oi.qty * oi.unit_price * (1 - COALESCE(o.discount_pct, 0) / 100.0))::numeric, 2) AS doanh_thu_sau_giam,\n  ROUND(SUM(oi.qty * (oi.unit_price * (1 - COALESCE(o.discount_pct, 0) / 100.0) - p.cost))::numeric, 2) AS loi_nhuan_gop\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nJOIN products p ON p.product_id = oi.product_id\nWHERE o.status = 'COMPLETED' AND o.is_test = 0\nGROUP BY p.category\nORDER BY doanh_thu_sau_giam DESC;`,
      explanation: 'Đúng chuẩn nối 3 bảng có kiểm soát grain đơn hàng bằng `COUNT(DISTINCT o.order_id)`.'
    },
    {
      id: 'L2-R2', level: 2, diff: 'real', type: 'query', orderMatters: true,
      title: '[Thực tế] Doanh số theo nhân viên Sales (gồm cả đơn Web tự phục vụ NULL)',
      tags: ['LEFT JOIN', 'COALESCE', 'SUM'],
      tables: ['orders', 'order_items', 'employees'],
      prompt: 'Tính tổng doanh thu gộp (`gross_rev`) và số đơn (`so_don`) theo người phụ trách bán cho đơn `COMPLETED` & `is_test = 0`. Nếu `sales_emp_id IS NULL` (đơn Web tự mua) ghi tên `\'Self-Serve Web\'`. Sắp xếp `gross_rev DESC, seller_name ASC`.',
      edgeCases: 'Dùng `LEFT JOIN employees` để đơn `1017` (`sales_emp_id IS NULL`) không bị biến mất khỏi báo cáo doanh thu công ty!',
      hints: ['Pre-aggregate order_items theo order_id trước, hoặc SUM(oi.qty * oi.unit_price) với COUNT(DISTINCT o.order_id).'],
      starter: "SELECT COALESCE(e.full_name, 'Self-Serve Web') AS seller_name\nFROM orders o\n",
      solution: `SELECT COALESCE(e.full_name, 'Self-Serve Web') AS seller_name,\n  COUNT(DISTINCT o.order_id) AS so_don,\n  SUM(oi.qty * oi.unit_price) AS gross_rev\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nLEFT JOIN employees e ON e.emp_id = o.sales_emp_id\nWHERE o.status = 'COMPLETED' AND o.is_test = 0\nGROUP BY COALESCE(e.full_name, 'Self-Serve Web')\nORDER BY gross_rev DESC, seller_name ASC;`,
      explanation: '`LEFT JOIN employees` đảm bảo tổng doanh thu khớp 100% với tổng toàn công ty (không sót đơn NULL sales).'
    },

    /* ================= LEVEL 3: SUBQUERY & CTE (15 bài) ================= */
    {
      id: 'L3-E1', level: 3, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Nhân viên có lương cao hơn trung bình công ty',
      tags: ['Scalar Subquery'],
      tables: ['employees'],
      prompt: 'Tìm nhân viên active (`is_active = 1`) có `salary` lớn hơn lương trung bình của toàn bộ nhân viên active. Trả về `emp_id, full_name, salary`, sắp xếp `salary DESC, emp_id ASC`.',
      edgeCases: 'Cả query ngoài và subquery đều phải lọc `is_active = 1`.',
      hints: ['WHERE is_active = 1 AND salary > (SELECT AVG(salary) FROM employees WHERE is_active = 1)'],
      starter: 'SELECT emp_id, full_name, salary\nFROM employees\n',
      solution: `SELECT emp_id, full_name, salary\nFROM employees\nWHERE is_active = 1\n  AND salary > (SELECT AVG(salary) FROM employees WHERE is_active = 1)\nORDER BY salary DESC, emp_id ASC;`,
      explanation: 'Scalar subquery trả về đúng 1 giá trị AVG để so sánh từng dòng.'
    },
    {
      id: 'L3-E2', level: 3, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Khách hàng từng có đơn COMPLETED (EXISTS)',
      tags: ['EXISTS'],
      tables: ['customers', 'orders'],
      prompt: 'Dùng **`EXISTS`** lấy `customer_id, full_name` của các khách hàng đã có ít nhất 1 đơn `COMPLETED` và `is_test = 0`. Sắp xếp `customer_id ASC`.',
      edgeCases: 'So với `JOIN`, `EXISTS` không bao giờ gây nhân bản dòng khách hàng khi khách có nhiều đơn!',
      hints: ['WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id AND ...)'],
      starter: 'SELECT c.customer_id, c.full_name\nFROM customers c\n',
      solution: `SELECT c.customer_id, c.full_name\nFROM customers c\nWHERE EXISTS (\n  SELECT 1 FROM orders o\n  WHERE o.customer_id = c.customer_id\n    AND o.status = 'COMPLETED'\n    AND o.is_test = 0\n)\nORDER BY c.customer_id ASC;`,
      explanation: '`EXISTS` dừng quét ngay ở bản ghi khớp đầu tiên và giữ nguyên grain bảng ngoài (`customers`).'
    },
    {
      id: 'L3-E3', level: 3, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Khách chưa từng có đơn CANCELLED (an toàn NULL bằng NOT EXISTS)',
      tags: ['NOT EXISTS'],
      tables: ['customers', 'orders'],
      prompt: 'Dùng **`NOT EXISTS`** liệt kê `customer_id, full_name` của các khách chưa từng có đơn `CANCELLED` (`is_test = 0`). Sắp xếp `customer_id ASC`.',
      edgeCases: 'Tránh thói quen dùng `NOT IN (SELECT ...)` vì rất dễ dính bẫy NULL.',
      hints: ["WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id AND o.status = 'CANCELLED' AND o.is_test = 0)"],
      starter: 'SELECT c.customer_id, c.full_name\nFROM customers c\n',
      solution: `SELECT c.customer_id, c.full_name\nFROM customers c\nWHERE NOT EXISTS (\n  SELECT 1 FROM orders o\n  WHERE o.customer_id = c.customer_id\n    AND o.status = 'CANCELLED'\n    AND o.is_test = 0\n)\nORDER BY c.customer_id ASC;`,
      explanation: '`NOT EXISTS` an toàn 100% trước NULL và PostgreSQL tối ưu thành Hash Anti Join rất nhanh.'
    },
    {
      id: 'L3-E4', level: 3, diff: 'easy', type: 'query', orderMatters: true,
      title: 'CTE đầu tiên: Tổng hợp doanh thu từng đơn hàng hợp lệ',
      tags: ['CTE', 'WITH'],
      tables: ['orders', 'order_items'],
      prompt: 'Viết CTE `valid_orders` lọc đơn `COMPLETED & is_test = 0`, rồi tính `order_id, gross_rev` cho từng đơn. Sắp xếp `gross_rev DESC, order_id ASC`.',
      edgeCases: 'Mỗi đơn hàng đúng 1 dòng đầu ra.',
      hints: ['WITH valid_orders AS (SELECT ... FROM orders WHERE ...)'],
      starter: "WITH valid_orders AS (\n  SELECT order_id FROM orders WHERE status = 'COMPLETED' AND is_test = 0\n)\n",
      solution: `WITH valid_orders AS (\n  SELECT order_id\n  FROM orders\n  WHERE status = 'COMPLETED' AND is_test = 0\n)\nSELECT v.order_id, SUM(oi.qty * oi.unit_price) AS gross_rev\nFROM valid_orders v\nJOIN order_items oi ON oi.order_id = v.order_id\nGROUP BY v.order_id\nORDER BY gross_rev DESC, v.order_id ASC;`,
      explanation: 'Tách bước lọc vào CTE giúp câu query ngoài cực ngắn gọn và dễ test riêng bằng nút ▶ trên gutter.'
    },
    {
      id: 'L3-M1', level: 3, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Nhân viên lương cao hơn trung bình chính phòng ban (Correlated)',
      tags: ['Correlated Subquery'],
      tables: ['employees'],
      prompt: 'Tìm nhân viên active (`is_active = 1`) có `salary` lớn hơn **lương trung bình nhân viên active trong cùng `dept_id`**. Trả về `emp_id, full_name, dept_id, salary`, sắp xếp `dept_id ASC, salary DESC`.',
      edgeCases: 'Phải liên kết `e2.dept_id = e.dept_id` bên trong subquery.',
      hints: ['WHERE e.salary > (SELECT AVG(e2.salary) FROM employees e2 WHERE e2.dept_id = e.dept_id AND e2.is_active = 1)'],
      starter: 'SELECT e.emp_id, e.full_name, e.dept_id, e.salary\nFROM employees e\n',
      solution: `SELECT e.emp_id, e.full_name, e.dept_id, e.salary\nFROM employees e\nWHERE e.is_active = 1\n  AND e.salary > (\n    SELECT AVG(e2.salary)\n    FROM employees e2\n    WHERE e2.dept_id = e.dept_id AND e2.is_active = 1\n  )\nORDER BY e.dept_id ASC, e.salary DESC;`,
      explanation: 'Correlated subquery so sánh từng nhân viên với chuẩn trung bình nội bộ phòng mình.'
    },
    {
      id: 'L3-M2', level: 3, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Sản phẩm đắt hơn TẤT CẢ sản phẩm nhóm Phụ kiện (ALL)',
      tags: ['ALL', 'Subquery'],
      tables: ['products'],
      prompt: 'Dùng toán tử **`> ALL (...)`** tìm các sản phẩm active có `unit_price` lớn hơn **mọi** sản phẩm active thuộc category `\'Phụ kiện\'`. Trả về `product_id, product_name, category, unit_price`, sắp xếp `unit_price DESC, product_id ASC`.',
      edgeCases: 'Nếu subquery có `NULL`, `> ALL` sẽ trả `FALSE/UNKNOWN` cho mọi dòng — nên đảm bảo `unit_price IS NOT NULL`.',
      hints: ["WHERE unit_price > ALL (SELECT unit_price FROM products WHERE category = 'Phụ kiện' AND is_active = 1)"],
      starter: 'SELECT product_id, product_name, category, unit_price\nFROM products\n',
      solution: `SELECT product_id, product_name, category, unit_price\nFROM products\nWHERE is_active = 1\n  AND unit_price > ALL (\n    SELECT unit_price FROM products\n    WHERE category = 'Phụ kiện' AND is_active = 1 AND unit_price IS NOT NULL\n  )\nORDER BY unit_price DESC, product_id ASC;`,
      explanation: '`> ALL (set)` tương đương lớn hơn giá trị `MAX` của tập con (khi không có NULL).'
    },
    {
      id: 'L3-M3', level: 3, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Multiple CTE: Khách hàng chi tiêu vượt mức TB của khách đã mua',
      tags: ['Multiple CTE'],
      tables: ['orders', 'order_items', 'customers'],
      prompt: 'Dùng 2 CTE nối tiếp: `cust_rev` tính `gross_rev` của mỗi khách đã có đơn `COMPLETED & is_test = 0`; sau đó lấy các khách có `gross_rev > AVG(gross_rev)`. Trả về `customer_id, full_name, gross_rev`, sắp xếp `gross_rev DESC`.',
      edgeCases: 'Mẫu `AVG` chỉ tính trên tập khách đã mua (từ CTE `cust_rev`), không chia cho khách 0 đồng.',
      hints: ['CTE 1: cust_rev gộp theo customer_id.', 'Query ngoài: WHERE cr.gross_rev > (SELECT AVG(gross_rev) FROM cust_rev).'],
      starter: 'WITH cust_rev AS (\n  \n)\n',
      solution: `WITH cust_rev AS (\n  SELECT o.customer_id, SUM(oi.qty * oi.unit_price) AS gross_rev\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'COMPLETED' AND o.is_test = 0\n  GROUP BY o.customer_id\n)\nSELECT c.customer_id, c.full_name, cr.gross_rev\nFROM cust_rev cr\nJOIN customers c ON c.customer_id = cr.customer_id\nWHERE cr.gross_rev > (SELECT AVG(gross_rev) FROM cust_rev)\nORDER BY cr.gross_rev DESC;`,
      explanation: 'CTE `cust_rev` được tái sử dụng ở cả `FROM` và scalar subquery tính ngưỡng `AVG`.'
    },
    {
      id: 'L3-M4', level: 3, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Phòng ban không có nhân viên nào (NOT EXISTS vs NOT IN NULL trap)',
      tags: ['NOT EXISTS', 'NULL Trap'],
      tables: ['departments', 'employees'],
      prompt: 'Tìm phòng ban trong `departments` **không có nhân viên nào**. Trả về `dept_id, dept_name`, sắp xếp `dept_id ASC`. *(Gợi ý: luôn dùng `NOT EXISTS` để an toàn kể cả nếu `employees.dept_id` sau này có dòng NULL!)*',
      edgeCases: 'Nếu có 1 dòng nhân viên `dept_id = NULL`, `NOT IN (SELECT dept_id FROM employees)` sẽ trả rỗng hoàn toàn!',
      hints: ['WHERE NOT EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.dept_id)'],
      starter: 'SELECT d.dept_id, d.dept_name\nFROM departments d\n',
      solution: `SELECT d.dept_id, d.dept_name\nFROM departments d\nWHERE NOT EXISTS (\n  SELECT 1 FROM employees e\n  WHERE e.dept_id = d.dept_id\n)\nORDER BY d.dept_id ASC;`,
      explanation: 'Chuyển hẳn thói quen sang `NOT EXISTS` loại bỏ vĩnh viễn bẫy `NULL` trong `NOT IN`.'
    },
    {
      id: 'L3-H1', level: 3, diff: 'hard', type: 'query', orderMatters: true,
      title: 'WITH RECURSIVE: Sơ đồ cây tổ chức công ty (3 cấp)',
      tags: ['WITH RECURSIVE'],
      tables: ['employees'],
      prompt: 'Dùng **`WITH RECURSIVE`** xuất cây tổ chức cho nhân viên active (`is_active = 1`), bắt đầu từ CEO (`manager_id IS NULL`, `depth = 0`). Trả về `emp_id, full_name, title, depth, path` (vd. `\'Nguyễn Quang Minh -> Lê Thu Trang -> Đặng Thu Hà\'`). Sắp xếp `depth ASC, emp_id ASC`.',
      edgeCases: 'Luôn chặn điều kiện `o.depth < 10` để bảo vệ khỏi vòng lặp nếu dữ liệu có cycle.',
      hints: ["Anchor: manager_id IS NULL, 0 AS depth, full_name::text AS path.", "Recursive: o.path || ' -> ' || e.full_name."],
      starter: 'WITH RECURSIVE org AS (\n  \n)\nSELECT emp_id, full_name, title, depth, path FROM org;\n',
      solution: `WITH RECURSIVE org AS (\n  SELECT emp_id, full_name, title, 0 AS depth, full_name::text AS path\n  FROM employees\n  WHERE manager_id IS NULL AND is_active = 1\n  UNION ALL\n  SELECT e.emp_id, e.full_name, e.title, o.depth + 1,\n    o.path || ' -> ' || e.full_name\n  FROM employees e\n  JOIN org o ON e.manager_id = o.emp_id\n  WHERE e.is_active = 1 AND o.depth < 10\n)\nSELECT emp_id, full_name, title, depth, path\nFROM org\nORDER BY depth ASC, emp_id ASC;`,
      explanation: 'Cấu trúc chuẩn `WITH RECURSIVE`: phần gốc (Anchor) `UNION ALL` phần đệ quy + chốt độ sâu `depth < 10`.'
    },
    {
      id: 'L3-H2', level: 3, diff: 'hard', type: 'query', orderMatters: true,
      title: 'WITH RECURSIVE: Chuỗi ngày liên tục (lấp ngày không có đơn)',
      tags: ['WITH RECURSIVE', 'LEFT JOIN'],
      tables: ['orders'],
      prompt: 'Dùng **`WITH RECURSIVE`** sinh chuỗi ngày từ `2026-03-01` đến `2026-03-05`, sau đó `LEFT JOIN` đếm số đơn `COMPLETED & is_test = 0` mỗi ngày (`ngay, so_don`). Sắp xếp `ngay ASC`.',
      edgeCases: 'Ngày `2026-03-03` và `2026-03-04` không có đơn hoàn thành nhưng vẫn phải hiện `so_don = 0`!',
      hints: ["Anchor: DATE '2026-03-01' AS ngay. Recursive: ngay + 1 WHERE ngay < DATE '2026-03-05'."],
      starter: "WITH RECURSIVE cal AS (\n  SELECT DATE '2026-03-01' AS ngay\n  UNION ALL\n  SELECT ngay + 1 FROM cal WHERE ngay < DATE '2026-03-05'\n)\n",
      solution: `WITH RECURSIVE cal AS (\n  SELECT DATE '2026-03-01' AS ngay\n  UNION ALL\n  SELECT ngay + 1 FROM cal WHERE ngay < DATE '2026-03-05'\n)\nSELECT c.ngay, COUNT(o.order_id) AS so_don\nFROM cal c\nLEFT JOIN orders o\n  ON o.order_date = c.ngay\n AND o.status = 'COMPLETED'\n AND o.is_test = 0\nGROUP BY c.ngay\nORDER BY c.ngay ASC;`,
      explanation: 'Trước khi học `generate_series` (Level 5), `WITH RECURSIVE` là cách tổng quát sinh Date Spine chạy trên mọi SQL engine.'
    },
    {
      id: 'L3-H3', level: 3, diff: 'hard', type: 'query', orderMatters: true,
      title: 'Khách hàng đã mua TẤT CẢ sản phẩm nhóm Phần mềm hoặc Âm thanh active',
      tags: ['NOT EXISTS', 'ANY', 'Subquery'],
      tables: ['customers', 'orders', 'order_items', 'products'],
      prompt: 'Tìm khách hàng đã mua **ít nhất 1 sản phẩm category `\'Laptop\'` VÀ ít nhất 1 sản phẩm category `\'Phụ kiện\'`** (chỉ tính đơn `COMPLETED & is_test = 0`). Trả về `customer_id, full_name`, sắp xếp `customer_id ASC`.',
      edgeCases: 'Dùng 2 `EXISTS` độc lập rõ ràng và không gây fan-out.',
      hints: ['EXISTS (đơn COMPLETED có Laptop) AND EXISTS (đơn COMPLETED có Phụ kiện).'],
      starter: 'SELECT c.customer_id, c.full_name\nFROM customers c\n',
      solution: `SELECT c.customer_id, c.full_name\nFROM customers c\nWHERE EXISTS (\n  SELECT 1 FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  JOIN products p ON p.product_id = oi.product_id\n  WHERE o.customer_id = c.customer_id AND o.status = 'COMPLETED' AND o.is_test = 0 AND p.category = 'Laptop'\n)\nAND EXISTS (\n  SELECT 1 FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  JOIN products p ON p.product_id = oi.product_id\n  WHERE o.customer_id = c.customer_id AND o.status = 'COMPLETED' AND o.is_test = 0 AND p.category = 'Phụ kiện'\n)\nORDER BY c.customer_id ASC;`,
      explanation: 'Ghép nhiều mệnh đề `EXISTS` rất trực quan cho bài toán cross-sell / giỏ hàng.'
    },
    {
      id: 'L3-C1', level: 3, diff: 'combo', type: 'query', orderMatters: true,
      title: 'CTE + ANY: Khách hàng có đơn hàng lớn hơn ít nhất 1 đơn của khách Enterprise',
      tags: ['CTE', 'ANY', 'JOIN'],
      tables: ['customers', 'orders', 'order_items'],
      prompt: 'Tạo CTE `order_rev` tính `gross_rev` mỗi đơn `COMPLETED & is_test = 0`. Tìm các khách **không phải `Enterprise`** (xử lý cả `segment IS NULL`!) nhưng từng có ít nhất 1 đơn lớn hơn **`ANY`** đơn của khách `Enterprise`. Trả về `customer_id, full_name, max_order_rev`, sắp xếp `max_order_rev DESC, customer_id ASC`.',
      edgeCases: 'Dùng `c.segment IS DISTINCT FROM \'Enterprise\'` để không rớt khách `segment IS NULL`.',
      hints: ['Dùng CTE order_rev nối customers để lấy segment.', 'WHERE cr.max_rev > ANY (SELECT gross_rev FROM order_rev WHERE segment = \'Enterprise\')'],
      starter: 'WITH order_rev AS (\n  \n)\n',
      solution: `WITH order_rev AS (\n  SELECT o.order_id, o.customer_id, c.full_name, c.segment,\n    SUM(oi.qty * oi.unit_price) AS gross_rev\n  FROM orders o\n  JOIN customers c ON c.customer_id = o.customer_id\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'COMPLETED' AND o.is_test = 0\n  GROUP BY o.order_id, o.customer_id, c.full_name, c.segment\n)\nSELECT customer_id, full_name, MAX(gross_rev) AS max_order_rev\nFROM order_rev\nWHERE segment IS DISTINCT FROM 'Enterprise'\n  AND gross_rev > ANY (SELECT gross_rev FROM order_rev WHERE segment = 'Enterprise')\nGROUP BY customer_id, full_name\nORDER BY max_order_rev DESC, customer_id ASC;`,
      explanation: 'Kết hợp nhuần nhuyễn Level 1 (`IS DISTINCT FROM`), Level 2 (`JOIN`), Level 3 (`CTE` + `ANY`).'
    },
    {
      id: 'L3-C2', level: 3, diff: 'combo', type: 'query', orderMatters: true,
      title: 'Phòng ban có quỹ lương lớn hơn trung bình các phòng CÓ nhân viên',
      tags: ['CTE', 'JOIN', 'HAVING'],
      tables: ['departments', 'employees'],
      prompt: 'Tính quỹ lương (`SUM(salary)` nhân viên active) của từng phòng ban có nhân viên. Chỉ trả về những phòng có quỹ lương **>= trung bình quỹ lương** của các phòng đó: `dept_id, dept_name, total_salary`. Sắp xếp `total_salary DESC, dept_id ASC`.',
      edgeCases: 'Dùng CTE tách bước 1 (tổng theo phòng) để bước 2 lấy `AVG(total_salary)` sạch sẽ.',
      hints: ['CTE dept_sal gom SUM(salary) theo dept_id, dept_name.', 'WHERE total_salary >= (SELECT AVG(total_salary) FROM dept_sal)'],
      starter: 'WITH dept_sal AS (\n  \n)\n',
      solution: `WITH dept_sal AS (\n  SELECT d.dept_id, d.dept_name, SUM(e.salary) AS total_salary\n  FROM departments d\n  JOIN employees e ON e.dept_id = d.dept_id\n  WHERE e.is_active = 1\n  GROUP BY d.dept_id, d.dept_name\n)\nSELECT dept_id, dept_name, total_salary\nFROM dept_sal\nWHERE total_salary >= (SELECT AVG(total_salary) FROM dept_sal)\nORDER BY total_salary DESC, dept_id ASC;`,
      explanation: 'Tránh lồng `AVG(SUM(...))` (không hợp lệ trong SQL!) bằng cách tách thành 1 CTE rõ ràng.'
    },
    {
      id: 'L3-R1', level: 3, diff: 'real', type: 'query', orderMatters: true,
      title: '[Thực tế] Pipeline CTE 4 bước: raw → clean → customer_rev → report (từ sql.xlsx)',
      tags: ['CTE Chaining', 'Pipeline'],
      tables: ['orders', 'order_items', 'customers'],
      prompt: 'Đúng chuẩn bài toán thực tế Level 3 trong `sql.xlsx`, xây pipeline **3–4 CTE nối tiếp**: `clean_orders` (lọc `COMPLETED & is_test = 0`) → `order_net` (tính `net_rev = SUM(qty*unit_price) * (1 - COALESCE(discount_pct,0)/100.0)`) → `cust_summary` (gom theo `customer_id`: `so_don, total_net`) → báo cáo cuối nối `customers` hiện **đủ 10 khách hàng**: `customer_id, full_name, segment_clean` (NULL → `\'Unknown\'`), `so_don, total_net` (làm tròn 2 chữ số), sắp xếp `total_net DESC, customer_id ASC`.',
      edgeCases: 'Phải giữ cả khách 0 đơn (`LEFT JOIN` ở bước báo cáo cuối).',
      hints: ['Tách riêng từng CTE theo đúng grain: order → customer → final report.'],
      starter: "WITH clean_orders AS (\n  SELECT order_id, customer_id, discount_pct\n  FROM orders\n  WHERE status = 'COMPLETED' AND is_test = 0\n)\n",
      solution: `WITH clean_orders AS (\n  SELECT order_id, customer_id, COALESCE(discount_pct, 0) AS discount_pct\n  FROM orders\n  WHERE status = 'COMPLETED' AND is_test = 0\n),\norder_net AS (\n  SELECT o.order_id, o.customer_id,\n    SUM(oi.qty * oi.unit_price) * (1 - o.discount_pct / 100.0) AS net_rev\n  FROM clean_orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  GROUP BY o.order_id, o.customer_id, o.discount_pct\n),\ncust_summary AS (\n  SELECT customer_id,\n    COUNT(*) AS so_don,\n    ROUND(SUM(net_rev)::numeric, 2) AS total_net\n  FROM order_net\n  GROUP BY customer_id\n)\nSELECT c.customer_id, c.full_name,\n  COALESCE(c.segment, 'Unknown') AS segment_clean,\n  COALESCE(cs.so_don, 0) AS so_don,\n  COALESCE(cs.total_net, 0) AS total_net\nFROM customers c\nLEFT JOIN cust_summary cs ON cs.customer_id = c.customer_id\nORDER BY total_net DESC, c.customer_id ASC;`,
      explanation: 'Kiến trúc CTE nối tiếp (`staging → intermediate → mart`) là nền tảng trực tiếp của dbt và ELT hiện đại.'
    },
    {
      id: 'L3-R2', level: 3, diff: 'real', type: 'query', orderMatters: true,
      title: '[Thực tế] Làm sạch nhanh raw_orders_dirty bằng chuỗi CTE (lọc rác & trùng)',
      tags: ['CTE Chaining', 'Data Cleaning', 'DISTINCT'],
      tables: ['raw_orders_dirty'],
      prompt: 'Từ `raw_orders_dirty`, viết pipeline CTE loại bỏ các dòng **rác** (`raw_amount IS NULL OR raw_amount <= 0` hoặc `customer_email IS NULL` hoặc không chứa `@`), chuẩn hóa `email = LOWER(TRIM(customer_email))` và `status = UPPER(TRIM(raw_status))`, rồi gộp theo `order_ref` lấy bản ghi hợp lệ (`order_ref, email, raw_amount, status`, mỗi `order_ref` đúng 1 dòng). Sắp xếp `order_ref ASC`.',
      edgeCases: '`ORD-1001` và `ORD-1003` bị trùng 2 dòng với email khác hoa/thường & khoảng trắng; `ORD-9001/9002/9003` đều phải bị loại!',
      hints: ['Dùng DISTINCT sau khi đã LOWER(TRIM(...)) và UPPER(TRIM(...)).'],
      starter: 'WITH cleaned AS (\n  \n)\n',
      solution: `WITH cleaned AS (\n  SELECT order_ref,\n    LOWER(TRIM(customer_email)) AS email,\n    raw_amount,\n    UPPER(TRIM(raw_status)) AS status\n  FROM raw_orders_dirty\n  WHERE raw_amount IS NOT NULL AND raw_amount > 0\n    AND customer_email IS NOT NULL AND customer_email LIKE '%@%'\n)\nSELECT DISTINCT order_ref, email, raw_amount, status\nFROM cleaned\nORDER BY order_ref ASC;`,
      explanation: 'Một bước chuẩn hóa chuỗi + lọc domain rule giúp loại sạch cả dữ liệu âm, NULL, email sai định dạng lẫn bản ghi trùng hoa/thường.'
    }
  ]
};
