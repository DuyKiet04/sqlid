'use strict';
/* PostGIS Đợt 3: Full kiến thức & 39 bài tập (Level 7, Level 8, Level 9 — 13 bài/level) */

window.PRACTICE_CHUNKS['gis-07-09'] = {
  theory: {
    7: {
      headline: 'Level 7 · Spatial Indexing & Query Optimization (GiST, SP-GiST, BRIN, KNN & EXPLAIN)',
      sections: [
        {
          title: '1. Chọn đúng loại Spatial Index trong PostGIS',
          table: {
            headers: ['Index', 'Phù hợp nhất cho', 'Lưu ý thực chiến'],
            rows: [
              ['GiST (`USING gist`)', 'Đa năng số 1 cho `Point`, `LineString`, `Polygon`, `geography`', 'Hỗ trợ `&&`, `ST_Intersects`, `ST_DWithin`, KNN `<->`'],
              ['SP-GiST (`USING spgist`)', 'Dữ liệu điểm phân bố rộng, không chồng lấn nhiều', 'Nhanh cho Point lớn phân tán'],
              ['BRIN (`USING brin`)', 'Cột thời gian (`recorded_at`) hoặc dữ liệu sắp xếp tuần tự', 'Nhỏ hơn B-Tree ~1000×, ghi cực nhanh!'],
              ['Expression GiST', 'Truy vấn cast `::geography` (`((geom::geography))`)', 'Bắt buộc nếu `WHERE ST_DWithin(geom::geography, ...)`!']
            ]
          }
        },
        {
          title: '2. 3 quy tắc vàng tối ưu Spatial Query',
          bullets: [
            '**Thay `ST_Distance <= r` bằng `ST_DWithin(..., r)`**: `ST_Distance` buộc quét tuần tự (`Seq Scan`), `ST_DWithin` tự chèn bounding-box prefilter ăn thẳng `GiST` Index!',
            '**KNN Top-K dùng `<->` trong `ORDER BY`**: `ORDER BY geom <-> pt LIMIT 5` dừng ngay ở 5 điểm gần nhất thay vì sort toàn bộ bảng.',
            '**`ST_Subdivide(geom, 64)`** cho polygon lớn (biên giới tỉnh/đất liền) để bbox nhỏ lại, giúp `GiST` loại bỏ sớm 99% mảnh không liên quan.'
          ],
          code: "CREATE INDEX idx_dp_geog ON delivery_pings USING gist ((geom::geography));\nANALYZE delivery_pings;\nEXPLAIN (ANALYZE, BUFFERS)\nSELECT ping_id FROM delivery_pings\nWHERE ST_DWithin(geom::geography, ST_SetSRID(ST_MakePoint(106.7009, 10.7769), 4326)::geography, 300);"
        }
      ]
    },
    8: {
      headline: 'Level 8 · Advanced Geometry (3D / Linear Referencing) & Nền tảng Raster',
      sections: [
        {
          title: '1. 3D (Z) & Linear Referencing (M) — chạy LIVE 100% trong SQLab',
          table: {
            headers: ['Nhóm', 'Hàm tiêu biểu', 'Ứng dụng thực tế'],
            rows: [
              ['Không gian 3D (Z)', '`ST_Force3D`, `ST_Z`, `ST_3DDistance`, `ST_3DIntersects`, `ST_3DClosestPoint`', 'Cáp ngầm, drone, nhà cao tầng, mô hình BIM'],
              ['Linear Referencing (M)', '`ST_LineInterpolatePoint`, `ST_LineLocatePoint`, `ST_LineSubstring`, `ST_AddMeasure`, `ST_LocateAlong`, `ST_LocateBetween`', 'Định vị sự cố theo lý trình Km dọc quốc lộ / đường ống']
            ]
          }
        },
        {
          title: '2. PostGIS Raster / DEM (Server-side template tham khảo)',
          paragraphs: [
            '*(Lưu ý môi trường WASM: extension **`postgis_raster`** thường chỉ bật trên PostgreSQL Server / Docker `postgis/postgis`. Dưới đây là mẫu quy trình chuẩn để bạn copy chạy trên Server!)*'
          ],
          code: "-- 1. Nạp GeoTIFF DEM vào PostGIS Server (chạy trên terminal):\n-- raster2pgsql -s 4326 -I -C -M -t 100x100 hcm_dem.tif public.dem_hcm | psql -d gis_db\n\n-- 2. Cắt Raster theo ranh giới phường & lấy thống kê độ cao:\nSELECT w.ward_name, (ST_SummaryStats(ST_Clip(r.rast, w.geom))).*\nFROM wards w\nJOIN dem_hcm r ON ST_Intersects(r.rast, w.geom)\nWHERE w.ward_id = 1;\n\n-- 3. Trích độ cao tại từng điểm facilities:\nSELECT f.fac_name, ST_Value(r.rast, f.geom) AS elev_m\nFROM facilities f JOIN dem_hcm r ON ST_Intersects(r.rast, f.geom);"
        }
      ]
    },
    9: {
      headline: 'Level 9 · Tích hợp Python, QGIS & GDAL/OGR (Template thực chiến + SQL Staging)',
      sections: [
        {
          title: '1. Template GDAL (`ogr2ogr`) & Python (`GeoPandas` / `psycopg`)',
          code: "# 1. Nạp GeoJSON/Shapefile nhanh bằng ogr2ogr (tự ép EPSG:4326 & MultiPolygon):\nogr2ogr -f \"PostgreSQL\" PG:\"host=localhost dbname=gis user=postgres password=***\" \\\n  wards.geojson -nln stg_wards -nlt PROMOTE_TO_MULTI -t_srs EPSG:4326 -overwrite\n\n# 2. Đọc/ghi PostGIS bằng GeoPandas + SQLAlchemy:\n# from sqlalchemy import create_engine\n# import geopandas as gpd\n# eng = create_engine(\"postgresql+psycopg://postgres:pass@localhost:5432/gis\")\n# gdf = gpd.read_postgis(\"SELECT ward_id, ward_name, geom FROM ph_qgis_wards\", eng, geom_col=\"geom\")\n# gdf.to_postgis(\"core_wards\", eng, if_exists=\"replace\", index=False)"
        },
        {
          title: '2. Checklist chuẩn bị Database để QGIS / Python làm việc trơn tru',
          bullets: [
            '**Luôn có `PRIMARY KEY` rõ ràng** và cột **`geom`** có **`SRID ≠ 0`** (không thì QGIS sẽ khóa chế độ Edit!).',
            '**GiST Index** + `ANALYZE` để QGIS zoom/pan không treo khi lớp > 50k đối tượng.',
            '**Parameterized SQL (`%s` / Function)** chống SQL Injection khi nhận tọa độ `bbox` từ Python API.',
            '**Nếu xuất Shapefile (`.shp`)**: nhớ đặt alias cột **≤ 10 ký tự ASCII** (không dấu, không cách).'
          ]
        }
      ]
    }
  },

  problems: [
    /* ================= LEVEL 7: SPATIAL INDEXING & OPTIMIZATION (13 bài) ================= */
    {
      id: 'G7-E1', level: 7, diff: 'easy', type: 'plan', noOuterTx: true,
      noSeqScanOn: 'bench_pings', mustUseIndex: true,
      title: '[EXPLAIN] Tạo GiST Index xóa Seq Scan cho lọc bounding box (&&)',
      tags: ['GiST', '&&', 'EXPLAIN'],
      tables: [],
      prompt: 'Bảng tạm `bench_pings` có **3.000 điểm GPS**. Truy vấn mục tiêu lọc bằng hộp bao **`geom && ST_MakeEnvelope(106.690, 10.770, 106.698, 10.778, 4326)`** đang bị `Seq Scan`.\n- Hãy tạo **GiST Index** trên cột `geom` của `bench_pings` để loại bỏ `Seq Scan`!',
      edgeCases: 'B-Tree thông thường không tăng tốc được `&&`; bắt buộc dùng **`USING gist (geom)`**.',
      hints: ['CREATE INDEX idx_bp_gist ON bench_pings USING gist (geom);'],
      setupSql: "CREATE TEMP TABLE bench_pings AS SELECT i AS ping_id, 1 + (i % 20) AS shipper_id, ST_SetSRID(ST_MakePoint(106.665 + ((i * 37) % 1000) * 0.000065, 10.750 + ((i * 73) % 1000) * 0.000055), 4326) AS geom FROM generate_series(1, 3000) AS i; ANALYZE bench_pings;",
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.bench_pings;',
      targetQuery: 'SELECT ping_id FROM bench_pings WHERE geom && ST_MakeEnvelope(106.690, 10.770, 106.698, 10.778, 4326)',
      starter: 'CREATE INDEX idx_bp_gist ON bench_pings USING gist ();\n',
      solution: 'CREATE INDEX idx_bp_gist ON bench_pings USING gist (geom);',
      explanation: 'GiST tổ chức bounding box phân cấp (R-Tree), cho phép bỏ qua hàng nghìn block không chạm khung lọc `&&`.'
    },
    {
      id: 'G7-E2', level: 7, diff: 'easy', type: 'query', orderMatters: true,
      title: '[Catalog] Liệt kê toàn bộ Spatial Index (USING gist) trong schema public',
      tags: ['pg_indexes', 'GiST'],
      tables: ['wards', 'roads', 'facilities'],
      prompt: 'Truy vấn **`pg_indexes`** để kiểm kê tất cả **GiST Index** hiện có trong `schemaname = \'public\'`:\n- Điều kiện lọc: `schemaname = \'public\' AND indexdef ILIKE \'%USING gist%\'`.\n- Cột cần trả về: `tablename`, `indexname`, `indexdef`.\n- Sắp xếp: `tablename ASC, indexname ASC`.',
      edgeCases: 'Quan sát `delivery_pings` (3.000 dòng) chưa có mặt trong danh sách này!',
      hints: ["WHERE schemaname = 'public' AND indexdef ILIKE '%USING gist%'"],
      starter: 'SELECT tablename, indexname, indexdef\nFROM pg_indexes\n',
      solution: `SELECT tablename, indexname, indexdef\nFROM pg_indexes\nWHERE schemaname = 'public' AND indexdef ILIKE '%USING gist%'\nORDER BY tablename ASC, indexname ASC;`,
      explanation: 'Dùng `pg_indexes` để kiểm soát nhanh lớp bản đồ nào đã được bảo vệ bằng Spatial Index.'
    },
    {
      id: 'G7-E3', level: 7, diff: 'easy', type: 'plan', noOuterTx: true, rewriteQuery: true, orderMatters: true,
      noSeqScanOn: 'bench_dwt', mustUseIndex: true,
      title: '[SARGable GIS] Đổi ST_Distance <= r sang ST_DWithin để ăn GiST Index',
      tags: ['ST_DWithin', 'ST_Distance', 'Rewrite'],
      tables: [],
      prompt: 'Bảng `bench_dwt` (**3.000 điểm**) **ĐÃ CÓ SẴN `GiST Index`** trên `(geom)`. Câu gốc dùng **`WHERE ST_Distance(geom, ...) <= 0.002`** bị **`Seq Scan`**!\n- Hãy **viết lại câu `SELECT`** dùng **`ST_DWithin`** thay cho `ST_Distance <= 0.002` để PostgreSQL ăn ngay GiST Index!\n- Cột cần trả về: `ping_id`, sắp xếp `ping_id ASC`.',
      edgeCases: '`ST_DWithin(a, b, r)` cho kết quả **y hệt** `ST_Distance(a, b) <= r` nhưng nhanh hơn gấp chục lần nhờ index!',
      hints: ['WHERE ST_DWithin(geom, ST_SetSRID(ST_MakePoint(106.700, 10.777), 4326), 0.002)'],
      setupSql: "CREATE TEMP TABLE bench_dwt AS SELECT i AS ping_id, ST_SetSRID(ST_MakePoint(106.665 + ((i * 37) % 1000) * 0.000065, 10.750 + ((i * 73) % 1000) * 0.000055), 4326) AS geom FROM generate_series(1, 3000) AS i; CREATE INDEX idx_bdwt_g ON bench_dwt USING gist (geom); ANALYZE bench_dwt;",
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.bench_dwt;',
      starter: 'SELECT ping_id\nFROM bench_dwt\nWHERE ST_Distance(geom, ST_SetSRID(ST_MakePoint(106.700, 10.777), 4326)) <= 0.002\nORDER BY ping_id ASC;\n',
      solution: 'SELECT ping_id\nFROM bench_dwt\nWHERE ST_DWithin(geom, ST_SetSRID(ST_MakePoint(106.700, 10.777), 4326), 0.002)\nORDER BY ping_id ASC;',
      explanation: 'Lỗi hiệu năng số 1 của người mới học PostGIS: luôn dùng `ST_DWithin` trong `WHERE`/`ON` thay vì `ST_Distance <= r`!'
    },
    {
      id: 'G7-M1', level: 7, diff: 'medium', type: 'plan', noOuterTx: true,
      noSeqScanOn: 'bench_geog', mustUseIndex: true,
      title: '[Expression GiST] Index cho ((geom::geography)) khi lọc bán kính mét',
      tags: ['Expression Index', 'geography', 'GiST'],
      tables: [],
      prompt: 'Bảng `bench_geog` (**3.000 điểm `geometry(Point, 4326)`**) chạy `WHERE ST_DWithin(geom::geography, ..., 250)`. **Index GiST thường trên `(geom)` sẽ bị BỎ QUA!**\n- Hãy tạo **Expression GiST Index** trên **`((geom::geography))`** để xóa `Seq Scan`!',
      edgeCases: 'Nhớ **hai cặp ngoặc tròn** khi đánh Expression Index: `USING gist ((geom::geography))`!',
      hints: ['CREATE INDEX idx_bgeog ON bench_geog USING gist ((geom::geography));'],
      setupSql: "CREATE TEMP TABLE bench_geog AS SELECT i AS ping_id, ST_SetSRID(ST_MakePoint(106.665 + ((i * 37) % 1000) * 0.000065, 10.750 + ((i * 73) % 1000) * 0.000055), 4326) AS geom FROM generate_series(1, 3000) AS i; ANALYZE bench_geog;",
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.bench_geog;',
      targetQuery: 'SELECT ping_id FROM bench_geog WHERE ST_DWithin(geom::geography, ST_SetSRID(ST_MakePoint(106.700, 10.777), 4326)::geography, 250)',
      starter: 'CREATE INDEX idx_bgeog ON bench_geog USING gist (());\n',
      solution: 'CREATE INDEX idx_bgeog ON bench_geog USING gist ((geom::geography));',
      explanation: 'Khi truy vấn cast `geom::geography`, phải đánh đúng Expression Index `((geom::geography))` thì PostgreSQL mới sử dụng được.'
    },
    {
      id: 'G7-M2', level: 7, diff: 'medium', type: 'plan', noOuterTx: true,
      noSeqScanOn: 'bench_ship', mustUseIndex: true,
      title: '[Partial GiST] Đánh Spatial Index chỉ cho riêng 1 shipper (WHERE shipper_id = 1)',
      tags: ['Partial Index', 'GiST'],
      tables: [],
      prompt: 'Bảng `bench_ship` có **3.000 ping** của **20 tài xế**. Màn hình giám sát chỉ theo dõi liên tục **`shipper_id = 1`** trong khung Q.1 (`ST_DWithin`).\n- Hãy tạo **Partial GiST Index**: `ON bench_ship USING gist (geom) WHERE shipper_id = 1;` để index nhỏ hơn 20 lần!',
      edgeCases: 'Chỉ cần lọc `shipper_id = 1` ở mệnh đề `WHERE` của index.',
      hints: ['CREATE INDEX idx_bship_1 ON bench_ship USING gist (geom) WHERE shipper_id = 1;'],
      setupSql: "CREATE TEMP TABLE bench_ship AS SELECT i AS ping_id, 1 + (i % 20) AS shipper_id, ST_SetSRID(ST_MakePoint(106.665 + ((i * 37) % 1000) * 0.000065, 10.750 + ((i * 73) % 1000) * 0.000055), 4326) AS geom FROM generate_series(1, 3000) AS i; ANALYZE bench_ship;",
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.bench_ship;',
      targetQuery: 'SELECT ping_id FROM bench_ship WHERE shipper_id = 1 AND ST_DWithin(geom, ST_SetSRID(ST_MakePoint(106.700, 10.777), 4326), 0.004)',
      starter: 'CREATE INDEX idx_bship_1 ON bench_ship USING gist (geom)\nWHERE ;\n',
      solution: 'CREATE INDEX idx_bship_1 ON bench_ship USING gist (geom) WHERE shipper_id = 1;',
      explanation: 'Partial GiST Index cực nhẹ RAM khi bạn chỉ hay truy vấn tập con nóng (đơn `PENDING`, xe đang chạy...).'
    },
    {
      id: 'G7-M3', level: 7, diff: 'medium', type: 'plan', noOuterTx: true,
      noSeqScanOn: 'bench_iot', mustUseIndex: true,
      title: '[BRIN Index] Siêu nhẹ cho cột thời gian GPS tăng tuần tự (recorded_at)',
      tags: ['BRIN', 'Time Series', 'EXPLAIN'],
      tables: [],
      prompt: 'Bảng `bench_iot` có **5.000 bản tin GPS** xếp tăng tuần tự theo `recorded_at` (~90 heap pages).\n- Truy vấn lọc khung thời gian 15 phút: `recorded_at >= \'2026-03-01 10:00+00\' AND recorded_at < \'2026-03-01 10:15+00\'`.\n- Hãy tạo **`BRIN` Index** kèm **`WITH (pages_per_range = 1)`** (`USING brin (recorded_at) WITH (pages_per_range = 1)`) để loại bỏ `Seq Scan`!',
      edgeCases: 'Bảng thật hàng trăm triệu dòng giữ mặc định `pages_per_range = 128`; bảng nhỏ 5.000 dòng dùng `1` để BRIN tách rõ nhiều dải page.',
      hints: ['CREATE INDEX idx_biot_brin ON bench_iot USING brin (recorded_at) WITH (pages_per_range = 1);'],
      setupSql: "CREATE TEMP TABLE bench_iot AS SELECT i AS ping_id, TIMESTAMPTZ '2026-03-01 07:00:00+00' + ((i * 15) || ' seconds')::interval AS recorded_at, repeat('p', 100) AS note FROM generate_series(1, 5000) AS i; ANALYZE bench_iot;",
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.bench_iot;',
      targetQuery: "SELECT ping_id FROM bench_iot WHERE recorded_at >= TIMESTAMPTZ '2026-03-01 10:00:00+00' AND recorded_at < TIMESTAMPTZ '2026-03-01 10:15:00+00'",
      starter: 'CREATE INDEX idx_biot_brin ON bench_iot USING brin () WITH (pages_per_range = 1);\n',
      solution: 'CREATE INDEX idx_biot_brin ON bench_iot USING brin (recorded_at) WITH (pages_per_range = 1);',
      explanation: 'Với bảng GPS/IoT hàng trăm triệu dòng (để mặc định `pages_per_range = 128`), BRIN nhỏ hơn B-Tree hàng trăm lần mà vẫn cắt bỏ phần lớn disk I/O.'
    },
    {
      id: 'G7-H1', level: 7, diff: 'hard', type: 'plan', noOuterTx: true, rewriteQuery: true, orderMatters: true,
      noSeqScanOn: 'bench_knn', mustUseIndex: true, noSort: true,
      title: '[KNN <->] Đổi ORDER BY ST_Distance sang <-> để xóa Sort toàn bảng',
      tags: ['KNN', '<->', 'noSort'],
      tables: [],
      prompt: 'Bảng `bench_knn` (**3.000 điểm**) **ĐÃ CÓ SẴN `GiST Index`** trên `(geom)`. Câu gốc dùng **`ORDER BY ST_Distance(geom, pt) LIMIT 5`** buộc PostgreSQL **quét & Sort cả 3.000 dòng**!\n- Hãy viết lại dùng **toán tử KNN `ORDER BY geom <-> ... LIMIT 5`** để loại bỏ hoàn toàn `Seq Scan` **và** bước `Sort`!\n- Cột cần trả về: `ping_id`.',
      edgeCases: 'Chỉ cần đổi `ST_Distance(geom, pt)` thành `geom <-> pt` trong mệnh đề `ORDER BY`.',
      hints: ['ORDER BY geom <-> ST_SetSRID(ST_MakePoint(106.700, 10.777), 4326) LIMIT 5'],
      setupSql: "CREATE TEMP TABLE bench_knn AS SELECT i AS ping_id, ST_SetSRID(ST_MakePoint(106.665 + ((i * 37) % 1000) * 0.000065, 10.750 + ((i * 73) % 1000) * 0.000055), 4326) AS geom FROM generate_series(1, 3000) AS i; CREATE INDEX idx_bknn ON bench_knn USING gist (geom); ANALYZE bench_knn;",
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.bench_knn;',
      starter: 'SELECT ping_id\nFROM bench_knn\nORDER BY ST_Distance(geom, ST_SetSRID(ST_MakePoint(106.700, 10.777), 4326))\nLIMIT 5;\n',
      solution: 'SELECT ping_id\nFROM bench_knn\nORDER BY geom <-> ST_SetSRID(ST_MakePoint(106.700, 10.777), 4326)\nLIMIT 5;',
      explanation: 'Toán tử `<->` đọc trực tiếp từ cây GiST theo thứ tự gần nhất, dừng ngay khi đủ `LIMIT 5` mà không cần `Sort`.'
    },
    {
      id: 'G7-H2', level: 7, diff: 'hard', type: 'plan', noOuterTx: true,
      noSeqScanOn: 'bench_sp', mustUseIndex: true,
      title: '[SP-GiST] Tạo Spatial Partitioned GiST Index cho điểm phân tán',
      tags: ['SP-GiST', 'EXPLAIN'],
      tables: [],
      prompt: 'Tạo **SP-GiST Index** (`USING spgist (geom)`) trên bảng `bench_sp` (**3.000 điểm**) để xóa `Seq Scan` cho truy vấn lọc `geom && ST_MakeEnvelope(...)`!',
      edgeCases: 'SP-GiST sử dụng Quad-Tree / KD-Tree không chồng lấn, thường nhanh hơn GiST cho dữ liệu thuần `Point`.',
      hints: ['CREATE INDEX idx_bsp_spg ON bench_sp USING spgist (geom);'],
      setupSql: "CREATE TEMP TABLE bench_sp AS SELECT i AS ping_id, ST_SetSRID(ST_MakePoint(106.665 + ((i * 37) % 1000) * 0.000065, 10.750 + ((i * 73) % 1000) * 0.000055), 4326) AS geom FROM generate_series(1, 3000) AS i; ANALYZE bench_sp;",
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.bench_sp;',
      targetQuery: 'SELECT ping_id FROM bench_sp WHERE geom && ST_MakeEnvelope(106.690, 10.770, 106.698, 10.778, 4326)',
      starter: 'CREATE INDEX idx_bsp_spg ON bench_sp USING spgist ();\n',
      solution: 'CREATE INDEX idx_bsp_spg ON bench_sp USING spgist (geom);',
      explanation: 'So sánh trực tiếp GiST vs SP-GiST bằng `EXPLAIN ANALYZE` giúp chọn index tối ưu cho từng tập điểm thực tế.'
    },
    {
      id: 'G7-H3', level: 7, diff: 'hard', type: 'query', orderMatters: true,
      title: '[EXPLAIN JSON] Đọc kế hoạch Spatial Plan tìm node bị loại quá nhiều dòng',
      tags: ['EXPLAIN JSON', 'JSONB'],
      tables: [],
      prompt: 'Cho mảng JSON mẫu mô phỏng 3 node từ `EXPLAIN (ANALYZE, FORMAT JSON)`:\n- Trích `node_type`, `rel_name`, `removed_rows` (`COALESCE((n->>\'Rows Removed by Filter\')::int, 0)`), `actual_rows`.\n- Chỉ giữ các node có **`node_type = \'Seq Scan\'` và `removed_rows > 1000`**.\n- Sắp xếp: `removed_rows DESC`.',
      edgeCases: 'Đây là dấu hiệu rõ nhất cho thấy truy vấn không gian đang quên GiST Index hoặc dùng nhầm `ST_Distance <= r`!',
      hints: ['FROM sample, jsonb_array_elements(doc) AS n'],
      starter: `WITH sample AS (\n  SELECT '[\n    {"Node Type":"Seq Scan","Relation Name":"delivery_pings","Actual Rows":18,"Rows Removed by Filter":2982},\n    {"Node Type":"Index Scan","Relation Name":"facilities","Actual Rows":4,"Rows Removed by Filter":0},\n    {"Node Type":"Seq Scan","Relation Name":"roads","Actual Rows":2,"Rows Removed by Filter":5}\n  ]'::jsonb AS doc\n)\n`,
      solution: `WITH sample AS (\n  SELECT '[\n    {"Node Type":"Seq Scan","Relation Name":"delivery_pings","Actual Rows":18,"Rows Removed by Filter":2982},\n    {"Node Type":"Index Scan","Relation Name":"facilities","Actual Rows":4,"Rows Removed by Filter":0},\n    {"Node Type":"Seq Scan","Relation Name":"roads","Actual Rows":2,"Rows Removed by Filter":5}\n  ]'::jsonb AS doc\n)\nSELECT n->>'Node Type' AS node_type,\n  n->>'Relation Name' AS rel_name,\n  COALESCE((n->>'Rows Removed by Filter')::int, 0) AS removed_rows,\n  (n->>'Actual Rows')::int AS actual_rows\nFROM sample, jsonb_array_elements(doc) AS n\nWHERE n->>'Node Type' = 'Seq Scan'\n  AND COALESCE((n->>'Rows Removed by Filter')::int, 0) > 1000\nORDER BY removed_rows DESC;`,
      explanation: 'Khi `Rows Removed by Filter` gấp hàng trăm lần `Actual Rows` trên `Seq Scan`, hãy kiểm tra ngay GiST Index + `ST_DWithin`.'
    },
    {
      id: 'G7-C1', level: 7, diff: 'combo', type: 'query', orderMatters: true,
      title: '[ST_Subdivide] So sánh bbox gọn trước & sau khi chặt nhỏ đa giác gộp',
      tags: ['ST_Subdivide', 'ST_Envelope', 'Optimization'],
      tables: ['wards'],
      prompt: 'Gộp 3 phường **`ward_id IN (1, 2, 3)`** (`ST_Union`) và chặt nhỏ bằng **`ST_Subdivide(..., 6)`**.\n- Trả về đúng **1 dòng** kiểm chứng hiệu quả cắt nhỏ bounding box:\n  - `tile_cnt`: số mảnh tạo ra.\n  - `sum_tile_km2`: tổng diện tích các mảnh (`ROUND((SUM(ST_Area(tile::geography)) / 1000000.0)::numeric, 2)` — bảo toàn 100% diện tích!).\n  - `max_pts`: số đỉnh lớn nhất trên mỗi mảnh (`<= 6`).',
      edgeCases: 'Tổng diện tích sau `ST_Subdivide` bằng y hệt diện tích polygon gốc nhưng mỗi mảnh gọn hơn nhiều để ăn GiST Index!',
      hints: ['WITH u AS (SELECT ST_Union(geom) AS g FROM wards WHERE ward_id IN (1, 2, 3)), t AS (SELECT ST_Subdivide(g, 6) AS tile FROM u)'],
      starter: 'WITH u AS (\n  SELECT ST_Union(geom) AS g FROM wards WHERE ward_id IN (1, 2, 3)\n)\n',
      solution: `WITH u AS (\n  SELECT ST_Union(geom) AS g FROM wards WHERE ward_id IN (1, 2, 3)\n),\nt AS (\n  SELECT ST_Subdivide(g, 6) AS tile FROM u\n)\nSELECT COUNT(*)::int AS tile_cnt,\n  ROUND((SUM(ST_Area(tile::geography)) / 1000000.0)::numeric, 2) AS sum_tile_km2,\n  MAX(ST_NPoints(tile))::int AS max_pts\nFROM t;`,
      explanation: 'Với polygon hình chữ L/U hoặc ranh giới quốc gia, `ST_Subdivide` thu gọn hàng chục lần diện tích thừa của bbox!'
    },
    {
      id: 'G7-C2', level: 7, diff: 'combo', type: 'query', orderMatters: true,
      title: '[Audit] Tìm các lớp hình học CHƯA có GiST / SP-GiST Index',
      tags: ['geometry_columns', 'pg_indexes', 'Audit'],
      tables: ['delivery_pings', 'raw_poi_dirty'],
      prompt: 'Truy vấn `geometry_columns` (`f_table_schema = \'public\'`) kết hợp `NOT EXISTS` trên `pg_indexes` tìm các bảng hình học **CHƯA có cả GiST lẫn SP-GiST** (`indexdef ~* \'USING (gist|spgist)\'`):\n- Cột cần trả về: `table_name` (`g.f_table_name`), `geom_col` (`g.f_geometry_column`), `srid`.\n- Sắp xếp: `table_name ASC`.',
      edgeCases: 'Trong `gis_roadmap`, chỉ có **`delivery_pings`** (3.000 dòng!) chưa được đánh Spatial Index.',
      hints: ["AND i.indexdef ~* 'USING (gist|spgist)'"],
      starter: "SELECT g.f_table_name AS table_name, g.f_geometry_column AS geom_col, g.srid\nFROM geometry_columns g\nWHERE g.f_table_schema = 'public'\n",
      solution: `SELECT g.f_table_name AS table_name, g.f_geometry_column AS geom_col, g.srid\nFROM geometry_columns g\nWHERE g.f_table_schema = 'public'\n  AND NOT EXISTS (\n    SELECT 1 FROM pg_indexes i\n    WHERE i.schemaname = 'public'\n      AND i.tablename = g.f_table_name\n      AND i.indexdef ~* 'USING (gist|spgist)'\n  )\nORDER BY table_name ASC;`,
      explanation: 'Chạy query audit này định kỳ giúp phát hiện bảng lớn vừa tạo mới bị quên đánh Spatial Index.'
    },
    {
      id: 'G7-R1', level: 7, diff: 'real', type: 'plan', noOuterTx: true,
      noSeqScanOn: 'ph_dp_bench', mustUseIndex: true,
      title: '[Thực tế] Tối ưu truy vấn bán kính 300m trên delivery_pings (Excel L7)',
      tags: ['GiST', 'geography', 'ST_DWithin'],
      tables: ['delivery_pings'],
      prompt: '[Bài thực tế theo PostGIS Excel Level 7] Bản sao `ph_dp_bench` chứa toàn bộ **3.000 điểm `delivery_pings`**. Truy vấn tìm ping giao hàng trong bán kính **`300` mét** quanh Hub (`106.7009, 10.7769`) bằng `ST_DWithin(geom::geography, ..., 300)` đang bị **`Seq Scan`**!\n- Hãy thiết kế **Expression GiST Index** trên `((geom::geography))` cho `ph_dp_bench` để xóa hoàn toàn `Seq Scan`!',
      edgeCases: 'Dùng `USING gist ((geom::geography))` (đừng đánh nhầm `(geom)` trần!).',
      hints: ['CREATE INDEX idx_dpb_geog ON ph_dp_bench USING gist ((geom::geography));'],
      setupSql: 'CREATE TEMP TABLE ph_dp_bench AS SELECT ping_id, shipper_id, recorded_at, geom FROM delivery_pings; ANALYZE ph_dp_bench;',
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.ph_dp_bench;',
      targetQuery: 'SELECT ping_id, shipper_id FROM ph_dp_bench WHERE ST_DWithin(geom::geography, ST_SetSRID(ST_MakePoint(106.7009, 10.7769), 4326)::geography, 300)',
      starter: 'CREATE INDEX idx_dpb_geog ON ph_dp_bench USING gist (());\n',
      solution: 'CREATE INDEX idx_dpb_geog ON ph_dp_bench USING gist ((geom::geography));',
      explanation: 'Tối ưu thực chiến trên dữ liệu GPS thật: khớp chính xác expression trong `ST_DWithin(geom::geography, ...)`.'
    },
    {
      id: 'G7-R2', level: 7, diff: 'real', type: 'query', orderMatters: true,
      title: '[Thực tế] KNN Top-5 tài xế GPS gần Chợ Bến Thành nhất (delivery_pings)',
      tags: ['KNN', '<->', 'ST_Distance'],
      tables: ['delivery_pings', 'facilities'],
      prompt: 'Từ **3.000 bản tin `delivery_pings`**, hãy tìm **5 điểm GPS gần Chợ Bến Thành (`fac_id = 4`) nhất** bằng toán tử KNN `<->`:\n- Cột cần trả về:\n  - `ping_id`, `shipper_id`\n  - `dist_m`: `ROUND(ST_Distance(p.geom::geography, f.geom::geography)::numeric, 1)`.\n- Sắp xếp: `p.geom::geography <-> f.geom::geography ASC, p.ping_id ASC` và **`LIMIT 5`**.',
      edgeCases: 'Luôn thêm `p.ping_id ASC` để thứ tự ổn định nếu 2 ping trùng khoảng cách.',
      hints: ['ORDER BY p.geom::geography <-> f.geom::geography ASC, p.ping_id ASC LIMIT 5'],
      starter: 'SELECT p.ping_id, p.shipper_id\nFROM delivery_pings p\nJOIN facilities f ON f.fac_id = 4\n',
      solution: `SELECT p.ping_id, p.shipper_id,\n  ROUND(ST_Distance(p.geom::geography, f.geom::geography)::numeric, 1) AS dist_m\nFROM delivery_pings p\nJOIN facilities f ON f.fac_id = 4\nORDER BY p.geom::geography <-> f.geom::geography ASC, p.ping_id ASC\nLIMIT 5;`,
      explanation: 'Mẫu core của mọi app điều phối tài xế (Grab/ShopeeFood): tìm Top-K tài xế gần khách nhất.'
    },

    /* ================= LEVEL 8: 3D, LINEAR REFERENCING & RASTER CONCEPTS (13 bài) ================= */
    {
      id: 'G8-E1', level: 8, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Nâng điểm 2D lên 3D bằng ST_Force3D (cao độ Z = 12.5m)',
      tags: ['ST_Force3D', 'ST_Z', '3D'],
      tables: ['facilities'],
      prompt: 'Với 3 địa điểm **`fac_id IN (1, 2, 3)`**, hãy nâng tọa độ lên không gian 3D bằng **`ST_Force3D(geom, 12.5)`**:\n- Cột cần trả về:\n  - `fac_id`, `fac_name`\n  - `dim`: `ST_CoordDim(ST_Force3D(geom, 12.5))::int`\n  - `elev_z`: `ROUND(ST_Z(ST_Force3D(geom, 12.5))::numeric, 1)`\n- Sắp xếp: `fac_id ASC`.',
      edgeCases: 'Mặc định `ST_Force3D(geom)` gán `Z = 0`; truyền tham số thứ 2 để đặt cao độ cụ thể!',
      hints: ['ST_Force3D(geom, 12.5)'],
      starter: 'SELECT fac_id, fac_name\nFROM facilities\nWHERE fac_id IN (1, 2, 3)\n',
      solution: `SELECT fac_id, fac_name,\n  ST_CoordDim(ST_Force3D(geom, 12.5))::int AS dim,\n  ROUND(ST_Z(ST_Force3D(geom, 12.5))::numeric, 1) AS elev_z\nFROM facilities\nWHERE fac_id IN (1, 2, 3)\nORDER BY fac_id ASC;`,
      explanation: 'Dùng để gắn cao độ tầng hầm/tầng thượng/mực nước ngập cho dữ liệu GIS 3D.'
    },
    {
      id: 'G8-E2', level: 8, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Tìm trung điểm tuyến đường bằng ST_LineInterpolatePoint(0.5)',
      tags: ['ST_LineInterpolatePoint', 'LRS'],
      tables: ['roads'],
      prompt: 'Với 3 tuyến đường **`road_id IN (1, 2, 3)`**, hãy tìm điểm nằm **chính giữa chiều dài (`fraction = 0.5`)** bằng **`ST_LineInterpolatePoint(geom, 0.5)`**:\n- Cột cần trả về: `road_id`, `road_name`, `mid_wkt` (`ST_AsText(...)`), `mid_geom` *(xem trên **`Bản đồ`**!)*.\n- Sắp xếp: `road_id ASC`.',
      edgeCases: 'Khác `ST_Centroid`, điểm của `ST_LineInterpolatePoint` **luôn nằm ngay trên đường cong/gấp khúc**!',
      hints: ['ST_LineInterpolatePoint(geom, 0.5)'],
      starter: 'SELECT road_id, road_name\nFROM roads\nWHERE road_id IN (1, 2, 3)\n',
      solution: `SELECT road_id, road_name,\n  ST_AsText(ST_LineInterpolatePoint(geom, 0.5)) AS mid_wkt,\n  ST_LineInterpolatePoint(geom, 0.5) AS mid_geom\nFROM roads\nWHERE road_id IN (1, 2, 3)\nORDER BY road_id ASC;`,
      explanation: '`ST_LineInterpolatePoint` là công cụ cơ bản để đặt nhãn hoặc cột đèn/biển báo dọc tuyến đường.'
    },
    {
      id: 'G8-E3', level: 8, diff: 'easy', type: 'query', orderMatters: true,
      title: 'Xác định tỷ lệ vị trí điểm dọc tuyến (ST_LineLocatePoint)',
      tags: ['ST_LineLocatePoint', 'LRS'],
      tables: ['roads', 'facilities'],
      prompt: 'Chiếu vị trí **Chợ Bến Thành (`fac_id = 4`)** lên tuyến **`Võ Văn Kiệt (road_id = 5)`** và **`Lê Duẩn (road_id = 2)`** bằng **`ST_LineLocatePoint(r.geom, f.geom)`**:\n- Cột cần trả về: `road_id`, `road_name`, `frac_pos` (`ROUND(ST_LineLocatePoint(r.geom, f.geom)::numeric, 3)` — giá trị trong `[0, 1]`).\n- Sắp xếp: `road_id ASC`.',
      edgeCases: '`0.0` = đầu tuyến, `1.0` = cuối tuyến; nhân với tổng chiều dài tuyến sẽ ra ngay số mét lý trình!',
      hints: ['ROUND(ST_LineLocatePoint(r.geom, f.geom)::numeric, 3) AS frac_pos'],
      starter: 'SELECT r.road_id, r.road_name\nFROM roads r\nJOIN facilities f ON f.fac_id = 4\nWHERE r.road_id IN (2, 5)\n',
      solution: `SELECT r.road_id, r.road_name,\n  ROUND(ST_LineLocatePoint(r.geom, f.geom)::numeric, 3) AS frac_pos\nFROM roads r\nJOIN facilities f ON f.fac_id = 4\nWHERE r.road_id IN (2, 5)\nORDER BY r.road_id ASC;`,
      explanation: 'Nền tảng của Linear Referencing: biến tọa độ `(lon, lat)` thành `(mã_tuyến, vị_trí_km)`.'
    },
    {
      id: 'G8-M1', level: 8, diff: 'medium', type: 'query', orderMatters: true,
      title: 'So sánh khoảng cách 2D (ST_Distance) vs 3D (ST_3DDistance) trong UTM 32648',
      tags: ['ST_3DDistance', 'UTM 32648', '3D'],
      tables: [],
      prompt: 'Cho 2 điểm drone trong hệ **`UTM 32648` (mét)**: `A(685000, 1191000, 0)` và `B(685400, 1191000, 300)` *(tam giác vuông Pytago `300 - 400 - 500`!)*.\n- Cột cần trả về (1 dòng):\n  - `dist_2d_m`: `ROUND(ST_Distance(a, b)::numeric, 1)` *(ra `400.0`)*\n  - `dist_3d_m`: `ROUND(ST_3DDistance(a, b)::numeric, 1)` *(ra `500.0`)*',
      edgeCases: 'Khoảng cách 2D bỏ qua hoàn toàn độ cao `Z`!',
      hints: ['ST_SetSRID(ST_MakePoint(685400, 1191000, 300), 32648)'],
      starter: 'WITH pts AS (\n  SELECT ST_SetSRID(ST_MakePoint(685000, 1191000, 0), 32648) AS a,\n         ST_SetSRID(ST_MakePoint(685400, 1191000, 300), 32648) AS b\n)\n',
      solution: `WITH pts AS (\n  SELECT ST_SetSRID(ST_MakePoint(685000, 1191000, 0), 32648) AS a,\n         ST_SetSRID(ST_MakePoint(685400, 1191000, 300), 32648) AS b\n)\nSELECT ROUND(ST_Distance(a, b)::numeric, 1) AS dist_2d_m,\n  ROUND(ST_3DDistance(a, b)::numeric, 1) AS dist_3d_m\nFROM pts;`,
      explanation: 'Với bay UAV, đường ống dốc hay dây cáp, bắt buộc dùng `ST_3DDistance` trên hệ mét UTM!'
    },
    {
      id: 'G8-M2', level: 8, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Cắt đoạn giữa tuyến đường [25% → 75%] bằng ST_LineSubstring',
      tags: ['ST_LineSubstring', 'ST_Length', 'LRS'],
      tables: ['roads'],
      prompt: 'Trích đoạn giữa từ **`0.25` đến `0.75`** của tuyến **`Điện Biên Phủ (road_id = 4)`** bằng **`ST_LineSubstring`**:\n- Cột cần trả về (1 dòng):\n  - `road_name`\n  - `full_len_m`: `ROUND(ST_Length(geom::geography)::numeric, 1)`\n  - `sub_len_m`: `ROUND(ST_Length(ST_LineSubstring(geom, 0.25, 0.75)::geography)::numeric, 1)`\n  - `sub_geom`: `ST_LineSubstring(geom, 0.25, 0.75)` *(xem đoạn cắt trên **`Bản đồ`**!)*',
      edgeCases: 'Đoạn `[0.25, 0.75]` luôn có độ dài đúng bằng `50%` tuyến gốc.',
      hints: ['ST_LineSubstring(geom, 0.25, 0.75)'],
      starter: 'SELECT road_name\nFROM roads\nWHERE road_id = 4;\n',
      solution: `SELECT road_name,\n  ROUND(ST_Length(geom::geography)::numeric, 1) AS full_len_m,\n  ROUND(ST_Length(ST_LineSubstring(geom, 0.25, 0.75)::geography)::numeric, 1) AS sub_len_m,\n  ST_LineSubstring(geom, 0.25, 0.75) AS sub_geom\nFROM roads\nWHERE road_id = 4;`,
      explanation: 'Dùng nhiều trong bảo trì giao thông để đánh dấu chính xác đoạn đường đang sửa chữa/kẹt xe.'
    },
    {
      id: 'G8-M3', level: 8, diff: 'medium', type: 'query', orderMatters: true,
      title: 'Gắn thước đo lý trình mét (M) lên tuyến đường bằng ST_AddMeasure',
      tags: ['ST_AddMeasure', 'ST_M', 'LRS'],
      tables: ['roads'],
      prompt: 'Chiếu tuyến **`Hai Bà Trưng (road_id = 3)`** sang **`UTM 32648`** rồi gắn chiều **`M`** chạy từ `0` tới tổng chiều dài mét thực của tuyến bằng **`ST_AddMeasure(g, 0, ST_Length(g))`**:\n- Cột cần trả về (1 dòng):\n  - `road_name`\n  - `dim`: `ST_CoordDim(m_geom)::int` *(sẽ là `3` — `XYM`!)*\n  - `m_start`: `ROUND(ST_M(ST_StartPoint(m_geom))::numeric, 1)`\n  - `m_end`: `ROUND(ST_M(ST_EndPoint(m_geom))::numeric, 1)`',
      edgeCases: 'Chiều `M` có thể lưu mét lý trình, timestamp hành trình GPS, hoặc áp suất ống!',
      hints: ['ST_AddMeasure(g, 0, ST_Length(g)) AS m_geom'],
      starter: 'WITH r AS (\n  SELECT road_name, ST_Transform(geom, 32648) AS g FROM roads WHERE road_id = 3\n)\n',
      solution: `WITH r AS (\n  SELECT road_name, ST_Transform(geom, 32648) AS g FROM roads WHERE road_id = 3\n),\nm AS (\n  SELECT road_name, ST_AddMeasure(g, 0, ST_Length(g)) AS m_geom FROM r\n)\nSELECT road_name,\n  ST_CoordDim(m_geom)::int AS dim,\n  ROUND(ST_M(ST_StartPoint(m_geom))::numeric, 1) AS m_start,\n  ROUND(ST_M(ST_EndPoint(m_geom))::numeric, 1) AS m_end\nFROM m;`,
      explanation: 'Sau khi gắn `M` bằng `ST_AddMeasure`, bạn có thể tra vị trí theo mốc mét bằng `ST_LocateAlong`.'
    },
    {
      id: 'G8-H1', level: 8, diff: 'hard', type: 'query', orderMatters: true,
      title: 'Định vị chính xác mốc lý trình M = 350m bằng ST_LocateAlong',
      tags: ['ST_LocateAlong', 'ST_AddMeasure', 'LRS'],
      tables: ['roads'],
      prompt: 'Trên tuyến **`Lê Duẩn (road_id = 2)`** (chiếu `UTM 32648`, gắn `ST_AddMeasure(g, 0, ST_Length(g))`), hãy xác định **điểm tọa độ tại đúng mốc `350` mét** bằng **`ST_LocateAlong(m_geom, 350)`**:\n- Cột cần trả về (1 dòng):\n  - `road_name`\n  - `m_val`: `ROUND(ST_M(ST_GeometryN(pt, 1))::numeric, 1)` *(ra `350.0`)*\n  - `lon_lat_wkt`: `ST_AsText(ST_Transform(ST_Force2D(ST_GeometryN(pt, 1)), 4326))`',
      edgeCases: '`ST_LocateAlong` trả về `MultiPoint` (do 1 tuyến có thể đi qua mốc `M` nhiều lần!) nên nhớ lấy `ST_GeometryN(pt, 1)`.',
      hints: ['ST_LocateAlong(m_geom, 350) AS pt'],
      starter: 'WITH m AS (\n  SELECT road_name, ST_AddMeasure(ST_Transform(geom, 32648), 0, ST_Length(ST_Transform(geom, 32648))) AS m_geom\n  FROM roads WHERE road_id = 2\n)\n',
      solution: `WITH m AS (\n  SELECT road_name,\n    ST_AddMeasure(ST_Transform(geom, 32648), 0, ST_Length(ST_Transform(geom, 32648))) AS m_geom\n  FROM roads WHERE road_id = 2\n),\np AS (\n  SELECT road_name, ST_GeometryN(ST_LocateAlong(m_geom, 350), 1) AS pt FROM m\n)\nSELECT road_name,\n  ROUND(ST_M(pt)::numeric, 1) AS m_val,\n  ST_AsText(ST_Transform(ST_Force2D(pt), 4326)) AS lon_lat_wkt\nFROM p;`,
      explanation: 'Tự động quy đổi biên bản *"sự cố tại Km 0+350"* thành điểm chính xác để vẽ lên bản đồ WebGIS.'
    },
    {
      id: 'G8-H2', level: 8, diff: 'hard', type: 'query', orderMatters: true,
      title: 'Cắt đoạn thi công [M = 200m → 600m] bằng ST_LocateBetween',
      tags: ['ST_LocateBetween', 'LRS'],
      tables: ['roads'],
      prompt: 'Trên tuyến **`Điện Biên Phủ (road_id = 4)`** (chiếu `UTM 32648`, gắn `M = 0..length`), dùng **`ST_LocateBetween(m_geom, 200, 600)`** cắt đúng đoạn **400 mét** từ mốc `200m` đến `600m`:\n- Cột cần trả về (1 dòng):\n  - `road_name`\n  - `seg_len_m`: `ROUND(ST_Length(seg)::numeric, 1)` *(đúng `400.0`!)*\n  - `seg_type`: `ST_GeometryType(seg)`',
      edgeCases: 'Nhớ dùng `ST_Length` trên `UTM 32648` (không cast `::geography` lên `32648`!).',
      hints: ['ST_LocateBetween(m_geom, 200, 600) AS seg'],
      starter: 'WITH m AS (\n  SELECT road_name, ST_AddMeasure(ST_Transform(geom, 32648), 0, ST_Length(ST_Transform(geom, 32648))) AS m_geom\n  FROM roads WHERE road_id = 4\n)\n',
      solution: `WITH m AS (\n  SELECT road_name,\n    ST_AddMeasure(ST_Transform(geom, 32648), 0, ST_Length(ST_Transform(geom, 32648))) AS m_geom\n  FROM roads WHERE road_id = 4\n),\ns AS (\n  SELECT road_name, ST_LocateBetween(m_geom, 200, 600) AS seg FROM m\n)\nSELECT road_name,\n  ROUND(ST_Length(seg)::numeric, 1) AS seg_len_m,\n  ST_GeometryType(seg) AS seg_type\nFROM s;`,
      explanation: '`ST_LocateBetween` là công cụ chủ lực để quản lý ranh giới đoạn đường sạt lở, rải nhựa hoặc phân luồng thi công.'
    },
    {
      id: 'G8-H3', level: 8, diff: 'hard', type: 'query', orderMatters: true,
      title: 'Phân biệt giao cắt 2D vs 3D (ST_Intersects vs ST_3DIntersects)',
      tags: ['ST_3DIntersects', 'ST_3DDistance', '3D'],
      tables: [],
      prompt: 'Cho 2 tuyến cáp/cầu vượt cắt chéo hình chữ `+` trên mặt phẳng 2D (`UTM 32648`), nhưng tuyến 1 ở độ cao **`Z = 0m`**, tuyến 2 ở độ cao **`Z = 15m`**:\n- `l1 = LINESTRING Z (0 50 0, 100 50 0)` (SRID `32648`)\n- `l2 = LINESTRING Z (50 0 15, 50 100 15)` (SRID `32648`)\n- Trả về 1 dòng:\n  - `hit_2d`: `ST_Intersects(l1, l2)` *(ra `true`)*\n  - `hit_3d`: `ST_3DIntersects(l1, l2)` *(ra `false`!)*\n  - `clearance_m`: `ROUND(ST_3DDistance(l1, l2)::numeric, 1)` *(khoảng hở an toàn = `15.0`m)*',
      edgeCases: 'Phân tích cầu vượt/đường dây điện/drone bắt buộc dùng **`ST_3DIntersects`**, không dùng `ST_Intersects` 2D!',
      hints: ['ST_3DIntersects(l1, l2) AS hit_3d'],
      starter: "WITH lines AS (\n  SELECT ST_GeomFromText('LINESTRING Z (0 50 0, 100 50 0)', 32648) AS l1,\n         ST_GeomFromText('LINESTRING Z (50 0 15, 50 100 15)', 32648) AS l2\n)\n",
      solution: `WITH lines AS (\n  SELECT ST_GeomFromText('LINESTRING Z (0 50 0, 100 50 0)', 32648) AS l1,\n         ST_GeomFromText('LINESTRING Z (50 0 15, 50 100 15)', 32648) AS l2\n)\nSELECT ST_Intersects(l1, l2) AS hit_2d,\n  ST_3DIntersects(l1, l2) AS hit_3d,\n  ROUND(ST_3DDistance(l1, l2)::numeric, 1) AS clearance_m\nFROM lines;`,
      explanation: 'Minh họa kinh điển vì sao dữ liệu đa tầng (đường ngầm/mặt đất/cầu vượt) không thể chỉ kiểm va chạm 2D.'
    },
    {
      id: 'G8-C1', level: 8, diff: 'combo', type: 'query', orderMatters: true,
      title: 'Rải 5 cột mốc đều nhau dọc phố Nguyễn Huệ (generate_series + Interpolate)',
      tags: ['generate_series', 'ST_LineInterpolatePoint', 'Map'],
      tables: ['roads'],
      prompt: 'Rải **5 điểm mốc** cách đều (`0, 25, 50, 75, 100%`) dọc tuyến **`Nguyễn Huệ (road_id = 1)`**:\n- Sinh `k` từ `0..4` bằng `generate_series(0, 4) AS k`.\n- `frac = k / 4.0`.\n- Cột cần trả về: `milestone_id` (`k + 1`), `pct` (`k * 25`), `pt_geom` (`ST_LineInterpolatePoint(r.geom, k / 4.0)` — xem trên **`Bản đồ`**!).\n- Sắp xếp: `milestone_id ASC`.',
      edgeCases: 'Chia cho `4.0` (không phải `4`!) để tránh chia nguyên `1 / 4 = 0`!',
      hints: ['ST_LineInterpolatePoint(r.geom, k / 4.0) AS pt_geom'],
      starter: 'SELECT k + 1 AS milestone_id, k * 25 AS pct\nFROM roads r\nCROSS JOIN generate_series(0, 4) AS k\nWHERE r.road_id = 1\n',
      solution: `SELECT (k + 1)::int AS milestone_id,\n  (k * 25)::int AS pct,\n  ST_LineInterpolatePoint(r.geom, k / 4.0) AS pt_geom\nFROM roads r\nCROSS JOIN generate_series(0, 4) AS k\nWHERE r.road_id = 1\nORDER BY milestone_id ASC;`,
      explanation: 'Mẫu rải điểm cảm biến, trụ đèn chiếu sáng hoặc sample điểm lấy độ cao DEM đều dọc tuyến.'
    },
    {
      id: 'G8-C2', level: 8, diff: 'combo', type: 'query', orderMatters: true,
      title: '[Raster Concept] Mô phỏng trích độ cao pixel (ST_Value) tại 2 điểm',
      tags: ['Raster Concept', 'ST_Intersects'],
      tables: [],
      prompt: '*(Mô phỏng nguyên lý `ST_Value(raster, point)` bằng 2 ô pixel vuông `VALUES` vì WASM chưa bật `postgis_raster`)*:\n- Nối mỗi điểm `pts(id, geom)` với ô lưới `dem_cells(cell_id, elev_m, geom)` mà nó nằm trong (`ST_Intersects`).\n- Cột cần trả về: `id`, `cell_id`, `elev_m`.\n- Sắp xếp: `id ASC`.',
      edgeCases: 'Trên PostgreSQL Server có `postgis_raster`, câu này rút gọn còn đúng 1 hàm: `ST_Value(r.rast, p.geom)`.',
      hints: ['JOIN dem_cells d ON ST_Intersects(d.geom, p.geom)'],
      starter: `WITH dem_cells(cell_id, elev_m, geom) AS (\n  VALUES\n    ('C1', 1.8, ST_MakeEnvelope(106.69, 10.77, 106.70, 10.78, 4326)),\n    ('C2', 4.5, ST_MakeEnvelope(106.70, 10.77, 106.71, 10.78, 4326))\n),\npts(id, geom) AS (\n  VALUES\n    (1, ST_SetSRID(ST_MakePoint(106.695, 10.775), 4326)),\n    (2, ST_SetSRID(ST_MakePoint(106.705, 10.775), 4326))\n)\n`,
      solution: `WITH dem_cells(cell_id, elev_m, geom) AS (\n  VALUES\n    ('C1', 1.8, ST_MakeEnvelope(106.69, 10.77, 106.70, 10.78, 4326)),\n    ('C2', 4.5, ST_MakeEnvelope(106.70, 10.77, 106.71, 10.78, 4326))\n),\npts(id, geom) AS (\n  VALUES\n    (1, ST_SetSRID(ST_MakePoint(106.695, 10.775), 4326)),\n    (2, ST_SetSRID(ST_MakePoint(106.705, 10.775), 4326))\n)\nSELECT p.id, d.cell_id, d.elev_m\nFROM pts p\nJOIN dem_cells d ON ST_Intersects(d.geom, p.geom)\nORDER BY p.id ASC;`,
      explanation: 'Hiểu bản chất lưới pixel có giá trị (DEM) giúp chuyển sang `postgis_raster` hoặc Python `rasterio` cực nhanh.'
    },
    {
      id: 'G8-R1', level: 8, diff: 'real', type: 'query', orderMatters: true,
      title: '[Thực tế] Quy đổi tọa độ tiện ích sang lý trình mét trên Hai Bà Trưng (3)',
      tags: ['ST_LineLocatePoint', 'ST_DWithin', 'LRS'],
      tables: ['roads', 'facilities'],
      prompt: 'Với tuyến **`Hai Bà Trưng (road_id = 3)`**, tìm các địa điểm `facilities` nằm trong hành lang **`400` mét** hai bên đường (`ST_DWithin`), sau đó tính **lý trình dọc tuyến (`chainage_m`)** và **độ lệch khỏi tim đường (`offset_m`)**:\n- `chainage_m`: `ROUND((ST_LineLocatePoint(r.geom, f.geom) * ST_Length(r.geom::geography))::numeric, 1)`.\n- `offset_m`: `ROUND(ST_Distance(r.geom::geography, f.geom::geography)::numeric, 1)`.\n- Cột cần trả về: `fac_id`, `fac_name`, `chainage_m`, `offset_m`.\n- Sắp xếp: `chainage_m ASC, fac_id ASC`.',
      edgeCases: 'Loại `NULL` và `EMPTY` trên `facilities`.',
      hints: ['ST_LineLocatePoint(r.geom, f.geom) * ST_Length(r.geom::geography)'],
      starter: 'SELECT f.fac_id, f.fac_name\nFROM facilities f\nJOIN roads r ON r.road_id = 3\n',
      solution: `SELECT f.fac_id, f.fac_name,\n  ROUND((ST_LineLocatePoint(r.geom, f.geom) * ST_Length(r.geom::geography))::numeric, 1) AS chainage_m,\n  ROUND(ST_Distance(r.geom::geography, f.geom::geography)::numeric, 1) AS offset_m\nFROM facilities f\nJOIN roads r ON r.road_id = 3\nWHERE f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\n  AND ST_DWithin(r.geom::geography, f.geom::geography, 400)\nORDER BY chainage_m ASC, f.fac_id ASC;`,
      explanation: 'Tự động lập bảng tài sản đô thị / biển báo / cửa hàng sắp theo đúng hướng tuyến từ đầu tới cuối!'
    },
    {
      id: 'G8-R2', level: 8, diff: 'real', type: 'query', orderMatters: true,
      title: '[Thực tế] Mô phỏng ST_SummaryStats & ngưỡng rủi ro ngập từ lưới DEM',
      tags: ['Raster Concept', 'FILTER', 'Stats'],
      tables: [],
      prompt: 'Từ lưới cao độ giả lập `dem_px(elev_m)` (6 pixel, có 1 pixel **`NoData` biểu diễn bằng `NULL`**), hãy lập **1 dòng thống kê** giống `ST_SummaryStats` + đếm pixel có nguy cơ ngập (`elev_m < 2.0`):\n- `valid_cnt`: số pixel khác `NULL` (`COUNT(elev_m)`).\n- `min_elev`: `MIN(elev_m)`.\n- `max_elev`: `MAX(elev_m)`.\n- `mean_elev`: `ROUND(AVG(elev_m)::numeric, 2)`.\n- `flood_risk_px`: số pixel có `elev_m < 2.0`.',
      edgeCases: 'Trên Raster thật, nhớ luôn bỏ qua giá trị `NoData` (ở SQL là `NULL`) trước khi tính trung bình!',
      hints: ['COUNT(elev_m) AS valid_cnt, COUNT(*) FILTER (WHERE elev_m < 2.0) AS flood_risk_px'],
      starter: 'WITH dem_px(elev_m) AS (\n  VALUES (1.2), (1.8), (2.5), (3.4), (4.1), (NULL::numeric)\n)\n',
      solution: `WITH dem_px(elev_m) AS (\n  VALUES (1.2), (1.8), (2.5), (3.4), (4.1), (NULL::numeric)\n)\nSELECT COUNT(elev_m)::int AS valid_cnt,\n  MIN(elev_m) AS min_elev,\n  MAX(elev_m) AS max_elev,\n  ROUND(AVG(elev_m)::numeric, 2) AS mean_elev,\n  COUNT(*) FILTER (WHERE elev_m < 2.0)::int AS flood_risk_px\nFROM dem_px;`,
      explanation: 'Cùng logic với `(ST_SummaryStats(rast)).*` trên `postgis_raster` PG Server (bỏ qua `NoData`!).'
    },

    /* ================= LEVEL 9: PYTHON, QGIS & GDAL INTEGRATION (13 bài) ================= */
    {
      id: 'G9-E1', level: 9, diff: 'easy', type: 'state', noOuterTx: true,
      title: '[QGIS] Tạo VIEW ph_qgis_wards sạch để nạp thẳng vào QGIS DB Manager',
      tags: ['VIEW', 'QGIS'],
      tables: ['wards'],
      prompt: 'Tạo `VIEW ph_qgis_wards` phục vụ QGIS đọc trực tiếp lớp ranh giới sạch:\n- Lọc chỉ phường hợp lệ (`ST_IsValid(geom)`).\n- Gồm cột: `ward_id`, `ward_name`, `district`, `population`, `area_km2` (`ROUND((ST_Area(geom::geography)/1000000.0)::numeric, 2)`), `geom`.',
      edgeCases: 'Giữ nguyên `ward_id` (PK ở bảng gốc) & cột `geom` để QGIS vẽ nhanh và identify thuộc tính chuẩn.',
      hints: ['CREATE OR REPLACE VIEW ph_qgis_wards AS SELECT ... FROM wards WHERE ST_IsValid(geom);'],
      cleanupSql: 'DROP VIEW IF EXISTS ph_qgis_wards;',
      verifySql: 'SELECT ward_id, ward_name, area_km2 FROM ph_qgis_wards ORDER BY ward_id;',
      starter: 'CREATE OR REPLACE VIEW ph_qgis_wards AS\n\n',
      solution: `CREATE OR REPLACE VIEW ph_qgis_wards AS\nSELECT ward_id, ward_name, district, population,\n  ROUND((ST_Area(geom::geography) / 1000000.0)::numeric, 2) AS area_km2,\n  geom\nFROM wards\nWHERE ST_IsValid(geom);`,
      explanation: 'Đóng gói logic lọc sạch vào `VIEW` giúp QGIS / ArcGIS / team BI không bao giờ vẽ nhầm polygon tự cắt.'
    },
    {
      id: 'G9-E2', level: 9, diff: 'easy', type: 'query', orderMatters: true,
      title: '[Python CSV] Xuất bảng phẳng (lon, lat, wkt) từ facilities cho Pandas',
      tags: ['Python', 'ST_X', 'ST_AsText'],
      tables: ['facilities'],
      prompt: 'Xuất bảng phẳng để Python **`pandas.read_sql`** đọc không cần cài GeoPandas:\n- Điều kiện lọc: `is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)`.\n- Cột cần trả về: `fac_id`, `fac_name`, `category`, `lon` (`ROUND(ST_X(geom)::numeric, 5)`), `lat` (`ROUND(ST_Y(geom)::numeric, 5)`), `wkt` (`ST_AsText(geom)`).\n- Sắp xếp: `fac_id ASC`.',
      edgeCases: 'Loại dòng `NULL` & `EMPTY` giúp `pandas` / `shapely.wkt.loads()` không bị crash.',
      hints: ['ST_X(geom) AS lon, ST_Y(geom) AS lat, ST_AsText(geom) AS wkt'],
      starter: 'SELECT fac_id, fac_name, category\nFROM facilities\n',
      solution: `SELECT fac_id, fac_name, category,\n  ROUND(ST_X(geom)::numeric, 5) AS lon,\n  ROUND(ST_Y(geom)::numeric, 5) AS lat,\n  ST_AsText(geom) AS wkt\nFROM facilities\nWHERE is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\nORDER BY fac_id ASC;`,
      explanation: 'Rất hữu ích khi xuất báo cáo CSV gọn nhẹ cho pipeline ML/BI không phụ thuộc thư viện GDAL.'
    },
    {
      id: 'G9-E3', level: 9, diff: 'easy', type: 'query', orderMatters: true,
      title: '[GeoPandas] Truy vấn metadata CRS mà read_postgis() cần kiểm tra',
      tags: ['GeoPandas', 'geometry_columns'],
      tables: ['wards', 'roads', 'facilities'],
      prompt: 'Truy vấn `geometry_columns` (`f_table_schema = \'public\'`) kết hợp `spatial_ref_sys` lấy metadata đầy đủ cho Python:\n- Cột cần trả về: `f_table_name`, `f_geometry_column`, `srid`, `auth_name`, `type`.\n- Sắp xếp: `f_table_name ASC`.',
      edgeCases: 'GeoPandas dựa vào `srid` ở đây để gán thuộc tính `gdf.crs` tự động.',
      hints: ['JOIN spatial_ref_sys s ON s.srid = g.srid'],
      starter: 'SELECT g.f_table_name, g.f_geometry_column, g.srid, s.auth_name, g.type\nFROM geometry_columns g\nJOIN spatial_ref_sys s ON s.srid = g.srid\n',
      solution: `SELECT g.f_table_name, g.f_geometry_column, g.srid, s.auth_name, g.type\nFROM geometry_columns g\nJOIN spatial_ref_sys s ON s.srid = g.srid\nWHERE g.f_table_schema = 'public'\nORDER BY g.f_table_name ASC;`,
      explanation: 'Kiểm tra sẵn `auth_name` & `srid` đảm bảo `GeoPandas` và `PyQGIS` đọc đúng hệ tọa độ ngay khi nạp.'
    },
    {
      id: 'G9-M1', level: 9, diff: 'medium', type: 'state', noOuterTx: true,
      title: '[ogr2ogr] Tạo bảng staging linh hoạt geometry(Geometry, 4326) đón Shapefile',
      tags: ['ogr2ogr', 'Staging', 'DDL'],
      tables: [],
      prompt: 'Khi chạy `ogr2ogr` nạp file đối tác trộn lẫn `Point`, `Polygon`, `MultiPolygon`, cột staging cần dùng kiểu chung **`geometry(Geometry, 4326)`**.\n- Tạo bảng tạm `ph_ogr_stage(id INT PRIMARY KEY, name TEXT NOT NULL, category TEXT, geom geometry(Geometry, 4326))`.\n- Nạp 2 dòng mẫu: `(1, \'Điểm Q1\', \'poi\', ST_SetSRID(ST_MakePoint(106.70, 10.77), 4326))` và `(2, \'Vùng Q1\', \'zone\', ST_GeomFromText(\'POLYGON((106.69 10.77, 106.70 10.77, 106.70 10.78, 106.69 10.78, 106.69 10.77))\', 4326))`.',
      edgeCases: 'Tầng staging dùng kiểu rộng `Geometry` để nhận hết; tầng core mới ép chặt `MultiPolygon` / `Point`!',
      hints: ['geom geometry(Geometry, 4326)'],
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.ph_ogr_stage;',
      verifySql: 'SELECT id, name, ST_GeometryType(geom) AS gtype, ST_SRID(geom)::int AS srid FROM ph_ogr_stage ORDER BY id;',
      starter: 'CREATE TEMP TABLE ph_ogr_stage (\n  id INT PRIMARY KEY,\n  name TEXT NOT NULL,\n  category TEXT,\n  geom geometry(Geometry, 4326)\n);\n',
      solution: `CREATE TEMP TABLE ph_ogr_stage (\n  id INT PRIMARY KEY,\n  name TEXT NOT NULL,\n  category TEXT,\n  geom geometry(Geometry, 4326)\n);\nINSERT INTO ph_ogr_stage VALUES\n  (1, 'Điểm Q1', 'poi', ST_SetSRID(ST_MakePoint(106.70, 10.77), 4326)),\n  (2, 'Vùng Q1', 'zone', ST_GeomFromText('POLYGON((106.69 10.77, 106.70 10.77, 106.70 10.78, 106.69 10.78, 106.69 10.77))', 4326));`,
      explanation: 'Thiết kế staging linh hoạt giúp script `ogr2ogr` ít bị gãy giữa chừng khi nguồn đổi từ `Polygon` sang `MultiPolygon`.'
    },
    {
      id: 'G9-M2', level: 9, diff: 'medium', type: 'query', orderMatters: true,
      title: '[Shapely/psycopg] Xuất WKB Hex để Python giải mã nhanh bằng shapely.wkb.loads',
      tags: ['ST_AsBinary', 'Shapely', 'WKB'],
      tables: ['facilities'],
      prompt: 'Với 3 địa điểm **`fac_id IN (1, 2, 3)`**, xuất chuỗi **WKB Hex** (`encode(ST_AsBinary(geom), \'hex\')`) và kiểm tra độ dài chuỗi hex (`length(...)`):\n- Cột cần trả về: `fac_id`, `fac_name`, `hex_len` (`length(encode(ST_AsBinary(geom), \'hex\'))::int`).\n- Sắp xếp: `fac_id ASC`.',
      edgeCases: 'Một `Point 2D` trong WKB luôn chiếm `21 bytes` = **`42` ký tự Hex**!',
      hints: ["length(encode(ST_AsBinary(geom), 'hex'))::int AS hex_len"],
      starter: 'SELECT fac_id, fac_name\nFROM facilities\nWHERE fac_id IN (1, 2, 3)\n',
      solution: `SELECT fac_id, fac_name,\n  length(encode(ST_AsBinary(geom), 'hex'))::int AS hex_len\nFROM facilities\nWHERE fac_id IN (1, 2, 3)\nORDER BY fac_id ASC;`,
      explanation: 'Mọi Point 2D đều có kích thước WKB cố định siêu nhẹ (`21 bytes`), cực nhanh khi truyền qua `psycopg`/`GeoPandas`.'
    },
    {
      id: 'G9-M3', level: 9, diff: 'medium', type: 'query', orderMatters: true,
      title: '[Shapefile Export] Đặt alias cột ≤ 10 ký tự tránh bị ogr2ogr cắt tên',
      tags: ['Shapefile', 'GDAL', 'Alias'],
      tables: ['wards'],
      prompt: 'Định dạng **Shapefile (`.shp`)** giới hạn tên cột **tối đa 10 ký tự** — nếu đặt dài hơn `ogr2ogr` sẽ tự cắt cụt gây trùng cột!\nTừ `wards` (`ST_IsValid`), xuất đúng 4 cột chuẩn Shapefile-safe:\n- `ward_id` (7 ký tự)\n- `ward_name` (9 ký tự)\n- `pop_cnt` (từ `population`, 7 ký tự)\n- `area_km2` (8 ký tự, `ROUND((ST_Area(geom::geography)/1000000.0)::numeric, 2)`)\n- Sắp xếp: `ward_id ASC`.',
      edgeCases: 'Nếu có thể, luôn ưu tiên **GeoPackage (`.gpkg`)** thay cho Shapefile để không bị giới hạn 10 ký tự!',
      hints: ['Đổi alias population AS pop_cnt'],
      starter: 'SELECT ward_id, ward_name, population AS pop_cnt\nFROM wards\nWHERE ST_IsValid(geom)\n',
      solution: `SELECT ward_id, ward_name, population AS pop_cnt,\n  ROUND((ST_Area(geom::geography) / 1000000.0)::numeric, 2) AS area_km2\nFROM wards\nWHERE ST_IsValid(geom)\nORDER BY ward_id ASC;`,
      explanation: 'Lỗi kinh điển khi xuất `.shp` bàn giao: `population_estimate` bị cắt thành `population` hoặc `populati_1`.'
    },
    {
      id: 'G9-H1', level: 9, diff: 'hard', type: 'state', noOuterTx: true,
      title: '[QGIS Choropleth] VIEW ph_qgis_kpi_wards phục vụ tô màu mật độ dân số',
      tags: ['VIEW', 'QGIS', 'KPI'],
      tables: ['wards', 'facilities'],
      prompt: 'Tạo `VIEW ph_qgis_kpi_wards` chuẩn hóa cho QGIS tô màu theo mật độ dân số & số tiện ích:\n- Lọc chỉ phường hợp lệ (`ST_IsValid(w.geom)`).\n- Gồm cột: `ward_id`, `ward_name`, `pop_density` (`ROUND((w.population / (ST_Area(w.geom::geography)/1000000.0))::numeric, 0)`), `fac_cnt` (`COUNT(f.fac_id)::int`, dùng `LEFT JOIN` + `ST_Covers` bỏ `NULL`/`EMPTY`), `geom` (`w.geom`).',
      edgeCases: 'Dùng `GROUP BY w.ward_id, w.ward_name, w.population, w.geom` để không mất cột `geom` trên QGIS!',
      hints: ['LEFT JOIN facilities f ON f.is_active = 1 AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom) AND ST_Covers(w.geom, f.geom)'],
      cleanupSql: 'DROP VIEW IF EXISTS ph_qgis_kpi_wards;',
      verifySql: 'SELECT ward_id, ward_name, pop_density, fac_cnt FROM ph_qgis_kpi_wards ORDER BY pop_density DESC, ward_id ASC;',
      starter: 'CREATE OR REPLACE VIEW ph_qgis_kpi_wards AS\n\n',
      solution: `CREATE OR REPLACE VIEW ph_qgis_kpi_wards AS\nSELECT w.ward_id, w.ward_name,\n  ROUND((w.population / (ST_Area(w.geom::geography) / 1000000.0))::numeric, 0) AS pop_density,\n  COUNT(f.fac_id)::int AS fac_cnt,\n  w.geom\nFROM wards w\nLEFT JOIN facilities f\n  ON f.is_active = 1 AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\n AND ST_Covers(w.geom, f.geom)\nWHERE ST_IsValid(w.geom)\nGROUP BY w.ward_id, w.ward_name, w.population, w.geom;`,
      explanation: 'Tạo View tổng hợp sẵn trong PostGIS giúp QGIS chỉ việc kéo thả, chỉnh màu graduated là ra bản đồ báo cáo!'
    },
    {
      id: 'G9-H2', level: 9, diff: 'hard', type: 'state', noOuterTx: true,
      title: '[psycopg API] Hàm tham số hóa ph_fn_pois_in_bbox chống SQL Injection',
      tags: ['FUNCTION', 'RETURNS TABLE', 'psycopg'],
      tables: ['facilities'],
      prompt: 'Tạo SQL function **`ph_fn_pois_in_bbox(xmin FLOAT, ymin FLOAT, xmax FLOAT, ymax FLOAT)`** để backend Python (`psycopg`) gọi an toàn qua tham số:\n- Trả về `TABLE(fac_id INT, fac_name TEXT, category TEXT)`.\n- Lọc `is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom) AND geom && ST_MakeEnvelope(xmin, ymin, xmax, ymax, 4326)`.\n- Sắp xếp theo `fac_id ASC`.',
      edgeCases: 'Dùng `&& ST_MakeEnvelope(...)` ăn trực tiếp `GiST` Index!',
      hints: ['LANGUAGE sql STABLE AS $$ SELECT ... && ST_MakeEnvelope(xmin, ymin, xmax, ymax, 4326) ... $$;'],
      cleanupSql: 'DROP FUNCTION IF EXISTS ph_fn_pois_in_bbox(FLOAT, FLOAT, FLOAT, FLOAT);',
      verifySql: 'SELECT fac_id, fac_name, category FROM ph_fn_pois_in_bbox(106.690, 10.770, 106.705, 10.785) ORDER BY fac_id;',
      starter: 'CREATE OR REPLACE FUNCTION ph_fn_pois_in_bbox(xmin FLOAT, ymin FLOAT, xmax FLOAT, ymax FLOAT)\nRETURNS TABLE(fac_id INT, fac_name TEXT, category TEXT)\nLANGUAGE sql STABLE AS $$\n  \n$$;\n',
      solution: `CREATE OR REPLACE FUNCTION ph_fn_pois_in_bbox(xmin FLOAT, ymin FLOAT, xmax FLOAT, ymax FLOAT)\nRETURNS TABLE(fac_id INT, fac_name TEXT, category TEXT)\nLANGUAGE sql STABLE AS $$\n  SELECT f.fac_id, f.fac_name, f.category\n  FROM facilities f\n  WHERE f.is_active = 1\n    AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\n    AND f.geom && ST_MakeEnvelope(xmin, ymin, xmax, ymax, 4326)\n  ORDER BY f.fac_id ASC;\n$$;`,
      explanation: 'Python gọi `cur.execute("SELECT * FROM ph_fn_pois_in_bbox(%s,%s,%s,%s)", params)` — sạch, nhanh và 0% nguy cơ SQL Injection.'
    },
    {
      id: 'G9-H3', level: 9, diff: 'hard', type: 'query', orderMatters: true,
      title: '[Python Cleaning SQL] Chuẩn hóa chuỗi raw_poi_dirty trước khi nạp Core',
      tags: ['Cleaning', 'ST_FlipCoordinates', 'LOWER'],
      tables: ['raw_poi_dirty'],
      prompt: 'Viết truy vấn transform cho bước SQL trong script Python ETL đọc **`raw_poi_dirty`**:\n- Chỉ giữ các dòng **`POINT(...)`** (bỏ `NULL`, `EMPTY`, `POLYGON`).\n- Chuẩn hóa `poi_name = TRIM(poi_name)`, `category = LOWER(TRIM(category))`.\n- Parse `geom` với `COALESCE(src_srid, 4326)` và tự lật trục `ST_FlipCoordinates` nếu bị đảo `(lat, lon)`.\n- Cột cần trả về: `raw_id`, `poi_name`, `category`, `ewkt` (`ST_AsEWKT(clean_g)`).\n- Sắp xếp: `raw_id ASC`.',
      edgeCases: 'Tất cả 5 dòng `POINT` (`1, 2, 3, 4, 8`) đều phải ra `SRID=4326;POINT(106.xxx 10.xxx)`!',
      hints: ['CASE WHEN ST_X(g) BETWEEN 8 AND 24 AND ST_Y(g) BETWEEN 102 AND 110 THEN ST_FlipCoordinates(g) ELSE g END'],
      starter: "WITH p AS (\n  SELECT raw_id, TRIM(poi_name) AS poi_name, LOWER(TRIM(category)) AS category,\n    ST_GeomFromText(raw_wkt, COALESCE(src_srid, 4326)) AS g\n  FROM raw_poi_dirty WHERE raw_wkt LIKE 'POINT(%'\n)\n",
      solution: `WITH p AS (\n  SELECT raw_id, TRIM(poi_name) AS poi_name, LOWER(TRIM(category)) AS category,\n    ST_GeomFromText(raw_wkt, COALESCE(src_srid, 4326)) AS g\n  FROM raw_poi_dirty\n  WHERE raw_wkt LIKE 'POINT(%'\n)\nSELECT raw_id, poi_name, category,\n  ST_AsEWKT(\n    CASE WHEN ST_X(g) BETWEEN 8 AND 24 AND ST_Y(g) BETWEEN 102 AND 110\n         THEN ST_FlipCoordinates(g) ELSE g END\n  ) AS ewkt\nFROM p\nORDER BY raw_id ASC;`,
      explanation: 'Đẩy bước chuẩn hóa nặng vào PostGIS SQL (ELT) giúp code Python mỏng, dễ đọc và tận dụng engine C/GEOS.'
    },
    {
      id: 'G9-C1', level: 9, diff: 'combo', type: 'state', noOuterTx: true,
      title: '[Python Logging] Ghi nhận metadata lần chạy ETL vào bảng ph_py_etl_log',
      tags: ['Logging', 'ETL', 'DDL'],
      tables: ['raw_poi_dirty'],
      prompt: 'Tạo bảng tạm `ph_py_etl_log(job_name TEXT, total_in INT, valid_point_cnt INT, rejected_cnt INT)` và ghi **1 dòng log** cho job `\'raw_poi_load\'` từ `raw_poi_dirty`:\n- `total_in`: tổng số dòng `raw_poi_dirty` (`8`).\n- `valid_point_cnt`: số dòng `raw_wkt LIKE \'POINT(%\'` (`5`).\n- `rejected_cnt`: `total_in - valid_point_cnt` (`3`).',
      edgeCases: 'Lưu lại tỷ lệ loại bỏ giúp script Airflow/Python phát cảnh báo nếu dữ liệu nguồn đột ngột rớt chất lượng!',
      hints: ["COUNT(*) FILTER (WHERE raw_wkt LIKE 'POINT(%')::int"],
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.ph_py_etl_log;',
      verifySql: 'SELECT job_name, total_in, valid_point_cnt, rejected_cnt FROM ph_py_etl_log;',
      starter: 'CREATE TEMP TABLE ph_py_etl_log (job_name TEXT, total_in INT, valid_point_cnt INT, rejected_cnt INT);\n',
      solution: `CREATE TEMP TABLE ph_py_etl_log (job_name TEXT, total_in INT, valid_point_cnt INT, rejected_cnt INT);\nINSERT INTO ph_py_etl_log\nSELECT 'raw_poi_load',\n  COUNT(*)::int,\n  COUNT(*) FILTER (WHERE raw_wkt LIKE 'POINT(%')::int,\n  (COUNT(*) - COUNT(*) FILTER (WHERE raw_wkt LIKE 'POINT(%'))::int\nFROM raw_poi_dirty;`,
      explanation: 'Mọi script ETL Python nghiêm túc đều ghi audit row count vào bảng log sau mỗi lần chạy.'
    },
    {
      id: 'G9-C2', level: 9, diff: 'combo', type: 'query', orderMatters: true,
      title: '[QGIS Audit] Kiểm tra bảng nào đủ chuẩn chỉnh sửa trên QGIS (PK + SRID≠0)',
      tags: ['QGIS', 'pg_constraint', 'geometry_columns'],
      tables: ['wards', 'roads', 'facilities'],
      prompt: 'Để QGIS cho phép bật **Toggle Editing** an toàn, lớp dữ liệu cần: (1) có **`PRIMARY KEY`** và (2) **`srid > 0`**.\n- Truy vấn `geometry_columns` (`f_table_schema = \'public\'`), kiểm `has_pk` qua `pg_constraint` (`contype = \'p\'`).\n- Cột cần trả về: `table_name` (`g.f_table_name`), `srid` (`g.srid`), `has_pk` (`boolean`), `qgis_edit_ready` (`has_pk AND g.srid > 0`).\n- Sắp xếp: `table_name ASC`.',
      edgeCases: 'Dùng `format(\'%I.%I\', g.f_table_schema, g.f_table_name)::regclass` để khớp chính xác `conrelid`!',
      hints: ["EXISTS (SELECT 1 FROM pg_constraint c WHERE c.conrelid = format('%I.%I', g.f_table_schema, g.f_table_name)::regclass AND c.contype = 'p')"],
      starter: "SELECT g.f_table_name AS table_name, g.srid\nFROM geometry_columns g\nWHERE g.f_table_schema = 'public'\n",
      solution: `WITH info AS (\n  SELECT g.f_table_name AS table_name, g.srid,\n    EXISTS (\n      SELECT 1 FROM pg_constraint c\n      WHERE c.conrelid = format('%I.%I', g.f_table_schema, g.f_table_name)::regclass\n        AND c.contype = 'p'\n    ) AS has_pk\n  FROM geometry_columns g\n  WHERE g.f_table_schema = 'public'\n)\nSELECT table_name, srid, has_pk, (has_pk AND srid > 0) AS qgis_edit_ready\nFROM info\nORDER BY table_name ASC;`,
      explanation: 'Giúp kiểm tra ngay vì sao đôi khi QGIS báo lỗi *Layer has no unique primary key*!'
    },
    {
      id: 'G9-R1', level: 9, diff: 'real', type: 'state', noOuterTx: true,
      title: '[Thực tế] Pipeline SQL Staging → Clean Core mà Python gọi (Excel L9)',
      tags: ['ETL', 'DISTINCT ON', 'ST_FlipCoordinates'],
      tables: ['raw_poi_dirty'],
      prompt: '[Bài thực tế theo PostGIS Excel Level 9] Giả lập bước SQL sau khi Python đẩy file vào `raw_poi_dirty`: tạo bảng sạch `ph_poi_clean(poi_name TEXT PRIMARY KEY, category TEXT, geom geometry(Point, 4326))`:\n- Chỉ giữ dòng `POINT(...)`.\n- Chuẩn hóa `poi_name = TRIM(poi_name)`, `category = LOWER(TRIM(category))`.\n- Tự gán `4326` nếu `src_srid IS NULL`, tự sửa đảo `(lat, lon)` bằng `ST_FlipCoordinates`.\n- Khử trùng theo `poi_name` giữ bản **`ingested_at DESC, raw_id DESC`** mới nhất (`DISTINCT ON (TRIM(poi_name))`).',
      edgeCases: 'Kết quả phải có đúng **4 điểm sạch** (trùng `Quán Cà Phê Q1` còn 1 dòng; loại `NULL`, `EMPTY`, `POLYGON`).',
      hints: ['SELECT DISTINCT ON (TRIM(poi_name)) ... ORDER BY TRIM(poi_name), ingested_at DESC, raw_id DESC'],
      cleanupSql: 'DROP TABLE IF EXISTS pg_temp.ph_poi_clean;',
      verifySql: 'SELECT poi_name, category, ST_AsText(geom) AS wkt, ST_SRID(geom)::int AS srid FROM ph_poi_clean ORDER BY poi_name;',
      starter: 'CREATE TEMP TABLE ph_poi_clean (\n  poi_name TEXT PRIMARY KEY,\n  category TEXT,\n  geom geometry(Point, 4326)\n);\n',
      solution: `CREATE TEMP TABLE ph_poi_clean (\n  poi_name TEXT PRIMARY KEY,\n  category TEXT,\n  geom geometry(Point, 4326)\n);\nINSERT INTO ph_poi_clean (poi_name, category, geom)\nSELECT DISTINCT ON (TRIM(poi_name))\n  TRIM(poi_name),\n  LOWER(TRIM(category)),\n  CASE\n    WHEN ST_X(g) BETWEEN 8 AND 24 AND ST_Y(g) BETWEEN 102 AND 110 THEN ST_FlipCoordinates(g)\n    ELSE g\n  END\nFROM (\n  SELECT raw_id, poi_name, category, ingested_at,\n    ST_GeomFromText(raw_wkt, COALESCE(src_srid, 4326)) AS g\n  FROM raw_poi_dirty\n  WHERE raw_wkt LIKE 'POINT(%'\n) s\nORDER BY TRIM(poi_name) ASC, ingested_at DESC, raw_id DESC;`,
      explanation: 'Python chỉ việc nạp RAW + gọi câu SQL này là có ngay bảng PostGIS sạch, duy nhất và đúng CRS!'
    },
    {
      id: 'G9-R2', level: 9, diff: 'real', type: 'query', orderMatters: true,
      title: '[Thực tế] Báo cáo CSV tổng hợp sau ETL theo category (Excel L9)',
      tags: ['CSV Report', 'GROUP BY', 'ETL'],
      tables: ['facilities'],
      prompt: '[Bài thực tế theo PostGIS Excel Level 9] Xuất bảng báo cáo CSV tổng hợp chất lượng `facilities` theo từng `category` để script Python gửi email/Slack cuối ngày:\n- `category`: loại địa điểm.\n- `total_cnt`: tổng dòng.\n- `clean_cnt`: số dòng `is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)`.\n- `clean_pct`: `ROUND((clean_cnt * 100.0 / NULLIF(total_cnt, 0))::numeric, 1)`.\n- Sắp xếp: `clean_pct ASC, category ASC` *(đẩy danh mục nhiều lỗi lên đầu!)*.',
      edgeCases: 'Báo cáo gọn dễ đưa thẳng vào DataFrame gửi mail HTML hoặc Slack alert.',
      hints: ['COUNT(*) FILTER (WHERE is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom))'],
      starter: 'SELECT category, COUNT(*) AS total_cnt\nFROM facilities\nGROUP BY category\n',
      solution: `WITH s AS (\n  SELECT category,\n    COUNT(*)::int AS total_cnt,\n    COUNT(*) FILTER (WHERE is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom))::int AS clean_cnt\n  FROM facilities\n  GROUP BY category\n)\nSELECT category, total_cnt, clean_cnt,\n  ROUND((clean_cnt * 100.0 / NULLIF(total_cnt, 0))::numeric, 1) AS clean_pct\nFROM s\nORDER BY clean_pct ASC, category ASC;`,
      explanation: 'Khép kín vòng lặp ETL Python → PostGIS → Báo cáo kiểm soát chất lượng tự động.'
    }
  ]
};
