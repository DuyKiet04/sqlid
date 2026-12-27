'use strict';
/* Kho giáo trình & ôn tập SQL chuyên sâu theo từng ngôn ngữ (trọng tâm PostgreSQL Data Engineer + DuckDB + SQLite + MySQL + PostGIS + Bảng đối chiếu) */

const LEARN_TRACKS = [
  {
    id: 'pg',
    name: 'PostgreSQL (Data Engineer)',
    badge: 'Trọng tâm DE',
    engine: 'pg',
    desc: 'Lộ trình từ nền tảng tư duy tập hợp đến Window Function, JSONB, Pipeline Idempotent, SCD Type 2, EXPLAIN & Indexing cho Data Engineer.',
    groups: [
      {
        id: 'pg-core',
        name: 'Dạng 1 · Nền tảng Truy vấn & Tập hợp',
        summary: 'Hiểu đúng thứ tự chạy ngầm của SQL, logic 3 giá trị với NULL, các kiểu JOIN chống nhân bản dòng và kỹ thuật lọc trùng.',
        lessons: [
          {
            id: 'pg-exec-order',
            title: 'Thứ tự thực thi SQL & WHERE vs HAVING vs FILTER',
            lvl: 'Cơ bản',
            sample: 'de_lab',
            when: 'Dùng mỗi ngày để không mắc lỗi "column alias does not exist" ở WHERE và chọn đúng chỗ đặt điều kiện lọc trước hay sau khi gom nhóm.',
            explain: [
              'Khi bạn viết SQL, bạn viết SELECT ở dòng đầu tiên, nhưng PostgreSQL KHÔNG chạy SELECT đầu tiên. Thứ tự logic chạy ngầm là: 1) FROM / JOIN -> 2) WHERE -> 3) GROUP BY -> 4) HAVING -> 5) WINDOW -> 6) SELECT -> 7) DISTINCT -> 8) ORDER BY -> 9) LIMIT.',
              'Vì SELECT chạy sau WHERE và GROUP BY, bạn không thể dùng bí danh cột (alias) đặt ở SELECT bên trong WHERE được (trừ ORDER BY chạy sau SELECT).',
              'WHERE lọc từng dòng thô TRƯỚC khi gom nhóm (giảm dữ liệu phải quét -> nhanh nhất). HAVING lọc cả NHÓM SAU khi chạy GROUP BY. Riêng FILTER (WHERE ...) chỉ lọc bên trong từng hàm tổng hợp mà không làm rụng cả dòng nhóm.'
            ],
            syntax: 'SELECT nhóm, COUNT(*) FILTER (WHERE đk_riêng) AS sl\nFROM bảng\nWHERE đk_dòng_thô\nGROUP BY nhóm\nHAVING COUNT(*) >= 2\nORDER BY sl DESC;',
            parts: [
              ['WHERE', 'Lọc từng dòng dữ liệu gốc trước khi gom nhóm; không được chứa SUM/COUNT.'],
              ['GROUP BY', 'Gom các dòng có cùng khóa thành 1 nhóm (bắt buộc mọi cột không agg ở SELECT phải nằm ở đây).'],
              ['HAVING', 'Lọc các nhóm sau khi tính SUM/COUNT/AVG; chạy sau GROUP BY.'],
              ['FILTER (WHERE ...)', 'Cú pháp chuẩn SQL/PG cực gọn: chỉ đếm/tính những dòng thỏa điều kiện cho riêng cột đó.']
            ],
            table: {
              headers: ['Mệnh đề', 'Thời điểm chạy', 'Lọc cái gì?', 'Dùng được SUM/COUNT?'],
              rows: [
                ['WHERE', 'Trước GROUP BY', 'Từng dòng thô (row-level)', 'Không'],
                ['HAVING', 'Sau GROUP BY', 'Từng nhóm (group-level)', 'Có'],
                ['FILTER (WHERE)', 'Trong khi agg', 'Dòng đưa vào hàm agg cụ thể', 'Nằm trong hàm agg'],
                ['QUALIFY (DuckDB/BQ)', 'Sau Window', 'Kết quả Window Function', 'Trong PG phải bọc CTE']
              ]
            },
            examples: [
              {
                title: 'Kết hợp WHERE + GROUP BY + FILTER + HAVING trên de_orders',
                desc: 'Loại đơn test bằng WHERE trước, gom theo danh mục, đếm riêng đơn > 1000 bằng FILTER, giữ danh mục có ít nhất 2 đơn bằng HAVING.',
                sql: `SELECT product_cat,\n  COUNT(*) AS tong_don_that,\n  COUNT(*) FILTER (WHERE status = 'COMPLETED') AS don_xong,\n  SUM(amount) FILTER (WHERE amount >= 1000 AND status = 'COMPLETED') AS doanh_thu_lon\nFROM de_orders\nWHERE is_test = 0\nGROUP BY product_cat\nHAVING COUNT(*) >= 2\nORDER BY doanh_thu_lon DESC NULLS LAST;`
              }
            ],
            pitfalls: [
              'Viết HAVING status = \'COMPLETED\' thay vì WHERE status = \'COMPLETED\': gây quét và gom nhóm cả đống dữ liệu rác trước rồi mới bỏ -> chậm gấp nhiều lần.',
              'Quên NULLS LAST khi ORDER BY DESC: PostgreSQL mặc định xếp NULL đứng ĐẦU khi DESC (ngược với MySQL/SQLite!). Luôn viết ORDER BY col DESC NULLS LAST.'
            ],
            tips: [
              'Trong DE, lọc ngày partition (ví dụ WHERE event_date >= CURRENT_DATE - 7) LUÔN phải đặt ở WHERE để Partition Pruning và Index hoạt động.'
            ],
            practice: {
              title: 'Thống kê doanh thu theo kênh bán hàng (channel)',
              prompt: 'Từ bảng de_orders, chỉ xét đơn không phải test (is_test = 0). Với mỗi channel, tính tổng số đơn, số đơn CANCELLED, và tổng tiền đơn COMPLETED. Chỉ lấy những channel có tổng tiền COMPLETED >= 2000, xếp giảm dần.',
              hint: 'Lọc is_test = 0 ở WHERE, dùng COUNT(*) FILTER (WHERE status = \'CANCELLED\') và SUM(amount) FILTER (WHERE status = \'COMPLETED\'), sau đó lọc ở HAVING.',
              sql: `SELECT channel,\n  COUNT(*) AS tong_don,\n  COUNT(*) FILTER (WHERE status = 'CANCELLED') AS don_huy,\n  SUM(amount) FILTER (WHERE status = 'COMPLETED') AS doanh_thu\nFROM de_orders\nWHERE is_test = 0\nGROUP BY channel\nHAVING COALESCE(SUM(amount) FILTER (WHERE status = 'COMPLETED'), 0) >= 2000\nORDER BY doanh_thu DESC NULLS LAST;`
            }
          },
          {
            id: 'pg-null-logic',
            title: 'Bẫy NULL, Logic 3 giá trị, COALESCE & IS DISTINCT FROM',
            lvl: 'Cơ bản',
            sample: 'de_lab',
            when: 'Dùng khi làm sạch dữ liệu bẩn (NULL vs rỗng), tránh lỗi chia 0, so sánh 2 cột có thể chứa NULL hoặc tìm bản ghi không khớp (anti-join).',
            explain: [
              'Trong SQL, NULL không phải số 0 và không phải chuỗi rỗng "" — NULL nghĩa là "không biết / thiếu dữ liệu". Vì thế mọi phép so sánh =, <>, < với NULL đều trả về UNKNOWN (không phải TRUE), nên WHERE col <> \'VIP\' sẽ âm thầm BỎ QUA luôn những dòng có col IS NULL!',
              'Bẫy chết người nhất với lập trình viên mới đi làm: WHERE user_id NOT IN (SELECT user_id FROM ban_list). Nếu ban_list chỉ cần dính ĐÚNG 1 DÒNG có user_id là NULL, cả mệnh đề NOT IN trả về UNKNOWN -> KẾT QUẢ RỖNG 0 DÒNG!',
              'PostgreSQL cung cấp bộ công cụ chống NULL chuẩn xác: COALESCE(a, b) lấy giá trị khác NULL đầu tiên; NULLIF(a, 0) biến 0 thành NULL để không bị division by zero; và IS DISTINCT FROM so sánh coi NULL như giá trị bình thường (NULL IS DISTINCT FROM \'VIP\' -> TRUE).'
            ],
            syntax: 'COALESCE(col, \'Mặc định\')\na / NULLIF(b, 0)\ncol IS DISTINCT FROM \'VIP\'\nWHERE NOT EXISTS (SELECT 1 FROM b WHERE b.id = a.id)',
            parts: [
              ['COALESCE(a, b, ...)', 'Trả về đối số đầu tiên khác NULL. Chuẩn SQL chạy mọi engine.'],
              ['NULLIF(a, b)', 'Trả về NULL nếu a = b, ngược lại trả về a. Cực hay dùng trong mẫu a / NULLIF(b, 0).'],
              ['IS DISTINCT FROM', 'Như toán tử != nhưng so được NULL (NULL IS DISTINCT FROM \'A\' là TRUE; NULL IS DISTINCT FROM NULL là FALSE).'],
              ['NOT EXISTS', 'Anti-join an toàn 100% trước giá trị NULL, thay thế hoàn toàn cho NOT IN.']
            ],
            table: {
              headers: ['Biểu thức (khi x là NULL)', 'Kết quả', 'Ghi chú'],
              rows: [
                ['x = NULL / x != \'VIP\'', 'UNKNOWN (bị WHERE loại)', 'Phải dùng IS NULL hoặc IS DISTINCT FROM'],
                ['x IS DISTINCT FROM \'VIP\'', 'TRUE', 'So sánh an toàn trong CDC / Merge'],
                ['NULLIF(0, 0)', 'NULL', 'Tránh lỗi chia cho 0 khi tính tỷ lệ'],
                ['1 NOT IN (2, NULL)', 'UNKNOWN (rỗng cả bảng!)', 'CẤM dùng NOT IN khi cột subquery có thể NULL']
              ]
            },
            examples: [
              {
                title: 'Làm sạch segment NULL, tránh chia 0 và tìm user chưa từng có đơn CANCELLED',
                desc: 'Dùng COALESCE điền Unknown, NULLIF chia an toàn và NOT EXISTS thay NOT IN.',
                sql: `SELECT u.user_id, u.full_name,\n  COALESCE(NULLIF(TRIM(u.segment), ''), 'Chưa phân hạng') AS phan_hang,\n  ROUND(COALESCE(SUM(o.amount), 0) * 100.0 / NULLIF((SELECT SUM(amount) FROM de_orders WHERE status='COMPLETED'), 0), 2) AS ty_trong_pct\nFROM de_users u\nLEFT JOIN de_orders o ON o.user_id = u.user_id AND o.status = 'COMPLETED' AND o.is_test = 0\nWHERE NOT EXISTS (\n  SELECT 1 FROM de_orders c WHERE c.user_id = u.user_id AND c.status = 'CANCELLED'\n)\nGROUP BY u.user_id, u.full_name, u.segment\nORDER BY ty_trong_pct DESC;`
              }
            ],
            pitfalls: [
              'So sánh WHERE segment != \'VIP\' làm rơi sạch user có segment IS NULL.',
              'Dùng NOT IN (SELECT ...) khi cột có thể NULL -> trả về 0 dòng mà không hề báo lỗi!'
            ],
            tips: [
              'Khi làm pipeline CDC so sánh dòng cũ vs mới xem có đổi giá trị không, luôn viết old.tier IS DISTINCT FROM new.tier thay vì !=.'
            ],
            practice: {
              title: 'Lọc user an toàn với IS DISTINCT FROM & tìm user chưa từng mua',
              prompt: 'Liệt kê các user có segment khác \'VIP\' (tính cả người segment đang NULL!) và chưa có đơn hàng COMPLETED hợp lệ (is_test = 0) nào bằng NOT EXISTS.',
              hint: 'Dùng u.segment IS DISTINCT FROM \'VIP\' và WHERE NOT EXISTS (SELECT 1 FROM de_orders ...).',
              sql: `SELECT u.user_id, u.full_name, COALESCE(u.segment, '(NULL)') AS segment\nFROM de_users u\nWHERE u.segment IS DISTINCT FROM 'VIP'\n  AND NOT EXISTS (\n    SELECT 1 FROM de_orders o\n    WHERE o.user_id = u.user_id AND o.status = 'COMPLETED' AND o.is_test = 0\n  );`
            }
          },
          {
            id: 'pg-joins',
            title: 'Các kiểu JOIN & Bẫy Fan-out (Nhân bản dòng)',
            lvl: 'Cơ bản',
            sample: 'de_lab',
            when: 'Dùng khi ghép bảng Fact với Dimension hoặc ghép 2 bảng 1-nhiều; cực kỳ quan trọng để không làm tổng tiền bị nhân đôi/nhân ba sai lệch báo cáo.',
            explain: [
              'Sai lầm phổ biến #1 ngoài thực tế: dùng LEFT JOIN a LEFT JOIN b rồi đặt điều kiện của bảng phải vào WHERE (vd WHERE o.status = \'COMPLETED\'). Lúc đó các dòng NULL từ LEFT JOIN bị biến thành FALSE và bị vứt sạch -> LEFT JOIN âm thầm biến thành INNER JOIN! Điều kiện lọc bảng phải bắt buộc phải đặt trong ON (...).',
              'Sai lầm #2 (Fan-out Trap): nối 1 user có 3 đơn hàng với bảng khác mà user đó có 4 event -> 1 user biến thành 3 × 4 = 12 dòng! Tổng SUM(amount) bị nhân lên 4 lần! Quy tắc vàng DE: LUÔN gom nhóm (aggregate) từng bảng về cùng độ chi tiết (grain) trong CTE trước rồi mới JOIN.'
            ],
            syntax: 'SELECT a.*, b.col\nFROM bang_a a\nLEFT JOIN bang_b b\n  ON b.a_id = a.id AND b.status = \'COMPLETED\'; -- lọc bảng B đặt ngay ở ON!',
            parts: [
              ['INNER JOIN', 'Chỉ giữ các cặp khớp ở cả 2 bảng.'],
              ['LEFT JOIN + điều kiện ở ON', 'Giữ toàn bộ bảng trái, chỉ ghép những dòng bảng phải thỏa điều kiện; không thỏa thì để NULL.'],
              ['FULL OUTER JOIN', 'Giữ cả hai bên; cực hay dùng để đối soát dữ liệu (Reconciliation) giữa 2 nguồn A và B!'],
              ['Pre-aggregate trước JOIN', 'Chống Fan-out nhân bản tiền/số lượng khi join 2 bảng nhiều-nhiều.']
            ],
            table: {
              headers: ['Tình huống', 'Vị trí đặt điều kiện lọc bảng phải', 'Kết quả'],
              rows: [
                ['Muốn giữ tất cả User dù không có đơn COMPLETED', 'LEFT JOIN ... ON o.user_id = u.id AND o.status = \'COMPLETED\'', 'User chưa mua vẫn hiện, tổng = 0'],
                ['Đặt WHERE o.status = \'COMPLETED\' sau LEFT JOIN', 'WHERE (SAI!)', 'User chưa mua bị loại hết như INNER JOIN'],
                ['Join Users với Orders VÀ Events cùng lúc', 'Gom Orders theo user_id + gom Events theo user_id trong 2 CTE trước', 'Không bao giờ bị nhân chéo (fan-out)']
              ]
            },
            examples: [
              {
                title: 'Ghép nhiều bảng không bị Fan-out (Orders + Events per User)',
                desc: 'Aggregate de_orders và de_events về grain user_id trong CTE trước khi LEFT JOIN vào de_users.',
                sql: `WITH user_orders AS (\n  SELECT user_id, COUNT(*) AS so_don, SUM(amount) AS tong_tien\n  FROM de_orders\n  WHERE status = 'COMPLETED' AND is_test = 0\n  GROUP BY user_id\n),\nuser_events AS (\n  SELECT user_id, COUNT(*) AS so_event\n  FROM de_events\n  GROUP BY user_id\n)\nSELECT u.user_id, u.full_name,\n  COALESCE(o.so_don, 0) AS so_don,\n  COALESCE(o.tong_tien, 0) AS tong_tien,\n  COALESCE(e.so_event, 0) AS so_event\nFROM de_users u\nLEFT JOIN user_orders o ON o.user_id = u.user_id\nLEFT JOIN user_events e ON e.user_id = u.user_id\nORDER BY tong_tien DESC;`
              }
            ],
            pitfalls: [
              'Join thẳng de_users → de_orders → de_events rồi SUM(o.amount): User 1 có 3 đơn và 4 event thành 12 dòng -> SUM(amount) bị nhân 4 lần!',
              'Quên lọc WHERE bên bảng phải khi LEFT JOIN làm biến dạng thành INNER JOIN.'
            ],
            tips: [
              'Kiểm tra nhanh chống Fan-out: số dòng kết quả sau LEFT JOIN có đúng bằng COUNT(*) bảng gốc bên trái không? Nếu lớn hơn là có trùng khóa 1-nhiều rồi!'
            ],
            practice: {
              title: 'Báo cáo đơn hàng theo User (giữ cả User chưa mua)',
              prompt: 'Liệt kê TẤT CẢ 5 user trong de_users cùng tổng tiền đơn COMPLETED hợp lệ (is_test = 0). User nào chưa có đơn hợp lệ vẫn phải hiện với tong_tien = 0.',
              hint: 'Dùng LEFT JOIN de_orders và đặt status = \'COMPLETED\' AND is_test = 0 ngay trong mệnh đề ON!',
              sql: `SELECT u.user_id, u.full_name,\n  COUNT(o.order_id) AS so_don,\n  COALESCE(SUM(o.amount), 0) AS tong_tien\nFROM de_users u\nLEFT JOIN de_orders o\n  ON o.user_id = u.user_id AND o.status = 'COMPLETED' AND o.is_test = 0\nGROUP BY u.user_id, u.full_name\nORDER BY u.user_id;`
            }
          },
          {
            id: 'pg-dedup',
            title: 'Khử trùng lặp (Deduplication): DISTINCT vs DISTINCT ON vs ROW_NUMBER',
            lvl: 'Trung cấp',
            sample: 'de_lab',
            when: 'Bài toán kinh điển #1 của Data Engineer: Webhook/Kafka bắn trùng event (at-least-once delivery), hoặc lấy bản ghi mới nhất cho mỗi khóa chính.',
            explain: [
              'DISTINCT chỉ loại các dòng GIỐNG HỆT NHAU 100% trên mọi cột được chọn — nếu cột thời gian `event_time` lệch nhau 5 giây thì DISTINCT bó tay.',
              'PostgreSQL có vũ khí độc quyền siêu ngắn gọn là `DISTINCT ON (khóa_nhóm) ... ORDER BY khóa_nhóm, tiêu_chí DESC`: với mỗi `khóa_nhóm`, PG lấy ĐÚNG DÒNG ĐẦU TIÊN theo thứ tự `ORDER BY`! Ngắn hơn `ROW_NUMBER()` rất nhiều và nhanh hơn khi chỉ cần lấy 1 dòng/nhóm.',
              'Lưu ý: `DISTINCT ON` chỉ có ở PostgreSQL (và DuckDB bản mới), không chạy trên SQLite/MySQL/BigQuery -> khi cần viết SQL chuẩn chạy mọi hệ DW hãy dùng `ROW_NUMBER() OVER (PARTITION BY ... ORDER BY ...) = 1`.'
            ],
            syntax: '-- Cách 1: Độc quyền PostgreSQL (gọn & nhanh)\nSELECT DISTINCT ON (session_id, event_name) *\nFROM de_events\nORDER BY session_id, event_name, event_time DESC;\n\n-- Cách 2: Chuẩn ANSI SQL (chạy mọi DW)\nWITH ranked AS (\n  SELECT *, ROW_NUMBER() OVER (PARTITION BY session_id, event_name ORDER BY event_time DESC) AS rn\n  FROM de_events\n)\nSELECT * FROM ranked WHERE rn = 1;',
            parts: [
              ['DISTINCT ON (c1, c2)', 'Quy tắc bắt buộc của PG: các cột trong DISTINCT ON phải xuất hiện ĐẦU TIÊN ở ORDER BY cùng thứ tự.'],
              ['ORDER BY ... DESC', 'Quyết định lấy bản ghi mới nhất (DESC) hay bản ghi đầu tiên (ASC) khi khử trùng.'],
              ['ROW_NUMBER() = 1', 'Chuẩn chung khi chuyển code sang Spark/BigQuery/SQLite/MySQL; bắt buộc khi cần lấy Top-2, Top-3.']
            ],
            table: {
              headers: ['Phương pháp', 'Hỗ trợ ở đâu', 'Khử trùng có timestamp lệch?', 'Lấy Top-N (N >= 2)?'],
              rows: [
                ['SELECT DISTINCT', 'Mọi SQL', 'Không (chỉ trùng y hệt)', 'Không'],
                ['SELECT DISTINCT ON (...)', 'PostgreSQL, DuckDB', 'Có (chọn dòng đầu theo ORDER BY)', 'Không (chỉ Top 1)'],
                ['ROW_NUMBER() OVER (...) = 1', 'Mọi SQL hiện đại', 'Có (linh hoạt tie-break nhiều cột)', 'Có (rn <= N)']
              ]
            },
            examples: [
              {
                title: 'Loại sự kiện retry trùng trong bảng de_events bằng DISTINCT ON',
                desc: 'Session s101 có 2 sự kiện purchase cách nhau 5 giây; giữ lại sự kiện đầu tiên (event_time ASC).',
                sql: `SELECT DISTINCT ON (user_id, session_id, event_name)\n  event_id, user_id, session_id, event_name, event_time, payload_json\nFROM de_events\nORDER BY user_id, session_id, event_name, event_time ASC, event_id ASC;`
              }
            ],
            pitfalls: [
              'ORDER BY không khớp đầu danh sách cột trong DISTINCT ON -> PostgreSQL báo lỗi ngay: "SELECT DISTINCT ON expressions must match initial ORDER BY expressions".',
              'Không thêm cột tie-breaker (như event_id DESC) vào ORDER BY khi 2 event trùng khít cùng 1 millisecond -> kết quả không xác định (non-deterministic).'
            ],
            tips: [
              'Trong PG, kết hợp Index (key, updated_at DESC) với DISTINCT ON giúp Index Scan nhảy cóc cực nhanh!'
            ],
            practice: {
              title: 'Lấy đơn hàng COMPLETED mới nhất của mỗi khách hàng',
              prompt: 'Dùng DISTINCT ON để lấy đúng 1 đơn hàng COMPLETED hợp lệ (is_test = 0) gần nhất (order_date DESC, order_id DESC) của mỗi user_id từ bảng de_orders.',
              hint: 'DISTINCT ON (user_id) bắt buộc ORDER BY bắt đầu bằng user_id, sau đó mới đến order_date DESC, order_id DESC.',
              sql: `SELECT DISTINCT ON (user_id)\n  user_id, order_id, order_date, product_cat, amount\nFROM de_orders\nWHERE status = 'COMPLETED' AND is_test = 0\nORDER BY user_id, order_date DESC, order_id DESC;`
            }
          }
        ]
      },
      {
        id: 'pg-agg',
        name: 'Dạng 2 · Tổng hợp Đa chiều & Gom nhóm',
        summary: 'Tạo báo cáo Pivot 1 dòng bằng FILTER, báo cáo đa tầng ROLLUP/CUBE/GROUPING SETS, và gộp chuỗi/mảng/JSONB.',
        lessons: [
          {
            id: 'pg-filter-agg',
            title: 'Pivot nhanh bằng FILTER (WHERE ...) thay CASE WHEN',
            lvl: 'Trung cấp',
            sample: 'de_lab',
            when: 'Khi cần xoay cột trạng thái/danh mục thành nhiều cột KPI (Doanh thu Cloud, AI API, Tỷ lệ hủy...) trong cùng 1 báo cáo tổng hợp.',
            explain: [
              'Trong SQL cũ, muốn đếm theo điều kiện bạn phải viết `SUM(CASE WHEN product_cat = \'Cloud\' THEN amount ELSE 0 END)` rất dài và dễ sai nếu quên ELSE 0 / NULL (nhầm lẫn giữa SUM với COUNT(CASE...)).',
              'PostgreSQL tuân chuẩn SQL:2003 với mệnh đề `FILTER (WHERE ...)` gắn ngay sau BẤT KỲ hàm agg nào (`COUNT`, `SUM`, `AVG`, `PERCENTILE_CONT`, `STRING_AGG`, `ARRAY_AGG`!). Rõ ý nghĩa như tiếng Anh, ngắn và nhanh hơn vì không phải chạy CASE từng dòng!'
            ],
            syntax: 'SELECT nhóm,\n  SUM(cột) FILTER (WHERE điều_kiện) AS tên_cột\nFROM bảng\nGROUP BY nhóm;',
            parts: [
              ['COUNT(*) FILTER (WHERE ...)', 'Đếm chỉ các dòng thỏa điều kiện (trả 0 nếu không có dòng nào, không bao giờ ra NULL!).'],
              ['SUM(x) FILTER (WHERE ...)', 'Cộng các giá trị thỏa điều kiện (trả NULL nếu nhóm rỗng -> nên bọc COALESCE nếu cần 0).']
            ],
            examples: [
              {
                title: 'Bảng Pivot doanh thu từng danh mục & tỷ lệ hoàn thành theo kênh',
                desc: 'Dùng FILTER tách riêng 3 danh mục Cloud, AI API, Warehouse thành 3 cột.',
                sql: `SELECT channel,\n  COALESCE(SUM(amount) FILTER (WHERE product_cat = 'Cloud' AND status = 'COMPLETED'), 0) AS cloud_rev,\n  COALESCE(SUM(amount) FILTER (WHERE product_cat = 'AI API' AND status = 'COMPLETED'), 0) AS ai_rev,\n  COALESCE(SUM(amount) FILTER (WHERE product_cat = 'Warehouse' AND status = 'COMPLETED'), 0) AS wh_rev,\n  ROUND(COUNT(*) FILTER (WHERE status = 'COMPLETED') * 100.0 / COUNT(*), 1) AS complete_rate_pct\nFROM de_orders\nWHERE is_test = 0\nGROUP BY channel\nORDER BY channel;`
              }
            ],
            pitfalls: [
              'Nhầm SUM(x) FILTER ra 0 khi không có dòng thỏa -> thực tế SQL trả NULL! Hãy bọc COALESCE(..., 0) nếu làm phép cộng các cột lại.',
              'Dùng COUNT(CASE WHEN đk THEN 1 ELSE 0 END) — LỖI KINH ĐIỂN: COUNT(0) vẫn đếm là 1! FILTER loại bỏ hoàn toàn lỗi này.'
            ],
            tips: [
              'Mệnh đề FILTER hoạt động với cả Window Functions trong PG (vd: SUM(amount) FILTER (WHERE status=\'COMPLETED\') OVER (...))!'
            ],
            practice: {
              title: 'So sánh doanh thu theo tháng/ngày cho 2 trạng thái',
              prompt: 'Với từng ngày order_date (chỉ đơn is_test = 0), tính tong_don, doanh_thu_thanh_cong (COMPLETED), doanh_thu_huy (CANCELLED) dùng FILTER.',
              hint: 'GROUP BY order_date, dùng COALESCE(SUM(amount) FILTER (...), 0).',
              sql: `SELECT order_date,\n  COUNT(*) AS tong_don,\n  COALESCE(SUM(amount) FILTER (WHERE status = 'COMPLETED'), 0) AS doanh_thu_thanh_cong,\n  COALESCE(SUM(amount) FILTER (WHERE status = 'CANCELLED'), 0) AS doanh_thu_huy\nFROM de_orders\nWHERE is_test = 0\nGROUP BY order_date\nORDER BY order_date;`
            }
          },
          {
            id: 'pg-rollup-cube',
            title: 'Báo cáo đa tầng: ROLLUP, CUBE, GROUPING SETS & GROUPING()',
            lvl: 'Data Engineer',
            sample: 'de_lab',
            when: 'Khi Dashboard cần hiển thị chi tiết từng kênh + dòng tổng theo Danh mục + dòng Tổng toàn công ty (Grand Total) trong MỘT lần quét bảng duy nhất.',
            explain: [
              'Thay vì viết 3 câu SELECT GROUP BY rồi UNION ALL (quét bảng 3 lần!), PostgreSQL cho phép tính tất cả cấp tổng hợp chỉ trong 1 câu query:',
              '- `GROUPING SETS ((a, b), (a), ())`: tự chỉ định chính xác những tổ hợp cột muốn gom.',
              '- `ROLLUP (a, b)`: viết tắt cho phân cấp từ lớn đến nhỏ `(a, b)`, `(a)`, `()` (phù hợp Năm -> Tháng -> Ngày).',
              '- `CUBE (a, b)`: mọi tổ hợp có thể `(a, b)`, `(a)`, `(b)`, `()`.'
            ],
            syntax: 'SELECT product_cat, channel, GROUPING(channel) AS la_tong_kenh, SUM(amount)\nFROM de_orders\nGROUP BY ROLLUP (product_cat, channel);',
            parts: [
              ['ROLLUP(a, b)', 'Sinh ra cấp (a,b) -> cấp tổng (a) -> cấp toàn bảng ().'],
              ['CUBE(a, b)', 'Sinh đủ 2^2 = 4 tổ hợp: (a,b), (a), (b), ().'],
              ['GROUPING(col)', 'Trả về 1 nếu NULL ở dòng đó là do dòng TỔNG CỘNG sinh ra, trả về 0 nếu đó là dữ liệu bình thường!']
            ],
            table: {
              headers: ['Cú pháp với (a, b)', 'Các nhóm sinh ra', 'Ứng dụng thực tế'],
              rows: [
                ['ROLLUP (a, b)', '(a, b), (a), ()', 'Báo cáo phân cấp: Danh mục -> Kênh -> Tổng cộng'],
                ['CUBE (a, b)', '(a, b), (a), (b), ()', 'Cross-tab tổng ngang & tổng dọc mọi chiều'],
                ['GROUPING SETS ((a), (b))', '(a), (b)', 'Chỉ tính tổng riêng từng chiều, bỏ tổ hợp con & tổng to']
              ]
            },
            examples: [
              {
                title: 'Báo cáo doanh thu đa tầng bằng ROLLUP + gắn nhãn TỔNG bằng GROUPING()',
                desc: 'Dùng CASE WHEN GROUPING(...) = 1 để gắn nhãn "TẤT CẢ" thay vì để ô trống NULL.',
                sql: `SELECT\n  CASE WHEN GROUPING(product_cat) = 1 THEN '>> TỔNG TOÀN BỘ' ELSE product_cat END AS danh_muc,\n  CASE WHEN GROUPING(channel) = 1 THEN '-- Tổng danh mục' ELSE channel END AS kenh,\n  COUNT(*) AS so_don,\n  SUM(amount) AS doanh_thu\nFROM de_orders\nWHERE status = 'COMPLETED' AND is_test = 0\nGROUP BY ROLLUP (product_cat, channel)\nORDER BY GROUPING(product_cat), product_cat, GROUPING(channel), doanh_thu DESC;`
              }
            ],
            pitfalls: [
              'Nếu cột gốc có sẵn NULL mà dùng COALESCE(col, \'Tổng\') để nhận biết dòng tổng -> sẽ nhầm NULL dữ liệu thật với dòng tổng! Hãy dùng hàm chuẩn GROUPING(col) = 1.'
            ],
            tips: [
              'GROUP BY GROUPING SETS ((a, b), ()) rất tối ưu để lấy đồng thời chi tiết bảng và dòng Grand Total cuối bảng mà không cần chạy query thứ 2.'
            ],
            practice: {
              title: 'Báo cáo CUBE theo Quốc gia & Segment khách hàng',
              prompt: 'Tổng hợp doanh thu đơn COMPLETED (is_test = 0) theo CUBE (u.country, u.segment), phân biệt dòng tổng cộng bằng GROUPING().',
              hint: 'JOIN de_orders với de_users, GROUP BY CUBE (u.country, COALESCE(u.segment, \'Khác\')).',
              sql: `SELECT\n  CASE WHEN GROUPING(u.country) = 1 THEN 'ALL COUNTRIES' ELSE u.country END AS country,\n  CASE WHEN GROUPING(u.segment) = 1 THEN 'ALL SEGMENTS' ELSE COALESCE(u.segment, 'Unknown') END AS segment,\n  SUM(o.amount) AS doanh_thu\nFROM de_orders o\nJOIN de_users u ON u.user_id = o.user_id\nWHERE o.status = 'COMPLETED' AND o.is_test = 0\nGROUP BY CUBE (u.country, u.segment)\nORDER BY GROUPING(u.country), country, GROUPING(u.segment), doanh_thu DESC;`
            }
          },
          {
            id: 'pg-string-array-agg',
            title: 'Gộp nhiều dòng thành 1: STRING_AGG, ARRAY_AGG, JSONB_AGG',
            lvl: 'Trung cấp',
            sample: 'de_lab',
            when: 'Dùng khi tạo bảng tổng hợp (Mart) gom danh sách sản phẩm đã mua, chuỗi sự kiện user đi qua (Customer Journey), hoặc build payload JSON trả API.',
            explain: [
              'Khi làm Data Mart, nhiều lúc bạn muốn nén nhiều dòng con vào 1 dòng cha: ví dụ 1 session có 3 event (`view_item -> add_to_cart -> purchase`).',
              'PostgreSQL cho phép đặt `ORDER BY` VÀ `DISTINCT` NGAY BÊN TRONG hàm tổng hợp (`STRING_AGG(col, \' -> \' ORDER BY event_time)`), đảm bảo thứ tự chuỗi đường đi chuẩn xác 100%!'
            ],
            syntax: "STRING_AGG(DISTINCT cot, ', ' ORDER BY cot)\nARRAY_AGG(cot ORDER BY tgian DESC)\nJSONB_AGG(jsonb_build_object('cat', product_cat, 'amt', amount))",
            parts: [
              ['STRING_AGG(str, sep)', 'Nối chuỗi các dòng; tự bỏ qua giá trị NULL.'],
              ['ARRAY_AGG(expr)', 'Gom thành mảng thật của PostgreSQL (giữ nguyên kiểu dữ liệu gốc).'],
              ['ORDER BY trong ngoặc', 'Đặt ORDER BY bên trong STRING_AGG(... ORDER BY time) chứ không phải ngoài SELECT!']
            ],
            examples: [
              {
                title: 'Tái tạo hành trình sự kiện (Customer Journey) theo từng Session',
                desc: 'Gom các event_name theo đúng trình tự thời gian event_time thành chuỗi mũi tên & mảng JSONB.',
                sql: `SELECT user_id, session_id,\n  STRING_AGG(event_name, ' -> ' ORDER BY event_time, event_id) AS hanh_trinh,\n  ARRAY_AGG(DISTINCT event_name) AS cac_buoc_duy_nhat\nFROM de_events\nGROUP BY user_id, session_id\nORDER BY session_id;`
              }
            ],
            pitfalls: [
              'ARRAY_AGG khác STRING_AGG ở chỗ nó GIỮ LẠI cả phần tử NULL vào mảng! Nếu muốn bỏ NULL hãy viết ARRAY_AGG(col) FILTER (WHERE col IS NOT NULL) hoặc bọc ARRAY_REMOVE(..., NULL).',
              'STRING_AGG yêu cầu tham số đầu là kiểu TEXT/VARCHAR (nếu là số phải ép ::text).'
            ],
            tips: [
              'Kết hợp STRING_AGG + ORDER BY là cách cực nhanh để phân tích các lộ trình chuyển đổi (Path Analysis) phổ biến nhất của user.'
            ],
            practice: {
              title: 'Danh sách danh mục đã mua của từng khách hàng',
              prompt: 'Với mỗi khách hàng (de_users), liệt kê các danh mục sản phẩm họ từng mua thành công (COMPLETED, is_test = 0), không lặp trùng, nối nhau bởi dấu ", " và xếp theo chữ cái.',
              hint: 'STRING_AGG(DISTINCT o.product_cat, \', \' ORDER BY o.product_cat).',
              sql: `SELECT u.user_id, u.full_name,\n  COALESCE(STRING_AGG(DISTINCT o.product_cat, ', ' ORDER BY o.product_cat), 'Chưa mua') AS da_mua\nFROM de_users u\nLEFT JOIN de_orders o ON o.user_id = u.user_id AND o.status = 'COMPLETED' AND o.is_test = 0\nGROUP BY u.user_id, u.full_name\nORDER BY u.user_id;`
            }
          }
        ]
      },
      {
        id: 'pg-window',
        name: 'Dạng 3 · Window Functions (Vũ khí Data Engineer)',
        summary: 'Mọi bài toán Top-N, lũy kế, trung bình trượt, so sánh kỳ trước/sau (MoM/DoD), Sessionization đều giải bằng bộ khung OVER(...).',
        lessons: [
          {
            id: 'pg-win-intro',
            title: 'Tư duy Window Function: OVER() vs GROUP BY & Mệnh đề WINDOW',
            lvl: 'Trung cấp',
            sample: 'de_lab',
            when: 'Dùng khi bạn cần tính giá trị tổng hợp / xếp hạng trên một nhóm dòng NHƯNG VẪN PHẢI GIỮ NGUYÊN chi tiết từng dòng gốc (không gộp bẹp lại như GROUP BY).',
            explain: [
              'GROUP BY gộp N dòng thành 1 dòng. Ngược lại, Window Function nhìn qua "cửa sổ" các dòng xung quanh dòng hiện tại để tính giá trị rồi gắn kết quả đó ngay lên từng dòng gốc.',
              'Nếu 1 câu query dùng lại cùng một cửa sổ `OVER (PARTITION BY user_id ORDER BY order_date)` nhiều lần, PostgreSQL hỗ trợ đặt tên cửa sổ ở cuối query bằng từ khóa `WINDOW w AS (...)` để code sạch như thơ!',
              'Lưu ý thứ tự chạy: Window Function chạy SAU WHERE và GROUP BY, nhưng TRƯỚC ORDER BY và LIMIT! Do đó KHÔNG THỂ viết `WHERE ROW_NUMBER() OVER (...) = 1` trực tiếp trong PG — phải bọc vào CTE hoặc Subquery.'
            ],
            syntax: 'HÀM() OVER (\n  PARTITION BY khóa_phân_vùng\n  ORDER BY khóa_sắp_xếp\n  ROWS BETWEEN ... AND ...\n)\n-- Hoặc tái sử dụng:\n... OVER w\nFROM tbl WINDOW w AS (PARTITION BY ... ORDER BY ...);',
            parts: [
              ['PARTITION BY', 'Chia dữ liệu thành các nhóm độc lập (giống GROUP BY nhưng không làm mất dòng). Bỏ trống = toàn bảng là 1 nhóm.'],
              ['ORDER BY (trong OVER)', 'Sắp xếp thứ tự bên trong từng nhóm để tính lũy kế, LAG/LEAD hoặc xếp hạng.'],
              ['WINDOW w AS (...)', 'Khai báo tên cửa sổ dùng chung nhiều lần trong SELECT.']
            ],
            examples: [
              {
                title: 'Tỷ trọng từng đơn hàng so với tổng chi tiêu của chính User & toàn hệ thống',
                desc: 'Kết hợp OVER (PARTITION BY user_id) và OVER () trong cùng 1 SELECT.',
                sql: `SELECT order_id, user_id, product_cat, amount,\n  SUM(amount) OVER (PARTITION BY user_id) AS tong_cua_user,\n  ROUND(amount * 100.0 / SUM(amount) OVER (PARTITION BY user_id), 1) AS pct_trong_user,\n  ROUND(amount * 100.0 / SUM(amount) OVER (), 1) AS pct_toan_san\nFROM de_orders\nWHERE status = 'COMPLETED' AND is_test = 0\nORDER BY user_id, order_date;`
              }
            ],
            pitfalls: [
              'Viết lọc Window Function ngay trong WHERE (`WHERE ROW_NUMBER() ... = 1`) -> lỗi "window functions are not allowed in WHERE". Bắt buộc bọc qua CTE!',
              'Có thể kết hợp GROUP BY VÀ Window Function cùng lúc (vì Window chạy SAU GROUP BY): `SELECT cat, SUM(amt), RANK() OVER (ORDER BY SUM(amt) DESC)`!'
            ],
            tips: [
              'Trong phỏng vấn DE, thấy chữ "từng nhân viên kèm trung bình phòng ban", "chiếm bao nhiêu % tổng danh mục" -> nghĩ ngay tới Window Function SUM() OVER (PARTITION BY ...).'
            ],
            practice: {
              title: 'Tính phần trăm đóng góp doanh thu theo danh mục (kết hợp GROUP BY + Window)',
              prompt: 'Tính tổng doanh thu COMPLETED (is_test = 0) của từng product_cat, kèm cột % đóng góp trên tổng doanh thu toàn công ty (dùng Window OVER ()).',
              hint: 'GROUP BY product_cat trước để ra SUM(amount), rồi dùng SUM(SUM(amount)) OVER () làm mẫu số!',
              sql: `SELECT product_cat,\n  SUM(amount) AS doanh_thu,\n  ROUND(SUM(amount) * 100.0 / SUM(SUM(amount)) OVER (), 1) AS ty_trong_pct\nFROM de_orders\nWHERE status = 'COMPLETED' AND is_test = 0\nGROUP BY product_cat\nORDER BY doanh_thu DESC;`
            }
          },
          {
            id: 'pg-win-rank',
            title: 'Xếp hạng & Top-N mỗi nhóm: ROW_NUMBER vs RANK vs DENSE_RANK vs NTILE',
            lvl: 'Trung cấp',
            sample: 'de_lab',
            when: 'Bài toán hay gặp nhất khi đi làm & phỏng vấn: Top 3 sản phẩm bán chạy mỗi danh mục, phân chia khách hàng thành 4 nhóm chi tiêu (Quartiles), khử trùng.',
            explain: [
              'Với dãy điểm bằng nhau `[100, 100, 90, 80]`, 3 hàm xếp hạng cho kết quả khác hẳn nhau:',
              '- `ROW_NUMBER()`: 1, 2, 3, 4 (luôn duy nhất, KHÔNG đồng hạng — ép xếp thứ tự bất kỳ nếu trùng).',
              '- `RANK()`: 1, 1, 3, 4 (đồng hạng thì NHẢY CÓC qua số 2).',
              '- `DENSE_RANK()`: 1, 1, 2, 3 (đồng hạng nhưng KHÔNG nhảy cóc — dùng khi hỏi "Lấy Top 3 mức lương cao nhất").',
              '- `NTILE(4)`: Chia đều dữ liệu thành 4 rổ (tứ phân vị — Q1, Q2, Q3, Q4) để phân khúc RFM khách hàng.'
            ],
            syntax: 'WITH ranked AS (\n  SELECT *, DENSE_RANK() OVER (PARTITION BY nhóm ORDER BY giá_trị DESC) AS rnk\n  FROM bảng\n)\nSELECT * FROM ranked WHERE rnk <= 3;',
            parts: [
              ['ROW_NUMBER()', 'Dùng để khử trùng lặp hoặc phân trang chặt (chỉ lấy đúng 1 dòng mỗi nhóm).'],
              ['RANK()', 'Xếp hạng thi đấu (cùng hạng nhất -> người tiếp theo hạng 3).'],
              ['DENSE_RANK()', 'Xếp Top-N mức giá trị (Top 3 mức lương cao nhất bất kể có bao nhiêu người cùng lương).'],
              ['NTILE(n)', 'Chia N nhóm có số dòng gần bằng nhau (ví dụ Top 25% khách VIP).']
            ],
            table: {
              headers: ['Giá trị', 'ROW_NUMBER', 'RANK', 'DENSE_RANK'],
              rows: [
                ['100', '1', '1', '1'],
                ['100', '2', '1', '1'],
                ['90', '3', '3 (nhảy cóc)', '2 (liền mạch)'],
                ['80', '4', '4', '3']
              ]
            },
            examples: [
              {
                title: 'So sánh 3 hàm xếp hạng + NTILE(3) trên đơn hàng hợp lệ',
                desc: 'Thấy rõ sự khác biệt ROW_NUMBER vs RANK vs DENSE_RANK theo từng product_cat.',
                sql: `SELECT product_cat, order_id, amount,\n  ROW_NUMBER() OVER (PARTITION BY product_cat ORDER BY amount DESC, order_id) AS rn,\n  RANK() OVER (PARTITION BY product_cat ORDER BY amount DESC) AS rnk,\n  DENSE_RANK() OVER (PARTITION BY product_cat ORDER BY amount DESC) AS drnk,\n  NTILE(3) OVER (ORDER BY amount DESC) AS phan_nhom_3\nFROM de_orders\nWHERE status = 'COMPLETED' AND is_test = 0;`
              }
            ],
            pitfalls: [
              'Đề bài hỏi "Lấy Top 2 nhân viên lương cao nhất mỗi phòng (lấy hết nếu đồng hạng)" -> phải dùng DENSE_RANK() hoặc RANK(), đừng dùng ROW_NUMBER() làm rơi mất người đồng hạng!'
            ],
            tips: [
              'Nếu bảng cực lớn và bạn chỉ lấy Top-1 mỗi nhóm, hãy cân nhắc `DISTINCT ON` hoặc `CROSS JOIN LATERAL (... LIMIT N)` — với index phù hợp, LATERAL chỉ chạm đúng N dòng đầu mỗi nhóm thay vì sort toàn bảng!'
            ],
            practice: {
              title: 'Lấy Top 2 đơn hàng giá trị cao nhất mỗi danh mục',
              prompt: 'Từ bảng de_orders (status = \'COMPLETED\', is_test = 0), lấy tối đa 2 đơn hàng cao nhất mỗi product_cat kèm hạng.',
              hint: 'Dùng CTE tính ROW_NUMBER() OVER (PARTITION BY product_cat ORDER BY amount DESC, order_id) AS rn rồi lọc WHERE rn <= 2.',
              sql: `WITH x AS (\n  SELECT product_cat, order_id, user_id, amount,\n    ROW_NUMBER() OVER (PARTITION BY product_cat ORDER BY amount DESC, order_id) AS rn\n  FROM de_orders\n  WHERE status = 'COMPLETED' AND is_test = 0\n)\nSELECT * FROM x WHERE rn <= 2 ORDER BY product_cat, rn;`
            }
          },
          {
            id: 'pg-win-offset',
            title: 'So sánh dòng: LAG, LEAD, FIRST_VALUE & Bẫy LAST_VALUE',
            lvl: 'Data Engineer',
            sample: 'de_lab',
            when: 'Cực kỳ thiết yếu cho Data Engineer: tính tăng trưởng kỳ trước/sau (DoD/MoM), khoảng thời gian giữa 2 lần mua, Sessionization (chia phiên 30 phút), kiểm tra phễu Funnel.',
            explain: [
              '`LAG(col, offset, default)` nhìn NGƯỢC về dòng trước đó (`offset` dòng, mặc định 1). `LEAD(col, offset, default)` nhìn TỚI dòng kế tiếp.',
              'BẪY KINH ĐIỂN CỦA `LAST_VALUE`: Khi bạn viết `LAST_VALUE(amount) OVER (PARTITION BY user_id ORDER BY order_date)`, mặc định SQL frame là `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` — tức cửa sổ CHỈ TỚI DÒNG HIỆN TẠI, nên `LAST_VALUE` luôn trả về... CHÍNH DÒNG HIỆN TẠI!! Muốn lấy giá trị cuối cùng của cả nhóm BẮT BUỘC phải viết thêm `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING`!'
            ],
            syntax: 'LAG(cột, 1) OVER (PARTITION BY user_id ORDER BY time)\nLEAD(cột, 1) OVER (PARTITION BY user_id ORDER BY time)\nLAST_VALUE(cột) OVER (PARTITION BY user_id ORDER BY time ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING)',
            parts: [
              ['LAG(col, 1, 0)', 'Lấy giá trị 1 dòng trước; nếu là dòng đầu tiên thì trả mặc định 0 (thay vì NULL).'],
              ['LEAD(col, 1)', 'Lấy giá trị 1 dòng ngay sau -> tính được thời gian chuyển bước từ event hiện tại sang event sau!'],
              ['ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING', 'Cần thêm bắt buộc cho LAST_VALUE / NTH_VALUE để nhìn hết tới cuối nhóm.']
            ],
            examples: [
              {
                title: 'Phân tích hành trình Event: Bước kế tiếp là gì & Mất bao nhiêu giây?',
                desc: 'Dùng LEAD để xem hành động tiếp theo của User trong từng session và độ trễ giữa 2 bước.',
                sql: `SELECT user_id, session_id, event_name, event_time,\n  LEAD(event_name) OVER (PARTITION BY session_id ORDER BY event_time, event_id) AS buoc_tiep_theo,\n  EXTRACT(EPOCH FROM (\n    LEAD(event_time) OVER (PARTITION BY session_id ORDER BY event_time, event_id) - event_time\n  )) AS giay_toi_buoc_sau\nFROM de_events\nORDER BY session_id, event_time, event_id;`
              }
            ],
            pitfalls: [
              'Quên `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING` khi dùng `LAST_VALUE` -> trả về sai kết quả mà không báo lỗi.',
              'Quên `PARTITION BY user_id` làm `LAG` kéo nhầm dữ liệu của khách hàng A gán cho khách hàng B!'
            ],
            tips: [
              'Bài toán Sessionization kinh điển DE: dùng `LAG(event_time)` tính hiệu thời gian -> nếu hiệu > 30 phút (hoặc NULL) đánh dấu `is_new_session = 1` -> sau đó `SUM(is_new_session) OVER (PARTITION BY user_id ORDER BY event_time)` là ra ngay `session_num`!'
            ],
            practice: {
              title: 'So sánh đơn hiện tại với đơn liền trước của cùng User',
              prompt: 'Từ bảng de_orders (COMPLETED, is_test = 0), hiển thị mỗi đơn kèm cột gia_tri_don_truoc (dùng LAG) và chenh_lech = amount - don_truoc.',
              hint: 'PARTITION BY user_id ORDER BY order_date, order_id.',
              sql: `SELECT user_id, order_id, order_date, amount,\n  LAG(amount) OVER (PARTITION BY user_id ORDER BY order_date, order_id) AS don_truoc,\n  amount - LAG(amount) OVER (PARTITION BY user_id ORDER BY order_date, order_id) AS chenh_lech\nFROM de_orders\nWHERE status = 'COMPLETED' AND is_test = 0\nORDER BY user_id, order_date, order_id;`
            }
          },
          {
            id: 'pg-win-frame',
            title: 'Khung trượt (Window Frame): ROWS vs RANGE, Lũy kế & Moving Average',
            lvl: 'Data Engineer',
            sample: 'de_lab',
            when: 'Tính tổng lũy kế (Running Total), trung bình trượt 7 ngày (7-day Moving Average), giữ tồn kho tích lũy.',
            explain: [
              'Nhiều người không phân biệt được `ROWS` và `RANGE` nên tính tổng lũy kế bị cộng dồn sai khi có 2 dòng cùng ngày!',
              '- `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`: tính chính xác từng dòng vật lý (nếu ngày 08/03 có 2 đơn -> đơn 1 cộng tới đơn 1, đơn 2 cộng tới đơn 2).',
              '- `RANGE BETWEEN ...`: gộp TẤT CẢ các dòng có CÙNG GIÁ TRỊ ORDER BY vào chung 1 bước (cùng ngày 08/03 thì cả 2 đơn hiện cùng 1 con số tổng cuối ngày!). Và đây cũng là hành vi MẶC ĐỊNH của PG nếu bạn chỉ viết `ORDER BY col` mà không ghi Frame!',
              'Hơn nữa trong PostgreSQL, `RANGE BETWEEN INTERVAL \'6 days\' PRECEDING AND CURRENT ROW` xử lý cực chuẩn Moving Average 7 ngày NGAY CẢ KHI DỮ LIỆU BỊ THIẾU NGÀY (gap dates)!'
            ],
            syntax: 'SUM(amount) OVER (ORDER BY order_date, order_id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)\nAVG(daily_rev) OVER (ORDER BY order_date RANGE BETWEEN INTERVAL \'6 days\' PRECEDING AND CURRENT ROW)',
            parts: [
              ['ROWS BETWEEN 2 PRECEDING AND CURRENT ROW', 'Cửa sổ đúng 3 DÒNG gần nhất (2 dòng trước + dòng hiện tại).'],
              ['RANGE BETWEEN INTERVAL \'6 days\' PRECEDING AND CURRENT ROW', 'Cửa sổ theo GIÁ TRỊ THỜI GIAN 7 ngày lịch, cực chuẩn khi thiếu ngày!'],
              ['UNBOUNDED PRECEDING / FOLLOWING', 'Từ dòng đầu tiên của partition / tới dòng cuối cùng của partition.']
            ],
            examples: [
              {
                title: 'Doanh thu lũy kế theo ngày + Trung bình trượt 3 ngày lịch (Moving Avg)',
                desc: 'Gom doanh thu theo ngày trước trong CTE rồi chạy Running Total (ROWS) và Moving Average theo khoảng thời gian (RANGE INTERVAL).',
                sql: `WITH daily AS (\n  SELECT order_date::date AS ngay, SUM(amount) AS rev\n  FROM de_orders\n  WHERE status = 'COMPLETED' AND is_test = 0\n  GROUP BY 1\n)\nSELECT ngay, rev,\n  SUM(rev) OVER (ORDER BY ngay ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS luy_ke,\n  ROUND(AVG(rev) OVER (ORDER BY ngay RANGE BETWEEN INTERVAL '2 days' PRECEDING AND CURRENT ROW), 1) AS ma_3_ngay_lich\nFROM daily\nORDER BY ngay;`
              }
            ],
            pitfalls: [
              'Viết `SUM(amount) OVER (ORDER BY order_date)` mà quên `order_id` hoặc `ROWS BETWEEN ...` khiến 2 đơn cùng ngày bị cộng trùng cùng lúc vào `RANGE`!'
            ],
            tips: [
              'Trong biểu đồ tài chính/chuỗi thời gian, luôn phân biệt rõ: muốn "trượt theo 7 phiên giao dịch" -> dùng `ROWS BETWEEN 6 PRECEDING AND CURRENT ROW`; muốn "trượt theo 7 ngày lịch thực tế" -> dùng `RANGE BETWEEN INTERVAL \'6 days\' PRECEDING AND CURRENT ROW`!'
            ],
            practice: {
              title: 'Tính tổng chi tiêu lũy kế theo từng đơn của User',
              prompt: 'Từ bảng de_orders (COMPLETED, is_test = 0), tính cột luy_ke_chi_tieu theo từng khách hàng (tính riêng theo từng dòng đơn, không cộng gộp đơn cùng ngày).',
              hint: 'Dùng ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW cùng ORDER BY order_date, order_id.',
              sql: `SELECT user_id, order_id, order_date, amount,\n  SUM(amount) OVER (\n    PARTITION BY user_id\n    ORDER BY order_date, order_id\n    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW\n  ) AS luy_ke_chi_tieu\nFROM de_orders\nWHERE status = 'COMPLETED' AND is_test = 0\nORDER BY user_id, order_date, order_id;`
            }
          }
        ]
      },
      {
        id: 'pg-arch',
        name: 'Dạng 4 · CTE, LATERAL & Đệ quy',
        summary: 'Tổ chức SQL sạch như pipeline modular, dùng LATERAL thay correlated subquery, và xử lý cây/chuỗi đệ quy.',
        lessons: [
          {
            id: 'pg-cte-subquery',
            title: 'CTE (WITH) vs Subquery & Từ khóa MATERIALIZED',
            lvl: 'Trung cấp',
            sample: 'de_lab',
            when: 'Mọi SQL biến đổi dữ liệu phức tạp (chuẩn dbt / SQL modeling): tách logic thành các bước Stage -> Intermediate -> Mart dễ đọc, dễ test.',
            explain: [
              'CTE (`WITH ten_cte AS (...)`) cho phép đặt tên cho từng bước biến đổi trung gian giống như biến trong Python/Spark, thay vì lồng 4 tầng ngoặc `FROM (SELECT ... FROM (SELECT ...))` khó đọc.',
              'Từ PostgreSQL 12+, bộ tối ưu thông minh sẽ tự "inline" (nối thẳng vào query chính để dùng Index) các CTE được gọi 1 lần — khác hẳn PG bản cũ luôn tạo bảng tạm chậm chạp! Nếu bạn CỐ TÌNH muốn PG tính CTE 1 lần rồi giữ kết quả tạm (khi CTE chứa hàm nặng hoặc gọi lại nhiều lần), hãy ghi `WITH x AS MATERIALIZED (...)`.'
            ],
            syntax: 'WITH step_1 AS (\n  ...\n),\nstep_2 AS NOT MATERIALIZED (\n  SELECT * FROM step_1 WHERE ...\n)\nSELECT * FROM step_2;',
            parts: [
              ['WITH step_1 AS (...), step_2 AS (...)', 'Chuỗi CTE tuyến tính: step_2 đọc trực tiếp được kết quả của step_1.'],
              ['MATERIALIZED', 'Ép PG tính xong step này ra vùng nhớ đệm 1 lần duy nhất (hữu ích khi step này tái sử dụng 3–4 lần bên dưới hoặc chứa RANDOM()/hàm đắt).'],
              ['NOT MATERIALIZED', 'Cho phép PG đẩy điều kiện WHERE từ ngoài xuyên vào bên trong CTE để ăn Index.']
            ],
            examples: [
              {
                title: 'Kiến trúc CTE 3 tầng kiểu dbt (Clean -> Enrich -> Cohort Summary)',
                desc: 'Tách rõ từng nhiệm vụ: làm sạch user, lọc đơn hợp lệ, rồi join tính KPI.',
                sql: `WITH clean_users AS (\n  SELECT user_id, LOWER(TRIM(email)) AS email, COALESCE(segment, 'Free') AS segment\n  FROM de_users\n),\nvalid_orders AS (\n  SELECT user_id, amount, order_date\n  FROM de_orders\n  WHERE status = 'COMPLETED' AND is_test = 0\n)\nSELECT u.segment, COUNT(DISTINCT u.user_id) AS so_khach,\n  COALESCE(SUM(o.amount), 0) AS tong_chi_tieu\nFROM clean_users u\nLEFT JOIN valid_orders o ON o.user_id = u.user_id\nGROUP BY u.segment\nORDER BY tong_chi_tieu DESC;`
              }
            ],
            pitfalls: [
              'Trong một số DB cũ hoặc PG < 12, CTE mặc định bị MATERIALIZED khiến WHERE bên ngoài không đẩy được vào trong (chậm full table scan).'
            ],
            tips: [
              'Viết SQL đi làm hãy đặt tên CTE rõ quy ước như `stg_orders`, `int_user_spend`, `fct_daily_rev` — reviewer đọc vào hiểu ngay kiến trúc pipeline!'
            ],
            practice: {
              title: 'Pipeline CTE 2 bước lọc & xếp hạng khách hàng',
              prompt: 'Tạo CTE `user_rev` tính tổng chi tiêu COMPLETED hợp lệ của từng khách (user_id, full_name, total_spend), sau đó bước cuối chỉ lấy những khách có total_spend > 1500.',
              hint: 'Bước 1 JOIN de_users với de_orders và GROUP BY; bước 2 lọc WHERE total_spend > 1500.',
              sql: `WITH user_rev AS (\n  SELECT u.user_id, u.full_name, COALESCE(SUM(o.amount), 0) AS total_spend\n  FROM de_users u\n  LEFT JOIN de_orders o ON o.user_id = u.user_id AND o.status = 'COMPLETED' AND o.is_test = 0\n  GROUP BY u.user_id, u.full_name\n)\nSELECT * FROM user_rev WHERE total_spend > 1500 ORDER BY total_spend DESC;`
            }
          },
          {
            id: 'pg-lateral',
            title: 'CROSS JOIN LATERAL & LEFT JOIN LATERAL (Vòng lặp hiệu năng cao)',
            lvl: 'Data Engineer',
            sample: 'de_lab',
            when: 'Cực mạnh khi với MỖI dòng ở bảng bên trái, bạn muốn chạy 1 câu truy vấn nhỏ bên phải tham chiếu trực tiếp cột của dòng đó (lấy Top-K đơn gần nhất, hoặc tách JSON array rồi giữ thông tin dòng gốc).',
            explain: [
              'Trong SQL chuẩn, một Subquery nằm trong `JOIN (...)` KHÔNG được phép nhắc tới cột của bảng trước đó (`u.user_id`).',
              'Thêm từ khóa **`LATERAL`** trước dấu ngoặc `JOIN LATERAL (SELECT ... WHERE o.user_id = u.user_id LIMIT 2)` biến câu con thành vòng lặp "for each row in bảng trái" ngay trong PostgreSQL!',
              'Lưu ý sự khác nhau: `CROSS JOIN LATERAL` sẽ BỎ QUA dòng bên trái nếu bảng con trả rỗng (giống INNER JOIN); dùng **`LEFT JOIN LATERAL (...) ON TRUE`** để giữ nguyên bảng trái dù bên phải không có kết quả!'
            ],
            syntax: 'SELECT u.full_name, top_o.*\nFROM de_users u\nLEFT JOIN LATERAL (\n  SELECT order_id, amount, order_date\n  FROM de_orders o\n  WHERE o.user_id = u.user_id AND o.status = \'COMPLETED\'\n  ORDER BY o.amount DESC\n  LIMIT 2\n) top_o ON TRUE;',
            parts: [
              ['CROSS JOIN LATERAL', 'Như INNER JOIN: chỉ giữ user có ít nhất 1 kết quả trong subquery.'],
              ['LEFT JOIN LATERAL (...) ON TRUE', 'Như LEFT JOIN: giữ cả user chưa có đơn (các cột top_o sẽ là NULL).']
            ],
            examples: [
              {
                title: 'Lấy 2 đơn hàng gần nhất của từng User (kèm luôn user chưa mua)',
                desc: 'Thử LEFT JOIN LATERAL ON TRUE thay cho ROW_NUMBER().',
                sql: `SELECT u.user_id, u.full_name, latest.order_id, latest.order_date, latest.amount\nFROM de_users u\nLEFT JOIN LATERAL (\n  SELECT o.order_id, o.order_date, o.amount\n  FROM de_orders o\n  WHERE o.user_id = u.user_id AND o.status = 'COMPLETED' AND o.is_test = 0\n  ORDER BY o.order_date DESC, o.order_id DESC\n  LIMIT 2\n) latest ON TRUE\nORDER BY u.user_id, latest.order_date DESC NULLS LAST;`
              }
            ],
            pitfalls: [
              'Dùng CROSS JOIN LATERAL mà quên mất user chưa mua hàng sẽ bị rớt mất khỏi báo cáo! Hãy dùng LEFT JOIN LATERAL (...) ON TRUE nếu muốn giữ đủ user.'
            ],
            tips: [
              'Nếu bảng `de_orders` có index `(user_id, order_date DESC)`, `LATERAL ... LIMIT 2` nhanh hơn `ROW_NUMBER()` trên bảng trăm triệu dòng khi bạn lọc tập user bên trái ít!'
            ],
            practice: {
              title: 'Dùng CROSS JOIN LATERAL lấy sự kiện gần nhất mỗi User',
              prompt: 'Dùng CROSS JOIN LATERAL tìm 1 sự kiện có event_time mới nhất của mỗi user trong de_events.',
              hint: 'CROSS JOIN LATERAL (SELECT event_name, event_time FROM de_events e WHERE e.user_id = u.user_id ORDER BY e.event_time DESC LIMIT 1) ev.',
              sql: `SELECT u.user_id, u.full_name, ev.event_name, ev.event_time\nFROM de_users u\nCROSS JOIN LATERAL (\n  SELECT e.event_name, e.event_time\n  FROM de_events e\n  WHERE e.user_id = u.user_id\n  ORDER BY e.event_time DESC, e.event_id DESC\n  LIMIT 1\n) ev\nORDER BY u.user_id;`
            }
          },
          {
            id: 'pg-recursive',
            title: 'Truy vấn Đệ quy (WITH RECURSIVE) cho Cây & Đồ thị',
            lvl: 'Data Engineer',
            when: 'Duyệt cấu trúc cây nhiều tầng bất kỳ độ sâu: Cây nhân sự (Sếp -> Nhân viên), Danh mục hàng đa cấp (Cha -> Con -> Cháu), BOM sản xuất, hoặc tìm đường đi đồ thị.',
            explain: [
              'Một `WITH RECURSIVE` luôn có 2 phần nối với nhau bằng `UNION ALL` (hoặc `UNION` để tránh lặp vô hạn nếu đồ thị có vòng):',
              '1) **Anchor member** (Câu gốc): lấy node rễ ban đầu (ví dụ `WHERE manager_id IS NULL`).',
              '2) **Recursive member** (Phần đệ quy): `JOIN` chính tên CTE đó để tìm các node con tiếp theo, chạy lặp lại tới khi không tìm thêm được dòng nào mới thì dừng.'
            ],
            syntax: 'WITH RECURSIVE tree AS (\n  -- 1. Neo ban đầu (tầng 1)\n  SELECT id, ten, manager_id, 1 AS level, ten AS path\n  FROM emp WHERE manager_id IS NULL\n  UNION ALL\n  -- 2. Đệ quy tầng dưới\n  SELECT e.id, e.ten, e.manager_id, t.level + 1, t.path || \' > \' || e.ten\n  FROM emp e\n  JOIN tree t ON e.manager_id = t.id\n  WHERE t.level < 20 -- chốt an toàn chống vòng lặp vô hạn!\n)\nSELECT * FROM tree;',
            parts: [
              ['UNION ALL vs UNION', 'UNION ALL nhanh hơn nhiều; nhưng nếu dữ liệu bẩn có thể tạo chu trình A->B->A thì dùng UNION (hoặc mảng path `NOT (id = ANY(path_ids))`) để tránh kẹt vô tận!'],
              ['WHERE level < 20', 'Mẹo an toàn cực hay của DE: luôn giới hạn độ sâu tối đa tránh loop chết query.']
            ],
            examples: [
              {
                title: 'Dựng cây danh mục đa cấp tự chạy (Standalone Example)',
                desc: 'Duyệt từ danh mục gốc xuống danh mục cháu kèm đường dẫn breadcrumb.',
                setup: `CREATE TEMP TABLE dm_tree (id INT PRIMARY KEY, ten TEXT, parent_id INT);\nINSERT INTO dm_tree VALUES (1,'Công nghệ',NULL),(2,'Cloud',1),(3,'Data Platform',2),(4,'DuckDB Engine',3),(5,'AI API',1);`,
                sql: `WITH RECURSIVE cat_path AS (\n  SELECT id, ten, parent_id, 1 AS cap, ten::text AS duong_dan\n  FROM dm_tree WHERE parent_id IS NULL\n  UNION ALL\n  SELECT c.id, c.ten, c.parent_id, p.cap + 1, p.duong_dan || ' > ' || c.ten\n  FROM dm_tree c\n  JOIN cat_path p ON c.parent_id = p.id\n  WHERE p.cap < 10\n)\nSELECT * FROM cat_path ORDER BY duong_dan;`
              }
            ],
            pitfalls: [
              'Cây dữ liệu bẩn có vòng lặp A -> B -> A mà không đặt chặn độ sâu hoặc kiểm tra mảng `id = ANY(visited)` -> chạy mãi tới khi hết statement_timeout!'
            ],
            tips: [
              'Trong PG 14+, hỗ trợ thêm cú pháp chuẩn `SEARCH DEPTH FIRST` / `CYCLE` phát hiện vòng lặp đệ quy cực gọn!'
            ],
            practice: {
              title: 'Tự tạo dãy số Fibonacci / Bảng cửu chương bằng WITH RECURSIVE',
              prompt: 'Không dùng bảng nào có sẵn, hãy dùng WITH RECURSIVE sinh ra 10 dòng đầu của dãy lũy thừa 2 (i từ 1 đến 10, val = 2^i).',
              hint: 'Anchor: SELECT 1 AS i, 2 AS val. Đệ quy: SELECT i + 1, val * 2 FROM r WHERE i < 10.',
              sql: `WITH RECURSIVE pow2 AS (\n  SELECT 1 AS i, 2::bigint AS val\n  UNION ALL\n  SELECT i + 1, val * 2 FROM pow2 WHERE i < 10\n)\nSELECT * FROM pow2;`
            }
          }
        ]
      },
      {
        id: 'pg-wrangling',
        name: 'Dạng 5 · Chuỗi, Ngày giờ & Date Spine',
        summary: 'Làm chủ múi giờ UTC (TIMESTAMPTZ), cắt mốc DATE_TRUNC, sinh bảng lịch bằng GENERATE_SERIES và làm sạch chuỗi Regex.',
        lessons: [
          {
            id: 'pg-datetime',
            title: 'Ngày giờ Production: TIMESTAMPTZ vs TIMESTAMP, DATE_TRUNC & EXTRACT',
            lvl: 'Trung cấp',
            sample: 'de_lab',
            when: 'Làm việc với logs/events đa múi giờ, gom nhóm doanh thu theo Tháng/Tuần/Giờ và chuẩn hóa bảng Fact thời gian.',
            explain: [
              'Nguyên tắc bất di bất dịch trong Data Engineering: **MỌI cột thời gian giao dịch/sự kiện phải lưu ở `TIMESTAMPTZ` (múi giờ UTC)**, ĐỪNG dùng `TIMESTAMP` (không có múi giờ)! Khi lưu `TIMESTAMPTZ`, PG tự đổi hết về chuẩn UTC bên trong và quy đổi đúng khi hiển thị theo múi giờ (`AT TIME ZONE \'Asia/Ho_Chi_Minh\'`).',
              '`DATE_TRUNC(\'month\', ts)` cắt cụt phần ngày/giờ nhỏ hơn để gom nhóm theo tháng mà VẪN GIỮ KIỂU DATE/TIMESTAMP (rất tiện để vẽ chart & sort chuẩn, tốt hơn `TO_CHAR(..., \'YYYY-MM\')` vốn biến thành TEXT).',
              'Muốn lọc khoảng ngày hiệu năng cao (SARGable), viết `WHERE created_at >= \'2026-03-01\' AND created_at < \'2026-04-01\'`, TUYỆT ĐỐI tránh bọc cột index vào hàm như `WHERE EXTRACT(YEAR FROM created_at) = 2026` (làm gãy Index!).'
            ],
            syntax: "DATE_TRUNC('week', event_time AT TIME ZONE 'Asia/Ho_Chi_Minh')\nEXTRACT(EPOCH FROM (t2 - t1)) -- số giây chênh lệch\ncreated_at >= DATE '2026-03-01' AND created_at < DATE '2026-04-01'",
            parts: [
              ['DATE_TRUNC(unit, ts)', 'Làm tròn xuống mốc \'hour\', \'day\', \'week\', \'month\', \'quarter\', \'year\'.'],
              ['AT TIME ZONE \'Asia/Ho_Chi_Minh\'', 'Đổi TIMESTAMPTZ UTC sang giờ Việt Nam trước khi DATE_TRUNC(\'day\', ...) để tính đúng doanh thu theo ngày VN!'],
              ['EXTRACT(EPOCH FROM interval)', 'Chuyển khoảng cách `t2 - t1` thành số giây chuẩn xác.']
            ],
            examples: [
              {
                title: 'Chuẩn hóa thời gian sự kiện theo Giờ VN, cắt theo Giờ và tính độ trễ',
                desc: 'Dùng DATE_TRUNC + AT TIME ZONE trên de_events.',
                sql: `SELECT event_id, event_time AT TIME ZONE 'UTC' AS utc_time,\n  DATE_TRUNC('day', event_time AT TIME ZONE 'Asia/Ho_Chi_Minh') AS ngay_vn,\n  TO_CHAR(event_time AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI') AS hien_thi_vn,\n  EXTRACT(HOUR FROM event_time AT TIME ZONE 'Asia/Ho_Chi_Minh') AS gio_vn\nFROM de_events;`
              }
            ],
            pitfalls: [
              'Dùng `BETWEEN \'2026-03-01\' AND \'2026-03-31\'` trên cột TIMESTAMP -> BỎ RƠI toàn bộ đơn hàng ngày 31/03 sau 00:00:00! Luôn viết `>= \'2026-03-01\' AND < \'2026-04-01\'`.',
              'Bọc cột thời gian vào `DATE(created_at) = \'2026-03-01\'` hoặc `TO_CHAR(created_at, ...) = ...` làm PostgreSQL KHÔNG dùng được B-Tree index!'
            ],
            tips: [
              'Trong pipeline quốc tế, luôn thống nhất lưu UTC dưới tầng Raw/Staging, chỉ chuyển `AT TIME ZONE \'Asia/Ho_Chi_Minh\'` ở lớp Gold/Mart phục vụ báo cáo theo vùng.'
            ],
            practice: {
              title: 'Gom doanh thu theo Tuần & Lọc nửa mở SARGable',
              prompt: 'Lọc các đơn hàng COMPLETED (is_test = 0) từ ngày 2026-03-01 tới hết 2026-03-10 dùng cặp >= và < \'2026-03-11\', rồi gom nhóm tổng tiền theo tuần (DATE_TRUNC(\'week\', order_date)).',
              hint: 'DATE_TRUNC(\'week\', order_date)::date AS tuan.',
              sql: `SELECT DATE_TRUNC('week', order_date)::date AS tuan,\n  COUNT(*) AS so_don,\n  SUM(amount) AS doanh_thu\nFROM de_orders\nWHERE status = 'COMPLETED' AND is_test = 0\n  AND order_date >= DATE '2026-03-01'\n  AND order_date < DATE '2026-03-11'\nGROUP BY 1\nORDER BY 1;`
            }
          },
          {
            id: 'pg-generate-series',
            title: 'GENERATE_SERIES: Dựng Date Spine lấp ngày trống dữ liệu',
            lvl: 'Data Engineer',
            sample: 'de_lab',
            when: 'Dữ liệu thực tế hay bị nhảy cóc những ngày cuối tuần / lễ không có đơn hàng -> vẽ Line Chart hoặc tính Moving Average 7 ngày sẽ bị sai méo. Giải pháp chuẩn là dựng bảng lịch đầy đủ bằng GENERATE_SERIES rồi LEFT JOIN!',
            explain: [
              '`GENERATE_SERIES(start, stop, step)` là hàm trả về tập hợp (Set-Returning Function) cực kỳ nổi tiếng của PostgreSQL — sinh ra 1 cột gồm các số nguyên HOẶC các mốc ngày/giờ liên tục.',
              'Trong `de_orders`, ngày 03/03, 04/03, 06/03, 07/03, 09/03 KHÔNG có đơn COMPLETED nào. Nếu chỉ `GROUP BY order_date`, biểu đồ bị khuyết 5 ngày! Dựng CTE `date_spine` từ 01/03 đến 10/03 rồi `LEFT JOIN` sẽ điền đủ 10 ngày với `doanh_thu = 0`!'
            ],
            syntax: "SELECT gs::date AS ngay\nFROM GENERATE_SERIES(DATE '2026-03-01', DATE '2026-03-10', INTERVAL '1 day') AS gs;",
            parts: [
              ['GENERATE_SERIES(1, 100)', 'Sinh 100 số từ 1 đến 100 — dùng test tải bảng 1 triệu dòng cực nhanh!'],
              ['GENERATE_SERIES(min_dt, max_dt, \'1 day\'::interval)', 'Tạo khung Date Spine liên tục không bỏ sót ngày nào.']
            ],
            examples: [
              {
                title: 'Lấp đầy toàn bộ các ngày từ 01/03 đến 10/03 cho bảng de_orders',
                desc: 'Ngày nào không có đơn vẫn hiện trên kết quả với doanh_thu = 0.',
                sql: `WITH date_spine AS (\n  SELECT gs::date AS ngay\n  FROM GENERATE_SERIES(DATE '2026-03-01', DATE '2026-03-10', INTERVAL '1 day') gs\n),\ndaily AS (\n  SELECT order_date::date AS ngay, COUNT(*) AS so_don, SUM(amount) AS rev\n  FROM de_orders\n  WHERE status = 'COMPLETED' AND is_test = 0\n  GROUP BY 1\n)\nSELECT s.ngay, COALESCE(d.so_don, 0) AS so_don, COALESCE(d.rev, 0) AS doanh_thu\nFROM date_spine s\nLEFT JOIN daily d ON d.ngay = s.ngay\nORDER BY s.ngay;`
              }
            ],
            pitfalls: [
              'Đặt `GENERATE_SERIES` trong danh sách `SELECT` rồi nhân chéo ngoài ý muốn -> hãy luôn đặt trong `FROM GENERATE_SERIES(...)` cho tường minh chuẩn ANSI.'
            ],
            tips: [
              'Muốn tạo nhanh 100.000 dòng test hiệu năng index trong PG: `INSERT INTO big_tbl SELECT i, md5(i::text) FROM generate_series(1, 100000) i;` — chạy mất chưa tới 1 giây!'
            ],
            practice: {
              title: 'Tính Lũy kế theo ngày liên tục không bỏ sót ngày nào',
              prompt: 'Từ Date Spine 2026-03-01..2026-03-10 ở trên, tính thêm cột doanh_thu_luy_ke chạy liên tục suốt 10 ngày (ngày 0 doanh thu vẫn giữ mức lũy kế ngày trước).',
              hint: 'Dùng date_spine LEFT JOIN daily, sau đó bọc SUM(COALESCE(d.rev, 0)) OVER (ORDER BY s.ngay).',
              sql: `WITH spine AS (\n  SELECT gs::date AS ngay\n  FROM GENERATE_SERIES(DATE '2026-03-01', DATE '2026-03-10', INTERVAL '1 day') gs\n),\ndaily AS (\n  SELECT order_date::date AS ngay, SUM(amount) AS rev\n  FROM de_orders WHERE status = 'COMPLETED' AND is_test = 0\n  GROUP BY 1\n)\nSELECT s.ngay, COALESCE(d.rev, 0) AS doanh_thu,\n  SUM(COALESCE(d.rev, 0)) OVER (ORDER BY s.ngay) AS luy_ke\nFROM spine s LEFT JOIN daily d ON d.ngay = s.ngay\nORDER BY s.ngay;`
            }
          },
          {
            id: 'pg-regex-str',
            title: 'Làm sạch chuỗi ETL: SPLIT_PART, REGEXP_REPLACE, ILIKE',
            lvl: 'Trung cấp',
            sample: 'de_lab',
            when: 'Dùng ở tầng Staging/Silver để chuẩn hóa email, tách domain, lọc số điện thoại chỉ giữ chữ số, hoặc tìm không phân biệt hoa thường.',
            explain: [
              '`TRIM(LOWER(email))` là bước làm sạch cơ bản nhất vì người dùng nhập tay luôn dư dấu cách và viết hoa lộn xộn.',
              '`SPLIT_PART(str, delimiter, index)` (index tính từ 1!) cực tiện để tách tên miền từ email (`SPLIT_PART(email, \'@\', 2)`) hoặc bóc phần tử URL.',
              'PostgreSQL có toán tử **`ILIKE`** (like KHÔNG phân biệt hoa thường) và **`~`** / **`~*`** (so khớp Regex cực mạnh, không cần viết hàm dài), cùng `REGEXP_REPLACE(str, pattern, repl, \'g\')` để xóa sạch ký tự lạ (`[^0-9]`).'
            ],
            syntax: "SPLIT_PART(LOWER(TRIM(email)), '@', 2) -- tách domain\nREGEXP_REPLACE(phone, '[^0-9]', '', 'g') -- chỉ giữ số\nWHERE email ILIKE '%@gmail.com' -- hoặc email ~* 'corp\\.vn$'",
            parts: [
              ['SPLIT_PART(s, delim, n)', 'Tách chuỗi theo dấu phân cách, trả phần tử thứ n (trả "" rỗng nếu không có, không báo lỗi out-of-bounds!).'],
              ["REGEXP_REPLACE(s, pat, rep, 'g')", "Thay thế theo Regex; nhớ cờ 'g' (global) nếu muốn thay toàn bộ chuỗi chứ không chỉ lần đầu!"],
              ['ILIKE / ~*', 'So khớp mẫu / Regex không phân biệt hoa thường.']
            ],
            examples: [
              {
                title: 'Chuẩn hóa Email & Thống kê số lượng user theo Nhà cung cấp Email',
                desc: 'Dùng TRIM + LOWER + SPLIT_PART trên bảng de_users có sẵn dữ liệu bẩn.',
                sql: `SELECT user_id,\n  LOWER(TRIM(email)) AS clean_email,\n  SPLIT_PART(LOWER(TRIM(email)), '@', 1) AS username,\n  SPLIT_PART(LOWER(TRIM(email)), '@', 2) AS domain\nFROM de_users\nORDER BY domain, user_id;`
              }
            ],
            pitfalls: [
              'Quên cờ `\'g\'` trong `REGEXP_REPLACE`: PostgreSQL mặc định chỉ thay thế LẦN XUẤT HIỆN ĐẦU TIÊN nếu không truyền `\'g\'`!',
              '`ILIKE` mặc định không ăn được B-Tree index chuẩn -> muốn nhanh hãy tạo Expression Index trên `LOWER(email)` rồi tìm bằng `WHERE LOWER(email) LIKE ...`, hoặc dùng PG `pg_trgm` GIN index.'
            ],
            tips: [
              'Kiểm tra nhanh dữ liệu hợp lệ định dạng email/UUID: `WHERE email ~* \'^[a-z0-9._%+-]+@[a-z0-9.-]+\\.[a-z]{2,}$\'`.'
            ],
            practice: {
              title: 'Đếm số lượng user theo Domain Email sau khi làm sạch',
              prompt: 'Chuẩn hóa email (xóa khoảng trắng hai đầu, chuyển chữ thường), tách phần domain sau dấu `@` bằng SPLIT_PART rồi đếm số user theo từng domain.',
              hint: 'GROUP BY SPLIT_PART(LOWER(TRIM(email)), \'@\', 2).',
              sql: `SELECT SPLIT_PART(LOWER(TRIM(email)), '@', 2) AS domain,\n  COUNT(*) AS so_user\nFROM de_users\nGROUP BY 1\nORDER BY so_user DESC, domain;`
            }
          }
        ]
      },
      {
        id: 'pg-modern',
        name: 'Dạng 6 · Kiểu Hiện đại: JSONB, ARRAY & NUMERIC',
        summary: 'Làm chủ dữ liệu bán cấu trúc (Semi-structured) từ Event/Webhook bằng JSONB, UNNEST mảng và tránh sai số tiền tệ.',
        lessons: [
          {
            id: 'pg-jsonb',
            title: 'JSON vs JSONB & Bóc tách Event Payload (->, ->>, @>, jsonb_array_elements)',
            lvl: 'Data Engineer',
            sample: 'de_lab',
            when: 'Dữ liệu từ Kafka, Segment, Firebase, Webhook API đổ vào PostgreSQL thường nằm trong 1 cột `payload_json JSONB`. Bạn cần bóc tách trường con, lọc theo key, hoặc bung mảng JSON thành nhiều dòng.',
            explain: [
              'Luôn chọn **`JSONB`** thay vì `JSON`: `JSON` lưu nguyên chuỗi text thô (chậm khi đọc lại mỗi lần parse), còn `JSONB` lưu dạng nhị phân đã phân tích sẵn -> hỗ trợ đánh Index `GIN`, tìm chứa trong `@>`, và kiểm tra tồn tại key `?` nhanh gấp trăm lần!',
              'Phân biệt sống còn `->` và `->>`: **`->`** trả về kiểu JSONB (vẫn có dấu ngoặc kép quanh chuỗi, không so sánh chuỗi bình thường được); còn **`->>`** (2 dấu mũi tên) trả về **`TEXT`** thuần để so sánh `= \'google\'` hoặc ép sang số `(payload->>\'price\')::numeric`!'
            ],
            syntax: "payload_json->>'utm_source' AS utm          -- lấy TEXT\n(payload_json->>'price')::numeric AS price -- lấy rồi ép số\npayload_json#>>'{user,addr,city}'         -- đào sâu nhiều lớp\nWHERE payload_json @> '{\"device\":\"mobile\"}' -- lọc siêu nhanh dùng GIN Index!",
            parts: [
              ["col->'k'", 'Lấy nhánh con dưới dạng JSONB (dùng để chọc tiếp tầng sau: `col->\'a\'->\'b\'`).'],
              ["col->>'k'", 'Lấy giá trị cuối dưới dạng TEXT (dùng cho SELECT hiển thị, WHERE =, ::numeric).'],
              ["col#>>'{a,b}'", 'Rút gọn đường dẫn sâu nhiều lớp trực tiếp ra TEXT.'],
              ["col @> '{\"k\":1}'", 'Toán tử "chứa": kiểm tra JSON bên trái có chứa cặp JSON bên phải không — tận dụng được GIN Index!'],
              ['jsonb_array_elements(arr)', 'Bung 1 mảng JSON `[a, b, c]` thành 3 dòng độc lập (thường kết hợp CROSS JOIN LATERAL).']
            ],
            table: {
              headers: ['Toán tử', 'Kiểu trả về', 'Ví dụ & Ghi chú'],
              rows: [
                ["payload->'utm'", 'JSONB', '"google" (còn dấu nháy, dùng nối tiếp nhánh con)'],
                ["payload->>'utm'", 'TEXT', 'google (dùng so sánh = \'google\' hoặc ::int)'],
                ["payload @> '{\"retry\":true}'", 'BOOLEAN', 'True nếu chứa đúng cặp key-value -> ăn GIN Index!'],
                ["payload ? 'retry'", 'BOOLEAN', 'True nếu key \'retry\' có tồn tại trong object']
              ]
            },
            examples: [
              {
                title: 'Bóc tách JSONB từ bảng de_events & lọc bằng @>',
                desc: 'Rút trích utm_source, device, price (ép numeric) và lọc nhanh các event mobile hoặc có retry.',
                sql: `SELECT event_id, event_name,\n  payload_json->>'utm_source' AS utm_source,\n  payload_json->>'device' AS device,\n  (payload_json->>'price')::numeric AS price,\n  COALESCE((payload_json->>'retry')::boolean, FALSE) AS is_retry\nFROM de_events\nWHERE payload_json @> '{"device":"desktop"}'\nORDER BY event_id;`
              }
            ],
            pitfalls: [
              'Viết `WHERE payload_json->>\'device\' = \'mobile\'` trên bảng tỷ dòng có GIN Index -> PG không dùng được GIN index mặc định! Thay bằng `WHERE payload_json @> \'{"device":"mobile"}\'` mới tận dụng được GIN index.',
              'Quên ép kiểu khi tính tổng: `SUM(payload_json->>\'price\')` lỗi vì TEXT không SUM được -> phải viết `SUM((payload_json->>\'price\')::numeric)`.'
            ],
            tips: [
              'Nếu 1 JSON chứa mảng sản phẩm `items: [{id:1, qty:2}, {id:3, qty:1}]`, dùng `CROSS JOIN LATERAL jsonb_to_recordset(payload->\'items\') AS x(id int, qty int)` để biến thẳng JSON array thành cột SQL siêu đẹp!'
            ],
            practice: {
              title: 'Thống kê số lượng Event & tỷ lệ purchase theo Nguồn UTM trong JSONB',
              prompt: 'Từ bảng de_events, trích xuất `utm_source` bằng toán tử `->>`, đếm tổng số event và số event có event_name = \'purchase\' (FILTER) theo từng nguồn UTM.',
              hint: 'GROUP BY payload_json->>\'utm_source\', dùng COUNT(*) FILTER (WHERE event_name = \'purchase\').',
              sql: `SELECT payload_json->>'utm_source' AS utm_source,\n  COUNT(*) AS tong_events,\n  COUNT(*) FILTER (WHERE event_name = 'purchase') AS so_purchase\nFROM de_events\nGROUP BY 1\nORDER BY tong_events DESC;`
            }
          },
          {
            id: 'pg-array',
            title: 'Mảng (ARRAY) & Tách mảng bằng UNNEST WITH ORDINALITY',
            lvl: 'Trung cấp',
            when: 'PostgreSQL cho phép lưu mảng `TEXT[]`, `INT[]` ngay trong 1 ô. Cần biết cách lọc `= ANY(arr)`, kiểm tra trùng tập `@>` / `&&`, và bung mảng thành dòng kèm số thứ tự.',
            explain: [
              '`UNNEST(arr)` bung N phần tử trong mảng thành N dòng. Nếu cần giữ VỊ TRÍ thứ tự ban đầu trong mảng (phần tử thứ 1, thứ 2...), dùng **`UNNEST(arr) WITH ORDINALITY AS t(val, pos)`** — cực hay dùng khi xử lý thứ tự trang/thứ tự tác giả!',
              'Lưu ý bẫy toán tử `IN` vs `ANY`: trong PG, `WHERE id = ANY(ARRAY[1,2,3])` hoạt động trên kiểu mảng (rất tiện khi truyền mảng tham số từ Python/Node!), còn `IN (1,2,3)` chỉ nhận danh sách giá trị rời.'
            ],
            syntax: "SELECT item, pos FROM UNNEST(ARRAY['Python','SQL','Airflow']) WITH ORDINALITY AS t(item, pos);\nWHERE tags @> ARRAY['de']        -- chứa tất cả\nWHERE tags && ARRAY['pg','duckdb'] -- giao nhau >= 1 phần tử\nWHERE id = ANY(ARRAY[1, 3, 5])    -- khớp ít nhất 1 giá trị trong mảng",
            parts: [
              ['UNNEST(...) WITH ORDINALITY', 'Tách mảng thành từng dòng kèm cột vị trí `pos` bắt đầu từ 1.'],
              ['@> (chứa hết) vs && (giao nhau)', 'Cặp toán tử mảng cực nhanh và tận dụng được GIN Index!'],
              ['STRING_TO_ARRAY(str, sep)', 'Tách chuỗi "a,b,c" thẳng thành mảng rồi UNNEST luôn thành nhiều dòng!']
            ],
            examples: [
              {
                title: 'Tách chuỗi CSV trong cột thành nhiều dòng có đánh số thứ tự',
                desc: 'Dùng STRING_TO_ARRAY kết hợp UNNEST WITH ORDINALITY (chạy độc lập).',
                sql: `WITH raw_skills AS (\n  SELECT 'An' AS ung_vien, 'SQL,PostgreSQL,DuckDB,dbt' AS skills\n  UNION ALL\n  SELECT 'Chi', 'Python,Spark,Airflow'\n)\nSELECT r.ung_vien, u.skill, u.thu_tu\nFROM raw_skills r\nCROSS JOIN LATERAL UNNEST(STRING_TO_ARRAY(r.skills, ',')) WITH ORDINALITY AS u(skill, thu_tu);`
              }
            ],
            pitfalls: [
              'Đừng viết `WHERE id IN (ARRAY[1, 2])` -> PG báo lỗi so sánh scalar với array! Phải là `WHERE id = ANY(ARRAY[1, 2])`.'
            ],
            tips: [
              'Hàm `ARRAY_LENGTH(arr, 1)` trả về NULL nếu mảng rỗng `{}` -> dùng `COALESCE(ARRAY_LENGTH(arr, 1), 0)` hoặc `CARDINALITY(arr)` (trả về 0 chuẩn cho mảng rỗng!).'
            ],
            practice: {
              title: 'Lọc User bằng mảng ANY & UNNEST',
              prompt: 'Chọn các đơn hàng có product_cat thuộc mảng `ARRAY[\'Cloud\', \'AI API\']` bằng toán tử `= ANY(...)`, kèm cột độ dài mảng dùng `CARDINALITY`.',
              hint: 'WHERE o.product_cat = ANY(ARRAY[\'Cloud\', \'AI API\']).',
              sql: `SELECT order_id, user_id, product_cat, amount\nFROM de_orders\nWHERE status = 'COMPLETED' AND is_test = 0\n  AND product_cat = ANY(ARRAY['Cloud', 'AI API'])\nORDER BY amount DESC;`
            }
          },
          {
            id: 'pg-types-cast',
            title: 'Ép kiểu (:: / CAST), NUMERIC tiền tệ & Chia nguyên trong PostgreSQL',
            lvl: 'Cơ bản',
            sample: 'de_lab',
            when: 'Tránh 2 lỗi tai hại nhất khi tính KPI tài chính/phần trăm trên PostgreSQL: chia 2 số nguyên ra 0 và sai số làm tròn của FLOAT.',
            explain: [
              '**Lỗi chia nguyên:** Trong PostgreSQL (khác MySQL!), `5 / 2` trả về **`2`** (cắt bỏ phần thập phân!), và `3 / 10 * 100` trả về **`0`**! Muốn tính tỷ lệ chính xác bắt buộc phải ép ít nhất 1 vế thành số thực: `3 * 100.0 / 10` hoặc `3::numeric / 10`!',
              '**Tiền tệ cấm dùng FLOAT / DOUBLE PRECISION:** Số dấu phẩy động nhị phân làm `0.1 + 0.2 = 0.30000000000000004` -> sổ kế toán bị lệch từng xu! Mọi cột tiền bạc, tỷ giá, giá trị tài chính BẮT BUỘC phải khai báo **`NUMERIC(18, 2)`** (hoặc `DECIMAL`).'
            ],
            syntax: "col::numeric / NULLIF(total, 0)\nCAST(created_at AS DATE)\nROUND((a::numeric / NULLIF(b, 0)) * 100, 2) -- ROUND 2 tham số chỉ chạy trên NUMERIC, không chạy trên DOUBLE PRECISION!",
            parts: [
              ['giá_trị::kiểu', 'Toán tử ép kiểu viết gọn đặc sản PG (ví dụ `\'2026-03-01\'::date`, `123::text`).'],
              ['CAST(x AS type)', 'Chuẩn ANSI SQL nếu cần tương thích Spark/BigQuery/SQLite.'],
              ['ROUND(numeric, 2)', 'Lưu ý PG: ROUND(x, 2) CHỈ nhận NUMERIC! Nếu x là DOUBLE PRECISION/REAL sẽ báo lỗi "function round(double precision, integer) does not exist" -> phải ép `x::numeric` trước!']
            ],
            examples: [
              {
                title: 'Minh họa chia nguyên vs ::numeric và ROUND chuẩn xác trên PostgreSQL',
                desc: 'Chú ý cách ROUND(..., 2) yêu cầu NUMERIC trong PG.',
                sql: `SELECT\n  5 / 2 AS chia_nguyen_pg_bi_mat_le,\n  5 / 2.0 AS chia_dung_numeric,\n  ROUND(5::numeric / 3, 2) AS lam_tron_numeric_chuan,\n  ROUND((COUNT(*) FILTER (WHERE status='COMPLETED')::numeric * 100 / COUNT(*)), 1) AS ty_le_hoan_thanh\nFROM de_orders WHERE is_test = 0;`
              }
            ],
            pitfalls: [
              '`ROUND(AVG(gpa), 2)` sẽ BÁO LỖI nếu cột `gpa` là `REAL` hoặc `DOUBLE PRECISION` trong PostgreSQL! Cách sửa chuẩn: `ROUND(AVG(gpa)::numeric, 2)`!',
              'Lưu ID/SĐT số 0 đầu (như `0901234567`) bằng `INT` sẽ làm rớt số `0` ở đầu -> luôn dùng `TEXT` hoặc `VARCHAR`.'
            ],
            tips: [
              'Luôn ghi nhớ: trong PG, viết `1.0 * tu_so / NULLIF(mau_so, 0)` hoặc `tu_so::numeric / NULLIF(mau_so, 0)` để tính tỷ lệ.'
            ],
            practice: {
              title: 'Tính giá trị đơn trung bình (AOV) làm tròn 2 chữ số trên PG',
              prompt: 'Từ de_orders (COMPLETED, is_test = 0), tính số đơn, tổng tiền và AOV = SUM(amount)::numeric / COUNT(*) được làm tròn 2 chữ số cho từng channel.',
              hint: 'Nhớ ép ::numeric trước khi truyền vào ROUND(..., 2) để chạy mượt cả trên bảng REAL/DOUBLE.',
              sql: `SELECT channel, COUNT(*) AS so_don,\n  SUM(amount)::numeric(12,2) AS tong_tien,\n  ROUND(AVG(amount)::numeric, 2) AS aov\nFROM de_orders\nWHERE status = 'COMPLETED' AND is_test = 0\nGROUP BY channel\nORDER BY aov DESC;`
            }
          }
        ]
      },
      {
        id: 'pg-etl',
        name: 'Dạng 7 · Thiết kế Bảng, Pipeline ETL & SCD Type 2',
        summary: 'Kiến thức thực chiến đi làm Data Engineer: DDL chuẩn Production, UPSERT Idempotent, MERGE đồng bộ CDC, SCD Type 2 & Transaction.',
        lessons: [
          {
            id: 'pg-ddl-prod',
            title: 'Thiết kế Bảng Production: IDENTITY vs SERIAL, GENERATED & UNIQUE NULLS NOT DISTINCT',
            lvl: 'Data Engineer',
            when: 'Khi tạo bảng mới cho Data Warehouse / OLTP trên PostgreSQL 15+ đảm bảo chuẩn hiện đại, không thừa rác sequence và có cột tự động tính toán.',
            explain: [
              'Trước đây dùng `SERIAL PRIMARY KEY`, nhưng từ PG 10+ PostgreSQL khuyên dùng **`INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY`** vì tuân chuẩn SQL và quản lý quyền sở hữu sequence chặt chẽ hơn.',
              '`GENERATED ALWAYS AS (expr) STORED`: cột tự động tính toán và lưu cứng xuống đĩa (vd: `total_price = qty * unit_price` hoặc `email_clean = LOWER(TRIM(email))`) để đánh Index trực tiếp cực nhanh!',
              'Bẫy cũ cực khét: trong PG chuẩn, `UNIQUE(col)` coi 2 giá trị `NULL` là KHÁC NHAU (nên cho phép chèn 100 dòng cùng NULL!). Từ **PostgreSQL 15+**, thêm `UNIQUE NULLS NOT DISTINCT (col)` để chặn chỉ cho tối đa 1 dòng NULL!'
            ],
            syntax: "CREATE TABLE prod_orders (\n  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,\n  email TEXT NOT NULL,\n  email_norm TEXT GENERATED ALWAYS AS (LOWER(TRIM(email))) STORED,\n  qty INT CHECK (qty > 0),\n  unit_price NUMERIC(14,2) NOT NULL,\n  line_total NUMERIC(16,2) GENERATED ALWAYS AS (qty * unit_price) STORED,\n  external_ref TEXT UNIQUE NULLS NOT DISTINCT\n);",
            parts: [
              ['GENERATED ALWAYS AS IDENTITY', 'Chuẩn mới thay SERIAL; có thể dùng BIGINT để không bao giờ tràn số 2 tỷ!'],
              ['GENERATED ALWAYS AS (...) STORED', 'Cột tính toán tự động cập nhật khi INSERT/UPDATE mà không cần viết Trigger.'],
              ['UNIQUE NULLS NOT DISTINCT', 'Tính năng mới từ PG 15 chống chèn nhiều bản ghi NULL trùng nhau.']
            ],
            examples: [
              {
                title: 'Tạo & test bảng Production với GENERATED STORED column',
                desc: 'Tạo bảng tạm có cột tự tính email_norm và total_amt, chèn thử dữ liệu.',
                setup: `CREATE TEMP TABLE demo_prod_orders (\n  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,\n  raw_email TEXT NOT NULL,\n  clean_email TEXT GENERATED ALWAYS AS (LOWER(TRIM(raw_email))) STORED,\n  qty INT CHECK (qty > 0),\n  price NUMERIC(12,2) NOT NULL,\n  total_amt NUMERIC(14,2) GENERATED ALWAYS AS (qty * price) STORED\n);\nINSERT INTO demo_prod_orders (raw_email, qty, price) VALUES ('  AN@CORP.VN ', 3, 250.50), ('BINH@CORP.VN', 2, 199.00);`,
                sql: `SELECT * FROM demo_prod_orders;`
              }
            ],
            pitfalls: [
              'Dùng `INT` (tối đa ~2.14 tỷ) cho bảng Event/Log lớn -> chạy vài năm bị lỗi tràn khóa chính (`integer out of range`) cực khó sửa! Luôn dùng **`BIGINT`** cho bảng Fact/Log lớn.'
            ],
            tips: [
              'Sắp xếp các cột kiểu fixed-width kích thước lớn (`BIGINT`, `TIMESTAMPTZ`, `UUID`) trước `INT`/`BOOLEAN` rồi tới `TEXT`/`JSONB` có thể giảm 10-20% dung lượng bảng nhờ tối ưu memory alignment trong PG!'
            ],
            practice: {
              title: 'Thực hành thiết kế bảng Fact với CHECK & GENERATED column',
              prompt: 'Tạo 1 TEMP TABLE `fact_sales_test` có `id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY`, `qty INT CHECK (qty > 0)`, `price NUMERIC(10,2)`, cột tự động `revenue = qty * price`, và chèn 2 dòng để SELECT kiểm tra.',
              hint: 'Dùng GENERATED ALWAYS AS (qty * price) STORED.',
              sql: `CREATE TEMP TABLE fact_sales_test (\n  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,\n  item TEXT NOT NULL,\n  qty INT CHECK (qty > 0),\n  price NUMERIC(10,2) NOT NULL,\n  revenue NUMERIC(12,2) GENERATED ALWAYS AS (qty * price) STORED\n);\nINSERT INTO fact_sales_test (item, qty, price) VALUES ('NVMe 2TB', 2, 3200), ('RAM 64GB', 1, 4500) RETURNING *;`
            }
          },
          {
            id: 'pg-upsert',
            title: 'UPSERT & Idempotent Pipeline (INSERT ... ON CONFLICT DO UPDATE)',
            lvl: 'Data Engineer',
            sample: 'de_lab',
            when: 'Xây dựng mọi Airflow / Dagster / ETL task tải dữ liệu vào PostgreSQL: dù job lỗi rồi retry chạy lại 10 lần cùng 1 ngày vẫn KHÔNG BAO GIỜ tạo dữ liệu trùng hay làm sai tổng!',
            explain: [
              '**Idempotency (Tính lũy đẳng)** là nguyên tắc số 1 của Data Pipeline: *Chạy job lại nhiều lần trên cùng input phải cho ra ĐÚNG 1 trạng thái database như chạy 1 lần!*',
              'Cú pháp `INSERT INTO target ... ON CONFLICT (pk_hoac_unique) DO UPDATE SET col = EXCLUDED.col` dùng từ khóa đặc biệt **`EXCLUDED`** đại diện cho dòng dữ liệu mới suýt bị chèn vào nhưng đụng độ khóa.',
              'Mẹo DE tối thượng: thêm `WHERE target.updated_at < EXCLUDED.updated_at` ngay sau `DO UPDATE SET ...` để: 1) Chống dữ liệu đến trễ (late-arriving older event) ghi đè mất dữ liệu mới hơn, và 2) Bỏ qua không ghi lại disk nếu dữ liệu không có gì thay đổi (giảm bloat MVCC!).'
            ],
            syntax: "INSERT INTO tgt (id, name, val, updated_at)\nSELECT id, name, val, updated_at FROM staging\nON CONFLICT (id) DO UPDATE SET\n  name = EXCLUDED.name,\n  val  = EXCLUDED.val,\n  updated_at = EXCLUDED.updated_at\nWHERE tgt.updated_at < EXCLUDED.updated_at\nRETURNING id, (xmax = 0) AS is_inserted;",
            parts: [
              ['ON CONFLICT (col)', 'Cột đích bắt buộc phải có PRIMARY KEY hoặc UNIQUE CONSTRAINT/INDEX!'],
              ['EXCLUDED.col', 'Chứa giá trị của dòng MỚI đang cố gắng INSERT vào.'],
              ['WHERE tgt.col IS DISTINCT FROM EXCLUDED.col', 'Chỉ UPDATE thật sự nếu giá trị thực tế bị thay đổi -> tránh tạo dead tuples bloat!'],
              ['ON CONFLICT DO NOTHING', 'Bỏ qua lặng lẽ nếu trùng khóa (append-only deduplication).']
            ],
            examples: [
              {
                title: 'Nạp bảng Dimension bằng UPSERT + Kiểm tra dòng nào mới INSERT vs UPDATE',
                desc: 'Dùng biểu thức `(xmax = 0)` kết hợp `RETURNING` để theo dõi số dòng thêm mới vs cập nhật trong ETL!',
                setup: `CREATE TEMP TABLE dim_prod_demo (sku TEXT PRIMARY KEY, ten TEXT, gia NUMERIC(10,2), updated_at TIMESTAMP);\nINSERT INTO dim_prod_demo VALUES ('P1','Chuột v1', 500, '2026-03-01 10:00');`,
                sql: `INSERT INTO dim_prod_demo (sku, ten, gia, updated_at) VALUES\n  ('P1', 'Chuột v2 Pro', 650, '2026-03-05 12:00'), -- mới hơn -> UPDATE\n  ('P2', 'Bàn phím cơ', 1500, '2026-03-05 12:00') -- chưa có -> INSERT\nON CONFLICT (sku) DO UPDATE SET\n  ten = EXCLUDED.ten,\n  gia = EXCLUDED.gia,\n  updated_at = EXCLUDED.updated_at\nWHERE dim_prod_demo.updated_at < EXCLUDED.updated_at\nRETURNING sku, ten, (xmax = 0) AS moi_chen;`
              }
            ],
            pitfalls: [
              'Đừng bao giờ viết 1 batch chứa 2 dòng CÓ CÙNG 1 KHÓA `id` trong cùng 1 câu `INSERT ... ON CONFLICT`: PostgreSQL sẽ báo lỗi `"ON CONFLICT DO UPDATE command cannot affect row a second time"`! Hãy khử trùng Staging bằng `DISTINCT ON` trước khi UPSERT vào Target!',
              'Quên tạo UNIQUE index trên cột xung đột -> lỗi `"there is no unique or exclusion constraint matching the ON CONFLICT specification"`.'
            ],
            tips: [
              'Chuẩn vàng khi load Incremental Partition theo ngày (nếu batch không khóa phức tạp): `BEGIN; DELETE FROM fct_daily WHERE dt = \'2026-03-10\'; INSERT INTO fct_daily SELECT ...; COMMIT;` cũng đạt 100% Idempotency!'
            ],
            practice: {
              title: 'Viết luồng UPSERT an toàn có khử trùng trước (Stg -> Tgt)',
              prompt: 'Tạo bảng đích `tgt_kpi (ngay DATE PRIMARY KEY, doanh_thu NUMERIC)` đã có dòng `(\'2026-03-01\', 1000)`. Hãy viết CTE khử trùng batch staging sau rồi UPSERT vào `tgt_kpi`: `(\'2026-03-01\', 1650)`, `(\'2026-03-02\', 800)`.',
              hint: 'INSERT INTO tgt_kpi ... ON CONFLICT (ngay) DO UPDATE SET doanh_thu = EXCLUDED.doanh_thu RETURNING *.',
              sql: `CREATE TEMP TABLE IF NOT EXISTS tgt_kpi (ngay DATE PRIMARY KEY, doanh_thu NUMERIC);\nTRUNCATE tgt_kpi;\nINSERT INTO tgt_kpi VALUES ('2026-03-01', 1000);\nINSERT INTO tgt_kpi (ngay, doanh_thu)\nVALUES ('2026-03-01', 1650), ('2026-03-02', 800)\nON CONFLICT (ngay) DO UPDATE SET doanh_thu = EXCLUDED.doanh_thu\nRETURNING *;`
            }
          },
          {
            id: 'pg-merge-cdc',
            title: 'MERGE (PG 15+), UPDATE ... FROM & DELETE ... USING (Đồng bộ CDC)',
            lvl: 'Data Engineer',
            when: 'Đồng bộ luồng Change Data Capture (CDC từ Debezium/DMS) mang theo đủ 3 cờ thao tác: Insert (`I`), Update (`U`), Delete (`D`) từ bảng Staging vào Target chỉ trong 1 câu SQL!',
            explain: [
              'Từ PostgreSQL 15+, lệnh **`MERGE INTO`** chuẩn ANSI SQL cuối cùng đã có mặt! Khác với `ON CONFLICT` chỉ làm được INSERT/UPDATE, `MERGE` cho phép xóa luôn (`WHEN MATCHED AND s.op = \'D\' THEN DELETE`) trong cùng một lệnh nguyên tử!',
              'Với cập nhật hàng loạt truyền thống giữa 2 bảng (ví dụ cập nhật giá sản phẩm từ bảng giá mới), PG không dùng `UPDATE a JOIN b` kiểu MySQL mà dùng cú pháp **`UPDATE target t SET col = s.col FROM source s WHERE t.id = s.id`**!'
            ],
            syntax: "-- Đồng bộ CDC trọn gói bằng MERGE (PG 15+):\nMERGE INTO target t\nUSING staging s ON t.id = s.id\nWHEN MATCHED AND s.op = 'D' THEN DELETE\nWHEN MATCHED THEN UPDATE SET val = s.val, updated_at = s.ts\nWHEN NOT MATCHED AND s.op <> 'D' THEN INSERT (id, val, updated_at) VALUES (s.id, s.val, s.ts);",
            parts: [
              ['MERGE INTO t USING s ON ...', 'Xử lý cả Insert, Update và Delete từ bảng nguồn trong 1 lượt quét.'],
              ['UPDATE t SET ... FROM s WHERE ...', 'Cập nhật cột bảng t dựa theo dữ liệu ghép từ bảng s.'],
              ['DELETE FROM t USING s WHERE ...', 'Xóa bản ghi bảng t có khớp điều kiện với bảng s (thay cho subquery IN chậm).']
            ],
            examples: [
              {
                title: 'Mô phỏng đồng bộ luồng CDC (Insert + Update + Delete) với MERGE PG 15+',
                desc: 'Bảng staging mang theo 3 thao tác I/U/D tác động đồng thời lên bảng target.',
                setup: `CREATE TEMP TABLE cdc_tgt (id INT PRIMARY KEY, tier TEXT, amt NUMERIC);\nINSERT INTO cdc_tgt VALUES (1,'Silver',100),(2,'Gold',500),(3,'Bronze',50);\nCREATE TEMP TABLE cdc_stg (id INT, tier TEXT, amt NUMERIC, op TEXT);\nINSERT INTO cdc_stg VALUES (1,'Gold',300,'U'), (3,NULL,0,'D'), (4,'VIP',900,'I');`,
                sql: `MERGE INTO cdc_tgt t\nUSING cdc_stg s ON t.id = s.id\nWHEN MATCHED AND s.op = 'D' THEN DELETE\nWHEN MATCHED THEN UPDATE SET tier = s.tier, amt = s.amt\nWHEN NOT MATCHED AND s.op <> 'D' THEN INSERT (id, tier, amt) VALUES (s.id, s.tier, s.amt);\nSELECT * FROM cdc_tgt ORDER BY id;`
              }
            ],
            pitfalls: [
              'Cũng như UPSERT, bảng nguồn `staging` trong `MERGE` không được chứa 2 dòng trùng khóa khớp cùng 1 dòng `target` -> cần lọc lấy event CDC mới nhất theo `lsn`/`ts` trước.'
            ],
            tips: [
              'PG 17 còn bổ sung `RETURNING merge_action(), t.*` giúp audit pipeline CDC biết chính xác số dòng INSERTED / UPDATED / DELETED!'
            ],
            practice: {
              title: 'Cập nhật hàng loạt với UPDATE ... FROM',
              prompt: 'Tạo 2 TEMP TABLE `sp_gia (id INT PRIMARY KEY, gia INT)` (chứa `(1,100),(2,200)`) và `sp_tang (id INT, gia_moi INT)` (chứa `(2,260)`). Viết `UPDATE ... FROM` cập nhật giá mới cho sp 2 và `RETURNING *`.',
              hint: 'UPDATE sp_gia t SET gia = s.gia_moi FROM sp_tang s WHERE t.id = s.id RETURNING t.*;',
              sql: `CREATE TEMP TABLE IF NOT EXISTS sp_gia (id INT PRIMARY KEY, gia INT);\nTRUNCATE sp_gia;\nINSERT INTO sp_gia VALUES (1, 100), (2, 200);\nWITH sp_tang(id, gia_moi) AS (VALUES (2, 260))\nUPDATE sp_gia t SET gia = s.gia_moi\nFROM sp_tang s\nWHERE t.id = s.id\nRETURNING t.*;`
            }
          },
          {
            id: 'pg-scd2',
            title: 'SCD Type 2 (Slowly Changing Dimension) & Point-in-Time Join',
            lvl: 'Data Engineer',
            sample: 'de_lab',
            when: 'Xây dựng Data Warehouse chuẩn Kimball: ví dụ khách hàng An tháng 11 là Silver, tháng 2 lên Gold, tháng 3 lên Platinum. Hỏi: lúc đặt đơn ngày 01/03, An đang ở hạng gì để tính đúng chiết khấu lịch sử?',
            explain: [
              'Nếu dùng bảng `de_users` bình thường (SCD Type 1 — ghi đè mất dấu cũ), khi nhìn lại đơn hàng hồi tháng 11 thì thấy An là Platinum -> sai lệch hoàn toàn báo cáo lịch sử!',
              'Bảng `de_dim_customer_scd` (SCD Type 2) lưu mỗi phiên bản trạng thái thành 1 dòng với `valid_from`, `valid_to`, và `is_current`:',
              '- Muốn xem trạng thái HIỆN TẠI: `WHERE is_current = 1`.',
              '- Muốn biết chính xác trạng thái TẠI NGÀY ĐẶT ĐƠN (Point-in-time AS-OF Join): `JOIN de_dim_customer_scd d ON d.user_id = o.user_id AND o.order_date BETWEEN d.valid_from AND d.valid_to` (hoặc chuẩn nửa mở `o.order_date >= d.valid_from AND o.order_date < d.valid_to` nếu `valid_to` trùng ngày mở bản ghi mới!).'
            ],
            syntax: "SELECT o.order_id, o.order_date, o.amount, d.tier AS hang_tai_thoi_diem_mua\nFROM de_orders o\nJOIN de_dim_customer_scd d\n  ON d.user_id = o.user_id\n AND o.order_date BETWEEN d.valid_from AND d.valid_to;",
            parts: [
              ['is_current = 1', 'Bộ lọc nhanh lấy phiên bản đang có hiệu lực hiện tại.'],
              ['valid_from .. valid_to', 'Khoảng thời gian hiệu lực của phiên bản; bản ghi hiện tại đặt valid_to = \'9999-12-31\' (hoặc NULL).'],
              ['LEAD(valid_from) - 1', 'Mẹo tự dựng SCD Type 2 từ bảng Snapshot lịch sử mỗi ngày bằng Window Function!']
            ],
            examples: [
              {
                title: 'Point-in-time Join: Đối chiếu hạng khách hàng ĐÚNG NGÀY đặt từng đơn hàng',
                desc: 'User 1 mua ngày 01/03 (hạng Gold) nhưng mua ngày 05/03 đã lên hạng Platinum!',
                sql: `SELECT o.order_id, u.full_name, o.order_date, o.amount,\n  d.tier AS hang_luc_dat_don,\n  curr.tier AS hang_hien_tai\nFROM de_orders o\nJOIN de_users u ON u.user_id = o.user_id\nJOIN de_dim_customer_scd d\n  ON d.user_id = o.user_id\n AND o.order_date BETWEEN d.valid_from AND d.valid_to\nJOIN de_dim_customer_scd curr\n  ON curr.user_id = o.user_id AND curr.is_current = 1\nWHERE o.status = 'COMPLETED' AND o.is_test = 0\nORDER BY o.order_id;`
              }
            ],
            pitfalls: [
              'Nếu `valid_to` của dòng cũ TRÙNG CHÍNH XÁC với `valid_from` của dòng mới (vd cũ kết thúc 2026-03-04, mới bắt đầu 2026-03-04) mà lại dùng `BETWEEN` -> đơn ngày 04/03 sẽ khớp CẢ 2 DÒNG gây nhân đôi doanh thu! Phải dùng `[valid_from, valid_to)` (`>= valid_from AND < valid_to`) hoặc trừ bớt 1 ngày cho `valid_to`.'
            ],
            tips: [
              'Trong PostgreSQL, bạn có thể tạo cột `valid_period DATERANGE` kèm ràng buộc `EXCLUDE USING gist (user_id WITH =, valid_period WITH &&)` để DB tự bảo vệ KHÔNG BAO GIỜ bị chồng chéo ngày trong bảng SCD2!'
            ],
            practice: {
              title: 'Tính tổng doanh thu theo đúng Hạng khách hàng lịch sử (Historical Tier)',
              prompt: 'Thống kê tổng số đơn và tổng doanh thu COMPLETED (is_test = 0) phân theo `d.tier` TẠI THỜI ĐIỂM ĐẶT ĐƠN (Point-in-time join giữa de_orders và de_dim_customer_scd).',
              hint: 'Dùng LEFT JOIN de_dim_customer_scd d ON d.user_id = o.user_id AND o.order_date BETWEEN d.valid_from AND d.valid_to (có User 5 chưa có trong bảng SCD -> dùng COALESCE(d.tier, \'Chưa xếp hạng\')).',
              sql: `SELECT COALESCE(d.tier, 'Chưa xếp hạng') AS hang_luc_mua,\n  COUNT(*) AS so_don,\n  SUM(o.amount) AS doanh_thu\nFROM de_orders o\nLEFT JOIN de_dim_customer_scd d\n  ON d.user_id = o.user_id\n AND o.order_date BETWEEN d.valid_from AND d.valid_to\nWHERE o.status = 'COMPLETED' AND o.is_test = 0\nGROUP BY 1\nORDER BY doanh_thu DESC;`
            }
          },
          {
            id: 'pg-tx-mvcc',
            title: 'Transaction, SAVEPOINT, MVCC & Bảo vệ Production khi chạy Migration',
            lvl: 'Data Engineer',
            when: 'Mỗi khi chạy script sửa dữ liệu, hoán đổi bảng staging sang prod, hoặc ALTER TABLE trên hệ thống đang có traffic người dùng.',
            explain: [
              'PostgreSQL dùng **MVCC (Multi-Version Concurrency Control)**: người đọc KHÔNG khóa người ghi và ngược lại ("Readers don\'t block writers, writers don\'t block readers").',
              'Cơ chế **UPDATE/DELETE trong PG** thực chất không sửa đè lên chỗ cũ mà đánh dấu dòng cũ là "chết" (dead tuple) và tạo phiên bản mới -> nếu cập nhật hàng triệu dòng cần chạy `VACUUM ANALYZE`.',
              'Khi chạy Migration trên DB thật, lệnh `ALTER TABLE` đòi khóa `ACCESS EXCLUSIVE` -> nếu trước nó có 1 câu SELECT chậm đang chạy 5 phút, lệnh `ALTER TABLE` sẽ đứng đợi và CHẶN TẤT CẢ SELECT/INSERT MỚI phía sau làm sập web! Quy tắc sống còn của DE/DBA: luôn đặt **`SET lock_timeout = \'3s\'`** trước mọi lệnh ALTER/DDL!'
            ],
            syntax: "BEGIN;\n  SET LOCAL lock_timeout = '3s';\n  SET LOCAL statement_timeout = '30s';\n  INSERT INTO ...;\n  SAVEPOINT sp1;\n    -- bước thử rủi ro -> ROLLBACK TO SAVEPOINT sp1 nếu lỗi\nCOMMIT;",
            parts: [
              ['BEGIN ... COMMIT / ROLLBACK', 'Mọi thay đổi được gom thành 1 giao dịch nguyên tử; trong PG ngay cả DDL (CREATE/ALTER/DROP TABLE) cũng rollback được!'],
              ['SAVEPOINT', 'Đặt điểm lưu giữa transaction để rollback cục bộ một phần lỗi mà không hủy toàn bộ batch trước đó.'],
              ['SET LOCAL lock_timeout', 'Tự hủy lệnh migration sau 3 giây chờ khóa thay vì làm kẹt hàng chờ gây nghẽn toàn database!']
            ],
            examples: [
              {
                title: 'Thực hành Transaction & SAVEPOINT hoàn nguyên cục bộ',
                desc: 'Chèn dòng hợp lệ, đánh dấu SAVEPOINT, thử bước lỗi rồi rollback về SAVEPOINT mà vẫn giữ dòng 1!',
                setup: `CREATE TEMP TABLE tx_demo (id INT PRIMARY KEY, msg TEXT);`,
                sql: `BEGIN;\n  INSERT INTO tx_demo VALUES (1, 'Bước 1 an toàn');\n  SAVEPOINT sau_buoc_1;\n  INSERT INTO tx_demo VALUES (2, 'Dữ liệu thử nghiệm nhầm');\n  ROLLBACK TO SAVEPOINT sau_buoc_1;\n  INSERT INTO tx_demo VALUES (3, 'Bước 2 chuẩn xác');\nCOMMIT;\nSELECT * FROM tx_demo ORDER BY id;`
              }
            ],
            pitfalls: [
              'Dùng `DELETE FROM big_table` (hàng chục triệu dòng) không điều kiện -> PG ghi hàng chục triệu WAL log và sinh dead tuples khổng lồ! Nếu muốn xóa SẠCH toàn bảng hãy dùng **`TRUNCATE TABLE big_table`** (nhanh tức thì).',
              'Quên `CREATE INDEX CONCURRENTLY` trên bảng production -> khóa không cho ghi dữ liệu suốt lúc tạo index!'
            ],
            tips: [
              'Mẫu Blue-Green Swap siêu mượt trong PG: nạp dữ liệu vào `tbl_new`, tạo index, `ANALYZE tbl_new`, rồi `BEGIN; SET LOCAL lock_timeout = \'2s\'; ALTER TABLE tbl RENAME TO tbl_old; ALTER TABLE tbl_new RENAME TO tbl; COMMIT;` — downtime dưới 5 milliseconds!'
            ],
            practice: {
              title: 'Chạy Atomic Swap mô phỏng Blue-Green (tạo mới -> đổi tên trong Transaction)',
              prompt: 'Tạo `TEMP TABLE bg_live (v TEXT)` chứa `(\'Cũ\')`, tạo `bg_next (v TEXT)` chứa `(\'Mới v2\')`, rồi đổi tên thay thế trong 1 Transaction và SELECT `bg_live`.',
              hint: 'BEGIN; DROP TABLE bg_live; ALTER TABLE bg_next RENAME TO bg_live; COMMIT;',
              sql: `CREATE TEMP TABLE bg_live (v TEXT); INSERT INTO bg_live VALUES ('Bản cũ');\nCREATE TEMP TABLE bg_next (v TEXT); INSERT INTO bg_next VALUES ('Bản mới v2');\nBEGIN;\n  DROP TABLE bg_live;\n  ALTER TABLE bg_next RENAME TO bg_live;\nCOMMIT;\nSELECT * FROM bg_live;`
            }
          }
        ]
      },
      {
        id: 'pg-perf',
        name: 'Dạng 8 · Hiệu năng, EXPLAIN, Index & Partition',
        summary: 'Đọc hiểu kế hoạch thực thi EXPLAIN (ANALYZE, BUFFERS), chọn đúng B-Tree / Partial / GIN / BRIN Index và Partitioning.',
        lessons: [
          {
            id: 'pg-explain',
            title: 'Đọc hiểu EXPLAIN (ANALYZE, BUFFERS): Seq Scan vs Index Scan vs Hash Join',
            lvl: 'Data Engineer',
            sample: 'de_lab',
            when: 'Mỗi khi query chạy chậm > vài trăm ms: đây là kính X-quang cho bạn biết chính xác PostgreSQL tốn thời gian ở bước nào và đọc bao nhiêu trang dữ liệu (buffers).',
            explain: [
              'Phân biệt sống còn giữa **`EXPLAIN`** (CHỈ DỰ ĐOÁN kế hoạch, không chạy thật -> sai số nếu thống kê bảng cũ) và **`EXPLAIN (ANALYZE, BUFFERS)`** (CHẠY THẬT câu lệnh, đo thời gian từng bước theo ms và đếm số page đọc từ RAM `shared hit` vs ổ đĩa `read`!).',
              'Cách đọc: **Đọc từ TRONG RA NGOÀI, từ DƯỚI LÊN TRÊN** (node thụt vào sâu nhất chạy trước!).',
              'Để ý 3 dấu hiệu cảnh báo đỏ: 1) `Seq Scan` kèm `Rows Removed by Filter: 950000` (đọc cả triệu dòng để lấy vài chục dòng -> thiếu Index!), 2) `actual rows` lệch `estimated rows` gấp 10x+ (bảng thiếu `ANALYZE tbl;`), 3) `Sort Method: external merge Disk` (tràn RAM work_mem phải sort ra ổ cứng!).'
            ],
            syntax: "EXPLAIN (ANALYZE, BUFFERS)\nSELECT * FROM de_orders WHERE user_id = 1 AND status = 'COMPLETED';",
            parts: [
              ['Seq Scan', 'Đọc tuần tự toàn bộ bảng; NHANH NHẤT với bảng nhỏ hoặc khi cần lấy > 15-20% bảng!'],
              ['Index Scan / Index Only Scan', 'Tra cây Index rồi nhặt dòng; `Index Only Scan` không cần chạm bảng chính -> nhanh tối đa!'],
              ['Hash Join / Merge Join / Nested Loop', 'Nested Loop hợp bảng nhỏ (kèm index); Hash Join hợp bảng vừa-lớn không sort; Merge Join hợp dữ liệu đã sort sẵn.'],
              ['Buffers: shared hit / read', '`hit` là lấy từ RAM cache (nhanh), `read` là đọc ổ cứng (chậm). Đây là chỉ số quan trọng nhất khi tối ưu I/O!']
            ],
            examples: [
              {
                title: 'Xem EXPLAIN ANALYZE thực tế ngay trên dữ liệu de_orders',
                desc: 'Chú ý thông số Execution Time, Buffers shared hit và node Join.',
                sql: `EXPLAIN (ANALYZE, BUFFERS)\nSELECT u.full_name, o.product_cat, o.amount\nFROM de_orders o\nJOIN de_users u ON u.user_id = o.user_id\nWHERE o.status = 'COMPLETED' AND o.is_test = 0\nORDER BY o.amount DESC;`
              }
            ],
            pitfalls: [
              'Chạy `EXPLAIN ANALYZE DELETE FROM ...` mà không bọc trong `BEGIN; ... ROLLBACK;`: NÓ CHẠY THẬT VÀ XÓA MẤT DỮ LIỆU THẬT! Luôn bọc `BEGIN; EXPLAIN ANALYZE ...; ROLLBACK;` với INSERT/UPDATE/DELETE!',
              'Nghĩ rằng `Seq Scan` lúc nào cũng xấu: với bảng dưới vài nghìn dòng, `Seq Scan` nhanh hơn `Index Scan`!'
            ],
            tips: [
              'Nếu thấy `actual rows` và `rows` ước lượng của Planner chênh lệch quá lớn, chạy ngay `ANALYZE ten_bang;` để PG cập nhật histogram thống kê phân phối dữ liệu!'
            ],
            practice: {
              title: 'Đo I/O và thời gian chạy bằng EXPLAIN (ANALYZE, BUFFERS)',
              prompt: 'Chạy `EXPLAIN (ANALYZE, BUFFERS)` cho câu truy vấn gom nhóm tổng doanh thu theo `product_cat` trong `de_orders` và quan sát xem PG chọn `HashAggregate` hay `GroupAggregate`.',
              hint: 'EXPLAIN (ANALYZE, BUFFERS) SELECT product_cat, SUM(amount) FROM de_orders GROUP BY 1;',
              sql: `EXPLAIN (ANALYZE, BUFFERS)\nSELECT product_cat, COUNT(*), SUM(amount)\nFROM de_orders\nWHERE is_test = 0\nGROUP BY product_cat;`
            }
          },
          {
            id: 'pg-indexes',
            title: 'Chiến lược Index: B-Tree (Composite), Partial Index, Expression, GIN & BRIN',
            lvl: 'Data Engineer',
            when: 'Tối ưu đọc từ vài giây xuống vài milliseconds mà không tạo Index rác gây chậm INSERT/tốn bộ nhớ.',
            explain: [
              '1) **B-Tree Composite `(a, b)` & Quy tắc Cột trái cùng (Leftmost Prefix):** Index `(status, order_date)` hỗ trợ tốt `WHERE status = ... AND order_date = ...` VÀ `WHERE status = ...`, NHƯNG **vô dụng** nếu chỉ tìm `WHERE order_date = ...`! Khi thiết kế index nhiều cột: **Equality (=) đặt trước, Range (<, >, BETWEEN) đặt sau**.',
              '2) **Partial Index (`WHERE ...`)**: Vũ khí tiết kiệm 90% dung lượng của PG! Nếu 98% đơn là COMPLETED và job chỉ cần quét 2% đơn `PENDING`, tạo `CREATE INDEX idx_pending ON orders(created_at) WHERE status = \'PENDING\'` -> Index bé tí xíu, siêu nhanh!',
              '3) **GIN Index**: Dành cho `JSONB`, `ARRAY`, Full-Text Search (`tsvector`).',
              '4) **BRIN Index (Block Range Index)**: Dành cho bảng Log/IoT hàng TRĂM TRIỆU DÒNG tăng đơn điệu theo thời gian `created_at` — nhỏ hơn B-Tree tới **1000 lần**!'
            ],
            syntax: "CREATE INDEX idx_ord_stat_dt ON de_orders (status, order_date);\nCREATE INDEX idx_ord_active ON de_orders (order_date) WHERE is_test = 0 AND status = 'COMPLETED';\nCREATE INDEX idx_user_email_lc ON de_users (LOWER(TRIM(email)));\nCREATE INDEX idx_evt_payload ON de_events USING gin (payload_json);\nCREATE INDEX idx_logs_ts_brin ON logs USING brin (created_at);",
            parts: [
              ['B-Tree', 'Mặc định: so sánh =, <, >, BETWEEN, ORDER BY, LIKE \'abc%\'.'],
              ['Partial Index (WHERE ...)', 'Chỉ đánh index tập con hay lọc (active/pending/chưa xóa mềm).'],
              ['INCLUDE (cột_phụ)', 'Covering Index: nhét thêm cột `amount` vào `CREATE INDEX ... (user_id) INCLUDE (amount)` để PG đạt `Index Only Scan` không cần mở bảng!'],
              ['GIN vs BRIN', 'GIN cho JSONB/Mảng/Text search; BRIN cho cột thời gian xếp tuần tự trên bảng khổng lồ.']
            ],
            table: {
              headers: ['Loại Index', 'Phù hợp nhất cho', 'Kích thước & Chi phí ghi'],
              rows: [
                ['B-Tree (a, b)', 'JOIN, =, <, >, BETWEEN, ORDER BY', 'Trung bình; đặt cột `=` trước `>`'],
                ['Partial Index', 'Lọc trạng thái hiếm (status=\'PENDING\')', 'Cực nhỏ -> ghi rất nhanh'],
                ['GIN', 'JSONB `@>`, ARRAY `&&`, FTS `@@`', 'Lớn hơn, ghi chậm hơn B-Tree'],
                ['BRIN', 'Bảng Event/IoT hàng tỷ dòng sắp theo thời gian', 'Siêu nhỏ (~vài KB cho tỷ dòng!)']
              ]
            },
            examples: [
              {
                title: 'Tạo Partial Index + GIN Index JSONB (chạy kiểm tra thực tế)',
                desc: 'Tạo chỉ mục trên de_orders & de_events và xem lại danh sách bằng \\di.',
                sql: `CREATE INDEX IF NOT EXISTS idx_de_ord_valid ON de_orders (user_id, order_date) WHERE status = 'COMPLETED' AND is_test = 0;\nCREATE INDEX IF NOT EXISTS idx_de_evt_json ON de_events USING gin (payload_json);\nSELECT indexname, indexdef FROM pg_indexes WHERE tablename IN ('de_orders', 'de_events');`
              }
            ],
            pitfalls: [
              'Đặt sai thứ tự cột Composite Index: `CREATE INDEX (order_date, user_id)` rồi chạy `WHERE user_id = 1 AND order_date >= \'2026-03-01\'` -> không tối ưu bằng `(user_id, order_date)`!',
              'Đặt Index nhưng khi truy vấn lại viết `WHERE LOWER(email) = ...` khi Index được tạo trên `(email)` thường -> Index bị bỏ qua hoàn toàn!'
            ],
            tips: [
              'Trên Production đang chạy, luôn dùng `CREATE INDEX CONCURRENTLY idx_...` để không khóa INSERT/UPDATE của người dùng!'
            ],
            practice: {
              title: 'Tạo Expression Index cho Email chuẩn hóa & kiểm tra bằng EXPLAIN',
              prompt: 'Tạo index `idx_de_users_email_norm` trên biểu thức `(LOWER(TRIM(email)))` của bảng `de_users`, sau đó chạy `SELECT` kiểm tra có tồn tại trong `pg_indexes`.',
              hint: 'CREATE INDEX IF NOT EXISTS idx_de_users_email_norm ON de_users (LOWER(TRIM(email)));',
              sql: `CREATE INDEX IF NOT EXISTS idx_de_users_email_norm ON de_users (LOWER(TRIM(email)));\nSELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'de_users';`
            }
          },
          {
            id: 'pg-partition-matview',
            title: 'Table Partitioning (PARTITION BY RANGE) & Materialized View',
            lvl: 'Data Engineer',
            when: 'Bảng vượt mốc vài chục triệu dòng mỗi tháng (Clickstream/Logs/Transactions) cần cắt khúc theo tháng để truy vấn **Partition Pruning** và xóa dữ liệu cũ tức thì (`DROP PARTITION` thay vì `DELETE`!).',
            explain: [
              '**View vs Materialized View:** `View` chỉ là alias lưu câu SQL (mỗi lần SELECT là chạy lại từ đầu). **`Materialized View`** chạy câu query nặng 1 lần và LƯU CỨNG kết quả ra đĩa -> đọc nhanh như chớp! Dùng **`REFRESH MATERIALIZED VIEW CONCURRENTLY`** (yêu cầu có Unique Index) để cập nhật dữ liệu mới mà vẫn cho phép người khác đọc song song.',
              '**Declarative Partitioning (`PARTITION BY RANGE`):** Chia bảng lớn thành các bảng con theo từng tháng (`orders_2026_03`, `orders_2026_04`). Khi query ghi `WHERE created_at >= \'2026-03-01\' AND created_at < \'2026-04-01\'`, PostgreSQL **chỉ mở đúng 1 phân vùng tháng 3 (Partition Pruning)** và phớt lờ 99% phân vùng khác! Khi cần xóa dữ liệu quá hạn 2 năm -> chỉ cần `DROP TABLE orders_2024_01` mất 10ms, không tốn công VACUUM!'
            ],
            syntax: "CREATE TABLE events_part (id BIGINT, dt DATE, val TEXT) PARTITION BY RANGE (dt);\nCREATE TABLE events_2026_03 PARTITION OF events_part FOR VALUES FROM ('2026-03-01') TO ('2026-04-01');\nCREATE MATERIALIZED VIEW mv_kpi AS SELECT ...;\nREFRESH MATERIALIZED VIEW CONCURRENTLY mv_kpi;",
            parts: [
              ['PARTITION BY RANGE (dt)', 'Chia theo khoảng thời gian (thường gặp 90% trong DE: theo ngày/tháng). Ngoài ra còn `LIST` (theo quốc gia) và `HASH`.'],
              ['Partition Pruning', 'Chỉ quét đúng phân vùng khớp điều kiện WHERE -> điều kiện WHERE cột phân vùng KHÔNG ĐƯỢC bọc trong hàm!'],
              ['REFRESH MATERIALIZED VIEW', 'Cập nhật lại dữ liệu MatView theo lịch Airflow/Cron (thêm CONCURRENTLY nếu cần vừa đọc vừa refresh).']
            ],
            examples: [
              {
                title: 'Tạo bảng Partition theo Tháng & kiểm tra Partition Pruning',
                desc: 'Chèn dữ liệu tháng 3 & tháng 4 rồi chạy EXPLAIN xem PG tự bỏ qua phân vùng tháng 4 khi lọc tháng 3.',
                setup: `CREATE TABLE IF NOT EXISTS part_evt_demo (id INT, dt DATE NOT NULL, tag TEXT) PARTITION BY RANGE (dt);\nCREATE TABLE IF NOT EXISTS part_evt_2026_03 PARTITION OF part_evt_demo FOR VALUES FROM ('2026-03-01') TO ('2026-04-01');\nCREATE TABLE IF NOT EXISTS part_evt_2026_04 PARTITION OF part_evt_demo FOR VALUES FROM ('2026-04-01') TO ('2026-05-01');\nINSERT INTO part_evt_demo VALUES (1,'2026-03-10','click'),(2,'2026-04-05','buy');`,
                sql: `EXPLAIN (ANALYZE, COSTS OFF)\nSELECT * FROM part_evt_demo WHERE dt >= DATE '2026-03-01' AND dt < DATE '2026-04-01';`
              }
            ],
            pitfalls: [
              'Tạo bảng Partition nhưng KHÔNG tạo sẵn phân vùng tương lai -> tới 00:00 ngày mùng 1 tháng mới, toàn bộ hệ thống INSERT lỗi `"no partition of relation found for row"`! Nhớ tạo trước phân vùng tương lai + 1 phân vùng `DEFAULT` dự phòng.',
              'Quên tạo `UNIQUE INDEX` trên `Materialized View` -> không dùng được `REFRESH ... CONCURRENTLY`.'
            ],
            tips: [
              'Trong PG thực tế có extension `pg_partman` chuyên tự động tạo trước các partition hàng tháng và tự dọn phân vùng hết hạn!'
            ],
            practice: {
              title: 'Tạo Materialized View tổng hợp doanh thu ngày + Unique Index',
              prompt: 'Tạo Materialized View `mv_daily_rev` gom theo `order_date` từ `de_orders` (`COMPLETED`, `is_test = 0`), tạo Unique Index trên `order_date`, rồi SELECT kiểm tra.',
              hint: 'CREATE MATERIALIZED VIEW IF NOT EXISTS mv_daily_rev AS ...; CREATE UNIQUE INDEX IF NOT EXISTS idx_mv_dt ON mv_daily_rev(order_date);',
              sql: `DROP MATERIALIZED VIEW IF EXISTS mv_daily_rev;\nCREATE MATERIALIZED VIEW mv_daily_rev AS\nSELECT order_date, COUNT(*) AS so_don, SUM(amount) AS doanh_thu\nFROM de_orders\nWHERE status = 'COMPLETED' AND is_test = 0\nGROUP BY order_date;\nCREATE UNIQUE INDEX idx_mv_dt ON mv_daily_rev (order_date);\nREFRESH MATERIALIZED VIEW CONCURRENTLY mv_daily_rev;\nSELECT * FROM mv_daily_rev ORDER BY order_date;`
            }
          }
        ]
      },
      {
        id: 'pg-tickets',
        name: 'Dạng 9 · Ticket Đi làm Thực chiến (PostgreSQL)',
        summary: 'Bài toán kiểu sếp giao trên Slack / phỏng vấn thật: Gaps & Islands, Cohort Retention, Funnel đã khử trùng, Đối soát & Churn/LAG.',
        lessons: [
          {
            id: 'pg-tk-gaps',
            title: 'Ticket #1 · Gaps & Islands: Tìm chuỗi ngày có đơn hàng liên tiếp',
            lvl: 'Data Engineer',
            sample: 'de_lab',
            when: 'Tính chuỗi ngày streak (user đăng nhập/mua liên tục), gom các khoảng downtime liên tiếp hoặc phát hiện ngày mất dữ liệu.',
            explain: [
              'Kỹ thuật kinh điển nhất đi làm & phỏng vấn: **Gaps & Islands**. Khi lấy `DISTINCT order_date` rồi đánh `ROW_NUMBER() OVER (ORDER BY order_date) AS rn`, nếu các ngày **liền nhau**, hiệu **`order_date - rn::int`** sẽ cho ra **cùng 1 giá trị ngày mốc (`grp`)**!',
              'Sau đó chỉ cần `GROUP BY grp` là gom được từng đảo ngày (`tu_ngay`, `den_ngay`, `so_ngay_lien_tiep`)!'
            ],
            syntax: "WITH days AS (\n  SELECT DISTINCT order_date FROM de_orders WHERE status = 'COMPLETED' AND is_test = 0\n),\ngrp AS (\n  SELECT order_date, order_date - (ROW_NUMBER() OVER (ORDER BY order_date))::int AS island_key FROM days\n)\nSELECT MIN(order_date) AS tu_ngay, MAX(order_date) AS den_ngay, COUNT(*) AS so_ngay\nFROM grp GROUP BY island_key ORDER BY tu_ngay;",
            examples: [
              {
                title: 'Gom chuỗi ngày liên tiếp có đơn COMPLETED trên de_orders',
                desc: 'Ngày 01–02, 05, 08, 10 sẽ tự tách thành đúng 4 "đảo".',
                sql: `WITH days AS (\n  SELECT DISTINCT order_date\n  FROM de_orders\n  WHERE status = 'COMPLETED' AND is_test = 0\n),\ngrp AS (\n  SELECT order_date,\n    order_date - (ROW_NUMBER() OVER (ORDER BY order_date))::int AS island_key\n  FROM days\n)\nSELECT MIN(order_date) AS tu_ngay,\n  MAX(order_date) AS den_ngay,\n  COUNT(*) AS do_dai_chuoi\nFROM grp\nGROUP BY island_key\nORDER BY tu_ngay;`
              }
            ],
            pitfalls: [
              'Quên `DISTINCT` trước khi đánh `ROW_NUMBER()` -> 1 ngày có 2 đơn sẽ bị nhảy `rn` làm vỡ nhóm đảo!'
            ],
            practice: {
              title: 'Ticket #1: Tìm đảo ngày có đơn hàng COMPLETED liên tiếp dài nhất',
              prompt: 'Từ `de_orders` (`status = \'COMPLETED\'` và `is_test = 0`), gom các ngày liên tiếp thành từng đảo và trả về `tu_ngay`, `den_ngay`, `do_dai_chuoi` sắp xếp theo `do_dai_chuoi DESC, tu_ngay`.',
              hint: 'Lấy DISTINCT order_date -> trừ ROW_NUMBER()::int -> GROUP BY island_key.',
              sql: `WITH days AS (\n  SELECT DISTINCT order_date FROM de_orders WHERE status = 'COMPLETED' AND is_test = 0\n),\ngrp AS (\n  SELECT order_date, order_date - (ROW_NUMBER() OVER (ORDER BY order_date))::int AS island_key FROM days\n)\nSELECT MIN(order_date) AS tu_ngay, MAX(order_date) AS den_ngay, COUNT(*) AS do_dai_chuoi\nFROM grp GROUP BY island_key ORDER BY do_dai_chuoi DESC, tu_ngay;`
            }
          },
          {
            id: 'pg-tk-funnel',
            title: 'Ticket #2 · Funnel Conversion đã khử Event Retry trùng lặp',
            lvl: 'Data Engineer',
            sample: 'de_lab',
            when: 'Báo cáo phễu chuyển đổi `view_item -> add_to_cart -> purchase` từ log event hay bị bắn lặp (retry).',
            explain: [
              'Nếu `COUNT(*)` thẳng trên `de_events`, user 1 có 2 event `purchase` retry cùng đơn 1001 sẽ làm **tỷ lệ chuyển đổi vượt 100%!**',
              'Giải đúng chuẩn DE: đếm **`COUNT(DISTINCT session_id)`** (hoặc `FILTER (WHERE event_name = ...)`) ở mỗi bước phễu.'
            ],
            syntax: "SELECT COUNT(DISTINCT session_id) FILTER (WHERE event_name = 'view_item') AS view_cnt,\n  COUNT(DISTINCT session_id) FILTER (WHERE event_name = 'add_to_cart') AS cart_cnt,\n  COUNT(DISTINCT session_id) FILTER (WHERE event_name = 'purchase') AS buy_cnt\nFROM de_events;",
            examples: [
              {
                title: 'Tính phễu chuyển đổi theo Session kèm tỷ lệ % chuẩn xác',
                desc: 'Dùng NULLIF tránh chia 0 và ép ::numeric trước ROUND.',
                sql: `WITH s AS (\n  SELECT\n    COUNT(DISTINCT session_id) FILTER (WHERE event_name = 'view_item') AS view_sessions,\n    COUNT(DISTINCT session_id) FILTER (WHERE event_name = 'add_to_cart') AS cart_sessions,\n    COUNT(DISTINCT session_id) FILTER (WHERE event_name = 'purchase') AS buy_sessions\n  FROM de_events\n)\nSELECT *,\n  ROUND((buy_sessions * 100.0 / NULLIF(view_sessions, 0))::numeric, 1) AS cvr_pct\nFROM s;`
              }
            ],
            practice: {
              title: 'Ticket #2: Đếm phễu chuyển đổi theo thiết bị (device trong payload_json)',
              prompt: 'Từ `de_events`, tách `payload_json->>\'device\' AS device`, đếm số `session_id` duy nhất cho 3 bước `view_item`, `add_to_cart`, `purchase` sắp xếp theo `device`.',
              hint: 'GROUP BY payload_json->>\'device\' kết hợp COUNT(DISTINCT session_id) FILTER (WHERE event_name = ...).',
              sql: `SELECT payload_json->>'device' AS device,\n  COUNT(DISTINCT session_id) FILTER (WHERE event_name = 'view_item') AS view_s,\n  COUNT(DISTINCT session_id) FILTER (WHERE event_name = 'add_to_cart') AS cart_s,\n  COUNT(DISTINCT session_id) FILTER (WHERE event_name = 'purchase') AS buy_s\nFROM de_events\nGROUP BY 1\nORDER BY 1;`
            }
          },
          {
            id: 'pg-tk-reconcile',
            title: 'Ticket #3 · Đối soát dữ liệu (Data Reconciliation) giữa Orders và Events',
            lvl: 'Data Engineer',
            sample: 'de_lab',
            when: 'Kiểm tra sau ETL: có đơn `COMPLETED` nào bị thiếu event `purchase` không, hoặc có event `purchase` nào trỏ tới đơn không tồn tại/bị hủy?',
            explain: [
              'Kỹ thuật **FULL OUTER JOIN** giữa 2 nguồn dữ liệu sau khi đã khử trùng cả hai bên (tránh Fan-out!) giúp tóm gọn 3 trạng thái: `MATCHED`, `MISSING_EVENT`, `ORPHAN_EVENT`.'
            ],
            syntax: "WITH o AS (SELECT order_id, amount FROM de_orders WHERE status = 'COMPLETED' AND is_test = 0),\ne AS (SELECT DISTINCT (payload_json->>'order_id')::int AS order_id FROM de_events WHERE event_name = 'purchase')\nSELECT COALESCE(o.order_id, e.order_id) AS order_id,\n  CASE WHEN o.order_id IS NULL THEN 'ORPHAN_EVENT' WHEN e.order_id IS NULL THEN 'MISSING_EVENT' ELSE 'MATCHED' END AS status\nFROM o FULL OUTER JOIN e ON o.order_id = e.order_id;",
            examples: [
              {
                title: 'Đối soát toàn bộ đơn COMPLETED với log purchase',
                desc: 'Nhìn thấy ngay đơn nào có đủ tracking và đơn nào rớt tracking.',
                sql: `WITH o AS (\n  SELECT order_id, amount FROM de_orders WHERE status = 'COMPLETED' AND is_test = 0\n),\ne AS (\n  SELECT DISTINCT (payload_json->>'order_id')::int AS order_id\n  FROM de_events WHERE event_name = 'purchase'\n)\nSELECT COALESCE(o.order_id, e.order_id) AS order_id,\n  o.amount,\n  CASE\n    WHEN o.order_id IS NULL THEN 'ORPHAN_EVENT'\n    WHEN e.order_id IS NULL THEN 'MISSING_EVENT'\n    ELSE 'MATCHED'\n  END AS recon_status\nFROM o\nFULL OUTER JOIN e ON e.order_id = o.order_id\nORDER BY order_id;`
              }
            ],
            practice: {
              title: 'Ticket #3: Liệt kê các đơn COMPLETED chưa có event purchase',
              prompt: 'Dùng `NOT EXISTS` hoặc `LEFT JOIN ... IS NULL` tìm các `order_id, amount` trong `de_orders` (`status = \'COMPLETED\' AND is_test = 0`) mà không có event `purchase` tương ứng trong `de_events`.',
              hint: 'So sánh o.order_id với (e.payload_json->>\'order_id\')::int.',
              sql: `SELECT o.order_id, o.amount\nFROM de_orders o\nWHERE o.status = 'COMPLETED' AND o.is_test = 0\n  AND NOT EXISTS (\n    SELECT 1 FROM de_events e\n    WHERE e.event_name = 'purchase'\n      AND (e.payload_json->>'order_id')::int = o.order_id\n  )\nORDER BY o.order_id;`
            }
          },
          {
            id: 'pg-tk-cohort',
            title: 'Ticket #4 · Cohort & Repeat Buyer: Khách quay lại mua sau lần đầu',
            lvl: 'Data Engineer',
            sample: 'de_lab',
            when: 'Sếp hỏi: "Trong tháng này có bao nhiêu user mua lần 2 trở lên, và trung bình mất mấy ngày kể từ đơn đầu?"',
            explain: [
              'Dùng `MIN(order_date) OVER (PARTITION BY user_id)` lấy `first_order_date` cho mọi dòng đơn hàng mà không mất chi tiết từng đơn; lọc `order_date > first_order_date` là ra tập đơn quay lại.'
            ],
            syntax: "WITH base AS (\n  SELECT user_id, order_id, order_date,\n    MIN(order_date) OVER (PARTITION BY user_id) AS first_dt,\n    ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY order_date, order_id) AS ord_seq\n  FROM de_orders WHERE status = 'COMPLETED' AND is_test = 0\n)\nSELECT * FROM base WHERE ord_seq >= 2;",
            examples: [
              {
                title: 'Phân loại đơn Mới (New) vs Quay lại (Repeat) & số ngày từ đơn đầu',
                desc: 'Dùng window function trực tiếp trên de_orders.',
                sql: `WITH base AS (\n  SELECT order_id, user_id, order_date, amount,\n    MIN(order_date) OVER (PARTITION BY user_id) AS first_dt,\n    ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY order_date, order_id) AS ord_seq\n  FROM de_orders\n  WHERE status = 'COMPLETED' AND is_test = 0\n)\nSELECT order_id, user_id, order_date, first_dt,\n  (order_date - first_dt) AS days_since_first,\n  CASE WHEN ord_seq = 1 THEN 'New' ELSE 'Repeat' END AS loai_don\nFROM base\nORDER BY user_id, ord_seq;`
              }
            ],
            practice: {
              title: 'Ticket #4: Đếm doanh thu New vs Repeat',
              prompt: 'Từ các đơn `COMPLETED` và `is_test = 0`, gán `New` nếu là đơn đầu tiên (`ord_seq = 1` theo `order_date, order_id`) của user, ngược lại `Repeat`. Trả về `loai_don, so_don, doanh_thu` sắp xếp theo `loai_don`.',
              hint: 'CTE đánh ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY order_date, order_id) rồi GROUP BY CASE WHEN ... END.',
              sql: `WITH base AS (\n  SELECT amount,\n    ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY order_date, order_id) AS ord_seq\n  FROM de_orders\n  WHERE status = 'COMPLETED' AND is_test = 0\n)\nSELECT CASE WHEN ord_seq = 1 THEN 'New' ELSE 'Repeat' END AS loai_don,\n  COUNT(*) AS so_don,\n  SUM(amount) AS doanh_thu\nFROM base\nGROUP BY 1\nORDER BY 1;`
            }
          },
          {
            id: 'pg-tk-delta',
            title: 'Ticket #5 · So sánh tăng trưởng theo đơn & phát hiện sụt giảm (LAG)',
            lvl: 'Trung cấp',
            sample: 'de_lab',
            when: 'Theo dõi chênh lệch doanh thu giữa 2 kỳ liền kề (`delta`, `% tăng trưởng`) để cảnh báo bất thường.',
            explain: [
              'Ghép `LAG(tong) OVER (ORDER BY order_date)` với `NULLIF(prev, 0)` để tính `% thay đổi` an toàn không bao giờ dính lỗi chia 0.'
            ],
            syntax: "WITH daily AS (\n  SELECT order_date, SUM(amount) AS rev FROM de_orders WHERE status = 'COMPLETED' AND is_test = 0 GROUP BY 1\n)\nSELECT order_date, rev, LAG(rev) OVER (ORDER BY order_date) AS prev_rev\nFROM daily ORDER BY order_date;",
            examples: [
              {
                title: 'Doanh thu ngày + chênh lệch + % tăng/giảm so với ngày có đơn liền trước',
                desc: 'Dùng LAG + NULLIF + ::numeric.',
                sql: `WITH daily AS (\n  SELECT order_date, SUM(amount) AS rev\n  FROM de_orders\n  WHERE status = 'COMPLETED' AND is_test = 0\n  GROUP BY order_date\n)\nSELECT order_date, rev,\n  LAG(rev) OVER (ORDER BY order_date) AS prev_rev,\n  rev - LAG(rev) OVER (ORDER BY order_date) AS delta,\n  ROUND(((rev - LAG(rev) OVER (ORDER BY order_date)) * 100.0 / NULLIF(LAG(rev) OVER (ORDER BY order_date), 0))::numeric, 1) AS pct_change\nFROM daily\nORDER BY order_date;`
              }
            ],
            practice: {
              title: 'Ticket #5: Tìm ngày có doanh thu sụt giảm so với ngày có đơn liền trước',
              prompt: 'Từ `de_orders` (`COMPLETED`, `is_test = 0`), gom doanh thu theo `order_date`, dùng `LAG` lấy `prev_rev` và chỉ giữ các ngày `rev < prev_rev` (trả về `order_date, rev, prev_rev`).',
              hint: 'Bọc CTE daily -> CTE with_lag -> WHERE rev < prev_rev.',
              sql: `WITH daily AS (\n  SELECT order_date, SUM(amount) AS rev\n  FROM de_orders\n  WHERE status = 'COMPLETED' AND is_test = 0\n  GROUP BY order_date\n),\nwl AS (\n  SELECT order_date, rev, LAG(rev) OVER (ORDER BY order_date) AS prev_rev\n  FROM daily\n)\nSELECT order_date, rev, prev_rev\nFROM wl\nWHERE rev < prev_rev\nORDER BY order_date;`
            }
          }
        ]
      }
    ]
  },

  {
    id: 'duckdb',
    name: 'DuckDB (OLAP & Analytics)',
    badge: 'Analytical SQL',
    engine: 'duckdb',
    desc: 'SQL thế hệ mới siêu nhanh cho Analytics Engineer: GROUP BY ALL, QUALIFY, ASOF JOIN, PIVOT, ARG_MAX, LIST/STRUCT và đọc trực tiếp Parquet/CSV.',
    groups: [
      {
        id: 'duck-friendly',
        name: 'Dạng 1 · Friendly SQL & Thống kê 1 chạm',
        summary: 'Viết SQL gọn hơn gấp 3 lần PostgreSQL truyền thống với GROUP BY ALL, EXCLUDE, COLUMNS() và SUMMARIZE.',
        lessons: [
          {
            id: 'duck-all-summarize',
            title: 'SUMMARIZE, GROUP BY ALL, ORDER BY ALL & SELECT * EXCLUDE / REPLACE',
            lvl: 'Cơ bản',
            sample: 'de_lab',
            when: 'Dùng khi khám phá bộ dữ liệu lạ (EDA) trong vài giây hoặc bảng rộng 100 cột chỉ muốn bỏ vài cột PII (email, sđt) trước khi xuất.',
            explain: [
              '`SUMMARIZE ten_bang;` tự tính chỉ trong 1 lệnh: `min, max, approx_unique, avg, std, q25, q50 (median), q75, count, null_percentage` cho TOÀN BỘ các cột trong bảng!',
              '`GROUP BY ALL` tự động nhận diện mọi cột không nằm trong SUM/COUNT ở trên SELECT để gom nhóm -> hết cảnh liệt kê 15 cột dài dòng hoặc lỗi sửa GROUP BY mỗi khi thêm cột!',
              '`SELECT * EXCLUDE (col1, col2)` loại trừ nhanh các cột nhạy cảm mà vẫn giữ tất cả cột còn lại; `REPLACE (expr AS col)` sửa đè nhanh cột ngay tại chỗ.'
            ],
            syntax: "SUMMARIZE de_orders;\nSELECT product_cat, channel, YEAR(order_date) AS nam, SUM(amount) AS rev\nFROM de_orders GROUP BY ALL ORDER BY ALL;\nSELECT * EXCLUDE (is_test, updated_at) REPLACE (UPPER(status) AS status) FROM de_orders;",
            parts: [
              ['SUMMARIZE bảng', 'Profiling toàn diện cả bảng (null %, phân vị, giá trị duy nhất) chỉ 1 dòng!'],
              ['GROUP BY ALL', 'Tự động gom theo toàn bộ cột không phải aggregate trên SELECT.'],
              ['* EXCLUDE (...) / REPLACE (...)', 'Cực tiện khi xử lý bảng wide table hàng trăm cột.'],
              ["COLUMNS('.*_at$')", 'Chọn/biến đổi hàng loạt cột khớp biểu thức Regex!']
            ],
            examples: [
              {
                title: 'Profiling nhanh bảng de_orders bằng SUMMARIZE & GROUP BY ALL',
                desc: 'Chạy trên engine DuckDB để thấy toàn bộ phân phối và null %.',
                sql: `SUMMARIZE de_orders;\nSELECT product_cat, channel, status, COUNT(*) AS so_don, SUM(amount) AS rev\nFROM de_orders\nWHERE is_test = 0\nGROUP BY ALL\nORDER BY rev DESC;`
              }
            ],
            pitfalls: [
              'Nhớ rằng `GROUP BY ALL`, `EXCLUDE`, `SUMMARIZE` là cú pháp Friendly SQL của DuckDB (và vài engine như Snowflake/Databricks), KHÔNG chạy trên PostgreSQL hay SQLite!'
            ],
            tips: [
              'Khi mới nhận 1 file CSV/Parquet 50 cột để khảo sát, câu lệnh đầu tiên của Data Engineer luôn là `SUMMARIZE FROM \'file.parquet\';`!'
            ],
            practice: {
              title: 'Dùng GROUP BY ALL & EXCLUDE trên bảng de_orders',
              prompt: 'Chọn tất cả cột của de_orders TRỪ cột `is_test` và `updated_at`, đồng thời chuẩn hóa `channel` viết hoa bằng `REPLACE`, chỉ lấy `status = \'COMPLETED\'`.',
              hint: 'SELECT * EXCLUDE (is_test, updated_at) REPLACE (UPPER(channel) AS channel) FROM de_orders ...',
              sql: `SELECT * EXCLUDE (is_test, updated_at)\n  REPLACE (UPPER(channel) AS channel)\nFROM de_orders\nWHERE status = 'COMPLETED' AND is_test = 0;`
            }
          }
        ]
      },
      {
        id: 'duck-olap',
        name: 'Dạng 2 · QUALIFY, ASOF JOIN & PIVOT / UNPIVOT',
        summary: 'Giải bài toán Top-N, ghép chuỗi thời gian gần nhất (Time-series ASOF) và xoay bảng chiều chỉ với vài dòng SQL.',
        lessons: [
          {
            id: 'duck-qualify-asof',
            title: 'QUALIFY lọc Window trực tiếp & ASOF JOIN khớp mốc gần nhất',
            lvl: 'Data Engineer',
            sample: 'de_lab',
            when: 'Dùng `QUALIFY` để bỏ hoàn toàn lớp CTE thừa khi lọc ROW_NUMBER/RANK; dùng `ASOF JOIN` cho dữ liệu IoT, giá chứng khoán, hoặc SCD2 theo timestamp không khớp khít từng giây!',
            explain: [
              'Thay vì viết CTE chỉ để viết `WHERE rn = 1`, **`QUALIFY`** chạy ngay sau Window Function: `SELECT * FROM tbl QUALIFY ROW_NUMBER() OVER (...) = 1;` — ngắn đi một nửa!',
              '**`ASOF JOIN`** là phép join siêu đặc biệt cho dữ liệu thời gian: khớp 1 dòng bên trái với dòng có thời gian `<=` gần nhất bên phải (thay thế hoàn hảo cho `BETWEEN valid_from AND valid_to` hoặc `LATERAL ... ORDER BY ts DESC LIMIT 1`, nhanh gấp hàng trăm lần!).'
            ],
            syntax: "SELECT *, ROW_NUMBER() OVER (PARTITION BY product_cat ORDER BY amount DESC) AS rn\nFROM de_orders\nQUALIFY rn <= 2;\n-- ASOF JOIN:\nSELECT o.*, s.tier FROM de_orders o ASOF JOIN de_dim_customer_scd s ON o.user_id = s.user_id AND o.order_date >= s.valid_from;",
            parts: [
              ['QUALIFY điều_kiện', 'Thứ tự chạy nằm sau SELECT/Window và trước ORDER BY.'],
              ['ASOF LEFT JOIN ... ON a.id = b.id AND a.ts >= b.ts', 'Tự tìm đúng 1 dòng gần nhất có `b.ts <= a.ts` cho mỗi bản ghi bên trái!']
            ],
            examples: [
              {
                title: 'Lấy Top-1 đơn mỗi danh mục bằng QUALIFY & đối chiếu Hạng SCD bằng ASOF JOIN',
                desc: 'Không cần viết thêm 1 CTE nào cả!',
                sql: `SELECT o.order_id, o.user_id, o.order_date, o.product_cat, o.amount, d.tier\nFROM de_orders o\nASOF LEFT JOIN de_dim_customer_scd d\n  ON o.user_id = d.user_id AND o.order_date >= d.valid_from\nWHERE o.status = 'COMPLETED' AND o.is_test = 0\nQUALIFY ROW_NUMBER() OVER (PARTITION BY o.user_id ORDER BY o.amount DESC) = 1;`
              }
            ],
            pitfalls: [
              'Trong `ASOF JOIN`, điều kiện bất đẳng thức (`>=` hoặc `<=`) BẮT BUỘC phải là điều kiện CUỐI CÙNG trong mệnh đề `ON`!'
            ],
            tips: [
              'Khi làm bài toán SCD Type 2 mà bảng lịch sử chỉ lưu các mốc `effective_from` (không có sẵn `valid_to`), `ASOF LEFT JOIN ... ON id = id AND tx_ts >= effective_from` chạy nhanh như gió!'
            ],
            practice: {
              title: 'Dùng PIVOT xoay bảng doanh thu theo danh mục ngay trong DuckDB',
              prompt: 'Dùng cú pháp `PIVOT` của DuckDB xoay `de_orders` (`COMPLETED`, `is_test = 0`) theo hàng là `channel`, cột là `product_cat`, giá trị là `SUM(amount)`.',
              hint: 'PIVOT (SELECT channel, product_cat, amount FROM de_orders WHERE ...) ON product_cat USING SUM(amount);',
              sql: `PIVOT (\n  SELECT channel, product_cat, amount\n  FROM de_orders WHERE status = 'COMPLETED' AND is_test = 0\n) ON product_cat USING COALESCE(SUM(amount), 0) GROUP BY channel;`
            }
          }
        ]
      },
      {
        id: 'duck-stats-file',
        name: 'Dạng 3 · ARG_MAX, Thống kê, LIST/STRUCT & Đọc/Ghi Parquet/CSV',
        summary: 'Tối ưu Top-1 bằng ARG_MAX, làm việc với mảng phức hợp và pipeline đọc/ghi file dữ liệu lớn.',
        lessons: [
          {
            id: 'duck-argmax-files',
            title: 'ARG_MAX / ARG_MIN, MEDIAN, LIST/STRUCT & Đọc trực tiếp Parquet/CSV',
            lvl: 'Data Engineer',
            sample: 'de_lab',
            when: 'Dùng `ARG_MAX(val, order_col)` để tìm bản ghi lớn nhất theo 1 cột cực nhanh không cần Window Function; dùng `read_parquet`/`COPY TO` khi chạy ETL không cần server.',
            explain: [
              'Muốn hỏi "Sản phẩm nào có doanh thu cao nhất của mỗi khách hàng?", thay vì chạy Window `ROW_NUMBER()`, DuckDB có hàm tổng hợp **`ARG_MAX(product_cat, amount)`**: trả về `product_cat` tại dòng có `amount` lớn nhất, chỉ qua 1 lượt Aggregate với chi phí bộ nhớ O(1)!',
              'DuckDB đọc trực tiếp CSV, JSON, Parquet thông qua HTTP/S3/File mà không cần bước import bảng trước (`SELECT * FROM read_parquet(\'s3://bucket/*.parquet\')`), và xuất ra Parquet phân vùng bằng `COPY (...) TO \'out\' (FORMAT PARQUET, PARTITION_BY (year, month))`!'
            ],
            syntax: "SELECT user_id, ARG_MAX(product_cat, amount) AS sp_dat_nhat, MAX(amount) AS max_amt,\n  MEDIAN(amount) AS trung_vi, QUANTILE_CONT(amount, 0.95) AS p95\nFROM de_orders GROUP BY user_id;\n-- Đọc & lọc thẳng file Parquet / CSV:\nSELECT * FROM read_csv('https://.../data.csv', auto_detect=true) LIMIT 10;",
            parts: [
              ['ARG_MAX(arg, val)', 'Trả về `arg` tại dòng có `val` lớn nhất (và `ARG_MIN` cho nhỏ nhất).'],
              ['MEDIAN / QUANTILE_CONT(x, 0.9)', 'Tính trung vị và phân vị p90/p95 đo độ trễ SLA thực tế tốt hơn AVG rất nhiều!'],
              ['List Comprehension `[x*2 FOR x IN arr]`', 'Xử lý mảng mạnh như Python ngay trong câu SQL!']
            ],
            examples: [
              {
                title: 'Thống kê SLA & Phân tích Khách hàng với ARG_MAX, MEDIAN & LIST',
                desc: 'Chạy 1 câu GROUP BY ra luôn sản phẩm mua đắt nhất, trung vị và danh sách đơn.',
                sql: `SELECT user_id,\n  COUNT(*) AS so_don,\n  MEDIAN(amount) AS gia_trung_vi,\n  ARG_MAX(product_cat, amount) AS danh_muc_chi_nhieu_nhat,\n  LIST(amount ORDER BY order_date) AS lich_su_chi_tieu\nFROM de_orders\nWHERE status = 'COMPLETED' AND is_test = 0\nGROUP BY user_id\nORDER BY user_id;`
              }
            ],
            pitfalls: [
              'So sánh trung bình `AVG` trên dữ liệu có ngoại lai (như 1 đơn tỷ phú làm vọt AVG cả nhóm): luôn kiểm tra kèm `MEDIAN` và `QUANTILE_CONT(amount, 0.95)` để nhìn đúng phân phối.'
            ],
            tips: [
              'Pattern DE cực hot hiện nay ("Small/Medium Data Stack"): Python + DuckDB đọc Parquet trên S3/MinIO, biến đổi bằng SQL `QUALIFY`/`ASOF JOIN`, ghi lại Parquet chỉ trên 1 container 4GB RAM mà xử lý hàng trăm triệu dòng!'
            ],
            practice: {
              title: 'Lọc biến đổi List Comprehension & Thống kê P90',
              prompt: 'Tính trung bình, trung vị (`MEDIAN`), `QUANTILE_CONT(..., 0.9)` và sản phẩm giá cao nhất (`ARG_MAX(order_id, amount)`) cho toàn bộ đơn `COMPLETED` (`is_test = 0`) theo từng `channel`.',
              hint: 'Dùng GROUP BY channel với ARG_MAX(order_id, amount), MEDIAN(amount), QUANTILE_CONT(amount, 0.9).',
              sql: `SELECT channel, COUNT(*) AS so_don,\n  ROUND(AVG(amount), 1) AS avg_amt,\n  MEDIAN(amount) AS med_amt,\n  QUANTILE_CONT(amount, 0.9) AS p90_amt,\n  ARG_MAX(order_id, amount) AS don_lon_nhat\nFROM de_orders WHERE status = 'COMPLETED' AND is_test = 0\nGROUP BY channel;`
            }
          }
        ]
      }
    ]
  },

  {
    id: 'sqlite',
    name: 'SQLite (Local & Embedded)',
    badge: 'Offline WASM',
    engine: 'sqlite',
    desc: 'SQL chạy trực tiếp trong ứng dụng & Python sqlite3: Type Affinity, bảng STRICT, UPSERT ON CONFLICT an toàn, JSON/Ngày giờ & EXPLAIN QUERY PLAN.',
    groups: [
      {
        id: 'sq-types',
        name: 'Dạng 1 · Kiểu động (Type Affinity), STRICT & UPSERT',
        summary: 'Hiểu bản chất lưu trữ đặc thù của SQLite để không sập bẫy kiểu dữ liệu hoặc mất khóa ngoại khi dùng INSERT OR REPLACE.',
        lessons: [
          {
            id: 'sq-strict-affinity',
            title: 'Type Affinity, STRICT Table & INTEGER PRIMARY KEY (rowid)',
            lvl: 'Cơ bản',
            when: 'Dùng SQLite làm kho dữ liệu cục bộ, cache Python `sqlite3` hoặc prototype ETL offline.',
            explain: [
              'Khác PostgreSQL ép chặt kiểu, SQLite mặc định dùng **Type Affinity**: cột khai báo `INT` vẫn nhét được chữ `\'abc\'` vào mà không báo lỗi (`TYPEOF(val)` trả về `\'text\'`)! Muốn ép kiểm kiểu nghiêm ngặt như PostgreSQL (từ SQLite 3.37+), thêm từ khóa **`STRICT`** ở cuối lệnh `CREATE TABLE`.',
              '**`INTEGER PRIMARY KEY`**: chỉ cần viết đúng 3 chữ này thì cột đó tự động làm alias cho `rowid` B-Tree ngầm (tự tăng 1, 2, 3... và tìm kiếm `WHERE id = ...` nhanh tức thì). Không cần viết thêm `AUTOINCREMENT` trừ khi cấm tái sử dụng ID đã xóa!'
            ],
            syntax: "CREATE TABLE items (\n  id INTEGER PRIMARY KEY,\n  gia REAL NOT NULL DEFAULT 0,\n  tag TEXT\n) STRICT;",
            parts: [
              ['STRICT (SQLite 3.37+)', 'Chỉ chấp nhận 5 kiểu chặt chẽ: INT/INTEGER, REAL, TEXT, BLOB, ANY.'],
              ['TYPEOF(x)', 'Kiểm tra kiểu thực tế của từng giá trị ô (tránh số giả dạng text gây sort sai: \'10\' < \'2\').'],
              ['INTEGER PRIMARY KEY', 'Nhanh và gọn hơn `INTEGER PRIMARY KEY AUTOINCREMENT` trong hầu hết trường hợp.']
            ],
            examples: [
              {
                title: 'Kiểm tra sự khác biệt TYPEOF & tạo bảng STRICT',
                desc: 'Test ép kiểu strict ngăn chuỗi lọt vào cột INT.',
                setup: `CREATE TEMP TABLE t_strict (id INTEGER PRIMARY KEY, score REAL) STRICT;\nINSERT INTO t_strict VALUES (1, 9.5);`,
                sql: `SELECT id, score, TYPEOF(id) AS kieu_id, TYPEOF(score) AS kieu_score FROM t_strict;`
              }
            ],
            pitfalls: [
              'Lưu số dưới dạng TEXT (như `\'100\'` và `\'20\'`) rồi `ORDER BY`: SQLite vẫn chèn lọt và sort `\'100\'` đứng TRƯỚC `\'20\'` theo alphabet!',
              'SQLite lưu `BOOLEAN` thành `0` và `1` — dùng `IS TRUE` hoạt động từ bản 3.23+, nhưng ổn định nhất vẫn là `= 1` / `= 0`.'
            ],
            tips: [
              'Khi chạy ứng dụng có nhiều luồng đọc-ghi song song với file SQLite ngoài thực tế, luôn bật `PRAGMA journal_mode = WAL;` để không bị lỗi `"database is locked"`.'
            ],
            practice: {
              title: 'Kiểm tra kiểu thực tế trên bảng de_orders',
              prompt: 'Chọn `order_id, amount, order_date` từ `de_orders` kèm `TYPEOF(amount)` và `TYPEOF(order_date)` để thấy cách SQLite lưu dữ liệu.',
              hint: 'SELECT ..., TYPEOF(amount), TYPEOF(order_date) FROM de_orders LIMIT 5;',
              sql: `SELECT order_id, amount, TYPEOF(amount) AS t_amt, order_date, TYPEOF(order_date) AS t_dt FROM de_orders LIMIT 5;`
            }
          },
          {
            id: 'sq-upsert-json',
            title: 'Bẫy INSERT OR REPLACE vs ON CONFLICT & JSON / STRFTIME trong SQLite',
            lvl: 'Trung cấp',
            sample: 'de_lab',
            when: 'Viết UPSERT an toàn không làm mất liên kết khóa ngoại, đồng thời bóc tách JSON (`json_extract` / `->>`) và định dạng ngày (`STRFTIME`).',
            explain: [
              '**CẠM BẪY CHẾT NGƯỜI:** Rất nhiều dev quen viết `INSERT OR REPLACE INTO users ...`. Ở bên dưới, SQLite thực chất chạy **`DELETE` dòng cũ rồi `INSERT` dòng mới** — kéo theo **Foreign Key `ON DELETE CASCADE` xóa sạch toàn bộ đơn hàng của user đó**, đồng thời đổi mất `rowid` và kích hoạt trigger DELETE!',
              'Từ SQLite 3.24+, hãy dùng chuẩn **`ON CONFLICT(id) DO UPDATE SET ...`** giống hệt PostgreSQL: chỉ cập nhật đúng cột thay đổi, giữ nguyên khóa ngoại và giữ nguyên cột cũ không đụng tới.',
              'Về JSON & Ngày giờ: SQLite hiện đại hỗ trợ cả `payload_json->>\'$.utm_source\'` lẫn `JSON_EXTRACT(payload_json, \'$.utm_source\')`, còn ngày giờ dùng `STRFTIME(\'%Y-%m\', order_date)`.'
            ],
            syntax: "INSERT INTO tbl (id, ten) VALUES (1, 'Mới')\nON CONFLICT(id) DO UPDATE SET ten = excluded.ten;\nSELECT JSON_EXTRACT(payload_json, '$.utm_source'), STRFTIME('%Y-%m', event_time) FROM de_events;",
            parts: [
              ['ON CONFLICT(id) DO UPDATE', 'Cập nhật tại chỗ an toàn; chú ý từ khóa `excluded` viết thường/hoa đều được.'],
              ['JSON_EXTRACT(col, \'$.key\')', 'Đọc JSON chuẩn trên mọi bản SQLite (`->>` có từ SQLite 3.38+ tự động bỏ dấu nháy).'],
              ['STRFTIME(fmt, dt)', 'Định dạng và cắt nhóm tháng `%Y-%m`, tuần `%Y-%W`, ngày `%Y-%m-%d`.']
            ],
            examples: [
              {
                title: 'Bóc tách JSON payload & gom nhóm tháng trên SQLite',
                desc: 'Dùng JSON_EXTRACT kết hợp STRFTIME trên de_events.',
                sql: `SELECT STRFTIME('%Y-%m-%d', event_time) AS ngay,\n  JSON_EXTRACT(payload_json, '$.utm_source') AS utm,\n  COUNT(*) AS so_event,\n  COUNT(CASE WHEN event_name = 'purchase' THEN 1 END) AS so_mua\nFROM de_events\nGROUP BY 1, 2\nORDER BY 1, so_event DESC;`
              }
            ],
            pitfalls: [
              'Dùng `INSERT OR REPLACE` trên bảng cha có Foreign Key `ON DELETE CASCADE`: bay luôn dữ liệu bảng con!',
              'Nhớ `PRAGMA foreign_keys = ON;` trên kết nối SQLite mới (mặc định SQLite tắt kiểm tra Foreign Key nếu app không bật!).'
            ],
            tips: [
              'Chạy `EXPLAIN QUERY PLAN SELECT ...` trước câu query để chắc chắn SQLite hiện `SEARCH ... USING INDEX` thay vì `SCAN` toàn bảng.'
            ],
            practice: {
              title: 'Gom doanh thu theo ngày & kiểm tra kế hoạch EXPLAIN QUERY PLAN',
              prompt: 'Dùng `STRFTIME(\'%Y-%m\', order_date)` tính doanh thu COMPLETED (`is_test = 0`) của từng `product_cat`, và kiểm tra `EXPLAIN QUERY PLAN`.',
              hint: 'GROUP BY STRFTIME(\'%Y-%m\', order_date), product_cat.',
              sql: `EXPLAIN QUERY PLAN\nSELECT STRFTIME('%Y-%m', order_date) AS thang, product_cat, SUM(amount) AS doanh_thu\nFROM de_orders WHERE status = 'COMPLETED' AND is_test = 0\nGROUP BY 1, 2;`
            }
          }
        ]
      }
    ]
  },

  {
    id: 'mysql',
    name: 'MySQL / MariaDB (OLTP Web)',
    badge: 'Web Backend',
    engine: 'mysql',
    desc: 'Nắm vững các điểm khác biệt cốt lõi giữa MySQL và PostgreSQL: Backtick, AUTO_INCREMENT, CONCAT vs NULL, ON DUPLICATE KEY UPDATE, DATE_FORMAT & REGEXP.',
    groups: [
      {
        id: 'my-diff',
        name: 'Dạng 1 · Khác biệt MySQL vs PostgreSQL & Chuỗi/Ngày giờ',
        summary: 'Tránh nhầm lẫn cú pháp khi làm Backend MySQL hoặc chuyển query từ MySQL sang PostgreSQL/Data Warehouse.',
        lessons: [
          {
            id: 'my-syntax-trap',
            title: 'Khác biệt sống còn: Backtick, CONCAT & NULL, IFNULL, LIMIT offset, count',
            lvl: 'Cơ bản',
            sample: 'de_lab',
            when: 'Dùng khi đọc/viết truy vấn trên các hệ thống OLTP MySQL (Laravel, Spring, Node) hoặc kéo dữ liệu từ MySQL vào kho phân tích.',
            explain: [
              '1) **Dấu ngoặc định danh:** MySQL dùng backtick `` `user` ``, trong khi PostgreSQL dùng ngoặc kép `"user"`.',
              '2) **Nối chuỗi `CONCAT` & Bẫy `NULL`:** Trong MySQL chuẩn, phép `+` KHÔNG dùng để nối chuỗi mà là CỘNG SỐ! Phải dùng `CONCAT(a, b)` — nhưng nếu 1 tham số là NULL thì `CONCAT` trả về NULL! Hãy dùng **`CONCAT_WS(\' - \', a, b)`** để tự động bỏ qua NULL.',
              '3) **Rẽ nhánh gọn:** MySQL có `IF(đk, đúng, sai)` và `IFNULL(a, b)` (tuy nhiên viết `COALESCE(a, b)` và `CASE WHEN` sẽ chạy được trên CẢ MySQL lẫn PostgreSQL!).'
            ],
            syntax: "CREATE TABLE t (id INT AUTO_INCREMENT PRIMARY KEY, ten VARCHAR(100));\nSELECT CONCAT_WS(' · ', full_name, segment), IFNULL(segment, 'Free'),\n  IF(amount >= 1000, 'Lớn', 'Nhỏ')\nFROM de_orders LIMIT 0, 5;",
            parts: [
              ['AUTO_INCREMENT', 'Từ khóa tự tăng của MySQL (tương đương SERIAL / IDENTITY ở PG).'],
              ['LIMIT offset, count', 'MySQL cho phép viết `LIMIT 10, 20` (bỏ 10 lấy 20) — cẩn thận ngược thứ tự với `LIMIT 20 OFFSET 10`!'],
              ['IFNULL(a, b) / IF(c, t, f)', 'Hàm rút gọn hay gặp trong MySQL.']
            ],
            examples: [
              {
                title: 'Thực hành CONCAT, IF, REGEXP & GROUP BY kiểu MySQL',
                desc: 'Chạy thử các hàm quen thuộc của MySQL trên engine MySQL / AlaSQL.',
                sql: `SELECT order_id,\n  CONCAT(product_cat, ' - ', channel) AS nhan,\n  IF(amount >= 1500, 'Đơn lớn', 'Đơn thường') AS phan_loai,\n  amount\nFROM de_orders\nWHERE status = 'COMPLETED' AND is_test = 0\n  AND product_cat REGEXP 'Cloud|AI'\nORDER BY amount DESC\nLIMIT 0, 5;`
              }
            ],
            pitfalls: [
              'Chế độ `ONLY_FULL_GROUP_BY` bị tắt ở các bản MySQL cũ khiến câu query `SELECT user_id, order_date, SUM(amount) FROM orders GROUP BY user_id` CHẠY KHÔNG BÁO LỖI nhưng trả `order_date` NGẪU NHIÊN sai bét! Luôn liệt kê đủ cột không aggregate vào GROUP BY!',
              'Trong MySQL 5.7, `utf8` chỉ lưu 3 byte (MẤT EMOJI / ký tự đặc biệt!) -> luôn khai báo `utf8mb4`.'
            ],
            tips: [
              'Nếu viết SQL chuẩn dùng cho đa nền tảng, hãy ưu tiên `COALESCE` thay `IFNULL`, `CASE WHEN` thay `IF()`, và `LIMIT N OFFSET M` thay `LIMIT M, N`.'
            ],
            practice: {
              title: 'Phân loại đơn hàng & lọc REGEXP trong MySQL',
              prompt: 'Liệt kê các đơn hàng COMPLETED (`is_test = 0`) có `channel` khớp REGEXP `Direct|Partner`, gắn cột `loai_don` dùng `IF(amount >= 2000, \'VIP\', \'Chuẩn\')`.',
              hint: 'WHERE channel REGEXP \'Direct|Partner\'.',
              sql: `SELECT order_id, channel, amount,\n  IF(amount >= 2000, 'VIP', 'Chuẩn') AS loai_don\nFROM de_orders\nWHERE status = 'COMPLETED' AND is_test = 0\n  AND channel REGEXP 'Direct|Partner'\nORDER BY amount DESC;`
            }
          },
          {
            id: 'my-upsert-date',
            title: 'UPSERT (ON DUPLICATE KEY UPDATE), DATE_FORMAT & Bẫy FULLTEXT / JSON',
            lvl: 'Trung cấp',
            when: 'Thực hiện đồng bộ UPSERT trong MySQL và chuyển đổi cú pháp sang PostgreSQL khi thiết kế ETL.',
            explain: [
              'Trong MySQL, UPSERT được viết bằng **`INSERT INTO ... VALUES ... ON DUPLICATE KEY UPDATE col = VALUES(col)`** (hoặc từ MySQL 8.0.20+ đặt alias `AS new ON DUPLICATE KEY UPDATE col = new.col`).',
              'Cẩn thận với `REPLACE INTO` trong MySQL: cũng giống `INSERT OR REPLACE` của SQLite, nó **XÓA dòng cũ** rồi chèn dòng mới nên cực kỳ nguy hiểm với Foreign Key và `AUTO_INCREMENT`!',
              'Ngày giờ trong MySQL dùng `DATE_FORMAT(dt, \'%Y-%m-%d\')`, `DATEDIFF(d1, d2)` (chú ý thứ tự `d1 - d2` tính bằng ngày), và gộp chuỗi nhóm bằng `GROUP_CONCAT(col SEPARATOR \', \')` (giới hạn mặc định chỉ **1024 byte** -> coi chừng bị cắt cụt nếu không tăng `group_concat_max_len`!).'
            ],
            syntax: "INSERT INTO tbl (id, ten, sl) VALUES (1, 'A', 5)\nON DUPLICATE KEY UPDATE ten = VALUES(ten), sl = sl + VALUES(sl);\nSELECT DATE_FORMAT(ngay, '%Y-%m'), GROUP_CONCAT(ten ORDER BY ten SEPARATOR ', ') FROM tbl GROUP BY 1;",
            parts: [
              ['ON DUPLICATE KEY UPDATE', 'Cập nhật tại chỗ an toàn nếu đụng PK hoặc UNIQUE key.'],
              ['GROUP_CONCAT(...)', 'Tương đương `STRING_AGG` ở PG; giới hạn mặc định 1024 bytes!'],
              ['DATE_FORMAT(d, \'%Y-%m\')', 'Tương đương `TO_CHAR(d, \'YYYY-MM\')` ở PG.']
            ],
            examples: [
              {
                title: 'Thống kê doanh thu và liệt kê đơn theo kênh trong MySQL',
                desc: 'Dùng SUM + COUNT + xếp giảm dần trên MySQL.',
                sql: `SELECT channel, COUNT(*) AS so_don, SUM(amount) AS tong_tien\nFROM de_orders\nWHERE status = 'COMPLETED' AND is_test = 0\nGROUP BY channel\nORDER BY tong_tien DESC;`
              }
            ],
            pitfalls: [
              'Bị cắt mất chuỗi trong `GROUP_CONCAT` mà không báo lỗi khi danh sách dài > 1024 ký tự! Khi dùng sản phẩm thật phải đặt `SET SESSION group_concat_max_len = 1000000;`.'
            ],
            tips: [
              'Khi migrate dữ liệu từ MySQL lên PostgreSQL Data Warehouse, chú ý đổi `0000-00-00` (MySQL zero-date hợp lệ ở bản cũ) sang `NULL` vì PostgreSQL sẽ báo lỗi nghiêm trọng với ngày `0000-00-00`!'
            ],
            practice: {
              title: 'Tổng hợp theo khách hàng trên MySQL',
              prompt: 'Thống kê số đơn COMPLETED (`is_test = 0`) và tổng tiền cho mỗi `user_id` trong `de_orders`, chỉ lấy user có tổng tiền >= 1500.',
              hint: 'JOIN hoặc GROUP BY user_id với HAVING SUM(amount) >= 1500.',
              sql: `SELECT user_id, COUNT(*) AS so_don, SUM(amount) AS tong_tien\nFROM de_orders\nWHERE status = 'COMPLETED' AND is_test = 0\nGROUP BY user_id\nHAVING SUM(amount) >= 1500\nORDER BY tong_tien DESC;`
            }
          }
        ]
      }
    ]
  },

  {
    id: 'pgis',
    name: 'PostGIS (Spatial Data Engineering)',
    badge: 'GIS & Maps',
    engine: 'pgis',
    desc: 'Làm chủ dữ liệu không gian trong PostgreSQL: SRID 4326 vs UTM 32648, GEOMETRY vs GEOGRAPHY (đo đúng mét thay vì độ!), ST_DWithin GiST Index & KNN.',
    groups: [
      {
        id: 'gis-core',
        name: 'Dạng 1 · Hệ tọa độ, GEOMETRY vs GEOGRAPHY & Đo đạc chuẩn Mét',
        summary: 'Tránh lỗi kinh điển tính khoảng cách ra "độ" thay vì "mét" và tối ưu lọc bán kính bằng ST_DWithin + Spatial Index.',
        lessons: [
          {
            id: 'gis-geom-geog',
            title: 'SRID 4326 vs 3857 vs 32648 & GEOMETRY vs GEOGRAPHY',
            lvl: 'Trung cấp',
            sample: 'hcm_gis',
            when: 'Tính khoảng cách shipper-khách hàng, diện tích quận/vùng, tìm cửa hàng trong bán kính X mét.',
            explain: [
              'Sai lầm số 1 khi học PostGIS: gọi `ST_Distance(a.geom, b.geom)` với dữ liệu GPS `SRID 4326`. Kết quả trả về **ĐỘ KINH/VĨ (degrees)** — không phải mét, và không thể nhân bừa cho 111.000 vì độ kinh tuyến co lại khi ra xa xích đạo!',
              'Cách giải chuẩn xác trong PostgreSQL/PostGIS:',
              '1) Ép sang **`::geography`**: `ST_Distance(a.geom::geography, b.geom::geography)` -> tính trên mặt cầu trái đất WGS84 và trả về **MÉT chuẩn** (diện tích `ST_Area` trả về **m²**)!',
              '2) Hoặc **`ST_Transform(geom, 32648)`** chiếu sang hệ tọa độ phẳng UTM Zone 48N (miền Nam VN) để tính hình học/Buffer phẳng bằng **MÉT** với tốc độ cực nhanh.'
            ],
            syntax: "ST_SetSRID(ST_MakePoint(kinh_do_x, vi_do_y), 4326)\nST_Distance(a.geom::geography, b.geom::geography) -- ra MÉT\nST_Area(poly::geography)                         -- ra m²\nST_Transform(geom, 32648)                        -- đổi sang hệ mét UTM 48N",
            parts: [
              ['Thứ tự (X, Y) = (Kinh độ, Vĩ độ)', 'Cẩn thận ngược với Google Maps (Lat, Lng)! Ở VN: Kinh độ ~106.7 đứng TRƯỚC, Vĩ độ ~10.7 đứng SAU!'],
              ['GEOMETRY vs GEOGRAPHY', 'GEOMETRY nhanh, đủ mọi hàm hình học nhưng 4326 tính bằng ĐỘ; GEOGRAPHY tính chính xác MÉT trên mặt cầu toàn cầu.'],
              ['SRID 4326 vs 3857 vs 32648', '4326 = GPS toàn cầu; 3857 = bản đồ Web Tile (méo khoảng cách!); 32648 = UTM mét khu vực TP.HCM.']
            ],
            examples: [
              {
                title: 'So sánh trực tiếp kết quả ĐỘ vs MÉT & tính diện tích khu vực (hcm_gis)',
                desc: 'Nạp mẫu Địa điểm TP.HCM (PostGIS) để thấy ngay sự khác biệt và xem trên tab Bản đồ.',
                sql: `SELECT a.ten AS diem_a, b.ten AS diem_b,\n  ROUND(ST_Distance(a.geom, b.geom)::numeric, 5) AS sai_vi_tinh_theo_do,\n  ROUND(ST_Distance(a.geom::geography, b.geom::geography)::numeric, 1) AS chuan_met\nFROM dia_diem a, dia_diem b\nWHERE a.id = 1 AND b.id > 1;`
              }
            ],
            pitfalls: [
              'Truyền ngược `(Vĩ độ 10.7, Kinh độ 106.7)` vào `ST_MakePoint(x, y)` khiến điểm bị ném ra ngoài đại dương châu Phi!',
              'Lưu cả Geo Data mà không khai báo SRID (để `0`) -> không thể ghép với lớp bản đồ khác hoặc đo `::geography`.'
            ],
            tips: [
              'Trong DE dùng PostGIS lưu bảng lớn toàn quốc: cứ lưu cột dạng `geometry(Point, 4326)`, đánh index GiST, khi cần đo mét hoặc tạo Buffer thì ép `::geography` (hoặc tạo index biểu thức trên `geom::geography`).'
            ],
            practice: {
              title: 'Tính diện tích các khu vực TP.HCM ra mét vuông và km²',
              prompt: 'Từ bảng `quan_hcm`, tính diện tích từng khu vực theo `m²` (`ST_Area(geom::geography)`) và `km²` làm tròn 2 chữ số.',
              hint: 'Chia m² cho 1000000.0 để ra km².',
              sql: `SELECT id, ten, geom,\n  ROUND(ST_Area(geom::geography)::numeric, 0) AS dien_tich_m2,\n  ROUND((ST_Area(geom::geography) / 1000000.0)::numeric, 2) AS dien_tich_km2\nFROM quan_hcm;`
            }
          },
          {
            id: 'gis-spatial-join',
            title: 'ST_DWithin (Spatial Index!), Spatial Join & Láng giềng gần nhất KNN (<->)',
            lvl: 'Data Engineer',
            sample: 'hcm_gis',
            when: 'Tìm tất cả tài xế trong bán kính 2km, gán điểm giao hàng thuộc Quận/Phường nào (Point-in-Polygon), hoặc tìm 3 cửa hàng gần nhất (KNN).',
            explain: [
              '**Tối ưu Spatial sống còn:** Không BAO GIỜ viết `WHERE ST_Distance(a, b) <= 1000` trên bảng lớn vì `ST_Distance` **không dùng được Spatial Index GiST** (nó đi tính khoảng cách tới tất cả mọi điểm trên trái đất rồi mới lọc!). Hãy luôn viết **`WHERE ST_DWithin(a.geom::geography, b.geom::geography, 1000)`** — dùng bounding box GiST nhanh gấp nghìn lần!',
              '**Toán tử KNN `<->`:** Để tìm 3 điểm gần nhất mà không cần lọc bán kính cứng, viết `ORDER BY geom <-> target_point LIMIT 3` -> PostGIS đọc thẳng trên cây index GiST R-Tree!'
            ],
            syntax: "SELECT ten FROM dia_diem\nWHERE ST_DWithin(geom::geography, ST_SetSRID(ST_MakePoint(106.698, 10.7725), 4326)::geography, 1000);\n-- KNN Top-3 điểm gần nhất:\nORDER BY geom <-> ST_SetSRID(ST_MakePoint(106.698, 10.7725), 4326) LIMIT 3;",
            parts: [
              ['ST_DWithin(a, b, d)', 'Kiểm tra khoảng cách <= d VÀ ăn Spatial Index GiST!'],
              ['ST_Within(pt, poly) / ST_Contains(poly, pt)', 'Spatial Join Point-in-Polygon: điểm nằm trong vùng nào.'],
              ['geom <-> điểm_gốc', 'Toán tử khoảng cách trên cây index tìm Nearest Neighbors siêu tốc.']
            ],
            examples: [
              {
                title: 'Gán địa điểm vào Quận tương ứng & vẽ vùng đệm trên Bản đồ Leaflet',
                desc: 'Chạy query xong bấm tab "Bản đồ" bên dưới để thấy cả vùng đa giác và các điểm!',
                sql: `SELECT d.ten AS dia_diem, COALESCE(q.ten, 'Ngoài vùng') AS thuoc_khu,\n  d.geom AS vi_tri,\n  ST_Buffer(d.geom::geography, 300)::geometry AS ban_kinh_300m\nFROM dia_diem d\nLEFT JOIN quan_hcm q ON ST_Within(d.geom, q.geom);`
              }
            ],
            pitfalls: [
              'Đa giác bị tự cắt nhau (self-intersection) làm `ST_Intersection` / `ST_Union` báo lỗi `TopologyException`! Hãy kiểm tra bằng `ST_IsValid(geom)` và tự sửa bằng `ST_MakeValid(geom)` trong bước Cleaning ETL!'
            ],
            tips: [
              'Mọi bảng hình học dùng Spatial Join cần có `CREATE INDEX ... USING gist (geom);` — không có GiST index, Spatial Join 10.000 điểm × 10.000 vùng sẽ chạy 100 triệu phép thử!'
            ],
            practice: {
              title: 'Tìm địa điểm trong bán kính 900m quanh Chợ Bến Thành',
              prompt: 'Dùng `ST_DWithin` với `::geography` tìm các địa điểm trong bán kính 900 mét từ điểm `Chợ Bến Thành` (hoặc tọa độ `106.6980, 10.7725`), hiển thị cả khoảng cách mét.',
              hint: 'Cross/Self join với dòng Chợ Bến Thành rồi lọc ST_DWithin(a.geom::geography, b.geom::geography, 900).',
              sql: `SELECT b.ten, b.geom,\n  ROUND(ST_Distance(a.geom::geography, b.geom::geography)::numeric, 1) AS cach_cho_met\nFROM dia_diem a\nJOIN dia_diem b ON b.id <> a.id\nWHERE a.ten = 'Chợ Bến Thành'\n  AND ST_DWithin(a.geom::geography, b.geom::geography, 900)\nORDER BY cach_cho_met;`
            }
          },
          {
            id: 'gis-de9im',
            title: 'Quan hệ không gian (DE-9IM): Intersects vs Contains vs Within vs Covers vs Touches',
            lvl: 'Trung cấp',
            sample: 'gis_logistics',
            when: 'Spatial Join gán đơn hàng vào vùng giao, kiểm tra tuyến đường cắt ngang vùng cấm, xử lý các điểm nằm **đúng trên đường biên**!',
            explain: [
              'Sự khác nhau thực tế đi làm hay bị sai sót ở **điểm nằm đúng trên biên (Boundary)**:',
              '- **`ST_Contains(poly, pt)` / `ST_Within(pt, poly)`**: trả về **`FALSE`** nếu điểm nằm đúng trên viền đa giác!',
              '- **`ST_Covers(poly, pt)` / `ST_CoveredBy(pt, poly)`**: trả về **`TRUE`** kể cả trên viền — **nên dùng `ST_Covers` thay `ST_Contains` khi chia vùng giao hàng** để không sót khách nằm sát ranh giới!',
              '- **`ST_Touches`**: chỉ chạm biên/đỉnh, không chồng phần bên trong. **`ST_Crosses`**: tuyến cắt xuyên vùng.'
            ],
            table: {
              headers: ['Hàm', 'Điểm ở biên đa giác?', 'Tình huống dùng'],
              rows: [
                ['ST_Intersects(a, b)', 'TRUE', 'Phổ biến nhất & ăn index GiST — có bất kỳ điểm chung nào'],
                ['ST_Contains(poly, pt)', 'FALSE', 'Nằm hẳn bên trong ruột đa giác'],
                ['ST_Covers(poly, pt)', 'TRUE', 'Gán đơn vào quận/vùng không sót ranh giới'],
                ['ST_Touches(a, b)', 'TRUE (chỉ biên)', 'Tìm 2 quận giáp ranh nhau'],
                ['ST_Crosses(line, poly)', 'N/A', 'Tìm tuyến đường đi cắt qua vùng cấm']
              ]
            },
            examples: [
              {
                title: 'So sánh trực tiếp ST_Contains vs ST_Covers trên điểm nằm đúng biên',
                desc: 'Chạy để thấy ngay sự khác biệt khi tọa độ trùng cạnh đa giác.',
                sql: `WITH poly AS (\n  SELECT ST_GeomFromText('POLYGON((106.68 10.76, 106.70 10.76, 106.70 10.78, 106.68 10.78, 106.68 10.76))', 4326) AS g\n),\npt AS (\n  SELECT ST_SetSRID(ST_MakePoint(106.68, 10.77), 4326) AS p\n)\nSELECT\n  ST_Contains(g, p) AS contains_tren_bien,\n  ST_Covers(g, p) AS covers_tren_bien,\n  ST_Intersects(g, p) AS intersects_tren_bien,\n  ST_Touches(g, p) AS touches_tren_bien\nFROM poly, pt;`
              }
            ],
            practice: {
              title: 'Tìm các tuyến đường đi qua vùng cấm (Vùng Cấm Chợ Lớn)',
              prompt: 'Dùng `ST_Intersects` (hoặc `ST_Crosses`) nối `tuyen_duong t` với `vung_giao v` có `v.loai = \'restricted\'`, trả về `t.ten, t.geom, v.ten AS vung_cam`.',
              hint: 'JOIN vung_giao v ON v.loai = \'restricted\' AND ST_Intersects(t.geom, v.geom).',
              sql: `SELECT t.ten, t.geom, v.ten AS vung_cam\nFROM tuyen_duong t\nJOIN vung_giao v ON v.loai = 'restricted' AND ST_Intersects(t.geom, v.geom);`
            }
          }
        ]
      },
      {
        id: 'gis-geom-ops',
        name: 'Dạng 2 · Tuyến đường (LineString), Sửa lỗi hình học & Cắt/Gộp vùng',
        summary: 'Xử lý đường đi, GPS bám tuyến, sửa Polygon lỗi self-intersection và kỹ thuật ST_Subdivide cho bảng polygon lớn.',
        lessons: [
          {
            id: 'gis-lines',
            title: 'LineString thực chiến: ST_Length, ST_ClosestPoint, ST_LineLocatePoint & ST_LineSubstring',
            lvl: 'Trung cấp',
            sample: 'gis_logistics',
            when: 'Map-matching điểm GPS shipper vào tuyến đường gần nhất, đo quãng đường đã đi được %, cắt lấy đoạn đường từ km 2 đến km 5.',
            explain: [
              '**`ST_ClosestPoint(line, pt)`**: chiếu vuông góc điểm `pt` xuống điểm gần nhất trên tuyến `line` (vẽ lên bản đồ cực dễ hiểu!).',
              '**`ST_LineLocatePoint(line, pt)`**: trả về tỷ lệ `[0..1]` xem điểm đó nằm ở bao nhiêu phần trăm dọc tuyến (vd. `0.42` = đi được 42% quãng đường).',
              '**`ST_LineSubstring(line, start_frac, end_frac)`**: cắt lấy đúng một khúc tuyến đường từ tỷ lệ `0.2` tới `0.7`!'
            ],
            syntax: "SELECT ST_Length(geom::geography) AS dai_met,\n  ST_ClosestPoint(geom, diem) AS diem_chieu,\n  ST_LineLocatePoint(geom, diem) AS ty_le_tuyen,\n  ST_LineSubstring(geom, 0.2, 0.7) AS doan_giua\nFROM tuyen_duong;",
            examples: [
              {
                title: 'Chiếu điểm đơn hàng vào tuyến Q1 → Bình Thạnh & xem trên Bản đồ',
                desc: 'Chạy rồi mở tab Bản đồ để thấy tuyến gốc, đơn hàng và điểm chiếu vuông góc!',
                sql: `SELECT d.khach_hang,\n  ROUND((ST_LineLocatePoint(t.geom, d.geom) * 100)::numeric, 1) AS phan_tram_tuyen,\n  ROUND(ST_Distance(t.geom::geography, d.geom::geography)::numeric, 1) AS cach_tuyen_met,\n  t.geom AS tuyen,\n  d.geom AS don_hang,\n  ST_ClosestPoint(t.geom, d.geom) AS diem_bam_tuyen\nFROM tuyen_duong t\nJOIN diem_giao d ON d.order_id = 7\nWHERE t.id = 1;`
              }
            ],
            pitfalls: [
              'Đừng gọi `ST_LineLocatePoint` trên `MultiLineString` — sẽ báo lỗi! Cần dùng `ST_LineMerge()` hoặc `ST_Dump()` tách về `LineString` đơn trước.'
            ],
            practice: {
              title: 'Tính chiều dài (km) các tuyến đường trong tuyen_duong',
              prompt: 'Trả về `id, ten, geom` và `chieu_dai_km` (tính bằng `ST_Length(geom::geography) / 1000.0` làm tròn 2 chữ số) sắp xếp dài nhất lên đầu.',
              hint: 'Nhớ ép `::numeric` trước `ROUND(..., 2)`.',
              sql: `SELECT id, ten, geom,\n  ROUND((ST_Length(geom::geography) / 1000.0)::numeric, 2) AS chieu_dai_km\nFROM tuyen_duong\nORDER BY chieu_dai_km DESC;`
            }
          },
          {
            id: 'gis-valid',
            title: 'Làm sạch hình học: ST_IsValid, ST_IsValidReason, ST_MakeValid & ST_Simplify',
            lvl: 'Data Engineer',
            sample: 'gis_logistics',
            when: 'Khi chạy `ST_Union` / `ST_Intersection` bị văng `TopologyException` do file shapefile/GeoJSON người dùng vẽ bị tự cắt (bowtie)!',
            explain: [
              'Trong bộ dữ liệu `gis_logistics` có cố tình cài sẵn 1 đa giác lỗi: **`Vùng Lỗi Self-Intersect`** (hình nơ thắt cổ chai tự cắt ở giữa).',
              'Quy trình Cleaning ETL chuẩn cho bảng polygon:',
              '1) Rà soát: `WHERE NOT ST_IsValid(geom)` kèm `ST_IsValidReason(geom)` để biết đỉnh nào bị lỗi.',
              '2) Sửa: **`ST_MakeValid(geom)`** (thường tách thành `MultiPolygon` hoặc `GeometryCollection` -> dùng thêm `ST_CollectionExtract(ST_MakeValid(geom), 3)` để chắc chắn chỉ lấy `Polygon`).',
              '3) Nén bớt đỉnh cho bản đồ web mượt hơn: `ST_SimplifyPreserveTopology(geom, 0.0001)`.'
            ],
            syntax: "SELECT ten, ST_IsValid(geom), ST_IsValidReason(geom),\n  ST_CollectionExtract(ST_MakeValid(geom), 3) AS da_sua\nFROM vung_giao WHERE NOT ST_IsValid(geom);",
            examples: [
              {
                title: 'Phát hiện & sửa trực tiếp vùng tự cắt trong bảng vung_giao',
                desc: 'So sánh đa giác trước và sau khi qua ST_MakeValid trên Bản đồ.',
                sql: `SELECT ten, ST_IsValid(geom) AS truoc_hop_le,\n  ST_IsValidReason(geom) AS ly_do_loi,\n  ST_IsValid(ST_MakeValid(geom)) AS sau_hop_le,\n  ST_GeometryType(ST_MakeValid(geom)) AS kieu_sau_sua,\n  ST_CollectionExtract(ST_MakeValid(geom), 3) AS hinh_da_sua\nFROM vung_giao;`
              }
            ],
            practice: {
              title: 'Lọc ra tên các vùng không hợp lệ và tính diện tích (m²) sau khi ST_MakeValid',
              prompt: 'Từ `vung_giao`, lọc các vùng có `NOT ST_IsValid(geom)`, trả về `ten`, `ST_IsValidReason(geom) AS ly_do`, và diện tích `m²` của hình đã sửa `ST_CollectionExtract(ST_MakeValid(geom), 3)::geography` làm tròn 0 chữ số.',
              hint: 'Dùng WHERE NOT ST_IsValid(geom) và ST_Area(...::geography).',
              sql: `SELECT ten, ST_IsValidReason(geom) AS ly_do,\n  ROUND(ST_Area(ST_CollectionExtract(ST_MakeValid(geom), 3)::geography)::numeric, 0) AS dien_tich_m2\nFROM vung_giao\nWHERE NOT ST_IsValid(geom);`
            }
          },
          {
            id: 'gis-overlay',
            title: 'Cắt/Gộp vùng: ST_Union (Dissolve), ST_Intersection, ST_Difference & ST_Subdivide',
            lvl: 'Data Engineer',
            sample: 'gis_logistics',
            when: 'Tính % diện tích Quận 1 chồng lấn với Vùng Q3-Bình Thạnh, gộp nhiều phường thành 1 quận (`Dissolve`), hoặc tăng tốc join polygon khổng lồ bằng `ST_Subdivide`.',
            explain: [
              '**`ST_Intersection(a, b)`**: trả về phần hình giao nhau (để tính `diện tích chồng lấn`).',
              '**`ST_Difference(a, b)`**: lấy hình `a` khoét bỏ phần bị `b` che.',
              '**`ST_Union(geom)`** (aggregate): gộp nhiều đa giác thành 1 hình duy nhất (nhớ lọc `ST_IsValid(geom)` hoặc bọc `ST_MakeValid` trước!).',
              '**`ST_Subdivide(geom, 256)`**: chiêu tối ưu cực mạnh khi đi làm — chia nhỏ 1 đa giác tỉnh/quốc gia có 50.000 đỉnh thành các mảnh <= 256 đỉnh có bbox nhỏ để Spatial Join nhanh gấp **10–100 lần**!'
            ],
            syntax: "SELECT a.ten, b.ten,\n  ST_Intersection(a.geom, b.geom) AS phan_giao,\n  ST_Area(ST_Intersection(a.geom, b.geom)::geography) AS m2_giao\nFROM vung_giao a JOIN vung_giao b ON a.id < b.id AND ST_Intersects(a.geom, b.geom)\nWHERE ST_IsValid(a.geom) AND ST_IsValid(b.geom);",
            examples: [
              {
                title: 'Tính phần chồng lấn giữa Vùng Q1 Lõi & Vùng Q3-Bình Thạnh',
                desc: 'Mở tab Bản đồ để nhìn trực tiếp mảng giao nhau giữa 2 vùng!',
                sql: `SELECT a.ten AS vung_a, b.ten AS vung_b,\n  ROUND((ST_Area(ST_Intersection(a.geom, b.geom)::geography) / ST_Area(a.geom::geography) * 100)::numeric, 1) AS pct_a_bi_chong,\n  a.geom AS hinh_a, b.geom AS hinh_b,\n  ST_Intersection(a.geom, b.geom) AS phan_giao\nFROM vung_giao a\nJOIN vung_giao b ON a.id = 1 AND b.id = 2;`
              }
            ],
            practice: {
              title: 'Gộp (Dissolve) 2 vùng giao chuẩn thành 1 vùng phủ tổng',
              prompt: 'Từ `vung_giao` lọc `loai = \'standard\'`, dùng `ST_Union(geom)` gộp thành 1 hình và tính tổng diện tích `km²` làm tròn 2 chữ số.',
              hint: 'SELECT ST_Union(geom) AS vung_tong, ROUND((ST_Area(ST_Union(geom)::geography) / 1000000.0)::numeric, 2) AS km2 FROM vung_giao WHERE loai = \'standard\';',
              sql: `SELECT ST_Union(geom) AS vung_tong,\n  ROUND((ST_Area(ST_Union(geom)::geography) / 1000000.0)::numeric, 2) AS km2\nFROM vung_giao\nWHERE loai = 'standard';`
            }
          }
        ]
      },
      {
        id: 'gis-prod',
        name: 'Dạng 3 · Spatial Index thật, Grid Heatmap & GeoJSON ETL',
        summary: 'Tối ưu EXPLAIN ANALYZE trên 2.000 điểm GPS, tránh bẫy cast ::geography mất GiST index, và nạp/xuất GeoJSON.',
        lessons: [
          {
            id: 'gis-index-plan',
            title: 'Bẫy mất GiST Index khi ép ::geography & đọc EXPLAIN trên 2.000 điểm GPS',
            lvl: 'Data Engineer',
            sample: 'gis_logistics',
            when: 'Đã tạo `CREATE INDEX ... USING gist(geom)` nhưng query `ST_DWithin(geom::geography, ..., 500)` vẫn chạy `Seq Scan` cực chậm!',
            explain: [
              '**Bẫy lớn nhất khi đi làm PostGIS:** Index tạo trên cột `geom` (`geometry`) **KHÔNG dùng được** cho biểu thức `geom::geography`! PostgreSQL xem `geom::geography` là một biểu thức khác kiểu.',
              'Cách khắc phục chuẩn Production (đã tạo sẵn trong bảng `gps_shipper` của mẫu `gis_logistics`):',
              '```sql\nCREATE INDEX idx_gps_geog ON gps_shipper USING gist ((geom::geography));\n```\nChú ý **cặp ngoặc kép `((geom::geography))`** — sau đó `EXPLAIN (ANALYZE, BUFFERS)` sẽ chuyển hẳn sang `Index Scan using idx_gps_geog`!'
            ],
            syntax: "CREATE INDEX idx_gps_geom ON gps_shipper USING gist (geom);\nCREATE INDEX idx_gps_geog ON gps_shipper USING gist ((geom::geography));\nANALYZE gps_shipper;\nEXPLAIN (ANALYZE, BUFFERS)\nSELECT * FROM gps_shipper WHERE ST_DWithin(geom::geography, ST_SetSRID(ST_MakePoint(106.70, 10.775), 4326)::geography, 400);",
            examples: [
              {
                title: 'So sánh EXPLAIN ANALYZE: ST_DWithin (ăn index GiST!) vs ST_Distance (Seq Scan!)',
                desc: 'Chạy để xem Visual Plan hiện Index Scan trên idx_gps_geog.',
                sql: `EXPLAIN (ANALYZE, BUFFERS)\nSELECT ping_id, shipper_id, geom\nFROM gps_shipper\nWHERE ST_DWithin(\n  geom::geography,\n  ST_SetSRID(ST_MakePoint(106.7009, 10.7769), 4326)::geography,\n  400\n);`
              }
            ],
            pitfalls: [
              'Quên chạy `ANALYZE tbl;` sau khi bulk load hàng chục nghìn điểm GPS -> planner ước lượng sai số dòng nên bỏ qua GiST index!'
            ],
            practice: {
              title: 'Đếm số điểm GPS trong bán kính 500m quanh Hub Quận 1 (ăn index GiST)',
              prompt: 'Dùng `ST_DWithin` với `::geography` đếm số `ping_id` (`so_ping`) và số `shipper_id` khác nhau (`so_shipper`) của `gps_shipper` cách `Hub Quận 1` (`kho_hang.id = 1`) không quá 500m.',
              hint: 'JOIN kho_hang k ON k.id = 1 AND ST_DWithin(g.geom::geography, k.geom::geography, 500).',
              sql: `SELECT COUNT(*) AS so_ping, COUNT(DISTINCT g.shipper_id) AS so_shipper\nFROM gps_shipper g\nJOIN kho_hang k ON k.id = 1\n  AND ST_DWithin(g.geom::geography, k.geom::geography, 500);`
            }
          },
          {
            id: 'gis-geojson-grid',
            title: 'GeoJSON ETL (jsonb_array_elements) & Gom lưới Heatmap (ST_SnapToGrid)',
            lvl: 'Data Engineer',
            sample: 'gis_logistics',
            when: 'Nhận payload API/file dạng GeoJSON `FeatureCollection` cần bung thành dòng lưu bảng PostGIS, hoặc gom 2.000 điểm GPS thành ô lưới đếm mật độ (Heatmap).',
            explain: [
              '**Bung GeoJSON FeatureCollection bằng SQL thuần:** dùng `jsonb_array_elements(doc->\'features\')` kết hợp `ST_SetSRID(ST_GeomFromGeoJSON(feat->\'geometry\'), 4326)`. (Ngoài ra bạn có thể **kéo-thả thẳng file `.geojson`** vào cửa sổ SQLab để nhập tự động!)',
              '**Gom lưới mật độ nhanh:** `ST_SnapToGrid(geom, 0.005)` (lưới ~500m tại xích đạo) giúp gom hàng nghìn điểm GPS thành từng ô vuông đếm mật độ ngay trong SQL!'
            ],
            syntax: "SELECT ST_SnapToGrid(geom, 0.008) AS o_luoi, COUNT(*) AS mat_do\nFROM gps_shipper GROUP BY 1 ORDER BY mat_do DESC;",
            examples: [
              {
                title: 'Gom 2.000 điểm GPS thành ô lưới mật độ (xem trên Bản đồ)',
                desc: 'Dùng ST_Envelope(ST_Buffer(...)) hoặc ST_SnapToGrid đếm mật độ mỗi ô.',
                sql: `SELECT ST_SnapToGrid(geom, 0.01) AS tam_o,\n  COUNT(*) AS so_ping,\n  COUNT(DISTINCT shipper_id) AS so_shipper\nFROM gps_shipper\nGROUP BY 1\nORDER BY so_ping DESC\nLIMIT 30;`
              }
            ],
            practice: {
              title: 'Xuất danh sách Hub thành 1 GeoJSON FeatureCollection duy nhất',
              prompt: 'Từ `kho_hang`, gom toàn bộ dòng thành 1 đối tượng `FeatureCollection` bằng `jsonb_build_object` + `jsonb_agg` + `ST_AsGeoJSON(geom)::jsonb`.',
              hint: "jsonb_build_object('type','FeatureCollection','features', jsonb_agg(...)).",
              sql: `SELECT jsonb_build_object(\n  'type', 'FeatureCollection',\n  'features', jsonb_agg(\n    jsonb_build_object(\n      'type', 'Feature',\n      'geometry', ST_AsGeoJSON(geom)::jsonb,\n      'properties', jsonb_build_object('id', id, 'ten', ten, 'loai', loai)\n    )\n  )\n) AS geojson\nFROM kho_hang;`
            }
          }
        ]
      }
    ]
  },

  {
    id: 'compare',
    name: 'So sánh & Phỏng vấn DE',
    badge: 'Cheatsheet Vàng',
    engine: 'pg',
    desc: 'Bảng đối chiếu cú pháp nhanh giữa PostgreSQL, DuckDB, SQLite, MySQL và tổng hợp phân biệt các cặp khái niệm hay bị hỏi nhất khi phỏng vấn Data Engineer.',
    groups: [
      {
        id: 'cmp-matrix',
        name: 'Dạng 1 · Rosetta Stone: Đối chiếu Đa ngôn ngữ SQL',
        summary: 'Bảng tra cứu tức thì khi chuyển code giữa PostgreSQL, DuckDB, SQLite và MySQL.',
        lessons: [
          {
            id: 'cmp-dialects',
            title: 'Bảng đối chiếu cú pháp: PostgreSQL ↔ DuckDB ↔ SQLite ↔ MySQL',
            lvl: 'Trung cấp',
            when: 'Dùng mỗi khi cần dịch query từ MySQL/SQLite sang PostgreSQL, hoặc tận dụng cú pháp ngắn hơn khi dùng DuckDB.',
            explain: [
              '80% nền tảng SQL (`SELECT, JOIN, GROUP BY, CTE, Window Functions`) giống hệt nhau trên cả 4 hệ. 20% khác biệt rơi đúng vào: khóa tự tăng, ngày giờ, tách/gộp chuỗi, bóc JSON, UPSERT và lọc Window.',
              'Hiểu rõ bảng đối chiếu này giúp bạn dùng chung 1 tư duy mà code được trên mọi hệ CSDL lẫn BigQuery / Snowflake / Spark SQL.'
            ],
            table: {
              headers: ['Tác vụ', 'PostgreSQL', 'DuckDB', 'SQLite', 'MySQL'],
              rows: [
                ['Khóa tự tăng', 'GENERATED ALWAYS AS IDENTITY / SERIAL', 'CREATE SEQUENCE / INTEGER', 'INTEGER PRIMARY KEY', 'AUTO_INCREMENT'],
                ['Cắt mốc tháng', "DATE_TRUNC('month', dt)", "DATE_TRUNC('month', dt)", "STRFTIME('%Y-%m-01', dt)", "DATE_FORMAT(dt, '%Y-%m-01')"],
                ['Gộp chuỗi nhóm', "STRING_AGG(col, ', ')", "STRING_AGG(col, ', ')", "GROUP_CONCAT(col, ', ')", "GROUP_CONCAT(col SEPARATOR ', ')"],
                ['Top-1 mỗi nhóm', 'DISTINCT ON (k) / ROW_NUMBER()', 'QUALIFY / ARG_MAX() / DISTINCT ON', 'ROW_NUMBER() trong CTE', 'ROW_NUMBER() trong CTE (8.0+)'],
                ['Bóc chuỗi JSON', "j->>'key'", "j->>'key' / json_extract_string", "JSON_EXTRACT(j, '$.key') / ->>", "j->>'$.key'"],
                ['UPSERT an toàn', 'ON CONFLICT (id) DO UPDATE', 'ON CONFLICT DO UPDATE', 'ON CONFLICT DO UPDATE (tránh REPLACE!)', 'ON DUPLICATE KEY UPDATE'],
                ['Phân tích bảng', 'EXPLAIN (ANALYZE, BUFFERS)', 'SUMMARIZE tbl; / EXPLAIN ANALYZE', 'EXPLAIN QUERY PLAN', 'EXPLAIN ANALYZE (8.0+)']
              ]
            },
            examples: [
              {
                title: 'Kiểm tra mẫu SQL viết chuẩn ANSI chạy mượt trên cả PG, DuckDB & SQLite',
                desc: 'Dùng CTE + COALESCE + CASE WHEN + ROW_NUMBER() chuẩn chung không phụ thuộc dialect riêng.',
                sql: `WITH clean_orders AS (\n  SELECT order_id, user_id, product_cat, amount, order_date\n  FROM de_orders\n  WHERE status = 'COMPLETED' AND is_test = 0\n),\nranked AS (\n  SELECT *, ROW_NUMBER() OVER (PARTITION BY product_cat ORDER BY amount DESC, order_id) AS rn\n  FROM clean_orders\n)\nSELECT product_cat, order_id, amount FROM ranked WHERE rn = 1;`
              }
            ],
            tips: [
              'Khi cần code di động chạy tốt trên nhiều engine: chọn `COALESCE` (thay `IFNULL`), `CAST(x AS ...)` (nếu chạy ngoài PG), `NOT EXISTS` (thay `NOT IN`), và `ROW_NUMBER()` trong CTE (khi không chắc engine hỗ trợ `QUALIFY` / `DISTINCT ON`).'
            ]
          }
        ]
      },
      {
        id: 'cmp-interview',
        name: 'Dạng 2 · Phân biệt nhanh các khái niệm Phỏng vấn Data Engineer',
        summary: 'Tóm tắt gọn từng cặp khái niệm hay gây lú lẫn để trả lời phỏng vấn sắc bén và chọn đúng công cụ khi thiết kế pipeline.',
        lessons: [
          {
            id: 'cmp-concepts',
            title: 'Phân biệt nhanh: UNION vs UNION ALL, DELETE vs TRUNCATE, EXISTS vs IN, View vs MatView',
            lvl: 'Data Engineer',
            when: 'Ôn nhanh trước khi đi phỏng vấn Data Engineer / Analytics Engineer hoặc review PR tối ưu SQL.',
            explain: [
              '1) **`UNION` vs `UNION ALL`**: `UNION` tự khử trùng nên phải **SORT / HASH toàn bộ kết quả** (rất tốn RAM & CPU!). Khi biết chắc các nhánh không trùng hoặc cần giữ tất cả dòng -> **LUÔN dùng `UNION ALL`**.',
              '2) **`DELETE` vs `TRUNCATE` vs `DROP`**: `DELETE` xóa từng dòng kèm log hoàn tác từng row (chậm trên triệu dòng, vẫn giữ nguyên dung lượng trống/dead tuples -> cần VACUUM). `TRUNCATE` giải phóng nguyên page dữ liệu trong tích tắc (gần như O(1), reset storage), nhưng không có `WHERE`. `DROP` xóa bay cả cấu trúc bảng.',
              '3) **`IN` vs `EXISTS`**: `EXISTS` dừng ngay lập tức ở dòng khớp đầu tiên (short-circuit) và AN TOÀN 100% trước giá trị `NULL` khi dùng `NOT EXISTS`, trong khi `NOT IN` gặp 1 `NULL` là trả rỗng toàn bộ!'
            ],
            table: {
              headers: ['Cặp so sánh', 'Khác biệt cốt lõi', 'Khi nào ưu tiên cái nào?'],
              rows: [
                ['UNION vs UNION ALL', 'UNION loại dòng trùng (Sort/Hash); UNION ALL giữ nguyên', '95% trường hợp DE dùng UNION ALL cho nhanh & không mất dòng'],
                ['DELETE vs TRUNCATE', 'DELETE xóa theo dòng (có WHERE, sinh dead tuples); TRUNCATE xóa sạch toàn bảng tức thì', 'Dọn sạch bảng Staging/Temp luôn dùng TRUNCATE!'],
                ['EXISTS vs IN / NOT IN', 'EXISTS kiểm tra tồn tại true/false; NOT IN chết nếu có NULL', 'Luôn dùng NOT EXISTS khi lọc tập hợp không nằm trong bảng khác'],
                ['CTE vs Temp Table', 'CTE chỉ sống trong 1 câu query; Temp Table sống hết phiên & đánh Index được', 'Logic dài/tái sử dụng nhiều câu sau hoặc cần Index lớn -> tạo TEMP TABLE'],
                ['View vs Materialized View', 'View lưu câu SQL; MatView lưu kết quả cứng trên ổ đĩa', 'Dashboard chậm hay query lặp lại -> dùng Materialized View + Refresh định kỳ']
              ]
            },
            examples: [
              {
                title: 'Checklist Tự Review SQL trước khi đẩy Pipeline lên Production',
                desc: 'Chạy 1 query chuẩn mẫu kết hợp CTE + NOT EXISTS + UNION ALL.',
                sql: `-- Mẫu query sạch chuẩn Production: không SELECT *, lọc sớm ở WHERE, chống NULL ở NOT EXISTS\nWITH active_users AS (\n  SELECT user_id, LOWER(TRIM(email)) AS clean_email\n  FROM de_users\n  WHERE EXISTS (SELECT 1 FROM de_orders o WHERE o.user_id = de_users.user_id AND o.status = 'COMPLETED')\n),\ninactive_users AS (\n  SELECT user_id, LOWER(TRIM(email)) AS clean_email\n  FROM de_users u\n  WHERE NOT EXISTS (SELECT 1 FROM de_orders o WHERE o.user_id = u.user_id AND o.status = 'COMPLETED')\n)\nSELECT 'Co don' AS nhom, user_id, clean_email FROM active_users\nUNION ALL\nSELECT 'Chua co don' AS nhom, user_id, clean_email FROM inactive_users;`
              }
            ],
            pitfalls: [
              'Dùng `SELECT *` trong view hoặc bảng Fact Production -> khi bảng nguồn thêm/đổi thứ tự cột sẽ làm sập pipeline upstream!'
            ],
            tips: [
              '7 tiêu chí vàng DE: (1) Idempotent khi retry, (2) Không dùng SELECT *, (3) Không bọc cột Index/Partition vào hàm trong WHERE, (4) Dùng NOT EXISTS thay NOT IN, (5) Anti-fanout: aggregate cùng grain trước khi JOIN, (6) Money = NUMERIC + Timestamp = TIMESTAMPTZ, (7) Kiểm tra EXPLAIN (ANALYZE, BUFFERS).'
            ]
          }
        ]
      }
    ]
  }
];
