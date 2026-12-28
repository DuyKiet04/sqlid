'use strict';
/* Giáo trình PostGIS kiểu W3Schools — Phần 1 (Chương 1–6, 33 bài học) */
window.TEXTBOOK_TRACKS = window.TEXTBOOK_TRACKS || {};
window.TEXTBOOK_TRACKS['pgis_part1'] = [
  /* =====================================================================
   * CHƯƠNG 1 · GIỚI THIỆU POSTGIS & NỀN TẢNG GIS (5 bài)
   * ===================================================================== */
  {
    id: 'ch-gis-01',
    name: 'Chương 1 · Giới thiệu PostGIS & Nền tảng GIS',
    levelRef: 1,
    summary: 'Hiểu bản chất PostGIS, dữ liệu Vector/Raster, metadata hình học, các định dạng file GIS và 7 bảng chuẩn gis_roadmap (TP.HCM).',
    lessons: [
      {
        id: 'gis-intro',
        levelRef: 1,
        sample: 'gis_roadmap',
        title: 'PostGIS là gì?',
        lvl: 'Cơ bản',
        intro: 'PostGIS là extension không gian mã nguồn mở biến PostgreSQL thành cơ sở dữ liệu địa lý chuyên nghiệp, cho phép lưu trữ tọa độ, bản đồ và truy vấn khoảng cách/vùng giao nhau ngay bằng SQL.',
        syntax: '-- Kiểm tra phiên bản PostGIS đang hoạt động\nSELECT PostGIS_Version();\n\n-- Ví dụ truy vấn hình học cơ bản\nSELECT ward_id, ward_name, ST_IsValid(geom) AS is_valid\nFROM wards\nORDER BY ward_id;',
        sections: [
          {
            heading: 'Vì sao dùng PostGIS thay vì chỉ lưu cột lat/lon?',
            bullets: [
              '**Kiểu dữ liệu chuyên biệt:** Lưu trực tiếp điểm, đường, vùng (`Point`, `LineString`, `Polygon`) kèm hệ tọa độ (`SRID`).',
              '**Hàng trăm hàm không gian** (`ST_*`): Đo khoảng cách chuẩn mét, kiểm tra điểm nằm trong phường, cắt/gộp đa giác, gom cụm điểm.',
              '**Tối ưu bằng Spatial Index (`GiST`):** Lọc bán kính hoặc ghép hàng triệu điểm–vùng nhanh gấp hàng trăm lần so với tính công thức thủ công.',
              '**Sức mạnh SQL + ACID của PostgreSQL:** Kết hợp mượt mà giữa `JOIN`, `CTE`, `Window Functions`, giao dịch an toàn và dữ liệu bản đồ.'
            ]
          },
          {
            heading: 'So sánh nhanh cách lưu vị trí thường vs PostGIS',
            table: {
              headers: ['Tiêu chí', 'Hai cột lat / lon số thực', 'PostGIS (geometry / geography)'],
              rows: [
                ['Loại hình học hỗ trợ', 'Chỉ lưu được điểm rời rạc', 'Điểm, tuyến đường, đa giác, vùng có lỗ, `Multi*`'],
                ['Truy vấn trong vùng/bán kính', 'Tự viết công thức Haversine khó tối ưu', 'Gọi `ST_DWithin`, `ST_Covers` ăn index `GiST`'],
                ['Độ chính xác bản đồ', 'Dễ nhầm độ và mét, không kiểm tra biên', 'Có `SRID`, chiếu phẳng `UTM` hoặc đo trắc địa `geography`'],
                ['Tích hợp GIS / Web', 'Phải tự chuyển đổi tọa độ bằng code', 'Kết nối thẳng QGIS, GeoServer, Leaflet, Python GeoPandas']
              ]
            },
            note: {
              kind: 'info',
              title: 'Môi trường thực hành',
              text: 'Tất cả bài học trong giáo trình chạy trực tiếp trên PostgreSQL + PostGIS (PGlite) với bộ 7 bảng mẫu TP.HCM `gis_roadmap` ngay trong trình duyệt.'
            }
          },
          {
            heading: 'Câu truy vấn PostGIS đầu tiên',
            text: 'Chạy thử câu lệnh kiểm tra nhanh số phường, số tuyến đường và số cơ sở hạ tầng đang có trong `gis_roadmap`.',
            example: {
              title: 'Đếm nhanh dữ liệu không gian TP.HCM',
              desc: 'Kiểm tra tổng số đối tượng chính trong 4 lớp bản đồ của `gis_roadmap`.',
              sql: `SELECT
  (SELECT COUNT(*) FROM wards) AS so_phuong,
  (SELECT COUNT(*) FROM roads) AS so_tuyen_duong,
  (SELECT COUNT(*) FROM facilities) AS so_co_so,
  (SELECT COUNT(*) FROM flood_zones) AS so_vung_ngap;`,
              output: {
                cols: ['so_phuong', 'so_tuyen_duong', 'so_co_so', 'so_vung_ngap'],
                rows: [[6, 7, 15, 3]]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Điền tên hàm PostGIS trả về chuỗi phiên bản ngắn gọn của extension PostGIS:',
          code: 'SELECT ____();',
          answer: ['PostGIS_Version', 'postgis_version'],
          hint: 'Bắt đầu bằng `PostGIS_` và kết thúc bằng `Version`.',
          explain: 'Hàm `PostGIS_Version()` trả về phiên bản PostGIS hiện tại cùng các thư viện cốt lõi.'
        },
        practice: {
          prompt: 'Liệt kê `ward_id`, `ward_name`, `district` từ bảng `wards` kèm cột `is_valid` kiểm tra bằng `ST_IsValid(geom)`, sắp xếp theo `ward_id`.',
          starter: 'SELECT ward_id, ward_name, district,\n  -- Kiểm tra hình học hợp lệ\nFROM wards\nORDER BY ward_id;\n',
          hint: 'Gọi `ST_IsValid(geom) AS is_valid` — bạn sẽ thấy `ward_id = 6` trả về `false`.',
          sql: 'SELECT ward_id, ward_name, district, ST_IsValid(geom) AS is_valid FROM wards ORDER BY ward_id;'
        }
      },
      {
        id: 'gis-vector-raster',
        levelRef: 1,
        sample: 'gis_roadmap',
        title: 'Vector vs Raster & Các loại hình học',
        lvl: 'Cơ bản',
        intro: 'Dữ liệu GIS chia làm 2 mô hình chính: **Vector** (điểm, đường, vùng có tọa độ chính xác) và **Raster** (lưới ô pixel như ảnh vệ tinh, bản đồ độ cao). Trong giáo trình này ta tập trung vào dữ liệu Vector.',
        syntax: '-- Xem tên loại hình học có tiền tố ST_ và không tiền tố\nSELECT ST_GeometryType(geom), GeometryType(geom), ST_Dimension(geom)\nFROM facilities\nWHERE geom IS NOT NULL\nLIMIT 5;',
        sections: [
          {
            heading: 'Vector vs Raster khác nhau thế nào?',
            table: {
              headers: ['Tiêu chí', 'Vector', 'Raster'],
              rows: [
                ['Cách biểu diễn', 'Điểm `(x, y)`, chuỗi đỉnh tạo đường & vùng', 'Ma trận ô vuông (pixel) mỗi ô mang 1 giá trị'],
                ['Ví dụ thực tế', 'Địa chỉ cửa hàng, tuyến đường, ranh giới phường', 'Ảnh vệ tinh, DEM độ cao, bản đồ lượng mưa'],
                ['Phóng to / thu nhỏ', 'Sắc nét ở mọi mức zoom', 'Vỡ hạt khi phóng to quá độ phân giải ô'],
                ['Dung lượng & truy vấn', 'Gọn nhẹ, chuẩn xác ranh giới hành chính', 'Thường rất lớn, mạnh về tính toán theo lưới ô']
              ]
            }
          },
          {
            heading: '7 loại hình học Vector cốt lõi theo chuẩn OGC',
            table: {
              headers: ['Loại hình học', 'Số chiều', 'Ví dụ trong gis_roadmap'],
              rows: [
                ['Point', '0D', 'Bệnh viện, trường học, ping GPS (`facilities`, `delivery_pings`)'],
                ['LineString', '1D', 'Đường Nguyễn Huệ, Lê Duẩn (`roads`)'],
                ['Polygon', '2D', 'Ranh giới phường (`wards`), vùng ngập (`flood_zones`)'],
                ['MultiPoint', '0D', 'Tập nhiều điểm rời thuộc cùng 1 bản ghi'],
                ['MultiLineString', '1D', 'Một tuyến đường bị chia thành nhiều đoạn tách rời'],
                ['MultiPolygon', '2D', 'Một quận/tỉnh có nhiều đảo hoặc sau khi `ST_MakeValid`'],
                ['GeometryCollection', 'Hỗn hợp', 'Tập hợp pha trộn điểm + đường + vùng (kết quả `ST_Split`, `ST_VoronoiPolygons`)']
              ]
            },
            note: {
              kind: 'tip',
              title: 'Phân biệt nhanh ST_GeometryType vs GeometryType',
              text: '`ST_GeometryType(geom)` trả về dạng `ST_Point`, `ST_Polygon`, còn `GeometryType(geom)` trả về chữ in hoa `POINT`, `POLYGON`. Hàm `ST_Dimension(geom)` trả `0` (điểm), `1` (đường), `2` (vùng).'
            }
          },
          {
            heading: 'Kiểm tra kiểu hình học thực tế trong gis_roadmap',
            text: 'Chú ý dòng `fac_id = 13` (`POINT EMPTY`) vẫn có kiểu `ST_Point`, còn dòng `fac_id = 12` có `geom IS NULL` nên các hàm trả về `NULL`.',
            example: {
              title: 'So sánh loại hình học của 3 bảng chính',
              desc: 'Lấy 1 dòng đại diện từ `facilities`, `roads`, `wards`.',
              sql: `SELECT 'facilities' AS bang, ST_GeometryType(geom) AS kieu_st, GeometryType(geom) AS kieu_ngan, ST_Dimension(geom) AS so_chieu
FROM facilities WHERE fac_id = 1
UNION ALL
SELECT 'roads', ST_GeometryType(geom), GeometryType(geom), ST_Dimension(geom)
FROM roads WHERE road_id = 1
UNION ALL
SELECT 'wards', ST_GeometryType(geom), GeometryType(geom), ST_Dimension(geom)
FROM wards WHERE ward_id = 1;`,
              output: {
                cols: ['bang', 'kieu_st', 'kieu_ngan', 'so_chieu'],
                rows: [
                  ['facilities', 'ST_Point', 'POINT', 0],
                  ['roads', 'ST_LineString', 'LINESTRING', 1],
                  ['wards', 'ST_Polygon', 'POLYGON', 2]
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Hàm PostGIS nào trả về số chiều không gian (`0` = điểm, `1` = đường, `2` = vùng)?',
          code: 'SELECT ____(geom) FROM wards LIMIT 1;',
          answer: ['ST_Dimension', 'st_dimension'],
          hint: 'Tên tiếng Anh nghĩa là "chiều không gian" với tiền tố `ST_`.',
          explain: '`ST_Dimension(geom)` trả về `0` cho `Point`, `1` cho `LineString` và `2` cho `Polygon`.'
        },
        practice: {
          prompt: 'Kiểm tra bảng `facilities` (gồm cả `fac_id` 11, 12, 13): hiển thị `fac_id`, `fac_name`, `ST_GeometryType(geom) AS geom_type`, `ST_IsEmpty(geom) AS is_empty` cho các dòng `fac_id >= 11`, sắp xếp theo `fac_id`.',
          starter: 'SELECT fac_id, fac_name,\n  -- Thêm geom_type và is_empty\nFROM facilities\nWHERE fac_id >= 11\nORDER BY fac_id;\n',
          hint: 'Dùng `ST_GeometryType(geom)` và `ST_IsEmpty(geom)` trực tiếp trên cột `geom`.',
          sql: 'SELECT fac_id, fac_name, ST_GeometryType(geom) AS geom_type, ST_IsEmpty(geom) AS is_empty FROM facilities WHERE fac_id >= 11 ORDER BY fac_id;'
        }
      },
      {
        id: 'gis-install-meta',
        levelRef: 1,
        sample: 'gis_roadmap',
        title: 'Phiên bản PostGIS & Metadata hình học',
        lvl: 'Cơ bản',
        intro: 'Khi làm việc trên database mới, việc đầu tiên của Data Engineer là kiểm tra phiên bản PostGIS và đọc 2 view hệ thống `geometry_columns`, `geography_columns` để nắm toàn bộ lớp bản đồ đang có.',
        syntax: '-- Xem phiên bản đầy đủ gồm GEOS, PROJ, GDAL\nSELECT PostGIS_Full_Version();\n\n-- Danh sách tất cả cột geometry trong schema public\nSELECT f_table_name, f_geometry_column, coord_dimension, srid, type\nFROM geometry_columns\nWHERE f_table_schema = \'public\'\nORDER BY f_table_name;',
        sections: [
          {
            heading: 'Ý nghĩa 2 view metadata & bảng hệ tọa độ',
            table: {
              headers: ['Đối tượng hệ thống', 'Vai trò thực tế'],
              rows: [
                ['geometry_columns', 'Liệt kê mọi cột `geometry`: tên bảng, tên cột, số chiều, `SRID`, loại hình (`POINT`, `POLYGON`...).'],
                ['geography_columns', 'Tương tự cho mọi cột `geography` (cột trắc địa đo bằng mét trên mặt cầu).'],
                ['spatial_ref_sys', 'Từ điển hàng nghìn hệ tọa độ `EPSG` (`srid`, `auth_name`, `srtext`, `proj4text`) dùng bởi `ST_Transform`.']
              ]
            },
            note: {
              kind: 'info',
              title: 'Cài đặt trên server PostgreSQL thật',
              text: 'Trên PostgreSQL tự cài, DBA bật extension bằng `CREATE EXTENSION IF NOT EXISTS postgis;`. Trên môi trường sandbox này, PostGIS đã được bật sẵn cho bạn.'
            }
          },
          {
            heading: 'Rà soát tất cả lớp bản đồ của gis_roadmap',
            text: 'Chạy truy vấn dưới đây để xem 5 bảng nào có cột `geometry` và nhận ra ngay 2 bảng nào KHÔNG có (`raw_poi_dirty` chỉ có `raw_wkt TEXT` và `gis_watermark` chỉ lưu mốc thời gian).',
            example: {
              title: 'Kiểm kê cột geometry từ geometry_columns',
              desc: 'Xác nhận SRID và loại hình học của mọi bảng trong `public`.',
              sql: `SELECT f_table_name, f_geometry_column, srid, type
FROM geometry_columns
WHERE f_table_schema = 'public'
ORDER BY f_table_name;`,
              output: {
                cols: ['f_table_name', 'f_geometry_column', 'srid', 'type'],
                rows: [
                  ['delivery_pings', 'geom', 4326, 'POINT'],
                  ['facilities', 'geom', 4326, 'POINT'],
                  ['flood_zones', 'geom', 4326, 'POLYGON'],
                  ['roads', 'geom', 4326, 'LINESTRING'],
                  ['wards', 'geom', 4326, 'POLYGON']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'View hệ thống nào trong PostGIS liệt kê toàn bộ các cột kiểu `geometry` cùng `srid` và `type` của chúng?',
          code: 'SELECT f_table_name, srid, type FROM ____ WHERE f_table_schema = \'public\';',
          answer: 'geometry_columns',
          hint: 'Tên view gồm 2 từ ghép bởi dấu gạch dưới: `geometry` và `columns`.',
          explain: '`geometry_columns` là view danh mục chuẩn OGC liệt kê metadata của tất cả cột `geometry` trong database.'
        },
        practice: {
          prompt: 'Truy vấn view `geography_columns` để kiểm tra hiện có cột `geography` nào trong schema `public` không (trả về `f_table_name, f_geography_column, srid, type`). Đồng thời thử chạy `SELECT PostGIS_Full_Version();` ở tab hoặc câu trên nếu muốn xem thư viện GEOS/PROJ.',
          starter: 'SELECT f_table_name, f_geography_column, srid, type\nFROM geography_columns\nWHERE f_table_schema = \'public\';\n',
          hint: 'Bộ `gis_roadmap` lưu toàn bộ dưới dạng `geometry(..., 4326)` nên `geography_columns` sẽ trả 0 dòng!',
          sql: 'SELECT f_table_name, f_geography_column, srid, type FROM geography_columns WHERE f_table_schema = \'public\';'
        }
      },
      {
        id: 'gis-formats',
        levelRef: 1,
        sample: 'gis_roadmap',
        title: 'Định dạng file GIS phổ biến',
        lvl: 'Cơ bản',
        intro: 'Dữ liệu GIS đi làm thường không nằm sẵn trong PostGIS mà đến từ file đối tác gửi về. Hiểu ưu/nhược điểm từng định dạng giúp bạn chọn đúng cách lưu trữ và trao đổi dữ liệu.',
        syntax: '-- Xuất 1 bản ghi trong PostGIS sang GeoJSON gọn gàng\nSELECT jsonb_build_object(\n  \'type\', \'Feature\',\n  \'geometry\', ST_AsGeoJSON(geom)::jsonb,\n  \'properties\', jsonb_build_object(\'fac_id\', fac_id, \'fac_name\', fac_name)\n) AS geojson_feature\nFROM facilities\nWHERE fac_id = 4;',
        sections: [
          {
            heading: '5 định dạng file GIS hay gặp nhất',
            table: {
              headers: ['Định dạng', 'Loại', 'Ưu điểm', 'Hạn chế / Lưu ý'],
              rows: [
                ['Shapefile (.shp)', 'Vector', 'Phổ biến lâu đời, tool nào cũng đọc được', 'Đi kèm ít nhất 4 file (`.shp`, `.dbf`, `.shx`, `.prj`), tên cột tối đa 10 ký tự, giới hạn 2 GB'],
                ['GeoJSON (.geojson)', 'Vector', 'Đọc hiểu trực tiếp, chuẩn vàng cho Web/API', 'Mặc định chỉ nên dùng `EPSG:4326`, file nặng khi có hàng trăm nghìn đỉnh'],
                ['GeoPackage (.gpkg)', 'Vector/Raster', '1 file SQLite duy nhất, không giới hạn 10 ký tự hay 2 GB', 'Đang dần thay thế Shapefile làm chuẩn trao đổi hiện đại'],
                ['GeoTIFF (.tif)', 'Raster', 'Chuẩn ảnh vệ tinh, DEM độ cao kèm metadata hệ tọa độ', 'Dung lượng lớn, thường tối ưu bằng COG (Cloud Optimized GeoTIFF)'],
                ['CSV + WKT / LatLon', 'Bảng/Vector', 'Mở được bằng Excel, dễ xuất từ hệ thống ERP', 'Mất thông tin `SRID`, dễ bị đảo `lat/lon`, NULL hoặc chuỗi WKT bẩn như `raw_poi_dirty`']
              ]
            },
            note: {
              kind: 'tip',
              title: 'Nên ưu tiên định dạng nào?',
              text: 'Trao đổi giữa QGIS/Data team hãy chọn **GeoPackage (`.gpkg`)**. Trả API cho bản đồ Web (Leaflet/Mapbox) hãy chọn **GeoJSON** (hoặc **Vector Tiles MVT** khi dữ liệu lớn). Hạn chế xuất file mới ra Shapefile!'
            }
          },
          {
            heading: 'Đóng gói FeatureCollection GeoJSON ngay bằng SQL',
            text: 'Bạn có thể tạo trực tiếp chuỗi `Feature` chuẩn GeoJSON từ bảng `facilities` mà không cần viết thêm code backend phức tạp.',
            example: {
              title: 'Xuất Chợ Bến Thành sang GeoJSON Feature',
              desc: 'Dùng `ST_AsGeoJSON(geom)::jsonb` kết hợp `jsonb_build_object`.',
              sql: `SELECT fac_id, fac_name,
  ST_AsGeoJSON(geom) AS geom_geojson
FROM facilities
WHERE fac_id = 4;`,
              output: {
                cols: ['fac_id', 'fac_name', 'geom_geojson'],
                rows: [[4, 'Chợ Bến Thành', '{"type":"Point","coordinates":[106.698,10.7725]}']]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Định dạng vector hiện đại nào gom toàn bộ dữ liệu vào **1 file duy nhất** (dựa trên SQLite) để thay thế Shapefile?',
          code: 'Định dạng thay thế .shp: ____ (.gpkg)',
          answer: ['GeoPackage', 'geopackage'],
          hint: 'Phần mở rộng là `.gpkg`.',
          explain: '`GeoPackage` (`.gpkg`) gói tất cả layer vào 1 file SQLite duy nhất, không bị giới hạn tên cột 10 ký tự hay 2 GB như Shapefile.'
        },
        practice: {
          prompt: 'Xuất 3 địa điểm đang hoạt động có tọa độ hợp lệ (`fac_id IN (1, 4, 5)`) gồm `fac_id`, `fac_name` và `ST_AsGeoJSON(geom) AS geojson`, sắp xếp theo `fac_id`.',
          starter: 'SELECT fac_id, fac_name,\n  -- Xuất sang GeoJSON\nFROM facilities\nWHERE fac_id IN (1, 4, 5)\nORDER BY fac_id;\n',
          hint: 'Gọi hàm `ST_AsGeoJSON(geom) AS geojson`.',
          sql: 'SELECT fac_id, fac_name, ST_AsGeoJSON(geom) AS geojson FROM facilities WHERE fac_id IN (1, 4, 5) ORDER BY fac_id;'
        }
      },
      {
        id: 'gis-roadmap-schema',
        levelRef: 1,
        sample: 'gis_roadmap',
        title: 'Làm quen 7 bảng chuẩn gis_roadmap',
        lvl: 'Cơ bản',
        intro: 'Bộ dữ liệu `gis_roadmap` mô phỏng thành phố TP.HCM (`EPSG:4326`) qua 7 bảng được cài sẵn đủ các bẫy kinh điển ngoài đời: đa giác tự cắt, điểm đúng trên ranh giới, `NULL`, `POINT EMPTY`, trùng tọa độ và WKT bẩn.',
        syntax: '-- Xem nhanh danh sách bảng trong schema public\nSELECT table_name\nFROM information_schema.tables\nWHERE table_schema = \'public\'\nORDER BY table_name;',
        sections: [
          {
            heading: 'Cấu trúc 7 bảng và các bẫy dữ liệu được cài sẵn',
            table: {
              headers: ['Bảng', 'Dòng', 'Kiểu geom', 'Điểm đặc biệt / Bẫy dữ liệu'],
              rows: [
                ['wards', '6', 'Polygon (4326)', 'Phường 1 & 2 chung cạnh; Phường 3 chồng lấn 1 & 2; **Phường 6 tự cắt hình nơ (`ST_IsValid = false`)**'],
                ['roads', '7', 'LineString (4326)', 'Tuyến Nguyễn Huệ, Lê Duẩn, Hai Bà Trưng, Điện Biên Phủ, Võ Văn Kiệt, Hẻm cụt, Cầu Ba Son'],
                ['facilities', '15', 'Point (4326)', '**`fac_id = 11`** trên biên W1/W2; **`12` NULL**; **`13` `POINT EMPTY`** (`is_active=0`); **`14` trùng `2`**'],
                ['flood_zones', '3', 'Polygon (4326)', '3 vùng ngập: Nguyễn Huệ (`medium`), Đa Kao Bắc (`high`), Bình Thạnh (`high`)'],
                ['delivery_pings', '3000', 'Point (4326)', '20 shipper (ID 1..20), mỗi shipper 150 ping cách nhau theo thời gian'],
                ['raw_poi_dirty', '8', 'Không có cột geom!', 'Chỉ có `raw_wkt TEXT` & `src_srid INT`: chứa dòng trùng, đảo lat/lon (`3`), thiếu SRID (`4`), NULL (`5`), `EMPTY` (`6`), polygon lỗi (`7`)'],
                ['gis_watermark', '1', 'Không có cột geom', 'Mốc đồng bộ gia tăng `poi_inc = 2026-02-01 00:00:00+00`']
              ]
            },
            note: {
              kind: 'warn',
              title: 'Lưu ý sống còn về raw_poi_dirty',
              text: '`raw_poi_dirty` **KHÔNG có cột `geometry`** — chỉ có `raw_wkt` và `src_srid`. Khi chuyển sang geometry, luôn bọc `ST_GeomFromText(raw_wkt, src_srid)` trong `CASE WHEN raw_wkt IS NOT NULL AND src_srid IS NOT NULL THEN ... END`!'
            }
          },
          {
            heading: 'Kiểm kê nhanh số dòng 7 bảng',
            text: 'Chạy truy vấn dưới đây bất cứ lúc nào để xác nhận database đang nạp đủ dữ liệu chuẩn `gis_roadmap`.',
            example: {
              title: 'Đếm số dòng toàn bộ 7 bảng gis_roadmap',
              desc: 'Dùng `UNION ALL` ghép kết quả đếm của từng bảng.',
              sql: `SELECT 'wards' AS ten_bang, COUNT(*) AS so_dong FROM wards
UNION ALL SELECT 'roads', COUNT(*) FROM roads
UNION ALL SELECT 'facilities', COUNT(*) FROM facilities
UNION ALL SELECT 'flood_zones', COUNT(*) FROM flood_zones
UNION ALL SELECT 'delivery_pings', COUNT(*) FROM delivery_pings
UNION ALL SELECT 'raw_poi_dirty', COUNT(*) FROM raw_poi_dirty
UNION ALL SELECT 'gis_watermark', COUNT(*) FROM gis_watermark;`,
              output: {
                cols: ['ten_bang', 'so_dong'],
                rows: [
                  ['wards', 6],
                  ['roads', 7],
                  ['facilities', 15],
                  ['flood_zones', 3],
                  ['delivery_pings', 3000],
                  ['raw_poi_dirty', 8],
                  ['gis_watermark', 1]
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Trong bảng `facilities`, dòng có `fac_id` nào đang nằm **đúng trên ranh giới chung** giữa Phường Bến Nghé (1) và Phường Đa Kao (2)?',
          code: 'SELECT fac_name FROM facilities WHERE fac_id = ____;',
          answer: '11',
          hint: 'Tọa độ điểm này là `(106.6980, 10.7820)`.',
          explain: '`fac_id = 11` (`Cửa hàng Biên Giới`) nằm đúng trên cạnh ngang `y = 10.7820` chia đôi Ward 1 và Ward 2.'
        },
        practice: {
          prompt: 'Thống kê bảng `facilities`: trả về `tong_dong`, `so_null` (`geom IS NULL`), `so_empty` (`geom IS NOT NULL AND ST_IsEmpty(geom)`), và `so_diem_dung_duoc` (`geom IS NOT NULL AND NOT ST_IsEmpty(geom)`).',
          starter: 'SELECT COUNT(*) AS tong_dong,\n  -- Đếm NULL, EMPTY và điểm hợp lệ\nFROM facilities;\n',
          hint: 'Dùng `COUNT(*) FILTER (WHERE ...)` rất gọn trong PostgreSQL!',
          sql: 'SELECT COUNT(*) AS tong_dong, COUNT(*) FILTER (WHERE geom IS NULL) AS so_null, COUNT(*) FILTER (WHERE geom IS NOT NULL AND ST_IsEmpty(geom)) AS so_empty, COUNT(*) FILTER (WHERE geom IS NOT NULL AND NOT ST_IsEmpty(geom)) AS so_diem_dung_duoc FROM facilities;'
        }
      }
    ]
  },

  /* =====================================================================
   * CHƯƠNG 2 · KIỂU DỮ LIỆU HÌNH HỌC & HỆ TỌA ĐỘ (CRS) (7 bài)
   * ===================================================================== */
  {
    id: 'ch-gis-02',
    name: 'Chương 2 · Kiểu dữ liệu Hình học & Hệ tọa độ (CRS)',
    levelRef: 2,
    summary: 'Phân biệt geometry vs geography, làm chủ SRID (4326/3857/32648/3405), tạo điểm/đường/vùng, WKT/EWKT/GeoJSON, chuyển hệ tọa độ và biến đổi Affine.',
    lessons: [
      {
        id: 'gis-geom-vs-geog',
        levelRef: 2,
        sample: 'gis_roadmap',
        title: 'geometry vs geography (Độ vs Mét)',
        lvl: 'Cơ bản',
        intro: 'Đây là bẫy số 1 của người mới học PostGIS: gọi `ST_Distance` trên `geometry` hệ `EPSG:4326` trả về **độ**, KHÔNG phải mét! Muốn đo mét toàn cầu trên mặt cong Trái Đất hãy ép kiểu sang `geography`.',
        syntax: '-- geometry (4326) -> trả về ĐỘ (degrees)\nSELECT ST_Distance(a.geom, b.geom)\nFROM facilities a, facilities b;\n\n-- geography (4326) -> trả về MÉT (meters)\nSELECT ST_Distance(a.geom::geography, b.geom::geography)\nFROM facilities a, facilities b;',
        sections: [
          {
            heading: 'Bảng so sánh geometry và geography',
            table: {
              headers: ['Tiêu chí', 'geometry (phẳng)', 'geography (mặt cầu / ellipsoid)'],
              rows: [
                ['Mô hình Trái Đất', 'Mặt phẳng 2D Descartes (X, Y)', 'Mặt cầu dẹt WGS84 (kinh độ, vĩ độ)'],
                ['Đơn vị đo', 'Theo đơn vị `SRID` (`4326` là **độ**, `32648` là **mét**)', 'Luôn trả về **mét** (`m²` cho diện tích)'],
                ['Tốc độ tính toán', 'Rất nhanh', 'Chậm hơn (công thức trắc địa phức tạp hơn)'],
                ['Số hàm hỗ trợ', 'Đầy đủ nhất (Overlay, Simplify, Voronoi...)', 'Tập hàm cốt lõi (`ST_Distance`, `ST_DWithin`, `ST_Area`, `ST_Length`, `ST_Buffer`...)'],
                ['Phạm vi phù hợp', '1 thành phố / quốc gia (dùng `UTM` mét)', 'Toàn cầu, vượt kinh tuyến 180°, không cần chọn vùng chiếu']
              ]
            },
            note: {
              kind: 'tip',
              title: 'Chiến lược lưu trữ thực tế',
              text: 'Hầu hết dự án backend lưu cột dạng `geometry(Point, 4326)` để giữ đủ mọi hàm và index nhanh; khi cần đo bán kính/diện tích chuẩn mét thì ép `::geography` (hoặc `ST_Transform(geom, 32648)` cho khu vực TP.HCM).'
            }
          },
          {
            heading: 'Thấy tận mắt sự khác biệt giữa ĐỘ và MÉT',
            text: 'Chạy thử để so sánh khoảng cách từ `Chợ Bến Thành` (`fac_id = 4`) tới `Nhà thờ Đức Bà` (`fac_id = 5`). Nhớ bấm **▶ Thử ngay** để xem số mét chính xác trên máy.',
            example: {
              title: 'So sánh ST_Distance: geometry(4326) vs geography',
              desc: 'Cột `sai_theo_do` chỉ ra ~`0.00737` độ, còn cột `dung_theo_met` mới là khoảng cách mét thực tế (~820 m).',
              sql: `SELECT a.fac_name AS tu_diem, b.fac_name AS den_diem,
  ROUND(ST_Distance(a.geom, b.geom)::numeric, 6) AS sai_theo_do,
  ROUND(ST_Distance(a.geom::geography, b.geom::geography)::numeric, 1) AS dung_theo_met
FROM facilities a
JOIN facilities b ON a.fac_id = 4 AND b.fac_id = 5;`
            }
          }
        ],
        quiz: {
          prompt: 'Điền kiểu ép sau dấu `::` để `ST_Distance` trả về **mét** trực tiếp từ cột `geometry(Point, 4326)`:',
          code: 'SELECT ST_Distance(a.geom::____, b.geom::____) FROM facilities a, facilities b;',
          answer: 'geography',
          hint: 'Kiểu dữ liệu không gian tính trên mặt cầu WGS84.',
          explain: 'Ép sang `::geography` chuyển phép đo sang mô hình ellipsoid WGS84 và luôn trả về đơn vị **mét**.'
        },
        practice: {
          prompt: 'Tính khoảng cách (độ và mét) từ `Chợ Bến Thành` (`fac_id = 4`) đến các cơ sở đang hoạt động có tọa độ khác `fac_id = 4` (nhớ lọc `geom IS NOT NULL AND NOT ST_IsEmpty(geom)`), sắp xếp gần nhất lên đầu.',
          starter: 'SELECT b.fac_id, b.fac_name,\n  ROUND(ST_Distance(a.geom, b.geom)::numeric, 5) AS dist_deg,\n  -- Thêm dist_m bằng ::geography\nFROM facilities a\nJOIN facilities b ON b.fac_id <> a.fac_id\nWHERE a.fac_id = 4\n  AND b.is_active = 1 AND b.geom IS NOT NULL AND NOT ST_IsEmpty(b.geom)\nORDER BY dist_m;\n',
          hint: 'Dùng `ROUND(ST_Distance(a.geom::geography, b.geom::geography)::numeric, 1) AS dist_m`.',
          sql: 'SELECT b.fac_id, b.fac_name, ROUND(ST_Distance(a.geom, b.geom)::numeric, 5) AS dist_deg, ROUND(ST_Distance(a.geom::geography, b.geom::geography)::numeric, 1) AS dist_m FROM facilities a JOIN facilities b ON b.fac_id <> a.fac_id WHERE a.fac_id = 4 AND b.is_active = 1 AND b.geom IS NOT NULL AND NOT ST_IsEmpty(b.geom) ORDER BY dist_m;'
        }
      },
      {
        id: 'gis-srid',
        levelRef: 2,
        sample: 'gis_roadmap',
        title: 'Hệ tọa độ: EPSG:4326, 3857, 32648 & 3405',
        lvl: 'Cơ bản',
        intro: '`SRID` (Spatial Reference Identifier) là mã định danh cho biết con số tọa độ `(x, y)` đang nằm ở hệ tọa độ nào trên Trái Đất. Gắn sai `SRID` khiến bản đồ bị lệch hàng trăm mét hoặc thậm chí không thể ghép lớp!',
        syntax: '-- Xem SRID hiện tại của cột hình học\nSELECT DISTINCT ST_SRID(geom) FROM wards;\n\n-- Tra cứu thông tin SRID trong spatial_ref_sys\nSELECT srid, auth_name, LEFT(srtext, 60) AS mo_ta\nFROM spatial_ref_sys\nWHERE srid IN (4326, 3857, 32648, 3405);',
        sections: [
          {
            heading: '4 mã EPSG quan trọng nhất khi làm GIS tại Việt Nam',
            table: {
              headers: ['SRID (EPSG)', 'Tên thường gọi', 'Đơn vị', 'Khi nào nên dùng'],
              rows: [
                ['4326', 'WGS 84 (GPS)', 'Độ (°)', 'Lưu trữ gốc, trao đổi API GeoJSON, nhận tọa độ từ điện thoại/GPS'],
                ['3857', 'Web Mercator', 'Mét (giả)', 'Hiển thị bản đồ nền Web (Google/OSM tiles). **Không dùng đo khoảng cách/diện tích thật** vì càng xa xích đạo càng phóng đại!'],
                ['32648', 'WGS 84 / UTM Zone 48N', 'Mét', 'Đo đạc, buffer, overlay phẳng siêu nhanh cho **TP.HCM & miền Nam / miền Trung VN** (Hà Nội thường là `32648` hoặc giáp `32649`)'],
                ['3405', 'VN-2000 / UTM Zone 48N', 'Mét', 'Bản đồ hành chính, địa chính, dữ liệu nhà nước Việt Nam (lưu ý tham số chuyển đổi datum khi về WGS 84)']
              ]
            },
            note: {
              kind: 'warn',
              title: 'SRID = 0 (không xác định)',
              text: 'Nếu thấy `ST_SRID(geom) = 0`, PostGIS sẽ từ chối `ST_Transform`, không cho join với bảng `SRID = 4326` và dễ tính sai toàn bộ.'
            }
          },
          {
            heading: 'Tra cứu định nghĩa hệ tọa độ ngay trong PostGIS',
            text: 'Bảng `spatial_ref_sys` lưu sẵn thông số phép chiếu cho các `SRID` phổ biến.',
            example: {
              title: 'Kiểm tra SRID 4326, 3857, 32648, 3405',
              desc: 'Xem tên đăng ký và 1 phần chuỗi mô tả `srtext` (bấm `▶ Thử ngay`).',
              sql: `SELECT srid, auth_name, auth_srid, LEFT(srtext, 48) AS ten_he_toa_do
FROM spatial_ref_sys
WHERE srid IN (4326, 3857, 32648, 3405)
ORDER BY srid;`
            }
          }
        ],
        quiz: {
          prompt: 'Mã `EPSG` nào là hệ tọa độ phẳng `UTM Zone 48N` tính bằng **mét** thường dùng cho TP.HCM để đo đạc và làm buffer nhanh?',
          code: 'SELECT ST_Transform(geom, ____) FROM wards;',
          answer: '32648',
          hint: 'Bắt đầu bằng `326..` (UTM Bắc bán cầu, múi 48).',
          explain: '`EPSG:32648` là `WGS 84 / UTM zone 48N`, đơn vị mét, độ méo rất thấp cho khu vực TP.HCM.'
        },
        practice: {
          prompt: 'Kiểm tra mã `SRID` của từng lớp bản đồ trong `gis_roadmap`: dùng `UNION ALL` lấy `bang`, `MIN(ST_SRID(geom)) AS srid`, `COUNT(DISTINCT ST_SRID(geom)) AS so_srid` từ `wards`, `roads`, `facilities` (lọc `geom IS NOT NULL`) và `flood_zones`.',
          starter: 'SELECT \'wards\' AS bang, MIN(ST_SRID(geom)) AS srid, COUNT(DISTINCT ST_SRID(geom)) AS so_srid FROM wards\n-- Bổ sung 3 bảng còn lại bằng UNION ALL\n',
          hint: 'Đừng quên `WHERE geom IS NOT NULL` ở bảng `facilities`.',
          sql: 'SELECT \'wards\' AS bang, MIN(ST_SRID(geom)) AS srid, COUNT(DISTINCT ST_SRID(geom)) AS so_srid FROM wards UNION ALL SELECT \'roads\', MIN(ST_SRID(geom)), COUNT(DISTINCT ST_SRID(geom)) FROM roads UNION ALL SELECT \'facilities\', MIN(ST_SRID(geom)), COUNT(DISTINCT ST_SRID(geom)) FROM facilities WHERE geom IS NOT NULL UNION ALL SELECT \'flood_zones\', MIN(ST_SRID(geom)), COUNT(DISTINCT ST_SRID(geom)) FROM flood_zones;'
        }
      },
      {
        id: 'gis-make-point',
        levelRef: 2,
        sample: 'gis_roadmap',
        title: 'ST_MakePoint(lon, lat) & Bẫy đảo trục',
        lvl: 'Cơ bản',
        intro: 'Trong Google Maps bạn thường copy cặp `(Vĩ độ, Kinh độ)` = `(10.77, 106.70)`. Nhưng trong PostGIS, chuẩn toán học luôn là **`(X, Y) = (Kinh độ, Vĩ độ)`** — tức `ST_MakePoint(106.70, 10.77)`!',
        syntax: '-- ĐÚNG: (Kinh độ / X, Vĩ độ / Y) kèm gắn SRID 4326\nST_SetSRID(ST_MakePoint(106.6980, 10.7725), 4326)\n\n-- Cách viết ngắn tương đương (PostGIS 3.2+):\nST_Point(106.6980, 10.7725, 4326)',
        sections: [
          {
            heading: 'Khung tọa độ kiểm tra nhanh cho Việt Nam & TP.HCM',
            bullets: [
              '**Toàn Việt Nam:** Kinh độ (`ST_X`) khoảng `102° .. 110°`, Vĩ độ (`ST_Y`) khoảng `8° .. 24°`.',
              '**TP.HCM (`gis_roadmap`):** Kinh độ khoảng `106.6 .. 106.8`, Vĩ độ khoảng `10.7 .. 10.9`.',
              '**Hậu quả khi đảo trục:** Nhập `ST_MakePoint(10.77, 106.70)` khiến điểm rơi vào vĩ độ `106.7°` (> `90°` — nằm ngoài giới hạn Bắc Cực!) và báo lỗi khi ép `::geography`!'
            ],
            note: {
              kind: 'warn',
              title: 'Dòng lỗi thật trong bảng raw_poi_dirty',
              text: 'Bản ghi `raw_id = 3` (`Điểm Đảo LatLon Lỗi`) đang lưu `POINT(10.7769 106.7009)`! Nhờ kiểm tra `ST_X` / `ST_Y`, ta phát hiện ngay trước khi đưa vào bảng chính.'
            }
          },
          {
            heading: 'Bắt sống điểm đảo trục bằng ST_X và ST_Y',
            text: 'Luôn kiểm tra `raw_wkt IS NOT NULL AND src_srid IS NOT NULL` trước khi gọi `ST_GeomFromText`.',
            example: {
              title: 'Quét các điểm trong raw_poi_dirty có tọa độ ngoài vùng TP.HCM',
              desc: 'Phát hiện dòng `raw_id = 3` bị đảo Kinh độ/Vĩ độ.',
              sql: `WITH parsed AS (
  SELECT raw_id, poi_name,
    CASE WHEN raw_wkt IS NOT NULL AND src_srid IS NOT NULL
         THEN ST_GeomFromText(raw_wkt, src_srid)
    END AS geom
  FROM raw_poi_dirty
)
SELECT raw_id, poi_name,
  ROUND(ST_X(geom)::numeric, 4) AS lon_x,
  ROUND(ST_Y(geom)::numeric, 4) AS lat_y,
  CASE WHEN ST_Y(geom) > 90 OR ST_Y(geom) < -90 THEN 'LOI_DAO_LATLON' ELSE 'OK_TRUC' END AS kiem_tra
FROM parsed
WHERE geom IS NOT NULL AND NOT ST_IsEmpty(geom) AND ST_GeometryType(geom) = 'ST_Point'
ORDER BY raw_id;`,
              output: {
                cols: ['raw_id', 'poi_name', 'lon_x', 'lat_y', 'kiem_tra'],
                rows: [
                  [1, '  Quán Cà Phê Q1 ', '106.7005', '10.7755', 'OK_TRUC'],
                  [2, 'Quán Cà Phê Q1', '106.7005', '10.7755', 'OK_TRUC'],
                  [3, 'Điểm Đảo LatLon Lỗi', '10.7769', '106.7009', 'LOI_DAO_LATLON'],
                  [8, 'Nhà Sách Nguyễn Huệ', '106.7022', '10.7740', 'OK_TRUC']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Điền đúng thứ tự tham số cho `Chợ Bến Thành` (kinh độ `106.6980`, vĩ độ `10.7725`):',
          code: 'SELECT ST_SetSRID(ST_MakePoint(____), 4326);',
          answer: ['106.6980, 10.7725', '106.698, 10.7725'],
          hint: 'Nhớ quy tắc `(X, Y) = (lon, lat)` — kinh độ Việt Nam (~106.7) đứng trước.',
          explain: 'Trong PostGIS, `ST_MakePoint(lon, lat)` luôn nhận **Kinh độ trước, Vĩ độ sau**.'
        },
        practice: {
          prompt: 'Từ bảng `facilities`, lấy 5 điểm đầu (`fac_id <= 5`) kèm `lon = ROUND(ST_X(geom)::numeric, 4)`, `lat = ROUND(ST_Y(geom)::numeric, 4)` và tạo lại điểm đó bằng `ST_AsText(ST_SetSRID(ST_MakePoint(ST_X(geom), ST_Y(geom)), 4326)) AS wkt_check`, sắp xếp theo `fac_id`.',
          starter: 'SELECT fac_id, fac_name,\n  -- Lấy lon, lat và kiểm tra ST_MakePoint\nFROM facilities\nWHERE fac_id <= 5\nORDER BY fac_id;\n',
          hint: 'Gọi `ROUND(ST_X(geom)::numeric, 4)` và `ROUND(ST_Y(geom)::numeric, 4)`.',
          sql: 'SELECT fac_id, fac_name, ROUND(ST_X(geom)::numeric, 4) AS lon, ROUND(ST_Y(geom)::numeric, 4) AS lat, ST_AsText(ST_SetSRID(ST_MakePoint(ST_X(geom), ST_Y(geom)), 4326)) AS wkt_check FROM facilities WHERE fac_id <= 5 ORDER BY fac_id;'
        }
      },
      {
        id: 'gis-wkt-ewkt',
        levelRef: 2,
        sample: 'gis_roadmap',
        title: 'Đọc & xuất WKT, EWKT, WKB & GeoJSON',
        lvl: 'Cơ bản',
        intro: 'Dữ liệu hình học trong database được lưu dạng nhị phân tối ưu, nhưng bạn thường cần đọc/ghi bằng văn bản `WKT`, `EWKT` (có kèm `SRID`), nhị phân chuẩn `WKB` hoặc `GeoJSON` cho web.',
        syntax: '-- Đọc vào từ chuỗi\nST_GeomFromText(\'POINT(106.698 10.7725)\', 4326)\nST_GeomFromEWKT(\'SRID=4326;POINT(106.698 10.7725)\')\nST_GeomFromGeoJSON(\'{"type":"Point","coordinates":[106.698,10.7725]}\')\n\n-- Xuất ra hiển thị\nST_AsText(geom)     -- WKT\nST_AsEWKT(geom)     -- EWKT (kèm SRID=...;)\nST_AsBinary(geom)   -- WKB (bytea)\nST_AsGeoJSON(geom)  -- GeoJSON',
        sections: [
          {
            heading: '4 định dạng biểu diễn hình học thông dụng',
            table: {
              headers: ['Định dạng', 'Có lưu SRID?', 'Hàm nhập / xuất', 'Dùng khi nào'],
              rows: [
                ['WKT', 'Không', '`ST_GeomFromText` / `ST_AsText`', 'Dễ đọc bằng mắt, phổ biến trong CSV & debug'],
                ['EWKT', 'Có', '`ST_GeomFromEWKT` / `ST_AsEWKT`', 'Chuẩn riêng PostGIS, không lo rơi mất `SRID`'],
                ['WKB / EWKB', 'EWKB có', '`ST_GeomFromWKB` / `ST_AsBinary`', 'Truyền dữ liệu nhị phân nhanh qua Python/JDBC'],
                ['GeoJSON', 'Mặc định 4326', '`ST_GeomFromGeoJSON` / `ST_AsGeoJSON`', 'Trả API trực tiếp cho bản đồ Leaflet / Mapbox']
              ]
            },
            note: {
              kind: 'info',
              title: 'Bẫy khi dùng ST_GeomFromGeoJSON',
              text: 'Mặc định `ST_GeomFromGeoJSON` gán `SRID = 4326` cho hình học đầu ra. Nếu bạn truyền chuỗi `WKT` vào `ST_GeomFromText(wkt)` mà quên tham số `srid`, kết quả sẽ mang `SRID = 0`!'
            }
          },
          {
            heading: 'Xem cả 4 dạng xuất của Chợ Bến Thành',
            text: 'Chạy để so sánh `WKT`, `EWKT`, `GeoJSON` và độ dài `WKB` (byte) trên cùng 1 điểm.',
            example: {
              title: 'Xuất fac_id = 4 sang WKT, EWKT, GeoJSON và byte WKB',
              desc: 'Chú ý `EWKT` luôn có tiền tố `SRID=4326;`.',
              sql: `SELECT fac_name,
  ST_AsText(geom) AS wkt,
  ST_AsEWKT(geom) AS ewkt,
  ST_AsGeoJSON(geom) AS geojson,
  octet_length(ST_AsBinary(geom)) AS wkb_bytes
FROM facilities
WHERE fac_id = 4;`,
              output: {
                cols: ['fac_name', 'wkt', 'ewkt', 'geojson', 'wkb_bytes'],
                rows: [
                  ['Chợ Bến Thành', 'POINT(106.698 10.7725)', 'SRID=4326;POINT(106.698 10.7725)', '{"type":"Point","coordinates":[106.698,10.7725]}', 21]
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Hàm nào xuất hình học ra chuỗi văn bản **có kèm sẵn** tiền tố `SRID=4326;`?',
          code: 'SELECT ____(geom) FROM facilities WHERE fac_id = 4;',
          answer: ['ST_AsEWKT', 'st_asewkt'],
          hint: 'Chữ `E` đứng trước `WKT` nghĩa là *Extended*.',
          explain: '`ST_AsEWKT(geom)` xuất Extended WKT có kèm thông tin `SRID`, giúp tránh mất hệ tọa độ khi copy/log.'
        },
        practice: {
          prompt: 'Đọc bảng `raw_poi_dirty` một cách an toàn: với các dòng `raw_wkt IS NOT NULL AND src_srid IS NOT NULL`, chuyển sang geometry bằng `ST_GeomFromText(raw_wkt, src_srid)` bên trong `CASE WHEN`, rồi trả về `raw_id`, `poi_name`, `ST_AsEWKT(...) AS ewkt`, sắp xếp theo `raw_id`.',
          starter: 'SELECT raw_id, poi_name,\n  CASE\n    WHEN raw_wkt IS NOT NULL AND src_srid IS NOT NULL\n    THEN -- Chuyển WKT sang EWKT\n  END AS ewkt\nFROM raw_poi_dirty\nORDER BY raw_id;\n',
          hint: 'Bên trong `THEN` viết `ST_AsEWKT(ST_GeomFromText(raw_wkt, src_srid))`.',
          sql: 'SELECT raw_id, poi_name, CASE WHEN raw_wkt IS NOT NULL AND src_srid IS NOT NULL THEN ST_AsEWKT(ST_GeomFromText(raw_wkt, src_srid)) END AS ewkt FROM raw_poi_dirty ORDER BY raw_id;'
        }
      },
      {
        id: 'gis-setsrid-transform',
        levelRef: 2,
        sample: 'gis_roadmap',
        title: 'ST_SetSRID vs ST_Transform',
        lvl: 'Trung cấp',
        intro: 'Hai hàm này rất hay bị dùng nhầm! **`ST_SetSRID`** chỉ dán lại nhãn hệ tọa độ mà **giữ nguyên số**; còn **`ST_Transform`** thực sự **tính toán lại con số** sang hệ tọa độ mới.',
        syntax: '-- 1. Chỉ gắn/sửa nhãn (không đổi con số x, y)\nST_SetSRID(geom, 4326)\n\n-- 2. Chuyển đổi toán học sang hệ tọa độ mới (con số x, y thay đổi!)\nST_Transform(geom, 32648)',
        sections: [
          {
            heading: 'Khi nào dùng cái nào?',
            table: {
              headers: ['Tình huống', 'Dùng hàm nào', 'Con số (X, Y) có đổi không?'],
              rows: [
                ['Điểm mới tạo từ `ST_MakePoint(106.7, 10.77)` chưa có nhãn (`SRID = 0`)', '`ST_SetSRID(g, 4326)`', 'Không (chỉ gán nhãn 4326)'],
                ['Dòng `raw_poi_dirty` `raw_id = 4` bị thiếu `src_srid`, nhưng tọa độ rõ ràng là GPS', '`ST_SetSRID(ST_GeomFromText(wkt, 0), 4326)` hoặc truyền thẳng `4326`', 'Không'],
                ['Cần đổi từ GPS `4326` (độ) sang `UTM 32648` (mét) để tính diện tích/buffer', '`ST_Transform(g, 32648)`', '**Có** (ra tọa độ mét ~`685xxx, 1191xxx`)']
              ]
            },
            note: {
              kind: 'warn',
              title: 'Sai lầm nghiêm trọng',
              text: 'Gọi `ST_SetSRID(geom_4326, 32648)` sẽ dán nhãn "mét" lên số `106.7, 10.77` -> biến TP.HCM thành một điểm gần xích đạo châu Phi!'
            }
          },
          {
            heading: 'Chiếu tọa độ Chợ Bến Thành sang UTM 32648',
            text: 'Chạy để thấy `ST_SetSRID` giữ nguyên độ, còn `ST_Transform` đổi sang tọa độ mét hàng trăm nghìn.',
            example: {
              title: 'So sánh số liệu 4326 vs Transform 32648',
              desc: 'Kiểm chứng với `fac_id = 4` (bấm `▶ Thử ngay` để xem con số mét chính xác).',
              sql: `SELECT fac_name,
  ST_SRID(geom) AS srid_goc,
  ROUND(ST_X(geom)::numeric, 4) AS x_4326,
  ROUND(ST_Y(geom)::numeric, 4) AS y_4326,
  ROUND(ST_X(ST_Transform(geom, 32648))::numeric, 1) AS x_32648_m,
  ROUND(ST_Y(ST_Transform(geom, 32648))::numeric, 1) AS y_32648_m
FROM facilities
WHERE fac_id = 4;`
            }
          }
        ],
        quiz: {
          prompt: 'Dữ liệu `geom` đang ở `EPSG:4326` (độ). Muốn đổi tọa độ sang `EPSG:32648` (mét) để tính buffer phẳng, dùng hàm nào?',
          code: 'SELECT ____(geom, 32648) FROM wards;',
          answer: ['ST_Transform', 'st_transform'],
          hint: 'Không phải `ST_SetSRID` — hàm này thực hiện phép biến đổi chiếu toán học.',
          explain: '`ST_Transform(geom, 32648)` chiếu lại toàn bộ đỉnh sang hệ tọa độ mét `UTM Zone 48N`.'
        },
        practice: {
          prompt: 'Xử lý bảng `raw_poi_dirty` cho các dòng có `raw_wkt` không NULL và không phải `POINT EMPTY`: dùng `COALESCE(src_srid, 4326)` bên trong `CASE WHEN` để gắn đúng `SRID = 4326`, rồi với các điểm hợp lệ (`ST_Y <= 90`) tính thêm `ST_AsText(ST_Transform(..., 32648))` hoặc trả về `raw_id`, `poi_name`, `ST_SRID(g) AS srid`, `ROUND(ST_X(g)::numeric, 4) AS lon`.',
          starter: 'WITH fixed AS (\n  SELECT raw_id, poi_name,\n    CASE WHEN raw_wkt IS NOT NULL\n         THEN ST_GeomFromText(raw_wkt, COALESCE(src_srid, 4326))\n    END AS g\n  FROM raw_poi_dirty\n)\nSELECT raw_id, poi_name, ST_SRID(g) AS srid,\n  ROUND(ST_X(g)::numeric, 4) AS lon\nFROM fixed\nWHERE g IS NOT NULL AND NOT ST_IsEmpty(g) AND ST_GeometryType(g) = \'ST_Point\'\nORDER BY raw_id;\n',
          hint: 'Đoạn `COALESCE(src_srid, 4326)` đã cứu được `raw_id = 4` bị thiếu `src_srid`. Bổ sung điều kiện `AND ST_Y(g) BETWEEN -90 AND 90` để loại dòng đảo trục `raw_id = 3`.',
          sql: 'WITH fixed AS (SELECT raw_id, poi_name, CASE WHEN raw_wkt IS NOT NULL THEN ST_GeomFromText(raw_wkt, COALESCE(src_srid, 4326)) END AS g FROM raw_poi_dirty) SELECT raw_id, poi_name, ST_SRID(g) AS srid, ROUND(ST_X(g)::numeric, 4) AS lon FROM fixed WHERE g IS NOT NULL AND NOT ST_IsEmpty(g) AND ST_GeometryType(g) = \'ST_Point\' AND ST_Y(g) BETWEEN -90 AND 90 ORDER BY raw_id;'
        }
      },
      {
        id: 'gis-lines-polys-build',
        levelRef: 2,
        sample: 'gis_roadmap',
        title: 'Dựng LineString, Polygon, Envelope & Multi*',
        lvl: 'Trung cấp',
        intro: 'Ngoài việc đọc từ WKT, bạn có thể lắp ghép hình học trực tiếp bằng SQL: nối nhiều điểm thành đường (`ST_MakeLine`), khép kín đường thành vùng (`ST_MakePolygon`), dựng hình chữ nhật bao (`ST_MakeEnvelope`) và gom thành `Multi*`.',
        syntax: '-- Nối các điểm thành đường\nST_MakeLine(p1, p2)\nST_MakeLine(geom ORDER BY recorded_at)  -- dạng aggregate!\n\n-- Dựng hình chữ nhật (xmin, ymin, xmax, ymax, srid)\nST_MakeEnvelope(106.69, 10.77, 106.71, 10.79, 4326)\n\n-- Dựng đa giác từ vòng khép kín (đỉnh đầu = đỉnh cuối)\nST_MakePolygon(closed_linestring)',
        sections: [
          {
            heading: 'Các hàm dựng hình hay dùng nhất',
            bullets: [
              '**`ST_MakeLine`:** Nối 2 điểm, mảng điểm hoặc gom cả cột `ORDER BY` (ví dụ vẽ quỹ đạo di chuyển shipper từ `delivery_pings`).',
              '**`ST_MakePolygon`:** Nhận `LineString` **đã khép kín** (`ST_IsClosed = true`, tối thiểu 4 điểm). Có thể truyền tham số thứ 2 là mảng các vòng lỗ (holes).',
              '**`ST_MakeEnvelope(xmin, ymin, xmax, ymax, srid)`:** Tạo nhanh khung chữ nhật tìm kiếm (bounding box), rất nhanh và tiện test.',
              '**`ST_Multi(geom)`:** Ép hình đơn (`Polygon`) lên dạng đa hình (`MultiPolygon`) để lưu vừa cột `geometry(MultiPolygon, 4326)`.'
            ],
            note: {
              kind: 'info',
              title: 'Bẫy vòng không khép kín',
              text: '`ST_MakePolygon` sẽ báo lỗi nếu điểm đầu và điểm cuối của `LineString` không trùng khít. Dùng `ST_AddPoint(line, ST_StartPoint(line))` để đóng vòng an toàn!'
            }
          },
          {
            heading: 'Dựng đường nối các bệnh viện & khung bao TP.HCM',
            text: 'Chạy để tạo 1 tuyến đường nối 3 điểm bệnh viện (`fac_id` 1, 2, 9) và kiểm tra số đỉnh bằng `ST_NumPoints`.',
            example: {
              title: 'Nối 3 bệnh viện thành LineString và tạo Polygon từ Envelope',
              desc: 'Dùng `ST_MakeLine` (aggregate) kết hợp `ST_Envelope` & `ST_Multi`.',
              sql: `SELECT
  ST_GeometryType(ST_MakeLine(geom ORDER BY fac_id)) AS loai_tuyen,
  ST_NumPoints(ST_MakeLine(geom ORDER BY fac_id)) AS so_dinh_tuyen,
  ST_GeometryType(ST_Envelope(ST_MakeLine(geom ORDER BY fac_id))) AS loai_khung,
  ST_GeometryType(ST_Multi(ST_Envelope(ST_MakeLine(geom ORDER BY fac_id)))) AS kieu_multi
FROM facilities
WHERE fac_id IN (1, 2, 9);`,
              output: {
                cols: ['loai_tuyen', 'so_dinh_tuyen', 'loai_khung', 'kieu_multi'],
                rows: [['ST_LineString', 3, 'ST_Polygon', 'ST_MultiPolygon']]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Hàm nào tạo nhanh hình chữ nhật từ 4 tọa độ `(xmin, ymin, xmax, ymax, srid)`?',
          code: 'SELECT ____(106.69, 10.77, 106.71, 10.79, 4326);',
          answer: ['ST_MakeEnvelope', 'st_makeenvelope'],
          hint: 'Tiếng Anh của "phong bì / khung bao" là *Envelope*.',
          explain: '`ST_MakeEnvelope(xmin, ymin, xmax, ymax, srid)` tạo trực tiếp Polygon chữ nhật gắn sẵn `SRID`.'
        },
        practice: {
          prompt: 'Dựng quỹ đạo `LineString` cho riêng `shipper_id = 1` từ bảng `delivery_pings` (sắp xếp đỉnh theo `recorded_at`): trả về `shipper_id`, `ST_NumPoints(ST_MakeLine(geom ORDER BY recorded_at)) AS so_diem` và `ST_GeometryType(ST_MakeLine(geom ORDER BY recorded_at)) AS kieu_hinh`.',
          starter: 'SELECT shipper_id,\n  -- Đếm số đỉnh và lấy kiểu hình học của đường ST_MakeLine\nFROM delivery_pings\nWHERE shipper_id = 1\nGROUP BY shipper_id;\n',
          hint: 'Nhớ đặt `ORDER BY recorded_at` bên trong `ST_MakeLine(geom ORDER BY recorded_at)`.',
          sql: 'SELECT shipper_id, ST_NumPoints(ST_MakeLine(geom ORDER BY recorded_at)) AS so_diem, ST_GeometryType(ST_MakeLine(geom ORDER BY recorded_at)) AS kieu_hinh FROM delivery_pings WHERE shipper_id = 1 GROUP BY shipper_id;'
        }
      },
      {
        id: 'gis-affine-flip',
        levelRef: 2,
        sample: 'gis_roadmap',
        title: 'ST_FlipCoordinates, ST_Translate, ST_Rotate & Typmod',
        lvl: 'Trung cấp',
        intro: 'PostGIS hỗ trợ chỉnh sửa tọa độ trực tiếp bằng phép biến đổi hình học (`ST_FlipCoordinates`, `ST_Translate`, `ST_Rotate`) và ràng buộc chặt kiểu cột bằng `Typmod` ngay trong `CREATE TABLE`.',
        syntax: '-- Đảo trục (lat, lon) -> (lon, lat)\nST_FlipCoordinates(geom)\n\n-- Tịnh tiến theo độ dịch (dx, dy)\nST_Translate(geom, 0.001, -0.001)\n\n-- Xoay ngược chiều kim đồng hồ (radian) quanh tâm điểm\nST_Rotate(geom, pi()/4, center_point)\n\n-- Khai báo Typmod chặt chẽ khi tạo bảng\ngeom geometry(Point, 4326) NOT NULL',
        sections: [
          {
            heading: 'Ý nghĩa 3 phép biến đổi & Typmod',
            table: {
              headers: ['Tính năng', 'Công dụng thực tế'],
              rows: [
                ['ST_FlipCoordinates(g)', 'Sửa nhanh các điểm bị nhập ngược `(lat, lon)` như dòng `raw_id = 3` trong `raw_poi_dirty`'],
                ['ST_Translate(g, dx, dy)', 'Dịch chuyển toàn bộ hình theo trục X, Y (ví dụ tạo ô lưới, dịch giả lập, hiệu chỉnh sai số GPS cố định)'],
                ['ST_Rotate(g, rad, origin)', 'Xoay hình quanh điểm neo `origin` (nếu bỏ `origin`, mặc định xoay quanh gốc `(0, 0)`!)'],
                ['Typmod `geometry(Point, 4326)`', 'Khóa chặt bảng chỉ nhận đúng `Point` và đúng `SRID = 4326` — ngăn chèn nhầm `Polygon` hoặc `SRID = 0`']
              ]
            },
            note: {
              kind: 'tip',
              title: 'Nên ghi rõ Typmod khi tạo bảng',
              text: 'So với `geom geometry` chung chung, khai báo `geom geometry(Polygon, 4326)` giúp view `geometry_columns` hiển thị chính xác loại hình & `SRID`, đồng thời chặn lỗi ngay lúc `INSERT`.'
            }
          },
          {
            heading: 'Sửa điểm đảo trục raw_id = 3 bằng ST_FlipCoordinates',
            text: 'Bản ghi `raw_id = 3` đang có `x = 10.7769, y = 106.7009`. Đảo lại một lần là về đúng trung tâm TP.HCM!',
            example: {
              title: 'Sửa dòng đảo Lat/Lon và thử dịch chuyển',
              desc: 'Bảo vệ `ST_GeomFromText` trong `CASE WHEN` rồi gọi `ST_FlipCoordinates` và `ST_Translate`. Bấm `▶ Thử ngay`.',
              sql: `WITH p AS (
  SELECT raw_id, poi_name,
    CASE WHEN raw_wkt IS NOT NULL AND src_srid IS NOT NULL
         THEN ST_GeomFromText(raw_wkt, src_srid)
    END AS geom
  FROM raw_poi_dirty
  WHERE raw_id = 3
)
SELECT poi_name,
  ST_AsText(geom) AS truoc_khi_sua,
  ST_AsText(ST_FlipCoordinates(geom)) AS sau_khi_flip,
  ST_AsText(ST_Translate(ST_FlipCoordinates(geom), 0.001, 0.001)) AS sau_khi_dich
FROM p;`
            }
          }
        ],
        quiz: {
          prompt: 'Hàm nào dùng để hoán đổi tọa độ X và Y của điểm bị đảo `(lat, lon)`?',
          code: 'SELECT ____(geom) FROM raw_fixed WHERE raw_id = 3;',
          answer: ['ST_FlipCoordinates', 'st_flipcoordinates'],
          hint: 'Cụm từ tiếng Anh nghĩa là "lật / đảo tọa độ".',
          explain: '`ST_FlipCoordinates(geom)` hoán đổi trực tiếp trục `X <-> Y` cho mọi đỉnh của hình học.'
        },
        practice: {
          prompt: 'Từ `wards` lấy riêng `ward_id = 1` (`Phường Bến Nghé`): dịch `geom` lên phía Đông `+0.002` và phía Bắc `+0.001` bằng `ST_Translate`, sau đó xoay `pi()/4` (45°) quanh tâm `ST_Centroid(geom)` bằng `ST_Rotate`. Trả về `ward_name`, `ST_AsText(ST_Centroid(geom)) AS tam_goc` và `ST_AsText(ST_Centroid(ST_Translate(geom, 0.002, 0.001))) AS tam_moi` kèm `ST_IsValid(ST_Rotate(geom, pi()/4, ST_Centroid(geom))) AS rotated_valid`.',
          starter: 'SELECT ward_name,\n  ST_AsText(ST_Centroid(geom)) AS tam_goc,\n  -- Dịch và xoay quanh tâm\nFROM wards\nWHERE ward_id = 1;\n',
          hint: 'Truyền tham số thứ 3 là `ST_Centroid(geom)` vào `ST_Rotate(geom, pi()/4, ST_Centroid(geom))`.',
          sql: 'SELECT ward_name, ST_AsText(ST_Centroid(geom)) AS tam_goc, ST_AsText(ST_Centroid(ST_Translate(geom, 0.002, 0.001))) AS tam_moi, ST_IsValid(ST_Rotate(geom, pi()/4, ST_Centroid(geom))) AS rotated_valid FROM wards WHERE ward_id = 1;'
        }
      }
    ]
  },

  /* =====================================================================
   * CHƯƠNG 3 · QUAN HỆ KHÔNG GIAN (SPATIAL PREDICATES) (5 bài)
   * ===================================================================== */
  {
    id: 'ch-gis-03',
    name: 'Chương 3 · Quan hệ không gian (Spatial Predicates)',
    levelRef: 3,
    summary: 'Phân biệt chính xác ST_Intersects, &&, ST_Contains, ST_Within, ST_Covers, ST_Touches, ST_Crosses, DE-9IM, ST_DWithin và KNN (<->).',
    lessons: [
      {
        id: 'gis-intersects-bbox',
        levelRef: 3,
        sample: 'gis_roadmap',
        title: 'ST_Intersects, ST_Disjoint & toán tử &&',
        lvl: 'Cơ bản',
        intro: '`ST_Intersects(a, b)` kiểm tra 2 hình học có ít nhất một điểm chung hay không (bao gồm chạm biên) và tự động tận dụng Spatial Index qua toán tử khung bao `&&`.',
        syntax: '-- Khung bao (bounding box) giao nhau — cực nhanh, chỉ lọc thô\na.geom && b.geom\n\n-- Giao nhau hình học chính xác (PostGIS tự kèm && để ăn GiST index)\nST_Intersects(a.geom, b.geom)\n\n-- Hoàn toàn rời nhau (KHÔNG ăn index trực tiếp)\nST_Disjoint(a.geom, b.geom)',
        sections: [
          {
            heading: 'Cơ chế 2 bước (Filter → Refine) của PostGIS',
            bullets: [
              '**Bước 1 — Filter (`&&`):** So sánh hình chữ nhật bao ngoài (bounding box) trên cây chỉ mục `GiST`. Rất nhanh nhưng có thể dư (dương tính giả).',
              '**Bước 2 — Refine (`ST_Intersects`):** Chỉ chạy tính toán hình học chính xác trên các cặp đã vượt qua bước 1.',
              '**Cảnh báo `ST_Disjoint`:** `ST_Disjoint(a, b)` là phủ định của `ST_Intersects` nhưng **không tự dùng được GiST index**. Muốn tìm đối tượng không giao, ưu tiên `NOT ST_Intersects(a, b)` hoặc `LEFT JOIN ... ON ST_Intersects(...) WHERE b.id IS NULL`.'
            ]
          },
          {
            heading: 'Khi nào && = true nhưng ST_Intersects = false?',
            text: 'Đường chéo đi sượt phía trên góc trái `Phường Bến Nghé` (`ward_id = 1`) có khung bao chồng lên nhau, nhưng thực tế hai hình hoàn toàn tách rời.',
            example: {
              title: 'Minh họa sự khác biệt giữa && và ST_Intersects',
              desc: 'Kiểm tra đoạn thẳng gần góc trên-trái của `Phường Bến Nghé` (`ward_id = 1`).',
              sql: `WITH line_test AS (
  SELECT ST_GeomFromText('LINESTRING(106.688 10.781, 106.692 10.785)', 4326) AS g
)
SELECT w.ward_name,
  (w.geom && l.g) AS bbox_giao_nhau,
  ST_Intersects(w.geom, l.g) AS hinh_giao_nhau,
  ST_Disjoint(w.geom, l.g) AS hoan_toan_roi
FROM wards w, line_test l
WHERE w.ward_id = 1;`,
              output: {
                cols: ['ward_name', 'bbox_giao_nhau', 'hinh_giao_nhau', 'hoan_toan_roi'],
                rows: [['Phường Bến Nghé', true, false, true]]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Toán tử nào trong PostGIS kiểm tra **2 khung bao (bounding box)** có giao nhau hay không?',
          code: 'SELECT * FROM wards w JOIN flood_zones f ON w.geom ____ f.geom;',
          answer: '&&',
          hint: 'Gồm 2 dấu và viết liền nhau.',
          explain: 'Toán tử `&&` so sánh bounding box 2D cực nhanh và được `GiST` index hỗ trợ trực tiếp.'
        },
        practice: {
          prompt: 'Tìm các tuyến đường (`roads`) có giao với vùng ngập (`flood_zones`) bằng `ST_Intersects`, trả về `r.road_id`, `r.road_name`, `f.zone_name`, `f.severity`, sắp xếp theo `r.road_id, f.zone_id`.',
          starter: 'SELECT r.road_id, r.road_name, f.zone_name, f.severity\nFROM roads r\nJOIN flood_zones f ON -- Điều kiện giao nhau\nORDER BY r.road_id, f.zone_id;\n',
          hint: 'Dùng `ST_Intersects(r.geom, f.geom)`.',
          sql: 'SELECT r.road_id, r.road_name, f.zone_name, f.severity FROM roads r JOIN flood_zones f ON ST_Intersects(r.geom, f.geom) ORDER BY r.road_id, f.zone_id;'
        }
      },
      {
        id: 'gis-contains-within',
        levelRef: 3,
        sample: 'gis_roadmap',
        title: 'ST_Contains, ST_Within, ST_Covers & ST_CoveredBy',
        lvl: 'Trung cấp',
        intro: 'Khi gán cửa hàng/đơn hàng vào phường, sự khác biệt sống còn nằm ở **điểm nằm đúng trên đường biên**: `ST_Contains`/`ST_Within` trả về `false`, còn `ST_Covers`/`ST_CoveredBy` trả về `true`!',
        syntax: '-- Chứa/nằm hẳn bên trong (KHÔNG tính điểm nằm đúng trên viền)\nST_Contains(poly, pt)\nST_Within(pt, poly)\n\n-- Bao phủ/bị bao phủ (TÍNH CẢ điểm nằm đúng trên viền!)\nST_Covers(poly, pt)\nST_CoveredBy(pt, poly)',
        sections: [
          {
            heading: 'So sánh 4 hàm chứa & nằm trong',
            table: {
              headers: ['Hàm', 'Thứ tự tham số', 'Điểm nằm đúng trên biên?', 'Khuyên dùng'],
              rows: [
                ['ST_Contains(A, B)', 'A chứa B', '**`false`**', 'Khi bắt buộc phải nằm trọn bên trong ruột vùng'],
                ['ST_Within(A, B)', 'A nằm trong B', '**`false`**', 'Đảo thứ tự của `ST_Contains`'],
                ['ST_Covers(A, B)', 'A bao phủ B', '**`true`**', '**Khuyên dùng** khi chia vùng giao hàng, gán phường không sót ranh giới'],
                ['ST_CoveredBy(A, B)', 'A bị B bao phủ', '**`true`**', 'Đảo thứ tự của `ST_Covers`']
              ]
            },
            note: {
              kind: 'warn',
              title: 'Bẫy thực tế fac_id = 11 trong gis_roadmap',
              text: '`Cửa hàng Biên Giới` (`fac_id = 11`, tọa độ `106.6980, 10.7820`) nằm đúng cạnh chung của `Phường Bến Nghé` (1) và `Phường Đa Kao` (2). Nếu dùng `ST_Contains`, điểm này **bị rớt khỏi cả 2 phường**!'
            }
          },
          {
            heading: 'Kiểm chứng trên fac_id = 4 (trong ruột) và fac_id = 11 (trên biên)',
            text: 'Chạy để thấy ngay lý do Data Engineer thường chọn `ST_Covers` thay vì `ST_Contains` khi map POI vào địa giới hành chính.',
            example: {
              title: 'So sánh ST_Contains, ST_Within, ST_Covers, ST_CoveredBy',
              desc: 'Kiểm tra trên `Phường Bến Nghé` (`ward_id = 1`).',
              sql: `SELECT f.fac_id, f.fac_name,
  ST_Contains(w.geom, f.geom) AS contains,
  ST_Within(f.geom, w.geom) AS within,
  ST_Covers(w.geom, f.geom) AS covers,
  ST_CoveredBy(f.geom, w.geom) AS covered_by
FROM wards w
JOIN facilities f ON f.fac_id IN (4, 11)
WHERE w.ward_id = 1
ORDER BY f.fac_id;`,
              output: {
                cols: ['fac_id', 'fac_name', 'contains', 'within', 'covers', 'covered_by'],
                rows: [
                  [4, 'Chợ Bến Thành', true, true, true, true],
                  [11, 'Cửa hàng Biên Giới', false, false, true, true]
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Khi gán điểm vào vùng hành chính để **không làm sót điểm nằm đúng trên đường biên**, nên dùng hàm nào thay cho `ST_Contains(poly, pt)`?',
          code: 'SELECT * FROM wards w JOIN facilities f ON ____(w.geom, f.geom);',
          answer: ['ST_Covers', 'st_covers'],
          hint: 'Hàm này nghĩa là "bao phủ" (bắt đầu bằng `ST_C...`).',
          explain: '`ST_Covers(poly, pt)` trả về `true` cả khi điểm nằm trong ruột lẫn nằm đúng trên ranh giới đa giác.'
        },
        practice: {
          prompt: 'So sánh số cơ sở (đếm bằng `COUNT(f.fac_id)`) trong 5 phường hợp lệ (`ST_IsValid(w.geom)`) giữa `ST_Contains` và `ST_Covers`: trả về `ward_id`, `ward_name`, `so_contains`, `so_covers`, sắp xếp theo `ward_id`.',
          starter: 'SELECT w.ward_id, w.ward_name,\n  COUNT(f.fac_id) FILTER (WHERE ST_Contains(w.geom, f.geom)) AS so_contains,\n  -- Thêm so_covers bằng ST_Covers\nFROM wards w\nLEFT JOIN facilities f ON f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom) AND ST_Covers(w.geom, f.geom)\nWHERE ST_IsValid(w.geom)\nGROUP BY w.ward_id, w.ward_name\nORDER BY w.ward_id;\n',
          hint: 'Trong `FILTER`, dùng `ST_Covers(w.geom, f.geom)`. Phường 1 sẽ là 4 vs 5, Phường 2 là 2 vs 3!',
          sql: 'SELECT w.ward_id, w.ward_name, COUNT(f.fac_id) FILTER (WHERE ST_Contains(w.geom, f.geom)) AS so_contains, COUNT(f.fac_id) FILTER (WHERE ST_Covers(w.geom, f.geom)) AS so_covers FROM wards w LEFT JOIN facilities f ON f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom) AND ST_Covers(w.geom, f.geom) WHERE ST_IsValid(w.geom) GROUP BY w.ward_id, w.ward_name ORDER BY w.ward_id;'
        }
      },
      {
        id: 'gis-touches-crosses',
        levelRef: 3,
        sample: 'gis_roadmap',
        title: 'ST_Touches, ST_Crosses, ST_Overlaps & ST_Equals',
        lvl: 'Trung cấp',
        intro: 'Ngoài chứa và giao, PostGIS phân loại rõ 2 hình chạm cạnh nhau (`ST_Touches`), tuyến cắt xuyên vùng (`ST_Crosses`), 2 vùng cùng chiều đè một phần (`ST_Overlaps`) và bằng nhau về mặt hình học (`ST_Equals`).',
        syntax: 'ST_Touches(a, b)   -- chỉ chạm biên/đỉnh, phần ruột KHÔNG giao\nST_Crosses(a, b)   -- cắt xuyên qua nhau (vd: đường xuyên phường)\nST_Overlaps(a, b)  -- cùng chiều, giao một phần (không bên nào chứa hết bên kia)\nST_Equals(a, b)    -- giống nhau về vị trí/hình dạng (bỏ qua thứ tự đỉnh)',
        sections: [
          {
            heading: 'Ý nghĩa thực tế trong gis_roadmap',
            table: {
              headers: ['Hàm', 'Ví dụ đúng trong gis_roadmap', 'Ghi chú'],
              rows: [
                ['ST_Touches', '`Phường Bến Nghé` (1) và `Phường Đa Kao` (2)', 'Chỉ chung cạnh ngang `y = 10.782` -> tìm phường giáp ranh'],
                ['ST_Overlaps', '`Phường Võ Thị Sáu` (3) với Phường (1) và (2)', 'Hai polygon đè một phần -> phát hiện lỗi vẽ chồng ranh!'],
                ['ST_Crosses', '`Lê Duẩn` (2) cắt qua Phường (1) và (2)', 'Đường bắt đầu trong vùng này và đi sang vùng khác (khác `Nguyễn Huệ` nằm gọn trong Phường 1)'],
                ['ST_Equals', '`fac_id = 2` và `fac_id = 14`', 'Cùng tọa độ `(106.7105, 10.8005)` -> dùng bắt trùng hình học!']
              ]
            },
            note: {
              kind: 'info',
              title: 'ST_Equals vs toán tử =',
              text: '`ST_Equals` kiểm tra tương đương topo (không quan tâm đỉnh bắt đầu vòng polygon hay ngược chiều kim đồng hồ). Trong khi `=` trên `geometry` ở PostGIS hiện đại so sánh theo bounding box / nhị phân tùy ngữ cảnh — muốn bắt trùng hình dạng hãy dùng `ST_Equals`.'
            }
          },
          {
            heading: 'Kiểm tra cặp phường giáp ranh vs chồng lấn',
            text: 'Chạy để thấy ngay cặp `(1, 2)` chỉ chạm biên (`touches = true`), còn cặp `(1, 3)` và `(2, 3)` bị chồng lấn (`overlaps = true`).',
            example: {
              title: 'Rà soát quan hệ giữa 5 phường hợp lệ',
              desc: 'Lọc `a.ward_id < b.ward_id` để tránh lặp cặp ngược lại.',
              sql: `SELECT a.ward_id AS w_a, b.ward_id AS w_b,
  ST_Touches(a.geom, b.geom) AS giap_ranh,
  ST_Overlaps(a.geom, b.geom) AS chong_lan
FROM wards a
JOIN wards b ON a.ward_id < b.ward_id
WHERE ST_IsValid(a.geom) AND ST_IsValid(b.geom)
  AND ST_Intersects(a.geom, b.geom)
ORDER BY a.ward_id, b.ward_id;`,
              output: {
                cols: ['w_a', 'w_b', 'giap_ranh', 'chong_lan'],
                rows: [
                  [1, 2, true, false],
                  [1, 3, false, true],
                  [2, 3, false, true]
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Hàm nào kiểm tra hai `Polygon` có **chồng lấn một phần** lên nhau (phần ruột giao nhau nhưng không bên nào chứa trọn bên kia)?',
          code: 'SELECT a.ward_id, b.ward_id FROM wards a JOIN wards b ON ____(a.geom, b.geom);',
          answer: ['ST_Overlaps', 'st_overlaps'],
          hint: 'Tiếng Anh nghĩa là "chồng lấp / chồng lấn".',
          explain: '`ST_Overlaps(a, b)` trả `true` khi hai hình cùng chiều giao nhau một phần mà không bên nào bao trọn bên kia.'
        },
        practice: {
          prompt: 'Tìm các tuyến đường (`roads`) cắt xuyên qua biên của `Phường Bến Nghé` (`ward_id = 1`) bằng `ST_Crosses(r.geom, w.geom)`, trả về `r.road_id`, `r.road_name`, sắp xếp theo `r.road_id`.',
          starter: 'SELECT r.road_id, r.road_name\nFROM roads r\nJOIN wards w ON w.ward_id = 1\nWHERE -- Điều kiện đường cắt xuyên phường\nORDER BY r.road_id;\n',
          hint: 'Dùng `ST_Crosses(r.geom, w.geom)` — lưu ý `Nguyễn Huệ` (`road_id = 1`) nằm gọn bên trong nên sẽ KHÔNG xuất hiện!',
          sql: 'SELECT r.road_id, r.road_name FROM roads r JOIN wards w ON w.ward_id = 1 WHERE ST_Crosses(r.geom, w.geom) ORDER BY r.road_id;'
        }
      },
      {
        id: 'gis-de9im',
        levelRef: 3,
        sample: 'gis_roadmap',
        title: 'Ma trận DE-9IM & ST_Relate',
        lvl: 'Nâng cao',
        intro: 'Tất cả các hàm `ST_Intersects`, `ST_Contains`, `ST_Touches`, `ST_Crosses` đều chỉ là tên gọi tắt của các mẫu trong ma trận **DE-9IM** (Dimensionally Extended 9-Intersection Model). Khi gặp bài toán quan hệ biên tinh vi, `ST_Relate` là vũ khí tối thượng!',
        syntax: '-- Trả về chuỗi 9 ký tự mô tả quan hệ giữa 2 hình\nST_Relate(geom_a, geom_b)\n\n-- Kiểm tra hình học có khớp mẫu DE-9IM cụ thể không\nST_Relate(geom_a, geom_b, \'FF2F11212\')',
        sections: [
          {
            heading: 'Cách đọc chuỗi 9 ký tự DE-9IM',
            text: 'Mỗi hình học gồm 3 phần: **I**nterior (ruột), **B**oundary (biên), **E**xterior (bên ngoài). Chuỗi 9 ký tự đọc lần lượt theo hàng: `[II, IB, IE, BI, BB, BE, EI, EB, EE]`.',
            table: {
              headers: ['Ký tự', 'Ý nghĩa'],
              rows: [
                ['0 / 1 / 2', 'Phần giao có số chiều bằng `0` (điểm), `1` (đường), hoặc `2` (diện tích)'],
                ['F', 'Không giao nhau (tập rỗng)'],
                ['T', 'Khớp bất kỳ giao khác rỗng (`0`, `1` hoặc `2`)'],
                ['*', 'Bỏ qua ô này (khớp cả `T` lẫn `F`)']
              ]
            },
            note: {
              kind: 'tip',
              title: 'Bài toán hay gặp ngoài đời',
              text: 'Hai thửa đất chỉ chạm nhau tại **1 góc nhọn** có `BB = 0` (`ST_Touches` vẫn là `true`). Nếu muốn tìm hai thửa **chung một đoạn ranh giới dài** (cùng tường rào), chỉ cần kiểm tra `ST_Relate` với mẫu có `F` ở ô `II`, `1` ở ô `BB` (vị trí thứ 5) và ký tự đại diện `*` ở các ô còn lại (xem cú pháp phía trên)!'
            }
          },
          {
            heading: 'Xem ma trận DE-9IM thực tế trên wards',
            text: 'Phường 1 và Phường 2 chung cạnh ngang dài `0.016°` nên ô `BB` (vị trí thứ 5 trong chuỗi 9 ký tự) bằng **`1`**.',
            example: {
              title: 'Xuất chuỗi DE-9IM giữa Phường Bến Nghé (1) và Đa Kao (2)',
              desc: 'Kiểm chứng mẫu `FF2F11212` và mẫu chung đoạn cạnh (ô `BB = 1`).',
              sql: `SELECT a.ward_id AS w_a, b.ward_id AS w_b,
  ST_Relate(a.geom, b.geom) AS ma_de9im,
  ST_Relate(a.geom, b.geom, 'F***1****') AS chung_doan_canh
FROM wards a
JOIN wards b ON a.ward_id = 1 AND b.ward_id = 2;`,
              output: {
                cols: ['w_a', 'w_b', 'ma_de9im', 'chung_doan_canh'],
                rows: [[1, 2, 'FF2F11212', true]]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Trong chuỗi DE-9IM 9 ký tự, ký tự đại diện nào có nghĩa **"không quan tâm ô đó giao hay không"**?',
          code: 'ST_Relate(a.geom, b.geom, \'F___1____\')  -- thay bằng ký tự đại diện',
          answer: '*',
          hint: 'Giống ký tự wildcard quen thuộc trong biểu thức tìm kiếm.',
          explain: 'Dấu `*` khớp với mọi giá trị (`0`, `1`, `2`, `F`), giúp bạn chỉ cần khóa đúng các ô quan trọng trong ma trận.'
        },
        practice: {
          prompt: 'Dùng `ST_Relate` xuất ma trận DE-9IM cho 3 cặp phường hợp lệ `(1, 2)`, `(1, 3)`, `(1, 4)`: trả về `a.ward_id AS w_a`, `b.ward_id AS w_b`, `ST_Relate(a.geom, b.geom) AS de9im`, và cột `chung_canh` kiểm tra mẫu chung đoạn cạnh dài (vị trí `II = F`, `BB = 1`, các ô khác là `*`), sắp xếp theo `b.ward_id`.',
          starter: 'SELECT a.ward_id AS w_a, b.ward_id AS w_b,\n  ST_Relate(a.geom, b.geom) AS de9im,\n  -- Kiểm tra chung đoạn cạnh\nFROM wards a\nJOIN wards b ON a.ward_id = 1 AND b.ward_id IN (2, 3, 4)\nORDER BY b.ward_id;\n',
          hint: 'Dùng mẫu 9 ký tự với `F` ở vị trí 1, `1` ở vị trí 5 (`BB`) và ký tự đại diện `*` ở 7 vị trí còn lại — giống ví dụ ngay trên.',
          sql: 'SELECT a.ward_id AS w_a, b.ward_id AS w_b, ST_Relate(a.geom, b.geom) AS de9im, ST_Relate(a.geom, b.geom, \'F***1****\') AS chung_canh FROM wards a JOIN wards b ON a.ward_id = 1 AND b.ward_id IN (2, 3, 4) ORDER BY b.ward_id;'
        }
      },
      {
        id: 'gis-dwithin-knn',
        levelRef: 3,
        sample: 'gis_roadmap',
        title: 'ST_DWithin vs ST_Distance <= r & KNN (<->)',
        lvl: 'Trung cấp',
        intro: 'Tìm tài xế/cửa hàng trong bán kính `r` mét hoặc tìm `K` điểm gần nhất là bài toán phổ biến nhất trong PostGIS — nhưng viết sai hàm sẽ khiến truy vấn chậm gấp hàng trăm lần vì **mất index `GiST`**!',
        syntax: '-- ĐÚNG: Ăn Spatial Index GiST!\nWHERE ST_DWithin(a.geom::geography, b.geom::geography, 1000)\n\n-- SAI HIỆU NĂNG: Quét toàn bảng (Seq Scan), không dùng được index!\n-- WHERE ST_Distance(a.geom::geography, b.geom::geography) <= 1000\n\n-- KNN Top-3 gần nhất bằng toán tử <-> (dùng Index GiST!)\nORDER BY a.geom <-> b.geom\nLIMIT 3;',
        sections: [
          {
            heading: 'Vì sao ST_DWithin nhanh hơn ST_Distance <= r?',
            bullets: [
              '**`ST_DWithin(a, b, r)`:** PostGIS tự động mở rộng khung bao của `b` thêm bán kính `r`, dùng index `GiST` loại bỏ 99% điểm ở xa trước khi tính khoảng cách thật.',
              '**`ST_Distance(a, b) <= r`:** Không phải toán tử indexable -> PostgreSQL buộc phải tính khoảng cách tới **toàn bộ mọi dòng** trong bảng rồi mới lọc!',
              '**Toán tử KNN `<->`:** Dùng trong `ORDER BY ... LIMIT k` để tìm `K` láng giềng gần nhất trực tiếp trên cây `GiST R-Tree` (cẩn thận: trên `geometry(4326)` nó xếp hạng theo độ; muốn chuẩn mét hãy dùng `::geography` hoặc `32648`).'
            ],
            note: {
              kind: 'tip',
              title: 'Dùng biểu thức index cho geography',
              text: 'Nếu hay lọc `ST_DWithin(geom::geography, ..., r)`, hãy tạo thêm expression index `CREATE INDEX ... ON bang USING gist ((geom::geography));` để ăn index tối đa.'
            }
          },
          {
            heading: 'Tìm cơ sở gần Chợ Bến Thành nhất trong bán kính 1 km',
            text: 'Chạy thử để lọc các điểm hoạt động trong vòng `1000 m` quanh `Chợ Bến Thành` (`fac_id = 4`).',
            example: {
              title: 'Lọc bán kính 1 km bằng ST_DWithin + sắp xếp bằng mét',
              desc: 'Loại `NULL`, `POINT EMPTY` và chính điểm gốc (`fac_id <> 4`). Bấm `▶ Thử ngay` để xem khoảng cách mét.',
              sql: `SELECT b.fac_id, b.fac_name, b.category,
  ROUND(ST_Distance(a.geom::geography, b.geom::geography)::numeric, 1) AS cach_met
FROM facilities a
JOIN facilities b ON b.fac_id <> a.fac_id
WHERE a.fac_id = 4
  AND b.is_active = 1
  AND b.geom IS NOT NULL AND NOT ST_IsEmpty(b.geom)
  AND ST_DWithin(a.geom::geography, b.geom::geography, 1000)
ORDER BY cach_met;`
            }
          }
        ],
        quiz: {
          prompt: 'Toán tử khoảng cách nào dùng trong mệnh đề `ORDER BY` để truy vấn **KNN (Top-K gần nhất)** tận dụng được chỉ mục `GiST`?',
          code: 'SELECT fac_name FROM facilities ORDER BY geom ____ target_geom LIMIT 3;',
          answer: '<->',
          hint: 'Hình dáng giống mũi tên hai chiều gồm 3 ký tự.',
          explain: 'Toán tử `<->` tính khoảng cách giữa 2 hình học và được `GiST` hỗ trợ trực tiếp cho bài toán Top-K gần nhất.'
        },
        practice: {
          prompt: 'Tìm **3 bệnh viện (`category = \'hospital\'`)** gần `Chợ Bến Thành` (`fac_id = 4`) nhất bằng toán tử KNN `<->` (lọc `geom IS NOT NULL AND NOT ST_IsEmpty(geom)`), hiển thị `fac_id`, `fac_name`, và `dist_m` (làm tròn 1 chữ số bằng `::geography`).',
          starter: 'SELECT h.fac_id, h.fac_name,\n  ROUND(ST_Distance(c.geom::geography, h.geom::geography)::numeric, 1) AS dist_m\nFROM facilities c\nJOIN facilities h ON h.category = \'hospital\' AND h.geom IS NOT NULL AND NOT ST_IsEmpty(h.geom)\nWHERE c.fac_id = 4\nORDER BY -- Dùng toán tử KNN <->\nLIMIT 3;\n',
          hint: 'Viết `ORDER BY h.geom::geography <-> c.geom::geography` (hoặc `h.geom <-> c.geom`).',
          sql: 'SELECT h.fac_id, h.fac_name, ROUND(ST_Distance(c.geom::geography, h.geom::geography)::numeric, 1) AS dist_m FROM facilities c JOIN facilities h ON h.category = \'hospital\' AND h.geom IS NOT NULL AND NOT ST_IsEmpty(h.geom) WHERE c.fac_id = 4 ORDER BY h.geom::geography <-> c.geom::geography LIMIT 3;'
        }
      }
    ]
  },

  /* =====================================================================
   * CHƯƠNG 4 · ĐO ĐẠC KHÔNG GIAN (MEASUREMENT) (4 bài)
   * ===================================================================== */
  {
    id: 'ch-gis-04',
    name: 'Chương 4 · Đo đạc không gian (Measurement)',
    levelRef: 3,
    summary: 'Đo khoảng cách, diện tích, chu vi, chiều dài đường, góc phương vị (Azimuth), chiếu điểm Project và tìm điểm gần nhất trên tuyến.',
    lessons: [
      {
        id: 'gis-distance',
        levelRef: 3,
        sample: 'gis_roadmap',
        title: 'ST_Distance, ST_DistanceSphere, ST_MaxDistance & Hausdorff',
        lvl: 'Trung cấp',
        intro: 'Ngoài `ST_Distance` (khoảng cách ngắn nhất), PostGIS cung cấp thêm `ST_DistanceSphere` (nhanh trên mặt cầu), `ST_MaxDistance` (cặp đỉnh xa nhất) và `ST_HausdorffDistance` (đo độ giống nhau giữa 2 hình/tuyến).',
        syntax: '-- Ngắn nhất trên ellipsoid WGS84 (chính xác nhất, đơn vị mét)\nST_Distance(a.geom::geography, b.geom::geography)\n\n-- Ngắn nhất trên mặt cầu hoàn hảo (nhanh hơn, sai số nhỏ ~0.3%)\nST_DistanceSphere(a.geom, b.geom)\n\n-- Xa nhất / Độ tương đồng tuyến (trên geometry UTM 32648 -> mét)\nST_MaxDistance(ST_Transform(a.geom, 32648), ST_Transform(b.geom, 32648))\nST_HausdorffDistance(ST_Transform(a.geom, 32648), ST_Transform(b.geom, 32648))',
        sections: [
          {
            heading: 'Chọn đúng hàm khoảng cách cho từng bài toán',
            table: {
              headers: ['Hàm', 'Đầu vào khuyên dùng', 'Ý nghĩa'],
              rows: [
                ['ST_Distance', '`geography` hoặc `32648`', 'Khoảng cách ngắn nhất chuẩn xác giữa 2 hình'],
                ['ST_DistanceSphere', '`geometry(4326)`', 'Ước lượng nhanh trên hình cầu, đỡ tốn CPU hơn `geography`'],
                ['ST_MaxDistance', '`geometry(32648)`', 'Khoảng cách xa nhất giữa 2 điểm bất kỳ của cặp hình (vd đường kính vùng)'],
                ['ST_HausdorffDistance', '`geometry(32648)`', 'Đo mức độ sai lệch hình dạng giữa 2 tuyến đường / 2 ranh giới (0 = trùng khớp)']
              ]
            },
            note: {
              kind: 'info',
              title: 'Luôn ép ::numeric trước ROUND()',
              text: 'Các hàm đo lường đều trả kiểu `double precision`. Trong PostgreSQL, viết `ROUND(ST_Distance(...), 1)` sẽ báo lỗi — bắt buộc viết `ROUND(ST_Distance(...)::numeric, 1)`!'
            }
          },
          {
            heading: 'So sánh 3 hàm khoảng cách giữa 2 bệnh viện TP.HCM',
            text: 'Chạy để so sánh khoảng cách `spheroid` (`geography`), `sphere` và `UTM 32648` giữa `BV Nhi Đồng 2` (`fac_id = 1`) và `BV Tai Mũi Họng` (`fac_id = 9`).',
            example: {
              title: 'Đối chiếu geography vs DistanceSphere vs UTM 32648',
              desc: 'Bấm `▶ Thử ngay` để xem chênh lệch rất nhỏ (chỉ vài cm–dm) trong phạm vi nội thành TP.HCM.',
              sql: `SELECT a.fac_name AS bv_a, b.fac_name AS bv_b,
  ROUND(ST_Distance(a.geom::geography, b.geom::geography)::numeric, 2) AS geog_m,
  ROUND(ST_DistanceSphere(a.geom, b.geom)::numeric, 2) AS sphere_m,
  ROUND(ST_Distance(ST_Transform(a.geom, 32648), ST_Transform(b.geom, 32648))::numeric, 2) AS utm_m
FROM facilities a
JOIN facilities b ON a.fac_id = 1 AND b.fac_id = 9;`
            }
          }
        ],
        quiz: {
          prompt: 'Hàm nào đo **mức độ khác biệt hình dạng** giữa 2 tuyến đường hoặc 2 đa giác (càng gần `0` nghĩa là càng giống nhau)?',
          code: 'SELECT ____(ST_Transform(a.geom, 32648), ST_Transform(b.geom, 32648));',
          answer: ['ST_HausdorffDistance', 'st_hausdorffdistance'],
          hint: 'Đặt theo tên nhà toán học Felix Hausdorff.',
          explain: '`ST_HausdorffDistance` đo khoảng cách cực đại từ một điểm trên hình này đến điểm gần nhất của hình kia — rất hữu ích khi so khớp 2 phiên bản tuyến đường.'
        },
        practice: {
          prompt: 'Với 5 phường hợp lệ (`ST_IsValid(geom)`), tính **đường kính lớn nhất** của chính phường đó bằng `ST_MaxDistance(ST_Transform(geom, 32648), ST_Transform(geom, 32648))` (làm tròn 1 chữ số) kèm `ward_id`, `ward_name`, sắp xếp giảm dần theo `max_dist_m`.',
          starter: 'SELECT ward_id, ward_name,\n  -- Tính ST_MaxDistance trên hệ 32648\nFROM wards\nWHERE ST_IsValid(geom)\nORDER BY max_dist_m DESC;\n',
          hint: 'Ép `::numeric` trước khi gọi `ROUND(..., 1) AS max_dist_m`.',
          sql: 'SELECT ward_id, ward_name, ROUND(ST_MaxDistance(ST_Transform(geom, 32648), ST_Transform(geom, 32648))::numeric, 1) AS max_dist_m FROM wards WHERE ST_IsValid(geom) ORDER BY max_dist_m DESC;'
        }
      },
      {
        id: 'gis-area-perim',
        levelRef: 3,
        sample: 'gis_roadmap',
        title: 'ST_Area & ST_Perimeter (4326 vs 3857 vs 32648 vs geography)',
        lvl: 'Trung cấp',
        intro: 'Diện tích tính bằng `EPSG:4326` ra **độ vuông** (vô nghĩa!), tính bằng **`EPSG:3857` (Web Mercator)** bị phóng đại sai số theo vĩ độ! Luôn dùng `geography` hoặc `UTM 32648` để ra `m²` / `km²` chuẩn xác.',
        syntax: '-- Diện tích (m²) & Chu vi (m) chuẩn trên mặt cầu WGS84\nSELECT ST_Area(geom::geography) AS dt_m2,\n       ST_Perimeter(geom::geography) AS cv_m\nFROM wards\nWHERE ST_IsValid(geom);',
        sections: [
          {
            heading: 'Tại sao không bao giờ đo diện tích trên EPSG:3857?',
            bullets: [
              '**Phép chiếu Web Mercator (`3857`) bóp méo diện tích:** Ở TP.HCM (~`10.78°N`), diện tích `3857` bị phóng to hơn thực tế khoảng **`3.6%`**. Ở Hà Nội (~`21°N`) lệch tới **`~14%`**, còn vùng gần cực sai gấp hàng chục lần!',
              '**`EPSG:4326`:** Trả đơn vị `degree²` (không đổi thẳng ra `km²` bằng 1 hằng số duy nhất được).',
              '**`geography` hoặc `ST_Transform(geom, 32648)`:** Cho kết quả `m²` chuẩn xác — nhớ chia `1000000.0` (hoặc `NULLIF` khi chia tỷ lệ!) để đổi sang `km²`.',
              '**Đừng quên `ST_IsValid(geom)`:** Đa giác lỗi tự cắt (`ward_id = 6`) có thể cho diện tích triệt tiêu hoặc sai lệch hoàn toàn!'
            ]
          },
          {
            heading: 'So sánh trực tiếp 4 hệ tọa độ trên wards',
            text: 'Chạy để thấy ngay `3857` luôn lớn hơn `32648` và `geography`, còn `4326` chỉ ra số thập phân cực nhỏ.',
            example: {
              title: 'Đo diện tích Phường Bến Nghé (1) qua 4 cách',
              desc: 'Bấm `▶ Thử ngay` để so sánh diện tích `m²` giữa 4326, 3857, 32648 và geography.',
              sql: `SELECT ward_name,
  ROUND(ST_Area(geom)::numeric, 6) AS deg2_4326,
  ROUND(ST_Area(ST_Transform(geom, 3857))::numeric, 0) AS m2_3857_sai,
  ROUND(ST_Area(ST_Transform(geom, 32648))::numeric, 0) AS m2_32648,
  ROUND(ST_Area(geom::geography)::numeric, 0) AS m2_geog
FROM wards
WHERE ward_id = 1;`
            }
          }
        ],
        quiz: {
          prompt: 'Hệ tọa độ bản đồ web nào bị **phóng đại diện tích** nên KHÔNG được dùng để tính `ST_Area` thực tế?',
          code: 'EPSG:____ (Web Mercator)',
          answer: '3857',
          hint: 'Mã này bắt đầu bằng `38..`, dùng cho tile Google/OpenStreetMap.',
          explain: '`EPSG:3857` (Web Mercator) chỉ phục vụ hiển thị bản đồ web, diện tích bị phóng đại tỷ lệ `1 / cos²(vĩ độ)`.'
        },
        practice: {
          prompt: 'Với 5 phường hợp lệ (`ST_IsValid(geom)`), tính diện tích `km²` (`area_km2`), chu vi `km` (`perim_km`) bằng `::geography` và mật độ dân số `population / NULLIF(area_km2, 0)` (`pop_per_km2`), tất cả làm tròn 2 chữ số (riêng `pop_per_km2` làm tròn 0 chữ số), sắp xếp `pop_per_km2 DESC`.',
          starter: 'SELECT ward_id, ward_name, population,\n  ROUND((ST_Area(geom::geography) / 1000000.0)::numeric, 2) AS area_km2,\n  -- Thêm perim_km và pop_per_km2 (nhớ NULLIF)\nFROM wards\nWHERE ST_IsValid(geom)\nORDER BY pop_per_km2 DESC;\n',
          hint: 'Chia `ST_Perimeter(geom::geography)` cho `1000.0`, và nhớ bọc mẫu số trong `NULLIF(ST_Area(geom::geography) / 1000000.0, 0)`.',
          sql: 'SELECT ward_id, ward_name, population, ROUND((ST_Area(geom::geography) / 1000000.0)::numeric, 2) AS area_km2, ROUND((ST_Perimeter(geom::geography) / 1000.0)::numeric, 2) AS perim_km, ROUND((population / NULLIF(ST_Area(geom::geography) / 1000000.0, 0))::numeric, 0) AS pop_per_km2 FROM wards WHERE ST_IsValid(geom) ORDER BY pop_per_km2 DESC;'
        }
      },
      {
        id: 'gis-length-azimuth',
        levelRef: 3,
        sample: 'gis_roadmap',
        title: 'ST_Length, ST_Azimuth & ST_Project',
        lvl: 'Trung cấp',
        intro: 'Khi phân tích tuyến đường (`LineString`) hoặc hướng di chuyển, 3 hàm trụ cột là `ST_Length` (chiều dài mét), `ST_Azimuth` (góc hướng Bắc theo radian) và `ST_Project` (bắn một điểm mới cách `d` mét theo góc hướng đó).',
        syntax: '-- Chiều dài chuẩn mét của tuyến đường\nST_Length(geom::geography)\n\n-- Góc phương vị từ p1 -> p2 (radian, 0 = Bắc, pi/2 = Đông)\ndegrees(ST_Azimuth(p1::geography, p2::geography))\n\n-- Chiếu điểm mới cách 500m theo hướng Đông (radians(90))\nST_Project(p1::geography, 500, radians(90))::geometry',
        sections: [
          {
            heading: 'Lưu ý quan trọng khi dùng góc phương vị',
            bullets: [
              '**Quy ước `ST_Azimuth`:** `0°` = hướng Bắc, `90°` = Đông, `180°` = Nam, `270°` = Tây (quay cùng chiều kim đồng hồ).',
              '**Đơn vị trả về là `radian`:** Gói trong `degrees(...)` rồi ép `::numeric` trước khi `ROUND` nếu muốn đọc theo độ.',
              '**Hai điểm trùng nhau:** `ST_Azimuth(p, p)` trả về `NULL` (như cặp `fac_id = 2` và `fac_id = 14`).',
              '**`ST_Project` trả về `geography`:** Ép ngược `::geometry` nếu muốn vẽ lên bản đồ hoặc dùng tiếp với hàm `geometry`.'
            ]
          },
          {
            heading: 'Đo chiều dài đường & tính hướng từ Chợ Bến Thành',
            text: 'Bấm `▶ Thử ngay` để xem hướng đi (`0°..360°`) từ `Chợ Bến Thành` (`fac_id = 4`) tới `Nhà thờ Đức Bà` (`fac_id = 5`) và tọa độ điểm cách `500m` về hướng Đông.',
            example: {
              title: 'Tính ST_Azimuth & ST_Project trên geography',
              desc: 'Từ `fac_id = 4` chiếu điểm `500 m` theo đúng hướng tới `fac_id = 5`.',
              sql: `SELECT a.fac_name AS diem_goc, b.fac_name AS diem_dich,
  ROUND(degrees(ST_Azimuth(a.geom::geography, b.geom::geography))::numeric, 1) AS goc_do,
  ST_AsText(ST_Project(
    a.geom::geography,
    500,
    ST_Azimuth(a.geom::geography, b.geom::geography)
  )::geometry) AS diem_cach_500m
FROM facilities a
JOIN facilities b ON a.fac_id = 4 AND b.fac_id = 5;`
            }
          }
        ],
        quiz: {
          prompt: 'Hàm PostGIS nào tạo ra 1 điểm mới cách điểm gốc một khoảng cách mét và góc phương vị (radian) cho trước?',
          code: 'SELECT ____(p.geom::geography, 500, radians(90))::geometry;',
          answer: ['ST_Project', 'st_project'],
          hint: 'Tiếng Anh nghĩa là "phóng chiếu".',
          explain: '`ST_Project(geog, distance_m, azimuth_rad)` tính điểm đích trên mặt cầu WGS84 rất chính xác.'
        },
        practice: {
          prompt: 'Tính chiều dài chuẩn mét (`length_m`, làm tròn 1 chữ số) của tất cả 7 tuyến đường trong bảng `roads`, kèm `road_id`, `road_name`, `road_type` và `num_pts = ST_NumPoints(geom)`, sắp xếp dài nhất lên đầu.',
          starter: 'SELECT road_id, road_name, road_type,\n  ST_NumPoints(geom) AS num_pts,\n  -- Tính length_m bằng ST_Length(geom::geography)\nFROM roads\nORDER BY length_m DESC;\n',
          hint: 'Dùng `ROUND(ST_Length(geom::geography)::numeric, 1) AS length_m`.',
          sql: 'SELECT road_id, road_name, road_type, ST_NumPoints(geom) AS num_pts, ROUND(ST_Length(geom::geography)::numeric, 1) AS length_m FROM roads ORDER BY length_m DESC;'
        }
      },
      {
        id: 'gis-closest',
        levelRef: 3,
        sample: 'gis_roadmap',
        title: 'ST_ClosestPoint, ST_ShortestLine & Start/EndPoint',
        lvl: 'Trung cấp',
        intro: 'Khi shipper gửi GPS hơi lệch khỏi lòng đường, **`ST_ClosestPoint`** giúp "hút" điểm về đúng vị trí gần nhất trên tuyến, **`ST_ShortestLine`** vẽ đoạn nối ngắn nhất, còn **`ST_StartPoint` / `ST_EndPoint`** bóc 2 đầu mút của tuyến.',
        syntax: '-- Điểm trên tuyến road gần điểm pt nhất\nST_ClosestPoint(road.geom, pt.geom)\n\n-- Đoạn thẳng nối ngắn nhất giữa 2 hình\nST_ShortestLine(pt.geom, road.geom)\n\n-- Điểm đầu, điểm cuối và đỉnh thứ n (bắt đầu từ 1!) của LineString\nST_StartPoint(road.geom)\nST_EndPoint(road.geom)\nST_PointN(road.geom, 2)',
        sections: [
          {
            heading: 'Ứng dụng map-matching nhanh trên tuyến đường',
            bullets: [
              '**`ST_ClosestPoint(a, b)`:** Trả về 1 `Point` nằm trên `a` gần `b` nhất (thứ tự tham số rất quan trọng — muốn điểm nằm trên tuyến đường thì truyền `road` trước!).',
              '**`ST_ShortestLine(a, b)`:** Trả về `LineString` gồm 2 đỉnh nối từ `a` tới `b` (dễ vẽ đường đứt nét kiểm tra trực quan trên bản đồ).',
              '**`ST_StartPoint` / `ST_EndPoint` / `ST_PointN`:** Chỉ chạy trên `LineString` đơn (không chạy trực tiếp trên `MultiLineString` — cần `ST_Dump` hoặc `ST_LineMerge` trước).',
              '**`ST_LineLocatePoint(line, pt)`:** Trả tỷ lệ `[0..1]` xem điểm đó nằm ở bao nhiêu phần trăm dọc chiều dài tuyến.'
            ]
          },
          {
            heading: 'Chiếu Chợ Bến Thành vào đường Nguyễn Huệ',
            text: 'Chạy thử để tìm điểm gần nhất trên `Nguyễn Huệ` (`road_id = 1`), tỷ lệ dọc tuyến và khoảng cách tới `Chợ Bến Thành` (`fac_id = 4`).',
            example: {
              title: 'Map-matching Chợ Bến Thành xuống đường Nguyễn Huệ',
              desc: 'Truyền `r.geom` làm tham số thứ nhất của `ST_ClosestPoint` để điểm kết quả nằm đúng trên đường.',
              sql: `SELECT f.fac_name, r.road_name,
  ST_AsText(ST_StartPoint(r.geom)) AS diem_dau_tuyen,
  ST_AsText(ST_EndPoint(r.geom)) AS diem_cuoi_tuyen,
  ROUND((ST_LineLocatePoint(r.geom, f.geom) * 100)::numeric, 1) AS phan_tram_tuyen,
  ROUND(ST_Distance(f.geom::geography, r.geom::geography)::numeric, 1) AS cach_duong_m,
  ST_GeometryType(ST_ShortestLine(f.geom, r.geom)) AS kieu_duong_noi
FROM facilities f
JOIN roads r ON r.road_id = 1
WHERE f.fac_id = 4;`
            }
          }
        ],
        quiz: {
          prompt: 'Nếu muốn lấy điểm gần `f.geom` nhất **nằm trên tuyến đường `r.geom`**, thứ tự tham số trong `ST_ClosestPoint` là gì?',
          code: 'SELECT ST_ClosestPoint(____);',
          answer: ['r.geom, f.geom', 'r.geom,f.geom'],
          hint: 'Hình nào đứng **trước** sẽ chứa điểm kết quả trả về.',
          explain: '`ST_ClosestPoint(a, b)` luôn trả về điểm nằm trên hình thứ nhất (`a`) gần nhất với hình thứ hai (`b`).'
        },
        practice: {
          prompt: 'Với mỗi tuyến đường trong bảng `roads`, lấy `road_id`, `road_name`, `ST_AsText(ST_StartPoint(geom)) AS start_wkt`, `ST_AsText(ST_EndPoint(geom)) AS end_wkt` và khoảng cách mét (làm tròn 1 chữ số) từ `Chợ Bến Thành` (`fac_id = 4`) tới từng đường (`dist_m`), sắp xếp gần nhất lên đầu.',
          starter: 'SELECT r.road_id, r.road_name,\n  ST_AsText(ST_StartPoint(r.geom)) AS start_wkt,\n  ST_AsText(ST_EndPoint(r.geom)) AS end_wkt,\n  -- Thêm dist_m tới Chợ Bến Thành (fac_id = 4)\nFROM roads r\nJOIN facilities f ON f.fac_id = 4\nORDER BY dist_m;\n',
          hint: 'Dùng `ROUND(ST_Distance(f.geom::geography, r.geom::geography)::numeric, 1) AS dist_m`.',
          sql: 'SELECT r.road_id, r.road_name, ST_AsText(ST_StartPoint(r.geom)) AS start_wkt, ST_AsText(ST_EndPoint(r.geom)) AS end_wkt, ROUND(ST_Distance(f.geom::geography, r.geom::geography)::numeric, 1) AS dist_m FROM roads r JOIN facilities f ON f.fac_id = 4 ORDER BY dist_m;'
        }
      }
    ]
  },

  /* =====================================================================
   * CHƯƠNG 5 · XỬ LÝ HÌNH HỌC & CHỒNG LỚP (OVERLAY) (6 bài)
   * ===================================================================== */
  {
    id: 'ch-gis-05',
    name: 'Chương 5 · Xử lý Hình học & Chồng lớp (Overlay)',
    levelRef: 4,
    summary: 'Tạo vùng đệm ST_Buffer, cắt/gộp đa giác (Intersection, Union, Difference, Split), tìm tâm/hull, tách Multi* bằng ST_Dump, Simplify và ST_Subdivide.',
    lessons: [
      {
        id: 'gis-buffer',
        levelRef: 4,
        sample: 'gis_roadmap',
        title: 'ST_Buffer (vùng đệm mét, âm, endcap, side)',
        lvl: 'Trung cấp',
        intro: '`ST_Buffer` mở rộng (hoặc thu hẹp nếu truyền bán kính âm) một hình học ra xung quanh. Để tạo vùng đệm chuẩn **mét**, hãy ép `::geography` hoặc chuyển sang hệ `UTM 32648`.',
        syntax: '-- Vùng đệm tròn chuẩn mét bằng geography\nST_Buffer(geom::geography, 300)::geometry\n\n-- Vùng đệm nâng cao (chỉ hỗ trợ trên geometry -> dùng UTM 32648!)\nST_Transform(ST_Buffer(ST_Transform(geom, 32648), 50, \'endcap=flat join=round\'), 4326)\n\n-- Thu hẹp đa giác 100 m vào phía trong (buffer âm)\nST_Buffer(ST_Transform(geom, 32648), -100)\n\n-- Chỉ mở rộng sang bên trái tuyến đường (one-sided buffer)\nST_Buffer(ST_Transform(geom, 32648), 30, \'side=left\')',
        sections: [
          {
            heading: 'Các tham số kiểu dáng hữu ích trên geometry',
            table: {
              headers: ['Tham số chuỗi', 'Ý nghĩa', 'Ứng dụng thực tế'],
              rows: [
                ['`quad_segs=8`', 'Số đoạn cong trên 1/4 vòng tròn (mặc định `8`)', 'Giảm xuống `4` cho nhẹ khi tạo vùng đệm số lượng lớn'],
                ['`endcap=flat` / `square`', 'Cắt phẳng hoặc vuông 2 đầu mút `LineString`', 'Dựng mặt bằng lòng đường mà không bị lồi tròn 2 đầu'],
                ['`side=left` / `right`', 'Chỉ mở đệm về 1 phía theo chiều vẽ đường', 'Vẽ hành lang vỉa hè, làn xe 1 chiều (`is_oneway = 1`)'],
                ['Bán kính âm (`-100`)', 'Co vùng `Polygon` vào bên trong', 'Tính khoảng lùi xây dựng (setback) bên trong ranh đất']
              ]
            },
            note: {
              kind: 'warn',
              title: 'Đừng quên đổi đơn vị mét!',
              text: 'Gọi `ST_Buffer(geom, 300)` thẳng trên cột `EPSG:4326` sẽ tạo vùng đệm **300 ĐỘ** — bao trùm cả Trái Đất!'
            }
          },
          {
            heading: 'Đếm cơ sở nằm trong vùng đệm 500m quanh vùng ngập',
            text: 'Chạy thử để tìm các cơ sở hoạt động nằm cách bất kỳ vùng ngập nào không quá `500 m` (có thể dùng `ST_Buffer` để vẽ vùng cảnh báo).',
            example: {
              title: 'Dựng vùng đệm 500 m (mét) và so sánh buffer âm trên Phường 1',
              desc: 'So sánh diện tích trước và sau khi lùi biên `100 m` vào trong trên hệ `UTM 32648`. Bấm `▶ Thử ngay`.',
              sql: `SELECT ward_name,
  ROUND(ST_Area(ST_Transform(geom, 32648))::numeric, 0) AS dt_goc_m2,
  ROUND(ST_Area(ST_Buffer(ST_Transform(geom, 32648), -100))::numeric, 0) AS dt_lui_100m_m2,
  ROUND(ST_Area(ST_Buffer(geom::geography, 200))::numeric, 0) AS dt_mo_rong_200m_m2
FROM wards
WHERE ward_id = 1;`
            }
          }
        ],
        quiz: {
          prompt: 'Tham số chuỗi nào của `ST_Buffer` trên `geometry` giúp **chỉ tạo vùng đệm về phía bên trái** tuyến đường?',
          code: 'ST_Buffer(ST_Transform(geom, 32648), 30, \'____\')',
          answer: 'side=left',
          hint: 'Gồm tên tùy chọn `side` dấu `=` và hướng trái.',
          explain: '`side=left` (hoặc `side=right`) chỉ tạo hành lang đệm một phía dọc theo hướng số hóa của `LineString`.'
        },
        practice: {
          prompt: 'Tạo vùng đệm phẳng `endcap=flat` rộng `20 m` hai bên đường cho riêng `Nguyễn Huệ` (`road_id = 1`) trên hệ `32648`: trả về `road_name`, `area_m2` (diện tích buffer làm tròn 0 chữ số) và `geom_type` (`ST_GeometryType` của hình chuyển ngược về `4326`).',
          starter: 'SELECT road_name,\n  ROUND(ST_Area(ST_Buffer(ST_Transform(geom, 32648), 20, \'endcap=flat\'))::numeric, 0) AS area_m2,\n  -- Lấy kiểu hình học sau khi transform ngược về 4326\nFROM roads\nWHERE road_id = 1;\n',
          hint: 'Dùng `ST_GeometryType(ST_Transform(ST_Buffer(ST_Transform(geom, 32648), 20, \'endcap=flat\'), 4326)) AS geom_type`.',
          sql: 'SELECT road_name, ROUND(ST_Area(ST_Buffer(ST_Transform(geom, 32648), 20, \'endcap=flat\'))::numeric, 0) AS area_m2, ST_GeometryType(ST_Transform(ST_Buffer(ST_Transform(geom, 32648), 20, \'endcap=flat\'), 4326)) AS geom_type FROM roads WHERE road_id = 1;'
        }
      },
      {
        id: 'gis-intersection',
        levelRef: 4,
        sample: 'gis_roadmap',
        title: 'ST_Intersection & ST_ClipByBox2D',
        lvl: 'Trung cấp',
        intro: '`ST_Intersection(a, b)` cắt lấy **phần hình học chung** giữa 2 đối tượng — ví dụ tính đúng phần trăm diện tích phường bị ngập hoặc chiều dài đoạn đường chạy trong vùng ngập.',
        syntax: '-- Phần giao nhau hình học chính xác\nST_Intersection(a.geom, b.geom)\n\n-- Cắt siêu nhanh theo khung chữ nhật (box2d)\nST_ClipByBox2D(geom, ST_MakeEnvelope(106.69, 10.77, 106.71, 10.79, 4326)::box2d)',
        sections: [
          {
            heading: '3 quy tắc vàng khi chạy ST_Intersection',
            bullets: [
              '**Luôn kèm điều kiện `ST_Intersects(a.geom, b.geom)`:** Không tính giao trên các cặp rời nhau để tiết kiệm CPU và ăn `GiST` index.',
              '**Bảo vệ đa giác lỗi:** Đa giác tự cắt như `ward_id = 6` có thể gây lỗi `TopologyException` -> lọc `ST_IsValid(geom)` hoặc bọc `ST_MakeValid(geom)` trước.',
              '**Phân biệt `ST_ClipByBox2D`:** Chỉ cắt theo hình chữ nhật (nhanh hơn nhiều cho tile bản đồ), nhưng không bảo đảm tính hợp lệ topo chặt chẽ ở các biên suy biến như `ST_Intersection`.'
            ]
          },
          {
            heading: 'Tính phần trăm diện tích phường bị vùng ngập che phủ',
            text: 'Chạy để cắt các phường hợp lệ với `flood_zones` và tính tỷ lệ `%` diện tích bị ngập (có `NULLIF` chống chia 0).',
            example: {
              title: 'Chồng lớp wards với flood_zones bằng ST_Intersection',
              desc: 'Lọc `ST_IsValid(w.geom)` để tránh đa giác lỗi `ward_id = 6`. Bấm `▶ Thử ngay`!',
              sql: `SELECT w.ward_name, f.zone_name, f.severity,
  ROUND(ST_Area(ST_Intersection(w.geom, f.geom)::geography)::numeric, 0) AS m2_ngap,
  ROUND((ST_Area(ST_Intersection(w.geom, f.geom)::geography)
         / NULLIF(ST_Area(w.geom::geography), 0) * 100)::numeric, 1) AS pct_phuong_ngap
FROM wards w
JOIN flood_zones f ON ST_Intersects(w.geom, f.geom)
WHERE ST_IsValid(w.geom)
ORDER BY pct_phuong_ngap DESC;`
            }
          }
        ],
        quiz: {
          prompt: 'Hàm nào cắt nhanh hình học theo một khung chữ nhật kiểu `box2d` (thường dùng khi render tile bản đồ)?',
          code: 'SELECT ____(geom, ST_MakeEnvelope(106.69, 10.77, 106.71, 10.79, 4326)::box2d) FROM roads;',
          answer: ['ST_ClipByBox2D', 'st_clipbybox2d'],
          hint: 'Chứa từ `Clip` và `Box2D`.',
          explain: '`ST_ClipByBox2D(geom, box2d)` cắt rất nhanh theo khung bao chữ nhật, phù hợp bài toán xuất tile hoặc xem trước.'
        },
        practice: {
          prompt: 'Tính chiều dài (mét, làm tròn 1 chữ số) **phần đoạn đường nằm trong vùng ngập** bằng `ST_Length(ST_Intersection(r.geom, f.geom)::geography)` cho mọi cặp `roads` × `flood_zones` có giao nhau (`ST_Intersects`), trả về `r.road_name`, `f.zone_name`, `ngap_m`, sắp xếp `ngap_m DESC`.',
          starter: 'SELECT r.road_name, f.zone_name,\n  -- Tính chiều dài phần giao (mét)\nFROM roads r\nJOIN flood_zones f ON ST_Intersects(r.geom, f.geom)\nORDER BY ngap_m DESC;\n',
          hint: 'Bọc `ST_Intersection(r.geom, f.geom)::geography` trong `ST_Length(...)` và ép `::numeric` trước `ROUND(..., 1)`.',
          sql: 'SELECT r.road_name, f.zone_name, ROUND(ST_Length(ST_Intersection(r.geom, f.geom)::geography)::numeric, 1) AS ngap_m FROM roads r JOIN flood_zones f ON ST_Intersects(r.geom, f.geom) ORDER BY ngap_m DESC;'
        }
      },
      {
        id: 'gis-union',
        levelRef: 4,
        sample: 'gis_roadmap',
        title: 'ST_Union (Dissolve), ST_UnaryUnion & ST_Collect',
        lvl: 'Trung cấp',
        intro: 'Khi muốn gộp nhiều phường thành 1 quận (`Dissolve`), ta dùng **`ST_Union`**. Ngược lại, nếu chỉ cần gom nhanh nhiều hình vào một `Multi*` mà **không xóa cạnh chung**, hãy dùng **`ST_Collect`**.',
        syntax: '-- Gộp và xóa biên chung giữa các vùng (chậm hơn, chuẩn topo)\nSELECT district, ST_Union(geom) AS geom\nFROM wards\nWHERE ST_IsValid(geom)\nGROUP BY district;\n\n-- Gom nhanh thành Multi* mà giữ nguyên cạnh bên trong\nSELECT district, ST_Collect(geom) AS geom FROM wards GROUP BY district;\n\n-- Gộp nội tại các phần chồng lấn bên trong 1 geometry duy nhất\nST_UnaryUnion(multi_geom)',
        sections: [
          {
            heading: 'Phân biệt ST_Union vs ST_Collect vs ST_UnaryUnion',
            table: {
              headers: ['Hàm', 'Xóa ranh giới chồng/chạm?', 'Tốc độ', 'Khi nào dùng'],
              rows: [
                ['ST_Union(geom)', '**Có** (Dissolve)', 'Chậm hơn (gọi GEOS)', 'Gộp phường thành quận, gộp nhiều vùng ngập thành 1 lớp sạch'],
                ['ST_Collect(geom)', 'Không', 'Rất nhanh', 'Đóng gói input cho `ST_ConvexHull`, `ST_VoronoiPolygons`, `ST_Extent`'],
                ['ST_UnaryUnion(g)', '**Có** (trong 1 dòng)', 'Trung bình', 'Sửa/hòa tan các phần chồng nhau nằm trong cùng 1 `MultiPolygon`/`GeometryCollection`']
              ]
            },
            note: {
              kind: 'tip',
              title: 'Kết quả ST_Union của Quận 1',
              text: '`Phường Bến Nghé` (1) và `Phường Đa Kao` (2) đều thuộc `Quận 1` và chung cạnh `y = 10.782` -> `ST_Union` gộp gọn thành 1 **`ST_Polygon`** duy nhất, còn `ST_Collect` trả **`ST_MultiPolygon`** gồm 2 mảnh!'
            }
          },
          {
            heading: 'So sánh ST_Union và ST_Collect theo quận',
            text: 'Lọc `ST_IsValid(geom)` để bỏ qua `ward_id = 6` (`Demo`) bị tự cắt.',
            example: {
              title: 'Gộp phường Quận 1 thành 1 Polygon duy nhất',
              desc: 'So sánh kiểu hình học & số mảnh (`ST_NumGeometries`) giữa `ST_Union` và `ST_Collect`.',
              sql: `SELECT district,
  ST_GeometryType(ST_Union(geom)) AS kieu_union,
  ST_NumGeometries(ST_Union(geom)) AS so_manh_union,
  ST_GeometryType(ST_Collect(geom)) AS kieu_collect,
  ST_NumGeometries(ST_Collect(geom)) AS so_manh_collect
FROM wards
WHERE ST_IsValid(geom) AND district = 'Quận 1'
GROUP BY district;`,
              output: {
                cols: ['district', 'kieu_union', 'so_manh_union', 'kieu_collect', 'so_manh_collect'],
                rows: [['Quận 1', 'ST_Polygon', 1, 'ST_MultiPolygon', 2]]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Hàm aggregate nào gom nhanh nhiều điểm thành 1 `MultiPoint` **mà không thực hiện tính toán hòa tan ranh giới** (dùng rất nhiều trước `ST_ConvexHull` hoặc `ST_VoronoiPolygons`)?',
          code: 'SELECT ST_ConvexHull(____(geom)) FROM facilities WHERE geom IS NOT NULL;',
          answer: ['ST_Collect', 'st_collect'],
          hint: 'Tiếng Anh nghĩa là "thu thập / gom lại".',
          explain: '`ST_Collect(geom)` đóng gói các hình học rất nhanh mà không tốn chi phí giải topo như `ST_Union`.'
        },
        practice: {
          prompt: 'Gộp (dissolve) toàn bộ 5 phường hợp lệ (`WHERE ST_IsValid(geom)`) theo `district`, trả về `district`, `COUNT(*) AS so_phuong`, `ST_GeometryType(ST_Union(geom)) AS union_type` và diện tích `area_km2` (bằng `::geography / 1000000.0`, làm tròn 2 chữ số), sắp xếp theo `district`.',
          starter: 'SELECT district, COUNT(*) AS so_phuong,\n  -- Thêm union_type và area_km2\nFROM wards\nWHERE ST_IsValid(geom)\nGROUP BY district\nORDER BY district;\n',
          hint: 'Lưu ý tính `ST_Area(ST_Union(geom)::geography)` để không đếm lặp phần chồng lấn nếu có.',
          sql: 'SELECT district, COUNT(*) AS so_phuong, ST_GeometryType(ST_Union(geom)) AS union_type, ROUND((ST_Area(ST_Union(geom)::geography) / 1000000.0)::numeric, 2) AS area_km2 FROM wards WHERE ST_IsValid(geom) GROUP BY district ORDER BY district;'
        }
      },
      {
        id: 'gis-diff-symdiff',
        levelRef: 4,
        sample: 'gis_roadmap',
        title: 'ST_Difference, ST_SymDifference & ST_Split',
        lvl: 'Trung cấp',
        intro: 'Bộ ba phép trừ và cắt hình học hoàn thiện hộp công cụ Overlay: khoét bỏ vùng cấm (`ST_Difference`), lấy phần không trùng nhau (`ST_SymDifference`), và chẻ đa giác bằng một tuyến đường (`ST_Split`).',
        syntax: '-- Lấy phần A KHÔNG nằm trong B (A \\ B)\nST_Difference(a.geom, b.geom)\n\n-- Lấy phần chỉ thuộc A hoặc chỉ thuộc B (XOR)\nST_SymDifference(a.geom, b.geom)\n\n-- Cắt đa giác A bằng đường dao blade (trả về GeometryCollection)\nST_Split(poly, blade_line)',
        sections: [
          {
            heading: 'Ý nghĩa trực quan 3 phép toán',
            bullets: [
              '**`ST_Difference(w, f)`:** Ví dụ diện tích **khô ráo** của phường = `Phường` trừ đi `Vùng ngập`.',
              '**`ST_SymDifference(a, b)`:** Hiệu đối xứng — cực tiện khi so sánh ranh giới cũ và mới để tô sáng đúng phần sai lệch!',
              '**`ST_Split(poly, line)`:** Đường dao `line` phải cắt **xuyên hoàn toàn** từ cạnh này sang cạnh kia của `poly` mới chẻ thành 2 mảnh; kết quả trả `GeometryCollection` nên thường tách bằng `ST_Dump`.'
            ]
          },
          {
            heading: 'Chẻ Phường Đa Kao (2) bằng đường Điện Biên Phủ (4)',
            text: 'Đường `Điện Biên Phủ` (`road_id = 4`) đi xuyên từ cạnh trái sang cạnh phải `Phường Đa Kao` (`ward_id = 2`) nên `ST_Split` chia đôi phường thành đúng 2 mảnh Polygon!',
            example: {
              title: 'Cắt Phường Đa Kao bằng tuyến Điện Biên Phủ',
              desc: 'Kiểm tra kiểu hình và số mảnh trả về sau `ST_Split`.',
              sql: `SELECT w.ward_name, r.road_name,
  ST_GeometryType(ST_Split(w.geom, r.geom)) AS kieu_ket_qua,
  ST_NumGeometries(ST_Split(w.geom, r.geom)) AS so_manh_sau_cat
FROM wards w
JOIN roads r ON r.road_id = 4
WHERE w.ward_id = 2;`,
              output: {
                cols: ['ward_name', 'road_name', 'kieu_ket_qua', 'so_manh_sau_cat'],
                rows: [['Phường Đa Kao', 'Điện Biên Phủ', 'ST_GeometryCollection', 2]]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Hàm nào lấy phần diện tích nằm trong `A` **hoặc** nằm trong `B`, nhưng **loại bỏ phần chồng lấn chung** giữa hai hình (phép XOR)?',
          code: 'SELECT ____(a.geom, b.geom) FROM wards a JOIN wards b ON a.ward_id = 1 AND b.ward_id = 3;',
          answer: ['ST_SymDifference', 'st_symdifference'],
          hint: 'Viết tắt của *Symmetric Difference*.',
          explain: '`ST_SymDifference(a, b)` trả về phần khác biệt đối xứng — rất hữu ích để phát hiện thay đổi ranh giới giữa hai phiên bản bản đồ.'
        },
        practice: {
          prompt: 'Tính diện tích **phần khô ráo** (`dry_m2`, làm tròn 0 chữ số) của `Phường Bến Nghé` (`ward_id = 1`) sau khi khoét bỏ `Vùng Ngập Nguyễn Huệ` (`zone_id = 1`) bằng `ST_Difference`, kèm diện tích gốc (`total_m2`).',
          starter: 'SELECT w.ward_name,\n  ROUND(ST_Area(w.geom::geography)::numeric, 0) AS total_m2,\n  -- Tính dry_m2 bằng ST_Difference\nFROM wards w\nJOIN flood_zones f ON f.zone_id = 1\nWHERE w.ward_id = 1;\n',
          hint: 'Dùng `ROUND(ST_Area(ST_Difference(w.geom, f.geom)::geography)::numeric, 0) AS dry_m2`.',
          sql: 'SELECT w.ward_name, ROUND(ST_Area(w.geom::geography)::numeric, 0) AS total_m2, ROUND(ST_Area(ST_Difference(w.geom, f.geom)::geography)::numeric, 0) AS dry_m2 FROM wards w JOIN flood_zones f ON f.zone_id = 1 WHERE w.ward_id = 1;'
        }
      },
      {
        id: 'gis-centers-hulls',
        levelRef: 4,
        sample: 'gis_roadmap',
        title: 'ST_Centroid, ST_PointOnSurface, Envelope & Hulls',
        lvl: 'Trung cấp',
        intro: 'Khi cần đặt nhãn bản đồ hoặc vẽ vùng bao cho một nhóm cửa hàng, bạn sẽ chọn giữa trọng tâm (`ST_Centroid`), điểm bảo đảm nằm trong hình (`ST_PointOnSurface`), khung chữ nhật (`ST_Envelope`), bao lồi (`ST_ConvexHull`) và bao lõm (`ST_ConcaveHull`).',
        syntax: 'ST_Centroid(geom)             -- trọng tâm hình học (có thể rơi RA NGOÀI hình chữ C!)\nST_PointOnSurface(geom)       -- đảm bảo LUÔN nằm bên trong đa giác\nST_Envelope(geom)             -- hình chữ nhật bao ngoài nhỏ nhất theo trục X/Y\nST_ConvexHull(geom)           -- bao lồi (dây thun căng quanh các đỉnh)\nST_ConcaveHull(geom, 0.7)     -- bao lõm ôm sát hình dạng cụm điểm hơn',
        sections: [
          {
            heading: 'Khi nào chọn đúng hàm tâm & vùng bao?',
            table: {
              headers: ['Hàm', 'Đặc điểm chính', 'Bẫy / Lưu ý'],
              rows: [
                ['ST_Centroid', 'Trọng tâm toán học trung bình', 'Với đa giác hình chữ C / có lỗ, tâm có thể **nằm ngoài hình**!'],
                ['ST_PointOnSurface', 'Điểm neo luôn nằm trên/trong hình', '**Ưu tiên dùng** để đặt nhãn phường/quận và test `ST_Covers`'],
                ['ST_Envelope', 'Khung chữ nhật song song trục tọa độ', 'Diện tích lớn nhất nhưng tính rất nhanh'],
                ['ST_ConvexHull', 'Bao lồi nhỏ nhất (như sợi dây thun bọc ngoài)', 'Ôm gọn hơn `Envelope`, vẫn lấp kín các phần lõm'],
                ['ST_ConcaveHull(g, pct)', 'Bao lõm (`pct` từ `0..1`, càng nhỏ càng bám sát)', 'Hữu ích để phác vùng phục vụ sát thực tế từ tập điểm']
              ]
            }
          },
          {
            heading: 'Kiểm chứng vị trí tâm & vẽ bao lồi cụm cơ sở TP.HCM',
            text: 'Chạy để so sánh diện tích `ST_Envelope` vs `ST_ConvexHull` bọc quanh toàn bộ 13 điểm `facilities` có tọa độ hợp lệ.',
            example: {
              title: 'So sánh Envelope vs ConvexHull vs ConcaveHull trên facilities',
              desc: 'Lọc `geom IS NOT NULL AND NOT ST_IsEmpty(geom)` trước khi `ST_Collect`. Bấm `▶ Thử ngay`.',
              sql: `WITH pts AS (
  SELECT ST_Collect(geom) AS g
  FROM facilities
  WHERE geom IS NOT NULL AND NOT ST_IsEmpty(geom)
)
SELECT
  ROUND((ST_Area(ST_Envelope(g)::geography) / 1000000.0)::numeric, 2) AS env_km2,
  ROUND((ST_Area(ST_ConvexHull(g)::geography) / 1000000.0)::numeric, 2) AS convex_km2,
  ROUND((ST_Area(ST_ConcaveHull(g, 0.7)::geography) / 1000000.0)::numeric, 2) AS concave_km2
FROM pts;`
            }
          }
        ],
        quiz: {
          prompt: 'Giữa `ST_Centroid` và `ST_PointOnSurface`, hàm nào **bảo đảm 100%** điểm trả về luôn nằm bên trong đa giác kể cả khi đa giác hình chữ C hoặc có lỗ thủng?',
          code: 'SELECT ____(geom) FROM wards WHERE ST_IsValid(geom);',
          answer: ['ST_PointOnSurface', 'st_pointonsurface'],
          hint: 'Tên hàm nghĩa là "một điểm nằm trên bề mặt".',
          explain: '`ST_PointOnSurface(geom)` luôn trả về một điểm thực sự thuộc hình học gốc (đảm bảo giao với đa giác).'
        },
        practice: {
          prompt: 'Với 5 phường hợp lệ (`ST_IsValid(geom)`), tính `ward_id`, `ward_name`, `ST_AsText(ST_Centroid(geom)) AS centroid_wkt`, `ST_AsText(ST_PointOnSurface(geom)) AS pos_wkt` và xác nhận `ST_Covers(geom, ST_PointOnSurface(geom)) AS pos_inside`, sắp xếp theo `ward_id`.',
          starter: 'SELECT ward_id, ward_name,\n  ST_AsText(ST_Centroid(geom)) AS centroid_wkt,\n  -- Thêm pos_wkt và pos_inside\nFROM wards\nWHERE ST_IsValid(geom)\nORDER BY ward_id;\n',
          hint: 'Gọi `ST_PointOnSurface(geom)` cho cả 2 cột mới.',
          sql: 'SELECT ward_id, ward_name, ST_AsText(ST_Centroid(geom)) AS centroid_wkt, ST_AsText(ST_PointOnSurface(geom)) AS pos_wkt, ST_Covers(geom, ST_PointOnSurface(geom)) AS pos_inside FROM wards WHERE ST_IsValid(geom) ORDER BY ward_id;'
        }
      },
      {
        id: 'gis-dump-simplify',
        levelRef: 4,
        sample: 'gis_roadmap',
        title: 'ST_Dump, CollectionExtract, Simplify & Subdivide',
        lvl: 'Nâng cao',
        intro: 'Nhóm hàm dọn dẹp và tối ưu hình học trước khi đưa lên bản đồ web hoặc join bảng lớn: bung `Multi*` thành dòng đơn (`ST_Dump`), lọc đúng loại hình (`ST_CollectionExtract`), giảm bớt đỉnh (`ST_Simplify*`) và cắt mảnh tối ưu chỉ mục (`ST_Subdivide`).',
        syntax: '-- Bung MultiPolygon / GeometryCollection thành nhiều dòng Polygon đơn\nSELECT (ST_Dump(multi_geom)).path[1] AS part_no,\n       (ST_Dump(multi_geom)).geom AS geom;\n\n-- Chỉ giữ đúng loại hình học: 1 = Point, 2 = LineString, 3 = Polygon\nST_CollectionExtract(ST_MakeValid(geom), 3)\n\n-- Nén đỉnh nhưng giữ nguyên topo (không tự cắt!)\nST_SimplifyPreserveTopology(geom, 0.0005)\n\n-- Chặt đa giác phức tạp thành mảnh nhỏ <= max_vertices (>= 5!)\nST_Subdivide(geom, 256)',
        sections: [
          {
            heading: 'Ý nghĩa thực chiến của từng hàm',
            bullets: [
              '**`ST_Dump` + `ST_CollectionExtract(..., 3)`:** Sau khi sửa `ward_id = 6` bằng `ST_MakeValid`, hình có thể trở thành `MultiPolygon` hoặc `GeometryCollection` -> lọc loại `3` rồi `ST_Dump` bung ra từng `Polygon` đơn!',
              '**`ST_Simplify` vs `ST_SimplifyPreserveTopology`:** `ST_Simplify` nhanh nhưng dễ làm biến mất đảo nhỏ hoặc sinh vòng tự cắt; **luôn ưu tiên `ST_SimplifyPreserveTopology`** cho ranh giới hành chính!',
              '**`ST_Subdivide(geom, max_vertices)`:** Chặt đa giác lớn thành các mảnh ô con nhỏ có bounding box khít hơn -> **tăng tốc Spatial Join 10–100 lần** (lưu ý `max_vertices` phải `>= 5`!).'
            ]
          },
          {
            heading: 'Sửa & bung đa giác tự cắt ward_id = 6 thành 2 Polygon',
            text: 'Chạy để thấy `ward_id = 6` (`Vùng Lỗi Self-Intersect`, hình nơ) sau khi qua `ST_MakeValid` + `ST_CollectionExtract(..., 3)` + `ST_Dump` tách gọn thành 2 tam giác hợp lệ!',
            example: {
              title: 'Sửa ward_id = 6 và tách bằng ST_Dump',
              desc: 'Mỗi tam giác con được bung ra thành 1 dòng riêng đều có `ST_IsValid = true`.',
              sql: `WITH fixed AS (
  SELECT ward_id,
    ST_Dump(ST_CollectionExtract(ST_MakeValid(geom), 3)) AS d
  FROM wards
  WHERE ward_id = 6
)
SELECT ward_id,
  (d).path[1] AS manh_so,
  ST_GeometryType((d).geom) AS kieu_hinh,
  ST_IsValid((d).geom) AS hop_le
FROM fixed
ORDER BY manh_so;`,
              output: {
                cols: ['ward_id', 'manh_so', 'kieu_hinh', 'hop_le'],
                rows: [
                  [6, 1, 'ST_Polygon', true],
                  [6, 2, 'ST_Polygon', true]
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Trong `ST_CollectionExtract(geom, type)`, số nguyên nào chỉ định chỉ giữ lại **Polygon**?',
          code: 'SELECT ST_CollectionExtract(ST_MakeValid(geom), ____) FROM wards WHERE ward_id = 6;',
          answer: '3',
          hint: 'Gợi ý: `1` = Point, `2` = LineString, `?` = Polygon.',
          explain: 'Tham số `1` = Point, `2` = LineString, `3` = Polygon — nhớ số `3` đi cùng diện tích 2D (`ST_MakeValid` đôi khi sinh kèm mảnh `LineString` thừa).'
        },
        practice: {
          prompt: 'Thử nghiệm `ST_Subdivide` trên vùng đệm tròn của `Phường Bến Nghé` (`ward_id = 1`): tạo buffer `300 m` trên hệ `32648`, chặt nhỏ với `max_vertices = 16`, rồi trả về `COUNT(*) AS so_manh` và `MAX(ST_NPoints(part)) AS max_dinh`.',
          starter: 'WITH parts AS (\n  SELECT ST_Subdivide(\n    ST_Buffer(ST_Transform(geom, 32648), 300),\n    16\n  ) AS part\n  FROM wards\n  WHERE ward_id = 1\n)\nSELECT COUNT(*) AS so_manh,\n  -- Lấy MAX số đỉnh của mỗi mảnh\nFROM parts;\n',
          hint: 'Dùng `MAX(ST_NPoints(part)) AS max_dinh` (mọi mảnh đều `<= 16` đỉnh!).',
          sql: 'WITH parts AS (SELECT ST_Subdivide(ST_Buffer(ST_Transform(geom, 32648), 300), 16) AS part FROM wards WHERE ward_id = 1) SELECT COUNT(*) AS so_manh, MAX(ST_NPoints(part)) AS max_dinh FROM parts;'
        }
      }
    ]
  },

  /* =====================================================================
   * CHƯƠNG 6 · SPATIAL JOIN, AGGREGATION & CLUSTERING (6 bài)
   * ===================================================================== */
  {
    id: 'ch-gis-06',
    name: 'Chương 6 · Spatial Join, Aggregation & Clustering',
    levelRef: 5,
    summary: 'Ghép bảng không gian an toàn (INNER/LEFT/FULL), chống fan-out biên, Window Functions theo quỹ đạo GPS, KMeans/DBSCAN, lưới Heatmap và Voronoi.',
    lessons: [
      {
        id: 'gis-spatial-join',
        levelRef: 5,
        sample: 'gis_roadmap',
        title: 'Spatial INNER / LEFT / FULL OUTER Join & GROUP BY',
        lvl: 'Trung cấp',
        intro: 'Spatial Join hoạt động y hệt SQL Join thông thường nhưng điều kiện `ON` là hàm không gian (`ST_Covers`, `ST_Intersects`, `ST_DWithin`). Chọn sai loại Join hoặc dùng nhầm `COUNT(*)` sau `LEFT JOIN` sẽ làm sai số liệu báo cáo!',
        syntax: '-- Đếm số cơ sở trong mỗi phường (kể cả phường không có cơ sở nào!)\nSELECT w.ward_id, w.ward_name, COUNT(f.fac_id) AS so_co_so\nFROM wards w\nLEFT JOIN facilities f\n  ON f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\n AND ST_Covers(w.geom, f.geom)\nWHERE ST_IsValid(w.geom)\nGROUP BY w.ward_id, w.ward_name;',
        sections: [
          {
            heading: '3 kiểu Spatial Join hay dùng nhất',
            table: {
              headers: ['Loại Join', 'Giữ dòng không khớp?', 'Ứng dụng thực tế'],
              rows: [
                ['INNER JOIN', 'Bỏ cả 2 bên', 'Chỉ lấy các cặp phường–cơ sở thực sự khớp nhau'],
                ['LEFT JOIN', 'Giữ đủ bảng trái (vd `wards`)', 'Báo cáo KPI mọi phường (kể cả phường `0` cơ sở — nhớ **`COUNT(f.fac_id)`**, KHÔNG dùng `COUNT(*)`!)'],
                ['FULL OUTER JOIN', 'Giữ cả 2 bên', 'Đối soát dữ liệu: vừa tìm phường trống vừa bắt các điểm mồ côi (`fac_id = 12`, `13`)']
              ]
            },
            note: {
              kind: 'warn',
              title: 'Đặt điều kiện lọc bảng phải vào ON, không vào WHERE!',
              text: 'Nếu viết `LEFT JOIN facilities f ON ST_Covers(...) WHERE f.is_active = 1`, câu `WHERE` sẽ vô tình biến `LEFT JOIN` thành `INNER JOIN` và làm biến mất các phường trống!'
            }
          },
          {
            heading: 'Đếm số cơ sở theo từng phường (kể cả phường 6 nếu muốn đối chiếu)',
            text: 'Chạy với `FULL OUTER JOIN` trên `wards` (5 phường hợp lệ) và `facilities` để thấy ngay các điểm không gắn được vào phường nào (`fac_id = 12` NULL và `fac_id = 13` EMPTY).',
            example: {
              title: 'Đối soát FULL OUTER JOIN giữa wards và facilities',
              desc: 'Lọc các dòng bị "lệch" chưa gắn được phường hoặc phường rỗng.',
              sql: `SELECT w.ward_id, w.ward_name, f.fac_id, f.fac_name
FROM wards w
FULL OUTER JOIN facilities f
  ON ST_IsValid(w.geom)
 AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)
 AND ST_Covers(w.geom, f.geom)
WHERE w.ward_id IS NULL OR f.fac_id IS NULL
ORDER BY w.ward_id NULLS LAST, f.fac_id NULLS LAST;`,
              output: {
                cols: ['ward_id', 'ward_name', 'fac_id', 'fac_name'],
                rows: [
                  [6, 'Vùng Lỗi Self-Intersect', null, null],
                  [null, null, 12, 'Điểm Chưa Có GPS'],
                  [null, null, 13, 'Điểm Rỗng Demo']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Sau khi `LEFT JOIN wards w` với `facilities f`, biểu thức đếm nào trả về **`0`** (thay vì `1`) cho phường không có cơ sở nào?',
          code: 'SELECT w.ward_name, ____ AS so_co_so FROM wards w LEFT JOIN facilities f ON ... GROUP BY w.ward_name;',
          answer: ['COUNT(f.fac_id)', 'count(f.fac_id)'],
          hint: 'Không đếm dấu `*` — hãy đếm khóa chính của bảng bên phải.',
          explain: '`COUNT(*)` đếm cả dòng `NULL` sinh ra bởi `LEFT JOIN`, còn `COUNT(f.fac_id)` bỏ qua `NULL` nên trả đúng `0`.'
        },
        practice: {
          prompt: 'Báo cáo cho 5 phường hợp lệ (`WHERE ST_IsValid(w.geom)`): trả về `w.ward_id`, `w.ward_name`, `COUNT(f.fac_id) AS so_co_so` và `COUNT(f.fac_id) FILTER (WHERE f.category = \'hospital\') AS so_bv` (chỉ tính cơ sở `f.is_active = 1` có tọa độ hợp lệ bằng `ST_Covers`), sắp xếp `so_co_so DESC, w.ward_id`.',
          starter: 'SELECT w.ward_id, w.ward_name,\n  COUNT(f.fac_id) AS so_co_so,\n  -- Đếm số bệnh viện (category = \'hospital\')\nFROM wards w\nLEFT JOIN facilities f\n  ON f.is_active = 1 AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\n AND ST_Covers(w.geom, f.geom)\nWHERE ST_IsValid(w.geom)\nGROUP BY w.ward_id, w.ward_name\nORDER BY so_co_so DESC, w.ward_id;\n',
          hint: 'Dùng `COUNT(f.fac_id) FILTER (WHERE f.category = \'hospital\') AS so_bv`.',
          sql: 'SELECT w.ward_id, w.ward_name, COUNT(f.fac_id) AS so_co_so, COUNT(f.fac_id) FILTER (WHERE f.category = \'hospital\') AS so_bv FROM wards w LEFT JOIN facilities f ON f.is_active = 1 AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom) AND ST_Covers(w.geom, f.geom) WHERE ST_IsValid(w.geom) GROUP BY w.ward_id, w.ward_name ORDER BY so_co_so DESC, w.ward_id;'
        }
      },
      {
        id: 'gis-fanout-tie',
        levelRef: 5,
        sample: 'gis_roadmap',
        title: 'Chống Fan-out & Phá đồng hạng biên',
        lvl: 'Nâng cao',
        intro: 'Khi join điểm vào vùng bằng `ST_Covers`, một điểm nằm **trên ranh giới chung** hoặc **trong vùng chồng lấn** sẽ bị nhân bản thành 2 dòng (**fan-out**), làm tổng số đếm vượt quá số điểm thực tế! `DISTINCT ON` là giải pháp chuẩn mực của PostgreSQL.',
        syntax: '-- Gán MỖI cơ sở vào ĐÚNG 1 phường duy nhất (quy tắc xác định!)\nSELECT DISTINCT ON (f.fac_id)\n  f.fac_id, f.fac_name, w.ward_id, w.ward_name\nFROM facilities f\nJOIN wards w ON ST_IsValid(w.geom) AND ST_Covers(w.geom, f.geom)\nWHERE f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\nORDER BY f.fac_id,\n  CASE WHEN ST_Contains(w.geom, f.geom) THEN 0 ELSE 1 END,\n  ST_Area(w.geom::geography) ASC,\n  w.ward_id ASC;',
        sections: [
          {
            heading: '2 thủ phạm gây fan-out ngay trong gis_roadmap',
            bullets: [
              '**`fac_id = 6` (`Hồ Con Rùa`):** Nằm gọn trong vùng **chồng lấn** giữa `Phường Đa Kao` (2) và `Phường Võ Thị Sáu` (3) -> nhân đôi!',
              '**`fac_id = 11` (`Cửa hàng Biên Giới`):** Nằm đúng **cạnh chung** của `Phường Bến Nghé` (1) và `Phường Đa Kao` (2) -> `ST_Covers` trả `true` cho cả hai!',
              '**Hệ quả:** `gis_roadmap` chỉ có **`13`** cơ sở có tọa độ dùng được, nhưng join `ST_Covers` ngây thơ đẻ ra **`15`** dòng!'
            ]
          },
          {
            heading: 'Bắt sống 2 điểm bị nhân bản (HAVING COUNT(*) > 1)',
            text: 'Chạy truy vấn QA này trước khi lên báo cáo KPI để biết ngay điểm nào đang bị đếm 2 lần.',
            example: {
              title: 'Phát hiện fan-out trong Spatial Join facilities × wards',
              desc: 'Tất cả `fac_id` khớp nhiều hơn 1 phường hợp lệ sẽ lộ diện.',
              sql: `SELECT f.fac_id, f.fac_name,
  COUNT(*) AS so_phuong_khop,
  STRING_AGG(w.ward_id::text, ', ' ORDER BY w.ward_id) AS ds_ward_id
FROM facilities f
JOIN wards w ON ST_IsValid(w.geom) AND ST_Covers(w.geom, f.geom)
WHERE f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)
GROUP BY f.fac_id, f.fac_name
HAVING COUNT(*) > 1
ORDER BY f.fac_id;`,
              output: {
                cols: ['fac_id', 'fac_name', 'so_phuong_khop', 'ds_ward_id'],
                rows: [
                  [6, 'Hồ Con Rùa', 2, '2, 3'],
                  [11, 'Cửa hàng Biên Giới', 2, '1, 2']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Mệnh đề đặc trưng nào của PostgreSQL giữ lại **đúng 1 dòng đầu tiên** cho mỗi `f.fac_id` dựa theo thứ tự `ORDER BY` xác định?',
          code: 'SELECT ____ (f.fac_id) f.fac_id, w.ward_id FROM ... ORDER BY f.fac_id, w.ward_id;',
          answer: ['DISTINCT ON', 'distinct on'],
          hint: 'Gồm 2 từ khóa, trong đó từ thứ hai là `ON`.',
          explain: '`DISTINCT ON (f.fac_id)` kết hợp `ORDER BY f.fac_id, <luật ưu tiên>` giúp phá đồng hạng biên hoàn toàn tất định.'
        },
        practice: {
          prompt: 'Khắc phục fan-out để gán **mỗi cơ sở có tọa độ** (`geom IS NOT NULL AND NOT ST_IsEmpty(geom)`) vào đúng **1 phường hợp lệ duy nhất** bằng `DISTINCT ON (f.fac_id)` với ưu tiên: `ST_Contains` trước `ST_Covers`, sau đó `w.ward_id ASC`. Trả về `fac_id`, `fac_name`, `ward_id`, `ward_name` (sẽ ra đúng 13 dòng!).',
          starter: 'SELECT DISTINCT ON (f.fac_id)\n  f.fac_id, f.fac_name, w.ward_id, w.ward_name\nFROM facilities f\nJOIN wards w ON ST_IsValid(w.geom) AND ST_Covers(w.geom, f.geom)\nWHERE f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\nORDER BY f.fac_id,\n  -- Bổ sung luật ưu tiên phá đồng hạng\n',
          hint: 'Thêm `CASE WHEN ST_Contains(w.geom, f.geom) THEN 0 ELSE 1 END, w.ward_id ASC`.',
          sql: 'SELECT DISTINCT ON (f.fac_id) f.fac_id, f.fac_name, w.ward_id, w.ward_name FROM facilities f JOIN wards w ON ST_IsValid(w.geom) AND ST_Covers(w.geom, f.geom) WHERE f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom) ORDER BY f.fac_id, CASE WHEN ST_Contains(w.geom, f.geom) THEN 0 ELSE 1 END, w.ward_id ASC;'
        }
      },
      {
        id: 'gis-window-spatial',
        levelRef: 5,
        sample: 'gis_roadmap',
        title: 'Window Functions không gian & Quỹ đạo GPS',
        lvl: 'Nâng cao',
        intro: 'Kết hợp `LAG()`, `LEAD()`, `ROW_NUMBER()`, `RANK()` với hàm PostGIS giúp giải quyết mượt mà các bài toán thực chiến: đo quãng đường/tốc độ di chuyển của shipper từ log GPS và tìm Top-K cơ sở gần nhất cho từng loại.',
        syntax: '-- Lấy tọa độ và thời điểm ping ngay trước đó của cùng 1 shipper\nLAG(geom) OVER (PARTITION BY shipper_id ORDER BY recorded_at) AS prev_geom,\nLAG(recorded_at) OVER (PARTITION BY shipper_id ORDER BY recorded_at) AS prev_ts',
        sections: [
          {
            heading: '2 mẫu phân tích không gian kết hợp Window phổ biến',
            bullets: [
              '**Phân tích quỹ đạo GPS (`delivery_pings`):** Dùng `LAG(geom)` và `LAG(recorded_at)` để tính quãng đường từng chặng (`ST_Distance`), thời gian trôi qua (`EXTRACT(EPOCH FROM ...)`), và vận tốc `km/h` (nhớ `NULLIF(giay, 0)`!).',
              '**Top-K theo từng nhóm:** Dùng `ROW_NUMBER() OVER (PARTITION BY f.category ORDER BY dist_m)` để lấy cơ sở gần nhất thuộc **mỗi danh mục** (bệnh viện gần nhất, trường học gần nhất, chợ gần nhất...).'
            ]
          },
          {
            heading: 'Tính quãng đường từng bước di chuyển của shipper_id = 1',
            text: 'Chạy thử trên 5 ping đầu tiên của `shipper_id = 1` trong bảng `delivery_pings` (nhớ bấm `▶ Thử ngay`).',
            example: {
              title: 'Dùng LAG tính khoảng cách & giây giữa 2 ping GPS liên tiếp',
              desc: 'Dùng `CTE` bọc `LAG()` rồi lọc `prev_geom IS NOT NULL` ở bước ngoài.',
              sql: `WITH seq AS (
  SELECT ping_id, shipper_id, recorded_at, geom,
    LAG(geom) OVER (PARTITION BY shipper_id ORDER BY recorded_at) AS prev_geom,
    LAG(recorded_at) OVER (PARTITION BY shipper_id ORDER BY recorded_at) AS prev_ts
  FROM delivery_pings
  WHERE shipper_id = 1
)
SELECT ping_id, recorded_at,
  ROUND(ST_Distance(prev_geom::geography, geom::geography)::numeric, 1) AS step_m,
  EXTRACT(EPOCH FROM (recorded_at - prev_ts))::int AS delta_sec
FROM seq
WHERE prev_geom IS NOT NULL
ORDER BY recorded_at
LIMIT 5;`
            }
          }
        ],
        quiz: {
          prompt: 'Hàm Window nào cho phép lấy **`geom` của ping ngay trước đó** trong cùng `shipper_id` để tính độ dài chặng di chuyển?',
          code: 'SELECT ____(geom) OVER (PARTITION BY shipper_id ORDER BY recorded_at) FROM delivery_pings;',
          answer: ['LAG', 'lag'],
          hint: 'Hàm đối ngược với `LEAD`.',
          explain: '`LAG(geom)` đọc giá trị từ dòng liền trước theo thứ tự `ORDER BY recorded_at` trong mỗi `shipper_id`.'
        },
        practice: {
          prompt: 'Với **mỗi danh mục (`category`)** trong `facilities` (chỉ lấy `is_active = 1` và có tọa độ hợp lệ, khác `fac_id = 4`), dùng `ROW_NUMBER() OVER (PARTITION BY b.category ORDER BY ST_Distance(a.geom::geography, b.geom::geography))` để tìm **đúng 1 cơ sở gần `Chợ Bến Thành` (`fac_id = 4`) nhất** mỗi loại. Trả về `category`, `fac_name`, `dist_m` (làm tròn 1 chữ số), sắp xếp theo `dist_m`.',
          starter: 'WITH ranked AS (\n  SELECT b.category, b.fac_name,\n    ROUND(ST_Distance(a.geom::geography, b.geom::geography)::numeric, 1) AS dist_m,\n    -- Đánh số thứ tự theo từng category\n  FROM facilities a\n  JOIN facilities b ON b.fac_id <> a.fac_id\n  WHERE a.fac_id = 4 AND b.is_active = 1\n    AND b.geom IS NOT NULL AND NOT ST_IsEmpty(b.geom)\n)\nSELECT category, fac_name, dist_m\nFROM ranked\nWHERE rn = 1\nORDER BY dist_m;\n',
          hint: 'Đặt `ROW_NUMBER() OVER (PARTITION BY b.category ORDER BY ST_Distance(a.geom::geography, b.geom::geography), b.fac_id) AS rn`.',
          sql: 'WITH ranked AS (SELECT b.category, b.fac_name, ROUND(ST_Distance(a.geom::geography, b.geom::geography)::numeric, 1) AS dist_m, ROW_NUMBER() OVER (PARTITION BY b.category ORDER BY ST_Distance(a.geom::geography, b.geom::geography), b.fac_id) AS rn FROM facilities a JOIN facilities b ON b.fac_id <> a.fac_id WHERE a.fac_id = 4 AND b.is_active = 1 AND b.geom IS NOT NULL AND NOT ST_IsEmpty(b.geom)) SELECT category, fac_name, dist_m FROM ranked WHERE rn = 1 ORDER BY dist_m;'
        }
      },
      {
        id: 'gis-kmeans-dbscan',
        levelRef: 5,
        sample: 'gis_roadmap',
        title: 'Gom cụm điểm: ST_ClusterKMeans & ST_ClusterDBSCAN',
        lvl: 'Nâng cao',
        intro: 'Cả `ST_ClusterKMeans` và `ST_ClusterDBSCAN` đều là **Window Function** trong PostGIS cho phép phân cụm khách hàng/cửa hàng ngay trong SQL mà không cần đẩy dữ liệu sang Python!',
        syntax: '-- K-Means: chia ép buộc thành đúng K cụm (0 .. K-1)\nST_ClusterKMeans(ST_Transform(geom, 32648), 3) OVER ()\n\n-- DBSCAN: gom theo mật độ bán kính eps (mét) & tối thiểu minpoints điểm\nST_ClusterDBSCAN(ST_Transform(geom, 32648), 1000, 2) OVER ()  -- điểm lẻ loi -> NULL!',
        sections: [
          {
            heading: 'Chọn KMeans hay DBSCAN?',
            table: {
              headers: ['Tiêu chí', 'ST_ClusterKMeans', 'ST_ClusterDBSCAN'],
              rows: [
                ['Cần biết trước số cụm K?', 'Có (`k = 3`, `k = 5`...)', 'Không — tự tìm theo mật độ!'],
                ['Xử lý điểm nhiễu / lẻ loi', 'Vẫn ép gán vào cụm gần nhất', 'Trả về **`NULL`** (bắt outlier cực hay!)'],
                ['Đơn vị khoảng cách', 'Đơn vị `SRID` (nên dùng `32648` mét)', 'Tham số `eps` theo đơn vị `SRID` (**bắt buộc dùng `32648`** nếu muốn mét!)'],
                ['Ví dụ ứng dụng', 'Chia địa bàn đều cho 3 kho / 3 đội giao hàng', 'Phát hiện điểm nóng tụ tập đơn hàng & loại điểm ở xa cô lập (`Kho Chợ Lớn`)']
              ]
            },
            note: {
              kind: 'info',
              title: 'Bắt buộc có OVER ()',
              text: 'Vì là Window Function, nếu quên `OVER ()` ở cuối lời gọi `ST_ClusterKMeans` hoặc `ST_ClusterDBSCAN`, PostgreSQL sẽ báo lỗi cú pháp ngay!'
            }
          },
          {
            heading: 'Phân cụm 13 cơ sở TP.HCM bằng DBSCAN (bán kính 1000 m)',
            text: 'Chạy để xem những điểm nằm cụm dày đặc và điểm lẻ loi nào (`Kho Chợ Lớn` ở Quận 5) nhận `cluster_id IS NULL`.',
            example: {
              title: 'Gom cụm DBSCAN theo bán kính 1000m trên hệ 32648',
              desc: 'Lọc bỏ `NULL` và `POINT EMPTY` trước khi gom cụm. Bấm `▶ Thử ngay`.',
              sql: `SELECT fac_id, fac_name,
  ST_ClusterDBSCAN(ST_Transform(geom, 32648), 1000, 2) OVER () AS dbscan_id,
  ST_ClusterKMeans(ST_Transform(geom, 32648), 3) OVER () AS kmeans_id
FROM facilities
WHERE geom IS NOT NULL AND NOT ST_IsEmpty(geom)
ORDER BY dbscan_id NULLS LAST, fac_id;`
            }
          }
        ],
        quiz: {
          prompt: 'Trong `ST_ClusterDBSCAN`, các điểm **lẻ loi không thuộc cụm mật độ nào** (noise / outlier) được gán giá trị `cluster_id` là gì?',
          code: 'WHERE dbscan_id IS ____',
          answer: 'NULL',
          hint: 'Giá trị rỗng đặc trưng của SQL.',
          explain: '`ST_ClusterDBSCAN` trả `NULL` cho mọi điểm không đạt ngưỡng mật độ `minpoints` trong bán kính `eps`.'
        },
        practice: {
          prompt: 'Gom cụm 13 cơ sở hợp lệ (`geom IS NOT NULL AND NOT ST_IsEmpty(geom)`) thành **3 cụm** bằng `ST_ClusterKMeans(ST_Transform(geom, 32648), 3) OVER ()`, sau đó đếm số cơ sở trong mỗi cụm (`cluster_id`, `COUNT(*) AS so_co_so`) và tính `ST_AsText(ST_Centroid(ST_Collect(geom))) AS tam_cum`, sắp xếp theo `cluster_id`.',
          starter: 'WITH clustered AS (\n  SELECT fac_id, geom,\n    -- Gọi ST_ClusterKMeans chia 3 cụm trên 32648\n  FROM facilities\n  WHERE geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n)\nSELECT cluster_id, COUNT(*) AS so_co_so,\n  ST_AsText(ST_Centroid(ST_Collect(geom))) AS tam_cum\nFROM clustered\nGROUP BY cluster_id\nORDER BY cluster_id;\n',
          hint: 'Bên trong `CTE`, viết `ST_ClusterKMeans(ST_Transform(geom, 32648), 3) OVER () AS cluster_id`.',
          sql: 'WITH clustered AS (SELECT fac_id, geom, ST_ClusterKMeans(ST_Transform(geom, 32648), 3) OVER () AS cluster_id FROM facilities WHERE geom IS NOT NULL AND NOT ST_IsEmpty(geom)) SELECT cluster_id, COUNT(*) AS so_co_so, ST_AsText(ST_Centroid(ST_Collect(geom))) AS tam_cum FROM clustered GROUP BY cluster_id ORDER BY cluster_id;'
        }
      },
      {
        id: 'gis-grid-heatmap',
        levelRef: 5,
        sample: 'gis_roadmap',
        title: 'Lưới Heatmap: SnapToGrid, SquareGrid & HexagonGrid',
        lvl: 'Nâng cao',
        intro: 'Khi có hàng nghìn/triệu ping GPS như `delivery_pings`, vẽ từng điểm sẽ làm bản đồ đặc kín vô nghĩa. Chia bản đồ thành ô lưới (`SnapToGrid`, ô vuông `ST_SquareGrid` hoặc lục giác `ST_HexagonGrid`) để đếm mật độ sẽ tạo ra Heatmap rõ nét!',
        syntax: '-- 1. Làm tròn tọa độ điểm về tâm ô lưới 500 m (siêu nhanh, không tạo Polygon)\nST_SnapToGrid(ST_Transform(geom, 32648), 500)\n\n-- 2. Sinh lưới ô vuông / lục giác chuẩn mét (trả setof geom, i, j)\nSELECT g.i, g.j, g.geom\nFROM ST_SquareGrid(500, bounds_geom_32648) AS g;\n\nSELECT g.i, g.j, g.geom\nFROM ST_HexagonGrid(500, bounds_geom_32648) AS g;',
        sections: [
          {
            heading: 'Tại sao bản đồ hiện đại (Uber H3...) chuộng lưới Lục giác?',
            bullets: [
              '**`ST_SnapToGrid`:** Nhanh nhất vì chỉ làm tròn số `(x, y)` rồi `GROUP BY` — phù hợp cho dashboard tổng hợp tức thời.',
              '**`ST_SquareGrid`:** Tạo ô vuông `(geom, i, j)`, dễ đọc tọa độ hàng/cột, nhưng ô chéo xa tâm hơn ô kề cạnh (`√2` lần).',
              '**`ST_HexagonGrid`:** Mọi ô lân cận đều cách đều tâm (6 hướng đối xứng), giảm méo góc khi vẽ bản đồ mật độ Heatmap.'
            ],
            note: {
              kind: 'tip',
              title: 'Luôn tạo lưới trên UTM 32648!',
              text: 'Nếu truyền bảng `EPSG:4326` vào `ST_HexagonGrid(500, bounds)`, PostGIS sẽ tạo ô lục giác rộng **500 ĐỘ**! Hãy đổi `bounds` sang `ST_Transform(..., 32648)` trước để cạnh ô chuẩn **500 mét**.'
            }
          },
          {
            heading: 'Heatmap 3000 ping giao hàng bằng ST_HexagonGrid (1000 m)',
            text: 'Chạy để gom toàn bộ `delivery_pings` vào các ô lục giác `1000 m` và xếp hạng Top 5 ô đông shipper nhất.',
            example: {
              title: 'Đếm mật độ ping GPS theo ô lục giác 1000m',
              desc: 'Tạo khung bao bằng `ST_Extent` trên hệ `32648`, sinh lưới rồi `JOIN` đếm ping. Bấm `▶ Thử ngay`.',
              sql: `WITH bounds AS (
  SELECT ST_SetSRID(ST_Extent(ST_Transform(geom, 32648))::geometry, 32648) AS g
  FROM delivery_pings
),
grid AS (
  SELECT h.i, h.j, h.geom
  FROM bounds b, ST_HexagonGrid(1000, b.g) AS h
)
SELECT g.i, g.j, COUNT(*) AS so_ping
FROM grid g
JOIN delivery_pings p ON ST_Intersects(g.geom, ST_Transform(p.geom, 32648))
GROUP BY g.i, g.j
ORDER BY so_ping DESC
LIMIT 5;`
            }
          }
        ],
        quiz: {
          prompt: 'Hàm PostGIS nào sinh lưới ô **lục giác** (`geom, i, j`) phủ kín một vùng `bounds`?',
          code: 'SELECT g.i, g.j, g.geom FROM bounds b, ____(1000, b.g) AS g;',
          answer: ['ST_HexagonGrid', 'st_hexagongrid'],
          hint: 'Tên hình 6 cạnh trong tiếng Anh là *Hexagon*.',
          explain: '`ST_HexagonGrid(size, bounds)` trả về tập ô lục giác đều nhau, lý tưởng cho bản đồ mật độ Heatmap.'
        },
        practice: {
          prompt: 'Dùng `ST_SnapToGrid` kích thước `1000 m` trên hệ `32648` để gom `delivery_pings`, tìm **Top 5 ô lưới** có nhiều ping nhất (`cell_x`, `cell_y`, `so_ping`), sắp xếp `so_ping DESC`.',
          starter: 'WITH snapped AS (\n  SELECT ST_SnapToGrid(ST_Transform(geom, 32648), 1000) AS cell_pt\n  FROM delivery_pings\n)\nSELECT ROUND(ST_X(cell_pt)::numeric, 0) AS cell_x,\n  -- Thêm cell_y và COUNT(*)\nFROM snapped\nGROUP BY cell_pt\nORDER BY so_ping DESC\nLIMIT 5;\n',
          hint: 'Thêm `ROUND(ST_Y(cell_pt)::numeric, 0) AS cell_y, COUNT(*) AS so_ping`.',
          sql: 'WITH snapped AS (SELECT ST_SnapToGrid(ST_Transform(geom, 32648), 1000) AS cell_pt FROM delivery_pings) SELECT ROUND(ST_X(cell_pt)::numeric, 0) AS cell_x, ROUND(ST_Y(cell_pt)::numeric, 0) AS cell_y, COUNT(*) AS so_ping FROM snapped GROUP BY cell_pt ORDER BY so_ping DESC LIMIT 5;'
        }
      },
      {
        id: 'gis-voronoi-extent',
        levelRef: 5,
        sample: 'gis_roadmap',
        title: 'ST_VoronoiPolygons, ST_DelaunayTriangles & ST_Extent',
        lvl: 'Nâng cao',
        intro: 'Bộ ba hàm phân vùng & tóm tắt toàn lớp: **`ST_VoronoiPolygons`** chia vùng phục vụ gần nhất cho mỗi cơ sở, **`ST_DelaunayTriangles`** dựng lưới tam giác kết nối các điểm, và **`ST_Extent`** lấy khung bao `box2d` của cả bảng.',
        syntax: '-- Vùng Voronoi (mỗi điểm bên trong ô thuộc gần tâm đó nhất!)\nSELECT (ST_Dump(ST_VoronoiPolygons(ST_Collect(geom)))).geom\nFROM unique_sites;\n\n-- Lưới tam giác Delaunay (TIN)\nSELECT (ST_Dump(ST_DelaunayTriangles(ST_Collect(geom)))).geom\nFROM unique_sites;\n\n-- Khung bao toàn bộ bảng (trả box2d)\nSELECT ST_Extent(geom) FROM facilities;',
        sections: [
          {
            heading: 'Cảnh báo trùng tọa độ khi dựng Voronoi!',
            bullets: [
              '**`ST_VoronoiPolygons`:** Đầu vào phải là `ST_Collect(geom)` chứa các điểm **không trùng nhau** — nhớ trong `gis_roadmap`, `fac_id = 2` và `fac_id = 14` (`BV Nhân Dân Gia Định`) trùng khít tọa độ! Hãy `DISTINCT ON (ST_AsBinary(geom))` trước.',
              '**`ST_DelaunayTriangles`:** Cần ít nhất 3 điểm không thẳng hàng để tạo tam giác.',
              '**`ST_Extent` vs `ST_Envelope`:** `ST_Extent(geom)` là hàm **aggregate** quét cả cột và trả `box2d` siêu nhanh (không mang `SRID`, cần `ST_SetSRID(ST_Extent(geom)::geometry, 4326)` nếu muốn chuyển tiếp!).'
            ]
          },
          {
            heading: 'Dựng vùng phục vụ Voronoi cho các bệnh viện duy nhất',
            text: 'Chạy để xem 3 bệnh viện duy nhất (`fac_id` 1, 2, 9 — đã loại bản trùng `14`) tạo ra đúng 3 ô Voronoi!',
            example: {
              title: 'Tách vùng Voronoi của 3 bệnh viện TP.HCM',
              desc: 'Loại điểm trùng tọa độ bằng `DISTINCT ON (ST_AsBinary(geom))` trước khi `ST_Collect`.',
              sql: `WITH uniq_hosp AS (
  SELECT DISTINCT ON (ST_AsBinary(geom)) fac_id, fac_name, geom
  FROM facilities
  WHERE category = 'hospital' AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)
  ORDER BY ST_AsBinary(geom), fac_id
),
vor AS (
  SELECT (ST_Dump(ST_VoronoiPolygons(ST_Collect(geom)))).geom AS poly
  FROM uniq_hosp
)
SELECT u.fac_id, u.fac_name, ST_GeometryType(v.poly) AS kieu_o
FROM vor v
JOIN uniq_hosp u ON ST_Contains(v.poly, u.geom)
ORDER BY u.fac_id;`,
              output: {
                cols: ['fac_id', 'fac_name', 'kieu_o'],
                rows: [
                  [1, 'BV Nhi Đồng 2', 'ST_Polygon'],
                  [2, 'BV Nhân Dân Gia Định', 'ST_Polygon'],
                  [9, 'BV Tai Mũi Họng', 'ST_Polygon']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Hàm **aggregate** nào trả về khung bao hình chữ nhật (`box2d`) phủ kín toàn bộ các bản ghi trong một cột `geom`?',
          code: 'SELECT ____(geom) FROM facilities WHERE geom IS NOT NULL;',
          answer: ['ST_Extent', 'st_extent'],
          hint: 'Khác với `ST_Envelope` (hàm đơn dòng), hàm gom toàn cột này có nghĩa là "phạm vi mở rộng".',
          explain: '`ST_Extent(geom)` là hàm aggregate rất nhanh trả về kiểu `box2d` bao quanh toàn bộ lớp dữ liệu.'
        },
        practice: {
          prompt: 'Tính khung bao `ST_Extent(geom)` của toàn bộ bảng `facilities` (lọc `geom IS NOT NULL AND NOT ST_IsEmpty(geom)`), ép sang `geometry` gắn `SRID = 4326` để lấy `xmin`, `ymin`, `xmax`, `ymax` (dùng `ST_XMin`/`ST_YMin`/`ST_XMax`/`ST_YMax`, làm tròn 4 chữ số) và số tam giác Delaunay `ST_NumGeometries(ST_DelaunayTriangles(ST_Collect(geom))) AS so_tam_giac`.',
          starter: 'SELECT\n  ROUND(ST_XMin(ST_SetSRID(ST_Extent(geom)::geometry, 4326))::numeric, 4) AS xmin,\n  ROUND(ST_YMin(ST_SetSRID(ST_Extent(geom)::geometry, 4326))::numeric, 4) AS ymin,\n  ROUND(ST_XMax(ST_SetSRID(ST_Extent(geom)::geometry, 4326))::numeric, 4) AS xmax,\n  ROUND(ST_YMax(ST_SetSRID(ST_Extent(geom)::geometry, 4326))::numeric, 4) AS ymax,\n  -- Đếm số tam giác Delaunay\nFROM facilities\nWHERE geom IS NOT NULL AND NOT ST_IsEmpty(geom);\n',
          hint: 'Dùng `ST_NumGeometries(ST_DelaunayTriangles(ST_Collect(geom))) AS so_tam_giac` (bên trong có thể lấy trực tiếp từ `facilities` đã lọc).',
          sql: 'SELECT ROUND(ST_XMin(ST_SetSRID(ST_Extent(geom)::geometry, 4326))::numeric, 4) AS xmin, ROUND(ST_YMin(ST_SetSRID(ST_Extent(geom)::geometry, 4326))::numeric, 4) AS ymin, ROUND(ST_XMax(ST_SetSRID(ST_Extent(geom)::geometry, 4326))::numeric, 4) AS xmax, ROUND(ST_YMax(ST_SetSRID(ST_Extent(geom)::geometry, 4326))::numeric, 4) AS ymax, ST_NumGeometries(ST_DelaunayTriangles(ST_Collect(geom))) AS so_tam_giac FROM facilities WHERE geom IS NOT NULL AND NOT ST_IsEmpty(geom);'
        }
      }
    ]
  }
];
