'use strict';
/* Giáo trình PostGIS v1 (tách từ learn-data.js — sẽ nâng cấp W3Schools ở đợt sau) */
window.TEXTBOOK_TRACKS = window.TEXTBOOK_TRACKS || {};
window.TEXTBOOK_TRACKS['pgis'] = {
  "id": "pgis",
  "name": "PostGIS",
  "badge": "GIS & Maps",
  "engine": "pgis",
  "desc": "Làm chủ dữ liệu không gian trong PostgreSQL: SRID 4326 vs UTM 32648, GEOMETRY vs GEOGRAPHY (đo đúng mét thay vì độ!), ST_DWithin GiST Index & KNN.",
  "groups": [
    {
      "id": "gis-core",
      "name": "Dạng 1 · Hệ tọa độ, GEOMETRY vs GEOGRAPHY & Đo đạc chuẩn Mét",
      "summary": "Tránh lỗi kinh điển tính khoảng cách ra \"độ\" thay vì \"mét\" và tối ưu lọc bán kính bằng ST_DWithin + Spatial Index.",
      "lessons": [
        {
          "id": "gis-geom-geog",
          "title": "SRID 4326 vs 3857 vs 32648 & GEOMETRY vs GEOGRAPHY",
          "lvl": "Trung cấp",
          "sample": "hcm_gis",
          "when": "Tính khoảng cách shipper-khách hàng, diện tích quận/vùng, tìm cửa hàng trong bán kính X mét.",
          "explain": [
            "Sai lầm số 1 khi học PostGIS: gọi `ST_Distance(a.geom, b.geom)` với dữ liệu GPS `SRID 4326`. Kết quả trả về **ĐỘ KINH/VĨ (degrees)** — không phải mét, và không thể nhân bừa cho 111.000 vì độ kinh tuyến co lại khi ra xa xích đạo!",
            "Cách giải chuẩn xác trong PostgreSQL/PostGIS:",
            "1) Ép sang **`::geography`**: `ST_Distance(a.geom::geography, b.geom::geography)` -> tính trên mặt cầu trái đất WGS84 và trả về **MÉT chuẩn** (diện tích `ST_Area` trả về **m²**)!",
            "2) Hoặc **`ST_Transform(geom, 32648)`** chiếu sang hệ tọa độ phẳng UTM Zone 48N (miền Nam VN) để tính hình học/Buffer phẳng bằng **MÉT** với tốc độ cực nhanh."
          ],
          "syntax": "ST_SetSRID(ST_MakePoint(kinh_do_x, vi_do_y), 4326)\nST_Distance(a.geom::geography, b.geom::geography) -- ra MÉT\nST_Area(poly::geography)                         -- ra m²\nST_Transform(geom, 32648)                        -- đổi sang hệ mét UTM 48N",
          "parts": [
            [
              "Thứ tự (X, Y) = (Kinh độ, Vĩ độ)",
              "Cẩn thận ngược với Google Maps (Lat, Lng)! Ở VN: Kinh độ ~106.7 đứng TRƯỚC, Vĩ độ ~10.7 đứng SAU!"
            ],
            [
              "GEOMETRY vs GEOGRAPHY",
              "GEOMETRY nhanh, đủ mọi hàm hình học nhưng 4326 tính bằng ĐỘ; GEOGRAPHY tính chính xác MÉT trên mặt cầu toàn cầu."
            ],
            [
              "SRID 4326 vs 3857 vs 32648",
              "4326 = GPS toàn cầu; 3857 = bản đồ Web Tile (méo khoảng cách!); 32648 = UTM mét khu vực TP.HCM."
            ]
          ],
          "examples": [
            {
              "title": "So sánh trực tiếp kết quả ĐỘ vs MÉT & tính diện tích khu vực (hcm_gis)",
              "desc": "Nạp mẫu Địa điểm TP.HCM (PostGIS) để thấy ngay sự khác biệt và xem trên tab Bản đồ.",
              "sql": "SELECT a.ten AS diem_a, b.ten AS diem_b,\n  ROUND(ST_Distance(a.geom, b.geom)::numeric, 5) AS sai_vi_tinh_theo_do,\n  ROUND(ST_Distance(a.geom::geography, b.geom::geography)::numeric, 1) AS chuan_met\nFROM dia_diem a, dia_diem b\nWHERE a.id = 1 AND b.id > 1;"
            }
          ],
          "pitfalls": [
            "Truyền ngược `(Vĩ độ 10.7, Kinh độ 106.7)` vào `ST_MakePoint(x, y)` khiến điểm bị ném ra ngoài đại dương châu Phi!",
            "Lưu cả Geo Data mà không khai báo SRID (để `0`) -> không thể ghép với lớp bản đồ khác hoặc đo `::geography`."
          ],
          "tips": [
            "Trong DE dùng PostGIS lưu bảng lớn toàn quốc: cứ lưu cột dạng `geometry(Point, 4326)`, đánh index GiST, khi cần đo mét hoặc tạo Buffer thì ép `::geography` (hoặc tạo index biểu thức trên `geom::geography`)."
          ],
          "practice": {
            "title": "Tính diện tích các khu vực TP.HCM ra mét vuông và km²",
            "prompt": "Từ bảng `quan_hcm`, tính diện tích từng khu vực theo `m²` (`ST_Area(geom::geography)`) và `km²` làm tròn 2 chữ số.",
            "hint": "Chia m² cho 1000000.0 để ra km².",
            "sql": "SELECT id, ten, geom,\n  ROUND(ST_Area(geom::geography)::numeric, 0) AS dien_tich_m2,\n  ROUND((ST_Area(geom::geography) / 1000000.0)::numeric, 2) AS dien_tich_km2\nFROM quan_hcm;"
          }
        },
        {
          "id": "gis-spatial-join",
          "title": "ST_DWithin (Spatial Index!), Spatial Join & Láng giềng gần nhất KNN (<->)",
          "lvl": "Data Engineer",
          "sample": "hcm_gis",
          "when": "Tìm tất cả tài xế trong bán kính 2km, gán điểm giao hàng thuộc Quận/Phường nào (Point-in-Polygon), hoặc tìm 3 cửa hàng gần nhất (KNN).",
          "explain": [
            "**Tối ưu Spatial sống còn:** Không BAO GIỜ viết `WHERE ST_Distance(a, b) <= 1000` trên bảng lớn vì `ST_Distance` **không dùng được Spatial Index GiST** (nó đi tính khoảng cách tới tất cả mọi điểm trên trái đất rồi mới lọc!). Hãy luôn viết **`WHERE ST_DWithin(a.geom::geography, b.geom::geography, 1000)`** — dùng bounding box GiST nhanh gấp nghìn lần!",
            "**Toán tử KNN `<->`:** Để tìm 3 điểm gần nhất mà không cần lọc bán kính cứng, viết `ORDER BY geom <-> target_point LIMIT 3` -> PostGIS đọc thẳng trên cây index GiST R-Tree!"
          ],
          "syntax": "SELECT ten FROM dia_diem\nWHERE ST_DWithin(geom::geography, ST_SetSRID(ST_MakePoint(106.698, 10.7725), 4326)::geography, 1000);\n-- KNN Top-3 điểm gần nhất:\nORDER BY geom <-> ST_SetSRID(ST_MakePoint(106.698, 10.7725), 4326) LIMIT 3;",
          "parts": [
            [
              "ST_DWithin(a, b, d)",
              "Kiểm tra khoảng cách <= d VÀ ăn Spatial Index GiST!"
            ],
            [
              "ST_Within(pt, poly) / ST_Contains(poly, pt)",
              "Spatial Join Point-in-Polygon: điểm nằm trong vùng nào."
            ],
            [
              "geom <-> điểm_gốc",
              "Toán tử khoảng cách trên cây index tìm Nearest Neighbors siêu tốc."
            ]
          ],
          "examples": [
            {
              "title": "Gán địa điểm vào Quận tương ứng & vẽ vùng đệm trên Bản đồ Leaflet",
              "desc": "Chạy query xong bấm tab \"Bản đồ\" bên dưới để thấy cả vùng đa giác và các điểm!",
              "sql": "SELECT d.ten AS dia_diem, COALESCE(q.ten, 'Ngoài vùng') AS thuoc_khu,\n  d.geom AS vi_tri,\n  ST_Buffer(d.geom::geography, 300)::geometry AS ban_kinh_300m\nFROM dia_diem d\nLEFT JOIN quan_hcm q ON ST_Within(d.geom, q.geom);"
            }
          ],
          "pitfalls": [
            "Đa giác bị tự cắt nhau (self-intersection) làm `ST_Intersection` / `ST_Union` báo lỗi `TopologyException`! Hãy kiểm tra bằng `ST_IsValid(geom)` và tự sửa bằng `ST_MakeValid(geom)` trong bước Cleaning ETL!"
          ],
          "tips": [
            "Mọi bảng hình học dùng Spatial Join cần có `CREATE INDEX ... USING gist (geom);` — không có GiST index, Spatial Join 10.000 điểm × 10.000 vùng sẽ chạy 100 triệu phép thử!"
          ],
          "practice": {
            "title": "Tìm địa điểm trong bán kính 900m quanh Chợ Bến Thành",
            "prompt": "Dùng `ST_DWithin` với `::geography` tìm các địa điểm trong bán kính 900 mét từ điểm `Chợ Bến Thành` (hoặc tọa độ `106.6980, 10.7725`), hiển thị cả khoảng cách mét.",
            "hint": "Cross/Self join với dòng Chợ Bến Thành rồi lọc ST_DWithin(a.geom::geography, b.geom::geography, 900).",
            "sql": "SELECT b.ten, b.geom,\n  ROUND(ST_Distance(a.geom::geography, b.geom::geography)::numeric, 1) AS cach_cho_met\nFROM dia_diem a\nJOIN dia_diem b ON b.id <> a.id\nWHERE a.ten = 'Chợ Bến Thành'\n  AND ST_DWithin(a.geom::geography, b.geom::geography, 900)\nORDER BY cach_cho_met;"
          }
        },
        {
          "id": "gis-de9im",
          "title": "Quan hệ không gian (DE-9IM): Intersects vs Contains vs Within vs Covers vs Touches",
          "lvl": "Trung cấp",
          "sample": "gis_logistics",
          "when": "Spatial Join gán đơn hàng vào vùng giao, kiểm tra tuyến đường cắt ngang vùng cấm, xử lý các điểm nằm **đúng trên đường biên**!",
          "explain": [
            "Sự khác nhau thực tế đi làm hay bị sai sót ở **điểm nằm đúng trên biên (Boundary)**:",
            "- **`ST_Contains(poly, pt)` / `ST_Within(pt, poly)`**: trả về **`FALSE`** nếu điểm nằm đúng trên viền đa giác!",
            "- **`ST_Covers(poly, pt)` / `ST_CoveredBy(pt, poly)`**: trả về **`TRUE`** kể cả trên viền — **nên dùng `ST_Covers` thay `ST_Contains` khi chia vùng giao hàng** để không sót khách nằm sát ranh giới!",
            "- **`ST_Touches`**: chỉ chạm biên/đỉnh, không chồng phần bên trong. **`ST_Crosses`**: tuyến cắt xuyên vùng."
          ],
          "table": {
            "headers": [
              "Hàm",
              "Điểm ở biên đa giác?",
              "Tình huống dùng"
            ],
            "rows": [
              [
                "ST_Intersects(a, b)",
                "TRUE",
                "Phổ biến nhất & ăn index GiST — có bất kỳ điểm chung nào"
              ],
              [
                "ST_Contains(poly, pt)",
                "FALSE",
                "Nằm hẳn bên trong ruột đa giác"
              ],
              [
                "ST_Covers(poly, pt)",
                "TRUE",
                "Gán đơn vào quận/vùng không sót ranh giới"
              ],
              [
                "ST_Touches(a, b)",
                "TRUE (chỉ biên)",
                "Tìm 2 quận giáp ranh nhau"
              ],
              [
                "ST_Crosses(line, poly)",
                "N/A",
                "Tìm tuyến đường đi cắt qua vùng cấm"
              ]
            ]
          },
          "examples": [
            {
              "title": "So sánh trực tiếp ST_Contains vs ST_Covers trên điểm nằm đúng biên",
              "desc": "Chạy để thấy ngay sự khác biệt khi tọa độ trùng cạnh đa giác.",
              "sql": "WITH poly AS (\n  SELECT ST_GeomFromText('POLYGON((106.68 10.76, 106.70 10.76, 106.70 10.78, 106.68 10.78, 106.68 10.76))', 4326) AS g\n),\npt AS (\n  SELECT ST_SetSRID(ST_MakePoint(106.68, 10.77), 4326) AS p\n)\nSELECT\n  ST_Contains(g, p) AS contains_tren_bien,\n  ST_Covers(g, p) AS covers_tren_bien,\n  ST_Intersects(g, p) AS intersects_tren_bien,\n  ST_Touches(g, p) AS touches_tren_bien\nFROM poly, pt;"
            }
          ],
          "practice": {
            "title": "Tìm các tuyến đường đi qua vùng cấm (Vùng Cấm Chợ Lớn)",
            "prompt": "Dùng `ST_Intersects` (hoặc `ST_Crosses`) nối `tuyen_duong t` với `vung_giao v` có `v.loai = 'restricted'`, trả về `t.ten, t.geom, v.ten AS vung_cam`.",
            "hint": "JOIN vung_giao v ON v.loai = 'restricted' AND ST_Intersects(t.geom, v.geom).",
            "sql": "SELECT t.ten, t.geom, v.ten AS vung_cam\nFROM tuyen_duong t\nJOIN vung_giao v ON v.loai = 'restricted' AND ST_Intersects(t.geom, v.geom);"
          }
        }
      ]
    },
    {
      "id": "gis-geom-ops",
      "name": "Dạng 2 · Tuyến đường (LineString), Sửa lỗi hình học & Cắt/Gộp vùng",
      "summary": "Xử lý đường đi, GPS bám tuyến, sửa Polygon lỗi self-intersection và kỹ thuật ST_Subdivide cho bảng polygon lớn.",
      "lessons": [
        {
          "id": "gis-lines",
          "title": "LineString thực chiến: ST_Length, ST_ClosestPoint, ST_LineLocatePoint & ST_LineSubstring",
          "lvl": "Trung cấp",
          "sample": "gis_logistics",
          "when": "Map-matching điểm GPS shipper vào tuyến đường gần nhất, đo quãng đường đã đi được %, cắt lấy đoạn đường từ km 2 đến km 5.",
          "explain": [
            "**`ST_ClosestPoint(line, pt)`**: chiếu vuông góc điểm `pt` xuống điểm gần nhất trên tuyến `line` (vẽ lên bản đồ cực dễ hiểu!).",
            "**`ST_LineLocatePoint(line, pt)`**: trả về tỷ lệ `[0..1]` xem điểm đó nằm ở bao nhiêu phần trăm dọc tuyến (vd. `0.42` = đi được 42% quãng đường).",
            "**`ST_LineSubstring(line, start_frac, end_frac)`**: cắt lấy đúng một khúc tuyến đường từ tỷ lệ `0.2` tới `0.7`!"
          ],
          "syntax": "SELECT ST_Length(geom::geography) AS dai_met,\n  ST_ClosestPoint(geom, diem) AS diem_chieu,\n  ST_LineLocatePoint(geom, diem) AS ty_le_tuyen,\n  ST_LineSubstring(geom, 0.2, 0.7) AS doan_giua\nFROM tuyen_duong;",
          "examples": [
            {
              "title": "Chiếu điểm đơn hàng vào tuyến Q1 → Bình Thạnh & xem trên Bản đồ",
              "desc": "Chạy rồi mở tab Bản đồ để thấy tuyến gốc, đơn hàng và điểm chiếu vuông góc!",
              "sql": "SELECT d.khach_hang,\n  ROUND((ST_LineLocatePoint(t.geom, d.geom) * 100)::numeric, 1) AS phan_tram_tuyen,\n  ROUND(ST_Distance(t.geom::geography, d.geom::geography)::numeric, 1) AS cach_tuyen_met,\n  t.geom AS tuyen,\n  d.geom AS don_hang,\n  ST_ClosestPoint(t.geom, d.geom) AS diem_bam_tuyen\nFROM tuyen_duong t\nJOIN diem_giao d ON d.order_id = 7\nWHERE t.id = 1;"
            }
          ],
          "pitfalls": [
            "Đừng gọi `ST_LineLocatePoint` trên `MultiLineString` — sẽ báo lỗi! Cần dùng `ST_LineMerge()` hoặc `ST_Dump()` tách về `LineString` đơn trước."
          ],
          "practice": {
            "title": "Tính chiều dài (km) các tuyến đường trong tuyen_duong",
            "prompt": "Trả về `id, ten, geom` và `chieu_dai_km` (tính bằng `ST_Length(geom::geography) / 1000.0` làm tròn 2 chữ số) sắp xếp dài nhất lên đầu.",
            "hint": "Nhớ ép `::numeric` trước `ROUND(..., 2)`.",
            "sql": "SELECT id, ten, geom,\n  ROUND((ST_Length(geom::geography) / 1000.0)::numeric, 2) AS chieu_dai_km\nFROM tuyen_duong\nORDER BY chieu_dai_km DESC;"
          }
        },
        {
          "id": "gis-valid",
          "title": "Làm sạch hình học: ST_IsValid, ST_IsValidReason, ST_MakeValid & ST_Simplify",
          "lvl": "Data Engineer",
          "sample": "gis_logistics",
          "when": "Khi chạy `ST_Union` / `ST_Intersection` bị văng `TopologyException` do file shapefile/GeoJSON người dùng vẽ bị tự cắt (bowtie)!",
          "explain": [
            "Trong bộ dữ liệu `gis_logistics` có cố tình cài sẵn 1 đa giác lỗi: **`Vùng Lỗi Self-Intersect`** (hình nơ thắt cổ chai tự cắt ở giữa).",
            "Quy trình Cleaning ETL chuẩn cho bảng polygon:",
            "1) Rà soát: `WHERE NOT ST_IsValid(geom)` kèm `ST_IsValidReason(geom)` để biết đỉnh nào bị lỗi.",
            "2) Sửa: **`ST_MakeValid(geom)`** (thường tách thành `MultiPolygon` hoặc `GeometryCollection` -> dùng thêm `ST_CollectionExtract(ST_MakeValid(geom), 3)` để chắc chắn chỉ lấy `Polygon`).",
            "3) Nén bớt đỉnh cho bản đồ web mượt hơn: `ST_SimplifyPreserveTopology(geom, 0.0001)`."
          ],
          "syntax": "SELECT ten, ST_IsValid(geom), ST_IsValidReason(geom),\n  ST_CollectionExtract(ST_MakeValid(geom), 3) AS da_sua\nFROM vung_giao WHERE NOT ST_IsValid(geom);",
          "examples": [
            {
              "title": "Phát hiện & sửa trực tiếp vùng tự cắt trong bảng vung_giao",
              "desc": "So sánh đa giác trước và sau khi qua ST_MakeValid trên Bản đồ.",
              "sql": "SELECT ten, ST_IsValid(geom) AS truoc_hop_le,\n  ST_IsValidReason(geom) AS ly_do_loi,\n  ST_IsValid(ST_MakeValid(geom)) AS sau_hop_le,\n  ST_GeometryType(ST_MakeValid(geom)) AS kieu_sau_sua,\n  ST_CollectionExtract(ST_MakeValid(geom), 3) AS hinh_da_sua\nFROM vung_giao;"
            }
          ],
          "practice": {
            "title": "Lọc ra tên các vùng không hợp lệ và tính diện tích (m²) sau khi ST_MakeValid",
            "prompt": "Từ `vung_giao`, lọc các vùng có `NOT ST_IsValid(geom)`, trả về `ten`, `ST_IsValidReason(geom) AS ly_do`, và diện tích `m²` của hình đã sửa `ST_CollectionExtract(ST_MakeValid(geom), 3)::geography` làm tròn 0 chữ số.",
            "hint": "Dùng WHERE NOT ST_IsValid(geom) và ST_Area(...::geography).",
            "sql": "SELECT ten, ST_IsValidReason(geom) AS ly_do,\n  ROUND(ST_Area(ST_CollectionExtract(ST_MakeValid(geom), 3)::geography)::numeric, 0) AS dien_tich_m2\nFROM vung_giao\nWHERE NOT ST_IsValid(geom);"
          }
        },
        {
          "id": "gis-overlay",
          "title": "Cắt/Gộp vùng: ST_Union (Dissolve), ST_Intersection, ST_Difference & ST_Subdivide",
          "lvl": "Data Engineer",
          "sample": "gis_logistics",
          "when": "Tính % diện tích Quận 1 chồng lấn với Vùng Q3-Bình Thạnh, gộp nhiều phường thành 1 quận (`Dissolve`), hoặc tăng tốc join polygon khổng lồ bằng `ST_Subdivide`.",
          "explain": [
            "**`ST_Intersection(a, b)`**: trả về phần hình giao nhau (để tính `diện tích chồng lấn`).",
            "**`ST_Difference(a, b)`**: lấy hình `a` khoét bỏ phần bị `b` che.",
            "**`ST_Union(geom)`** (aggregate): gộp nhiều đa giác thành 1 hình duy nhất (nhớ lọc `ST_IsValid(geom)` hoặc bọc `ST_MakeValid` trước!).",
            "**`ST_Subdivide(geom, 256)`**: chiêu tối ưu cực mạnh khi đi làm — chia nhỏ 1 đa giác tỉnh/quốc gia có 50.000 đỉnh thành các mảnh <= 256 đỉnh có bbox nhỏ để Spatial Join nhanh gấp **10–100 lần**!"
          ],
          "syntax": "SELECT a.ten, b.ten,\n  ST_Intersection(a.geom, b.geom) AS phan_giao,\n  ST_Area(ST_Intersection(a.geom, b.geom)::geography) AS m2_giao\nFROM vung_giao a JOIN vung_giao b ON a.id < b.id AND ST_Intersects(a.geom, b.geom)\nWHERE ST_IsValid(a.geom) AND ST_IsValid(b.geom);",
          "examples": [
            {
              "title": "Tính phần chồng lấn giữa Vùng Q1 Lõi & Vùng Q3-Bình Thạnh",
              "desc": "Mở tab Bản đồ để nhìn trực tiếp mảng giao nhau giữa 2 vùng!",
              "sql": "SELECT a.ten AS vung_a, b.ten AS vung_b,\n  ROUND((ST_Area(ST_Intersection(a.geom, b.geom)::geography) / ST_Area(a.geom::geography) * 100)::numeric, 1) AS pct_a_bi_chong,\n  a.geom AS hinh_a, b.geom AS hinh_b,\n  ST_Intersection(a.geom, b.geom) AS phan_giao\nFROM vung_giao a\nJOIN vung_giao b ON a.id = 1 AND b.id = 2;"
            }
          ],
          "practice": {
            "title": "Gộp (Dissolve) 2 vùng giao chuẩn thành 1 vùng phủ tổng",
            "prompt": "Từ `vung_giao` lọc `loai = 'standard'`, dùng `ST_Union(geom)` gộp thành 1 hình và tính tổng diện tích `km²` làm tròn 2 chữ số.",
            "hint": "SELECT ST_Union(geom) AS vung_tong, ROUND((ST_Area(ST_Union(geom)::geography) / 1000000.0)::numeric, 2) AS km2 FROM vung_giao WHERE loai = 'standard';",
            "sql": "SELECT ST_Union(geom) AS vung_tong,\n  ROUND((ST_Area(ST_Union(geom)::geography) / 1000000.0)::numeric, 2) AS km2\nFROM vung_giao\nWHERE loai = 'standard';"
          }
        }
      ]
    },
    {
      "id": "gis-prod",
      "name": "Dạng 3 · Spatial Index thật, Grid Heatmap & GeoJSON ETL",
      "summary": "Tối ưu EXPLAIN ANALYZE trên 2.000 điểm GPS, tránh bẫy cast ::geography mất GiST index, và nạp/xuất GeoJSON.",
      "lessons": [
        {
          "id": "gis-index-plan",
          "title": "Bẫy mất GiST Index khi ép ::geography & đọc EXPLAIN trên 2.000 điểm GPS",
          "lvl": "Data Engineer",
          "sample": "gis_logistics",
          "when": "Đã tạo `CREATE INDEX ... USING gist(geom)` nhưng query `ST_DWithin(geom::geography, ..., 500)` vẫn chạy `Seq Scan` cực chậm!",
          "explain": [
            "**Bẫy lớn nhất khi đi làm PostGIS:** Index tạo trên cột `geom` (`geometry`) **KHÔNG dùng được** cho biểu thức `geom::geography`! PostgreSQL xem `geom::geography` là một biểu thức khác kiểu.",
            "Cách khắc phục chuẩn Production (đã tạo sẵn trong bảng `gps_shipper` của mẫu `gis_logistics`):",
            "```sql\nCREATE INDEX idx_gps_geog ON gps_shipper USING gist ((geom::geography));\n```\nChú ý **cặp ngoặc kép `((geom::geography))`** — sau đó `EXPLAIN (ANALYZE, BUFFERS)` sẽ chuyển hẳn sang `Index Scan using idx_gps_geog`!"
          ],
          "syntax": "CREATE INDEX idx_gps_geom ON gps_shipper USING gist (geom);\nCREATE INDEX idx_gps_geog ON gps_shipper USING gist ((geom::geography));\nANALYZE gps_shipper;\nEXPLAIN (ANALYZE, BUFFERS)\nSELECT * FROM gps_shipper WHERE ST_DWithin(geom::geography, ST_SetSRID(ST_MakePoint(106.70, 10.775), 4326)::geography, 400);",
          "examples": [
            {
              "title": "So sánh EXPLAIN ANALYZE: ST_DWithin (ăn index GiST!) vs ST_Distance (Seq Scan!)",
              "desc": "Chạy để xem Visual Plan hiện Index Scan trên idx_gps_geog.",
              "sql": "EXPLAIN (ANALYZE, BUFFERS)\nSELECT ping_id, shipper_id, geom\nFROM gps_shipper\nWHERE ST_DWithin(\n  geom::geography,\n  ST_SetSRID(ST_MakePoint(106.7009, 10.7769), 4326)::geography,\n  400\n);"
            }
          ],
          "pitfalls": [
            "Quên chạy `ANALYZE tbl;` sau khi bulk load hàng chục nghìn điểm GPS -> planner ước lượng sai số dòng nên bỏ qua GiST index!"
          ],
          "practice": {
            "title": "Đếm số điểm GPS trong bán kính 500m quanh Hub Quận 1 (ăn index GiST)",
            "prompt": "Dùng `ST_DWithin` với `::geography` đếm số `ping_id` (`so_ping`) và số `shipper_id` khác nhau (`so_shipper`) của `gps_shipper` cách `Hub Quận 1` (`kho_hang.id = 1`) không quá 500m.",
            "hint": "JOIN kho_hang k ON k.id = 1 AND ST_DWithin(g.geom::geography, k.geom::geography, 500).",
            "sql": "SELECT COUNT(*) AS so_ping, COUNT(DISTINCT g.shipper_id) AS so_shipper\nFROM gps_shipper g\nJOIN kho_hang k ON k.id = 1\n  AND ST_DWithin(g.geom::geography, k.geom::geography, 500);"
          }
        },
        {
          "id": "gis-geojson-grid",
          "title": "GeoJSON ETL (jsonb_array_elements) & Gom lưới Heatmap (ST_SnapToGrid)",
          "lvl": "Data Engineer",
          "sample": "gis_logistics",
          "when": "Nhận payload API/file dạng GeoJSON `FeatureCollection` cần bung thành dòng lưu bảng PostGIS, hoặc gom 2.000 điểm GPS thành ô lưới đếm mật độ (Heatmap).",
          "explain": [
            "**Bung GeoJSON FeatureCollection bằng SQL thuần:** dùng `jsonb_array_elements(doc->'features')` kết hợp `ST_SetSRID(ST_GeomFromGeoJSON(feat->'geometry'), 4326)`. (Ngoài ra bạn có thể **kéo-thả thẳng file `.geojson`** vào cửa sổ SQLab để nhập tự động!)",
            "**Gom lưới mật độ nhanh:** `ST_SnapToGrid(geom, 0.005)` (lưới ~500m tại xích đạo) giúp gom hàng nghìn điểm GPS thành từng ô vuông đếm mật độ ngay trong SQL!"
          ],
          "syntax": "SELECT ST_SnapToGrid(geom, 0.008) AS o_luoi, COUNT(*) AS mat_do\nFROM gps_shipper GROUP BY 1 ORDER BY mat_do DESC;",
          "examples": [
            {
              "title": "Gom 2.000 điểm GPS thành ô lưới mật độ (xem trên Bản đồ)",
              "desc": "Dùng ST_Envelope(ST_Buffer(...)) hoặc ST_SnapToGrid đếm mật độ mỗi ô.",
              "sql": "SELECT ST_SnapToGrid(geom, 0.01) AS tam_o,\n  COUNT(*) AS so_ping,\n  COUNT(DISTINCT shipper_id) AS so_shipper\nFROM gps_shipper\nGROUP BY 1\nORDER BY so_ping DESC\nLIMIT 30;"
            }
          ],
          "practice": {
            "title": "Xuất danh sách Hub thành 1 GeoJSON FeatureCollection duy nhất",
            "prompt": "Từ `kho_hang`, gom toàn bộ dòng thành 1 đối tượng `FeatureCollection` bằng `jsonb_build_object` + `jsonb_agg` + `ST_AsGeoJSON(geom)::jsonb`.",
            "hint": "jsonb_build_object('type','FeatureCollection','features', jsonb_agg(...)).",
            "sql": "SELECT jsonb_build_object(\n  'type', 'FeatureCollection',\n  'features', jsonb_agg(\n    jsonb_build_object(\n      'type', 'Feature',\n      'geometry', ST_AsGeoJSON(geom)::jsonb,\n      'properties', jsonb_build_object('id', id, 'ten', ten, 'loai', loai)\n    )\n  )\n) AS geojson\nFROM kho_hang;"
          }
        }
      ]
    }
  ],
  "isV1": true
};
