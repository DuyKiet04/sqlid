'use strict';
/* PostGIS Đợt 1: Full kiến thức & 45 bài tập (Level 1, Level 2, Level 3) — chuẩn LeetCode chi tiết từng gạch đầu dòng */

window.PRACTICE_CHUNKS['gis-01-03'] = {
  theory: {
    1: {
      headline: 'Level 1 · PostGIS Foundation & GIS Concepts (Nền tảng GIS & Spatial DB)',
      sections: [
        {
          title: '1. GIS, Vector vs Raster & Vai trò của PostGIS',
          table: {
            headers: ['Khái niệm', 'Ý nghĩa thực tế', 'Ví dụ TP.HCM'],
            rows: [
              ['Vector: Point', 'Đối tượng vị trí rời rạc (0 chiều)', 'Bệnh viện, cửa hàng, điểm GPS shipper'],
              ['Vector: LineString', 'Tuyến / mạng lưới (1 chiều)', 'Tuyến đường Nguyễn Huệ, sông Sài Gòn'],
              ['Vector: Polygon', 'Vùng / ranh giới khép kín (2 chiều)', 'Phường Bến Nghé, vùng ngập, thửa đất'],
              ['Multi* / Collection', 'Gom nhiều hình cùng/khác loại vào 1 dòng', 'MultiPolygon cho quận có đảo/tách mảnh'],
              ['Raster', 'Lưới pixel đều nhau (ảnh vệ tinh, DEM)', 'Bản đồ độ cao, nhiệt độ bề mặt']
            ]
          },
          paragraphs: [
            '**PostGIS** là extension biến **PostgreSQL** thành một Spatial Database thực thụ: lưu cột `geometry`/`geography`, đánh **GiST Spatial Index**, thực hiện phép đo/chồng lớp/validation ngay bằng SQL, và kết nối trực tiếp với **QGIS, DBeaver, GeoPandas, GeoServer**.'
          ]
        },
        {
          title: '2. Các định dạng dữ liệu GIS phổ biến',
          table: {
            headers: ['Định dạng', 'Ưu điểm', 'Lưu ý thực tế'],
            rows: [
              ['GeoPackage (`.gpkg`)', '1 file SQLite hiện đại, hỗ trợ nhiều layer, không giới hạn 2GB', 'Nên ưu tiên thay thế Shapefile!'],
              ['GeoJSON (`.geojson`)', 'Text JSON dễ đọc, chuẩn WebGIS/API (mặc định `4326`)', 'Nặng nếu >50MB; tốt cho API & Leaflet'],
              ['Shapefile (`.shp`)', 'Phổ biến lâu đời ở cơ quan nhà nước', 'Gồm nhiều file rời, tên cột tối đa 10 ký tự, giới hạn 2GB'],
              ['GeoTIFF (`.tif`)', 'Chuẩn cho dữ liệu Raster (DEM, ảnh vệ tinh)', 'Nạp PG Server bằng `raster2pgsql`'],
              ['CSV tọa độ', 'Nhẹ, dễ trao đổi', 'Cần kiểm kỹ thứ tự `(lon, lat)` và SRID khi import']
            ]
          }
        },
        {
          title: '3. Các bảng/hàm hệ thống đầu tiên cần biết trong PostGIS',
          code: "-- Kiểm tra phiên bản PostGIS & danh sách các lớp không gian hiện có\nSELECT postgis_lib_version();\nSELECT f_table_name, f_geometry_column, srid, type\nFROM geometry_columns\nWHERE f_table_schema = 'public'\nORDER BY f_table_name;"
        }
      ]
    },
    2: {
      headline: 'Level 2 · PostGIS Data Types, Geometry vs Geography & Hệ tọa độ (CRS / SRID)',
      sections: [
        {
          title: '1. So sánh geometry vs geography (câu hỏi phỏng vấn số 1)',
          table: {
            headers: ['Tiêu chí', 'geometry (Phẳng 2D)', 'geography (Mặt cầu WGS84)'],
            rows: [
              ['Đơn vị đo', 'Theo CRS (`4326` = **ĐỘ**, `32648` = **mét**)', 'Luôn là **mét** (`ST_Area` = `m²`)'],
              ['Độ chính xác', 'Rất chuẩn trong vùng nhỏ khi chiếu UTM', 'Chuẩn toàn cầu trên ellipsoid WGS84'],
              ['Tốc độ & hàm hỗ trợ', 'Rất nhanh, hỗ trợ **đủ 100%** hàm PostGIS', 'Chậm hơn nhẹ, ít hàm hơn (không có `ST_Union` đầy đủ)']
            ]
          },
          paragraphs: [
            '**Mẹo thực chiến TP.HCM / Việt Nam**: lưu cột gốc là `geometry(Point/Polygon, 4326)` để tương thích WebGIS/Leaflet; khi đo khoảng cách/diện tích thì **cast `::geography`** (hoặc **`ST_Transform(geom, 32648)`** — UTM Zone 48N cho TP.HCM/miền Nam!).'
          ]
        },
        {
          title: '2. Bẫy kinh điển: ST_SetSRID vs ST_Transform & Thứ tự (lon, lat)',
          bullets: [
            '**`ST_SetSRID(geom, 4326)`**: **CHỈ DÁN NHÃN** SRID (KHÔNG đổi con số tọa độ!). Dùng khi hình mới tạo/import có `SRID = 0`.',
            '**`ST_Transform(geom, 32648)`**: **BIẾN ĐỔI TOÁN HỌC** tọa độ từ hệ cũ (vd `4326`) sang hệ mới (`32648` mét!). Đòi hỏi hình đã có `SRID ≠ 0`.',
            '**Thứ tự BẮT BUỘC trong PostGIS**: **`ST_MakePoint(longitude, latitude)`** → TP.HCM là **`(106.70, 10.78)`**, KHÔNG phải `(10.78, 106.70)` (đảo lại là rơi xuống biển Somali!).'
          ],
          code: "SELECT ST_AsText(ST_SetSRID(ST_MakePoint(106.7009, 10.7769), 4326)) AS wkt_4326,\n  ST_AsText(ST_Transform(ST_SetSRID(ST_MakePoint(106.7009, 10.7769), 4326), 32648)) AS wkt_utm48n;"
        },
        {
          title: '3. Các định dạng chuyển đổi: WKT, EWKT, WKB, GeoJSON & Z/M',
          table: {
            headers: ['Hàm đọc (vào DB)', 'Hàm xuất (ra ngoài)', 'Ví dụ'],
            rows: [
              ['ST_GeomFromText(wkt, srid)', 'ST_AsText(geom)', 'POINT(106.7 10.78)'],
              ['ST_GeomFromEWKT(ewkt)', 'ST_AsEWKT(geom)', 'SRID=4326;POINT(106.7 10.78)'],
              ['ST_GeomFromWKB(bytea)', 'ST_AsBinary(geom)', 'Dạng nhị phân gọn (QGIS/GeoPandas)'],
              ['ST_GeomFromGeoJSON(json)', 'ST_AsGeoJSON(geom)', '{"type":"Point","coordinates":[106.7,10.78]}']
            ]
          }
        }
      ]
    },
    3: {
      headline: 'Level 3 · Spatial SQL & Measurement (Quan hệ không gian & Đo đạc chuẩn)',
      sections: [
        {
          title: '1. Các Spatial Predicates cốt lõi & Bẫy điểm nằm trên biên',
          table: {
            headers: ['Hàm', 'Ý nghĩa', 'Điểm nằm ĐÚNG TRÊN BIÊN polygon?'],
            rows: [
              ['ST_Intersects(a, b)', 'Có bất kỳ phần nào chung nhau', '**TRUE** (dùng nhiều nhất!)'],
              ['ST_Contains(poly, pt)', 'poly bao trọn pt (pt nằm bên trong interior)', '**FALSE!** (bẫy kinh điển!)'],
              ['ST_Within(pt, poly)', 'Nghịch đảo của ST_Contains', '**FALSE!**'],
              ['ST_Covers(poly, pt)', 'poly phủ kín pt (kể cả biên)', '**TRUE**'],
              ['ST_Touches(a, b)', 'Chỉ chạm biên, không đè interior', 'Dùng tìm phường giáp ranh'],
              ['ST_Crosses(line, poly)', 'Đường cắt ngang qua vùng', 'Dùng tìm tuyến đi qua phường'],
              ['ST_Overlaps(a, b)', 'Cùng chiều & đè một phần nhau', 'Dùng bắt 2 phường chồng lấn']
            ]
          }
        },
        {
          title: '2. Đo đạc chính xác & Bẫy ST_Distance vs ST_DWithin',
          bullets: [
            'Trên `SRID 4326`, **`ST_Distance(a, b)`** trả về **ĐỘ (degrees)** — **KHÔNG phải mét!** Muốn mét phải dùng **`::geography`** hoặc **`ST_Transform(..., 32648)`**.',
            'Lọc bán kính 1km **tuyệt đối KHÔNG** viết `WHERE ST_Distance(a::geography, b::geography) <= 1000` (không ăn GiST Index!). Luôn dùng **`WHERE ST_DWithin(a::geography, b::geography, 1000)`**.',
            'Toán tử **`&&`** lọc nhanh bằng Bounding Box (hộp bao), **`<->`** sắp xếp khoảng cách **KNN** ăn trực tiếp GiST Index trong `ORDER BY ... LIMIT N`!'
          ],
          code: "-- Tìm mọi tiện ích trong bán kính 1 km từ Chợ Bến Thành (fac_id = 4)\nSELECT f.fac_id, f.fac_name,\n  ROUND(ST_Distance(f.geom::geography, h.geom::geography)::numeric, 1) AS dist_m\nFROM facilities f\nJOIN facilities h ON h.fac_id = 4\nWHERE f.fac_id <> 4 AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\n  AND ST_DWithin(f.geom::geography, h.geom::geography, 1000)\nORDER BY dist_m ASC;"
        },
        {
          title: '3. Edge cases bắt buộc luôn kiểm tra trong Spatial SQL',
          paragraphs: [
            'Luôn phòng thủ 3 ca bẩn: **`geom IS NOT NULL`**, **`NOT ST_IsEmpty(geom)`** (bởi `POINT EMPTY` không phải `NULL` nhưng `ST_X` sẽ trả `NULL`!), và **`ST_IsValid(geom)`** (polygon tự cắt gây sai diện tích hoặc lỗi `TopologyException`).'
          ]
        }
      ]
    }
  },

  problems: [
    /* ================= LEVEL 1: POSTGIS FOUNDATION (15 bài) ================= */
    {
      id: 'G1-E1', level: 1, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Kiểm tra phiên bản PostGIS & trạng thái cài đặt',
      tags: ['postgis_lib_version', 'Foundation'],
      tables: [],
      prompt: 'Hãy kiểm tra PostgreSQL hiện tại đã cài thành công extension **PostGIS** chưa:\n- Gọi hàm `postgis_lib_version()` để lấy số phiên bản.\n- Trả về đúng **1 dòng, 1 cột** có tên `pgis_version`.',
      edgeCases: 'Chỉ cần dùng `SELECT postgis_lib_version() AS pgis_version;`.',
      hints: ['SELECT postgis_lib_version() AS pgis_version;'],
      starter: 'SELECT postgis_lib_version() AS pgis_version;\n',
      solution: 'SELECT postgis_lib_version() AS pgis_version;',
      explanation: 'Sau khi chạy `CREATE EXTENSION postgis;`, bước đầu tiên luôn là kiểm tra phiên bản (`postgis_lib_version()` hoặc `postgis_full_version()`).'
    },
    {
      id: 'G1-E2', level: 1, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Liệt kê các lớp (layer) không gian trong schema public',
      tags: ['geometry_columns', 'Metadata'],
      tables: ['wards', 'roads', 'facilities'],
      prompt: 'Truy vấn view hệ thống **`geometry_columns`** để liệt kê toàn bộ các bảng có cột hình học trong schema `\'public\'`:\n- Điều kiện lọc: `f_table_schema = \'public\'`.\n- Cột cần trả về: `f_table_name`, `f_geometry_column`, `srid`, `type`.\n- Sắp xếp: `f_table_name ASC`.',
      edgeCases: 'View `geometry_columns` là nơi QGIS/DBeaver đọc danh sách layer khi kết nối vào PostGIS!',
      hints: ["WHERE f_table_schema = 'public'", 'ORDER BY f_table_name ASC'],
      starter: 'SELECT f_table_name, f_geometry_column, srid, type\nFROM geometry_columns\n',
      solution: `SELECT f_table_name, f_geometry_column, srid, type\nFROM geometry_columns\nWHERE f_table_schema = 'public'\nORDER BY f_table_name ASC;`,
      explanation: 'Biết đọc `geometry_columns` giúp kiểm kê ngay SRID và loại hình học (Point/LineString/Polygon) của cả database.'
    },
    {
      id: 'G1-E3', level: 1, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Tra cứu 3 hệ tọa độ chuẩn (4326, 3857, 32648) trong spatial_ref_sys',
      tags: ['spatial_ref_sys', 'CRS'],
      tables: [],
      prompt: 'Từ bảng hệ thống **`spatial_ref_sys`**, hãy lấy thông tin của 3 mã EPSG quan trọng nhất khi làm bản đồ tại TP.HCM:\n- Điều kiện lọc: `srid IN (4326, 3857, 32648)`.\n- Cột cần trả về: `srid`, `auth_name`, `auth_srid`.\n- Sắp xếp: `srid ASC`.',
      edgeCases: '`4326` = WGS84 (GPS/GeoJSON), `3857` = Web Mercator (nền bản đồ web), `32648` = UTM Zone 48N (đo mét chuẩn Nam Bộ).',
      hints: ['WHERE srid IN (4326, 3857, 32648)'],
      starter: 'SELECT srid, auth_name, auth_srid\nFROM spatial_ref_sys\n',
      solution: `SELECT srid, auth_name, auth_srid\nFROM spatial_ref_sys\nWHERE srid IN (4326, 3857, 32648)\nORDER BY srid ASC;`,
      explanation: '`spatial_ref_sys` là từ điển hơn 8.500 hệ tọa độ mà PostGIS dùng để thực hiện `ST_Transform`.'
    },
    {
      id: 'G1-E4', level: 1, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Liệt kê các địa điểm đang hoạt động kèm cột geom để vẽ bản đồ',
      tags: ['SELECT', 'WHERE', 'Map'],
      tables: ['facilities'],
      prompt: 'Từ bảng `facilities`, hãy lấy danh sách các địa điểm **đang hoạt động và có tọa độ hợp lệ** (bỏ `NULL`):\n- Điều kiện lọc: `is_active = 1` **và** `geom IS NOT NULL`.\n- Cột cần trả về: `fac_id`, `fac_name`, `category`, `geom`.\n- Sắp xếp: `fac_id ASC`.\n*(Chạy xong nhớ bấm tab **`Bản đồ`** để xem các điểm hiện trên TP.HCM!)*',
      edgeCases: 'Lưu ý `fac_id = 13` là `POINT EMPTY` (không phải `NULL`) nên vẫn qua được `geom IS NOT NULL`!',
      hints: ['WHERE is_active = 1 AND geom IS NOT NULL'],
      starter: 'SELECT fac_id, fac_name, category, geom\nFROM facilities\n',
      solution: `SELECT fac_id, fac_name, category, geom\nFROM facilities\nWHERE is_active = 1 AND geom IS NOT NULL\nORDER BY fac_id ASC;`,
      explanation: 'Khi xuất dữ liệu cho bản đồ, nhớ trả kèm cột `geom` để tab **Bản đồ** tự vẽ trực tiếp lên Leaflet.'
    },
    {
      id: 'G1-M1', level: 1, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Phát hiện dòng thiếu hình học: NULL vs POINT EMPTY',
      tags: ['IS NULL', 'ST_IsEmpty', 'Quality'],
      tables: ['facilities'],
      prompt: 'Từ bảng `facilities`, hãy tìm tất cả các địa điểm **không có vị trí hiển thị thực tế** (bị `NULL` hoặc `EMPTY`) và gắn nhãn nguyên nhân:\n- Điều kiện lọc: `geom IS NULL OR ST_IsEmpty(geom)`.\n- Cột cần trả về:\n  - `fac_id`, `fac_name`\n  - `geom_issue`: `\'NULL_GEOM\'` nếu `geom IS NULL`, ngược lại `\'EMPTY_GEOM\'`.\n- Sắp xếp: `fac_id ASC`.',
      edgeCases: '`POINT EMPTY` **không phải `NULL`** — nếu chỉ lọc `IS NULL` sẽ bỏ sót `fac_id = 13`!',
      hints: ["CASE WHEN geom IS NULL THEN 'NULL_GEOM' ELSE 'EMPTY_GEOM' END AS geom_issue"],
      starter: 'SELECT fac_id, fac_name\nFROM facilities\n',
      solution: `SELECT fac_id, fac_name,\n  CASE WHEN geom IS NULL THEN 'NULL_GEOM' ELSE 'EMPTY_GEOM' END AS geom_issue\nFROM facilities\nWHERE geom IS NULL OR ST_IsEmpty(geom)\nORDER BY fac_id ASC;`,
      explanation: 'Trong GIS, `NULL` và `EMPTY` là 2 loại thiếu dữ liệu hoàn toàn khác nhau — luôn kiểm cả hai khi QA!'
    },
    {
      id: 'G1-M2', level: 1, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Thống kê số lượng địa điểm theo loại (category)',
      tags: ['GROUP BY', 'FILTER'],
      tables: ['facilities'],
      prompt: 'Từ bảng `facilities`, gom nhóm theo `category` để kiểm kê mức độ đầy đủ dữ liệu tọa độ:\n- `category`: loại địa điểm.\n- `tong_diem`: tổng số dòng của nhóm (`COUNT(*)`).\n- `co_toa_do`: số dòng có `geom IS NOT NULL AND NOT ST_IsEmpty(geom)`.\n- Sắp xếp: `tong_diem DESC, category ASC`.',
      edgeCases: 'Dùng `COUNT(*) FILTER (WHERE geom IS NOT NULL AND NOT ST_IsEmpty(geom))` cực sạch.',
      hints: ['Dùng FILTER (WHERE geom IS NOT NULL AND NOT ST_IsEmpty(geom)).'],
      starter: 'SELECT category, COUNT(*) AS tong_diem\nFROM facilities\nGROUP BY category\n',
      solution: `SELECT category,\n  COUNT(*)::int AS tong_diem,\n  COUNT(*) FILTER (WHERE geom IS NOT NULL AND NOT ST_IsEmpty(geom))::int AS co_toa_do\nFROM facilities\nGROUP BY category\nORDER BY tong_diem DESC, category ASC;`,
      explanation: 'Kết hợp SQL tổng hợp với hàm kiểm tra hình học là thao tác QA cơ bản nhất của GIS Analyst.'
    },
    {
      id: 'G1-M3', level: 1, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Kiểm tra loại hình học (ST_GeometryType) & số đỉnh (ST_NPoints) của wards',
      tags: ['ST_GeometryType', 'ST_NPoints'],
      tables: ['wards'],
      prompt: 'Từ bảng `wards`, hãy xuất thông tin cơ bản về cấu trúc hình học của từng phường:\n- `ward_id`, `ward_name`\n- `geom_type`: kết quả `ST_GeometryType(geom)` *(trả dạng `ST_Polygon`)*.\n- `num_points`: số đỉnh của đa giác (`ST_NPoints(geom)`).\n- Sắp xếp: `ward_id ASC`.',
      edgeCases: 'Hình chữ nhật khép kín (polygon) luôn có **5 đỉnh** (đỉnh thứ 5 lặp lại đúng đỉnh thứ 1 để khép vòng!).',
      hints: ['ST_GeometryType(geom) AS geom_type, ST_NPoints(geom) AS num_points'],
      starter: 'SELECT ward_id, ward_name\nFROM wards\n',
      solution: `SELECT ward_id, ward_name,\n  ST_GeometryType(geom) AS geom_type,\n  ST_NPoints(geom)::int AS num_points\nFROM wards\nORDER BY ward_id ASC;`,
      explanation: '`ST_NPoints` giúp phát hiện nhanh hình quá phức tạp (chậm khi vẽ/overlay) hoặc thiếu đỉnh.'
    },
    {
      id: 'G1-M4', level: 1, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Phân loại trạng thái hợp lệ hình học (ST_IsValid) trên wards',
      tags: ['ST_IsValid', 'ST_IsValidReason'],
      tables: ['wards'],
      prompt: 'Từ bảng `wards`, hãy kiểm tra mọi vùng ranh giới có hợp lệ về mặt hình học OGC không:\n- Cột cần trả về:\n  - `ward_id`, `ward_name`\n  - `is_valid`: `ST_IsValid(geom)` (`true`/`false`)\n  - `reason`: `ST_IsValidReason(geom)`\n- Sắp xếp: `is_valid ASC, ward_id ASC` *(đẩy vùng lỗi lên đầu!)*.\n*(Xem tab **`Bản đồ`** với cột `geom` nếu bạn thêm vào SELECT thử!)*',
      edgeCases: '`ward_id = 6` (`Vùng Lỗi Self-Intersect`) là đa giác hình nơ bướm tự cắt nên `is_valid = false`.',
      hints: ['SELECT ward_id, ward_name, ST_IsValid(geom) AS is_valid, ST_IsValidReason(geom) AS reason'],
      starter: 'SELECT ward_id, ward_name\nFROM wards\n',
      solution: `SELECT ward_id, ward_name,\n  ST_IsValid(geom) AS is_valid,\n  ST_IsValidReason(geom) AS reason\nFROM wards\nORDER BY is_valid ASC, ward_id ASC;`,
      explanation: 'Luôn kiểm tra `ST_IsValid` ngay khi nhận dữ liệu vùng mới — polygon tự cắt sẽ làm sập `ST_Intersection`/`ST_Union`!'
    },
    {
      id: 'G1-H1', level: 1, diff: 'hard', type: 'query', orderMatters: true,
      title: 'Phân loại tuyến đường theo số làn xe & hình học hợp lệ',
      tags: ['CASE WHEN', 'ST_IsSimple', 'ST_NPoints'],
      tables: ['roads'],
      prompt: 'Từ bảng `roads`, trả về báo cáo kiểm tra thuộc tính + hình học cho tất cả 7 tuyến đường:\n- `road_id`, `road_name`, `road_type`\n- `scale_grp`: `\'Major\'` nếu `lanes >= 4`, ngược lại `\'Minor\'`.\n- `is_simple`: `ST_IsSimple(geom)` *(đường không tự cắt chính nó)*.\n- `num_pts`: `ST_NPoints(geom)`.\n- Sắp xếp: `lanes DESC, road_id ASC`.',
      edgeCases: '`ST_IsSimple` là phép kiểm tra chuẩn cho `LineString` (khác `ST_IsValid` chủ yếu cho `Polygon`).',
      hints: ["CASE WHEN lanes >= 4 THEN 'Major' ELSE 'Minor' END AS scale_grp"],
      starter: 'SELECT road_id, road_name, road_type\nFROM roads\n',
      solution: `SELECT road_id, road_name, road_type,\n  CASE WHEN lanes >= 4 THEN 'Major' ELSE 'Minor' END AS scale_grp,\n  ST_IsSimple(geom) AS is_simple,\n  ST_NPoints(geom)::int AS num_pts\nFROM roads\nORDER BY lanes DESC, road_id ASC;`,
      explanation: 'Kiểm `ST_IsSimple` giúp phát hiện tuyến đường vẽ chồng/tự cắt hình số 8.'
    },
    {
      id: 'G1-H2', level: 1, diff: 'hard', type: 'query', orderMatters: true,
      title: 'Phân biệt dữ liệu Vector cùng một bảng: Đếm Multi* vs Single geometry',
      tags: ['ST_GeometryType', 'ST_NumGeometries'],
      tables: ['wards', 'roads', 'facilities'],
      prompt: 'Gom bằng `UNION ALL` để kiểm tra **kiểu hình học thực tế** của 3 lớp `wards`, `roads`, `facilities` (bỏ qua dòng `NULL`):\n- Cột cần trả về: `layer_name`, `geom_type` (`ST_GeometryType(geom)`), `feature_cnt` (`COUNT(*)`).\n- Sắp xếp: `layer_name ASC, geom_type ASC`.',
      edgeCases: 'Nhớ lọc `WHERE geom IS NOT NULL` ở `facilities` để không sinh nhóm `NULL`!',
      hints: ['Dùng 3 câu SELECT ... GROUP BY ST_GeometryType(geom) nối bằng UNION ALL.'],
      starter: "SELECT 'wards' AS layer_name, ST_GeometryType(geom) AS geom_type, COUNT(*) AS feature_cnt\nFROM wards\nGROUP BY 1, 2\n",
      solution: `SELECT 'facilities' AS layer_name, ST_GeometryType(geom) AS geom_type, COUNT(*)::int AS feature_cnt\nFROM facilities WHERE geom IS NOT NULL GROUP BY 1, 2\nUNION ALL\nSELECT 'roads', ST_GeometryType(geom), COUNT(*)::int\nFROM roads GROUP BY 1, 2\nUNION ALL\nSELECT 'wards', ST_GeometryType(geom), COUNT(*)::int\nFROM wards GROUP BY 1, 2\nORDER BY layer_name ASC, geom_type ASC;`,
      explanation: 'Khi gộp dữ liệu từ Shapefile/GeoJSON nhiều nguồn, kiểm kê `ST_GeometryType` giúp chặn sớm lỗi trộn lẫn `Polygon` và `MultiPolygon`!'
    },
    {
      id: 'G1-H3', level: 1, diff: 'hard', type: 'query', orderMatters: true,
      title: 'Đọc loại đơn vị đo (proj4text/srtext) của hệ tọa độ từ spatial_ref_sys',
      tags: ['spatial_ref_sys', 'CRS'],
      tables: [],
      prompt: 'Từ `spatial_ref_sys`, kiểm tra đơn vị tọa độ (`UNIT`) của 3 hệ `4326`, `3857`, `32648` bằng cách tìm chuỗi `\'+units=m\'` trong cột `proj4text`:\n- Điều kiện lọc: `srid IN (4326, 3857, 32648)`.\n- Cột cần trả về:\n  - `srid`\n  - `coord_unit`: `\'metre\'` nếu `proj4text LIKE \'%+units=m%\'`, ngược lại `\'degree\'`.\n- Sắp xếp: `srid ASC`.',
      edgeCases: '`4326` dùng **degree** (độ), `3857` & `32648` dùng **metre** (mét)!',
      hints: ["CASE WHEN proj4text LIKE '%+units=m%' THEN 'metre' ELSE 'degree' END AS coord_unit"],
      starter: 'SELECT srid\nFROM spatial_ref_sys\nWHERE srid IN (4326, 3857, 32648)\n',
      solution: `SELECT srid,\n  CASE WHEN proj4text LIKE '%+units=m%' THEN 'metre' ELSE 'degree' END AS coord_unit\nFROM spatial_ref_sys\nWHERE srid IN (4326, 3857, 32648)\nORDER BY srid ASC;`,
      explanation: 'Hiểu rõ đơn vị của CRS giúp bạn **không bao giờ** truyền nhầm `1000` (mét) vào `ST_Buffer` trên `EPSG:4326` (1000 độ!).'
    },
    {
      id: 'G1-C1', level: 1, diff: 'combo', type: 'query', orderMatters: true,
      title: 'Kiểm tra SRID & Spatial Index đã có cho từng bảng trong public',
      tags: ['geometry_columns', 'pg_indexes'],
      tables: ['wards', 'roads', 'facilities'],
      prompt: 'Kết hợp `geometry_columns` với `pg_indexes` để kiểm tra bảng không gian nào trong `public` **đã có GiST Index** (`indexdef ILIKE \'%USING gist%\'`):\n- Cột cần trả về:\n  - `table_name` (`g.f_table_name`)\n  - `geom_col` (`g.f_geometry_column`)\n  - `srid` (`g.srid`)\n  - `has_gist`: `true` nếu có index GiST trên bảng đó, ngược lại `false` (`EXISTS (...)`).\n- Lọc: `g.f_table_schema = \'public\'`.\n- Sắp xếp: `has_gist ASC, table_name ASC`.',
      edgeCases: 'Trong `gis_roadmap`, `delivery_pings` (3.000 dòng) & `raw_poi_dirty` chưa có GiST index!',
      hints: ["EXISTS (SELECT 1 FROM pg_indexes i WHERE i.schemaname = 'public' AND i.tablename = g.f_table_name AND i.indexdef ILIKE '%USING gist%')"],
      starter: 'SELECT g.f_table_name AS table_name, g.f_geometry_column AS geom_col, g.srid\nFROM geometry_columns g\nWHERE g.f_table_schema = \'public\'\n',
      solution: `SELECT g.f_table_name AS table_name,\n  g.f_geometry_column AS geom_col,\n  g.srid,\n  EXISTS (\n    SELECT 1 FROM pg_indexes i\n    WHERE i.schemaname = 'public'\n      AND i.tablename = g.f_table_name\n      AND i.indexdef ILIKE '%USING gist%'\n  ) AS has_gist\nFROM geometry_columns g\nWHERE g.f_table_schema = 'public'\nORDER BY has_gist ASC, table_name ASC;`,
      explanation: 'Đây là query audit bắt buộc khi tiếp quản 1 Spatial DB mới trên production — bảng nào thiếu GiST sẽ chậm kinh hoàng!'
    },
    {
      id: 'G1-C2', level: 1, diff: 'combo', type: 'query', orderMatters: true,
      title: 'Báo cáo sức khỏe dữ liệu không gian 1 bảng (raw_poi_dirty)',
      tags: ['FILTER', 'Data Quality'],
      tables: ['raw_poi_dirty'],
      prompt: 'Trước khi import `raw_poi_dirty`, hãy lập **1 dòng thống kê nhanh** gồm 5 cột:\n- `tong_dong`: tổng số dòng (`COUNT(*)`).\n- `thieu_wkt`: số dòng có `raw_wkt IS NULL`.\n- `rong_wkt`: số dòng có `raw_wkt = \'POINT EMPTY\'`.\n- `thieu_srid`: số dòng có `src_srid IS NULL`.\n- `co_polygon`: số dòng có `raw_wkt LIKE \'POLYGON%\'`.',
      edgeCases: 'Dùng `COUNT(*) FILTER (WHERE ...)::int` để đếm gọn trong 1 lần quét.',
      hints: ["COUNT(*) FILTER (WHERE raw_wkt = 'POINT EMPTY')::int AS rong_wkt"],
      starter: 'SELECT COUNT(*) AS tong_dong\nFROM raw_poi_dirty;\n',
      solution: `SELECT COUNT(*)::int AS tong_dong,\n  COUNT(*) FILTER (WHERE raw_wkt IS NULL)::int AS thieu_wkt,\n  COUNT(*) FILTER (WHERE raw_wkt = 'POINT EMPTY')::int AS rong_wkt,\n  COUNT(*) FILTER (WHERE src_srid IS NULL)::int AS thieu_srid,\n  COUNT(*) FILTER (WHERE raw_wkt LIKE 'POLYGON%')::int AS co_polygon\nFROM raw_poi_dirty;`,
      explanation: 'Bước profiling trước khi convert WKT → `geometry` tránh bị sập cả batch import giữa chừng.'
    },
    {
      id: 'G1-R1', level: 1, diff: 'real', type: 'query', orderMatters: true,
      title: '[Thực tế] Tổng kiểm kê bộ dữ liệu khu vực (gis_learning — Excel Level 1)',
      tags: ['Inventory', 'UNION ALL'],
      tables: ['wards', 'roads', 'facilities', 'flood_zones'],
      prompt: '[Bài thực tế theo PostGIS Excel Level 1] Lập bảng tổng kiểm kê **4 lớp dữ liệu cốt lõi** trước khi kết nối QGIS:\n- Dùng `UNION ALL` cho: `\'wards\'`, `\'roads\'`, `\'facilities\'`, `\'flood_zones\'`.\n- Cột cần trả về:\n  - `layer_name`\n  - `total_rows`: tổng số bản ghi.\n  - `valid_rows`: số bản ghi có `geom IS NOT NULL AND NOT ST_IsEmpty(geom) AND ST_IsValid(geom)`.\n  - `srid`: `COALESCE(MAX(ST_SRID(geom)), 0)`.\n- Sắp xếp: `layer_name ASC`.',
      edgeCases: 'Phường 6 (self-intersect) và điểm 12 (`NULL`), 13 (`EMPTY`) phải bị loại khỏi `valid_rows`!',
      hints: ['Dùng COUNT(*) FILTER (WHERE geom IS NOT NULL AND NOT ST_IsEmpty(geom) AND ST_IsValid(geom)).'],
      starter: "SELECT 'wards' AS layer_name, COUNT(*) AS total_rows\nFROM wards\n",
      solution: `SELECT 'facilities' AS layer_name, COUNT(*)::int AS total_rows,\n  COUNT(*) FILTER (WHERE geom IS NOT NULL AND NOT ST_IsEmpty(geom) AND ST_IsValid(geom))::int AS valid_rows,\n  COALESCE(MAX(ST_SRID(geom)), 0)::int AS srid\nFROM facilities\nUNION ALL\nSELECT 'flood_zones', COUNT(*)::int,\n  COUNT(*) FILTER (WHERE geom IS NOT NULL AND NOT ST_IsEmpty(geom) AND ST_IsValid(geom))::int,\n  COALESCE(MAX(ST_SRID(geom)), 0)::int\nFROM flood_zones\nUNION ALL\nSELECT 'roads', COUNT(*)::int,\n  COUNT(*) FILTER (WHERE geom IS NOT NULL AND NOT ST_IsEmpty(geom) AND ST_IsValid(geom))::int,\n  COALESCE(MAX(ST_SRID(geom)), 0)::int\nFROM roads\nUNION ALL\nSELECT 'wards', COUNT(*)::int,\n  COUNT(*) FILTER (WHERE geom IS NOT NULL AND NOT ST_IsEmpty(geom) AND ST_IsValid(geom))::int,\n  COALESCE(MAX(ST_SRID(geom)), 0)::int\nFROM wards\nORDER BY layer_name ASC;`,
      explanation: 'Bảng kiểm kê 1 lượt cho sếp/team GIS thấy ngay layer nào có dòng lỗi/rỗng và có đồng bộ `EPSG:4326` chưa.'
    },
    {
      id: 'G1-R2', level: 1, diff: 'real', type: 'query', orderMatters: true,
      title: '[Thực tế] Lọc dữ liệu chuẩn để xuất lớp QGIS & kiểm tra Bounding Box',
      tags: ['ST_Extent', 'QGIS', 'Export'],
      tables: ['wards', 'roads', 'facilities'],
      prompt: '[Thực tế] Trước khi publish bản đồ TP.HCM lên QGIS/Leaflet, hãy lấy **tổng số đối tượng hợp lệ và tọa độ cực biên** (min/max lon & lat) của bảng `facilities`:\n- Điều kiện lọc: `is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)`.\n- Cột cần trả về (1 dòng):\n  - `valid_cnt`: số điểm hợp lệ.\n  - `min_lon`: `ROUND(MIN(ST_X(geom))::numeric, 4)`\n  - `max_lon`: `ROUND(MAX(ST_X(geom))::numeric, 4)`\n  - `min_lat`: `ROUND(MIN(ST_Y(geom))::numeric, 4)`\n  - `max_lat`: `ROUND(MAX(ST_Y(geom))::numeric, 4)`',
      edgeCases: 'Nhìn nhanh `min_lon..max_lon` (~`106.67..106.72`) và `min_lat..max_lat` (~`10.75..10.80`) giúp phát hiện ngay điểm bị **đảo (lat, lon)** hoặc trôi ra nước ngoài!',
      hints: ['Dùng ST_X(geom) cho kinh độ (lon), ST_Y(geom) cho vĩ độ (lat).'],
      starter: 'SELECT COUNT(*) AS valid_cnt\nFROM facilities\n',
      solution: `SELECT COUNT(*)::int AS valid_cnt,\n  ROUND(MIN(ST_X(geom))::numeric, 4) AS min_lon,\n  ROUND(MAX(ST_X(geom))::numeric, 4) AS max_lon,\n  ROUND(MIN(ST_Y(geom))::numeric, 4) AS min_lat,\n  ROUND(MAX(ST_Y(geom))::numeric, 4) AS max_lat\nFROM facilities\nWHERE is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom);`,
      explanation: 'Kiểm tra bbox thực tế là thói quen vàng trước khi bàn giao bất kỳ lớp dữ liệu GIS nào.'
    },

    /* ================= LEVEL 2: DATA TYPES, GEOMETRY & CRS (15 bài) ================= */
    {
      id: 'G2-E1', level: 2, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Tạo Point chuẩn TP.HCM bằng ST_MakePoint(lon, lat) + ST_SetSRID',
      tags: ['ST_MakePoint', 'ST_SetSRID'],
      tables: [],
      prompt: 'Tạo điểm tọa độ **Bitexco Financial Tower** tại TP.HCM (kinh độ `106.7044`, vĩ độ `10.7716`) ở hệ `EPSG:4326`:\n- Chú ý thứ tự: **`ST_MakePoint(lon, lat)`** (kinh độ trước, vĩ độ sau!).\n- Cột cần trả về (1 dòng):\n  - `srid`: `ST_SRID(geom)`\n  - `ewkt`: `ST_AsEWKT(geom)`\n  - `geom`: cột geometry *(để xem trên tab **`Bản đồ`**!)*',
      edgeCases: 'Nếu viết nhầm `(10.7716, 106.7044)`, điểm sẽ rơi sang tận châu Phi!',
      hints: ['ST_SetSRID(ST_MakePoint(106.7044, 10.7716), 4326)'],
      starter: 'WITH p AS (\n  SELECT ST_SetSRID(ST_MakePoint(106.7044, 10.7716), 4326) AS geom\n)\n',
      solution: `WITH p AS (\n  SELECT ST_SetSRID(ST_MakePoint(106.7044, 10.7716), 4326) AS geom\n)\nSELECT ST_SRID(geom) AS srid, ST_AsEWKT(geom) AS ewkt, geom FROM p;`,
      explanation: '`ST_SetSRID` gán nhãn `4326` cho hình học vừa tạo từ `ST_MakePoint(lon, lat)`.'
    },
    {
      id: 'G2-E2', level: 2, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Tách kinh độ (ST_X) & vĩ độ (ST_Y) của các địa điểm facilities',
      tags: ['ST_X', 'ST_Y'],
      tables: ['facilities'],
      prompt: 'Từ bảng `facilities`, xuất bảng tọa độ phẳng (CSV-ready) cho các địa điểm có tọa độ hợp lệ:\n- Điều kiện lọc: `geom IS NOT NULL AND NOT ST_IsEmpty(geom)`.\n- Cột cần trả về: `fac_id`, `fac_name`, `lon` (`ROUND(ST_X(geom)::numeric, 4)`), `lat` (`ROUND(ST_Y(geom)::numeric, 4)`).\n- Sắp xếp: `fac_id ASC`.',
      edgeCases: '`ST_X` = kinh độ (`longitude`, ~106.7), `ST_Y` = vĩ độ (`latitude`, ~10.78).',
      hints: ['ROUND(ST_X(geom)::numeric, 4) AS lon, ROUND(ST_Y(geom)::numeric, 4) AS lat'],
      starter: 'SELECT fac_id, fac_name\nFROM facilities\n',
      solution: `SELECT fac_id, fac_name,\n  ROUND(ST_X(geom)::numeric, 4) AS lon,\n  ROUND(ST_Y(geom)::numeric, 4) AS lat\nFROM facilities\nWHERE geom IS NOT NULL AND NOT ST_IsEmpty(geom)\nORDER BY fac_id ASC;`,
      explanation: 'Khi xuất báo cáo CSV/Excel cho bộ phận không dùng GIS, luôn tách rõ 2 cột `lon` và `lat`.'
    },
    {
      id: 'G2-E3', level: 2, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Đọc & xuất WKT (ST_AsText) và GeoJSON (ST_AsGeoJSON)',
      tags: ['ST_AsText', 'ST_AsGeoJSON'],
      tables: ['facilities'],
      prompt: 'Từ bảng `facilities`, lấy định dạng văn bản chuẩn **WKT** và **GeoJSON** cho 3 địa điểm đầu tiên:\n- Điều kiện lọc: `fac_id IN (1, 2, 3)`.\n- Cột cần trả về: `fac_id`, `fac_name`, `wkt` (`ST_AsText(geom)`), `geojson` (`ST_AsGeoJSON(geom)`).\n- Sắp xếp: `fac_id ASC`.',
      edgeCases: 'GeoJSON không lưu nhãn `SRID` (mặc định quy ước luôn là `EPSG:4326`!).',
      hints: ['ST_AsText(geom) AS wkt, ST_AsGeoJSON(geom) AS geojson'],
      starter: 'SELECT fac_id, fac_name\nFROM facilities\nWHERE fac_id IN (1, 2, 3)\n',
      solution: `SELECT fac_id, fac_name,\n  ST_AsText(geom) AS wkt,\n  ST_AsGeoJSON(geom) AS geojson\nFROM facilities\nWHERE fac_id IN (1, 2, 3)\nORDER BY fac_id ASC;`,
      explanation: '`ST_AsText` dùng để debug nhanh bằng mắt, còn `ST_AsGeoJSON` dùng trả API cho Leaflet/Mapbox.'
    },
    {
      id: 'G2-E4', level: 2, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Tạo geometry từ chuỗi GeoJSON (ST_GeomFromGeoJSON)',
      tags: ['ST_GeomFromGeoJSON', 'ST_SRID'],
      tables: [],
      prompt: 'Chuyển đổi chuỗi GeoJSON `\'{"type":"Point","coordinates":[106.6980,10.7725]}\'` thành `geometry` và gán `SRID = 4326`:\n- Chú ý: `ST_GeomFromGeoJSON` mặc định đặt SRID = **`4326`** (hoặc bọc thêm `ST_SetSRID(..., 4326)` cho chắc!).\n- Cột cần trả về (1 dòng):\n  - `geom_type`: `ST_GeometryType(g)`\n  - `srid`: `ST_SRID(g)`\n  - `ewkt`: `ST_AsEWKT(g)`',
      edgeCases: 'Nếu truyền JSON sai định dạng, PostGIS sẽ báo lỗi parse GeoJSON.',
      hints: ['ST_SetSRID(ST_GeomFromGeoJSON(\'{"type":"Point","coordinates":[106.6980,10.7725]}\'), 4326)'],
      starter: `WITH p AS (\n  SELECT ST_SetSRID(ST_GeomFromGeoJSON('{"type":"Point","coordinates":[106.6980,10.7725]}'), 4326) AS g\n)\n`,
      solution: `WITH p AS (\n  SELECT ST_SetSRID(ST_GeomFromGeoJSON('{"type":"Point","coordinates":[106.6980,10.7725]}'), 4326) AS g\n)\nSELECT ST_GeometryType(g) AS geom_type, ST_SRID(g) AS srid, ST_AsEWKT(g) AS ewkt FROM p;`,
      explanation: '`ST_GeomFromGeoJSON` là cầu nối phổ biến nhất khi nhận tọa độ từ frontend web hoặc REST API.'
    },
    {
      id: 'G2-M1', level: 2, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Chuyển hệ tọa độ ST_Transform từ 4326 sang UTM 48N (32648) & 3857',
      tags: ['ST_Transform', 'EPSG:32648', 'EPSG:3857'],
      tables: ['facilities'],
      prompt: 'Với **Chợ Bến Thành (`fac_id = 4`)**, hãy biến đổi tọa độ từ `EPSG:4326` sang **UTM Zone 48N (`32648`)** và **Web Mercator (`3857`)**:\n- Cột cần trả về (1 dòng):\n  - `fac_name`\n  - `utm_x`: `ROUND(ST_X(ST_Transform(geom, 32648))::numeric, 1)`\n  - `utm_y`: `ROUND(ST_Y(ST_Transform(geom, 32648))::numeric, 1)`\n  - `wm_x`: `ROUND(ST_X(ST_Transform(geom, 3857))::numeric, 1)`\n  - `wm_y`: `ROUND(ST_Y(ST_Transform(geom, 3857))::numeric, 1)`',
      edgeCases: '**Đừng bao giờ** dùng `ST_SetSRID(geom, 32648)` thay cho `ST_Transform` — `SetSRID` không đổi con số tọa độ!',
      hints: ['Dùng ST_Transform(geom, 32648) và ST_Transform(geom, 3857).'],
      starter: 'SELECT fac_name\nFROM facilities\nWHERE fac_id = 4;\n',
      solution: `SELECT fac_name,\n  ROUND(ST_X(ST_Transform(geom, 32648))::numeric, 1) AS utm_x,\n  ROUND(ST_Y(ST_Transform(geom, 32648))::numeric, 1) AS utm_y,\n  ROUND(ST_X(ST_Transform(geom, 3857))::numeric, 1) AS wm_x,\n  ROUND(ST_Y(ST_Transform(geom, 3857))::numeric, 1) AS wm_y\nFROM facilities\nWHERE fac_id = 4;`,
      explanation: 'Khi chuyển sang UTM `32648`, tọa độ `106.698, 10.7725` biến thành mét phẳng (~`685722, 1191294`) để đo đạc chính xác.'
    },
    {
      id: 'G2-M2', level: 2, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Tạo LineString & Polygon từ chuỗi WKT (ST_GeomFromText)',
      tags: ['ST_GeomFromText', 'WKT', 'Polygon'],
      tables: [],
      prompt: 'Chuyển 2 chuỗi WKT thành `geometry` ở hệ `4326` bằng **`ST_GeomFromText`** và gom bằng `UNION ALL`:\n- Dòng 1 (`name = \'line_q1\'`): `LINESTRING(106.695 10.775, 106.705 10.780)`\n- Dòng 2 (`name = \'box_q1\'`): `POLYGON((106.695 10.775, 106.705 10.775, 106.705 10.780, 106.695 10.780, 106.695 10.775))`\n- Cột cần trả về: `name`, `geom_type` (`ST_GeometryType(g)`), `is_valid` (`ST_IsValid(g)`), `srid` (`ST_SRID(g)`).\n- Sắp xếp: `name ASC`.',
      edgeCases: 'Vòng `POLYGON` bắt buộc có điểm cuối **trùng khớp tuyệt đối** điểm đầu!',
      hints: ["ST_GeomFromText('LINESTRING(...)', 4326)"],
      starter: "WITH g(name, geom) AS (\n  VALUES\n    ('line_q1', ST_GeomFromText('LINESTRING(106.695 10.775, 106.705 10.780)', 4326))\n)\n",
      solution: `WITH g(name, geom) AS (\n  VALUES\n    ('box_q1', ST_GeomFromText('POLYGON((106.695 10.775, 106.705 10.775, 106.705 10.780, 106.695 10.780, 106.695 10.775))', 4326)),\n    ('line_q1', ST_GeomFromText('LINESTRING(106.695 10.775, 106.705 10.780)', 4326))\n)\nSELECT name, ST_GeometryType(geom) AS geom_type, ST_IsValid(geom) AS is_valid, ST_SRID(geom) AS srid\nFROM g\nORDER BY name ASC;`,
      explanation: 'Luôn kiểm `ST_IsValid` ngay khi dựng polygon thủ công từ WKT.'
    },
    {
      id: 'G2-M3', level: 2, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Phát hiện tọa độ bị đảo (lat, lon) tại Việt Nam trong raw_poi_dirty',
      tags: ['ST_X', 'ST_Y', 'Cleaning'],
      tables: ['raw_poi_dirty'],
      prompt: 'Tại Việt Nam, kinh độ `lon` nằm khoảng **`102..110`** và vĩ độ `lat` nằm khoảng **`8..24`**.\nTừ bảng `raw_poi_dirty`, lọc các dòng **POINT không rỗng** (`raw_wkt LIKE \'POINT(%\'`) và gắn cờ phát hiện điểm bị đảo `(lat, lon)`:\n- Cột cần trả về:\n  - `raw_id`, `poi_name`\n  - `x_val`: `ROUND(ST_X(ST_GeomFromText(raw_wkt, 4326))::numeric, 4)`\n  - `y_val`: `ROUND(ST_Y(ST_GeomFromText(raw_wkt, 4326))::numeric, 4)`\n  - `is_swapped`: `true` nếu `x_val BETWEEN 8 AND 24 AND y_val BETWEEN 102 AND 110`, ngược lại `false`.\n- Sắp xếp: `raw_id ASC`.',
      edgeCases: '`raw_id = 3` (`POINT(10.7769 106.7009)`) là lỗi đảo tọa độ kinh điển!',
      hints: ["WHERE raw_wkt LIKE 'POINT(%'"],
      starter: "WITH pts AS (\n  SELECT raw_id, poi_name, ST_GeomFromText(raw_wkt, 4326) AS g\n  FROM raw_poi_dirty\n  WHERE raw_wkt LIKE 'POINT(%'\n)\n",
      solution: `WITH pts AS (\n  SELECT raw_id, poi_name, ST_GeomFromText(raw_wkt, 4326) AS g\n  FROM raw_poi_dirty\n  WHERE raw_wkt LIKE 'POINT(%'\n)\nSELECT raw_id, poi_name,\n  ROUND(ST_X(g)::numeric, 4) AS x_val,\n  ROUND(ST_Y(g)::numeric, 4) AS y_val,\n  (ST_X(g) BETWEEN 8 AND 24 AND ST_Y(g) BETWEEN 102 AND 110) AS is_swapped\nFROM pts\nORDER BY raw_id ASC;`,
      explanation: 'Tự động phát hiện (và sửa bằng `ST_FlipCoordinates`) giúp chặn sạch dữ liệu bị đảo từ Google Maps `(lat, lon)`.'
    },
    {
      id: 'G2-M4', level: 2, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Làm việc với tọa độ 3D / Z (ST_MakePoint 3 tham số, ST_Z, ST_CoordDim)',
      tags: ['3D', 'Z/M', 'ST_Z'],
      tables: [],
      prompt: 'Tạo một điểm **3D (`POINT Z`)** đại diện đỉnh tòa nhà Landmark 81 (kinh độ `106.7219`, vĩ độ `10.7950`, cao độ `z = 461.2` mét) ở hệ `4326`:\n- Cột cần trả về (1 dòng):\n  - `coord_dim`: `ST_CoordDim(g)` *(sẽ là `3`)*\n  - `z_height`: `ROUND(ST_Z(g)::numeric, 1)`\n  - `ewkt`: `ST_AsEWKT(g)`',
      edgeCases: '`ST_MakePoint(x, y, z)` tự tạo `POINT Z`; dùng `ST_MakePointM(x, y, m)` cho chiều đo lường `M`.',
      hints: ['ST_SetSRID(ST_MakePoint(106.7219, 10.7950, 461.2), 4326)'],
      starter: 'WITH p AS (\n  SELECT ST_SetSRID(ST_MakePoint(106.7219, 10.7950, 461.2), 4326) AS g\n)\n',
      solution: `WITH p AS (\n  SELECT ST_SetSRID(ST_MakePoint(106.7219, 10.7950, 461.2), 4326) AS g\n)\nSELECT ST_CoordDim(g)::int AS coord_dim,\n  ROUND(ST_Z(g)::numeric, 1) AS z_height,\n  ST_AsEWKT(g) AS ewkt\nFROM p;`,
      explanation: 'PostGIS hỗ trợ chuẩn không gian `2D`, `3DZ` (cao độ), `3DM` (mốc km/timestamp) và `4D ZM`.'
    },
    {
      id: 'G2-H1', level: 2, diff: 'hard', type: 'query', orderMatters: true,
      title: 'So sánh kích thước nhị phân WKB (ST_AsBinary) vs văn bản WKT vs GeoJSON',
      tags: ['ST_AsBinary', 'WKB', 'Performance'],
      tables: ['wards'],
      prompt: 'Với **Phường Bến Nghé (`ward_id = 1`)**, hãy so sánh số byte của 3 định dạng truyền tải dữ liệu:\n- Cột cần trả về (1 dòng):\n  - `ward_name`\n  - `wkb_bytes`: `octet_length(ST_AsBinary(geom))`\n  - `wkt_bytes`: `octet_length(ST_AsText(geom))`\n  - `geojson_bytes`: `octet_length(ST_AsGeoJSON(geom))`',
      edgeCases: 'WKB gọn nhẹ hơn văn bản WKT/GeoJSON rất nhiều — đó là lý do QGIS & GeoPandas đọc WKB qua mạng nhanh nhất!',
      hints: ['octet_length(ST_AsBinary(geom)) AS wkb_bytes'],
      starter: 'SELECT ward_name\nFROM wards\nWHERE ward_id = 1;\n',
      solution: `SELECT ward_name,\n  octet_length(ST_AsBinary(geom))::int AS wkb_bytes,\n  octet_length(ST_AsText(geom))::int AS wkt_bytes,\n  octet_length(ST_AsGeoJSON(geom))::int AS geojson_bytes\nFROM wards\nWHERE ward_id = 1;`,
      explanation: 'Chọn đúng định dạng serialize (WKB cho backend/GIS desktop, GeoJSON/MVT cho WebGIS) giúp giảm mạnh băng thông.'
    },
    {
      id: 'G2-H2', level: 2, diff: 'hard', type: 'query', orderMatters: true,
      title: 'Sửa điểm đảo tọa độ bằng ST_FlipCoordinates',
      tags: ['ST_FlipCoordinates', 'CRS'],
      tables: ['raw_poi_dirty'],
      prompt: 'Trong bảng `raw_poi_dirty`, bản ghi **`raw_id = 3`** bị nhập đảo `(lat, lon)` là `POINT(10.7769 106.7009)`.\nHãy dùng **`ST_FlipCoordinates`** để lật về đúng chuẩn PostGIS `(lon, lat)`:\n- Điều kiện lọc: `raw_id = 3`.\n- Cột cần trả về (1 dòng):\n  - `raw_id`, `poi_name`\n  - `old_wkt`: `raw_wkt`\n  - `fixed_ewkt`: `ST_AsEWKT(ST_FlipCoordinates(ST_GeomFromText(raw_wkt, 4326)))`',
      edgeCases: '`ST_FlipCoordinates` hoán đổi trục `X ↔ Y` mà vẫn giữ nguyên `SRID = 4326`!',
      hints: ['ST_FlipCoordinates(ST_GeomFromText(raw_wkt, 4326))'],
      starter: 'SELECT raw_id, poi_name, raw_wkt AS old_wkt\nFROM raw_poi_dirty\nWHERE raw_id = 3;\n',
      solution: `SELECT raw_id, poi_name, raw_wkt AS old_wkt,\n  ST_AsEWKT(ST_FlipCoordinates(ST_GeomFromText(raw_wkt, 4326))) AS fixed_ewkt\nFROM raw_poi_dirty\nWHERE raw_id = 3;`,
      explanation: 'Rất tiện khi xử lý hàng loạt dữ liệu nguồn bị đảo trục X/Y (WFS/Google Maps/CSV).'
    },
    {
      id: 'G2-H3', level: 2, diff: 'hard', type: 'state', noOuterTx: true,
      title: '[Ràng buộc CRS] Bảng geometry(Point, 4326) chặn chèn nhầm SRID 3857',
      tags: ['Typmod', 'SRID', 'Constraint'],
      tables: [],
      prompt: 'Bảng tạm `ph_g_strict` được khai báo chặt kiểu **`geom geometry(Point, 4326)`**. Hãy thử `INSERT` 1 điểm mang `SRID = 3857` để chứng minh PostGIS tự chặn lỗi trộn hệ tọa độ!',
      edgeCases: 'Bài đạt `Accepted` khi PostGIS ném lỗi `Geometry SRID (3857) does not match column SRID (4326)`!',
      hints: ['INSERT INTO ph_g_strict VALUES (1, ST_SetSRID(ST_MakePoint(11877000, 1206000), 3857));'],
      setupSql: 'CREATE TEMP TABLE ph_g_strict (id INT PRIMARY KEY, geom geometry(Point, 4326) NOT NULL);',
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.ph_g_strict;',
      expectErrorRe: 'does not match column SRID|SRID',
      starter: 'INSERT INTO ph_g_strict (id, geom)\nVALUES (1, ST_SetSRID(ST_MakePoint(11877000, 1206000), 3857));\n',
      solution: 'INSERT INTO ph_g_strict (id, geom) VALUES (1, ST_SetSRID(ST_MakePoint(11877000, 1206000), 3857));',
      explanation: 'Luôn khai báo chặt `geometry(Type, SRID)` (typmod) khi thiết kế schema thay vì `geometry` trơn để chặn lỗi SRID ngay từ cổng ghi!'
    },
    {
      id: 'G2-C1', level: 2, diff: 'combo', type: 'query', orderMatters: true,
      title: 'So sánh ST_Area giữa geometry 4326 (sai đơn vị!), geography & UTM 32648',
      tags: ['geometry', 'geography', 'UTM 32648'],
      tables: ['wards'],
      prompt: 'Với **Phường Bến Nghé (`ward_id = 1`)**, hãy tính diện tích theo **3 cách** để thấy rõ sự khác biệt đơn vị:\n- `ward_name`\n- `area_deg2`: `ROUND(ST_Area(geom)::numeric, 6)` *(đơn vị **độ²** — SAI cho báo cáo!)*\n- `area_geog_m2`: `ROUND(ST_Area(geom::geography)::numeric, 0)` *(đơn vị **m²** chuẩn mặt cầu)*\n- `area_utm_m2`: `ROUND(ST_Area(ST_Transform(geom, 32648))::numeric, 0)` *(đơn vị **m²** chuẩn UTM 48N)*',
      edgeCases: '`area_geog_m2` và `area_utm_m2` xấp xỉ nhau (~`2.7 triệu m²`!), còn `area_deg2` chỉ là ~`0.000224` vô nghĩa!',
      hints: ['ST_Area(geom::geography)', 'ST_Area(ST_Transform(geom, 32648))'],
      starter: 'SELECT ward_name\nFROM wards\nWHERE ward_id = 1;\n',
      solution: `SELECT ward_name,\n  ROUND(ST_Area(geom)::numeric, 6) AS area_deg2,\n  ROUND(ST_Area(geom::geography)::numeric, 0) AS area_geog_m2,\n  ROUND(ST_Area(ST_Transform(geom, 32648))::numeric, 0) AS area_utm_m2\nFROM wards\nWHERE ward_id = 1;`,
      explanation: 'Bài học cốt tử của PostGIS: không bao giờ báo cáo `ST_Area(geom)` trần khi cột là `EPSG:4326`!'
    },
    {
      id: 'G2-C2', level: 2, diff: 'combo', type: 'query', orderMatters: true,
      title: 'Chuẩn hóa geometry từ bảng thô raw_poi_dirty (lọc POINT, gán SRID & lật đảo)',
      tags: ['ST_GeomFromText', 'ST_FlipCoordinates', 'COALESCE'],
      tables: ['raw_poi_dirty'],
      prompt: 'Từ bảng `raw_poi_dirty`, chuyển đổi **các dòng POINT hợp lệ** (`raw_wkt LIKE \'POINT(%\'`) thành điểm chuẩn `EPSG:4326`:\n- Nếu `src_srid IS NULL`, mặc định gán `4326` (`COALESCE(src_srid, 4326)`).\n- Nếu tọa độ bị đảo (X trong `[8, 24]` và Y trong `[102, 110]`), tự lật bằng `ST_FlipCoordinates`.\n- Cột cần trả về: `raw_id`, `poi_name` (`TRIM(poi_name)`), `clean_ewkt` (`ST_AsEWKT(...)`), `lon` (`ROUND(ST_X(...)::numeric, 4)`), `lat` (`ROUND(ST_Y(...)::numeric, 4)`).\n- Sắp xếp: `raw_id ASC`.',
      edgeCases: '`raw_id = 3` (đảo) và `raw_id = 4` (thiếu SRID) đều phải được sửa thành điểm hợp lệ tại TP.HCM!',
      hints: ['Dùng CTE parse ST_GeomFromText(raw_wkt, COALESCE(src_srid, 4326)), rồi CASE WHEN ... THEN ST_FlipCoordinates(g) ELSE g END.'],
      starter: "WITH parsed AS (\n  SELECT raw_id, TRIM(poi_name) AS poi_name,\n    ST_GeomFromText(raw_wkt, COALESCE(src_srid, 4326)) AS g\n  FROM raw_poi_dirty\n  WHERE raw_wkt LIKE 'POINT(%'\n)\n",
      solution: `WITH parsed AS (\n  SELECT raw_id, TRIM(poi_name) AS poi_name,\n    ST_GeomFromText(raw_wkt, COALESCE(src_srid, 4326)) AS g\n  FROM raw_poi_dirty\n  WHERE raw_wkt LIKE 'POINT(%'\n),\nfixed AS (\n  SELECT raw_id, poi_name,\n    CASE WHEN ST_X(g) BETWEEN 8 AND 24 AND ST_Y(g) BETWEEN 102 AND 110\n         THEN ST_FlipCoordinates(g) ELSE g END AS clean_g\n  FROM parsed\n)\nSELECT raw_id, poi_name,\n  ST_AsEWKT(clean_g) AS clean_ewkt,\n  ROUND(ST_X(clean_g)::numeric, 4) AS lon,\n  ROUND(ST_Y(clean_g)::numeric, 4) AS lat\nFROM fixed\nORDER BY raw_id ASC;`,
      explanation: 'Mẫu chuẩn khi ingest CSV/WKT bẩn từ đối tác vào bảng PostGIS sạch.'
    },
    {
      id: 'G2-R1', level: 2, diff: 'real', type: 'state', noOuterTx: true,
      title: '[Thực tế] Thiết kế 3 bảng facilities(Point), roads(MultiLineString), wards(MultiPolygon) (Excel L2)',
      tags: ['DDL', 'MultiPolygon', 'ST_Multi', 'UTM'],
      tables: ['wards', 'roads', 'facilities'],
      prompt: '[Bài thực tế theo PostGIS Excel Level 2] Tạo 3 bảng tạm chuẩn `EPSG:4326`: `ph_g_fac(id INT PRIMARY KEY, geom geometry(Point, 4326))`, `ph_g_roads(id INT PRIMARY KEY, geom geometry(MultiLineString, 4326))`, `ph_g_wards(id INT PRIMARY KEY, geom geometry(MultiPolygon, 4326))`.\n- Nạp 2 điểm (`fac_id IN (1, 4)`), 2 đường (`road_id IN (1, 2)` dùng **`ST_Multi(geom)`**!), và 2 phường (`ward_id IN (1, 2)` dùng **`ST_Multi(geom)`**!).',
      edgeCases: 'Bảng khai báo `MultiPolygon` từ chối `Polygon` đơn — phải bọc **`ST_Multi(geom)`**!',
      hints: ['INSERT INTO ph_g_roads SELECT road_id, ST_Multi(geom) FROM roads WHERE road_id IN (1, 2);'],
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.ph_g_wards, pg_temp.ph_g_roads, pg_temp.ph_g_fac;',
      verifySql: "SELECT 'fac' AS tbl, COUNT(*)::int AS cnt, MAX(ST_SRID(geom))::int AS srid, MAX(ST_GeometryType(geom)) AS gtype FROM ph_g_fac UNION ALL SELECT 'roads', COUNT(*)::int, MAX(ST_SRID(geom))::int, MAX(ST_GeometryType(geom)) FROM ph_g_roads UNION ALL SELECT 'wards', COUNT(*)::int, MAX(ST_SRID(geom))::int, MAX(ST_GeometryType(geom)) FROM ph_g_wards ORDER BY tbl;",
      starter: 'CREATE TEMP TABLE ph_g_fac (id INT PRIMARY KEY, geom geometry(Point, 4326));\nCREATE TEMP TABLE ph_g_roads (id INT PRIMARY KEY, geom geometry(MultiLineString, 4326));\nCREATE TEMP TABLE ph_g_wards (id INT PRIMARY KEY, geom geometry(MultiPolygon, 4326));\n',
      solution: `CREATE TEMP TABLE ph_g_fac (id INT PRIMARY KEY, geom geometry(Point, 4326));\nCREATE TEMP TABLE ph_g_roads (id INT PRIMARY KEY, geom geometry(MultiLineString, 4326));\nCREATE TEMP TABLE ph_g_wards (id INT PRIMARY KEY, geom geometry(MultiPolygon, 4326));\nINSERT INTO ph_g_fac SELECT fac_id, geom FROM facilities WHERE fac_id IN (1, 4);\nINSERT INTO ph_g_roads SELECT road_id, ST_Multi(geom) FROM roads WHERE road_id IN (1, 2);\nINSERT INTO ph_g_wards SELECT ward_id, ST_Multi(geom) FROM wards WHERE ward_id IN (1, 2);`,
      explanation: 'Dùng `MultiLineString` / `MultiPolygon` + `ST_Multi()` ngay từ khâu thiết kế schema giúp không bị crash khi 1 phường có đảo tách rời.'
    },
    {
      id: 'G2-R2', level: 2, diff: 'real', type: 'state', noOuterTx: true,
      title: '[Thực tế] Tạo bản sao bảng wards đã chiếu sang UTM 48N (EPSG:32648)',
      tags: ['ST_Transform', 'EPSG:32648', 'CTAS'],
      tables: ['wards'],
      prompt: 'Tạo bảng tạm `ph_wards_utm` bằng `CREATE TEMP TABLE ... AS` từ `wards`, chỉ giữ các phường hợp lệ (`ST_IsValid(geom)`), và **biến đổi cột hình học sang `UTM Zone 48N (EPSG:32648)`**:\n- Gồm các cột: `ward_id`, `ward_name`, `geom_utm` (`ST_Transform(geom, 32648)::geometry(Polygon, 32648)`).',
      edgeCases: 'Chỉ giữ 5 phường hợp lệ (bỏ `ward_id = 6` lỗi self-intersect!).',
      hints: ['ST_Transform(geom, 32648)::geometry(Polygon, 32648) AS geom_utm'],
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.ph_wards_utm;',
      verifySql: 'SELECT ward_id, ST_SRID(geom_utm)::int AS srid, ROUND(ST_Area(geom_utm)::numeric, 0) AS area_m2 FROM ph_wards_utm ORDER BY ward_id;',
      starter: 'CREATE TEMP TABLE ph_wards_utm AS\nSELECT ward_id, ward_name,\n  \nFROM wards\nWHERE ST_IsValid(geom);\n',
      solution: `CREATE TEMP TABLE ph_wards_utm AS\nSELECT ward_id, ward_name,\n  ST_Transform(geom, 32648)::geometry(Polygon, 32648) AS geom_utm\nFROM wards\nWHERE ST_IsValid(geom);`,
      explanation: 'Với pipeline GIS khu vực cố định (như toàn TP.HCM), lưu sẵn 1 bản chiếu `UTM 32648` giúp mọi phép đo & overlay chạy siêu nhanh.'
    },

    /* ================= LEVEL 3: SPATIAL SQL & MEASUREMENT (15 bài) ================= */
    {
      id: 'G3-E1', level: 3, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Tìm địa điểm nằm trong Phường Bến Nghé (ST_Within)',
      tags: ['ST_Within', 'Spatial Filter'],
      tables: ['facilities', 'wards'],
      prompt: 'Dùng **`ST_Within(f.geom, w.geom)`** tìm tất cả địa điểm nằm **hoàn toàn bên trong** `Phường Bến Nghé` (`ward_id = 1`):\n- Điều kiện lọc: `w.ward_id = 1 AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)`.\n- Cột cần trả về: `fac_id`, `fac_name`, `category`.\n- Sắp xếp: `fac_id ASC`.',
      edgeCases: 'Quan sát xem `fac_id = 11` (`Cửa hàng Biên Giới` nằm đúng trên cạnh `10.782`) **CÓ xuất hiện không**?',
      hints: ['JOIN wards w ON w.ward_id = 1 AND ST_Within(f.geom, w.geom)'],
      starter: 'SELECT f.fac_id, f.fac_name, f.category\nFROM facilities f\nJOIN wards w ON w.ward_id = 1\n',
      solution: `SELECT f.fac_id, f.fac_name, f.category\nFROM facilities f\nJOIN wards w ON w.ward_id = 1 AND ST_Within(f.geom, w.geom)\nWHERE f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\nORDER BY f.fac_id ASC;`,
      explanation: '`ST_Within` loại bỏ điểm nằm đúng trên biên (`fac_id = 11`) — nếu muốn tính cả biên, dùng `ST_Intersects` hoặc `ST_CoveredBy`!'
    },
    {
      id: 'G3-E2', level: 3, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Đo diện tích (km²) các phường hợp lệ bằng geography',
      tags: ['ST_Area', 'geography'],
      tables: ['wards'],
      prompt: 'Từ bảng `wards`, chỉ lấy các phường **hợp lệ (`ST_IsValid(geom)`)** và tính diện tích chính xác theo **`km²`**:\n- Cột cần trả về:\n  - `ward_id`, `ward_name`\n  - `area_km2`: `ROUND((ST_Area(geom::geography) / 1000000.0)::numeric, 2)`.\n- Sắp xếp: `area_km2 DESC, ward_id ASC`.',
      edgeCases: '`1 km² = 1.000.000 m²` (chia cho `1000000.0` tránh chia nguyên!).',
      hints: ['ROUND((ST_Area(geom::geography) / 1000000.0)::numeric, 2) AS area_km2'],
      starter: 'SELECT ward_id, ward_name\nFROM wards\nWHERE ST_IsValid(geom)\n',
      solution: `SELECT ward_id, ward_name,\n  ROUND((ST_Area(geom::geography) / 1000000.0)::numeric, 2) AS area_km2\nFROM wards\nWHERE ST_IsValid(geom)\nORDER BY area_km2 DESC, ward_id ASC;`,
      explanation: 'Dùng `geom::geography` cho diện tích m² chính xác ngay cả khi không nhớ mã UTM của khu vực.'
    },
    {
      id: 'G3-E3', level: 3, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Đo chiều dài (m) của từng tuyến đường bằng ST_Length',
      tags: ['ST_Length', 'geography'],
      tables: ['roads'],
      prompt: 'Từ bảng `roads`, tính chiều dài thực tế (đơn vị **mét**) của cả 7 tuyến đường:\n- Cột cần trả về:\n  - `road_id`, `road_name`, `road_type`\n  - `length_m`: `ROUND(ST_Length(geom::geography)::numeric, 1)`.\n- Sắp xếp: `length_m DESC, road_id ASC`.',
      edgeCases: 'Thấy rõ tuyến `Điện Biên Phủ` dài nhất (~4 km) và `Hẻm Cụt Dangle` ngắn nhất.',
      hints: ['ROUND(ST_Length(geom::geography)::numeric, 1) AS length_m'],
      starter: 'SELECT road_id, road_name, road_type\nFROM roads\n',
      solution: `SELECT road_id, road_name, road_type,\n  ROUND(ST_Length(geom::geography)::numeric, 1) AS length_m\nFROM roads\nORDER BY length_m DESC, road_id ASC;`,
      explanation: 'Luôn cast `::geography` khi gọi `ST_Length` trên `EPSG:4326` để ra đơn vị mét!'
    },
    {
      id: 'G3-E4', level: 3, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Đo chu vi (m) của các phường hợp lệ (ST_Perimeter)',
      tags: ['ST_Perimeter', 'geography'],
      tables: ['wards'],
      prompt: 'Từ bảng `wards`, lấy các phường hợp lệ (`ST_IsValid(geom)`) và đo **chu vi** ranh giới (đơn vị **mét**):\n- Cột cần trả về:\n  - `ward_id`, `ward_name`\n  - `perimeter_m`: `ROUND(ST_Perimeter(geom::geography)::numeric, 1)`.\n- Sắp xếp: `perimeter_m DESC, ward_id ASC`.',
      edgeCases: 'Tỷ lệ `chu vi / diện tích` thường dùng để phát hiện đa giác **sliver** (mảnh dẹt bất thường).',
      hints: ['ROUND(ST_Perimeter(geom::geography)::numeric, 1) AS perimeter_m'],
      starter: 'SELECT ward_id, ward_name\nFROM wards\nWHERE ST_IsValid(geom)\n',
      solution: `SELECT ward_id, ward_name,\n  ROUND(ST_Perimeter(geom::geography)::numeric, 1) AS perimeter_m\nFROM wards\nWHERE ST_IsValid(geom)\nORDER BY perimeter_m DESC, ward_id ASC;`,
      explanation: '`ST_Perimeter` chỉ áp dụng cho Polygon/MultiPolygon (dùng `ST_Length` cho LineString).'
    },
    {
      id: 'G3-M1', level: 3, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Bẫy biên: So sánh ST_Contains vs ST_Covers vs ST_Intersects (điểm #11)',
      tags: ['ST_Contains', 'ST_Covers', 'ST_Intersects'],
      tables: ['wards', 'facilities'],
      prompt: 'Điểm **`fac_id = 11` (`Cửa hàng Biên Giới`)** nằm **đúng trên cạnh chung** giữa `Phường Bến Nghé (1)` và `Phường Đa Kao (2)`.\nHãy kiểm tra cả 3 predicate cho cặp `ward_id IN (1, 2)` và `fac_id = 11`:\n- Cột cần trả về: `ward_id`, `ward_name`, `st_contains`, `st_covers`, `st_intersects`.\n- Sắp xếp: `ward_id ASC`.',
      edgeCases: 'Cả 2 dòng sẽ đều cho **`ST_Contains = false`**, nhưng **`ST_Covers = true`** và **`ST_Intersects = true`**!',
      hints: ['ST_Contains(w.geom, f.geom) AS st_contains, ST_Covers(w.geom, f.geom) AS st_covers, ST_Intersects(w.geom, f.geom) AS st_intersects'],
      starter: 'SELECT w.ward_id, w.ward_name\nFROM wards w\nJOIN facilities f ON f.fac_id = 11\nWHERE w.ward_id IN (1, 2)\n',
      solution: `SELECT w.ward_id, w.ward_name,\n  ST_Contains(w.geom, f.geom) AS st_contains,\n  ST_Covers(w.geom, f.geom) AS st_covers,\n  ST_Intersects(w.geom, f.geom) AS st_intersects\nFROM wards w\nJOIN facilities f ON f.fac_id = 11\nWHERE w.ward_id IN (1, 2)\nORDER BY w.ward_id ASC;`,
      explanation: 'Hiểu rõ khác biệt điểm biên giúp bạn tránh làm rơi điểm khách hàng (`ST_Contains`) hoặc tránh đếm trùng 1 điểm vào 2 phường (`ST_Intersects`)!'
    },
    {
      id: 'G3-M2', level: 3, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Tìm tiện ích trong bán kính 1 km từ Chợ Bến Thành (ST_DWithin chuẩn GiST)',
      tags: ['ST_DWithin', 'ST_Distance', 'geography'],
      tables: ['facilities'],
      prompt: 'Tìm các địa điểm khác nằm trong **bán kính `1000` mét** tính từ **Chợ Bến Thành (`fac_id = 4`)**:\n- Bắt buộc lọc bằng **`ST_DWithin(f.geom::geography, h.geom::geography, 1000)`** *(không dùng `ST_Distance <= 1000` trong WHERE!)*.\n- Loại bỏ chính Chợ Bến Thành (`f.fac_id <> 4`), dòng `NULL` và `EMPTY`.\n- Cột cần trả về: `fac_id`, `fac_name`, `category`, `dist_m` (`ROUND(ST_Distance(...::geography)::numeric, 1)`).\n- Sắp xếp: `dist_m ASC, fac_id ASC`.',
      edgeCases: '`ST_DWithin` dùng được Spatial Index GiST còn `ST_Distance <= 1000` buộc quét toàn bảng!',
      hints: ['WHERE f.fac_id <> 4 AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom) AND ST_DWithin(f.geom::geography, h.geom::geography, 1000)'],
      starter: 'SELECT f.fac_id, f.fac_name, f.category\nFROM facilities f\nJOIN facilities h ON h.fac_id = 4\n',
      solution: `SELECT f.fac_id, f.fac_name, f.category,\n  ROUND(ST_Distance(f.geom::geography, h.geom::geography)::numeric, 1) AS dist_m\nFROM facilities f\nJOIN facilities h ON h.fac_id = 4\nWHERE f.fac_id <> 4\n  AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\n  AND ST_DWithin(f.geom::geography, h.geom::geography, 1000)\nORDER BY dist_m ASC, f.fac_id ASC;`,
      explanation: 'Mẫu chuẩn lọc bán kính: `WHERE ST_DWithin(..., radius_m)` + `SELECT ST_Distance(...)`!'
    },
    {
      id: 'G3-M3', level: 3, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Tìm các cặp phường giáp ranh (ST_Touches) vs chồng lấn (ST_Overlaps)',
      tags: ['ST_Touches', 'ST_Overlaps'],
      tables: ['wards'],
      prompt: 'So sánh cặp các phường **hợp lệ (`ST_IsValid`)** với nhau (`a.ward_id < b.ward_id`) để tìm cặp **chạm biên (`TOUCH`)** hoặc **chồng lấn (`OVERLAP`)**:\n- Cột cần trả về:\n  - `ward_a` (`a.ward_name`), `ward_b` (`b.ward_name`)\n  - `relation`: `\'OVERLAP\'` nếu `ST_Overlaps(a.geom, b.geom)`, `\'TOUCH\'` nếu `ST_Touches(a.geom, b.geom)`.\n- Sắp xếp: `relation ASC, ward_a ASC, ward_b ASC`.',
      edgeCases: 'Nhớ đặt `a.ward_id < b.ward_id` để không lặp ngược cặp `(A,B)` và `(B,A)` và không tự so chính mình!',
      hints: ['WHERE a.ward_id < b.ward_id AND ST_IsValid(a.geom) AND ST_IsValid(b.geom) AND (ST_Overlaps(a.geom, b.geom) OR ST_Touches(a.geom, b.geom))'],
      starter: 'SELECT a.ward_name AS ward_a, b.ward_name AS ward_b\nFROM wards a\nJOIN wards b ON a.ward_id < b.ward_id\n',
      solution: `SELECT a.ward_name AS ward_a, b.ward_name AS ward_b,\n  CASE WHEN ST_Overlaps(a.geom, b.geom) THEN 'OVERLAP' ELSE 'TOUCH' END AS relation\nFROM wards a\nJOIN wards b ON a.ward_id < b.ward_id\nWHERE ST_IsValid(a.geom) AND ST_IsValid(b.geom)\n  AND (ST_Overlaps(a.geom, b.geom) OR ST_Touches(a.geom, b.geom))\nORDER BY relation ASC, ward_a ASC, ward_b ASC;`,
      explanation: 'Với dữ liệu ranh giới hành chính chuẩn, mọi cặp giáp ranh chỉ được phép `TOUCH`, **không** được phép `OVERLAP`!'
    },
    {
      id: 'G3-M4', level: 3, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Tìm các tuyến đường cắt ngang qua từng phường (ST_Crosses)',
      tags: ['ST_Crosses'],
      tables: ['roads', 'wards'],
      prompt: 'Tìm các cặp **(tuyến đường, phường hợp lệ)** mà tuyến đường **cắt ngang ranh giới phường** (`ST_Crosses(r.geom, w.geom)` — tức có phần nằm trong và phần nằm ngoài phường!):\n- Điều kiện lọc: `ST_IsValid(w.geom) AND ST_Crosses(r.geom, w.geom)`.\n- Cột cần trả về: `road_id`, `road_name`, `ward_id`, `ward_name`.\n- Sắp xếp: `road_id ASC, ward_id ASC`.',
      edgeCases: 'Tuyến `Nguyễn Huệ` nằm **trọn bên trong** `Phường Bến Nghé` nên `ST_Crosses` = **`false`** (chỉ `ST_Within = true`!).',
      hints: ['JOIN wards w ON ST_IsValid(w.geom) AND ST_Crosses(r.geom, w.geom)'],
      starter: 'SELECT r.road_id, r.road_name, w.ward_id, w.ward_name\nFROM roads r\nJOIN wards w ON ST_IsValid(w.geom)\n',
      solution: `SELECT r.road_id, r.road_name, w.ward_id, w.ward_name\nFROM roads r\nJOIN wards w ON ST_IsValid(w.geom) AND ST_Crosses(r.geom, w.geom)\nORDER BY r.road_id ASC, w.ward_id ASC;`,
      explanation: '`ST_Crosses` phát hiện tuyến xuyên ranh giới; để lấy mọi đường có chạm phường (kể cả nằm trọn trong), dùng `ST_Intersects`.'
    },
    {
      id: 'G3-H1', level: 3, diff: 'hard', type: 'query', orderMatters: true,
      title: 'Tìm điểm trùng tọa độ chính xác bằng ST_Equals',
      tags: ['ST_Equals', 'Duplicate'],
      tables: ['facilities'],
      prompt: 'Trong bảng `facilities`, tìm các cặp địa điểm **khác mã nhưng trùng khít tọa độ** (`ST_Equals(a.geom, b.geom)`):\n- Điều kiện lọc: `a.fac_id < b.fac_id`, cả 2 đều `geom IS NOT NULL AND NOT ST_IsEmpty(geom)`.\n- Cột cần trả về: `fac_id_a`, `name_a`, `fac_id_b`, `name_b`.\n- Sắp xếp: `fac_id_a ASC, fac_id_b ASC`.',
      edgeCases: 'Tránh dùng `a.geom = b.geom` (trong PostGIS `=` kiểm bounding-box/byte exact, không chuẩn hình học như `ST_Equals`!).',
      hints: ['JOIN facilities b ON a.fac_id < b.fac_id AND ST_Equals(a.geom, b.geom)'],
      starter: 'SELECT a.fac_id AS fac_id_a, a.fac_name AS name_a, b.fac_id AS fac_id_b, b.fac_name AS name_b\nFROM facilities a\nJOIN facilities b ON a.fac_id < b.fac_id\n',
      solution: `SELECT a.fac_id AS fac_id_a, a.fac_name AS name_a,\n  b.fac_id AS fac_id_b, b.fac_name AS name_b\nFROM facilities a\nJOIN facilities b ON a.fac_id < b.fac_id\n  AND a.geom IS NOT NULL AND b.geom IS NOT NULL\n  AND NOT ST_IsEmpty(a.geom) AND NOT ST_IsEmpty(b.geom)\n  AND ST_Equals(a.geom, b.geom)\nORDER BY fac_id_a ASC, fac_id_b ASC;`,
      explanation: 'Dùng `ST_Equals` phát hiện bản ghi trùng vị trí kể cả khác thứ tự đỉnh polygon/line.'
    },
    {
      id: 'G3-H2', level: 3, diff: 'hard', type: 'query', orderMatters: true,
      title: 'Tìm điểm gần nhất trên tuyến đường (ST_ClosestPoint) & khoảng cách (m)',
      tags: ['ST_ClosestPoint', 'ST_Distance'],
      tables: ['facilities', 'roads'],
      prompt: 'Từ **Chợ Bến Thành (`fac_id = 4`)**, hãy tính **điểm chiếu gần nhất** trên từng tuyến đường `roads` và khoảng cách thực tế (mét):\n- Cột cần trả về:\n  - `road_id`, `road_name`\n  - `closest_wkt`: `ST_AsText(ST_ClosestPoint(r.geom, f.geom))`\n  - `dist_m`: `ROUND(ST_Distance(r.geom::geography, f.geom::geography)::numeric, 1)`\n- Chỉ lấy **3 tuyến gần nhất**, sắp xếp `dist_m ASC, road_id ASC`.',
      edgeCases: '`ST_ClosestPoint(road, point)` trả về điểm `snap` ngay trên thân đường (rất hay dùng để map-matching GPS!).',
      hints: ['Dùng ORDER BY dist_m ASC, road_id ASC LIMIT 3.'],
      starter: 'SELECT r.road_id, r.road_name\nFROM roads r\nJOIN facilities f ON f.fac_id = 4\n',
      solution: `SELECT r.road_id, r.road_name,\n  ST_AsText(ST_ClosestPoint(r.geom, f.geom)) AS closest_wkt,\n  ROUND(ST_Distance(r.geom::geography, f.geom::geography)::numeric, 1) AS dist_m\nFROM roads r\nJOIN facilities f ON f.fac_id = 4\nORDER BY dist_m ASC, r.road_id ASC\nLIMIT 3;`,
      explanation: 'Trong ứng dụng giao vận/gọi xe, `ST_ClosestPoint` dùng để bắt dính GPS tài xế vào tim đường gần nhất.'
    },
    {
      id: 'G3-H3', level: 3, diff: 'hard', type: 'query', orderMatters: true,
      title: 'Tính góc phương vị (ST_Azimuth) từ Chợ Bến Thành tới các bệnh viện',
      tags: ['ST_Azimuth', 'degrees'],
      tables: ['facilities'],
      prompt: 'Từ **Chợ Bến Thành (`fac_id = 4`)**, hãy tính **góc phương vị theo độ (`0°` = Bắc, `90°` = Đông, `180°` = Nam, `270°` = Tây)** và khoảng cách tới các bệnh viện (`category = \'hospital\'`):\n- Cột cần trả về:\n  - `fac_id`, `fac_name`\n  - `bearing_deg`: `ROUND(degrees(ST_Azimuth(h.geom::geography, f.geom::geography))::numeric, 1)`\n  - `dist_m`: `ROUND(ST_Distance(h.geom::geography, f.geom::geography)::numeric, 1)`\n- Sắp xếp: `dist_m ASC, fac_id ASC`.',
      edgeCases: '`ST_Azimuth` trả về **radian** nên nhớ bọc `degrees(...)`!',
      hints: ['degrees(ST_Azimuth(h.geom::geography, f.geom::geography))'],
      starter: 'SELECT f.fac_id, f.fac_name\nFROM facilities f\nJOIN facilities h ON h.fac_id = 4\n',
      solution: `SELECT f.fac_id, f.fac_name,\n  ROUND(degrees(ST_Azimuth(h.geom::geography, f.geom::geography))::numeric, 1) AS bearing_deg,\n  ROUND(ST_Distance(h.geom::geography, f.geom::geography)::numeric, 1) AS dist_m\nFROM facilities f\nJOIN facilities h ON h.fac_id = 4\nWHERE f.category = 'hospital' AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\nORDER BY dist_m ASC, f.fac_id ASC;`,
      explanation: '`ST_Azimuth` hỗ trợ phân tích hướng di chuyển, vùng phủ sóng ăng-ten (sector) và chỉ hướng điều hướng.'
    },
    {
      id: 'G3-C1', level: 3, diff: 'combo', type: 'query', orderMatters: true,
      title: 'Tìm 3 tiện ích gần nhất bằng toán tử KNN (<->) + LATERAL',
      tags: ['KNN', '<->', 'ORDER BY'],
      tables: ['facilities'],
      prompt: 'Từ **Nhà thờ Đức Bà (`fac_id = 5`)**, dùng toán tử khoảng cách **`<->`** (KNN — tương thích GiST Index!) để lấy **3 địa điểm gần nhất** (loại bỏ chính nó, `NULL`, `EMPTY`):\n- Cột cần trả về: `fac_id`, `fac_name`, `category`, `dist_m` (`ROUND(ST_Distance(f.geom::geography, h.geom::geography)::numeric, 1)`).\n- Sắp xếp: `f.geom <-> h.geom ASC, f.fac_id ASC` và `LIMIT 3`.',
      edgeCases: 'Lưu ý `<->` trên `geometry(4326)` xấp xỉ độ phẳng ở phạm vi TP.HCM rất tốt; nếu cần chính xác toàn cầu trên mặt cầu dùng `f.geom::geography <-> h.geom::geography`!',
      hints: ['ORDER BY f.geom::geography <-> h.geom::geography ASC, f.fac_id ASC LIMIT 3'],
      starter: 'SELECT f.fac_id, f.fac_name, f.category\nFROM facilities f\nJOIN facilities h ON h.fac_id = 5\n',
      solution: `SELECT f.fac_id, f.fac_name, f.category,\n  ROUND(ST_Distance(f.geom::geography, h.geom::geography)::numeric, 1) AS dist_m\nFROM facilities f\nJOIN facilities h ON h.fac_id = 5\nWHERE f.fac_id <> 5 AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\nORDER BY f.geom::geography <-> h.geom::geography ASC, f.fac_id ASC\nLIMIT 3;`,
      explanation: 'Toán tử `<->` trong `ORDER BY ... LIMIT K` cho phép PostgreSQL lấy đúng Top-K gần nhất mà không phải tính khoảng cách tới cả triệu dòng!'
    },
    {
      id: 'G3-C2', level: 3, diff: 'combo', type: 'query', orderMatters: true,
      title: 'Tìm các phường cách xa nhau (ST_Disjoint) & khoảng cách gần nhất giữa chúng',
      tags: ['ST_Disjoint', 'ST_Distance'],
      tables: ['wards'],
      prompt: 'Tìm các cặp phường **hợp lệ (`ST_IsValid`)** mà **không hề chạm hay chồng lấn nhau (`ST_Disjoint(a.geom, b.geom)`)**, và đo khoảng cách giữa 2 ranh giới đó:\n- Điều kiện lọc: `a.ward_id < b.ward_id AND ST_IsValid(a.geom) AND ST_IsValid(b.geom) AND ST_Disjoint(a.geom, b.geom)`.\n- Cột cần trả về: `ward_a` (`a.ward_name`), `ward_b` (`b.ward_name`), `gap_m` (`ROUND(ST_Distance(a.geom::geography, b.geom::geography)::numeric, 1)`).\n- Sắp xếp: `gap_m ASC, ward_a ASC, ward_b ASC`.',
      edgeCases: 'Quan sát khe hở nhỏ ~`219 m` giữa `Phường Đa Kao` và `Phường Bình Thạnh Tây` — đây chính là lỗi **gap** sẽ xử lý sâu ở Level 6!',
      hints: ['ST_Disjoint(a.geom, b.geom)', 'ROUND(ST_Distance(a.geom::geography, b.geom::geography)::numeric, 1) AS gap_m'],
      starter: 'SELECT a.ward_name AS ward_a, b.ward_name AS ward_b\nFROM wards a\nJOIN wards b ON a.ward_id < b.ward_id\n',
      solution: `SELECT a.ward_name AS ward_a, b.ward_name AS ward_b,\n  ROUND(ST_Distance(a.geom::geography, b.geom::geography)::numeric, 1) AS gap_m\nFROM wards a\nJOIN wards b ON a.ward_id < b.ward_id\nWHERE ST_IsValid(a.geom) AND ST_IsValid(b.geom)\n  AND ST_Disjoint(a.geom, b.geom)\nORDER BY gap_m ASC, ward_a ASC, ward_b ASC;`,
      explanation: '`ST_Disjoint` + `ST_Distance` giúp tự động phát hiện khe hở (gap) giữa các mảnh ranh giới hành chính.'
    },
    {
      id: 'G3-R1', level: 3, diff: 'real', type: 'query', orderMatters: true,
      title: '[Thực tế] Bệnh viện trong bán kính 2 km từ từng trường học (Excel Level 3)',
      tags: ['ST_DWithin', 'ST_Distance', 'Healthcare'],
      tables: ['facilities'],
      prompt: '[Bài thực tế theo PostGIS Excel Level 3] Phân tích khả năng tiếp cận y tế: với mỗi **trường học (`category = \'school\'`)**, tìm các **bệnh viện (`category = \'hospital\'`)** nằm trong bán kính **`2000` mét** (`ST_DWithin`):\n- Cột cần trả về:\n  - `school_name` (`s.fac_name`)\n  - `hospital_name` (`h.fac_name`)\n  - `dist_m`: `ROUND(ST_Distance(s.geom::geography, h.geom::geography)::numeric, 1)`.\n- Loại bỏ điểm trùng/rỗng (`geom IS NOT NULL AND NOT ST_IsEmpty(geom)`), **không** lấy trùng `h.fac_id = 14` (giữ `h.fac_id <> 14` để không tính 2 lần BV Gia Định!).\n- Sắp xếp: `school_name ASC, dist_m ASC, hospital_name ASC`.',
      edgeCases: 'Thấy rõ vai trò làm sạch duplicate (`fac_id = 14`) trước khi phân tích tiếp cận dịch vụ!',
      hints: ["WHERE s.category = 'school' AND h.category = 'hospital' AND h.fac_id <> 14 AND ST_DWithin(s.geom::geography, h.geom::geography, 2000)"],
      starter: "SELECT s.fac_name AS school_name, h.fac_name AS hospital_name\nFROM facilities s\nJOIN facilities h ON s.category = 'school' AND h.category = 'hospital'\n",
      solution: `SELECT s.fac_name AS school_name,\n  h.fac_name AS hospital_name,\n  ROUND(ST_Distance(s.geom::geography, h.geom::geography)::numeric, 1) AS dist_m\nFROM facilities s\nJOIN facilities h\n  ON s.category = 'school' AND h.category = 'hospital'\n AND h.fac_id <> 14\n AND s.geom IS NOT NULL AND h.geom IS NOT NULL\n AND NOT ST_IsEmpty(s.geom) AND NOT ST_IsEmpty(h.geom)\n AND ST_DWithin(s.geom::geography, h.geom::geography, 2000)\nORDER BY school_name ASC, dist_m ASC, hospital_name ASC;`,
      explanation: 'Bài toán chuẩn đô thị: `ST_DWithin` lọc nhanh theo bán kính + `ST_Distance` trả khoảng cách chính xác.'
    },
    {
      id: 'G3-R2', level: 3, diff: 'real', type: 'query', orderMatters: true,
      title: '[Thực tế] Báo cáo diện tích & số điểm tiện ích theo từng phường (Excel Level 3)',
      tags: ['LEFT JOIN', 'ST_Covers', 'ST_Area'],
      tables: ['wards', 'facilities'],
      prompt: '[Bài thực tế theo PostGIS Excel Level 3] Lập báo cáo tổng quan cho **tất cả 5 phường hợp lệ (`ST_IsValid`)**:\n- Dùng **`LEFT JOIN`** + **`ST_Covers(w.geom, f.geom)`** (chỉ nối tiện ích `f.is_active = 1 AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)`).\n- Cột cần trả về:\n  - `ward_id`, `ward_name`\n  - `area_km2`: `ROUND((ST_Area(w.geom::geography) / 1000000.0)::numeric, 2)`\n  - `fac_cnt`: số địa điểm phủ trong phường (`COUNT(f.fac_id)`)\n- Sắp xếp: `fac_cnt DESC, ward_id ASC`.',
      edgeCases: 'Dùng `COUNT(f.fac_id)` (KHÔNG dùng `COUNT(*)`) khi `LEFT JOIN` để phường trống vẫn ra `0`, không phải `1`!',
      hints: ['LEFT JOIN facilities f ON f.is_active = 1 AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom) AND ST_Covers(w.geom, f.geom)'],
      starter: 'SELECT w.ward_id, w.ward_name\nFROM wards w\nWHERE ST_IsValid(w.geom)\n',
      solution: `SELECT w.ward_id, w.ward_name,\n  ROUND((ST_Area(w.geom::geography) / 1000000.0)::numeric, 2) AS area_km2,\n  COUNT(f.fac_id)::int AS fac_cnt\nFROM wards w\nLEFT JOIN facilities f\n  ON f.is_active = 1\n AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\n AND ST_Covers(w.geom, f.geom)\nWHERE ST_IsValid(w.geom)\nGROUP BY w.ward_id, w.ward_name, w.geom\nORDER BY fac_cnt DESC, w.ward_id ASC;`,
      explanation: 'Lưu ý: `fac_id = 11` (nằm đúng biên `Bến Nghé`/`Đa Kao`) được `ST_Covers` tính vào cả 2 phường — ta sẽ xử lý khử đếm trùng ở **Level 5**!'
    }
  ]
};
