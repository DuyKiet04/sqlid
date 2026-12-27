'use strict';
/* PostGIS Đợt 4: Full kiến thức & 30 bài tập (Level 10, Level 11 — 15 bài/level: 4E·4M·3H·2C·2R) */

window.PRACTICE_CHUNKS['gis-10-11'] = {
  theory: {
    10: {
      headline: 'Level 10 · WebGIS, API, GeoServer & Vector Tiles (GeoJSON, BBox, MVT & OGC Services)',
      sections: [
        {
          title: '1. Chọn đúng định dạng & giao thức bản đồ cho WebGIS',
          table: {
            headers: ['Công nghệ', 'Định dạng trả về', 'Phù hợp nhất cho', 'Ưu / Nhược điểm'],
            rows: [
              ['GeoJSON REST API', 'JSON text (`FeatureCollection`)', 'Dữ liệu nhỏ–vừa (< 5.000 features), popup & CRUD', 'Dễ debug, mọi thư viện JS đọc ngay; nặng khi > 20k đỉnh'],
              ['MVT Vector Tiles', 'Protobuf nhị phân (`.pbf`) qua `ST_AsMVT`', 'Bản đồ lớn (50k–hàng triệu đối tượng), style động phía client', 'Siêu nhẹ, zoom mượt 60fps; cần sinh theo tile `(z,x,y)`'],
              ['WMS (GeoServer)', 'Ảnh PNG/JPEG render sẵn ở server', 'Nền bản đồ nặng, raster/DEM, kiểm soát chặt style SLD', 'Payload ổn định; khó tương tác từng feature ở client'],
              ['WFS / WFS-T', 'GML / GeoJSON có lọc OGC', 'Truy vấn/sửa vector trực tiếp từ QGIS/Desktop GIS', 'Chuẩn quốc tế; nặng hơn REST API thuần nếu không giới hạn BBox'],
              ['WMTS', 'Ảnh tile cache sẵn (PNG/WebP)', 'Basemap ít thay đổi, chịu tải rất cao', 'Tốc độ cực nhanh nhờ cache; tốn đĩa nếu pre-seed nhiều zoom']
            ]
          }
        },
        {
          title: '2. Pipeline SQL chuẩn sinh Vector Tile MVT (chạy LIVE 100% trong SQLab)',
          bullets: [
            '**Bước 1**: Tạo hộp bao tile ở hệ **`EPSG:3857`** bằng **`ST_TileEnvelope(z, x, y)`**.',
            '**Bước 2**: Transform hình học từ `EPSG:4326` sang **`EPSG:3857`**, cắt theo tile bằng **`ST_AsMVTGeom(geom_3857, env, 4096, 256, true)`** (`extent = 4096`, `buffer = 256` chống đứt nhãn/đường ở mép tile, `clip_geom = true`).',
            '**Bước 3**: Loại bỏ các dòng có `mvt_geom IS NULL`, sau đó đóng gói Protobuf bằng **`ST_AsMVT(q, \'layer_name\', 4096, \'geom\')`**.',
            '**Mẹo Production**: Có thể ghép nhiều lớp (vd `wards` + `facilities`) thành **1 response `.pbf` duy nhất** bằng toán tử nối `bytea` (`||`).',
            '**Lưu ý GeoJSON nhẹ payload**: luôn cắt **`ST_AsGeoJSON(geom, 5)`** (≈ độ chính xác 1.1 m), **whitelist cột** thay vì `to_jsonb(t.*)`, và bọc `COALESCE(jsonb_agg(...), \'[]\'::jsonb)` để tránh trả `features: null`!'
          ],
          code: "WITH b AS (SELECT ST_TileEnvelope(12, 3262, 1924) AS env),\nmvt_rows AS (\n  SELECT f.fac_id, f.fac_name, f.category,\n    ST_AsMVTGeom(ST_Transform(f.geom, 3857), b.env, 4096, 256, true) AS geom\n  FROM facilities f, b\n  WHERE f.is_active = 1 AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\n    AND f.geom && ST_Transform(b.env, 4326)\n)\nSELECT ST_AsMVT(mvt_rows, 'facilities', 4096, 'geom') AS tile\nFROM mvt_rows\nWHERE geom IS NOT NULL;"
        },
        {
          title: '3. Template Backend API (FastAPI / Express) & GeoServer (Server-only tham khảo)',
          paragraphs: [
            '*(Lưu ý: runtime HTTP server, CORS, Rate Limit, Auth và GeoServer chạy trên hạ tầng server/Docker — KHÔNG chạy trong WASM. Dưới đây là mẫu code chuẩn production để bạn copy triển khai!)*'
          ],
          code: "# FastAPI + psycopg3 (Parameterized SQL + Tile Endpoint + Cache-Control)\n# @app.get('/tiles/{z}/{x}/{y}.pbf')\n# def get_tile(z: int, x: int, y: int):\n#   if not (0 <= z <= 18): raise HTTPException(400, 'Invalid zoom')\n#   sql = '''WITH b AS (SELECT ST_TileEnvelope(%s,%s,%s) AS env), ...\n#            SELECT ST_AsMVT(q, 'facilities', 4096, 'geom') FROM q'''\n#   tile = cur.execute(sql, (z, x, y)).fetchone()[0] or b''\n#   return Response(tile, media_type='application/vnd.mapbox-vector-tile',\n#                   headers={'Cache-Control': 'public, max-age=3600'})\n\n# GeoServer WMS GetMap mẫu:\n# GET /geoserver/gis/wms?service=WMS&version=1.3.0&request=GetMap\n#     &layers=gis:wards&crs=EPSG:4326&bbox=10.75,106.66,10.81,106.73\n#     &width=800&height=600&format=image/png\n\n# Bảo mật WebGIS API bắt buộc:\n# 1) Parameterized query (%s / $1) — cấm nối chuỗi bbox/category!\n# 2) Whitelist CORS origins + giới hạn MAX_LIMIT & diện tích BBox\n# 3) Whitelist thuộc tính JSON (không trả email/phone/số liệu nội bộ)"
        }
      ]
    },
    11: {
      headline: 'Level 11 · Geospatial ETL, Data Engineering & Production (Pipeline, Partition & Ops)',
      sections: [
        {
          title: '1. Kiến trúc Medallion cho dữ liệu không gian (RAW → STAGING → CORE → MART)',
          table: {
            headers: ['Tầng', 'Mục đích', 'Quy tắc thiết kế PostGIS'],
            rows: [
              ['RAW', 'Lưu nguyên bản nguồn (`raw_poi_dirty`, CSV/WKT/GeoJSON)', 'Append-only + `ingested_at`; không chặn cứng lỗi hình học để giữ dấu vết'],
              ['QUARANTINE', 'Tách riêng dòng lỗi (NULL, EMPTY, sai SRID, đảo lat/lon, tự cắt)', 'Lưu `dq_reason` + payload gốc để báo nguồn sửa dữ liệu'],
              ['STAGING', 'Chuẩn hóa tên, `LOWER(category)`, `ST_Transform`, `ST_MakeValid`, dedup', 'Dùng `DISTINCT ON` / `ROW_NUMBER` theo khóa tự nhiên + thời gian mới nhất'],
              ['CORE', 'Dữ liệu sạch duy nhất (`PK`, `SRID ≠ 0`, `NOT NULL`, `GiST`)', 'Nạp idempotent bằng `ON CONFLICT DO UPDATE` (`IS DISTINCT FROM`) hoặc `MERGE`'],
              ['MART', 'Bảng tổng hợp/View phục vụ BI, QGIS & API tốc độ cao', 'Partition + Materialized View + chỉ publish khi `Spatial DQ Gate = PASS`']
            ]
          }
        },
        {
          title: '2. 5 nguyên tắc Production Geospatial Pipeline',
          bullets: [
            '**Idempotency tuyệt đối**: Chạy lại job 2 lần trên cùng batch không tạo bản sao (`ON CONFLICT`, `MERGE`, hoặc `DELETE` slice + `INSERT` trong `BEGIN ... COMMIT`).',
            '**Tránh MVCC Bloat khi Upsert**: Luôn thêm **`WHERE target.col IS DISTINCT FROM EXCLUDED.col`** để PostgreSQL không ghi dead tuple vô nghĩa khi tọa độ không đổi!',
            '**Watermark chuẩn**: Tiến `last_ts = GREATEST(last_ts, MAX(ingested_at))` của dữ liệu **đã xử lý thành công** — cấm dùng `NOW()` (sẽ làm rớt dữ liệu về muộn!).',
            '**Declarative Partitioning (`PARTITION BY RANGE`)**: Chia bảng GPS/IoT theo thời gian (ngày/tháng), đưa `partition key` vào `PRIMARY KEY`, đánh **`GiST` trên bảng cha** để PG tự lan truyền xuống từng partition con.',
            '**SARGable Predicate**: Lọc `recorded_at >= \'...\' AND recorded_at < \'...\'` (không bọc `DATE()`/`EXTRACT()`) để bật **Partition Pruning**!'
          ],
          code: "INSERT INTO core_poi (poi_id, poi_name, geom)\nSELECT poi_id, poi_name, geom FROM stg_poi\nON CONFLICT (poi_id) DO UPDATE SET\n  poi_name = EXCLUDED.poi_name,\n  geom = EXCLUDED.geom\nWHERE core_poi.poi_name IS DISTINCT FROM EXCLUDED.poi_name\n   OR core_poi.geom IS DISTINCT FROM EXCLUDED.geom;"
        },
        {
          title: '3. Template Hạ tầng Production: Docker, Airflow, Backup & PgBouncer (Server-only)',
          paragraphs: [
            '*(Lưu ý: các công cụ hạ tầng dưới đây chạy ở server/CI-CD — lưu lại làm checklist triển khai dự án PostGIS thực tế!)*'
          ],
          code: "# 1) docker-compose.yml tối thiểu (PostGIS 16 + PgBouncer):\n# services:\n#   db:\n#     image: postgis/postgis:16-3.4\n#     environment: { POSTGRES_DB: gis, POSTGRES_USER: app_owner, POSTGRES_PASSWORD: *** }\n#     volumes: ['./pgdata:/var/lib/postgresql/data']\n#   pgbouncer:\n#     image: edoburu/pgbouncer\n#     environment: { DB_HOST: db, POOL_MODE: transaction, MAX_CLIENT_CONN: 500 }\n\n# 2) Sao lưu & khôi phục chuẩn (custom format nén + restore song song):\n# pg_dump -Fc -d gis -f gis_20260301.dump\n# pg_restore -d gis_restore --jobs=4 --no-owner gis_20260301.dump\n\n# 3) Airflow DAG skeleton: extract_raw >> validate_quarantine >> transform_core >> dq_gate >> refresh_mart\n# 4) Least-privilege Roles:\n# - etl_writer: INSERT/UPDATE trên raw/stg/core\n# - api_reader: chỉ SELECT trên core/mart (không DROP/ALTER!)\n# - qgis_analyst: SELECT + TEMP table nếu cần\n# 5) Checklist Go-Live: GiST Index + PK + SRID!=0 + ANALYZE + autovacuum + Backup test + Alert DQ!"
        }
      ]
    }
  },

  problems: [
    /* ================= LEVEL 10: WEBGIS, API, GEOSERVER & VECTOR TILES (15 bài) ================= */
    {
      id: 'G10-E1', level: 10, diff: 'easy', type: 'query', orderMatters: true,
      title: '[GeoJSON] Xuất từng địa điểm thành GeoJSON Feature (jsonb_build_object)',
      tags: ['GeoJSON', 'ST_AsGeoJSON', 'jsonb_build_object'],
      tables: ['facilities'],
      prompt: 'Xây truy vấn trả về từng địa điểm hợp lệ từ bảng **`facilities`** dưới dạng **GeoJSON Feature** (`jsonb`):\n- Điều kiện lọc: `is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)`.\n- Cột cần trả về:\n  1. `fac_id`: mã địa điểm.\n  2. `feature_json`: đối tượng **`jsonb`** dựng bằng **`jsonb_build_object`** gồm đúng 4 key: `\'type\'` = `\'Feature\'`, `\'id\'` = `fac_id`, `\'geometry\'` = `ST_AsGeoJSON(geom)::jsonb`, `\'properties\'` = `jsonb_build_object(\'name\', fac_name, \'category\', category)`.\n- Sắp xếp: `fac_id ASC`.',
      edgeCases: 'Dùng **`jsonb_build_object`** (không dùng `json_build_object`) để cấu trúc JSONB chuẩn hóa thứ tự key và khớp chính xác khi so sánh. Nhớ cast `ST_AsGeoJSON(geom)::jsonb` để geometry là object JSON thật, KHÔNG phải chuỗi string!',
      hints: ["'geometry', ST_AsGeoJSON(geom)::jsonb", "'properties', jsonb_build_object('name', fac_name, 'category', category)"],
      starter: "SELECT fac_id,\n  jsonb_build_object(\n    'type', 'Feature'\n  ) AS feature_json\nFROM facilities\nWHERE is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n",
      solution: `SELECT fac_id,\n  jsonb_build_object(\n    'type', 'Feature',\n    'id', fac_id,\n    'geometry', ST_AsGeoJSON(geom)::jsonb,\n    'properties', jsonb_build_object('name', fac_name, 'category', category)\n  ) AS feature_json\nFROM facilities\nWHERE is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\nORDER BY fac_id ASC;`,
      explanation: 'Nếu quên `::jsonb` sau `ST_AsGeoJSON(geom)`, frontend sẽ nhận `geometry: "{\"type\":\"Point\",...}"` (chuỗi escape) và Leaflet/MapLibre không vẽ được!'
    },
    {
      id: 'G10-E2', level: 10, diff: 'easy', type: 'query', orderMatters: true,
      title: '[GeoJSON] Đóng gói toàn bộ flood_zones thành 1 FeatureCollection',
      tags: ['FeatureCollection', 'jsonb_agg', 'GeoJSON'],
      tables: ['flood_zones'],
      prompt: 'Đóng gói toàn bộ bảng **`flood_zones`** thành **1 dòng GeoJSON `FeatureCollection`** duy nhất để trả thẳng qua REST API:\n- Không lọc bỏ dòng nào.\n- Cột cần trả về: `feature_collection` (kiểu **`jsonb`**) gồm:\n  - `\'type\'` = `\'FeatureCollection\'`\n  - `\'features\'` = **`COALESCE(jsonb_agg(... ORDER BY zone_id ASC), \'[]\'::jsonb)`**.\n- Mỗi Feature bên trong gồm: `\'type\'` = `\'Feature\'`, `\'id\'` = `zone_id`, `\'geometry\'` = `ST_AsGeoJSON(geom)::jsonb`, `\'properties\'` = `jsonb_build_object(\'zone_name\', zone_name, \'severity\', severity, \'depth_cm\', depth_cm)`.',
      edgeCases: 'Luôn thêm **`ORDER BY zone_id ASC`** bên trong `jsonb_agg(...)` để thứ tự mảng `features` ổn định giữa các lần gọi API.',
      hints: ["COALESCE(jsonb_agg(jsonb_build_object(...) ORDER BY zone_id ASC), '[]'::jsonb)"],
      starter: "SELECT jsonb_build_object(\n  'type', 'FeatureCollection',\n  'features', COALESCE(jsonb_agg(\n    \n  ), '[]'::jsonb)\n) AS feature_collection\nFROM flood_zones;\n",
      solution: `SELECT jsonb_build_object(\n  'type', 'FeatureCollection',\n  'features', COALESCE(jsonb_agg(\n    jsonb_build_object(\n      'type', 'Feature',\n      'id', zone_id,\n      'geometry', ST_AsGeoJSON(geom)::jsonb,\n      'properties', jsonb_build_object('zone_name', zone_name, 'severity', severity, 'depth_cm', depth_cm)\n    ) ORDER BY zone_id ASC\n  ), '[]'::jsonb)\n) AS feature_collection\nFROM flood_zones;`,
      explanation: 'Đây là mẫu truy vấn trả GeoJSON kinh điển nhất cho endpoint `/api/flood-zones` trong Node.js / FastAPI.'
    },
    {
      id: 'G10-E3', level: 10, diff: 'easy', type: 'query', orderMatters: true,
      title: '[Viewport BBox] Lọc tiện ích theo khung nhìn bản đồ (ST_MakeEnvelope + &&)',
      tags: ['BBox', 'ST_MakeEnvelope', '&&'],
      tables: ['facilities'],
      prompt: 'Giả lập API bản đồ nhận `bbox = (106.690, 10.770, 106.705, 10.785)` (EPSG:4326) khi người dùng đang zoom vào trung tâm Quận 1:\n- Nguồn: **`facilities`**.\n- Điều kiện lọc: `is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)` **và** `geom && ST_MakeEnvelope(106.690, 10.770, 106.705, 10.785, 4326)`.\n- Cột cần trả về:\n  1. `fac_id`\n  2. `fac_name`\n  3. `category`\n  4. `lon`: `ROUND(ST_X(geom)::numeric, 4)`\n  5. `lat`: `ROUND(ST_Y(geom)::numeric, 4)`\n- Sắp xếp: `fac_id ASC`.',
      edgeCases: 'Với dữ liệu điểm, toán tử hộp bao **`&&`** tương đương chính xác nằm trong hình chữ nhật `ST_MakeEnvelope` và ăn thẳng **GiST Index**! Kết quả đúng gồm **6 điểm** (`fac_id = 1, 3, 4, 5, 6, 11`).',
      hints: ['WHERE is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom) AND geom && ST_MakeEnvelope(106.690, 10.770, 106.705, 10.785, 4326)'],
      starter: 'SELECT fac_id, fac_name, category,\n  ROUND(ST_X(geom)::numeric, 4) AS lon,\n  ROUND(ST_Y(geom)::numeric, 4) AS lat\nFROM facilities\n',
      solution: `SELECT fac_id, fac_name, category,\n  ROUND(ST_X(geom)::numeric, 4) AS lon,\n  ROUND(ST_Y(geom)::numeric, 4) AS lat\nFROM facilities\nWHERE is_active = 1\n  AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n  AND geom && ST_MakeEnvelope(106.690, 10.770, 106.705, 10.785, 4326)\nORDER BY fac_id ASC;`,
      explanation: 'Viewport BBox query giúp frontend chỉ tải đúng các điểm đang nằm trong màn hình thay vì kéo cả bảng!'
    },
    {
      id: 'G10-E4', level: 10, diff: 'easy', type: 'query', orderMatters: true,
      title: '[Pagination] Phân trang API danh sách địa điểm ổn định (LIMIT / OFFSET)',
      tags: ['Pagination', 'LIMIT', 'OFFSET'],
      tables: ['facilities'],
      prompt: 'API `/api/facilities?page=2&page_size=4` cần lấy **trang thứ 2** (mỗi trang 4 bản ghi) từ **`facilities`**:\n- Điều kiện lọc: `is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)`.\n- Cột cần trả về: `fac_id`, `fac_name`, `category`.\n- Sắp xếp bắt buộc: `fac_id ASC` *(đảm bảo phân trang nhất quán)*.\n- Áp dụng: `LIMIT 4 OFFSET 4` *(trang 1 bỏ qua 4 dòng đầu)*.',
      edgeCases: 'Nếu thiếu `ORDER BY`, PostgreSQL có thể trả lại thứ tự khác nhau giữa trang 1 và trang 2 gây trùng/rớt điểm trên frontend!',
      hints: ['ORDER BY fac_id ASC LIMIT 4 OFFSET 4'],
      starter: 'SELECT fac_id, fac_name, category\nFROM facilities\nWHERE is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n',
      solution: `SELECT fac_id, fac_name, category\nFROM facilities\nWHERE is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\nORDER BY fac_id ASC\nLIMIT 4 OFFSET 4;`,
      explanation: 'Với tập dữ liệu cực lớn (hàng triệu dòng), production nên chuyển từ `OFFSET` sang **Keyset Pagination** (`WHERE fac_id > last_id ORDER BY fac_id LIMIT 4`).'
    },
    {
      id: 'G10-M1', level: 10, diff: 'medium', type: 'query', orderMatters: true,
      title: '[Empty-Safe GeoJSON] Trả FeatureCollection rỗng hợp lệ [] thay vì NULL',
      tags: ['COALESCE', 'FeatureCollection', 'API Safety'],
      tables: ['facilities'],
      prompt: 'Khi người dùng lọc `category = \'airport\'` (không tồn tại trong **`facilities`**), hàm `jsonb_agg(...)` trả **`NULL`** làm crash bản đồ JS nếu không bọc an toàn!\n- Nguồn: **`facilities`**.\n- Điều kiện lọc: `is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom) AND category = \'airport\'`.\n- Trả về **1 dòng** gồm 2 cột:\n  1. `fc`: **`jsonb`** có `\'type\' = \'FeatureCollection\'` và `\'features\' = COALESCE(jsonb_agg(...), \'[]\'::jsonb)`.\n  2. `feature_count`: **`jsonb_array_length(...)`** kiểu `int` (phải bằng **`0`**).',
      edgeCases: 'Cấu trúc đúng trả về `{"type": "FeatureCollection", "features": []}` — chuẩn RFC 7946!',
      hints: ["WITH agg AS (SELECT COALESCE(jsonb_agg(...), '[]'::jsonb) AS feats FROM facilities WHERE ...)"],
      starter: "WITH agg AS (\n  SELECT COALESCE(jsonb_agg(\n    jsonb_build_object('type', 'Feature', 'id', fac_id, 'geometry', ST_AsGeoJSON(geom)::jsonb, 'properties', jsonb_build_object('name', fac_name))\n    ORDER BY fac_id ASC\n  ), '[]'::jsonb) AS feats\n  FROM facilities\n  WHERE is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n    AND category = 'airport'\n)\n",
      solution: `WITH agg AS (\n  SELECT COALESCE(jsonb_agg(\n    jsonb_build_object(\n      'type', 'Feature',\n      'id', fac_id,\n      'geometry', ST_AsGeoJSON(geom)::jsonb,\n      'properties', jsonb_build_object('name', fac_name)\n    ) ORDER BY fac_id ASC\n  ), '[]'::jsonb) AS feats\n  FROM facilities\n  WHERE is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n    AND category = 'airport'\n)\nSELECT jsonb_build_object('type', 'FeatureCollection', 'features', feats) AS fc,\n  jsonb_array_length(feats)::int AS feature_count\nFROM agg;`,
      explanation: 'Luôn kiểm thử trường hợp 0 kết quả cho mọi API GeoJSON: `features` phải là mảng `[]`, tuyệt đối không bao giờ để `null`.'
    },
    {
      id: 'G10-M2', level: 10, diff: 'medium', type: 'query', orderMatters: true,
      title: '[Zoom Generalization] Rút gọn đỉnh tuyến đường bằng ST_SimplifyPreserveTopology',
      tags: ['ST_SimplifyPreserveTopology', 'EPSG:3857', 'Generalization'],
      tables: ['roads'],
      prompt: 'Ở mức zoom nhỏ, gửi toàn bộ đỉnh gốc của mạng đường làm phình JSON. Hãy chuyển **`roads.geom`** sang **`EPSG:3857`** rồi rút gọn với dung sai **`250`** mét bằng **`ST_SimplifyPreserveTopology(ST_Transform(geom, 3857), 250)`**:\n- Nguồn: **`roads`** (không lọc dòng).\n- Cột cần trả về:\n  1. `road_id`\n  2. `road_name`\n  3. `pts_raw`: số đỉnh gốc `ST_NPoints(geom)::int`.\n  4. `pts_z12`: số đỉnh sau rút gọn `ST_NPoints(simp)::int`.\n  5. `is_valid_z12`: `ST_IsValid(simp)` (boolean).\n- Sắp xếp: `road_id ASC`.',
      edgeCases: 'Phải **`ST_Transform(..., 3857)` trước** khi truyền tolerance **`250`** (đơn vị mét); nếu truyền `250` trên `EPSG:4326` (độ) đường sẽ bị xóa mất hoặc sai hoàn toàn!',
      hints: ['Dùng CTE: simp AS (SELECT road_id, road_name, geom, ST_SimplifyPreserveTopology(ST_Transform(geom, 3857), 250) AS g_simp FROM roads)'],
      starter: 'WITH simp AS (\n  SELECT road_id, road_name, geom,\n    ST_SimplifyPreserveTopology(ST_Transform(geom, 3857), 250) AS g_simp\n  FROM roads\n)\n',
      solution: `WITH simp AS (\n  SELECT road_id, road_name, geom,\n    ST_SimplifyPreserveTopology(ST_Transform(geom, 3857), 250) AS g_simp\n  FROM roads\n)\nSELECT road_id, road_name,\n  ST_NPoints(geom)::int AS pts_raw,\n  ST_NPoints(g_simp)::int AS pts_z12,\n  ST_IsValid(g_simp) AS is_valid_z12\nFROM simp\nORDER BY road_id ASC;`,
      explanation: 'Chiến lược production: zoom 6–9 trả bảng simplify nặng (500–2000m), zoom 10–13 vừa (100–250m), zoom 14+ trả hình gốc đầy đủ.'
    },
    {
      id: 'G10-M3', level: 10, diff: 'medium', type: 'query', orderMatters: true,
      title: '[ST_TileEnvelope] Tính hộp bao EPSG:3857 & EPSG:4326 của tile z=12 (3262, 1924)',
      tags: ['ST_TileEnvelope', 'MVT', 'Web Mercator'],
      tables: [],
      prompt: 'Tâm Quận 1 TP.HCM `(106.7009, 10.7769)` ở mức zoom **`z = 12`** rơi vào tile **`x = 3262, y = 1924`**.\n- Gọi **`ST_TileEnvelope(12, 3262, 1924)`** trong CTE `t` (`AS env`).\n- Trả về đúng **1 dòng** gồm 6 cột:\n  1. `srid_mvt`: `ST_SRID(env)::int` (bằng `3857`).\n  2. `width_m`: chiều rộng tile (mét) = `ROUND((ST_XMax(env) - ST_XMin(env))::numeric, 2)`.\n  3. `lon_min`: `ROUND(ST_XMin(ST_Transform(env, 4326))::numeric, 4)`.\n  4. `lat_min`: `ROUND(ST_YMin(ST_Transform(env, 4326))::numeric, 4)`.\n  5. `lon_max`: `ROUND(ST_XMax(ST_Transform(env, 4326))::numeric, 4)`.\n  6. `lat_max`: `ROUND(ST_YMax(ST_Transform(env, 4326))::numeric, 4)`.',
      edgeCases: 'Lưu ý mép tây tile `3262` nằm ở kinh độ **`106.6992`**, cắt ngang ngay trung tâm Quận 1 (vì thế sản xuất thực tế luôn cần **`buffer = 256`** ở `ST_AsMVTGeom`!).',
      hints: ['WITH t AS (SELECT ST_TileEnvelope(12, 3262, 1924) AS env)'],
      starter: 'WITH t AS (\n  SELECT ST_TileEnvelope(12, 3262, 1924) AS env\n)\nSELECT ST_SRID(env)::int AS srid_mvt\nFROM t;\n',
      solution: `WITH t AS (\n  SELECT ST_TileEnvelope(12, 3262, 1924) AS env\n)\nSELECT ST_SRID(env)::int AS srid_mvt,\n  ROUND((ST_XMax(env) - ST_XMin(env))::numeric, 2) AS width_m,\n  ROUND(ST_XMin(ST_Transform(env, 4326))::numeric, 4) AS lon_min,\n  ROUND(ST_YMin(ST_Transform(env, 4326))::numeric, 4) AS lat_min,\n  ROUND(ST_XMax(ST_Transform(env, 4326))::numeric, 4) AS lon_max,\n  ROUND(ST_YMax(ST_Transform(env, 4326))::numeric, 4) AS lat_max\nFROM t;`,
      explanation: '`ST_TileEnvelope(z, x, y)` sinh chính xác polygon Web Mercator (`EPSG:3857`) cho mọi chuẩn XYZ tile (MapLibre, Leaflet, OpenLayers).'
    },
    {
      id: 'G10-M4', level: 10, diff: 'medium', type: 'query', orderMatters: true,
      title: '[WFS-Style Filter] Lọc BBox + category & cắt ST_AsGeoJSON 5 số thập phân',
      tags: ['WFS', 'ST_AsGeoJSON', 'Payload'],
      tables: ['facilities'],
      prompt: 'Xây truy vấn mô phỏng WFS filter lấy **bệnh viện & trường học** trong khung Quận 1–3–Bình Thạnh:\n- Nguồn: **`facilities`**.\n- Điều kiện lọc:\n  - `is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)`\n  - `geom && ST_MakeEnvelope(106.680, 10.770, 106.715, 10.805, 4326)`\n  - `category IN (\'hospital\', \'school\')`.\n- Cột cần trả về:\n  1. `fac_id`\n  2. `fac_name`\n  3. `category`\n  4. `geojson`: `ST_AsGeoJSON(geom, 5)` *(giới hạn 5 chữ số thập phân ≈ 1.1 m)*.\n- Sắp xếp: `fac_id ASC`.',
      edgeCases: 'Sau khi chạy thử, bạn có thể bấm sang tab **`Bản đồ`** để xem ngay các điểm từ cột `geojson` được vẽ trực tiếp lên Leaflet!',
      hints: ['ST_AsGeoJSON(geom, 5) AS geojson'],
      starter: 'SELECT fac_id, fac_name, category,\n  ST_AsGeoJSON(geom, 5) AS geojson\nFROM facilities\n',
      solution: `SELECT fac_id, fac_name, category,\n  ST_AsGeoJSON(geom, 5) AS geojson\nFROM facilities\nWHERE is_active = 1\n  AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n  AND geom && ST_MakeEnvelope(106.680, 10.770, 106.715, 10.805, 4326)\n  AND category IN ('hospital', 'school')\nORDER BY fac_id ASC;`,
      explanation: 'Tham số `maxdecimaldigits = 5` trong `ST_AsGeoJSON(geom, 5)` giữ sai số ~1.1m ở xích đạo nhưng tiết kiệm 35–45% dung lượng mạng so với mặc định 15 số lẻ!'
    },
    {
      id: 'G10-H1', level: 10, diff: 'hard', type: 'query', orderMatters: true,
      title: '[ST_AsMVTGeom] Cắt & quy chiếu tuyến đường vào lưới tile z=12 (3261, 1924)',
      tags: ['ST_AsMVTGeom', 'MVT', 'EPSG:3857'],
      tables: ['roads'],
      prompt: 'Chuẩn bị hình học Vector Tile cho lớp **`roads`** ở tile phía tây Q.1/Q.3/Q.5 **`(z=12, x=3261, y=1924)`**:\n- Tạo CTE `b` chứa `ST_TileEnvelope(12, 3261, 1924) AS env`.\n- Biến đổi **`roads.geom`** sang **`EPSG:3857`** rồi gọi **`ST_AsMVTGeom(ST_Transform(r.geom, 3857), b.env, 4096, 256, true) AS mvt_geom`**.\n- Chỉ giữ các tuyến có **`mvt_geom IS NOT NULL`** *(tuyến chạm khung tile + vùng buffer 256)*.\n- Cột cần trả về:\n  1. `road_id`\n  2. `road_name`\n  3. `geom_type`: `ST_GeometryType(mvt_geom)`\n  4. `srid_mvt`: `ST_SRID(mvt_geom)::int`\n- Sắp xếp: `road_id ASC`.',
      edgeCases: 'Quan sát cột `srid_mvt`: **`ST_AsMVTGeom`** luôn trả về SRID **`0`** vì tọa độ lúc này đã là **lưới pixel nguyên `0..4096`** bên trong tile, không còn là kinh/vĩ độ nữa!',
      hints: ['Dùng 2 CTE: b -> pre (tính mvt_geom) -> SELECT ... FROM pre WHERE mvt_geom IS NOT NULL'],
      starter: 'WITH b AS (\n  SELECT ST_TileEnvelope(12, 3261, 1924) AS env\n),\npre AS (\n  SELECT r.road_id, r.road_name,\n    ST_AsMVTGeom(ST_Transform(r.geom, 3857), b.env, 4096, 256, true) AS mvt_geom\n  FROM roads r, b\n)\n',
      solution: `WITH b AS (\n  SELECT ST_TileEnvelope(12, 3261, 1924) AS env\n),\npre AS (\n  SELECT r.road_id, r.road_name,\n    ST_AsMVTGeom(ST_Transform(r.geom, 3857), b.env, 4096, 256, true) AS mvt_geom\n  FROM roads r, b\n)\nSELECT road_id, road_name,\n  ST_GeometryType(mvt_geom) AS geom_type,\n  ST_SRID(mvt_geom)::int AS srid_mvt\nFROM pre\nWHERE mvt_geom IS NOT NULL\nORDER BY road_id ASC;`,
      explanation: 'Nếu quên `ST_Transform(..., 3857)` trước `ST_AsMVTGeom`, hệ tọa độ `4326` (độ) lệch hoàn toàn khỏi `ST_TileEnvelope` (mét) và tất cả kết quả đều bị cắt thành `NULL`!'
    },
    {
      id: 'G10-H2', level: 10, diff: 'hard', type: 'query', orderMatters: true,
      title: '[ST_AsMVT] Đóng gói Vector Tile nhị phân (.pbf) cho lớp facilities',
      tags: ['ST_AsMVT', 'Protobuf', 'MVT'],
      tables: ['facilities'],
      prompt: 'Đóng gói lớp **`facilities`** của tile **`(z=12, x=3261, y=1924)`** thành 1 gói nhị phân **Mapbox Vector Tile (`.pbf`)**:\n- Lọc nguồn `facilities`: `is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)`.\n- Tạo `mvt_rows` gồm đúng 4 cột theo thứ tự: `fac_id`, `fac_name`, `category`, `ST_AsMVTGeom(ST_Transform(geom, 3857), b.env, 4096, 256, true) AS geom`, và lọc **`WHERE geom IS NOT NULL`**.\n- Gọi **`ST_AsMVT(q, \'facilities\', 4096, \'geom\') AS tile`**.\n- Trả về đúng **1 dòng** gồm 3 cột:\n  1. `layer_name`: `\'facilities\'::text`\n  2. `is_nonempty`: `COALESCE(octet_length(tile), 0) > 0` (boolean)\n  3. `byte_size`: `COALESCE(octet_length(tile), 0)::int`.',
      edgeCases: 'Trả `octet_length(tile)` giúp kiểm chứng kích thước `.pbf` (thường chỉ vài trăm byte!). Trên HTTP server bạn gửi thẳng cột `tile` (`bytea`) với `Content-Type: application/vnd.mapbox-vector-tile`.',
      hints: ["SELECT ST_AsMVT(q, 'facilities', 4096, 'geom') AS tile FROM mvt_rows q WHERE q.geom IS NOT NULL"],
      starter: "WITH b AS (\n  SELECT ST_TileEnvelope(12, 3261, 1924) AS env\n),\nmvt_rows AS (\n  SELECT f.fac_id, f.fac_name, f.category,\n    ST_AsMVTGeom(ST_Transform(f.geom, 3857), b.env, 4096, 256, true) AS geom\n  FROM facilities f, b\n  WHERE f.is_active = 1 AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\n),\npacked AS (\n  \n)\n",
      solution: `WITH b AS (\n  SELECT ST_TileEnvelope(12, 3261, 1924) AS env\n),\nmvt_rows AS (\n  SELECT f.fac_id, f.fac_name, f.category,\n    ST_AsMVTGeom(ST_Transform(f.geom, 3857), b.env, 4096, 256, true) AS geom\n  FROM facilities f, b\n  WHERE f.is_active = 1 AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\n),\npacked AS (\n  SELECT ST_AsMVT(q, 'facilities', 4096, 'geom') AS tile\n  FROM mvt_rows q\n  WHERE q.geom IS NOT NULL\n)\nSELECT 'facilities'::text AS layer_name,\n  COALESCE(octet_length(tile), 0) > 0 AS is_nonempty,\n  COALESCE(octet_length(tile), 0)::int AS byte_size\nFROM packed;`,
      explanation: 'Tất cả 15 bước sinh tile có thể gói trọn trong 1 câu SQL PostgreSQL duy nhất — cực nhanh khi kết hợp CDN / Varnish cache!'
    },
    {
      id: 'G10-H3', level: 10, diff: 'hard', type: 'query', orderMatters: true,
      title: '[Property Whitelist] Xuất GeoJSON công khai ẩn cột geom trùng & tính area_km2',
      tags: ['Security', 'Whitelist', 'ST_AsGeoJSON'],
      tables: ['wards'],
      prompt: 'Rất nhiều dev viết `to_jsonb(w.*) - \'geom\'` nhưng dễ vô tình lộ cột nhạy cảm mới thêm sau này! Hãy dùng **whitelist tường minh** trên **`wards`**:\n- Điều kiện lọc: `ST_IsValid(geom)` *(loại bỏ polygon tự cắt `ward_id = 6`)*.\n- Dựng `props` (`jsonb_build_object`) chỉ gồm đúng 5 trường: `\'ward_id\'`, `\'ward_name\'`, `\'district\'`, `\'population\'`, và `\'area_km2\'` = `ROUND((ST_Area(geom::geography) / 1000000.0)::numeric, 2)`.\n- Cột cần trả về:\n  1. `ward_id`\n  2. `props` (`jsonb`)\n  3. `has_geom_in_props`: `(props ? \'geom\')` *(phải luôn là `false`!)*\n  4. `feature_json`: `jsonb_build_object(\'type\', \'Feature\', \'id\', ward_id, \'geometry\', ST_AsGeoJSON(geom, 5)::jsonb, \'properties\', props)`.\n- Sắp xếp: `ward_id ASC`.',
      edgeCases: 'Dùng **`ST_AsGeoJSON(geom, 5)::jsonb`** cắt 5 chữ số thập phân để payload gọn đẹp, và kiểm tra `props ? \'geom\'` luôn `false`.',
      hints: ['Dựng props trong CTE base rồi tham chiếu lại ở SELECT cuối'],
      starter: "WITH base AS (\n  SELECT ward_id, geom,\n    jsonb_build_object(\n      'ward_id', ward_id,\n      'ward_name', ward_name\n    ) AS props\n  FROM wards\n  WHERE ST_IsValid(geom)\n)\n",
      solution: `WITH base AS (\n  SELECT ward_id, geom,\n    jsonb_build_object(\n      'ward_id', ward_id,\n      'ward_name', ward_name,\n      'district', district,\n      'population', population,\n      'area_km2', ROUND((ST_Area(geom::geography) / 1000000.0)::numeric, 2)\n    ) AS props\n  FROM wards\n  WHERE ST_IsValid(geom)\n)\nSELECT ward_id, props,\n  (props ? 'geom') AS has_geom_in_props,\n  jsonb_build_object(\n    'type', 'Feature',\n    'id', ward_id,\n    'geometry', ST_AsGeoJSON(geom, 5)::jsonb,\n    'properties', props\n  ) AS feature_json\nFROM base\nORDER BY ward_id ASC;`,
      explanation: 'Whitelist cột tường minh là tiêu chuẩn bảo mật API bắt buộc (OWASP API3: Excessive Data Exposure).'
    },
    {
      id: 'G10-C1', level: 10, diff: 'combo', type: 'state', noOuterTx: true,
      title: '[API Function] Tạo hàm ph_fn_geojson_bbox trả FeatureCollection an toàn',
      tags: ['FUNCTION', 'FeatureCollection', 'BBox'],
      tables: ['facilities'],
      prompt: 'Tạo SQL function **`ph_fn_geojson_bbox(xmin FLOAT, ymin FLOAT, xmax FLOAT, ymax FLOAT, cat TEXT DEFAULT NULL)`** trả về **`jsonb`** (`FeatureCollection`):\n- Đánh dấu `LANGUAGE sql STABLE`.\n- Lọc bảng **`facilities`**:\n  - `f.is_active = 1 AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)`\n  - `f.geom && ST_MakeEnvelope(xmin, ymin, xmax, ymax, 4326)`\n  - `(cat IS NULL OR f.category = cat)`.\n- Trả về `jsonb_build_object(\'type\', \'FeatureCollection\', \'features\', COALESCE(jsonb_agg(... ORDER BY f.fac_id ASC), \'[]\'::jsonb))`.\n- Mỗi Feature gồm: `\'type\' = \'Feature\'`, `\'id\' = f.fac_id`, `\'geometry\' = ST_AsGeoJSON(f.geom, 5)::jsonb`, `\'properties\' = jsonb_build_object(\'name\', f.fac_name, \'category\', f.category)`.',
      edgeCases: 'Bài chấm sẽ gọi hàm 2 lần: với `cat = \'hospital\'` (có dữ liệu) **và** với `cat = \'airport\'` (phải trả `features: []` hợp lệ, không `NULL`!).',
      hints: ['Dùng COALESCE(jsonb_agg(... ORDER BY f.fac_id ASC), \'[]\'::jsonb)'],
      cleanupSql: 'DROP FUNCTION IF EXISTS ph_fn_geojson_bbox(FLOAT, FLOAT, FLOAT, FLOAT, TEXT);',
      verifySql: "SELECT 'hospital' AS q, ph_fn_geojson_bbox(106.680, 10.770, 106.715, 10.805, 'hospital') AS fc UNION ALL SELECT 'airport', ph_fn_geojson_bbox(106.680, 10.770, 106.715, 10.805, 'airport') ORDER BY q;",
      starter: 'CREATE OR REPLACE FUNCTION ph_fn_geojson_bbox(\n  xmin FLOAT, ymin FLOAT, xmax FLOAT, ymax FLOAT, cat TEXT DEFAULT NULL\n)\nRETURNS jsonb\nLANGUAGE sql STABLE AS $$\n  \n$$;\n',
      solution: `CREATE OR REPLACE FUNCTION ph_fn_geojson_bbox(\n  xmin FLOAT, ymin FLOAT, xmax FLOAT, ymax FLOAT, cat TEXT DEFAULT NULL\n)\nRETURNS jsonb\nLANGUAGE sql STABLE AS $$\n  SELECT jsonb_build_object(\n    'type', 'FeatureCollection',\n    'features', COALESCE(jsonb_agg(\n      jsonb_build_object(\n        'type', 'Feature',\n        'id', f.fac_id,\n        'geometry', ST_AsGeoJSON(f.geom, 5)::jsonb,\n        'properties', jsonb_build_object('name', f.fac_name, 'category', f.category)\n      ) ORDER BY f.fac_id ASC\n    ), '[]'::jsonb)\n  )\n  FROM facilities f\n  WHERE f.is_active = 1\n    AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\n    AND f.geom && ST_MakeEnvelope(xmin, ymin, xmax, ymax, 4326)\n    AND (cat IS NULL OR f.category = cat);\n$$;`,
      explanation: 'Gói sẵn logic WebGIS API vào PostgreSQL `STABLE` function giúp backend Python/Node cực gọn, tái sử dụng được ở nhiều dịch vụ.'
    },
    {
      id: 'G10-C2', level: 10, diff: 'combo', type: 'query', orderMatters: true,
      title: '[Payload Sizing] So sánh kích thước GeoJSON giữa 3 lớp (wards, roads, facilities)',
      tags: ['UNION ALL', 'octet_length', 'Performance'],
      tables: ['wards', 'roads', 'facilities'],
      prompt: 'Trước khi quyết định lớp nào dùng GeoJSON, lớp nào chuyển sang MVT, hãy đo tổng **dung lượng UTF-8 (byte)** của `ST_AsGeoJSON(geom, 5)` cho từng lớp bằng `UNION ALL`:\n- `\'wards\'`: lọc `ST_IsValid(geom)`.\n- `\'roads\'`: toàn bộ dòng.\n- `\'facilities\'`: lọc `is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)`.\n- Cột cần trả về:\n  1. `layer_name`: `\'wards\' | \'roads\' | \'facilities\'`\n  2. `feature_cnt`: `COUNT(*)::int`\n  3. `geojson_bytes`: `SUM(octet_length(ST_AsGeoJSON(geom, 5)))::int`\n  4. `avg_bytes`: `ROUND((SUM(octet_length(ST_AsGeoJSON(geom, 5)))::numeric / NULLIF(COUNT(*), 0)), 1)`.\n- Sắp xếp: `geojson_bytes DESC, layer_name ASC`.',
      edgeCases: 'Trên dữ liệu thực (bản đồ ranh giới cả nước), `Polygon` có hàng nghìn đỉnh khiến `avg_bytes` gấp chục lần `Point` — đó là lúc bắt buộc chuyển sang **MVT Vector Tiles**!',
      hints: ['Dùng CTE all_layers gom (layer_name, geom) bằng UNION ALL rồi GROUP BY layer_name'],
      starter: "WITH all_layers AS (\n  SELECT 'wards'::text AS layer_name, geom FROM wards WHERE ST_IsValid(geom)\n  UNION ALL\n  \n)\n",
      solution: `WITH all_layers AS (\n  SELECT 'wards'::text AS layer_name, geom FROM wards WHERE ST_IsValid(geom)\n  UNION ALL\n  SELECT 'roads'::text, geom FROM roads\n  UNION ALL\n  SELECT 'facilities'::text, geom FROM facilities WHERE is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n)\nSELECT layer_name,\n  COUNT(*)::int AS feature_cnt,\n  SUM(octet_length(ST_AsGeoJSON(geom, 5)))::int AS geojson_bytes,\n  ROUND((SUM(octet_length(ST_AsGeoJSON(geom, 5)))::numeric / NULLIF(COUNT(*), 0)), 1) AS avg_bytes\nFROM all_layers\nGROUP BY layer_name\nORDER BY geojson_bytes DESC, layer_name ASC;`,
      explanation: 'Luôn đo kích thước payload thật trước khi thiết kế caching hay chuyển kiến trúc sang Vector Tiles.'
    },
    {
      id: 'G10-R1', level: 10, diff: 'real', type: 'query', orderMatters: true,
      title: '[Thực tế] API tìm tiện ích trong bán kính 1.5 km kèm khoảng cách & GeoJSON (Excel L10)',
      tags: ['ST_DWithin', 'geography', 'GeoJSON'],
      tables: ['facilities'],
      prompt: '[Bài thực tế theo PostGIS Excel Level 10] Xây endpoint `/api/nearby?lon=106.6980&lat=10.7725&radius_m=1500` tìm tiện ích gần Chợ Bến Thành:\n- Nguồn: **`facilities`**.\n- Điều kiện lọc: `is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)` **và** `ST_DWithin(geom::geography, ST_SetSRID(ST_MakePoint(106.6980, 10.7725), 4326)::geography, 1500)`.\n- Cột cần trả về:\n  1. `fac_id`\n  2. `fac_name`\n  3. `category`\n  4. `dist_m`: `ROUND(ST_Distance(geom::geography, center_geog)::numeric, 1)`\n  5. `feature_json`: `jsonb_build_object(\'type\', \'Feature\', \'id\', fac_id, \'geometry\', ST_AsGeoJSON(geom, 5)::jsonb, \'properties\', jsonb_build_object(\'name\', fac_name, \'category\', category, \'dist_m\', dist_m))` *(dùng `dist_m` đã làm tròn 1 chữ số)*.\n- Sắp xếp: `dist_m ASC, fac_id ASC`.',
      edgeCases: 'Dùng **`::geography`** để bán kính **`1500`** chính xác theo **mét** thay vì độ!',
      hints: ['Dùng 2 CTE: ref (tâm geography) -> hits (lọc ST_DWithin + tính dist_m làm tròn 1 số)'],
      starter: 'WITH ref AS (\n  SELECT ST_SetSRID(ST_MakePoint(106.6980, 10.7725), 4326)::geography AS pt\n),\nhits AS (\n  SELECT f.fac_id, f.fac_name, f.category, f.geom,\n    ROUND(ST_Distance(f.geom::geography, r.pt)::numeric, 1) AS dist_m\n  FROM facilities f, ref r\n  \n)\n',
      solution: `WITH ref AS (\n  SELECT ST_SetSRID(ST_MakePoint(106.6980, 10.7725), 4326)::geography AS pt\n),\nhits AS (\n  SELECT f.fac_id, f.fac_name, f.category, f.geom,\n    ROUND(ST_Distance(f.geom::geography, r.pt)::numeric, 1) AS dist_m\n  FROM facilities f, ref r\n  WHERE f.is_active = 1\n    AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\n    AND ST_DWithin(f.geom::geography, r.pt, 1500)\n)\nSELECT fac_id, fac_name, category, dist_m,\n  jsonb_build_object(\n    'type', 'Feature',\n    'id', fac_id,\n    'geometry', ST_AsGeoJSON(geom, 5)::jsonb,\n    'properties', jsonb_build_object('name', fac_name, 'category', category, 'dist_m', dist_m)\n  ) AS feature_json\nFROM hits\nORDER BY dist_m ASC, fac_id ASC;`,
      explanation: 'Mẫu API tìm quanh đây (grab/shopee/bệnh viện gần nhất) vừa trả dữ liệu bảng cho danh sách vừa trả sẵn GeoJSON để ghim lên bản đồ.'
    },
    {
      id: 'G10-R2', level: 10, diff: 'real', type: 'query', orderMatters: true,
      title: '[Thực tế] Multi-Layer MVT Tile (wards + facilities) tại z=12 (3262, 1924) (Excel L10)',
      tags: ['ST_AsMVT', 'Multi-layer', 'bytea'],
      tables: ['wards', 'facilities'],
      prompt: '[Bài thực tế theo PostGIS Excel Level 10] Chuẩn MapLibre/Tegola thường **nối nhiều lớp MVT vào 1 file `.pbf` duy nhất** bằng toán tử **`||` nối `bytea`** để giảm số HTTP request!\n- Dùng hộp bao **`ST_TileEnvelope(12, 3262, 1924)`**, `extent = 4096`, `buffer = 256`, `clip = true`.\n- Lớp 1 (`\'wards\'`): từ `wards` lọc `ST_IsValid(geom)`, thuộc tính `ward_id, ward_name, geom` (`WHERE geom IS NOT NULL`).\n- Lớp 2 (`\'facilities\'`): từ `facilities` lọc `is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)`, thuộc tính `fac_id, fac_name, category, geom` (`WHERE geom IS NOT NULL`).\n- Ghép: `COALESCE(w.tile, \'\'::bytea) || COALESCE(f.tile, \'\'::bytea)`.\n- Trả về đúng **1 dòng** gồm 3 cột:\n  1. `wards_bytes`: `COALESCE(octet_length(w.tile), 0)::int`\n  2. `fac_bytes`: `COALESCE(octet_length(f.tile), 0)::int`\n  3. `combined_bytes`: `octet_length(COALESCE(w.tile, \'\'::bytea) || COALESCE(f.tile, \'\'::bytea))::int`.',
      edgeCases: 'Đặc tính tuyệt vời của định dạng Protobuf MVT: **`wards_bytes + fac_bytes = combined_bytes`** chính xác từng byte khi nối bằng `||`!',
      hints: ['Dùng 2 CTE mvt_w và mvt_f gọi ST_AsMVT riêng rồi CROSS JOIN nối w.tile || f.tile'],
      starter: "WITH b AS (\n  SELECT ST_TileEnvelope(12, 3262, 1924) AS env\n),\nw_rows AS (\n  SELECT w.ward_id, w.ward_name,\n    ST_AsMVTGeom(ST_Transform(w.geom, 3857), b.env, 4096, 256, true) AS geom\n  FROM wards w, b WHERE ST_IsValid(w.geom)\n),\nmvt_w AS (\n  SELECT ST_AsMVT(q, 'wards', 4096, 'geom') AS tile FROM w_rows q WHERE q.geom IS NOT NULL\n)\n",
      solution: `WITH b AS (\n  SELECT ST_TileEnvelope(12, 3262, 1924) AS env\n),\nw_rows AS (\n  SELECT w.ward_id, w.ward_name,\n    ST_AsMVTGeom(ST_Transform(w.geom, 3857), b.env, 4096, 256, true) AS geom\n  FROM wards w, b\n  WHERE ST_IsValid(w.geom)\n),\nf_rows AS (\n  SELECT f.fac_id, f.fac_name, f.category,\n    ST_AsMVTGeom(ST_Transform(f.geom, 3857), b.env, 4096, 256, true) AS geom\n  FROM facilities f, b\n  WHERE f.is_active = 1 AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\n),\nmvt_w AS (\n  SELECT ST_AsMVT(q, 'wards', 4096, 'geom') AS tile FROM w_rows q WHERE q.geom IS NOT NULL\n),\nmvt_f AS (\n  SELECT ST_AsMVT(q, 'facilities', 4096, 'geom') AS tile FROM f_rows q WHERE q.geom IS NOT NULL\n)\nSELECT COALESCE(octet_length(w.tile), 0)::int AS wards_bytes,\n  COALESCE(octet_length(f.tile), 0)::int AS fac_bytes,\n  octet_length(COALESCE(w.tile, ''::bytea) || COALESCE(f.tile, ''::bytea))::int AS combined_bytes\nFROM mvt_w w, mvt_f f;`,
      explanation: 'Với 1 endpoint `/tiles/{z}/{x}/{y}.pbf`, MapLibre có thể vẽ cả ranh giới phường lẫn điểm tiện ích chỉ trong 1 lần gọi mạng duy nhất!'
    },

    /* ================= LEVEL 11: GEOSPATIAL ETL, DE & PRODUCTION (15 bài) ================= */
    {
      id: 'G11-E1', level: 11, diff: 'easy', type: 'query', orderMatters: true,
      title: '[Incremental Extract] Đọc batch mới từ raw_poi_dirty theo gis_watermark',
      tags: ['Watermark', 'Incremental', 'ETL'],
      tables: ['raw_poi_dirty', 'gis_watermark'],
      prompt: 'Bước Extract của pipeline incremental chỉ đọc các bản ghi mới hơn mốc **`poi_inc`** trong bảng **`gis_watermark`** (`\'2026-02-01 00:00:00+00\'`):\n- Nguồn: **`raw_poi_dirty`**.\n- Điều kiện lọc: `ingested_at > (SELECT last_ts FROM gis_watermark WHERE job_name = \'poi_inc\')`.\n- Cột cần trả về: `raw_id`, `poi_name`, `category`, `raw_wkt`, `src_srid`, `ingested_at`.\n- Sắp xếp: `raw_id ASC`.',
      edgeCases: 'Kết quả phải lấy đúng **5 dòng** (`raw_id = 4, 5, 6, 7, 8`), bỏ qua `1, 2, 3` đã nạp trước tháng 2.',
      hints: ["WHERE ingested_at > (SELECT last_ts FROM gis_watermark WHERE job_name = 'poi_inc')"],
      starter: 'SELECT raw_id, poi_name, category, raw_wkt, src_srid, ingested_at\nFROM raw_poi_dirty\n',
      solution: `SELECT raw_id, poi_name, category, raw_wkt, src_srid, ingested_at\nFROM raw_poi_dirty\nWHERE ingested_at > (SELECT last_ts FROM gis_watermark WHERE job_name = 'poi_inc')\nORDER BY raw_id ASC;`,
      explanation: 'Dùng toán tử `>` với mốc `last_ts` đã lưu giúp không quét lại dữ liệu lịch sử (hoặc kết hợp Lookback Window nếu nguồn có late-arriving data).'
    },
    {
      id: 'G11-E2', level: 11, diff: 'easy', type: 'query', orderMatters: true,
      title: '[Quarantine Gate] Phân loại raw_poi_dirty thành PASS vs QUARANTINE kèm lý do',
      tags: ['Quarantine', 'Data Quality', 'CASE WHEN'],
      tables: ['raw_poi_dirty'],
      prompt: 'Trước khi nạp vào tầng `CORE`, kiểm duyệt từng dòng trong **`raw_poi_dirty`** theo **đúng thứ tự ưu tiên** dưới đây:\n1. `raw_wkt IS NULL` → `\'QUARANTINE\'`, `\'NULL_WKT\'`\n2. `raw_wkt = \'POINT EMPTY\'` → `\'QUARANTINE\'`, `\'EMPTY_GEOM\'`\n3. `raw_wkt NOT LIKE \'POINT(%\'` → `\'QUARANTINE\'`, `\'NON_POINT\'`\n4. `src_srid IS NULL` → `\'QUARANTINE\'`, `\'MISSING_SRID\'`\n5. Tọa độ đảo trục (sau khi parse `ST_GeomFromText(raw_wkt, src_srid)` có `ST_X BETWEEN 8 AND 24 AND ST_Y BETWEEN 102 AND 110`) → `\'QUARANTINE\'`, `\'SWAPPED_LATLON\'`\n6. Còn lại → `\'PASS\'`, `\'OK\'`.\n- Cột cần trả về: `raw_id`, `poi_name`, `dq_status`, `dq_reason`.\n- Sắp xếp: `raw_id ASC`.',
      edgeCases: 'Phải kiểm `NULL`, `EMPTY`, `NON_POINT`, `MISSING_SRID` **bên trên** nhánh gọi `ST_GeomFromText(raw_wkt, src_srid)` để tránh lỗi parse hoặc truyền `NULL` SRID!',
      hints: ['Dùng CTE phân loại dq_reason trước, sau đó suy ra dq_status = CASE WHEN dq_reason = \'OK\' THEN \'PASS\' ELSE \'QUARANTINE\' END'],
      starter: "WITH r AS (\n  SELECT raw_id, poi_name,\n    CASE\n      WHEN raw_wkt IS NULL THEN 'NULL_WKT'\n      WHEN raw_wkt = 'POINT EMPTY' THEN 'EMPTY_GEOM'\n      \n    END AS dq_reason\n  FROM raw_poi_dirty\n)\n",
      solution: `WITH r AS (\n  SELECT raw_id, poi_name,\n    CASE\n      WHEN raw_wkt IS NULL THEN 'NULL_WKT'\n      WHEN raw_wkt = 'POINT EMPTY' THEN 'EMPTY_GEOM'\n      WHEN raw_wkt NOT LIKE 'POINT(%' THEN 'NON_POINT'\n      WHEN src_srid IS NULL THEN 'MISSING_SRID'\n      WHEN ST_X(ST_GeomFromText(raw_wkt, src_srid)) BETWEEN 8 AND 24\n       AND ST_Y(ST_GeomFromText(raw_wkt, src_srid)) BETWEEN 102 AND 110 THEN 'SWAPPED_LATLON'\n      ELSE 'OK'\n    END AS dq_reason\n  FROM raw_poi_dirty\n)\nSELECT raw_id, poi_name,\n  CASE WHEN dq_reason = 'OK' THEN 'PASS' ELSE 'QUARANTINE' END AS dq_status,\n  dq_reason\nFROM r\nORDER BY raw_id ASC;`,
      explanation: 'Tách riêng bảng Quarantine giúp pipeline không bị sập cả batch chỉ vì 1 dòng bẩn từ đối tác!'
    },
    {
      id: 'G11-E3', level: 11, diff: 'easy', type: 'state', noOuterTx: true,
      title: '[Idempotent Insert] Nạp không trùng bằng ON CONFLICT (fac_id) DO NOTHING',
      tags: ['ON CONFLICT', 'DO NOTHING', 'Idempotency'],
      tables: [],
      prompt: 'Bảng tạm **`ph_fac_stg(fac_id INT PRIMARY KEY, fac_name TEXT, geom geometry(Point, 4326))`** đã chứa sẵn `fac_id = 1` và `fac_id = 2`.\n- Hãy nạp batch gồm **3 dòng** sau bằng **`INSERT ... ON CONFLICT (fac_id) DO NOTHING`** (không báo lỗi khi trùng `fac_id = 2`):\n  - `(2, \'BV Gia Định Duplicate\', ST_SetSRID(ST_MakePoint(106.7105, 10.8005), 4326))` *(trùng PK → bỏ qua!)*\n  - `(101, \'Ga Metro Bến Thành\', ST_SetSRID(ST_MakePoint(106.6975, 10.7720), 4326))`\n  - `(102, \'Ga Metro Nhà Hát TP\', ST_SetSRID(ST_MakePoint(106.7030, 10.7765), 4326))`',
      edgeCases: 'Chạy đi chạy lại câu `INSERT` này 100 lần bảng vẫn giữ nguyên đúng **4 dòng** (`1, 2, 101, 102`) và giữ nguyên tên gốc của `fac_id = 2`!',
      hints: ['ON CONFLICT (fac_id) DO NOTHING;'],
      setupSql: "CREATE TEMP TABLE ph_fac_stg (fac_id INT PRIMARY KEY, fac_name TEXT, geom geometry(Point, 4326)); INSERT INTO ph_fac_stg SELECT fac_id, fac_name, geom FROM facilities WHERE fac_id IN (1, 2);",
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.ph_fac_stg;',
      verifySql: 'SELECT fac_id, fac_name, ST_AsText(geom) AS wkt FROM ph_fac_stg ORDER BY fac_id ASC;',
      starter: "INSERT INTO ph_fac_stg (fac_id, fac_name, geom) VALUES\n  (2, 'BV Gia Định Duplicate', ST_SetSRID(ST_MakePoint(106.7105, 10.8005), 4326)),\n  (101, 'Ga Metro Bến Thành', ST_SetSRID(ST_MakePoint(106.6975, 10.7720), 4326)),\n  (102, 'Ga Metro Nhà Hát TP', ST_SetSRID(ST_MakePoint(106.7030, 10.7765), 4326))\n",
      solution: `INSERT INTO ph_fac_stg (fac_id, fac_name, geom) VALUES\n  (2, 'BV Gia Định Duplicate', ST_SetSRID(ST_MakePoint(106.7105, 10.8005), 4326)),\n  (101, 'Ga Metro Bến Thành', ST_SetSRID(ST_MakePoint(106.6975, 10.7720), 4326)),\n  (102, 'Ga Metro Nhà Hát TP', ST_SetSRID(ST_MakePoint(106.7030, 10.7765), 4326))\nON CONFLICT (fac_id) DO NOTHING;`,
      explanation: 'Dạng idempotent cơ bản nhất cho dữ liệu append-only (như GPS ping, event log): trùng khóa thì bỏ qua an toàn.'
    },
    {
      id: 'G11-E4', level: 11, diff: 'easy', type: 'query', orderMatters: true,
      title: '[Production Audit] Kiểm kê SRID & GiST Index của mọi lớp không gian public',
      tags: ['Audit', 'geometry_columns', 'pg_indexes'],
      tables: ['wards', 'roads', 'facilities'],
      prompt: 'Trước khi Go-Live, truy vấn **`geometry_columns`** (`f_table_schema = \'public\'`) kiểm tra nhanh lớp nào đã đủ cả **`srid > 0`** lẫn **`GiST Index`** trong **`pg_indexes`**:\n- Cột cần trả về:\n  1. `table_name`: `g.f_table_name`\n  2. `geom_col`: `g.f_geometry_column`\n  3. `srid`: `g.srid`\n  4. `has_gist`: boolean — `EXISTS (SELECT 1 FROM pg_indexes i WHERE i.schemaname = \'public\' AND i.tablename = g.f_table_name AND i.indexdef ILIKE \'%USING gist%\')`\n  5. `prod_ready`: `(g.srid > 0 AND has_gist)` (boolean).\n- Sắp xếp: `table_name ASC`.',
      edgeCases: 'Kết quả chỉ ngay **`delivery_pings`** đang bị **`has_gist = false, prod_ready = false`**! Chú ý `raw_poi_dirty` không xuất hiện vì chỉ lưu `raw_wkt TEXT`.',
      hints: ['Dùng CTE info tính has_gist trước rồi suy ra prod_ready'],
      starter: "WITH info AS (\n  SELECT g.f_table_name AS table_name, g.f_geometry_column AS geom_col, g.srid,\n    EXISTS (\n      SELECT 1 FROM pg_indexes i\n      WHERE i.schemaname = 'public' AND i.tablename = g.f_table_name AND i.indexdef ILIKE '%USING gist%'\n    ) AS has_gist\n  FROM geometry_columns g\n  WHERE g.f_table_schema = 'public'\n)\n",
      solution: `WITH info AS (\n  SELECT g.f_table_name AS table_name, g.f_geometry_column AS geom_col, g.srid,\n    EXISTS (\n      SELECT 1 FROM pg_indexes i\n      WHERE i.schemaname = 'public' AND i.tablename = g.f_table_name AND i.indexdef ILIKE '%USING gist%'\n    ) AS has_gist\n  FROM geometry_columns g\n  WHERE g.f_table_schema = 'public'\n)\nSELECT table_name, geom_col, srid, has_gist, (srid > 0 AND has_gist) AS prod_ready\nFROM info\nORDER BY table_name ASC;`,
      explanation: 'Bạn có thể gắn query này thành 1 step tự động trong CI/CD hoặc Airflow để chặn deploy bảng không gian thiếu Spatial Index.'
    },
    {
      id: 'G11-M1', level: 11, diff: 'medium', type: 'state', noOuterTx: true,
      title: '[Upsert + IS DISTINCT FROM] Tránh MVCC Bloat khi tọa độ không thay đổi',
      tags: ['UPSERT', 'IS DISTINCT FROM', 'MVCC'],
      tables: [],
      prompt: 'Bảng tạm **`ph_poi_upsert(poi_id INT PRIMARY KEY, poi_name TEXT, version INT, geom geometry(Point, 4326))`** hiện có:\n- `(1, \'Shop A\', 1, POINT(106.700 10.775))`\n- `(2, \'Shop B\', 1, POINT(106.705 10.780))`\n- Hãy **`INSERT ... ON CONFLICT (poi_id) DO UPDATE`** batch 3 dòng dưới đây sao cho **`version` CHỈ tăng `+1` khi `poi_name` hoặc `geom` thực sự khác** (`IS DISTINCT FROM`):\n  - `(1, \'Shop A\', 1, POINT(106.700 10.775))` *(y hệt → giữ `version = 1`!)*\n  - `(2, \'Shop B\', 1, POINT(106.706 10.781))` *(đổi tọa độ → cập nhật & `version = 2`!)*\n  - `(3, \'Shop C\', 1, POINT(106.710 10.785))` *(mới → chèn với `version = 1`!)*.',
      edgeCases: 'Thiếu mệnh đề `WHERE ... IS DISTINCT FROM ...` sẽ khiến PostgreSQL cập nhật lại cả dòng `id = 1`, sinh dead tuple, làm phình bảng & tăng `version` sai thành `2`!',
      hints: ['WHERE ph_poi_upsert.poi_name IS DISTINCT FROM EXCLUDED.poi_name OR ph_poi_upsert.geom IS DISTINCT FROM EXCLUDED.geom'],
      setupSql: "CREATE TEMP TABLE ph_poi_upsert (poi_id INT PRIMARY KEY, poi_name TEXT, version INT, geom geometry(Point, 4326)); INSERT INTO ph_poi_upsert VALUES (1, 'Shop A', 1, ST_SetSRID(ST_MakePoint(106.700, 10.775), 4326)), (2, 'Shop B', 1, ST_SetSRID(ST_MakePoint(106.705, 10.780), 4326));",
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.ph_poi_upsert;',
      verifySql: 'SELECT poi_id, poi_name, version, ST_AsText(geom) AS wkt FROM ph_poi_upsert ORDER BY poi_id ASC;',
      starter: "INSERT INTO ph_poi_upsert (poi_id, poi_name, version, geom) VALUES\n  (1, 'Shop A', 1, ST_SetSRID(ST_MakePoint(106.700, 10.775), 4326)),\n  (2, 'Shop B', 1, ST_SetSRID(ST_MakePoint(106.706, 10.781), 4326)),\n  (3, 'Shop C', 1, ST_SetSRID(ST_MakePoint(106.710, 10.785), 4326))\nON CONFLICT (poi_id) DO UPDATE SET\n  poi_name = EXCLUDED.poi_name,\n  geom = EXCLUDED.geom,\n  version = ph_poi_upsert.version + 1\n",
      solution: `INSERT INTO ph_poi_upsert (poi_id, poi_name, version, geom) VALUES\n  (1, 'Shop A', 1, ST_SetSRID(ST_MakePoint(106.700, 10.775), 4326)),\n  (2, 'Shop B', 1, ST_SetSRID(ST_MakePoint(106.706, 10.781), 4326)),\n  (3, 'Shop C', 1, ST_SetSRID(ST_MakePoint(106.710, 10.785), 4326))\nON CONFLICT (poi_id) DO UPDATE SET\n  poi_name = EXCLUDED.poi_name,\n  geom = EXCLUDED.geom,\n  version = ph_poi_upsert.version + 1\nWHERE ph_poi_upsert.poi_name IS DISTINCT FROM EXCLUDED.poi_name\n   OR ph_poi_upsert.geom IS DISTINCT FROM EXCLUDED.geom;`,
      explanation: 'Với bảng hàng triệu đối tượng GIS (thửa đất, cột điện), `IS DISTINCT FROM` ngăn việc viết lại dead tuple và giảm cực mạnh tải WAL/replication!'
    },
    {
      id: 'G11-M2', level: 11, diff: 'medium', type: 'state', noOuterTx: true,
      title: '[MERGE INTO] Đồng bộ Spatial CDC (I / U / D) trong 1 câu lệnh (PG15+)',
      tags: ['MERGE', 'CDC', 'PostGIS'],
      tables: [],
      prompt: 'Bảng đích **`ph_tgt_poi`** có `poi_id = 1, 2, 3`. Bảng sự kiện **`ph_cdc_poi`** chứa 3 thay đổi:\n- `poi_id = 1, op = \'U\'` (đổi tên thành `\'POI 1 Mới\'` & đổi tọa độ)\n- `poi_id = 2, op = \'D\'` (xóa)\n- `poi_id = 4, op = \'I\'` (chèn mới `\'POI 4\'`).\n- Dùng **1 câu `MERGE INTO ph_tgt_poi t USING ph_cdc_poi s ON t.poi_id = s.poi_id`** để xử lý cả 3 nhánh `DELETE` / `UPDATE` / `INSERT`!',
      edgeCases: 'Nhánh `WHEN NOT MATCHED AND s.op = \'I\'` tránh lỗi vô tình `INSERT` nhầm 1 bản ghi `op = \'D\'` chưa từng tồn tại ở đích!',
      hints: ["WHEN MATCHED AND s.op = 'D' THEN DELETE", "WHEN MATCHED AND s.op = 'U' THEN UPDATE SET poi_name = s.poi_name, geom = s.geom"],
      setupSql: "CREATE TEMP TABLE ph_tgt_poi (poi_id INT PRIMARY KEY, poi_name TEXT, geom geometry(Point, 4326)); INSERT INTO ph_tgt_poi VALUES (1, 'POI 1 Cũ', ST_SetSRID(ST_MakePoint(106.700, 10.770), 4326)), (2, 'POI 2', ST_SetSRID(ST_MakePoint(106.701, 10.771), 4326)), (3, 'POI 3', ST_SetSRID(ST_MakePoint(106.702, 10.772), 4326)); CREATE TEMP TABLE ph_cdc_poi (poi_id INT PRIMARY KEY, op TEXT, poi_name TEXT, geom geometry(Point, 4326)); INSERT INTO ph_cdc_poi VALUES (1, 'U', 'POI 1 Mới', ST_SetSRID(ST_MakePoint(106.705, 10.775), 4326)), (2, 'D', NULL, NULL), (4, 'I', 'POI 4', ST_SetSRID(ST_MakePoint(106.710, 10.780), 4326));",
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.ph_cdc_poi, pg_temp.ph_tgt_poi;',
      verifySql: 'SELECT poi_id, poi_name, ST_AsText(geom) AS wkt FROM ph_tgt_poi ORDER BY poi_id ASC;',
      starter: 'MERGE INTO ph_tgt_poi t\nUSING ph_cdc_poi s ON t.poi_id = s.poi_id\n',
      solution: `MERGE INTO ph_tgt_poi t\nUSING ph_cdc_poi s ON t.poi_id = s.poi_id\nWHEN MATCHED AND s.op = 'D' THEN DELETE\nWHEN MATCHED AND s.op = 'U' THEN UPDATE SET poi_name = s.poi_name, geom = s.geom\nWHEN NOT MATCHED AND s.op = 'I' THEN INSERT (poi_id, poi_name, geom) VALUES (s.poi_id, s.poi_name, s.geom);`,
      explanation: 'Từ PostgreSQL 15+, `MERGE` giúp đồng bộ CDC (`I/U/D`) trực quan, nguyên tử và gọn hơn nhiều so với 3 câu DML tách rời.'
    },
    {
      id: 'G11-M3', level: 11, diff: 'medium', type: 'state', noOuterTx: true,
      title: '[Delete-Insert Slice] Tải lại an toàn 1 ngày GPS trong Transaction',
      tags: ['Delete-Insert', 'Transaction', 'Idempotency'],
      tables: [],
      prompt: 'Bảng **`ph_gps_slice`** đang có dữ liệu cũ ngày `2026-03-01` (`ping_id = 1, 2`) và ngày `2026-03-02` (`ping_id = 3`). Bảng **`ph_gps_new`** chứa toàn bộ dữ liệu đúng của riêng ngày `2026-03-01` (`ping_id = 1` đã sửa tọa độ, `ping_id = 4` mới — không còn `ping_id = 2`!).\n- Trong **`BEGIN ... COMMIT`**, thực hiện **Delete-Insert Slice** cho đúng ngày UTC `[2026-03-01 00:00+00, 2026-03-02 00:00+00)`:\n  1. `DELETE` các dòng thuộc khoảng nửa mở đó khỏi `ph_gps_slice`.\n  2. `INSERT` toàn bộ dòng từ `ph_gps_new` vào `ph_gps_slice`.\n- Phải giữ nguyên vẹn `ping_id = 3` (ngày `2026-03-02`)!',
      edgeCases: 'Nếu `INSERT` lỗi giữa chừng (sai schema/constraint), `Transaction` sẽ tự rollback lại `DELETE` nên người dùng bản đồ không bao giờ thấy mất trắng dữ liệu ngày `2026-03-01`!',
      hints: ["DELETE FROM ph_gps_slice WHERE recorded_at >= TIMESTAMPTZ '2026-03-01 00:00:00+00' AND recorded_at < TIMESTAMPTZ '2026-03-02 00:00:00+00';"],
      setupSql: "CREATE TEMP TABLE ph_gps_slice (ping_id INT PRIMARY KEY, recorded_at TIMESTAMPTZ NOT NULL, geom geometry(Point, 4326) NOT NULL); INSERT INTO ph_gps_slice VALUES (1, '2026-03-01 08:00:00+00', ST_SetSRID(ST_MakePoint(106.700, 10.770), 4326)), (2, '2026-03-01 10:00:00+00', ST_SetSRID(ST_MakePoint(106.701, 10.771), 4326)), (3, '2026-03-02 09:00:00+00', ST_SetSRID(ST_MakePoint(106.702, 10.772), 4326)); CREATE TEMP TABLE ph_gps_new (ping_id INT PRIMARY KEY, recorded_at TIMESTAMPTZ NOT NULL, geom geometry(Point, 4326) NOT NULL); INSERT INTO ph_gps_new VALUES (1, '2026-03-01 08:00:00+00', ST_SetSRID(ST_MakePoint(106.709, 10.779), 4326)), (4, '2026-03-01 15:00:00+00', ST_SetSRID(ST_MakePoint(106.715, 10.785), 4326));",
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.ph_gps_new, pg_temp.ph_gps_slice;',
      verifySql: 'SELECT ping_id, recorded_at, ST_AsText(geom) AS wkt FROM ph_gps_slice ORDER BY ping_id ASC;',
      starter: 'BEGIN;\n  \nCOMMIT;\n',
      solution: `BEGIN;\n  DELETE FROM ph_gps_slice\n  WHERE recorded_at >= TIMESTAMPTZ '2026-03-01 00:00:00+00'\n    AND recorded_at < TIMESTAMPTZ '2026-03-02 00:00:00+00';\n\n  INSERT INTO ph_gps_slice (ping_id, recorded_at, geom)\n  SELECT ping_id, recorded_at, geom FROM ph_gps_new;\nCOMMIT;`,
      explanation: 'Delete-Insert trong 1 transaction là cách backfill / reload cả ngày sạch nhất — tự động dọn cả những dòng nguồn đã xóa (`ping_id = 2`).'
    },
    {
      id: 'G11-M4', level: 11, diff: 'medium', type: 'state', noOuterTx: true,
      title: '[Partitioning] Chia Declarative RANGE Partition cho GPS (3 khung 6 giờ) & kiểm routing',
      tags: ['PARTITION BY RANGE', 'tableoid', 'GPS'],
      tables: ['delivery_pings'],
      prompt: 'Tạo bảng **`ph_pings_part`** chia partition theo khoảng **`recorded_at`** (`PARTITION BY RANGE (recorded_at)`):\n- Cột: `ping_id INT NOT NULL`, `shipper_id INT NOT NULL`, `recorded_at TIMESTAMPTZ NOT NULL`, `geom geometry(Point, 4326) NOT NULL`, `PRIMARY KEY (ping_id, recorded_at)`.\n- Tạo đúng **4 partition con**:\n  - `ph_pings_part_06_12`: `FROM (\'2026-03-01 06:00:00+00\') TO (\'2026-03-01 12:00:00+00\')`\n  - `ph_pings_part_12_18`: `FROM (\'2026-03-01 12:00:00+00\') TO (\'2026-03-01 18:00:00+00\')`\n  - `ph_pings_part_18_24`: `FROM (\'2026-03-01 18:00:00+00\') TO (\'2026-03-02 00:00:00+00\')`\n  - `ph_pings_part_def`: **`DEFAULT`**.\n- Nạp toàn bộ **3.000 dòng** từ **`delivery_pings`** vào `ph_pings_part` *(kiểm chứng routing `1199 / 1440 / 361`!)*.',
      edgeCases: 'PostgreSQL bắt buộc **mọi `PRIMARY KEY` / `UNIQUE` trên bảng partitioned phải bao gồm cột `partition key` (`recorded_at`)**!',
      hints: ['PRIMARY KEY (ping_id, recorded_at) ... PARTITION BY RANGE (recorded_at)'],
      cleanupSql: 'DROP TABLE IF EXISTS ph_pings_part CASCADE;',
      verifySql: 'SELECT tableoid::regclass::text AS part_name, COUNT(*)::int AS cnt FROM ph_pings_part GROUP BY 1 ORDER BY 1;',
      starter: 'CREATE TABLE ph_pings_part (\n  ping_id INT NOT NULL,\n  shipper_id INT NOT NULL,\n  recorded_at TIMESTAMPTZ NOT NULL,\n  geom geometry(Point, 4326) NOT NULL,\n  PRIMARY KEY (ping_id, recorded_at)\n) PARTITION BY RANGE (recorded_at);\n',
      solution: `CREATE TABLE ph_pings_part (\n  ping_id INT NOT NULL,\n  shipper_id INT NOT NULL,\n  recorded_at TIMESTAMPTZ NOT NULL,\n  geom geometry(Point, 4326) NOT NULL,\n  PRIMARY KEY (ping_id, recorded_at)\n) PARTITION BY RANGE (recorded_at);\nCREATE TABLE ph_pings_part_06_12 PARTITION OF ph_pings_part FOR VALUES FROM ('2026-03-01 06:00:00+00') TO ('2026-03-01 12:00:00+00');\nCREATE TABLE ph_pings_part_12_18 PARTITION OF ph_pings_part FOR VALUES FROM ('2026-03-01 12:00:00+00') TO ('2026-03-01 18:00:00+00');\nCREATE TABLE ph_pings_part_18_24 PARTITION OF ph_pings_part FOR VALUES FROM ('2026-03-01 18:00:00+00') TO ('2026-03-02 00:00:00+00');\nCREATE TABLE ph_pings_part_def PARTITION OF ph_pings_part DEFAULT;\nINSERT INTO ph_pings_part (ping_id, shipper_id, recorded_at, geom)\nSELECT ping_id, shipper_id, recorded_at, geom FROM delivery_pings;`,
      explanation: 'Với dữ liệu IoT/GPS thực tế (hàng tỷ dòng), chia partition theo ngày/tháng cho phép xóa dữ liệu cũ tức thì bằng `DROP TABLE partition_cu` thay vì `DELETE` làm treo DB!'
    },
    {
      id: 'G11-H1', level: 11, diff: 'hard', type: 'state', noOuterTx: true,
      title: '[Atomic Watermark] Nạp incremental POI + đẩy watermark bằng MAX(ingested_at)',
      tags: ['Watermark', 'CTE', 'Atomic'],
      tables: ['raw_poi_dirty', 'gis_watermark'],
      prompt: 'Chạy 1 batch incremental nguyên tử (`BEGIN ... COMMIT`) giữa **`ph_wm_copy`** (chép từ `gis_watermark`) và **`ph_inc_core(raw_id INT PRIMARY KEY, poi_name TEXT, category TEXT, geom geometry(Point,4326), ingested_at TIMESTAMPTZ)`**:\n- Đọc các dòng từ **`raw_poi_dirty`** thỏa:\n  - `ingested_at > (SELECT last_ts FROM ph_wm_copy WHERE job_name = \'poi_inc\')`\n  - `raw_wkt LIKE \'POINT(%\'`.\n- Chuẩn hóa: `TRIM(poi_name)`, `LOWER(TRIM(category))`, `ST_GeomFromText(raw_wkt, COALESCE(src_srid, 4326))` (và `ST_FlipCoordinates` nếu đảo trục).\n- Nạp vào `ph_inc_core` bằng **`ON CONFLICT (raw_id) DO NOTHING`**.\n- Cập nhật **`ph_wm_copy.last_ts`** (`job_name = \'poi_inc\'`) lên **`GREATEST(last_ts, MAX(ingested_at))`** của các dòng vừa nạp *(KHÔNG dùng `NOW()`!)* — kết quả phải có `raw_id = 4, 8` và watermark = `\'2026-03-01 07:30:00+00\'`.',
      edgeCases: 'Dùng **`WITH ins AS (INSERT ... RETURNING ingested_at) UPDATE ph_wm_copy ...`** đảm bảo watermark chỉ tiến khi dữ liệu thực sự đã chèn xong — nếu `INSERT` lỗi thì watermark giữ nguyên!',
      hints: ['WITH ins AS (INSERT INTO ph_inc_core ... ON CONFLICT (raw_id) DO NOTHING RETURNING ingested_at) UPDATE ph_wm_copy SET last_ts = GREATEST(last_ts, COALESCE((SELECT MAX(ingested_at) FROM ins), last_ts)) WHERE job_name = \'poi_inc\';'],
      setupSql: "CREATE TEMP TABLE ph_wm_copy AS SELECT * FROM gis_watermark; CREATE TEMP TABLE ph_inc_core (raw_id INT PRIMARY KEY, poi_name TEXT, category TEXT, geom geometry(Point, 4326), ingested_at TIMESTAMPTZ);",
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.ph_inc_core, pg_temp.ph_wm_copy;',
      verifySql: "SELECT 'wm' AS tbl, 0 AS raw_id, last_ts::text AS info FROM ph_wm_copy WHERE job_name = 'poi_inc' UNION ALL SELECT 'core', raw_id, poi_name || '|' || category || '|' || ST_AsText(geom) FROM ph_inc_core ORDER BY tbl, raw_id;",
      starter: "BEGIN;\n  WITH src AS (\n    SELECT raw_id, TRIM(poi_name) AS poi_name, LOWER(TRIM(category)) AS category, ingested_at,\n      ST_GeomFromText(raw_wkt, COALESCE(src_srid, 4326)) AS g\n    FROM raw_poi_dirty\n    WHERE ingested_at > (SELECT last_ts FROM ph_wm_copy WHERE job_name = 'poi_inc')\n      AND raw_wkt LIKE 'POINT(%'\n  )\n  \nCOMMIT;\n",
      solution: `BEGIN;\n  WITH src AS (\n    SELECT raw_id, TRIM(poi_name) AS poi_name, LOWER(TRIM(category)) AS category, ingested_at,\n      ST_GeomFromText(raw_wkt, COALESCE(src_srid, 4326)) AS g\n    FROM raw_poi_dirty\n    WHERE ingested_at > (SELECT last_ts FROM ph_wm_copy WHERE job_name = 'poi_inc')\n      AND raw_wkt LIKE 'POINT(%'\n  ),\n  ins AS (\n    INSERT INTO ph_inc_core (raw_id, poi_name, category, geom, ingested_at)\n    SELECT raw_id, poi_name, category,\n      CASE WHEN ST_X(g) BETWEEN 8 AND 24 AND ST_Y(g) BETWEEN 102 AND 110 THEN ST_FlipCoordinates(g) ELSE g END,\n      ingested_at\n    FROM src\n    ON CONFLICT (raw_id) DO NOTHING\n    RETURNING ingested_at\n  )\n  UPDATE ph_wm_copy\n  SET last_ts = GREATEST(last_ts, COALESCE((SELECT MAX(ingested_at) FROM ins), last_ts))\n  WHERE job_name = 'poi_inc';\nCOMMIT;`,
      explanation: 'Data-modifying CTE (`INSERT ... RETURNING` → `UPDATE watermark`) là mẫu nguyên tử cực kỳ an toàn cho mọi incremental job PostgreSQL.'
    },
    {
      id: 'G11-H2', level: 11, diff: 'hard', type: 'plan', noOuterTx: true, rewriteQuery: true, orderMatters: true,
      noSeqScanOn: 'ph_gpp_p1',
      title: '[Partition Pruning] Viết lại WHERE cắt bỏ partition sáng & tối trên bảng GPS',
      tags: ['Partition Pruning', 'EXPLAIN', 'SARGable'],
      tables: [],
      prompt: 'Bảng partitioned **`ph_gpp`** có 3 partition: `ph_gpp_p1` (`06:00–12:00`), `ph_gpp_p2` (`12:00–18:00`), `ph_gpp_p3` (`18:00–24:00`) chứa 3.000 dòng từ `delivery_pings`.\n- Câu gốc dùng **`recorded_at::date = DATE \'2026-03-01\' AND EXTRACT(HOUR ...) >= 12 AND ... < 18`** nên PostgreSQL **không thể prune và phải quét cả 3 partition!**\n- Hãy viết lại điều kiện **`WHERE`** thành khoảng nửa mở SARGable trên `recorded_at` (`>= TIMESTAMPTZ \'2026-03-01 12:00:00+00\' AND < TIMESTAMPTZ \'2026-03-01 18:00:00+00\'`) để loại bỏ hoàn toàn `ph_gpp_p1`!\n- Cột cần trả về: `ping_id`, sắp xếp `ping_id ASC`.',
      edgeCases: 'Tuyệt đối không bọc cột `recorded_at` vào `::date`, `DATE_TRUNC()` hay `EXTRACT()` khi lọc bảng partitioned!',
      hints: ["WHERE recorded_at >= TIMESTAMPTZ '2026-03-01 12:00:00+00' AND recorded_at < TIMESTAMPTZ '2026-03-01 18:00:00+00'"],
      setupSql: "CREATE TABLE ph_gpp (ping_id INT NOT NULL, recorded_at TIMESTAMPTZ NOT NULL) PARTITION BY RANGE (recorded_at); CREATE TABLE ph_gpp_p1 PARTITION OF ph_gpp FOR VALUES FROM ('2026-03-01 06:00:00+00') TO ('2026-03-01 12:00:00+00'); CREATE TABLE ph_gpp_p2 PARTITION OF ph_gpp FOR VALUES FROM ('2026-03-01 12:00:00+00') TO ('2026-03-01 18:00:00+00'); CREATE TABLE ph_gpp_p3 PARTITION OF ph_gpp FOR VALUES FROM ('2026-03-01 18:00:00+00') TO ('2026-03-02 00:00:00+00'); INSERT INTO ph_gpp SELECT ping_id, recorded_at FROM delivery_pings; ANALYZE ph_gpp;",
      cleanupSql: 'DROP TABLE IF EXISTS ph_gpp CASCADE;',
      starter: "SELECT ping_id\nFROM ph_gpp\nWHERE recorded_at::date = DATE '2026-03-01'\n  AND EXTRACT(HOUR FROM recorded_at AT TIME ZONE 'UTC') >= 12\n  AND EXTRACT(HOUR FROM recorded_at AT TIME ZONE 'UTC') < 18\nORDER BY ping_id ASC;\n",
      solution: `SELECT ping_id\nFROM ph_gpp\nWHERE recorded_at >= TIMESTAMPTZ '2026-03-01 12:00:00+00'\n  AND recorded_at < TIMESTAMPTZ '2026-03-01 18:00:00+00'\nORDER BY ping_id ASC;`,
      explanation: 'Khi truy vấn SARGable đúng kiểu `TIMESTAMPTZ`, planner cắt thẳng 2 partition không liên quan ngay ở bước lập kế hoạch!'
    },
    {
      id: 'G11-H3', level: 11, diff: 'hard', type: 'query', orderMatters: true,
      title: '[Spatial Reconciliation] Đối soát sai lệch SRC vs CORE bằng FULL OUTER JOIN',
      tags: ['Reconciliation', 'FULL OUTER JOIN', 'ST_Distance'],
      tables: ['facilities'],
      prompt: 'Đối soát dữ liệu nguồn sạch **`src`** (`facilities` thỏa `is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)`) với bảng đích giả lập **`tgt`** (bị thiếu `fac_id = 15`, thừa `fac_id = 99`, và lệch tọa độ `fac_id = 4` `+0.001` độ kinh):\n- Dùng **`FULL OUTER JOIN`** giữa `src` và `tgt` theo `fac_id`, chỉ giữ các dòng **có sai lệch**:\n  - `t.fac_id IS NULL` → `status = \'MISSING_IN_CORE\'`, `drift_m = NULL`\n  - `s.fac_id IS NULL` → `status = \'EXTRA_IN_CORE\'`, `drift_m = NULL`\n  - `NOT ST_Equals(s.geom, t.geom)` → `status = \'GEOM_DRIFT\'`, `drift_m = ROUND(ST_Distance(s.geom::geography, t.geom::geography)::numeric, 1)`.\n- Cột cần trả về: `status`, `fac_id` (`COALESCE(s.fac_id, t.fac_id)`), `drift_m`.\n- Sắp xếp: `status ASC, fac_id ASC`.',
      edgeCases: 'Một bước Reconciliation cuối pipeline phát hiện ngay lỗi rớt dòng âm thầm hoặc sai số khi transform CRS!',
      hints: ['WHERE t.fac_id IS NULL OR s.fac_id IS NULL OR NOT ST_Equals(s.geom, t.geom)'],
      starter: "WITH src AS (\n  SELECT fac_id, geom FROM facilities\n  WHERE is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n),\ntgt AS (\n  SELECT fac_id, CASE WHEN fac_id = 4 THEN ST_Translate(geom, 0.001, 0) ELSE geom END AS geom\n  FROM src WHERE fac_id <> 15\n  UNION ALL\n  SELECT 99, ST_SetSRID(ST_MakePoint(106.720, 10.780), 4326)\n)\n",
      solution: `WITH src AS (\n  SELECT fac_id, geom FROM facilities\n  WHERE is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n),\ntgt AS (\n  SELECT fac_id, CASE WHEN fac_id = 4 THEN ST_Translate(geom, 0.001, 0) ELSE geom END AS geom\n  FROM src WHERE fac_id <> 15\n  UNION ALL\n  SELECT 99, ST_SetSRID(ST_MakePoint(106.720, 10.780), 4326)\n)\nSELECT\n  CASE\n    WHEN t.fac_id IS NULL THEN 'MISSING_IN_CORE'\n    WHEN s.fac_id IS NULL THEN 'EXTRA_IN_CORE'\n    ELSE 'GEOM_DRIFT'\n  END AS status,\n  COALESCE(s.fac_id, t.fac_id) AS fac_id,\n  CASE\n    WHEN s.geom IS NOT NULL AND t.geom IS NOT NULL\n    THEN ROUND(ST_Distance(s.geom::geography, t.geom::geography)::numeric, 1)\n    ELSE NULL\n  END AS drift_m\nFROM src s\nFULL OUTER JOIN tgt t ON s.fac_id = t.fac_id\nWHERE t.fac_id IS NULL OR s.fac_id IS NULL OR NOT ST_Equals(s.geom, t.geom)\nORDER BY status ASC, fac_id ASC;`,
      explanation: 'Đối soát cả **khóa** lẫn **hình học** (`NOT ST_Equals` + đo mét `drift_m`) là tiêu chuẩn QA cao cấp của Geospatial Data Engineer.'
    },
    {
      id: 'G11-C1', level: 11, diff: 'combo', type: 'query', orderMatters: true,
      title: '[Spatial DQ Gate] Bảng kiểm tra PASS/FAIL tự động trước khi publish Mart',
      tags: ['DQ Gate', 'UNION ALL', 'Production'],
      tables: ['wards', 'facilities', 'flood_zones'],
      prompt: 'Xây **Spatial DQ Gate** gồm đúng **4 bài kiểm** bằng `UNION ALL` (đạt `bad_cnt = 0` mới `\'PASS\'`, còn lại `\'FAIL\'`):\n1. `\'wards_valid\'`: số dòng `wards` có `NOT ST_IsValid(geom)` *(kỳ vọng `bad_cnt = 1 → FAIL`)*.\n2. `\'fac_null_geom\'`: số dòng `facilities` có `is_active = 1 AND (geom IS NULL OR ST_IsEmpty(geom))` *(kỳ vọng `bad_cnt = 1 → FAIL`)*.\n3. `\'flood_srid_4326\'`: số dòng `flood_zones` có `ST_SRID(geom) <> 4326` *(kỳ vọng `bad_cnt = 0 → PASS`)*.\n4. `\'pings_has_gist\'`: `0` nếu `pg_indexes` đã có `USING gist` trên `public.delivery_pings`, ngược lại `1` *(kỳ vọng `bad_cnt = 1 → FAIL`)*.\n- Cột cần trả về: `check_name`, `bad_cnt` (`int`), `gate_status` (`\'PASS\' | \'FAIL\'`).\n- Sắp xếp: `check_name ASC`.',
      edgeCases: 'Trong Airflow/dbt, nếu bất kỳ check quan trọng nào trả `\'FAIL\'`, DAG dừng ngay bước publish ra API/QGIS!',
      hints: ["SELECT 'pings_has_gist', CASE WHEN EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'delivery_pings' AND indexdef ILIKE '%USING gist%') THEN 0 ELSE 1 END"],
      starter: "WITH checks AS (\n  SELECT 'wards_valid'::text AS check_name, COUNT(*)::int AS bad_cnt FROM wards WHERE NOT ST_IsValid(geom)\n  UNION ALL\n  \n)\n",
      solution: `WITH checks AS (\n  SELECT 'wards_valid'::text AS check_name, COUNT(*)::int AS bad_cnt FROM wards WHERE NOT ST_IsValid(geom)\n  UNION ALL\n  SELECT 'fac_null_geom'::text, COUNT(*)::int FROM facilities WHERE is_active = 1 AND (geom IS NULL OR ST_IsEmpty(geom))\n  UNION ALL\n  SELECT 'flood_srid_4326'::text, COUNT(*)::int FROM flood_zones WHERE ST_SRID(geom) <> 4326\n  UNION ALL\n  SELECT 'pings_has_gist'::text,\n    CASE WHEN EXISTS (\n      SELECT 1 FROM pg_indexes\n      WHERE schemaname = 'public' AND tablename = 'delivery_pings' AND indexdef ILIKE '%USING gist%'\n    ) THEN 0 ELSE 1 END\n)\nSELECT check_name, bad_cnt,\n  CASE WHEN bad_cnt = 0 THEN 'PASS' ELSE 'FAIL' END AS gate_status\nFROM checks\nORDER BY check_name ASC;`,
      explanation: 'Tư duy Circuit Breaker: chặn dữ liệu lỗi/thiếu index ngay tại tầng kiểm duyệt thay vì để sự cố lây lên bản đồ người dùng.'
    },
    {
      id: 'G11-C2', level: 11, diff: 'combo', type: 'state', noOuterTx: true,
      title: '[Partitioned GiST] Tạo GiST Index trên bảng cha tự lan truyền xuống partition con',
      tags: ['Partitioning', 'GiST', 'pg_indexes'],
      tables: ['delivery_pings'],
      prompt: 'Tạo bảng **`ph_dp_pt(ping_id INT NOT NULL, recorded_at TIMESTAMPTZ NOT NULL, geom geometry(Point, 4326) NOT NULL, PRIMARY KEY (ping_id, recorded_at)) PARTITION BY RANGE (recorded_at)`**:\n- Tạo **2 partition con**:\n  - `ph_dp_pt_h1`: `FROM (\'2026-03-01 06:00:00+00\') TO (\'2026-03-01 12:00:00+00\')`\n  - `ph_dp_pt_h2`: `FROM (\'2026-03-01 12:00:00+00\') TO (\'2026-03-02 00:00:00+00\')`.\n- Nạp toàn bộ `delivery_pings` (`ping_id, recorded_at, geom`).\n- Sau đó tạo **1 `GiST Index` duy nhất trên bảng cha**: **`CREATE INDEX idx_ph_dp_pt_geom ON ph_dp_pt USING gist (geom);`** *(PostgreSQL tự động sinh GiST index tương ứng cho từng partition con!)*',
      edgeCases: 'Khi bạn `ATTACH` hoặc tạo thêm partition tháng mới sau này, PostgreSQL vẫn tự động tạo luôn GiST Index con cho partition mới đó!',
      hints: ['CREATE INDEX idx_ph_dp_pt_geom ON ph_dp_pt USING gist (geom);'],
      cleanupSql: 'DROP TABLE IF EXISTS ph_dp_pt CASCADE;',
      verifySql: "SELECT tablename, EXISTS (SELECT 1 FROM pg_indexes i2 WHERE i2.schemaname = 'public' AND i2.tablename = p.tablename AND i2.indexdef ILIKE '%USING gist%') AS has_gist FROM (VALUES ('ph_dp_pt_h1'), ('ph_dp_pt_h2')) AS p(tablename) ORDER BY tablename;",
      starter: 'CREATE TABLE ph_dp_pt (\n  ping_id INT NOT NULL,\n  recorded_at TIMESTAMPTZ NOT NULL,\n  geom geometry(Point, 4326) NOT NULL,\n  PRIMARY KEY (ping_id, recorded_at)\n) PARTITION BY RANGE (recorded_at);\n',
      solution: `CREATE TABLE ph_dp_pt (\n  ping_id INT NOT NULL,\n  recorded_at TIMESTAMPTZ NOT NULL,\n  geom geometry(Point, 4326) NOT NULL,\n  PRIMARY KEY (ping_id, recorded_at)\n) PARTITION BY RANGE (recorded_at);\nCREATE TABLE ph_dp_pt_h1 PARTITION OF ph_dp_pt FOR VALUES FROM ('2026-03-01 06:00:00+00') TO ('2026-03-01 12:00:00+00');\nCREATE TABLE ph_dp_pt_h2 PARTITION OF ph_dp_pt FOR VALUES FROM ('2026-03-01 12:00:00+00') TO ('2026-03-02 00:00:00+00');\nINSERT INTO ph_dp_pt (ping_id, recorded_at, geom)\nSELECT ping_id, recorded_at, geom FROM delivery_pings;\nCREATE INDEX idx_ph_dp_pt_geom ON ph_dp_pt USING gist (geom);`,
      explanation: 'Kết hợp **Partitioning theo thời gian** + **GiST Index tự lan truyền** là kiến trúc chuẩn để vận hành bảng GPS hàng trăm triệu dòng.'
    },
    {
      id: 'G11-R1', level: 11, diff: 'real', type: 'state', noOuterTx: true,
      title: '[Thực tế] Full Pipeline RAW → STAGING → CORE → MART cho POI (Excel L11)',
      tags: ['Medallion ETL', 'GiST', 'UPSERT'],
      tables: ['raw_poi_dirty'],
      prompt: '[Bài thực tế chốt hạ theo PostGIS Excel Level 11] Xây trọn vẹn 3 tầng dữ liệu từ **`raw_poi_dirty`**:\n1. **`ph_stg_poi`**: giữ dòng `raw_wkt LIKE \'POINT(%\'`, chuẩn hóa `poi_name = TRIM(poi_name)`, `category = LOWER(TRIM(category))`, gán `COALESCE(src_srid, 4326)`, lật tọa độ nếu đảo `(lat, lon)`, khử trùng **`DISTINCT ON (TRIM(poi_name))`** theo **`ingested_at DESC, raw_id DESC`**.\n2. **`ph_core_poi(poi_name TEXT PRIMARY KEY, category TEXT NOT NULL, geom geometry(Point, 4326) NOT NULL)`**: nạp từ `ph_stg_poi` bằng **`ON CONFLICT (poi_name) DO UPDATE ... WHERE ... IS DISTINCT FROM ...`** + tạo **`GiST Index`** trên `geom`.\n3. **`ph_mart_poi_cat(category TEXT PRIMARY KEY, poi_cnt INT)`**: tổng hợp số POI theo `category` từ `ph_core_poi`.',
      edgeCases: 'Kết quả `ph_core_poi` có đúng **4 điểm sạch duy nhất** (`Điểm Thiếu SRID`, `Điểm Đảo LatLon Lỗi`, `Nhà Sách Nguyễn Huệ`, `Quán Cà Phê Q1`) và `ph_mart_poi_cat` có **`bookstore: 1, cafe: 1, store: 2`**!',
      hints: ['Dùng CREATE TABLE ph_stg_poi AS SELECT DISTINCT ON (TRIM(poi_name)) ...; rồi nạp ph_core_poi và ph_mart_poi_cat.'],
      cleanupSql: 'DROP TABLE IF EXISTS ph_mart_poi_cat, ph_core_poi, ph_stg_poi;',
      verifySql: "SELECT 'core' AS layer, poi_name AS k, category || '|' || ST_AsText(geom) AS v FROM ph_core_poi UNION ALL SELECT 'mart', category, poi_cnt::text FROM ph_mart_poi_cat ORDER BY layer, k;",
      starter: '-- Bước 1: STAGING\nCREATE TABLE ph_stg_poi AS\nSELECT DISTINCT ON (TRIM(poi_name))\n  TRIM(poi_name) AS poi_name,\n  LOWER(TRIM(category)) AS category\nFROM raw_poi_dirty\nWHERE raw_wkt LIKE \'POINT(%\'\nORDER BY TRIM(poi_name) ASC, ingested_at DESC, raw_id DESC;\n',
      solution: `CREATE TABLE ph_stg_poi AS\nSELECT DISTINCT ON (TRIM(poi_name))\n  TRIM(poi_name) AS poi_name,\n  LOWER(TRIM(category)) AS category,\n  CASE\n    WHEN ST_X(g) BETWEEN 8 AND 24 AND ST_Y(g) BETWEEN 102 AND 110 THEN ST_FlipCoordinates(g)\n    ELSE g\n  END AS geom\nFROM (\n  SELECT raw_id, poi_name, category, ingested_at,\n    ST_GeomFromText(raw_wkt, COALESCE(src_srid, 4326)) AS g\n  FROM raw_poi_dirty\n  WHERE raw_wkt LIKE 'POINT(%'\n) s\nORDER BY TRIM(poi_name) ASC, ingested_at DESC, raw_id DESC;\n\nCREATE TABLE ph_core_poi (\n  poi_name TEXT PRIMARY KEY,\n  category TEXT NOT NULL,\n  geom geometry(Point, 4326) NOT NULL\n);\nINSERT INTO ph_core_poi (poi_name, category, geom)\nSELECT poi_name, category, geom FROM ph_stg_poi\nON CONFLICT (poi_name) DO UPDATE SET\n  category = EXCLUDED.category,\n  geom = EXCLUDED.geom\nWHERE ph_core_poi.category IS DISTINCT FROM EXCLUDED.category\n   OR ph_core_poi.geom IS DISTINCT FROM EXCLUDED.geom;\nCREATE INDEX idx_ph_core_poi_geom ON ph_core_poi USING gist (geom);\n\nCREATE TABLE ph_mart_poi_cat (\n  category TEXT PRIMARY KEY,\n  poi_cnt INT NOT NULL\n);\nINSERT INTO ph_mart_poi_cat (category, poi_cnt)\nSELECT category, COUNT(*)::int FROM ph_core_poi GROUP BY category;`,
      explanation: 'Hoàn chỉnh 1 Geospatial ETL pipeline thu nhỏ đúng chuẩn công nghiệp: Deduplicate → CRS/Flip fix → Idempotent Upsert → GiST Index → BI Mart!'
    },
    {
      id: 'G11-R2', level: 11, diff: 'real', type: 'query', orderMatters: true,
      title: '[Thực tế] Báo cáo Health & Freshness toàn kho gis_roadmap (Dashboard vận hành)',
      tags: ['Observability', 'Freshness', 'DQ'],
      tables: ['wards', 'facilities', 'raw_poi_dirty', 'delivery_pings'],
      prompt: '[Bài thực tế theo PostGIS Excel Level 11] Tổng hợp **bảng giám sát vận hành** cho 4 lớp dữ liệu trong `gis_roadmap` bằng `UNION ALL`:\n- `\'delivery_pings\'`: `valid` = `geom IS NOT NULL AND NOT ST_IsEmpty(geom)`, `latest_ts = MAX(recorded_at)::text`.\n- `\'facilities\'`: `valid` = `is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)`, `latest_ts = NULL::text`.\n- `\'raw_poi_dirty\'`: `valid` = `raw_wkt LIKE \'POINT(%\'` **và** `src_srid IS NOT NULL` **và** không bị đảo trục `(lon ∈ [8,24], lat ∈ [102,110])` *(dùng `CASE WHEN` tránh gọi `ST_GeomFromText` trên dòng lỗi!)*, `latest_ts = MAX(ingested_at)::text`.\n- `\'wards\'`: `valid` = `ST_IsValid(geom)`, `latest_ts = NULL::text`.\n- Cột cần trả về: `layer`, `total_rows` (`int`), `valid_rows` (`int`), `dirty_rows` (`total_rows - valid_rows`), `latest_ts`.\n- Sắp xếp: `layer ASC`.',
      edgeCases: 'Lưu ý PostgreSQL **không bảo đảm short-circuit `AND`** khi tối ưu query — luôn dùng **`CASE WHEN`** trước khi gọi `ST_GeomFromText(raw_wkt, src_srid)`!',
      hints: ["COUNT(*) FILTER (WHERE CASE WHEN raw_wkt LIKE 'POINT(%' AND src_srid IS NOT NULL THEN NOT (ST_X(ST_GeomFromText(raw_wkt, src_srid)) BETWEEN 8 AND 24 AND ST_Y(ST_GeomFromText(raw_wkt, src_srid)) BETWEEN 102 AND 110) ELSE false END)::int"],
      starter: "WITH rep AS (\n  SELECT 'wards'::text AS layer,\n    COUNT(*)::int AS total_rows,\n    COUNT(*) FILTER (WHERE ST_IsValid(geom))::int AS valid_rows,\n    NULL::text AS latest_ts\n  FROM wards\n  UNION ALL\n  \n)\n",
      solution: `WITH rep AS (\n  SELECT 'delivery_pings'::text AS layer,\n    COUNT(*)::int AS total_rows,\n    COUNT(*) FILTER (WHERE geom IS NOT NULL AND NOT ST_IsEmpty(geom))::int AS valid_rows,\n    MAX(recorded_at)::text AS latest_ts\n  FROM delivery_pings\n  UNION ALL\n  SELECT 'facilities'::text,\n    COUNT(*)::int,\n    COUNT(*) FILTER (WHERE is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom))::int,\n    NULL::text\n  FROM facilities\n  UNION ALL\n  SELECT 'raw_poi_dirty'::text,\n    COUNT(*)::int,\n    COUNT(*) FILTER (WHERE CASE\n      WHEN raw_wkt LIKE 'POINT(%' AND src_srid IS NOT NULL\n      THEN NOT (ST_X(ST_GeomFromText(raw_wkt, src_srid)) BETWEEN 8 AND 24\n                AND ST_Y(ST_GeomFromText(raw_wkt, src_srid)) BETWEEN 102 AND 110)\n      ELSE false\n    END)::int,\n    MAX(ingested_at)::text\n  FROM raw_poi_dirty\n  UNION ALL\n  SELECT 'wards'::text,\n    COUNT(*)::int,\n    COUNT(*) FILTER (WHERE ST_IsValid(geom))::int,\n    NULL::text\n  FROM wards\n)\nSELECT layer, total_rows, valid_rows, (total_rows - valid_rows)::int AS dirty_rows, latest_ts\nFROM rep\nORDER BY layer ASC;`,
      explanation: 'Bảng sức khỏe dữ liệu (row count + valid ratio + freshness timestamp) là màn hình giám sát đầu tiên đội Data Engineering mở mỗi sáng!'
    }
  ]
};
