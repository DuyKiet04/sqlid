'use strict';
/* PostGIS Đợt 2: Full kiến thức & 45 bài tập (Level 4, Level 5, Level 6) — chuẩn LeetCode chi tiết từng gạch đầu dòng */

window.PRACTICE_CHUNKS['gis-04-06'] = {
  theory: {
    4: {
      headline: 'Level 4 · Spatial Processing & Overlay Analysis (Xử lý hình học & Chồng lớp)',
      sections: [
        {
          title: '1. Các phép Overlay kinh điển trong PostGIS',
          table: {
            headers: ['Hàm', 'Kết quả trả về', 'Lưu ý thực tế'],
            rows: [
              ['ST_Buffer(geog, met)', 'Vùng đệm quanh điểm/đường/vùng', 'Cast `::geography` để truyền **mét**, rồi `::geometry` để vẽ bản đồ!'],
              ['ST_Intersection(a, b)', 'Phần **giao nhau** giữa A và B', 'Có thể trả về `GeometryCollection` → dùng `ST_CollectionExtract`'],
              ['ST_Union(a, b) / ST_Union(geom)', '**Hợp nhất** xóa biên trùng bên trong', 'Khác `ST_Collect` (chỉ gom vỏ, **không** xóa chồng lấn!)'],
              ['ST_Difference(a, b)', 'Phần thuộc **A nhưng không thuộc B**', 'Tính diện tích đất an toàn ngoài vùng ngập'],
              ['ST_SymDifference(a, b)', 'Phần chỉ thuộc A hoặc chỉ thuộc B', 'So sánh ranh giới quy hoạch cũ vs mới'],
              ['ST_Subdivide(geom, max_v)', 'Chặt polygon khổng lồ thành mảnh nhỏ', 'Tăng tốc `ST_Intersects` gấp 10–50×!']
            ]
          }
        },
        {
          title: '2. Xử lý Multi* / GeometryCollection & Đơn giản hóa (Simplify)',
          bullets: [
            '**`ST_Collect` vs `ST_Union`**: `ST_Collect` siêu nhanh nhưng giữ nguyên phần đè (cộng diện tích sẽ bị nhân đôi!). `ST_Union` tốn CPU hơn nhưng **xóa sạch phần chồng lấn**.',
            '**`ST_Dump(geom)`**: bung `MultiPolygon` / `GeometryCollection` thành từng dòng đơn `(ST_Dump(geom)).geom`.',
            '**`ST_CollectionExtract(geom, type)`**: `1` = Point, `2` = LineString, `3` = Polygon — cực quan trọng sau `ST_Intersection` hoặc `ST_MakeValid`!',
            '**`ST_Centroid` vs `ST_PointOnSurface`**: với đa giác hình chữ C/L, `ST_Centroid` có thể rơi **ra ngoài** vùng; `ST_PointOnSurface` **luôn đảm bảo nằm bên trong**!'
          ],
          code: "-- Vùng phục vụ 500m quanh các bệnh viện (gộp không cộng trùng)\nSELECT ST_Union(ST_Buffer(geom::geography, 500)::geometry) AS service_zone\nFROM facilities\nWHERE category = 'hospital' AND fac_id <> 14 AND geom IS NOT NULL;"
        },
        {
          title: '3. Phòng tránh lỗi TopologyException & sai CRS khi Overlay',
          paragraphs: [
            'Trước khi chạy `ST_Intersection` / `ST_Union` / `ST_Difference`, **luôn đảm bảo**: (1) cả 2 lớp **cùng `SRID`** (đo/simplify nên chiếu sang **`UTM 32648`**), (2) lọc **`ST_IsValid(geom)`** (hoặc sửa trước bằng `ST_MakeValid`).'
          ]
        }
      ]
    },
    5: {
      headline: 'Level 5 · Spatial Joins, Aggregation, LATERAL KNN & Clustering',
      sections: [
        {
          title: '1. Kiểm soát Grain & Chống Duplicate khi Spatial JOIN',
          bullets: [
            '**Luôn dùng `LEFT JOIN`** khi đếm tiện ích/đường theo phường để phường không có đối tượng vẫn hiện `0` (dùng `COUNT(f.fac_id)`, KHÔNG dùng `COUNT(*)`!).',
            '**Bẫy nhân đôi điểm nằm đúng biên**: điểm `fac_id = 11` nằm trên cạnh `Bến Nghé ↔ Đa Kao` sẽ khớp **2 phường** khi dùng `ST_Intersects`/`ST_Covers`! Giải pháp: dùng **`DISTINCT ON (f.fac_id)`** (ưu tiên 1 phường theo quy tắc nghiệp vụ) hoặc `ROW_NUMBER()`.',
            '**Chống fan-out nhiều bảng**: khi báo cáo vừa đếm `schools`, vừa đếm `hospitals`, vừa tính `road_len_m` → **tách thành từng CTE tổng hợp về `ward_id` trước khi `LEFT JOIN` lại**!'
          ]
        },
        {
          title: '2. LATERAL KNN (Top-N gần nhất cho mỗi dòng)',
          paragraphs: [
            'Khi cần *"mỗi trường học tìm 1 (hoặc 3) bệnh viện gần nhất"*, **`CROSS JOIN LATERAL`** kết hợp **`ORDER BY ... <-> ... LIMIT K`** là mẫu chuẩn nhanh nhất trong PostGIS!'
          ],
          code: "SELECT s.fac_name AS school, h.fac_name AS nearest_hosp,\n  ROUND(ST_Distance(s.geom::geography, h.geom::geography)::numeric, 1) AS dist_m\nFROM facilities s\nCROSS JOIN LATERAL (\n  SELECT fac_name, geom FROM facilities\n  WHERE category = 'hospital' AND fac_id <> 14 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n  ORDER BY geom::geography <-> s.geom::geography LIMIT 1\n) h\nWHERE s.category = 'school';"
        },
        {
          title: '3. Phân cụm không gian (Clustering) trực tiếp bằng SQL',
          table: {
            headers: ['Hàm', 'Bản chất', 'Tham số chính'],
            rows: [
              ['ST_ClusterKMeans(geom, k)', 'Window function chia đúng `k` cụm', 'Chạy trên `UTM 32648` để khoảng cách chuẩn mét'],
              ['ST_ClusterDBSCAN(geom, eps, minpts)', 'Window function gom theo mật độ, tự tách **noise = NULL**', 'Trên `UTM 32648`, `eps = 600` nghĩa là bán kính 600m!'],
              ['ST_SnapToGrid(geom, size)', 'Làm tròn tọa độ vào ô lưới (heatmap vuông)', 'Trên `4326`, `0.01° ≈ 1.1 km`']
            ]
          }
        }
      ]
    },
    6: {
      headline: 'Level 6 · Spatial Data Quality, Validation & Topology Concepts',
      sections: [
        {
          title: '1. Phân biệt Lỗi Geometry (đơn lẻ) vs Lỗi Topology (quan hệ giữa nhiều hình)',
          table: {
            headers: ['Loại lỗi', 'Ví dụ thực tế', 'Cách phát hiện bằng Vector SQL'],
            rows: [
              ['Invalid geometry', 'Polygon hình nơ bướm (self-intersection), hở vòng', '`ST_IsValid(geom)`, `ST_IsValidReason(geom)`'],
              ['Empty / NULL', '`POINT EMPTY`, tọa độ `NULL`', '`geom IS NULL OR ST_IsEmpty(geom)`'],
              ['Overlap (chồng lấn)', '2 phường đè diện tích lên nhau', '`ST_Overlaps(a.geom, b.geom)`'],
              ['Gap (khe hở)', '2 phường lẽ ra khít nhưng cách nhau 200m', '`ST_Disjoint` + `ST_DWithin(..., 500)`'],
              ['Sliver (mảnh dẹt)', 'Mảnh vụn dài hẹp sinh ra sau overlay', 'Chỉ số `4π * Area / Perimeter²` rất nhỏ'],
              ['Dangle (đường cụt)', 'Đầu mút đường lơ lửng không nối mạng', 'Tách `ST_StartPoint` / `ST_EndPoint` kiểm cô lập']
            ]
          },
          paragraphs: [
            '*(Lưu ý môi trường WASM: extension `postgis_topology` (`node`/`edge`/`face`/`ValidateTopology`) thường chỉ cài trên PostgreSQL Server. Toàn bộ bài kiểm tra lỗi QA & Topology ở Level 6 đều chạy LIVE bằng Vector SQL chuẩn PostGIS!)*'
          ]
        },
        {
          title: '2. Sửa lỗi có kiểm soát bằng ST_MakeValid + ST_CollectionExtract',
          paragraphs: [
            'Khi chạy **`ST_MakeValid(bad_poly)`**, PostGIS có thể trả về `GeometryCollection` lẫn cả `Polygon`, `LineString` và `Point` thừa! Để đưa vào bảng đích `geometry(MultiPolygon, 4326)`, luôn lọc đúng chiều bằng **`ST_Multi(ST_CollectionExtract(ST_MakeValid(geom), 3))`** và ghi lại log trước/sau (`area_before`, `area_after`, `reason`).'
          ],
          code: "SELECT ward_id, ward_name,\n  ST_IsValidReason(geom) AS reason_before,\n  ST_IsValid(ST_MakeValid(geom)) AS valid_after,\n  ST_GeometryType(ST_Multi(ST_CollectionExtract(ST_MakeValid(geom), 3))) AS clean_type\nFROM wards\nWHERE NOT ST_IsValid(geom);"
        }
      ]
    }
  },

  problems: [
    /* ================= LEVEL 4: OVERLAY & PROCESSING (15 bài) ================= */
    {
      id: 'G4-E1', level: 4, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Tạo vùng đệm 500m quanh các bệnh viện (ST_Buffer)',
      tags: ['ST_Buffer', 'geography', 'Map'],
      tables: ['facilities'],
      prompt: 'Tạo **vùng phục vụ bán kính `500` mét** quanh từng bệnh viện (loại bỏ dòng trùng `fac_id = 14`):\n- Điều kiện lọc: `category = \'hospital\' AND fac_id <> 14 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)`.\n- Tạo `buf_geom = ST_Buffer(geom::geography, 500)::geometry`.\n- Cột cần trả về:\n  - `fac_id`, `fac_name`\n  - `area_km2`: `ROUND((ST_Area(ST_Buffer(geom::geography, 500)) / 1000000.0)::numeric, 2)` *(xấp xỉ `π × 0.5² ≈ 0.79 km²`)*\n  - `buf_geom` *(để xem vòng tròn trên tab **`Bản đồ`**!)*\n- Sắp xếp: `fac_id ASC`.',
      edgeCases: 'Tuyệt đối KHÔNG gọi `ST_Buffer(geom, 500)` trên `SRID 4326` (nó tạo vòng tròn bán kính 500 **độ**!).',
      hints: ['ST_Buffer(geom::geography, 500)::geometry AS buf_geom'],
      starter: "SELECT fac_id, fac_name\nFROM facilities\nWHERE category = 'hospital' AND fac_id <> 14\n",
      solution: `SELECT fac_id, fac_name,\n  ROUND((ST_Area(ST_Buffer(geom::geography, 500)) / 1000000.0)::numeric, 2) AS area_km2,\n  ST_Buffer(geom::geography, 500)::geometry AS buf_geom\nFROM facilities\nWHERE category = 'hospital' AND fac_id <> 14\n  AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\nORDER BY fac_id ASC;`,
      explanation: 'Cast `::geography` giúp `ST_Buffer` hiểu đơn vị mét chính xác ngay trên tọa độ WGS84.'
    },
    {
      id: 'G4-E2', level: 4, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Tâm vùng: ST_Centroid vs ST_PointOnSurface trên wards',
      tags: ['ST_Centroid', 'ST_PointOnSurface'],
      tables: ['wards'],
      prompt: 'Với các phường hợp lệ (`ST_IsValid(geom)`), hãy tạo điểm đại diện đặt nhãn bản đồ bằng cả `ST_Centroid` và `ST_PointOnSurface`:\n- Cột cần trả về:\n  - `ward_id`, `ward_name`\n  - `centroid_wkt`: `ST_AsText(ST_Centroid(geom))`\n  - `pos_inside`: `ST_Covers(geom, ST_PointOnSurface(geom))` *(luôn `true`!)*\n- Sắp xếp: `ward_id ASC`.',
      edgeCases: 'Với phường hình chữ nhật tâm 2 hàm trùng nhau, nhưng với đa giác lõm/chữ C thì `ST_Centroid` có thể rơi ra ngoài!',
      hints: ['ST_Covers(geom, ST_PointOnSurface(geom)) AS pos_inside'],
      starter: 'SELECT ward_id, ward_name\nFROM wards\nWHERE ST_IsValid(geom)\n',
      solution: `SELECT ward_id, ward_name,\n  ST_AsText(ST_Centroid(geom)) AS centroid_wkt,\n  ST_Covers(geom, ST_PointOnSurface(geom)) AS pos_inside\nFROM wards\nWHERE ST_IsValid(geom)\nORDER BY ward_id ASC;`,
      explanation: 'Khi đặt label hoặc gán đại diện vùng hành chính, `ST_PointOnSurface` an toàn tuyệt đối vì luôn nằm trên bề mặt polygon.'
    },
    {
      id: 'G4-E3', level: 4, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Hộp bao ST_Envelope & bao lồi ST_ConvexHull cho tuyến đường',
      tags: ['ST_Envelope', 'ST_ConvexHull', 'Map'],
      tables: ['roads'],
      prompt: 'Với 3 tuyến đường `road_id IN (1, 2, 3)`, hãy dựng **Bounding Box (`ST_Envelope`)** và **Convex Hull (`ST_ConvexHull`)**:\n- Cột cần trả về:\n  - `road_id`, `road_name`\n  - `env_area_m2`: `ROUND(ST_Area(ST_Envelope(geom)::geography)::numeric, 0)`\n  - `hull_area_m2`: `ROUND(ST_Area(ST_ConvexHull(geom)::geography)::numeric, 0)`\n  - `hull_geom`: `ST_ConvexHull(geom)` *(xem trên **`Bản đồ`**!)*\n- Sắp xếp: `road_id ASC`.',
      edgeCases: 'Diện tích `ST_ConvexHull` luôn `<=` diện tích `ST_Envelope`.',
      hints: ['ST_Envelope(geom)', 'ST_ConvexHull(geom)'],
      starter: 'SELECT road_id, road_name\nFROM roads\nWHERE road_id IN (1, 2, 3)\n',
      solution: `SELECT road_id, road_name,\n  ROUND(ST_Area(ST_Envelope(geom)::geography)::numeric, 0) AS env_area_m2,\n  ROUND(ST_Area(ST_ConvexHull(geom)::geography)::numeric, 0) AS hull_area_m2,\n  ST_ConvexHull(geom) AS hull_geom\nFROM roads\nWHERE road_id IN (1, 2, 3)\nORDER BY road_id ASC;`,
      explanation: '`ST_Envelope` & `ST_ConvexHull` giúp dựng nhanh khung bao phục vụ hiển thị bản đồ và lọc thô.'
    },
    {
      id: 'G4-E4', level: 4, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Đơn giản hóa hình học: ST_Simplify vs ST_SimplifyPreserveTopology',
      tags: ['ST_Simplify', 'UTM 32648'],
      tables: ['roads'],
      prompt: 'Để giảm dung lượng truyền tải lên WebGIS, chiếu đường `roads` sang **`UTM 32648`** (để truyền tolerance theo **mét**) và đơn giản hóa với sai số **`50` mét**:\n- Cột cần trả về:\n  - `road_id`, `road_name`\n  - `pts_before`: `ST_NPoints(geom)`\n  - `pts_after`: `ST_NPoints(ST_SimplifyPreserveTopology(ST_Transform(geom, 32648), 50))`\n- Sắp xếp: `road_id ASC`.',
      edgeCases: 'Dùng `ST_SimplifyPreserveTopology` tránh làm méo/tự cắt hình khi simplify mạnh.',
      hints: ['ST_SimplifyPreserveTopology(ST_Transform(geom, 32648), 50)'],
      starter: 'SELECT road_id, road_name, ST_NPoints(geom) AS pts_before\nFROM roads\n',
      solution: `SELECT road_id, road_name,\n  ST_NPoints(geom)::int AS pts_before,\n  ST_NPoints(ST_SimplifyPreserveTopology(ST_Transform(geom, 32648), 50))::int AS pts_after\nFROM roads\nORDER BY road_id ASC;`,
      explanation: 'Khi xuất GeoJSON/MVT ở zoom nhỏ, `ST_SimplifyPreserveTopology` giúp nhẹ file gấp nhiều lần mà không vỡ ranh giới.'
    },
    {
      id: 'G4-M1', level: 4, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Chồng lớp ST_Intersection: Diện tích ngập trong từng phường',
      tags: ['ST_Intersection', 'Overlay', 'Map'],
      tables: ['wards', 'flood_zones'],
      prompt: 'Tính phần giao (`ST_Intersection`) giữa các phường hợp lệ (`wards`, `ST_IsValid`) và vùng ngập (`flood_zones`):\n- Điều kiện nối: `ST_IsValid(w.geom) AND ST_Intersects(w.geom, f.geom)`.\n- Cột cần trả về:\n  - `ward_name`, `zone_name`, `severity`\n  - `inter_m2`: `ROUND(ST_Area(ST_Intersection(w.geom, f.geom)::geography)::numeric, 0)`\n  - `inter_geom`: `ST_Intersection(w.geom, f.geom)` *(xem trên **`Bản đồ`**!)*\n- Sắp xếp: `inter_m2 DESC, ward_name ASC`.',
      edgeCases: 'Luôn ghép `ST_Intersects(a, b)` trong `ON` để chỉ chạy `ST_Intersection` trên các cặp thực sự chạm nhau!',
      hints: ['JOIN flood_zones f ON ST_Intersects(w.geom, f.geom)'],
      starter: 'SELECT w.ward_name, f.zone_name, f.severity\nFROM wards w\nJOIN flood_zones f ON ST_Intersects(w.geom, f.geom)\nWHERE ST_IsValid(w.geom)\n',
      solution: `SELECT w.ward_name, f.zone_name, f.severity,\n  ROUND(ST_Area(ST_Intersection(w.geom, f.geom)::geography)::numeric, 0) AS inter_m2,\n  ST_Intersection(w.geom, f.geom) AS inter_geom\nFROM wards w\nJOIN flood_zones f ON ST_Intersects(w.geom, f.geom)\nWHERE ST_IsValid(w.geom)\nORDER BY inter_m2 DESC, w.ward_name ASC;`,
      explanation: 'Tổ hợp `ON ST_Intersects(...)` + `SELECT ST_Intersection(...)` là chuẩn vàng của phân tích Overlay.'
    },
    {
      id: 'G4-M2', level: 4, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Gộp vùng giáp ranh bằng ST_Union (Bến Nghé + Đa Kao)',
      tags: ['ST_Union', 'Map'],
      tables: ['wards'],
      prompt: 'Gộp 2 phường giáp ranh **`Phường Bến Nghé (1)`** và **`Phường Đa Kao (2)`** thành **1 vùng duy nhất** (xóa đường biên chung):\n- Điều kiện lọc: `ward_id IN (1, 2)`.\n- Cột cần trả về (1 dòng):\n  - `geom_type`: `ST_GeometryType(ST_Union(geom))`\n  - `total_km2`: `ROUND((ST_Area(ST_Union(geom)::geography) / 1000000.0)::numeric, 2)`\n  - `merged_geom`: `ST_Union(geom)` *(xem trên **`Bản đồ`**!)*',
      edgeCases: 'Vì 2 phường chung cạnh nên `ST_Union` trả về `ST_Polygon` liền mạch, không còn vạch chia ở `10.782`!',
      hints: ['ST_Union(geom) AS merged_geom'],
      starter: 'SELECT ST_GeometryType(ST_Union(geom)) AS geom_type\nFROM wards\nWHERE ward_id IN (1, 2);\n',
      solution: `SELECT ST_GeometryType(ST_Union(geom)) AS geom_type,\n  ROUND((ST_Area(ST_Union(geom)::geography) / 1000000.0)::numeric, 2) AS total_km2,\n  ST_Union(geom) AS merged_geom\nFROM wards\nWHERE ward_id IN (1, 2);`,
      explanation: '`ST_Union` gộp nhiều phường thành quận (dissolve) mà không giữ lại biên nội bộ hay cộng trùng.'
    },
    {
      id: 'G4-M3', level: 4, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Phần đất không bị ngập của từng phường (ST_Difference)',
      tags: ['ST_Difference', 'ST_Union', 'LEFT JOIN'],
      tables: ['wards', 'flood_zones'],
      prompt: 'Với **5 phường hợp lệ (`ST_IsValid`)**, hãy trừ đi phần **vùng ngập giao cắt** để tính **diện tích an toàn (`safe_km2`)**:\n- Mẹo: trước khi `ST_Difference`, gộp tất cả vùng ngập giao với phường bằng `ST_Union(f.geom)`.\n- Nếu phường không ngập (`NULL`), giữ nguyên `w.geom` bằng `COALESCE(ST_Difference(w.geom, fu), w.geom)`.\n- Cột cần trả về: `ward_id`, `ward_name`, `safe_km2` (`ROUND((ST_Area(...::geography)/1000000.0)::numeric, 2)`).\n- Sắp xếp: `ward_id ASC`.',
      edgeCases: 'Nếu join thẳng rồi gọi `ST_Difference` từng dòng không `ST_Union` trước, diện tích sẽ bị lặp nếu 1 phường dính 2 vùng ngập!',
      hints: ['Dùng CTE fw gom ST_Union(f.geom) theo w.ward_id trước rồi LEFT JOIN lại wards.'],
      starter: 'WITH fw AS (\n  \n)\n',
      solution: `WITH fw AS (\n  SELECT w.ward_id, ST_Union(f.geom) AS flood_u\n  FROM wards w\n  JOIN flood_zones f ON ST_Intersects(w.geom, f.geom)\n  WHERE ST_IsValid(w.geom)\n  GROUP BY w.ward_id\n)\nSELECT w.ward_id, w.ward_name,\n  ROUND((ST_Area(CASE WHEN fw.flood_u IS NULL THEN w.geom ELSE ST_Difference(w.geom, fw.flood_u) END::geography) / 1000000.0)::numeric, 2) AS safe_km2\nFROM wards w\nLEFT JOIN fw ON fw.ward_id = w.ward_id\nWHERE ST_IsValid(w.geom)\nORDER BY w.ward_id ASC;`,
      explanation: 'Luôn gộp `ST_Union` tập trừ (mask) trước khi `ST_Difference` để kết quả đúng và không nhân dòng.'
    },
    {
      id: 'G4-M4', level: 4, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Phần không trùng lặp giữa Đa Kao và Võ Thị Sáu (ST_SymDifference)',
      tags: ['ST_SymDifference', 'Overlay', 'Map'],
      tables: ['wards'],
      prompt: 'Tính **`ST_SymDifference(a.geom, b.geom)`** (hiệu đối xứng — bỏ phần chồng lấn ở giữa!) giữa `Phường Đa Kao (ward_id = 2)` và `Phường Võ Thị Sáu (ward_id = 3)`:\n- Cột cần trả về (1 dòng):\n  - `geom_type`: `ST_GeometryType(sym_geom)`\n  - `sym_km2`: `ROUND((ST_Area(sym_geom::geography) / 1000000.0)::numeric, 2)`\n  - `overlap_km2`: `ROUND((ST_Area(ST_Intersection(a.geom, b.geom)::geography) / 1000000.0)::numeric, 2)`\n  - `sym_geom` *(xem lỗ khoét chồng lấn trên **`Bản đồ`**!)*',
      edgeCases: '`Area(A) + Area(B) - 2 × Area(A∩B) = Area(SymDifference)`.',
      hints: ['ST_SymDifference(a.geom, b.geom) AS sym_geom'],
      starter: 'SELECT ST_GeometryType(ST_SymDifference(a.geom, b.geom)) AS geom_type\nFROM wards a\nJOIN wards b ON a.ward_id = 2 AND b.ward_id = 3;\n',
      solution: `SELECT ST_GeometryType(ST_SymDifference(a.geom, b.geom)) AS geom_type,\n  ROUND((ST_Area(ST_SymDifference(a.geom, b.geom)::geography) / 1000000.0)::numeric, 2) AS sym_km2,\n  ROUND((ST_Area(ST_Intersection(a.geom, b.geom)::geography) / 1000000.0)::numeric, 2) AS overlap_km2,\n  ST_SymDifference(a.geom, b.geom) AS sym_geom\nFROM wards a\nJOIN wards b ON a.ward_id = 2 AND b.ward_id = 3;`,
      explanation: '`ST_SymDifference` cực tiện khi so sánh sự thay đổi ranh giới giữa 2 phiên bản dữ liệu bản đồ.'
    },
    {
      id: 'G4-H1', level: 4, diff: 'hard', type: 'query', orderMatters: true,
      title: 'Gom & bung hình học: ST_Collect → ST_Dump → ST_NumGeometries',
      tags: ['ST_Collect', 'ST_Dump', 'ST_CollectionExtract'],
      tables: ['wards'],
      prompt: 'Gom **5 phường hợp lệ (`ST_IsValid`)** bằng `ST_Collect(geom)` thành 1 `MultiPolygon`, rồi dùng **`ST_Dump(...)`** bung ngược ra từng dòng đơn:\n- Cột cần trả về:\n  - `part_idx`: `(d).path[1]`\n  - `geom_type`: `ST_GeometryType((d).geom)`\n  - `area_km2`: `ROUND((ST_Area((d).geom::geography) / 1000000.0)::numeric, 2)`\n- Sắp xếp: `part_idx ASC`.',
      edgeCases: 'Nhớ bọc ngoặc `(d).path[1]` và `(d).geom` khi truy cập trường của kiểu composite `geometry_dump`!',
      hints: ['WITH col AS (SELECT ST_Collect(geom) AS mg FROM wards WHERE ST_IsValid(geom)), dumped AS (SELECT ST_Dump(mg) AS d FROM col)'],
      starter: 'WITH col AS (\n  SELECT ST_Collect(geom) AS mg FROM wards WHERE ST_IsValid(geom)\n)\n',
      solution: `WITH col AS (\n  SELECT ST_Collect(geom) AS mg FROM wards WHERE ST_IsValid(geom)\n),\ndumped AS (\n  SELECT ST_Dump(mg) AS d FROM col\n)\nSELECT (d).path[1]::int AS part_idx,\n  ST_GeometryType((d).geom) AS geom_type,\n  ROUND((ST_Area((d).geom::geography) / 1000000.0)::numeric, 2) AS area_km2\nFROM dumped\nORDER BY part_idx ASC;`,
      explanation: 'Tổ hợp `ST_Dump` + `ST_CollectionExtract` giúp chuẩn hóa lại các `Multi*` phức tạp thành từng `Polygon` độc lập.'
    },
    {
      id: 'G4-H2', level: 4, diff: 'hard', type: 'query', orderMatters: true,
      title: 'So sánh ST_ConvexHull vs ST_ConcaveHull trên tập facilities',
      tags: ['ST_ConcaveHull', 'ST_ConvexHull', 'ST_Collect'],
      tables: ['facilities'],
      prompt: 'Gom toàn bộ `facilities` hợp lệ (`geom IS NOT NULL AND NOT ST_IsEmpty(geom)`) bằng `ST_Collect(geom)`, sau đó so sánh diện tích bao lồi (**`ST_ConvexHull`**) với bao lõm (**`ST_ConcaveHull(..., 0.8)`**):\n- Cột cần trả về (1 dòng):\n  - `convex_km2`: `ROUND((ST_Area(ST_ConvexHull(g)::geography) / 1000000.0)::numeric, 2)`\n  - `concave_km2`: `ROUND((ST_Area(ST_ConcaveHull(g, 0.8)::geography) / 1000000.0)::numeric, 2)`\n  - `concave_geom`: `ST_ConcaveHull(g, 0.8)` *(xem trên **`Bản đồ`**!)*',
      edgeCases: '`ST_ConcaveHull` ôm sát phân bố điểm thực tế hơn `ST_ConvexHull` (tham số `0.8` = độ lõm vừa phải).',
      hints: ['WITH pts AS (SELECT ST_Collect(geom) AS g FROM facilities WHERE geom IS NOT NULL AND NOT ST_IsEmpty(geom))'],
      starter: 'WITH pts AS (\n  SELECT ST_Collect(geom) AS g FROM facilities WHERE geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n)\n',
      solution: `WITH pts AS (\n  SELECT ST_Collect(geom) AS g\n  FROM facilities\n  WHERE geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n)\nSELECT ROUND((ST_Area(ST_ConvexHull(g)::geography) / 1000000.0)::numeric, 2) AS convex_km2,\n  ROUND((ST_Area(ST_ConcaveHull(g, 0.8)::geography) / 1000000.0)::numeric, 2) AS concave_km2,\n  ST_ConcaveHull(g, 0.8) AS concave_geom\nFROM pts;`,
      explanation: '`ST_ConcaveHull` rất hữu ích khi dựng vùng phục vụ từ đám mây điểm GPS tài xế/cửa hàng.'
    },
    {
      id: 'G4-H3', level: 4, diff: 'hard', type: 'query', orderMatters: true,
      title: 'Tối ưu đa giác phức tạp bằng ST_Subdivide & làm tròn ST_SnapToGrid',
      tags: ['ST_Subdivide', 'ST_SnapToGrid'],
      tables: ['wards'],
      prompt: 'Với **vùng gộp `Phường Bến Nghé + Đa Kao + Võ Thị Sáu` (`ward_id IN (1, 2, 3)`)**, hãy chạy **`ST_Subdivide(..., 6)`** để chặt thành các mảnh tối đa **6 đỉnh** (phù hợp ăn GiST index trên đa giác lớn!):\n- Cột cần trả về (1 dòng):\n  - `orig_pts`: số đỉnh trước khi chặt (`ST_NPoints(u)`)\n  - `tile_cnt`: số mảnh sau `ST_Subdivide(u, 6)`\n  - `max_tile_pts`: số đỉnh lớn nhất trên mỗi mảnh (`<= 6`).',
      edgeCases: 'Lưu ý `ST_Subdivide` là Set-Returning Function (trả nhiều dòng từ 1 polygon).',
      hints: ['Dùng CTE merged AS (SELECT ST_Union(geom) AS u ...), rồi SELECT ST_Subdivide(u, 6) AS tile FROM merged.'],
      starter: 'WITH merged AS (\n  SELECT ST_Union(geom) AS u FROM wards WHERE ward_id IN (1, 2, 3)\n)\n',
      solution: `WITH merged AS (\n  SELECT ST_Union(geom) AS u FROM wards WHERE ward_id IN (1, 2, 3)\n),\nparts AS (\n  SELECT ST_Subdivide(u, 6) AS tile FROM merged\n)\nSELECT (SELECT ST_NPoints(u)::int FROM merged) AS orig_pts,\n  COUNT(*)::int AS tile_cnt,\n  MAX(ST_NPoints(tile))::int AS max_tile_pts\nFROM parts;`,
      explanation: 'Với ranh giới tỉnh/biển có 50.000 đỉnh, `ST_Subdivide` là bí kíp số 1 để tăng tốc Spatial JOIN gấp chục lần!'
    },
    {
      id: 'G4-C1', level: 4, diff: 'combo', type: 'query', orderMatters: true,
      title: 'Cắt mạng đường theo ranh giới Phường Bến Nghé (Clip Roads)',
      tags: ['ST_Intersection', 'ST_CollectionExtract', 'ST_Length'],
      tables: ['roads', 'wards'],
      prompt: 'Cắt (clip) các tuyến đường `roads` theo phạm vi **`Phường Bến Nghé (ward_id = 1)`** và đo chiều dài đoạn đường nằm **bên trong** phường:\n- Lọc cặp giao nhau `ST_Intersects(r.geom, w.geom)`.\n- Dùng `ST_CollectionExtract(ST_Intersection(r.geom, w.geom), 2)` để chỉ giữ phần `LineString` (loại điểm chạm đơn lẻ nếu có).\n- Chỉ giữ đoạn có `ST_Length(clipped::geography) > 0`.\n- Cột cần trả về: `road_id`, `road_name`, `clip_len_m` (`ROUND(...::numeric, 1)`), `clip_geom`.\n- Sắp xếp: `clip_len_m DESC, road_id ASC`.',
      edgeCases: 'Quan sát `clip_geom` trên tab **`Bản đồ`** thấy các tuyến cắt gọn đúng viền Phường Bến Nghé!',
      hints: ['ST_CollectionExtract(ST_Intersection(r.geom, w.geom), 2) AS clip_geom'],
      starter: 'WITH clipped AS (\n  SELECT r.road_id, r.road_name,\n    ST_CollectionExtract(ST_Intersection(r.geom, w.geom), 2) AS clip_geom\n  FROM roads r\n  JOIN wards w ON w.ward_id = 1 AND ST_Intersects(r.geom, w.geom)\n)\n',
      solution: `WITH clipped AS (\n  SELECT r.road_id, r.road_name,\n    ST_CollectionExtract(ST_Intersection(r.geom, w.geom), 2) AS clip_geom\n  FROM roads r\n  JOIN wards w ON w.ward_id = 1 AND ST_Intersects(r.geom, w.geom)\n)\nSELECT road_id, road_name,\n  ROUND(ST_Length(clip_geom::geography)::numeric, 1) AS clip_len_m,\n  clip_geom\nFROM clipped\nWHERE ST_Length(clip_geom::geography) > 0\nORDER BY clip_len_m DESC, road_id ASC;`,
      explanation: 'Clip đường theo phường + `ST_CollectionExtract(..., 2)` giải quyết trọn bài toán chiều dài đường nội phường.'
    },
    {
      id: 'G4-C2', level: 4, diff: 'combo', type: 'query', orderMatters: true,
      title: 'Cắt tuyến đường tại giao lộ bằng ST_Split (Lê Duẩn × Hai Bà Trưng)',
      tags: ['ST_Split', 'ST_NumGeometries', 'ST_Dump'],
      tables: ['roads'],
      prompt: 'Tuyến **`Lê Duẩn (road_id = 2)`** cắt ngang **`Hai Bà Trưng (road_id = 3)`**. Hãy dùng **`ST_Split(a.geom, b.geom)`** để tách `Lê Duẩn` thành các đoạn con tại giao lộ:\n- Cột cần trả về:\n  - `seg_id`: `(d).path[1]`\n  - `seg_len_m`: `ROUND(ST_Length((d).geom::geography)::numeric, 1)`\n  - `seg_geom`: `(d).geom`\n- Sắp xếp: `seg_id ASC`.',
      edgeCases: 'Tuyến gốc bị cắt đúng 1 điểm giao nên sinh ra **2 đoạn con**.',
      hints: ['ST_Dump(ST_Split(a.geom, b.geom)) AS d'],
      starter: 'WITH sp AS (\n  SELECT ST_Dump(ST_Split(a.geom, b.geom)) AS d\n  FROM roads a JOIN roads b ON a.road_id = 2 AND b.road_id = 3\n)\n',
      solution: `WITH sp AS (\n  SELECT ST_Dump(ST_Split(a.geom, b.geom)) AS d\n  FROM roads a\n  JOIN roads b ON a.road_id = 2 AND b.road_id = 3\n)\nSELECT (d).path[1]::int AS seg_id,\n  ROUND(ST_Length((d).geom::geography)::numeric, 1) AS seg_len_m,\n  (d).geom AS seg_geom\nFROM sp\nORDER BY seg_id ASC;`,
      explanation: '`ST_Split` cực hữu ích khi xây đồ thị mạng đường (routing / pgRouting) cần ngắt đoạn tại ngã tư.'
    },
    {
      id: 'G4-R1', level: 4, diff: 'real', type: 'query', orderMatters: true,
      title: '[Thực tế] Vùng phục vụ bệnh viện 1 km (gộp không trùng — Excel L4)',
      tags: ['ST_Buffer', 'ST_Union', 'ST_Intersection'],
      tables: ['facilities', 'wards'],
      prompt: '[Bài thực tế theo PostGIS Excel Level 4] Gộp vùng phục vụ **bán kính `1000` mét** quanh các bệnh viện (bỏ trùng `fac_id = 14`), sau đó tính **% diện tích từng phường hợp lệ** được bệnh viện phủ sóng:\n- CTE `hosp_zone`: `ST_Union(ST_Buffer(geom::geography, 1000)::geometry) AS hz`.\n- Cột cần trả về:\n  - `ward_id`, `ward_name`\n  - `covered_pct`: `ROUND((COALESCE(ST_Area(ST_Intersection(w.geom, z.hz)::geography), 0) * 100.0 / ST_Area(w.geom::geography))::numeric, 1)` *(nếu không giao thì `0.0`!)*\n- Sắp xếp: `covered_pct DESC, ward_id ASC`.',
      edgeCases: 'Phải `ST_Union` vùng đệm bệnh viện TRƯỚC khi `ST_Intersection` với phường — nếu không phần chồng lấn giữa 2 bệnh viện có thể đẩy `covered_pct` > `100%`!',
      hints: ['Dùng CASE WHEN ST_Intersects(w.geom, z.hz) THEN ... ELSE 0 END.'],
      starter: "WITH hosp_zone AS (\n  SELECT ST_Union(ST_Buffer(geom::geography, 1000)::geometry) AS hz\n  FROM facilities\n  WHERE category = 'hospital' AND fac_id <> 14 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n)\n",
      solution: `WITH hosp_zone AS (\n  SELECT ST_Union(ST_Buffer(geom::geography, 1000)::geometry) AS hz\n  FROM facilities\n  WHERE category = 'hospital' AND fac_id <> 14\n    AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n)\nSELECT w.ward_id, w.ward_name,\n  ROUND((\n    CASE WHEN ST_Intersects(w.geom, z.hz)\n         THEN ST_Area(ST_Intersection(w.geom, z.hz)::geography) * 100.0 / ST_Area(w.geom::geography)\n         ELSE 0 END\n  )::numeric, 1) AS covered_pct\nFROM wards w\nCROSS JOIN hosp_zone z\nWHERE ST_IsValid(w.geom)\nORDER BY covered_pct DESC, w.ward_id ASC;`,
      explanation: 'Mẫu báo cáo độ phủ sóng thực chiến (y tế, viễn thông, giao hàng 15 phút) đảm bảo % phủ luôn nằm gọn trong `[0, 100]`.'
    },
    {
      id: 'G4-R2', level: 4, diff: 'real', type: 'query', orderMatters: true,
      title: '[Thực tế] Báo cáo tỷ lệ diện tích ngập theo từng phường (Excel L4)',
      tags: ['ST_Intersection', 'ST_Union', 'LEFT JOIN'],
      tables: ['wards', 'flood_zones'],
      prompt: '[Bài thực tế theo PostGIS Excel Level 4] Tính diện tích & **tỷ lệ (%) bị ngập** của cả **5 phường hợp lệ**:\n- CTE `fw`: gộp vùng ngập giao với từng phường (`ST_Union(ST_Intersection(w.geom, f.geom))`).\n- Cột cần trả về:\n  - `ward_id`, `ward_name`\n  - `ward_km2`: `ROUND((ST_Area(w.geom::geography) / 1000000.0)::numeric, 2)`\n  - `flood_km2`: `ROUND((COALESCE(ST_Area(fw.fg::geography), 0) / 1000000.0)::numeric, 2)`\n  - `flood_pct`: `ROUND((COALESCE(ST_Area(fw.fg::geography), 0) * 100.0 / ST_Area(w.geom::geography))::numeric, 1)`\n- Sắp xếp: `flood_pct DESC, ward_id ASC`.',
      edgeCases: 'Dùng `LEFT JOIN` để phường an toàn không ngập (`Võ Thị Sáu`, `Chợ Lớn Demo`) vẫn hiện `0.00` km² / `0.0%`!',
      hints: ['Dùng ST_Union(ST_Intersection(w.geom, f.geom)) AS fg trong CTE fw.'],
      starter: 'WITH fw AS (\n  \n)\n',
      solution: `WITH fw AS (\n  SELECT w.ward_id, ST_Union(ST_Intersection(w.geom, f.geom)) AS fg\n  FROM wards w\n  JOIN flood_zones f ON ST_Intersects(w.geom, f.geom)\n  WHERE ST_IsValid(w.geom)\n  GROUP BY w.ward_id\n)\nSELECT w.ward_id, w.ward_name,\n  ROUND((ST_Area(w.geom::geography) / 1000000.0)::numeric, 2) AS ward_km2,\n  ROUND((COALESCE(ST_Area(fw.fg::geography), 0) / 1000000.0)::numeric, 2) AS flood_km2,\n  ROUND((COALESCE(ST_Area(fw.fg::geography), 0) * 100.0 / ST_Area(w.geom::geography))::numeric, 1) AS flood_pct\nFROM wards w\nLEFT JOIN fw ON fw.ward_id = w.ward_id\nWHERE ST_IsValid(w.geom)\nORDER BY flood_pct DESC, w.ward_id ASC;`,
      explanation: 'Dùng `LEFT JOIN` + `COALESCE` đảm bảo mọi phường đều có mặt trong báo cáo rủi ro ngập lụt.'
    },

    /* ================= LEVEL 5: SPATIAL JOINS, AGGREGATION & CLUSTERING (15 bài) ================= */
    {
      id: 'G5-E1', level: 5, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Spatial LEFT JOIN: Đếm địa điểm theo từng phường hợp lệ',
      tags: ['LEFT JOIN', 'ST_Intersects'],
      tables: ['wards', 'facilities'],
      prompt: 'Với **5 phường hợp lệ (`ST_IsValid`)**, đếm số địa điểm `facilities` đang hoạt động (`is_active = 1`, `geom IS NOT NULL`, `NOT ST_IsEmpty(geom)`) giao với từng phường (`ST_Intersects`):\n- Cột cần trả về: `ward_id`, `ward_name`, `fac_cnt` (`COUNT(f.fac_id)`).\n- Sắp xếp: `fac_cnt DESC, ward_id ASC`.',
      edgeCases: 'Đặt điều kiện lọc `facilities` trong **`ON`**, KHÔNG đặt trong `WHERE` để không biến `LEFT JOIN` thành `INNER JOIN`!',
      hints: ['COUNT(f.fac_id)::int AS fac_cnt'],
      starter: 'SELECT w.ward_id, w.ward_name\nFROM wards w\nWHERE ST_IsValid(w.geom)\n',
      solution: `SELECT w.ward_id, w.ward_name, COUNT(f.fac_id)::int AS fac_cnt\nFROM wards w\nLEFT JOIN facilities f\n  ON f.is_active = 1 AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\n AND ST_Intersects(w.geom, f.geom)\nWHERE ST_IsValid(w.geom)\nGROUP BY w.ward_id, w.ward_name\nORDER BY fac_cnt DESC, w.ward_id ASC;`,
      explanation: 'Mẫu thống kê Point-in-Polygon chuẩn nhất trong Spatial SQL.'
    },
    {
      id: 'G5-E2', level: 5, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Tổng chiều dài đường (m) nằm bên trong từng phường',
      tags: ['Spatial JOIN', 'ST_Intersection', 'ST_Length'],
      tables: ['wards', 'roads'],
      prompt: 'Với **5 phường hợp lệ (`ST_IsValid`)**, tính **tổng chiều dài mạng đường (mét)** đi qua từng phường:\n- Cắt từng tuyến bằng `ST_CollectionExtract(ST_Intersection(r.geom, w.geom), 2)`.\n- Dùng `LEFT JOIN` để phường nào không có đường cắt vẫn ra `0.0`.\n- Cột cần trả về: `ward_id`, `ward_name`, `road_len_m` (`ROUND(COALESCE(SUM(ST_Length(...::geography)), 0)::numeric, 1)`).\n- Sắp xếp: `road_len_m DESC, ward_id ASC`.',
      edgeCases: 'Phường `Chợ Lớn Demo (5)` chỉ có `Hẻm Cụt Dangle` (nhỏ hơn nhiều các phường trung tâm).',
      hints: ['LEFT JOIN roads r ON ST_Intersects(r.geom, w.geom)'],
      starter: 'SELECT w.ward_id, w.ward_name\nFROM wards w\nWHERE ST_IsValid(w.geom)\n',
      solution: `SELECT w.ward_id, w.ward_name,\n  ROUND(COALESCE(SUM(ST_Length(ST_CollectionExtract(ST_Intersection(r.geom, w.geom), 2)::geography)), 0)::numeric, 1) AS road_len_m\nFROM wards w\nLEFT JOIN roads r ON ST_Intersects(r.geom, w.geom)\nWHERE ST_IsValid(w.geom)\nGROUP BY w.ward_id, w.ward_name\nORDER BY road_len_m DESC, w.ward_id ASC;`,
      explanation: 'Không bao giờ cộng nguyên `ST_Length(r.geom)` khi đường đi qua 2 phường — phải cắt bằng `ST_Intersection` trước!'
    },
    {
      id: 'G5-E3', level: 5, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Gom lưới heatmap đơn giản bằng ST_SnapToGrid (0.01°)',
      tags: ['ST_SnapToGrid', 'GROUP BY'],
      tables: ['facilities'],
      prompt: 'Gom các điểm `facilities` hợp lệ (`geom IS NOT NULL AND NOT ST_IsEmpty(geom)`, bỏ trùng `fac_id <> 14`) vào **ô lưới vuông `0.01°`** (~1.1 km) bằng **`ST_SnapToGrid(geom, 0.01)`**:\n- Cột cần trả về:\n  - `cell_wkt`: `ST_AsText(ST_SnapToGrid(geom, 0.01))`\n  - `pt_cnt`: `COUNT(*)::int`\n- Sắp xếp: `pt_cnt DESC, cell_wkt ASC`.',
      edgeCases: 'Dùng `ST_SnapToGrid` gom nhanh hàng triệu điểm GPS thành grid heatmap trước khi vẽ!',
      hints: ['GROUP BY ST_SnapToGrid(geom, 0.01)'],
      starter: 'SELECT ST_AsText(ST_SnapToGrid(geom, 0.01)) AS cell_wkt, COUNT(*) AS pt_cnt\nFROM facilities\n',
      solution: `SELECT ST_AsText(ST_SnapToGrid(geom, 0.01)) AS cell_wkt,\n  COUNT(*)::int AS pt_cnt\nFROM facilities\nWHERE fac_id <> 14 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\nGROUP BY ST_SnapToGrid(geom, 0.01)\nORDER BY pt_cnt DESC, cell_wkt ASC;`,
      explanation: '`ST_SnapToGrid` là kỹ thuật gom mật độ (spatial binning) nhanh bậc nhất trong PostGIS.'
    },
    {
      id: 'G5-E4', level: 5, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Khử đếm trùng Spatial JOIN bằng DISTINCT ON (điểm biên #11)',
      tags: ['DISTINCT ON', 'Dedup'],
      tables: ['facilities', 'wards'],
      prompt: 'Khi nối `facilities` sang `wards` bằng `ST_Intersects`, điểm biên **`fac_id = 11`** (và các điểm trong vùng chồng lấn `Đa Kao ↔ Võ Thị Sáu`) bị ghép thành nhiều dòng!\nHãy dùng **`DISTINCT ON (f.fac_id)`** để gán **mỗi địa điểm về đúng 1 phường duy nhất** (ưu tiên **`w.ward_id ASC`**):\n- Lọc: `f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom) AND ST_IsValid(w.geom)`.\n- Cột cần trả về: `fac_id`, `fac_name`, `ward_id`, `ward_name`.\n- Sắp xếp: `f.fac_id ASC`.',
      edgeCases: 'Trong PostgreSQL, `ORDER BY` bắt buộc bắt đầu bằng `f.fac_id`, sau đó mới đến `w.ward_id ASC`!',
      hints: ['SELECT DISTINCT ON (f.fac_id) ... ORDER BY f.fac_id ASC, w.ward_id ASC'],
      starter: 'SELECT DISTINCT ON (f.fac_id)\n  f.fac_id, f.fac_name, w.ward_id, w.ward_name\nFROM facilities f\nJOIN wards w ON ST_IsValid(w.geom) AND ST_Intersects(w.geom, f.geom)\n',
      solution: `SELECT DISTINCT ON (f.fac_id)\n  f.fac_id, f.fac_name, w.ward_id, w.ward_name\nFROM facilities f\nJOIN wards w ON ST_IsValid(w.geom) AND ST_Intersects(w.geom, f.geom)\nWHERE f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\nORDER BY f.fac_id ASC, w.ward_id ASC;`,
      explanation: 'Giữ nguyên grain `1 điểm = 1 phường` bảo đảm tổng `COUNT` các phường khớp đúng tổng số điểm gốc!'
    },
    {
      id: 'G5-M1', level: 5, diff: 'medium', type: 'query', orderMatters: true,
      title: 'LATERAL KNN: Tìm 1 bệnh viện gần nhất cho từng trường học',
      tags: ['LATERAL', 'KNN', '<->'],
      tables: ['facilities'],
      prompt: 'Dùng **`CROSS JOIN LATERAL`** kết hợp toán tử **`<->`** tìm **1 bệnh viện gần nhất** (loại bỏ trùng `fac_id = 14`) cho từng **trường học (`category = \'school\'`)**:\n- Cột cần trả về: `school_name`, `nearest_hosp`, `dist_m` (`ROUND(ST_Distance(...::geography)::numeric, 1)`).\n- Sắp xếp: `school_name ASC`.',
      edgeCases: '`LATERAL` cho phép subquery con tham chiếu trực tiếp cột `s.geom` của bảng ngoài.',
      hints: ['CROSS JOIN LATERAL (SELECT ... ORDER BY h.geom::geography <-> s.geom::geography LIMIT 1) h'],
      starter: "SELECT s.fac_name AS school_name, h.fac_name AS nearest_hosp\nFROM facilities s\nCROSS JOIN LATERAL (\n  \n) h\nWHERE s.category = 'school'\n",
      solution: `SELECT s.fac_name AS school_name,\n  h.fac_name AS nearest_hosp,\n  ROUND(ST_Distance(s.geom::geography, h.geom::geography)::numeric, 1) AS dist_m\nFROM facilities s\nCROSS JOIN LATERAL (\n  SELECT fac_name, geom\n  FROM facilities\n  WHERE category = 'hospital' AND fac_id <> 14\n    AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n  ORDER BY geom::geography <-> s.geom::geography, fac_id ASC\n  LIMIT 1\n) h\nWHERE s.category = 'school'\nORDER BY school_name ASC;`,
      explanation: 'Mẫu `LATERAL KNN` ăn thẳng GiST Index và gọn hơn rất nhiều so với `SELF JOIN` + `ROW_NUMBER()`!'
    },
    {
      id: 'G5-M2', level: 5, diff: 'medium', type: 'query', orderMatters: true,
      title: 'LATERAL Top-2: Tìm 2 tuyến đường gần tâm từng phường nhất',
      tags: ['LATERAL', 'KNN', 'ST_Centroid'],
      tables: ['wards', 'roads'],
      prompt: 'Với **5 phường hợp lệ (`ST_IsValid`)**, lấy tâm `ST_Centroid(w.geom)` và dùng **`LATERAL` + `<->` + `LIMIT 2`** tìm **2 tuyến đường gần tâm phường nhất**:\n- Cột cần trả về: `ward_id`, `ward_name`, `road_name`, `dist_m` (`ROUND(ST_Distance(ST_Centroid(w.geom)::geography, r.geom::geography)::numeric, 1)`).\n- Sắp xếp: `ward_id ASC, dist_m ASC, road_name ASC`.',
      edgeCases: 'Một số tuyến chạy ngang ngay gần tâm phường sẽ có `dist_m` rất nhỏ (< 200m).',
      hints: ['ORDER BY r.geom::geography <-> ST_Centroid(w.geom)::geography, r.road_id ASC LIMIT 2'],
      starter: 'SELECT w.ward_id, w.ward_name, r.road_name\nFROM wards w\nCROSS JOIN LATERAL (\n  \n) r\nWHERE ST_IsValid(w.geom)\n',
      solution: `SELECT w.ward_id, w.ward_name, r.road_name,\n  ROUND(ST_Distance(ST_Centroid(w.geom)::geography, r.geom::geography)::numeric, 1) AS dist_m\nFROM wards w\nCROSS JOIN LATERAL (\n  SELECT road_id, road_name, geom\n  FROM roads\n  ORDER BY geom::geography <-> ST_Centroid(w.geom)::geography, road_id ASC\n  LIMIT 2\n) r\nWHERE ST_IsValid(w.geom)\nORDER BY w.ward_id ASC, dist_m ASC, r.road_name ASC;`,
      explanation: 'Dễ dàng mở rộng thành Top-N trạm xe buýt / Hub giao vận / kho gần nhất cho từng khu vực.'
    },
    {
      id: 'G5-M3', level: 5, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Window Function trên kết quả Spatial: Xếp hạng mật độ tiện ích / km²',
      tags: ['DENSE_RANK', 'ST_Area', 'CTE'],
      tables: ['wards', 'facilities'],
      prompt: 'Tính **mật độ tiện ích đang hoạt động trên mỗi km²** (`fac_per_km2`) cho **5 phường hợp lệ** (dùng `ST_Covers`, bỏ `NULL`/`EMPTY`) và xếp hạng bằng **`DENSE_RANK()`**:\n- Cột cần trả về:\n  - `ward_id`, `ward_name`\n  - `fac_cnt`: số tiện ích.\n  - `fac_per_km2`: `ROUND((fac_cnt / area_km2)::numeric, 2)`.\n  - `rnk`: `DENSE_RANK() OVER (ORDER BY fac_per_km2 DESC)`.\n- Sắp xếp: `rnk ASC, ward_id ASC`.',
      edgeCases: 'Tách CTE tính `fac_cnt` và `area_km2` trước rồi mới tính `fac_per_km2` và `DENSE_RANK()`.',
      hints: ['DENSE_RANK() OVER (ORDER BY (fac_cnt / area_km2) DESC)'],
      starter: 'WITH st AS (\n  \n)\n',
      solution: `WITH st AS (\n  SELECT w.ward_id, w.ward_name,\n    COUNT(f.fac_id)::int AS fac_cnt,\n    ST_Area(w.geom::geography) / 1000000.0 AS area_km2\n  FROM wards w\n  LEFT JOIN facilities f\n    ON f.is_active = 1 AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\n   AND ST_Covers(w.geom, f.geom)\n  WHERE ST_IsValid(w.geom)\n  GROUP BY w.ward_id, w.ward_name, w.geom\n)\nSELECT ward_id, ward_name, fac_cnt,\n  ROUND((fac_cnt / area_km2)::numeric, 2) AS fac_per_km2,\n  DENSE_RANK() OVER (ORDER BY ROUND((fac_cnt / area_km2)::numeric, 2) DESC)::int AS rnk\nFROM st\nORDER BY rnk ASC, ward_id ASC;`,
      explanation: 'Kết hợp Spatial Aggregation với Window Function giúp dựng ngay bảng xếp hạng mức độ phát triển từng phường.'
    },
    {
      id: 'G5-M4', level: 5, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Gom cụm K-Means 3 vùng giao hàng bằng ST_ClusterKMeans',
      tags: ['ST_ClusterKMeans', 'UTM 32648'],
      tables: ['facilities'],
      prompt: 'Chạy thuật toán **`ST_ClusterKMeans(ST_Transform(geom, 32648), 3) OVER ()`** trên tập `facilities` hợp lệ (bỏ `fac_id = 14`, `NULL`, `EMPTY`) để chia địa điểm thành **3 cụm**:\n- Cột cần trả về:\n  - `cluster_id`: mã cụm (`0, 1, 2`)\n  - `fac_cnt`: số địa điểm trong cụm (`COUNT(*)::int`)\n- Sắp xếp: `cluster_id ASC`.',
      edgeCases: 'Nhớ chiếu sang **`UTM 32648`** trước khi chạy K-Means để thuật toán tính đúng khoảng cách mét thay vì độ!',
      hints: ['ST_ClusterKMeans(ST_Transform(geom, 32648), 3) OVER () AS cluster_id'],
      starter: 'WITH cl AS (\n  SELECT fac_id,\n    ST_ClusterKMeans(ST_Transform(geom, 32648), 3) OVER () AS cluster_id\n  FROM facilities\n  WHERE fac_id <> 14 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n)\n',
      solution: `WITH cl AS (\n  SELECT fac_id,\n    ST_ClusterKMeans(ST_Transform(geom, 32648), 3) OVER () AS cluster_id\n  FROM facilities\n  WHERE fac_id <> 14 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n)\nSELECT cluster_id::int, COUNT(*)::int AS fac_cnt\nFROM cl\nGROUP BY cluster_id\nORDER BY cluster_id ASC;`,
      explanation: '`ST_ClusterKMeans` chia vùng phục vụ cho 3 kho vệ tinh / 3 đội shipper ngay trong 1 câu SQL.'
    },
    {
      id: 'G5-H1', level: 5, diff: 'hard', type: 'query', orderMatters: true,
      title: 'Phân cụm mật độ ST_ClusterDBSCAN (eps = 600m, minpoints = 2)',
      tags: ['ST_ClusterDBSCAN', 'UTM 32648'],
      tables: ['facilities'],
      prompt: 'Chạy **`ST_ClusterDBSCAN(ST_Transform(geom, 32648), 600, 2) OVER ()`** trên `facilities` hợp lệ (bỏ `fac_id = 14`, `NULL`, `EMPTY`) để tự động tìm các cụm dày đặc trong bán kính **`600m`** và phát hiện điểm **lẻ loi (noise → `cluster_id IS NULL`)**:\n- Cột cần trả về:\n  - `grp`: `COALESCE(cluster_id::text, \'NOISE\')`\n  - `fac_cnt`: `COUNT(*)::int`\n- Sắp xếp: `fac_cnt DESC, grp ASC`.',
      edgeCases: 'Khác K-Means (luôn ép đủ `k` cụm), DBSCAN tự tìm số cụm tự nhiên và đẩy điểm cô lập (`Kho Chợ Lớn`) ra `NOISE`!',
      hints: ['ST_ClusterDBSCAN(ST_Transform(geom, 32648), 600, 2) OVER () AS cluster_id'],
      starter: 'WITH db AS (\n  SELECT fac_id,\n    ST_ClusterDBSCAN(ST_Transform(geom, 32648), 600, 2) OVER () AS cluster_id\n  FROM facilities\n  WHERE fac_id <> 14 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n)\n',
      solution: `WITH db AS (\n  SELECT fac_id,\n    ST_ClusterDBSCAN(ST_Transform(geom, 32648), 600, 2) OVER () AS cluster_id\n  FROM facilities\n  WHERE fac_id <> 14 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n)\nSELECT COALESCE(cluster_id::text, 'NOISE') AS grp,\n  COUNT(*)::int AS fac_cnt\nFROM db\nGROUP BY 1\nORDER BY fac_cnt DESC, grp ASC;`,
      explanation: 'DBSCAN là công cụ vàng để phát hiện điểm nóng (hotspots) tai nạn/đơn hàng và cô lập ngoại lai.'
    },
    {
      id: 'G5-H2', level: 5, diff: 'hard', type: 'query', orderMatters: true,
      title: 'NOT EXISTS không gian: Tìm phường hợp lệ không có vùng ngập',
      tags: ['NOT EXISTS', 'ST_Intersects'],
      tables: ['wards', 'flood_zones'],
      prompt: 'Dùng **`NOT EXISTS`** kết hợp **`ST_Intersects`** tìm tất cả các **phường hợp lệ (`ST_IsValid`)** mà **không giao với bất kỳ vùng ngập nào (`flood_zones`)**:\n- Cột cần trả về: `ward_id`, `ward_name`, `district`.\n- Sắp xếp: `ward_id ASC`.',
      edgeCases: '`NOT EXISTS` tối ưu thành Spatial Anti-Join và không bị trùng dòng kể cả khi phường giao 5 vùng ngập!',
      hints: ['WHERE ST_IsValid(w.geom) AND NOT EXISTS (SELECT 1 FROM flood_zones f WHERE ST_Intersects(w.geom, f.geom))'],
      starter: 'SELECT w.ward_id, w.ward_name, w.district\nFROM wards w\n',
      solution: `SELECT w.ward_id, w.ward_name, w.district\nFROM wards w\nWHERE ST_IsValid(w.geom)\n  AND NOT EXISTS (\n    SELECT 1 FROM flood_zones f WHERE ST_Intersects(w.geom, f.geom)\n  )\nORDER BY w.ward_id ASC;`,
      explanation: 'Mẫu `EXISTS`/`NOT EXISTS` luôn sạch và nhanh hơn `LEFT JOIN ... WHERE f.id IS NULL`.'
    },
    {
      id: 'G5-H3', level: 5, diff: 'hard', type: 'query', orderMatters: true,
      title: 'Phân bố 3.000 GPS delivery_pings theo phường & tỷ trọng (%)',
      tags: ['Window', 'SUM OVER', 'Spatial JOIN'],
      tables: ['delivery_pings', 'wards'],
      prompt: 'Đếm số điểm **`delivery_pings`** rơi vào từng phường hợp lệ (`ST_Intersects`) và tính **tỷ trọng (%) trên tổng số ping có ghép phường**:\n- Cột cần trả về:\n  - `ward_id`, `ward_name`\n  - `ping_cnt`: số điểm GPS trong phường.\n  - `pct_share`: `ROUND((ping_cnt * 100.0 / NULLIF(SUM(ping_cnt) OVER (), 0))::numeric, 1)`.\n- Sắp xếp: `ping_cnt DESC, ward_id ASC`.',
      edgeCases: 'Dùng `ST_Intersects` (tận dụng sẵn `idx_wards_geom` GiST!) + Window `SUM(...) OVER ()`.',
      hints: ['Tạo CTE wp đếm ping theo từng phường rồi tính SUM(ping_cnt) OVER ().'],
      starter: 'WITH wp AS (\n  \n)\n',
      solution: `WITH wp AS (\n  SELECT w.ward_id, w.ward_name, COUNT(p.ping_id)::int AS ping_cnt\n  FROM wards w\n  LEFT JOIN delivery_pings p ON ST_Intersects(w.geom, p.geom)\n  WHERE ST_IsValid(w.geom)\n  GROUP BY w.ward_id, w.ward_name\n)\nSELECT ward_id, ward_name, ping_cnt,\n  ROUND((ping_cnt * 100.0 / NULLIF(SUM(ping_cnt) OVER (), 0))::numeric, 1) AS pct_share\nFROM wp\nORDER BY ping_cnt DESC, ward_id ASC;`,
      explanation: 'Bài toán thực tế hằng ngày ở app giao hàng: đo mật độ shipper/đơn hàng theo từng phường.'
    },
    {
      id: 'G5-C1', level: 5, diff: 'combo', type: 'query', orderMatters: true,
      title: 'Đối chiếu số dòng Spatial JOIN trước vs sau khử trùng điểm biên',
      tags: ['DISTINCT ON', 'Grain', 'UNION ALL'],
      tables: ['facilities', 'wards'],
      prompt: 'Chứng minh tác hại của duplicate trong Spatial JOIN trên `facilities` (`is_active = 1`, `geom IS NOT NULL`, `NOT ST_IsEmpty(geom)`) nối `wards` (`ST_IsValid`):\n- Trả về 2 dòng (`mode, row_cnt`) bằng `UNION ALL`:\n  - `\'raw_intersects\'`: số dòng của `JOIN ... ST_Intersects(w.geom, f.geom)` *(có bị đếm trùng điểm biên/vùng chồng lấn!)*.\n  - `\'dedup_distinct_on\'`: số dòng sau khi `DISTINCT ON (f.fac_id) ... ORDER BY f.fac_id, w.ward_id`.\n- Sắp xếp: `mode ASC`.',
      edgeCases: 'Thấy rõ `raw_intersects` > `dedup_distinct_on` do `fac_id = 11` (nằm biên) và điểm trong vùng chồng lấn!',
      hints: ['Dùng subquery đếm COUNT(*) cho kết quả DISTINCT ON (f.fac_id).'],
      starter: "WITH raw_j AS (\n  SELECT f.fac_id, w.ward_id\n  FROM facilities f\n  JOIN wards w ON ST_IsValid(w.geom) AND ST_Intersects(w.geom, f.geom)\n  WHERE f.is_active = 1 AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\n)\n",
      solution: `WITH raw_j AS (\n  SELECT f.fac_id, w.ward_id\n  FROM facilities f\n  JOIN wards w ON ST_IsValid(w.geom) AND ST_Intersects(w.geom, f.geom)\n  WHERE f.is_active = 1 AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\n),\ndedup_j AS (\n  SELECT DISTINCT ON (fac_id) fac_id, ward_id\n  FROM raw_j\n  ORDER BY fac_id ASC, ward_id ASC\n)\nSELECT 'dedup_distinct_on' AS mode, COUNT(*)::int AS row_cnt FROM dedup_j\nUNION ALL\nSELECT 'raw_intersects', COUNT(*)::int FROM raw_j\nORDER BY mode ASC;`,
      explanation: 'Luôn kiểm tra `COUNT(*) = COUNT(DISTINCT point_id)` sau mỗi Spatial JOIN Point-in-Polygon!'
    },
    {
      id: 'G5-C2', level: 5, diff: 'combo', type: 'query', orderMatters: true,
      title: 'Top-1 tiện ích gần nhất theo TỪNG category (DISTINCT ON + ST_Distance)',
      tags: ['DISTINCT ON', 'ST_Distance'],
      tables: ['facilities'],
      prompt: 'Từ **Chợ Bến Thành (`fac_id = 4`)**, hãy tìm **1 địa điểm gần nhất của MỖI loại `category`** (loại chính nó, `NULL`, `EMPTY`):\n- Cột cần trả về: `category`, `fac_name`, `dist_m` (`ROUND(ST_Distance(f.geom::geography, h.geom::geography)::numeric, 1)`).\n- Sắp xếp: `category ASC`.',
      edgeCases: 'Dùng `DISTINCT ON (f.category)` kết hợp `ORDER BY f.category ASC, dist_m ASC, f.fac_id ASC`.',
      hints: ['Dựng CTE tính dist_m rồi SELECT DISTINCT ON (category) ... ORDER BY category, dist_m, fac_id.'],
      starter: 'WITH d AS (\n  \n)\n',
      solution: `WITH d AS (\n  SELECT f.fac_id, f.category, f.fac_name,\n    ROUND(ST_Distance(f.geom::geography, h.geom::geography)::numeric, 1) AS dist_m\n  FROM facilities f\n  JOIN facilities h ON h.fac_id = 4\n  WHERE f.fac_id <> 4 AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\n)\nSELECT DISTINCT ON (category) category, fac_name, dist_m\nFROM d\nORDER BY category ASC, dist_m ASC, fac_id ASC;`,
      explanation: 'Kết hợp `DISTINCT ON` + `ST_Distance` trả lời gọn bài toán *"loại tiện ích nào gần nhất quanh khách hàng?"*.'
    },
    {
      id: 'G5-R1', level: 5, diff: 'real', type: 'query', orderMatters: true,
      title: '[Thực tế] Báo cáo tổng hợp từng phường không bị fan-out (Excel L5)',
      tags: ['Multi-CTE', 'Spatial JOIN', 'RANK'],
      tables: ['wards', 'facilities', 'roads'],
      prompt: '[Bài thực tế theo PostGIS Excel Level 5] Tạo báo cáo toàn diện cho **5 phường hợp lệ (`ST_IsValid`)** mà **TUYỆT ĐỐI KHÔNG bị fan-out**:\n- Pre-aggregate 2 CTE riêng:\n  1. `fac_agg`: đếm `school_cnt`, `hospital_cnt`, `store_cnt` (`category IN (\'store\', \'pharmacy\', \'market\')`? **Không** — lấy đúng `store_cnt` = `category = \'store\'`!), lọc `is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)` + `ST_Covers`.\n  2. `road_agg`: tổng chiều dài đường cắt `road_len_m` (`ROUND(SUM(ST_Length(...::geography))::numeric, 1)`).\n- Cột cần trả về: `ward_id`, `ward_name`, `population`, `school_cnt`, `hospital_cnt`, `store_cnt`, `road_len_m`, `access_rank` (`RANK() OVER (ORDER BY (school_cnt + hospital_cnt + store_cnt) DESC, road_len_m DESC)`).\n- Sắp xếp: `access_rank ASC, ward_id ASC`.',
      edgeCases: 'Nếu join đồng thời `wards → facilities → roads`, số dòng sẽ bị nhân chéo `fac × road` làm phình `SUM(ST_Length)`!',
      hints: ['Dùng 2 CTE fac_agg và road_agg gom theo ward_id, rồi LEFT JOIN vào wards.'],
      starter: 'WITH fac_agg AS (\n  \n),\nroad_agg AS (\n  \n)\n',
      solution: `WITH fac_agg AS (\n  SELECT w.ward_id,\n    COUNT(*) FILTER (WHERE f.category = 'school')::int AS school_cnt,\n    COUNT(*) FILTER (WHERE f.category = 'hospital')::int AS hospital_cnt,\n    COUNT(*) FILTER (WHERE f.category = 'store')::int AS store_cnt\n  FROM wards w\n  JOIN facilities f\n    ON f.is_active = 1 AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\n   AND ST_Covers(w.geom, f.geom)\n  WHERE ST_IsValid(w.geom)\n  GROUP BY w.ward_id\n),\nroad_agg AS (\n  SELECT w.ward_id,\n    ROUND(SUM(ST_Length(ST_CollectionExtract(ST_Intersection(r.geom, w.geom), 2)::geography))::numeric, 1) AS road_len_m\n  FROM wards w\n  JOIN roads r ON ST_Intersects(r.geom, w.geom)\n  WHERE ST_IsValid(w.geom)\n  GROUP BY w.ward_id\n),\njoined AS (\n  SELECT w.ward_id, w.ward_name, w.population,\n    COALESCE(fa.school_cnt, 0) AS school_cnt,\n    COALESCE(fa.hospital_cnt, 0) AS hospital_cnt,\n    COALESCE(fa.store_cnt, 0) AS store_cnt,\n    COALESCE(ra.road_len_m, 0) AS road_len_m\n  FROM wards w\n  LEFT JOIN fac_agg fa ON fa.ward_id = w.ward_id\n  LEFT JOIN road_agg ra ON ra.ward_id = w.ward_id\n  WHERE ST_IsValid(w.geom)\n)\nSELECT *, RANK() OVER (ORDER BY (school_cnt + hospital_cnt + store_cnt) DESC, road_len_m DESC)::int AS access_rank\nFROM joined\nORDER BY access_rank ASC, ward_id ASC;`,
      explanation: 'Pre-aggregate riêng từng lớp không gian về grain `ward_id` là kỹ năng bắt buộc của Geospatial DE!'
    },
    {
      id: 'G5-R2', level: 5, diff: 'real', type: 'query', orderMatters: true,
      title: '[Thực tế] Đánh giá khả năng tiếp cận y tế (LATERAL KNN + Phân loại)',
      tags: ['LATERAL', 'KNN', 'CASE WHEN'],
      tables: ['facilities'],
      prompt: 'Với tất cả tiện ích **KHÔNG phải bệnh viện** (`category <> \'hospital\'`, `is_active = 1`, `geom IS NOT NULL AND NOT ST_IsEmpty(geom)`), tìm **khoảng cách tới bệnh viện gần nhất** (loại trùng `fac_id = 14`) và đánh giá mức độ tiếp cận:\n- `dist_m`: `ROUND(ST_Distance(...::geography)::numeric, 1)`.\n- `access_level`: `\'GOOD\'` nếu `dist_m <= 1000`, ngược lại `\'NEED_IMPROVEMENT\'`.\n- Cột cần trả về: `fac_id`, `fac_name`, `nearest_hosp`, `dist_m`, `access_level`.\n- Sắp xếp: `dist_m DESC, fac_id ASC` *(đẩy điểm xa bệnh viện nhất lên đầu để ưu tiên đầu tư!)*.',
      edgeCases: '`Kho Chợ Lớn` nằm ở Quận 5 nên xa bệnh viện nhất (`> 1500m`).',
      hints: ['Dùng CROSS JOIN LATERAL lấy 1 hospital gần nhất rồi phân loại bằng CASE WHEN.'],
      starter: "SELECT f.fac_id, f.fac_name, h.fac_name AS nearest_hosp\nFROM facilities f\nCROSS JOIN LATERAL (\n  \n) h\nWHERE f.category <> 'hospital'\n",
      solution: `WITH res AS (\n  SELECT f.fac_id, f.fac_name, h.fac_name AS nearest_hosp,\n    ROUND(ST_Distance(f.geom::geography, h.geom::geography)::numeric, 1) AS dist_m\n  FROM facilities f\n  CROSS JOIN LATERAL (\n    SELECT fac_name, geom\n    FROM facilities\n    WHERE category = 'hospital' AND fac_id <> 14\n      AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n    ORDER BY geom::geography <-> f.geom::geography, fac_id ASC\n    LIMIT 1\n  ) h\n  WHERE f.category <> 'hospital'\n    AND f.is_active = 1\n    AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\n)\nSELECT fac_id, fac_name, nearest_hosp, dist_m,\n  CASE WHEN dist_m <= 1000 THEN 'GOOD' ELSE 'NEED_IMPROVEMENT' END AS access_level\nFROM res\nORDER BY dist_m DESC, fac_id ASC;`,
      explanation: 'Mẫu báo cáo xác định "vùng trũng dịch vụ" (service desert) áp dụng thẳng cho cả y tế, giáo dục, lẫn kho vận.'
    },

    /* ================= LEVEL 6: DATA QUALITY, VALIDATION & TOPOLOGY (15 bài) ================= */
    {
      id: 'G6-E1', level: 6, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Tìm vùng lỗi hình học trong wards bằng ST_IsValid & ST_IsValidReason',
      tags: ['ST_IsValid', 'ST_IsValidReason'],
      tables: ['wards'],
      prompt: 'Lọc ra **chỉ các đa giác bị lỗi hình học** trong bảng `wards`:\n- Điều kiện lọc: `NOT ST_IsValid(geom)`.\n- Cột cần trả về: `ward_id`, `ward_name`, `reason` (`ST_IsValidReason(geom)`).\n- Sắp xếp: `ward_id ASC`.',
      edgeCases: 'Chỉ có **`ward_id = 6` (`Vùng Lỗi Self-Intersect`)** bị lỗi tự cắt.',
      hints: ['WHERE NOT ST_IsValid(geom)'],
      starter: 'SELECT ward_id, ward_name, ST_IsValidReason(geom) AS reason\nFROM wards\n',
      solution: `SELECT ward_id, ward_name, ST_IsValidReason(geom) AS reason\nFROM wards\nWHERE NOT ST_IsValid(geom)\nORDER BY ward_id ASC;`,
      explanation: 'Bước QA đầu tiên trước mọi job nạp ranh giới hành chính.'
    },
    {
      id: 'G6-E2', level: 6, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Sửa polygon tự cắt bằng ST_MakeValid & kiểm tra loại hình sau sửa',
      tags: ['ST_MakeValid', 'ST_GeometryType'],
      tables: ['wards'],
      prompt: 'Lấy vùng lỗi **`ward_id = 6`** trong `wards`, sửa bằng **`ST_MakeValid(geom)`** và kiểm tra kết quả:\n- Cột cần trả về (1 dòng):\n  - `ward_id`, `ward_name`\n  - `valid_after`: `ST_IsValid(ST_MakeValid(geom))`\n  - `type_after`: `ST_GeometryType(ST_MakeValid(geom))`\n  - `fixed_geom`: `ST_MakeValid(geom)` *(xem 2 tam giác tách rời sạch sẽ trên **`Bản đồ`**!)*',
      edgeCases: 'Đa giác nơ bướm (self-intersect) sau `ST_MakeValid` được tách thành **`ST_MultiPolygon`** gồm 2 hình hợp lệ!',
      hints: ['ST_MakeValid(geom)'],
      starter: 'SELECT ward_id, ward_name\nFROM wards\nWHERE ward_id = 6;\n',
      solution: `SELECT ward_id, ward_name,\n  ST_IsValid(ST_MakeValid(geom)) AS valid_after,\n  ST_GeometryType(ST_MakeValid(geom)) AS type_after,\n  ST_MakeValid(geom) AS fixed_geom\nFROM wards\nWHERE ward_id = 6;`,
      explanation: '`ST_MakeValid` cứu được đa số polygon tự cắt mà không làm mất dữ liệu diện tích.'
    },
    {
      id: 'G6-E3', level: 6, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Kiểm tra tính đơn giản (ST_IsSimple) & khép kín (ST_IsClosed) trên roads',
      tags: ['ST_IsSimple', 'ST_IsClosed'],
      tables: ['roads'],
      prompt: 'Từ bảng `roads`, kiểm tra từng tuyến đường có tự cắt không (`ST_IsSimple`) và có tạo vòng kín không (`ST_IsClosed`):\n- Cột cần trả về: `road_id`, `road_name`, `is_simple`, `is_closed`.\n- Sắp xếp: `road_id ASC`.',
      edgeCases: 'Đường phố bình thường luôn có `is_simple = true`, `is_closed = false` (chỉ vòng xoay/đường bao mới `is_closed = true`).',
      hints: ['ST_IsSimple(geom) AS is_simple, ST_IsClosed(geom) AS is_closed'],
      starter: 'SELECT road_id, road_name\nFROM roads\n',
      solution: `SELECT road_id, road_name,\n  ST_IsSimple(geom) AS is_simple,\n  ST_IsClosed(geom) AS is_closed\nFROM roads\nORDER BY road_id ASC;`,
      explanation: 'Kiểm tra hình học LineString giúp phát hiện sớm lỗi vẽ sai mạng đường giao thông.'
    },
    {
      id: 'G6-E4', level: 6, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Kiểm tra đường bao khép kín (ST_IsRing) của ST_ExteriorRing',
      tags: ['ST_IsRing', 'ST_ExteriorRing'],
      tables: ['wards'],
      prompt: 'Trích đường viền ngoài **`ST_ExteriorRing(geom)`** của toàn bộ bảng `wards` và kiểm tra **`ST_IsRing(...)`** *(vừa đóng kín vừa không tự cắt!)*:\n- Cột cần trả về: `ward_id`, `ward_name`, `is_ring`.\n- Sắp xếp: `is_ring ASC, ward_id ASC`.',
      edgeCases: 'Phường `6` (tự cắt) có **`is_ring = false`** trong khi 5 phường hợp lệ đều **`true`**!',
      hints: ['ST_IsRing(ST_ExteriorRing(geom)) AS is_ring'],
      starter: 'SELECT ward_id, ward_name\nFROM wards\n',
      solution: `SELECT ward_id, ward_name,\n  ST_IsRing(ST_ExteriorRing(geom)) AS is_ring\nFROM wards\nORDER BY is_ring ASC, ward_id ASC;`,
      explanation: '`ST_IsRing` kiểm cả 2 điều kiện của 1 vòng biên hợp lệ: khép kín (`ST_IsClosed`) và không tự cắt (`ST_IsSimple`).'
    },
    {
      id: 'G6-M1', level: 6, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Phát hiện Overlap giữa các phường & đo diện tích chồng lấn (m²)',
      tags: ['ST_Overlaps', 'ST_Intersection', 'Topology'],
      tables: ['wards'],
      prompt: 'Kiểm tra lỗi **Topology Overlap** giữa các phường hợp lệ (`a.ward_id < b.ward_id`, `ST_IsValid` cả hai):\n- Điều kiện lọc: `ST_Overlaps(a.geom, b.geom)`.\n- Cột cần trả về:\n  - `ward_a` (`a.ward_name`), `ward_b` (`b.ward_name`)\n  - `overlap_m2`: `ROUND(ST_Area(ST_Intersection(a.geom, b.geom)::geography)::numeric, 0)`\n  - `overlap_geom`: `ST_Intersection(a.geom, b.geom)` *(xem phần chồng lấn trên **`Bản đồ`**!)*\n- Sắp xếp: `overlap_m2 DESC, ward_a ASC`.',
      edgeCases: 'Phát hiện cả 2 cặp đè nhau liên quan tới `Phường Võ Thị Sáu (3)`.',
      hints: ['JOIN wards b ON a.ward_id < b.ward_id AND ST_Overlaps(a.geom, b.geom)'],
      starter: 'SELECT a.ward_name AS ward_a, b.ward_name AS ward_b\nFROM wards a\nJOIN wards b ON a.ward_id < b.ward_id\n',
      solution: `SELECT a.ward_name AS ward_a, b.ward_name AS ward_b,\n  ROUND(ST_Area(ST_Intersection(a.geom, b.geom)::geography)::numeric, 0) AS overlap_m2,\n  ST_Intersection(a.geom, b.geom) AS overlap_geom\nFROM wards a\nJOIN wards b ON a.ward_id < b.ward_id\nWHERE ST_IsValid(a.geom) AND ST_IsValid(b.geom)\n  AND ST_Overlaps(a.geom, b.geom)\nORDER BY overlap_m2 DESC, ward_a ASC;`,
      explanation: 'Với dữ liệu ranh giới chuẩn, `ST_Overlaps` phải trả về **0 dòng**!'
    },
    {
      id: 'G6-M2', level: 6, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Phát hiện Sliver Polygon bằng chỉ số độ gọn (Polsby-Popper)',
      tags: ['Sliver', 'ST_Area', 'ST_Perimeter'],
      tables: ['wards'],
      prompt: 'Chỉ số độ gọn **`compactness = 4 * pi() * Area / (Perimeter ^ 2)`** (`1.0` = hình tròn hoàn hảo, `< 0.2` = mảnh dẹt sliver!).\nTính `compactness` cho **5 phường hợp lệ (`ST_IsValid`)** trên hệ `geography`:\n- Cột cần trả về:\n  - `ward_id`, `ward_name`\n  - `compactness`: `ROUND((4 * pi() * ST_Area(geom::geography) / POWER(ST_Perimeter(geom::geography), 2))::numeric, 3)`\n  - `flag`: `\'SLIVER\'` nếu `compactness < 0.2`, ngược lại `\'OK\'`.\n- Sắp xếp: `compactness ASC, ward_id ASC`.',
      edgeCases: 'Hình vuông/chữ nhật gọn có `compactness ≈ 0.78`; mảnh dẹt sau overlay thường `< 0.2`!',
      hints: ['POWER(ST_Perimeter(geom::geography), 2)'],
      starter: 'SELECT ward_id, ward_name\nFROM wards\nWHERE ST_IsValid(geom)\n',
      solution: `WITH c AS (\n  SELECT ward_id, ward_name,\n    4 * pi() * ST_Area(geom::geography) / NULLIF(POWER(ST_Perimeter(geom::geography), 2), 0) AS pp\n  FROM wards\n  WHERE ST_IsValid(geom)\n)\nSELECT ward_id, ward_name,\n  ROUND(pp::numeric, 3) AS compactness,\n  CASE WHEN pp < 0.2 THEN 'SLIVER' ELSE 'OK' END AS flag\nFROM c\nORDER BY compactness ASC, ward_id ASC;`,
      explanation: 'Tự động bắt mảnh sliver sau `ST_Intersection` giúp loại bỏ rác ranh giới tí hon.'
    },
    {
      id: 'G6-M3', level: 6, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Phát hiện đầu mút đường cô lập (Dangle Detection trên roads)',
      tags: ['Dangle', 'ST_StartPoint', 'ST_EndPoint'],
      tables: ['roads'],
      prompt: 'Tách **điểm đầu (`start`)** và **điểm cuối (`end`)** của mọi tuyến đường trong `roads`. Một đầu mút là **dangle (cụt/chưa snap)** nếu trong bán kính **`150` mét** không chạm/gần bất kỳ tuyến đường nào khác (`r2.road_id <> r.road_id`).\n- Đếm số đầu mút dangle cho từng tuyến đường có ít nhất 1 đầu mút cô lập (`dangle_ends >= 1`).\n- Cột cần trả về: `road_id`, `road_name`, `dangle_ends`.\n- Sắp xếp: `dangle_ends DESC, road_id ASC`.',
      edgeCases: '`Hẻm Cụt Dangle (6)` nằm riêng ở Quận 5 nên chắc chắn cả 2 đầu mút đều cô lập (`dangle_ends = 2`)!',
      hints: ['Dùng UNION ALL tách ST_StartPoint(geom) và ST_EndPoint(geom), rồi kiểm NOT EXISTS (... ST_DWithin(pt::geography, r2.geom::geography, 150)).'],
      starter: "WITH ends AS (\n  SELECT road_id, road_name, ST_StartPoint(geom) AS pt FROM roads\n  UNION ALL\n  SELECT road_id, road_name, ST_EndPoint(geom) FROM roads\n)\n",
      solution: `WITH ends AS (\n  SELECT road_id, road_name, ST_StartPoint(geom) AS pt FROM roads\n  UNION ALL\n  SELECT road_id, road_name, ST_EndPoint(geom) FROM roads\n)\nSELECT e.road_id, e.road_name, COUNT(*)::int AS dangle_ends\nFROM ends e\nWHERE NOT EXISTS (\n  SELECT 1 FROM roads r2\n  WHERE r2.road_id <> e.road_id\n    AND ST_DWithin(e.pt::geography, r2.geom::geography, 150)\n)\nGROUP BY e.road_id, e.road_name\nORDER BY dangle_ends DESC, e.road_id ASC;`,
      explanation: 'Dangle QA phát hiện ngay các tuyến đường bị đứt đoạn hoặc chưa snap đầu mút trước khi dựng mạng routing.'
    },
    {
      id: 'G6-M4', level: 6, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Hạ chiều 3D về 2D an toàn bằng ST_Force2D',
      tags: ['ST_Force2D', 'ST_CoordDim'],
      tables: [],
      prompt: 'Nhiều file Shapefile/GeoJSON chứa lẫn trục `Z` gây lỗi khi chèn vào cột `geometry(Point, 4326)` 2D!\nCho điểm `POINT Z (106.7009 10.7769 25.5)` (SRID `4326`), hãy hạ về **2D** bằng **`ST_Force2D`**:\n- Cột cần trả về (1 dòng):\n  - `dim_before`: `ST_CoordDim(g)`\n  - `dim_after`: `ST_CoordDim(ST_Force2D(g))`\n  - `wkt_after`: `ST_AsText(ST_Force2D(g))`',
      edgeCases: '`ST_Force2D` bỏ trục `Z`/`M` mà vẫn giữ nguyên `X`, `Y` và `SRID`.',
      hints: ['ST_Force2D(ST_SetSRID(ST_MakePoint(106.7009, 10.7769, 25.5), 4326))'],
      starter: 'WITH p AS (\n  SELECT ST_SetSRID(ST_MakePoint(106.7009, 10.7769, 25.5), 4326) AS g\n)\n',
      solution: `WITH p AS (\n  SELECT ST_SetSRID(ST_MakePoint(106.7009, 10.7769, 25.5), 4326) AS g\n)\nSELECT ST_CoordDim(g)::int AS dim_before,\n  ST_CoordDim(ST_Force2D(g))::int AS dim_after,\n  ST_AsText(ST_Force2D(g)) AS wkt_after\nFROM p;`,
      explanation: 'Luôn chuẩn hóa `ST_Force2D` ở tầng staging nếu schema DW chỉ quản lý bản đồ 2D.'
    },
    {
      id: 'G6-H1', level: 6, diff: 'hard', type: 'query', orderMatters: true,
      title: 'Full QA Audit trên raw_poi_dirty (phân loại đủ 5 lỗi không gian)',
      tags: ['Data Quality', 'ST_IsValid', 'ST_IsEmpty'],
      tables: ['raw_poi_dirty'],
      prompt: 'Rà soát từng dòng trong `raw_poi_dirty` và gắn **`qa_status`** theo đúng thứ tự ưu tiên sau:\n1. `raw_wkt IS NULL` → `\'NULL_WKT\'`\n2. `ST_IsEmpty(g)` → `\'EMPTY_GEOM\'`\n3. `src_srid IS NULL` → `\'MISSING_SRID\'`\n4. `NOT ST_IsValid(g)` → `\'INVALID_GEOM\'`\n5. `ST_X(ST_Centroid(g)) BETWEEN 8 AND 24 AND ST_Y(ST_Centroid(g)) BETWEEN 102 AND 110` → `\'SWAPPED_LATLON\'`\n6. Còn lại → `\'OK\'`\n- Cột cần trả về: `raw_id`, `poi_name` (`TRIM(poi_name)`), `qa_status`.\n- Sắp xếp: `raw_id ASC`.',
      edgeCases: 'Dùng `ST_Centroid(g)` khi kiểm `ST_X`/`ST_Y` để không bị lỗi khi `g` là `POLYGON` (`raw_id = 7`!)!',
      hints: ['Dùng CASE WHEN raw_wkt IS NOT NULL THEN ST_GeomFromText(raw_wkt, COALESCE(src_srid, 4326)) END AS g'],
      starter: 'WITH parsed AS (\n  SELECT raw_id, TRIM(poi_name) AS poi_name, raw_wkt, src_srid,\n    CASE WHEN raw_wkt IS NOT NULL THEN ST_GeomFromText(raw_wkt, COALESCE(src_srid, 4326)) END AS g\n  FROM raw_poi_dirty\n)\n',
      solution: `WITH parsed AS (\n  SELECT raw_id, TRIM(poi_name) AS poi_name, raw_wkt, src_srid,\n    CASE WHEN raw_wkt IS NOT NULL THEN ST_GeomFromText(raw_wkt, COALESCE(src_srid, 4326)) END AS g\n  FROM raw_poi_dirty\n)\nSELECT raw_id, poi_name,\n  CASE\n    WHEN raw_wkt IS NULL THEN 'NULL_WKT'\n    WHEN ST_IsEmpty(g) THEN 'EMPTY_GEOM'\n    WHEN src_srid IS NULL THEN 'MISSING_SRID'\n    WHEN NOT ST_IsValid(g) THEN 'INVALID_GEOM'\n    WHEN ST_X(ST_Centroid(g)) BETWEEN 8 AND 24 AND ST_Y(ST_Centroid(g)) BETWEEN 102 AND 110 THEN 'SWAPPED_LATLON'\n    ELSE 'OK'\n  END AS qa_status\nFROM parsed\nORDER BY raw_id ASC;`,
      explanation: 'Mẫu quarantine validation hoàn chỉnh cho pipeline ingest GIS: bắt đủ NULL, EMPTY, thiếu SRID, tự cắt và đảo tọa độ!'
    },
    {
      id: 'G6-H2', level: 6, diff: 'hard', type: 'query', orderMatters: true,
      title: 'Khử trùng vị trí điểm bằng ROW_NUMBER() + ST_AsText(ST_SnapToGrid)',
      tags: ['Dedup', 'ROW_NUMBER', 'ST_SnapToGrid'],
      tables: ['facilities'],
      prompt: 'Khử các địa điểm **trùng tọa độ** trong `facilities` (lọc `geom IS NOT NULL AND NOT ST_IsEmpty(geom)`), giữ lại **1 bản có `fac_id` nhỏ nhất** cho mỗi vị trí `ST_SnapToGrid(geom, 0.00001)`:\n- Cột cần trả về: `fac_id`, `fac_name`, `category`.\n- Sắp xếp: `fac_id ASC`.',
      edgeCases: '`fac_id = 14` (`Điểm Trùng Gia Định`) trùng khít `fac_id = 2` nên phải bị loại (từ 13 điểm xuống còn **12 điểm duy nhất**!).',
      hints: ['ROW_NUMBER() OVER (PARTITION BY ST_AsText(ST_SnapToGrid(geom, 0.00001)) ORDER BY fac_id ASC) AS rn'],
      starter: 'WITH ranked AS (\n  \n)\n',
      solution: `WITH ranked AS (\n  SELECT fac_id, fac_name, category,\n    ROW_NUMBER() OVER (\n      PARTITION BY ST_AsText(ST_SnapToGrid(geom, 0.00001))\n      ORDER BY fac_id ASC\n    ) AS rn\n  FROM facilities\n  WHERE geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n)\nSELECT fac_id, fac_name, category\nFROM ranked\nWHERE rn = 1\nORDER BY fac_id ASC;`,
      explanation: 'Dùng `ST_SnapToGrid` gom cả các điểm lệch sai số GPS cực nhỏ (~1m) thay vì chỉ so bằng tuyệt đối.'
    },
    {
      id: 'G6-H3', level: 6, diff: 'hard', type: 'query', orderMatters: true,
      title: 'Phát hiện khe hở ranh giới nhỏ (Gap < 500m giữa 2 phường)',
      tags: ['Gap', 'ST_Disjoint', 'ST_DWithin'],
      tables: ['wards'],
      prompt: 'Tìm các cặp phường hợp lệ (`a.ward_id < b.ward_id`, `ST_IsValid`) bị **tách rời (`ST_Disjoint`) nhưng lại rất gần nhau (`< 500` mét)** — dấu hiệu của lỗi **khe hở (gap)** khi số hóa ranh giới!\n- Điều kiện lọc: `ST_Disjoint(a.geom, b.geom) AND ST_DWithin(a.geom::geography, b.geom::geography, 500)`.\n- Cột cần trả về: `ward_a` (`a.ward_name`), `ward_b` (`b.ward_name`), `gap_m` (`ROUND(ST_Distance(...::geography)::numeric, 1)`).\n- Sắp xếp: `gap_m ASC`.',
      edgeCases: 'Bắt chính xác khe hở ~`219m` giữa `Phường Đa Kao` và `Phường Bình Thạnh Tây`!',
      hints: ['ST_Disjoint(a.geom, b.geom) AND ST_DWithin(a.geom::geography, b.geom::geography, 500)'],
      starter: 'SELECT a.ward_name AS ward_a, b.ward_name AS ward_b\nFROM wards a\nJOIN wards b ON a.ward_id < b.ward_id\n',
      solution: `SELECT a.ward_name AS ward_a, b.ward_name AS ward_b,\n  ROUND(ST_Distance(a.geom::geography, b.geom::geography)::numeric, 1) AS gap_m\nFROM wards a\nJOIN wards b ON a.ward_id < b.ward_id\nWHERE ST_IsValid(a.geom) AND ST_IsValid(b.geom)\n  AND ST_Disjoint(a.geom, b.geom)\n  AND ST_DWithin(a.geom::geography, b.geom::geography, 500)\nORDER BY gap_m ASC;`,
      explanation: 'Giới hạn `< 500m` giúp bỏ qua các phường vốn nằm xa nhau (như Chợ Lớn), chỉ báo đúng khe hở nghi ngờ lỗi số hóa!'
    },
    {
      id: 'G6-C1', level: 6, diff: 'combo', type: 'query', orderMatters: true,
      title: 'Làm sạch an toàn sau ST_MakeValid bằng ST_CollectionExtract(..., 3)',
      tags: ['ST_MakeValid', 'ST_CollectionExtract', 'ST_Multi'],
      tables: ['wards'],
      prompt: 'Chuyển toàn bộ bảng `wards` (gồm cả `ward_id = 6` bị tự cắt!) về dạng **100% `ST_MultiPolygon` hợp lệ** sẵn sàng nạp vào cột `geometry(MultiPolygon, 4326)`:\n- Biểu thức chuẩn: `ST_Multi(ST_CollectionExtract(ST_MakeValid(geom), 3))`.\n- Cột cần trả về:\n  - `ward_id`, `ward_name`\n  - `gtype`: `ST_GeometryType(...)`\n  - `is_valid`: `ST_IsValid(...)`\n  - `area_km2`: `ROUND((ST_Area(...::geography) / 1000000.0)::numeric, 2)`\n- Sắp xếp: `ward_id ASC`.',
      edgeCases: 'Tất cả 6/6 dòng phải trả về **`ST_MultiPolygon`** và **`is_valid = true`**!',
      hints: ['ST_Multi(ST_CollectionExtract(ST_MakeValid(geom), 3))'],
      starter: 'WITH clean AS (\n  SELECT ward_id, ward_name,\n    ST_Multi(ST_CollectionExtract(ST_MakeValid(geom), 3)) AS cg\n  FROM wards\n)\n',
      solution: `WITH clean AS (\n  SELECT ward_id, ward_name,\n    ST_Multi(ST_CollectionExtract(ST_MakeValid(geom), 3)) AS cg\n  FROM wards\n)\nSELECT ward_id, ward_name,\n  ST_GeometryType(cg) AS gtype,\n  ST_IsValid(cg) AS is_valid,\n  ROUND((ST_Area(cg::geography) / 1000000.0)::numeric, 2) AS area_km2\nFROM clean\nORDER BY ward_id ASC;`,
      explanation: 'Tổ hợp `ST_Multi(ST_CollectionExtract(ST_MakeValid(geom), 3))` là công thức chuẩn công nghiệp để nạp mọi polygon lỗi vào bảng MultiPolygon.'
    },
    {
      id: 'G6-C2', level: 6, diff: 'combo', type: 'state', noOuterTx: true,
      title: 'Ghi bảng log lỗi QA không gian (ph_gis_qa_log)',
      tags: ['QA Log', 'DDL', 'ST_IsValid'],
      tables: ['wards', 'facilities'],
      prompt: 'Tạo bảng tạm `ph_gis_qa_log(src_table TEXT, rec_id INT, issue_type TEXT)` và nạp toàn bộ lỗi hình học từ 2 bảng:\n- Từ `wards`: dòng `NOT ST_IsValid(geom)` → `(\'wards\', ward_id, \'INVALID_GEOM\')`.\n- Từ `facilities`: dòng `geom IS NULL` → `(\'facilities\', fac_id, \'NULL_GEOM\')`; dòng `ST_IsEmpty(geom)` → `(\'facilities\', fac_id, \'EMPTY_GEOM\')`.',
      edgeCases: 'Kết quả phải có đúng **3 dòng lỗi**: `facilities 12`, `facilities 13`, `wards 6`!',
      hints: ['Dùng 1 INSERT INTO ... SELECT ... UNION ALL SELECT ...'],
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.ph_gis_qa_log;',
      verifySql: 'SELECT src_table, rec_id, issue_type FROM ph_gis_qa_log ORDER BY src_table, rec_id;',
      starter: 'CREATE TEMP TABLE ph_gis_qa_log (src_table TEXT, rec_id INT, issue_type TEXT);\n',
      solution: `CREATE TEMP TABLE ph_gis_qa_log (src_table TEXT, rec_id INT, issue_type TEXT);\nINSERT INTO ph_gis_qa_log (src_table, rec_id, issue_type)\nSELECT 'wards', ward_id, 'INVALID_GEOM' FROM wards WHERE NOT ST_IsValid(geom)\nUNION ALL\nSELECT 'facilities', fac_id, CASE WHEN geom IS NULL THEN 'NULL_GEOM' ELSE 'EMPTY_GEOM' END\nFROM facilities WHERE geom IS NULL OR ST_IsEmpty(geom);`,
      explanation: 'Lưu vết toàn bộ bản ghi lỗi vào bảng QA log giúp đội dữ liệu rà soát và báo ngược đơn vị cung cấp bản đồ.'
    },
    {
      id: 'G6-R1', level: 6, diff: 'real', type: 'state', noOuterTx: true,
      title: '[Thực tế] Pipeline sửa lỗi wards có kiểm soát & kiểm chứng trước/sau (Excel L6)',
      tags: ['ST_MakeValid', 'QA', 'MultiPolygon'],
      tables: ['wards'],
      prompt: '[Bài thực tế theo PostGIS Excel Level 6] Tạo bảng sạch `ph_wards_clean(ward_id INT PRIMARY KEY, ward_name TEXT, geom geometry(MultiPolygon, 4326), was_fixed INT)`:\n- Nạp toàn bộ 6 dòng từ `wards`.\n- Cột `geom`: dùng `ST_Multi(ST_CollectionExtract(ST_MakeValid(geom), 3))`.\n- Cột `was_fixed`: `1` nếu bản gốc `NOT ST_IsValid(geom)`, ngược lại `0`.',
      edgeCases: 'Tất cả 6 dòng trong bảng sạch phải đạt `ST_IsValid(geom) = true`, chỉ `ward_id = 6` có `was_fixed = 1`.',
      hints: ['CASE WHEN NOT ST_IsValid(geom) THEN 1 ELSE 0 END AS was_fixed'],
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.ph_wards_clean;',
      verifySql: 'SELECT ward_id, was_fixed, ST_IsValid(geom) AS is_valid, ST_GeometryType(geom) AS gtype FROM ph_wards_clean ORDER BY ward_id;',
      starter: 'CREATE TEMP TABLE ph_wards_clean (\n  ward_id INT PRIMARY KEY,\n  ward_name TEXT,\n  geom geometry(MultiPolygon, 4326),\n  was_fixed INT\n);\n',
      solution: `CREATE TEMP TABLE ph_wards_clean (\n  ward_id INT PRIMARY KEY,\n  ward_name TEXT,\n  geom geometry(MultiPolygon, 4326),\n  was_fixed INT\n);\nINSERT INTO ph_wards_clean (ward_id, ward_name, geom, was_fixed)\nSELECT ward_id, ward_name,\n  ST_Multi(ST_CollectionExtract(ST_MakeValid(geom), 3)),\n  CASE WHEN NOT ST_IsValid(geom) THEN 1 ELSE 0 END\nFROM wards;`,
      explanation: 'Gắn cờ `was_fixed = 1` đảm bảo minh bạch hoàn toàn bản ghi nào đã bị biến đổi tự động!'
    },
    {
      id: 'G6-R2', level: 6, diff: 'real', type: 'query', orderMatters: true,
      title: '[Thực tế] Spatial DQ Gate PASS/FAIL tổng thể trước khi xuất WebGIS',
      tags: ['Data Quality', 'UNION ALL', 'Topology'],
      tables: ['wards', 'facilities'],
      prompt: 'Xây 1 truy vấn **Spatial DQ Gate** trả về 4 dòng kiểm tra (`check_name, failed_cnt, status` — `\'PASS\'` nếu `= 0`, ngược lại `\'FAIL\'`):\n- `\'duplicate_fac_geom\'`: số cặp điểm `facilities` trùng nhau (`a.fac_id < b.fac_id AND ST_Equals(a.geom, b.geom)`).\n- `\'invalid_wards\'`: số dòng `wards` bị `NOT ST_IsValid(geom)`.\n- `\'null_or_empty_fac\'`: số dòng `facilities` bị `geom IS NULL OR ST_IsEmpty(geom)`.\n- `\'overlapping_wards\'`: số cặp phường hợp lệ bị `ST_Overlaps(a.geom, b.geom)`.\n- Sắp xếp: `check_name ASC`.',
      edgeCases: 'Đây chính là kiểu Spatial Unit Test chạy tự động cuối mỗi DAG Airflow / dbt trước khi publish bản đồ!',
      hints: ['Dùng 4 SELECT ... UNION ALL gom thành CTE checks rồi gán PASS/FAIL.'],
      starter: 'WITH checks AS (\n  \n)\n',
      solution: `WITH checks AS (\n  SELECT 'duplicate_fac_geom' AS check_name, COUNT(*)::int AS failed_cnt\n  FROM facilities a JOIN facilities b ON a.fac_id < b.fac_id AND a.geom IS NOT NULL AND b.geom IS NOT NULL AND NOT ST_IsEmpty(a.geom) AND NOT ST_IsEmpty(b.geom) AND ST_Equals(a.geom, b.geom)\n  UNION ALL\n  SELECT 'invalid_wards', COUNT(*)::int FROM wards WHERE NOT ST_IsValid(geom)\n  UNION ALL\n  SELECT 'null_or_empty_fac', COUNT(*)::int FROM facilities WHERE geom IS NULL OR ST_IsEmpty(geom)\n  UNION ALL\n  SELECT 'overlapping_wards', COUNT(*)::int FROM wards a JOIN wards b ON a.ward_id < b.ward_id AND ST_IsValid(a.geom) AND ST_IsValid(b.geom) AND ST_Overlaps(a.geom, b.geom)\n)\nSELECT check_name, failed_cnt,\n  CASE WHEN failed_cnt = 0 THEN 'PASS' ELSE 'FAIL' END AS status\nFROM checks\nORDER BY check_name ASC;`,
      explanation: 'Một bảng kiểm `PASS`/`FAIL` rõ ràng giúp phát hiện sớm dữ liệu lỗi trước khi đưa lên dashboard bản đồ cho lãnh đạo.'
    }
  ]
};
