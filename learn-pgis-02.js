'use strict';
/* Giáo trình PostGIS kiểu W3Schools — Phần 2 (Chương 7–12, 29 bài học) */
window.TEXTBOOK_TRACKS = window.TEXTBOOK_TRACKS || {};
window.TEXTBOOK_TRACKS['pgis_part2'] = [
  /* ======================================================================
   * CHƯƠNG 7 · Chất lượng dữ liệu, Validation & Topology (5 bài, Level 6)
   * ====================================================================== */
  {
    id: 'ch-gis-07',
    name: 'Chương 7 · Chất lượng dữ liệu, Validation & Topology',
    summary: 'Kiểm tra và sửa lỗi hình học (ST_IsValid, ST_MakeValid), nhận diện Empty/Simple/CW-CCW, phát hiện Overlaps/Gaps/Slivers/Dangles và xây QA Pipeline.',
    levelRef: 6,
    lessons: [
      {
        id: 'gis-isvalid',
        levelRef: 6,
        sample: 'gis_roadmap',
        title: 'ST_IsValid, ST_IsValidReason & ST_IsValidDetail',
        lvl: 'Trung cấp',
        intro: 'Chỉ một đa giác tự cắt (hình nơ bướm) cũng có thể làm sập cả job `ST_Intersection` hay `ST_Union` bằng lỗi `TopologyException`. Hãy luôn kiểm tra tính hợp lệ hình học trước khi phân tích.',
        syntax: `SELECT ST_IsValid(geom),\n  ST_IsValidReason(geom),\n  (ST_IsValidDetail(geom)).valid,\n  (ST_IsValidDetail(geom)).reason,\n  ST_AsText((ST_IsValidDetail(geom)).location)\nFROM wards;`,
        sections: [
          {
            heading: 'Bộ 3 hàm kiểm tra chuẩn OGC Simple Features',
            table: {
              headers: ['Hàm', 'Kiểu trả về', 'Công dụng'],
              rows: [
                ['`ST_IsValid(geom)`', '`boolean`', 'Kiểm tra nhanh `true`/`false` để lọc trong `WHERE` hoặc đếm lỗi QA'],
                ['`ST_IsValidReason(geom)`', '`text`', 'Giải thích lý do lỗi (vd: `Self-intersection[...]`) và tọa độ điểm lỗi'],
                ['`ST_IsValidDetail(geom)`', '`valid_detail`', 'Trả bản ghi gồm 3 trường: `valid`, `reason` và `location` (dạng `Point` để vẽ lên bản đồ!)']
              ]
            },
            bullets: [
              '**Lỗi hình học đơn lẻ (Geometry)**: tự cắt (`Self-intersection`), vòng không khép kín, lỗ hổng nằm ngoài vỏ.',
              '**Khác lỗi Topology**: hai phường hợp lệ riêng lẻ nhưng vẫn có thể đè lên nhau (`ST_Overlaps`).',
              'Cần đặt dấu ngoặc quanh cột composite `(d).reason` và `(d).location` khi tách trường từ `ST_IsValidDetail`.'
            ]
          },
          {
            heading: 'Ví dụ 1: Kiểm tra toàn bộ bảng wards',
            text: 'Trong bộ `gis_roadmap`, chỉ có `ward_id = 6` (`Vùng Lỗi Self-Intersect`) bị không hợp lệ; 5 phường còn lại đều sạch.',
            example: {
              title: 'Rà soát tính hợp lệ của 6 phường',
              desc: 'Phát hiện dòng lỗi kèm nguyên nhân để gửi lại đội biên tập bản đồ.',
              sql: `SELECT ward_id, ward_name,\n  ST_IsValid(geom) AS is_valid,\n  ST_IsValidReason(geom) AS reason\nFROM wards\nORDER BY ward_id ASC;`,
              output: {
                cols: ['ward_id', 'ward_name', 'is_valid', 'reason'],
                rows: [
                  [1, 'Phường Bến Nghé', 'true', 'Valid Geometry'],
                  [2, 'Phường Đa Kao', 'true', 'Valid Geometry'],
                  [3, 'Phường Võ Thị Sáu', 'true', 'Valid Geometry'],
                  [4, 'Phường Bình Thạnh Tây', 'true', 'Valid Geometry'],
                  [5, 'Phường Chợ Lớn Demo', 'true', 'Valid Geometry'],
                  [6, 'Vùng Lỗi Self-Intersect', 'false', 'Self-intersection[106.718 10.77]']
                ]
              }
            }
          },
          {
            heading: 'Ví dụ 2: Tách tọa độ điểm lỗi bằng ST_IsValidDetail',
            example: {
              title: 'Xuất location point để ghim lỗi lên QGIS / WebGIS',
              sql: `SELECT ward_id, ward_name,\n  (d).valid AS is_valid,\n  (d).reason AS reason,\n  ST_AsText((d).location) AS loc_wkt,\n  (d).location AS err_point\nFROM wards,\n  LATERAL ST_IsValidDetail(geom) AS d\nWHERE NOT (d).valid;`,
              output: {
                cols: ['ward_id', 'ward_name', 'is_valid', 'reason', 'loc_wkt', 'err_point'],
                rows: [
                  [6, 'Vùng Lỗi Self-Intersect', 'false', 'Self-intersection', 'POINT(106.718 10.77)', 'SRID=4326;POINT(106.718 10.77)']
                ]
              }
            },
            note: {
              kind: 'tip',
              title: 'Dùng LATERAL để tránh gọi hàm 3 lần',
              text: 'Thay vì lặp `ST_IsValidDetail(geom)` ở từng cột, gắn `LATERAL ST_IsValidDetail(geom) AS d` giúp PostGIS chỉ phân tích đa giác đúng 1 lần mỗi dòng.'
            }
          }
        ],
        quiz: {
          prompt: 'Hàm nào trả về bản ghi gồm cả 3 trường `valid`, `reason` và `location` (dạng `Point`)?',
          code: 'SELECT (______ (geom)).location FROM wards WHERE ward_id = 6;',
          answer: 'ST_IsValidDetail',
          hint: 'Tên hàm kết thúc bằng chữ Detail.',
          explain: '`ST_IsValidDetail(geom)` trả về kiểu composite `(valid, reason, location)` rất tiện để đánh dấu vị trí lỗi trên bản đồ.'
        },
        practice: {
          prompt: 'Liệt kê các phường không hợp lệ trong `wards` bằng `ST_IsValidDetail`, trả về `ward_id`, `ward_name`, `reason`, `loc_wkt` (`ST_AsText((d).location)`).',
          starter: "SELECT ward_id, ward_name,\n  (d).reason AS reason,\n  ST_AsText((d).location) AS loc_wkt\nFROM wards,\n  LATERAL ST_IsValidDetail(geom) AS d\n-- lọc các dòng lỗi\nORDER BY ward_id ASC;",
          hint: 'Thêm `WHERE NOT (d).valid`.',
          sql: `SELECT ward_id, ward_name,\n  (d).reason AS reason,\n  ST_AsText((d).location) AS loc_wkt\nFROM wards,\n  LATERAL ST_IsValidDetail(geom) AS d\nWHERE NOT (d).valid\nORDER BY ward_id ASC;`
        }
      },
      {
        id: 'gis-makevalid',
        levelRef: 6,
        sample: 'gis_roadmap',
        title: 'Sửa lỗi tự cắt với ST_MakeValid & ST_CollectionExtract',
        lvl: 'Trung cấp',
        intro: '`ST_MakeValid` tự động sửa đa giác lỗi (tự cắt, trùng cạnh) mà không làm mất đỉnh, nhưng thường trả về `GeometryCollection` nên cần lọc đúng loại hình học bằng `ST_CollectionExtract`.',
        syntax: `SELECT ST_Multi(\n  ST_CollectionExtract(ST_MakeValid(geom), 3)\n) AS clean_multipoly\nFROM wards\nWHERE NOT ST_IsValid(geom);`,
        sections: [
          {
            heading: 'Tham số chiều của ST_CollectionExtract',
            table: {
              headers: ['Mã `type`', 'Loại giữ lại', 'Khi nào dùng'],
              rows: [
                ['`1`', 'Point / MultiPoint', 'Bảng đích lưu điểm'],
                ['`2`', 'LineString / MultiLineString', 'Bảng đích lưu đường'],
                ['`3`', 'Polygon / MultiPolygon', 'Phổ biến nhất khi sửa đa giác lỗi bằng `ST_MakeValid` hoặc `ST_Intersection`']
              ]
            },
            bullets: [
              '**Tại sao cần `ST_Multi(...)`?**: một hình nơ bướm sau khi sửa sẽ tách thành **2 tam giác (`MultiPolygon`)**; bọc `ST_Multi` đảm bảo mọi dòng khớp cột `geometry(MultiPolygon, 4326)`.',
              '**Ghi log trước/sau**: luôn so sánh `area_before` và `area_after` khi sửa dữ liệu đất đai/quy hoạch để không bị xén nhầm diện tích.'
            ]
          },
          {
            heading: 'Ví dụ 1: Sửa phường lỗi self-intersection (ward_id = 6)',
            example: {
              title: 'Sửa bằng ST_MakeValid + ST_CollectionExtract(…, 3)',
              desc: 'Kiểm tra trạng thái hợp lệ và kiểu hình học sau khi tách đúng chiều Polygon.',
              sql: `SELECT ward_id, ward_name,\n  ST_IsValid(geom) AS valid_before,\n  ST_IsValid(ST_MakeValid(geom)) AS valid_after,\n  ST_GeometryType(ST_MakeValid(geom)) AS raw_type,\n  ST_GeometryType(ST_Multi(ST_CollectionExtract(ST_MakeValid(geom), 3))) AS clean_type,\n  ST_NumGeometries(ST_CollectionExtract(ST_MakeValid(geom), 3)) AS num_parts\nFROM wards\nWHERE NOT ST_IsValid(geom);`,
              output: {
                cols: ['ward_id', 'ward_name', 'valid_before', 'valid_after', 'raw_type', 'clean_type', 'num_parts'],
                rows: [
                  [6, 'Vùng Lỗi Self-Intersect', 'false', 'true', 'ST_MultiPolygon', 'ST_MultiPolygon', 2]
                ]
              }
            }
          },
          {
            heading: 'Ví dụ 2: Sửa chuỗi WKT Polygon lỗi trong raw_poi_dirty',
            text: '`raw_poi_dirty` **không có cột `geometry`** — luôn bọc `ST_GeomFromText(raw_wkt, src_srid)` trong `CASE WHEN` để tránh lỗi khi gặp `NULL` hoặc `EMPTY`.',
            example: {
              title: 'Sửa an toàn dòng raw_id = 7 (Polygon tự cắt)',
              sql: `WITH parsed AS (\n  SELECT raw_id, poi_name,\n    CASE\n      WHEN raw_wkt LIKE 'POLYGON(%' AND src_srid IS NOT NULL\n      THEN ST_GeomFromText(raw_wkt, src_srid)\n    END AS g\n  FROM raw_poi_dirty\n)\nSELECT raw_id, poi_name,\n  ST_IsValid(g) AS valid_before,\n  ST_IsValid(ST_MakeValid(g)) AS valid_after,\n  ST_GeometryType(ST_Multi(ST_CollectionExtract(ST_MakeValid(g), 3))) AS clean_type\nFROM parsed\nWHERE g IS NOT NULL;`,
              output: {
                cols: ['raw_id', 'poi_name', 'valid_before', 'valid_after', 'clean_type'],
                rows: [
                  [7, 'Polygon Tự Cắt', 'false', 'true', 'ST_MultiPolygon']
                ]
              }
            },
            note: {
              kind: 'warn',
              title: 'Hạn chế dùng mẹo cũ ST_Buffer(geom, 0)',
              text: 'Mẹo cũ `ST_Buffer(geom, 0)` có thể **làm biến mất** một số cạnh hoặc xóa hẳn một mảnh của đa giác tự cắt. Hãy ưu tiên `ST_MakeValid` (PostGIS 3.2+ hỗ trợ thêm `method=structure`).'
            }
          }
        ],
        quiz: {
          prompt: 'Trong `ST_CollectionExtract(geom, type)`, mã số nào dùng để chỉ giữ lại **Polygon / MultiPolygon**?',
          code: 'SELECT ST_Multi(ST_CollectionExtract(ST_MakeValid(geom), ___)) FROM wards;',
          answer: '3',
          hint: '1 = Point, 2 = LineString, ... = Polygon.',
          explain: 'Truyền `3` sẽ loại bỏ mọi `Point` hoặc `LineString` vụn phát sinh sau `ST_MakeValid` hay `ST_Intersection`.'
        },
        practice: {
          prompt: 'Tìm các phường lỗi trong `wards`, sửa bằng `ST_Multi(ST_CollectionExtract(ST_MakeValid(geom), 3))` và trả về `ward_id`, `raw_valid`, `fixed_valid`, `fixed_type`.',
          starter: "SELECT ward_id,\n  ST_IsValid(geom) AS raw_valid,\n  -- gọi ST_MakeValid + ST_CollectionExtract(..., 3)\nFROM wards\nWHERE NOT ST_IsValid(geom);",
          hint: 'Bọc `ST_Multi(ST_CollectionExtract(ST_MakeValid(geom), 3))` để lấy kiểu `ST_MultiPolygon`.',
          sql: `SELECT ward_id,\n  ST_IsValid(geom) AS raw_valid,\n  ST_IsValid(ST_Multi(ST_CollectionExtract(ST_MakeValid(geom), 3))) AS fixed_valid,\n  ST_GeometryType(ST_Multi(ST_CollectionExtract(ST_MakeValid(geom), 3))) AS fixed_type\nFROM wards\nWHERE NOT ST_IsValid(geom);`
        }
      },
      {
        id: 'gis-simple-empty',
        levelRef: 6,
        sample: 'gis_roadmap',
        title: 'ST_IsSimple, ST_IsEmpty, ST_IsClosed, ST_IsRing & CW/CCW',
        lvl: 'Cơ bản',
        intro: 'Ngoài `ST_IsValid` cho đa giác, kỹ sư GIS còn cần phân biệt **`NULL` vs `EMPTY`**, kiểm tra đường tự cắt (`ST_IsSimple`), đường khép kín (`ST_IsClosed`, `ST_IsRing`) và chiều vòng đỉnh `CW/CCW`.',
        syntax: `SELECT ST_IsEmpty(geom), ST_IsSimple(geom),\n  ST_IsClosed(geom), ST_IsRing(geom),\n  ST_IsPolygonCW(geom), ST_IsPolygonCCW(geom)\nFROM bang_gis;`,
        sections: [
          {
            heading: 'Ý nghĩa từng hàm chẩn đoán hình học',
            table: {
              headers: ['Hàm', 'Áp dụng chính', 'Trả về `true` khi'],
              rows: [
                ['`ST_IsEmpty(g)`', 'Mọi loại', 'Tồn tại object nhưng **0 tọa độ** (vd `POINT EMPTY`) — khác hoàn toàn `NULL`!'],
                ['`ST_IsSimple(g)`', 'Point, Line', 'Đường không tự cắt chính nó (chỉ được chạm nhau tại 2 đầu mút)'],
                ['`ST_IsClosed(g)`', 'LineString', 'Điểm đầu trùng điểm cuối (`ST_StartPoint = ST_EndPoint`)'],
                ['`ST_IsRing(g)`', 'LineString', 'Vừa **khép kín** (`ST_IsClosed`) vừa **đơn giản** (`ST_IsSimple`)'],
                ['`ST_IsPolygonCW` / `CCW`', 'Polygon', 'Kiểm tra chiều vẽ vòng ngoài theo/ngược kim đồng hồ (RFC 7946 GeoJSON chuẩn CCW)']
              ]
            }
          },
          {
            heading: 'Ví dụ 1: Phân biệt NULL vs POINT EMPTY trên facilities',
            example: {
              title: 'Kiểm tra dòng 12 (NULL) và 13 (EMPTY)',
              sql: `SELECT fac_id, fac_name,\n  geom IS NULL AS is_null,\n  ST_IsEmpty(geom) AS is_empty,\n  CASE\n    WHEN geom IS NULL THEN 'NULL_GEOM'\n    WHEN ST_IsEmpty(geom) THEN 'EMPTY_GEOM'\n    ELSE 'VALID_POINT'\n  END AS status\nFROM facilities\nWHERE fac_id IN (1, 12, 13)\nORDER BY fac_id ASC;`,
              output: {
                cols: ['fac_id', 'fac_name', 'is_null', 'is_empty', 'status'],
                rows: [
                  [1, 'BV Nhi Đồng 2', 'false', 'false', 'VALID_POINT'],
                  [12, 'Điểm Chưa Có GPS', 'true', null, 'NULL_GEOM'],
                  [13, 'Điểm Rỗng Demo', 'false', 'true', 'EMPTY_GEOM']
                ]
              }
            },
            note: {
              kind: 'info',
              title: 'Cạm bẫy NOT ST_IsEmpty(geom)',
              text: 'Khi `geom` là `NULL`, hàm `ST_IsEmpty(NULL)` trả về `NULL` (không phải `false`). Vì thế khi lọc sạch luôn viết cả 2 vế: `geom IS NOT NULL AND NOT ST_IsEmpty(geom)`.'
            }
          },
          {
            heading: 'Ví dụ 2: Kiểm tra Simple, Closed, Ring & chiều CW/CCW',
            example: {
              title: 'So sánh 3 mẫu LineString và chiều đỉnh wards',
              sql: `WITH sample_lines(lbl, g) AS (\n  VALUES\n    ('open_line', ST_GeomFromText('LINESTRING(0 0, 1 1, 2 0)', 4326)),\n    ('clean_ring', ST_GeomFromText('LINESTRING(0 0, 1 0, 1 1, 0 1, 0 0)', 4326)),\n    ('fig_eight', ST_GeomFromText('LINESTRING(0 0, 2 2, 2 0, 0 2, 0 0)', 4326))\n)\nSELECT lbl,\n  ST_IsSimple(g) AS is_simple,\n  ST_IsClosed(g) AS is_closed,\n  ST_IsRing(g) AS is_ring\nFROM sample_lines;`,
              output: {
                cols: ['lbl', 'is_simple', 'is_closed', 'is_ring'],
                rows: [
                  ['open_line', 'true', 'false', 'false'],
                  ['clean_ring', 'true', 'true', 'true'],
                  ['fig_eight', 'false', 'true', 'false']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Hàm nào kiểm tra một `LineString` vừa **khép kín** (`ST_IsClosed`) vừa **không tự cắt** (`ST_IsSimple`)?',
          code: 'SELECT ______(geom) FROM roads WHERE road_id = 1;',
          answer: 'ST_IsRing',
          hint: 'Tiếng Anh nghĩa là "vòng tròn/khép kín đơn giản".',
          explain: '`ST_IsRing` trả về `true` chỉ khi đường đồng thời đóng kín và đơn giản (đủ chuẩn để biến thành biên ngoài `Polygon`).'
        },
        practice: {
          prompt: 'Phân loại toàn bộ bảng `facilities` thành `NULL_GEOM`, `EMPTY_GEOM` hoặc `VALID_POINT`, đếm số lượng từng nhóm (`status`, `cnt`) sắp xếp `status ASC`.',
          starter: "SELECT\n  CASE\n    WHEN geom IS NULL THEN 'NULL_GEOM'\n    WHEN ST_IsEmpty(geom) THEN 'EMPTY_GEOM'\n    ELSE 'VALID_POINT'\n  END AS status,\n  COUNT(*)::int AS cnt\nFROM facilities\n-- nhóm và sắp xếp\n;",
          hint: 'Dùng `GROUP BY 1 ORDER BY status ASC`.',
          sql: `SELECT\n  CASE\n    WHEN geom IS NULL THEN 'NULL_GEOM'\n    WHEN ST_IsEmpty(geom) THEN 'EMPTY_GEOM'\n    ELSE 'VALID_POINT'\n  END AS status,\n  COUNT(*)::int AS cnt\nFROM facilities\nGROUP BY 1\nORDER BY status ASC;`
        }
      },
      {
        id: 'gis-topo-errors',
        levelRef: 6,
        sample: 'gis_roadmap',
        title: 'Phát hiện Overlaps, Gaps, Slivers & Dangles trên wards/roads',
        lvl: 'Nâng cao',
        intro: 'Từng đa giác có thể `ST_IsValid = true` nhưng cả lớp bản đồ vẫn sai nghiệp vụ: hai phường chồng lấn nhau, khe hở chưa có chủ quyền, mảnh vụn dẹt hay hẻm cụt lơ lửng.',
        syntax: `-- Chồng lấn giữa 2 phường khác nhau (tránh lặp A-B / B-A):\nSELECT a.ward_id, b.ward_id\nFROM wards a\nJOIN wards b ON a.ward_id < b.ward_id\nWHERE ST_IsValid(a.geom) AND ST_IsValid(b.geom)\n  AND ST_Overlaps(a.geom, b.geom);`,
        sections: [
          {
            heading: '4 lỗi Topology kinh điển kiểm bằng Vector SQL',
            table: {
              headers: ['Lỗi', 'Dấu hiệu nhận biết', 'Cách bắt bằng PostGIS SQL'],
              rows: [
                ['**Overlap** (chồng lấn)', '2 phường đè diện tích lên nhau', '`ST_Overlaps(a.geom, b.geom)` với `a.ward_id < b.ward_id`'],
                ['**Gap** (khe hở)', '2 phường không chạm nhưng quá gần', '`ST_Disjoint` + `ST_DWithin(a.geom::geography, b.geom::geography, 500)`'],
                ['**Sliver** (mảnh dẹt)', 'Dải vụn rất dài và hẹp sau overlay', 'Polsby-Popper: `4 * pi() * Area / NULLIF(Perimeter^2, 0)` gần 0'],
                ['**Dangle** (đầu cụt)', 'Đầu mút tuyến đường không nối tuyến nào', 'Tách `ST_StartPoint` / `ST_EndPoint`, kiểm `NOT EXISTS` tuyến khác chạm vào']
              ]
            },
            note: {
              kind: 'info',
              title: 'Lưu ý về postgis_topology',
              text: 'Extension `postgis_topology` (`node`/`edge`/`face`/`ValidateTopology`) chỉ cài sẵn trên PostgreSQL Server/Docker — không có trong WASM. Thực tế đa số QA job vẫn chạy nhanh bằng Vector SQL như bên dưới.'
            }
          },
          {
            heading: 'Ví dụ 1: Phát hiện Overlap & Gap giữa các phường hợp lệ',
            text: 'Trong `gis_roadmap`, `Võ Thị Sáu (3)` chồng lấn lên cả `Bến Nghé (1)` và `Đa Kao (2)`; còn `Đa Kao (2)` cách `Bình Thạnh Tây (4)` một khe hở ~219m.',
            example: {
              title: 'Liệt kê các cặp phường bị chồng lấn (Overlap)',
              sql: `SELECT a.ward_id AS id_a, a.ward_name AS ward_a,\n  b.ward_id AS id_b, b.ward_name AS ward_b,\n  ROUND(ST_Area(ST_Intersection(a.geom, b.geom)::geography)::numeric, 0) AS overlap_m2\nFROM wards a\nJOIN wards b ON a.ward_id < b.ward_id\nWHERE ST_IsValid(a.geom) AND ST_IsValid(b.geom)\n  AND ST_Overlaps(a.geom, b.geom)\nORDER BY overlap_m2 DESC;`
            }
          },
          {
            heading: 'Ví dụ 2: Kiểm tra chỉ số mảnh dẹt (Sliver) & tuyến cụt (Dangle)',
            example: {
              title: 'Chấm điểm độ tròn Polsby-Popper cho wards hợp lệ',
              desc: 'Hình tròn đạt `1.0`, hình vuông đạt `~0.785`; dưới `0.1` thường là **sliver** sinh ra sau khi cắt lớp.',
              sql: `SELECT ward_id, ward_name,\n  ROUND(\n    ((4 * pi() * ST_Area(geom::geography))\n      / NULLIF(POWER(ST_Perimeter(geom::geography), 2), 0))::numeric,\n    3\n  ) AS compactness\nFROM wards\nWHERE ST_IsValid(geom)\nORDER BY compactness ASC;`
            }
          }
        ],
        quiz: {
          prompt: 'Khi tự nối bảng `wards a JOIN wards b` để tìm lỗi chồng lấn, điều kiện nào tránh lặp cặp `(1, 3)` và `(3, 1)`?',
          code: 'FROM wards a JOIN wards b ON ______ WHERE ST_Overlaps(a.geom, b.geom);',
          answer: 'a.ward_id < b.ward_id',
          hint: 'Dùng phép so sánh nhỏ hơn giữa 2 khóa chính.',
          explain: '`a.ward_id < b.ward_id` vừa loại bỏ tự ghép `(1, 1)` vừa cắt đôi số cặp trùng lặp đảo chiều.'
        },
        practice: {
          prompt: 'Tìm các cặp phường hợp lệ có khe hở (**Gap**) gần nhau trong vòng `500` mét nhưng `ST_Disjoint`, trả về `id_a`, `id_b`, `gap_m` (làm tròn 1 chữ số thập phân).',
          starter: "SELECT a.ward_id AS id_a, b.ward_id AS id_b,\n  ROUND(ST_Distance(a.geom::geography, b.geom::geography)::numeric, 1) AS gap_m\nFROM wards a\nJOIN wards b ON a.ward_id < b.ward_id\nWHERE ST_IsValid(a.geom) AND ST_IsValid(b.geom)\n  -- lọc ST_Disjoint và ST_DWithin(..., 500)\nORDER BY gap_m ASC;",
          hint: 'Thêm `AND ST_Disjoint(a.geom, b.geom) AND ST_DWithin(a.geom::geography, b.geom::geography, 500)`.',
          sql: `SELECT a.ward_id AS id_a, b.ward_id AS id_b,\n  ROUND(ST_Distance(a.geom::geography, b.geom::geography)::numeric, 1) AS gap_m\nFROM wards a\nJOIN wards b ON a.ward_id < b.ward_id\nWHERE ST_IsValid(a.geom) AND ST_IsValid(b.geom)\n  AND ST_Disjoint(a.geom, b.geom)\n  AND ST_DWithin(a.geom::geography, b.geom::geography, 500)\nORDER BY gap_m ASC;`
        }
      },
      {
        id: 'gis-qa-pipeline',
        levelRef: 6,
        sample: 'gis_roadmap',
        title: 'Phát hiện đảo Lat/Lon, trùng lặp gần, CHECK & QA Log',
        lvl: 'Trung cấp',
        intro: 'Dữ liệu thực tế luôn có 3 lỗi âm thầm: đảo trục `(lat, lon)`, điểm trùng tọa độ hoặc cách vài mét, và dữ liệu rác lọt qua bảng không có ràng buộc `CHECK`.',
        syntax: `-- Ràng buộc bảo vệ tầng CORE:\nALTER TABLE core_wards ADD CONSTRAINT chk_valid CHECK (ST_IsValid(geom));\nALTER TABLE core_wards ADD CONSTRAINT chk_srid  CHECK (ST_SRID(geom) = 4326);\nALTER TABLE core_wards ADD CONSTRAINT chk_empty CHECK (NOT ST_IsEmpty(geom));`,
        sections: [
          {
            heading: 'Bẫy short-circuit khi parse raw_poi_dirty',
            bullets: [
              '**`raw_poi_dirty` KHÔNG có cột `geometry`** — chỉ có `raw_wkt TEXT` và `src_srid INT`.',
              'PostgreSQL **không bảo đảm thứ tự thực thi** giữa các điều kiện nối bằng `AND`. Nếu viết `raw_wkt LIKE \'POINT(%\' AND ST_X(ST_GeomFromText(raw_wkt, src_srid)) ...`, planner có thể parse trước dòng `NULL`/`POLYGON` và làm crash câu SQL!',
              'Luôn bọc **`ST_GeomFromText(raw_wkt, src_srid)` bên trong `CASE WHEN ... THEN ... END`** để đảm bảo nhánh an toàn chạy trước.',
              'Tại Việt Nam (`lon ≈ 102..110`, `lat ≈ 8..24`), dấu hiệu đảo trục là `ST_X BETWEEN 8 AND 24 AND ST_Y BETWEEN 102 AND 110` → sửa bằng `ST_FlipCoordinates(g)`.'
            ]
          },
          {
            heading: 'Ví dụ 1: Bắt lỗi đảo Lat/Lon an toàn bằng CASE WHEN',
            example: {
              title: 'Rà soát toàn bộ raw_poi_dirty tìm điểm đảo trục',
              sql: `SELECT raw_id, poi_name, raw_wkt, src_srid,\n  CASE\n    WHEN raw_wkt IS NULL THEN 'NULL_WKT'\n    WHEN raw_wkt = 'POINT EMPTY' THEN 'EMPTY_GEOM'\n    WHEN raw_wkt NOT LIKE 'POINT(%' THEN 'NON_POINT'\n    WHEN src_srid IS NULL THEN 'MISSING_SRID'\n    WHEN ST_X(ST_GeomFromText(raw_wkt, src_srid)) BETWEEN 8 AND 24\n     AND ST_Y(ST_GeomFromText(raw_wkt, src_srid)) BETWEEN 102 AND 110 THEN 'SWAPPED_LATLON'\n    ELSE 'OK'\n  END AS qa_flag\nFROM raw_poi_dirty\nORDER BY raw_id ASC;`,
              output: {
                cols: ['raw_id', 'poi_name', 'raw_wkt', 'src_srid', 'qa_flag'],
                rows: [
                  [1, '  Quán Cà Phê Q1 ', 'POINT(106.7005 10.7755)', 4326, 'OK'],
                  [2, 'Quán Cà Phê Q1', 'POINT(106.7005 10.7755)', 4326, 'OK'],
                  [3, 'Điểm Đảo LatLon Lỗi', 'POINT(10.7769 106.7009)', 4326, 'SWAPPED_LATLON'],
                  [4, 'Điểm Thiếu SRID', 'POINT(106.6970 10.7810)', null, 'MISSING_SRID'],
                  [5, 'Điểm NULL WKT', null, 4326, 'NULL_WKT'],
                  [6, 'Điểm Empty Demo', 'POINT EMPTY', 4326, 'EMPTY_GEOM'],
                  [7, 'Polygon Tự Cắt', 'POLYGON((106.70 10.77, 106.71 10.78, 106.70 10.78, 106.71 10.77, 106.70 10.77))', 4326, 'NON_POINT'],
                  [8, 'Nhà Sách Nguyễn Huệ', 'POINT(106.7022 10.7740)', 4326, 'OK']
                ]
              }
            }
          },
          {
            heading: 'Ví dụ 2: Phát hiện điểm trùng gần & ghi bảng QA Log',
            example: {
              title: 'Bắt cặp trùng facilities trong 5m và ghi ph_qa_log',
              desc: 'Trong `gis_roadmap`, `fac_id = 2` và `fac_id = 14` trùng khít tọa độ Bệnh viện Nhân Dân Gia Định.',
              sql: `CREATE TEMP TABLE ph_qa_log (\n  rule_name TEXT NOT NULL,\n  bad_cnt INT NOT NULL,\n  checked_at TIMESTAMPTZ DEFAULT now()\n);\n\nINSERT INTO ph_qa_log (rule_name, bad_cnt)\nSELECT 'near_dup_fac_5m', COUNT(*)::int\nFROM facilities a\nJOIN facilities b ON a.fac_id < b.fac_id\nWHERE a.geom IS NOT NULL AND NOT ST_IsEmpty(a.geom)\n  AND b.geom IS NOT NULL AND NOT ST_IsEmpty(b.geom)\n  AND ST_DWithin(a.geom::geography, b.geom::geography, 5);\n\nSELECT rule_name, bad_cnt FROM ph_qa_log;`,
              output: {
                cols: ['rule_name', 'bad_cnt'],
                rows: [
                  ['near_dup_fac_5m', 1]
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Hàm PostGIS nào dùng để hoán đổi trục `X` và `Y` khi phát hiện điểm bị đảo `(Lat, Lon)`?',
          code: 'SELECT ______(ST_GeomFromText(\'POINT(10.7769 106.7009)\', 4326));',
          answer: 'ST_FlipCoordinates',
          hint: 'Tên hàm nghĩa là "lật tọa độ".',
          explain: '`ST_FlipCoordinates(geom)` đổi chỗ trực tiếp `(Y, X)` thành `(X, Y)` mà không cần parse lại chuỗi WKT.'
        },
        practice: {
          prompt: 'Tìm các cặp `facilities` trùng lặp gần trong bán kính `10` mét (`a.fac_id < b.fac_id`, bỏ qua `NULL`/`EMPTY`), trả về `id_a`, `name_a`, `id_b`, `name_b`, `dist_m`.',
          starter: "SELECT a.fac_id AS id_a, a.fac_name AS name_a,\n  b.fac_id AS id_b, b.fac_name AS name_b,\n  ROUND(ST_Distance(a.geom::geography, b.geom::geography)::numeric, 1) AS dist_m\nFROM facilities a\nJOIN facilities b ON a.fac_id < b.fac_id\nWHERE a.geom IS NOT NULL AND NOT ST_IsEmpty(a.geom)\n  AND b.geom IS NOT NULL AND NOT ST_IsEmpty(b.geom)\n  -- lọc ST_DWithin 10m\nORDER BY dist_m ASC, id_a ASC;",
          hint: 'Thêm `AND ST_DWithin(a.geom::geography, b.geom::geography, 10)`.',
          sql: `SELECT a.fac_id AS id_a, a.fac_name AS name_a,\n  b.fac_id AS id_b, b.fac_name AS name_b,\n  ROUND(ST_Distance(a.geom::geography, b.geom::geography)::numeric, 1) AS dist_m\nFROM facilities a\nJOIN facilities b ON a.fac_id < b.fac_id\nWHERE a.geom IS NOT NULL AND NOT ST_IsEmpty(a.geom)\n  AND b.geom IS NOT NULL AND NOT ST_IsEmpty(b.geom)\n  AND ST_DWithin(a.geom::geography, b.geom::geography, 10)\nORDER BY dist_m ASC, id_a ASC;`
        }
      }
    ]
  },

  /* ======================================================================
   * CHƯƠNG 8 · Spatial Indexing & Tối ưu hóa (5 bài, Level 7)
   * ====================================================================== */
  {
    id: 'ch-gis-08',
    name: 'Chương 8 · Spatial Indexing & Tối ưu hóa',
    summary: 'Cơ chế GiST/SP-GiST/BRIN, Expression & Partial GiST Index, đọc EXPLAIN (ANALYZE, BUFFERS), tối ưu ST_DWithin/KNN <-> và ST_Subdivide.',
    levelRef: 7,
    lessons: [
      {
        id: 'gis-gist',
        levelRef: 7,
        sample: 'gis_roadmap',
        title: 'Cơ chế R-Tree GiST Index, SP-GiST & BRIN',
        lvl: 'Trung cấp',
        intro: 'Index **B-Tree** chỉ sắp xếp được dữ liệu 1 chiều (số, chữ, ngày). Với bản đồ 2D, PostGIS dùng cây hộp bao phân cấp **GiST (R-Tree)** để bỏ qua 99% block đĩa không liên quan.',
        syntax: `CREATE INDEX idx_dp_geom ON delivery_pings USING gist (geom);\nCREATE INDEX idx_dp_spg  ON delivery_pings USING spgist (geom);\nCREATE INDEX idx_dp_time ON delivery_pings USING brin (recorded_at);\nANALYZE delivery_pings;`,
        sections: [
          {
            heading: 'Chọn đúng loại Index cho dữ liệu không gian',
            table: {
              headers: ['Loại Index', 'Cấu trúc & phù hợp', 'Hỗ trợ chính'],
              rows: [
                ['`GiST`', 'Cây R-Tree hộp bao phân cấp — đa năng số 1 cho Point, Line, Polygon & `geography`', '`&&`, `ST_Intersects`, `ST_DWithin`, KNN `<->`'],
                ['`SP-GiST`', 'Quad-Tree / KD-Tree không chồng lấn — rất nhanh cho điểm phân tán diện rộng', 'Lọc `&&`, `ST_DWithin` trên dữ liệu thuần `Point`'],
                ['`BRIN`', 'Lưu min/max theo dải block (nhỏ hơn B-Tree ~1000×) — hợp cột `recorded_at` tăng tuần tự', 'Cắt phạm vi thời gian trên bảng IoT/GPS hàng tỷ dòng'],
                ['`B-Tree`', '1 chiều — **không** tăng tốc được `&&` hay `ST_Intersects`!', 'Dùng cho khóa chính, `category`, `shipper_id`']
              ]
            }
          },
          {
            heading: 'Ví dụ 1: Kiểm kê Spatial Index hiện có trong gis_roadmap',
            text: 'Chạy ngay để thấy `wards`, `roads`, `facilities`, `flood_zones` đều đã có GiST, riêng **`delivery_pings` (3.000 dòng)** chưa có Spatial Index nào!',
            example: {
              title: 'Liệt kê các bảng hình học kèm trạng thái GiST Index',
              sql: `SELECT g.f_table_name AS tbl, g.type, g.srid,\n  EXISTS (\n    SELECT 1 FROM pg_indexes i\n    WHERE i.schemaname = 'public'\n      AND i.tablename = g.f_table_name\n      AND i.indexdef ~* 'USING (gist|spgist)'\n  ) AS has_spatial_idx\nFROM geometry_columns g\nWHERE g.f_table_schema = 'public'\nORDER BY tbl ASC;`,
              output: {
                cols: ['tbl', 'type', 'srid', 'has_spatial_idx'],
                rows: [
                  ['delivery_pings', 'POINT', 4326, 'false'],
                  ['facilities', 'POINT', 4326, 'true'],
                  ['flood_zones', 'POLYGON', 4326, 'true'],
                  ['roads', 'LINESTRING', 4326, 'true'],
                  ['wards', 'POLYGON', 4326, 'true']
                ]
              }
            }
          },
          {
            heading: 'Ví dụ 2: Tạo GiST Index trên bản sao delivery_pings',
            example: {
              title: 'Kiểm tra kế hoạch lọc hộp bao && sau khi tạo GiST',
              desc: 'Kết quả `EXPLAIN` thay đổi theo phiên bản PostgreSQL/RAM nên không đặt bảng output mẫu cố định.',
              sql: `CREATE TEMP TABLE bench_pings AS\nSELECT ping_id, shipper_id, geom FROM delivery_pings;\n\nCREATE INDEX idx_bp_gist ON bench_pings USING gist (geom);\nANALYZE bench_pings;\n\nEXPLAIN\nSELECT ping_id FROM bench_pings\nWHERE geom && ST_MakeEnvelope(106.690, 10.770, 106.698, 10.778, 4326);`
            },
            note: {
              kind: 'tip',
              title: 'Luôn chạy ANALYZE sau khi tạo bảng/nạp dữ liệu lớn',
              text: 'Không có thống kê phân bố (`ANALYZE`), planner có thể tưởng bảng chỉ vài chục dòng và chọn nhầm `Seq Scan` dù GiST Index đã tồn tại.'
            }
          }
        ],
        quiz: {
          prompt: 'Điền tên phương thức index đa năng mặc định cho cột `geometry` trong PostGIS:',
          code: 'CREATE INDEX idx_pings_geom ON delivery_pings USING ____ (geom);',
          answer: ['gist', 'GiST'],
          hint: 'Generalized Search Tree (4 chữ cái).',
          explain: '`USING gist` là tiêu chuẩn mặc định cho `Point`, `LineString`, `Polygon` và `geography`, hỗ trợ đầy đủ `&&`, `ST_Intersects`, `ST_DWithin` và KNN `<->`.'
        },
        practice: {
          prompt: 'Truy vấn `geometry_columns` (`f_table_schema = \'public\'`) kết hợp `NOT EXISTS` trên `pg_indexes` để tìm các lớp chưa có GiST/SP-GiST Index, trả về `table_name`, `geom_col`, `srid`.',
          starter: "SELECT g.f_table_name AS table_name,\n  g.f_geometry_column AS geom_col, g.srid\nFROM geometry_columns g\nWHERE g.f_table_schema = 'public'\n  -- bổ sung NOT EXISTS kiểm pg_indexes\nORDER BY table_name ASC;",
          hint: 'Kiểm tra `i.schemaname = \'public\' AND i.tablename = g.f_table_name AND i.indexdef ~* \'USING (gist|spgist)\'`.',
          sql: `SELECT g.f_table_name AS table_name,\n  g.f_geometry_column AS geom_col, g.srid\nFROM geometry_columns g\nWHERE g.f_table_schema = 'public'\n  AND NOT EXISTS (\n    SELECT 1 FROM pg_indexes i\n    WHERE i.schemaname = 'public'\n      AND i.tablename = g.f_table_name\n      AND i.indexdef ~* 'USING (gist|spgist)'\n  )\nORDER BY table_name ASC;`
        }
      },
      {
        id: 'gis-expr-partial-idx',
        levelRef: 7,
        sample: 'gis_roadmap',
        title: 'Expression GiST ((geom::geography)) & Partial GiST Index',
        lvl: 'Nâng cao',
        intro: 'Khi truy vấn cast `ST_DWithin(geom::geography, ..., 300)`, index GiST tạo trên `(geom)` trần sẽ bị **bỏ qua hoàn toàn**. Bạn phải đánh đúng Expression Index `((geom::geography))`!',
        syntax: `-- Expression GiST (chú ý 2 cặp ngoặc tròn!):\nCREATE INDEX idx_dp_geog ON delivery_pings USING gist ((geom::geography));\n\n-- Partial GiST (chỉ index tập con nóng):\nCREATE INDEX idx_dp_s1 ON delivery_pings USING gist (geom) WHERE shipper_id = 1;`,
        sections: [
          {
            heading: 'Vì sao phải khớp chính xác biểu thức trong Index?',
            bullets: [
              '**Expression Index**: PostgreSQL chỉ dùng index khi biểu thức bên trái trong `WHERE` khớp hệt biểu thức được index. Bọc **2 cặp ngoặc** `((geom::geography))` là cú pháp bắt buộc của SQL grammar.',
              '**Partial Index**: Nếu dashboard chỉ theo dõi `WHERE is_active = 1` hoặc `WHERE shipper_id = 1`, Partial GiST giúp index nhỏ hơn 10–20×, ghi nhanh hơn và nằm gọn trong RAM.',
              '**Lưu ý Production**: trên bảng live có trafic, hãy tạo index bằng `CREATE INDEX CONCURRENTLY` từ server/terminal (**không** chạy trong khối `BEGIN ... COMMIT`!).'
            ]
          },
          {
            heading: 'Ví dụ 1: Expression GiST Index cho bán kính mét',
            example: {
              title: 'Tạo ((geom::geography)) trên bản sao delivery_pings',
              desc: 'Không đặt output cố định vì kế hoạch `EXPLAIN` thay đổi theo engine và số liệu thống kê.',
              sql: `CREATE TEMP TABLE bench_geog AS\nSELECT ping_id, shipper_id, geom FROM delivery_pings;\n\nCREATE INDEX idx_bgeog ON bench_geog USING gist ((geom::geography));\nANALYZE bench_geog;\n\nEXPLAIN (ANALYZE, BUFFERS)\nSELECT ping_id FROM bench_geog\nWHERE ST_DWithin(\n  geom::geography,\n  ST_SetSRID(ST_MakePoint(106.7009, 10.7769), 4326)::geography,\n  300\n);`
            }
          },
          {
            heading: 'Ví dụ 2: Partial GiST Index riêng cho shipper_id = 1',
            example: {
              title: 'Thu gọn kích thước index xuống 1/20 cho 1 shipper',
              sql: `CREATE TEMP TABLE bench_ship AS\nSELECT ping_id, shipper_id, geom FROM delivery_pings;\n\nCREATE INDEX idx_bship_1 ON bench_ship USING gist (geom)\nWHERE shipper_id = 1;\nANALYZE bench_ship;\n\nEXPLAIN\nSELECT ping_id FROM bench_ship\nWHERE shipper_id = 1\n  AND ST_DWithin(geom, ST_SetSRID(ST_MakePoint(106.700, 10.777), 4326), 0.004);`
            },
            note: {
              kind: 'warn',
              title: 'Không lạm dụng quá nhiều Partial Index',
              text: 'Mỗi index tăng chi phí `INSERT/UPDATE`. Chỉ tách Partial GiST cho điều kiện lọc chiếm đa số query đọc (vd `status = \'PENDING\'` hoặc `is_active = 1`).'
            }
          }
        ],
        quiz: {
          prompt: 'Viết đúng biểu thức tạo Expression GiST Index cho cột `geom` cast sang `geography` (lưu ý ngoặc tròn):',
          code: 'CREATE INDEX idx_dp_geog ON delivery_pings USING gist ______;',
          answer: '((geom::geography))',
          hint: 'Cần hai cặp ngoặc tròn lồng nhau.',
          explain: 'Cặp ngoặc ngoài thuộc mệnh đề `USING gist (...)`, cặp ngoặc trong bọc biểu thức `geom::geography`.'
        },
        practice: {
          prompt: 'Tạo bảng tạm `dp_expr` từ `delivery_pings`, đánh Expression GiST `((geom::geography))`, chạy `ANALYZE` và kiểm tra `EXPLAIN` với `ST_DWithin` 300m quanh `(106.7009, 10.7769)`.',
          starter: "CREATE TEMP TABLE dp_expr AS\nSELECT ping_id, geom FROM delivery_pings;\n-- tạo Expression GiST Index và ANALYZE\n\nEXPLAIN\nSELECT ping_id FROM dp_expr\nWHERE ST_DWithin(\n  geom::geography,\n  ST_SetSRID(ST_MakePoint(106.7009, 10.7769), 4326)::geography,\n  300\n);",
          hint: 'Dùng `CREATE INDEX idx_dp_expr ON dp_expr USING gist ((geom::geography)); ANALYZE dp_expr;`.',
          sql: `CREATE TEMP TABLE dp_expr AS\nSELECT ping_id, geom FROM delivery_pings;\nCREATE INDEX idx_dp_expr ON dp_expr USING gist ((geom::geography));\nANALYZE dp_expr;\nEXPLAIN\nSELECT ping_id FROM dp_expr\nWHERE ST_DWithin(\n  geom::geography,\n  ST_SetSRID(ST_MakePoint(106.7009, 10.7769), 4326)::geography,\n  300\n);`
        }
      },
      {
        id: 'gis-explain-spatial',
        levelRef: 7,
        sample: 'gis_roadmap',
        title: 'Đọc EXPLAIN (ANALYZE, BUFFERS) cho truy vấn không gian',
        lvl: 'Trung cấp',
        intro: 'Đừng đoán hiệu năng bằng cảm giác. `EXPLAIN (ANALYZE, BUFFERS)` cho thấy chính xác truy vấn đang quét cả bảng (`Seq Scan`), đọc bao nhiêu page RAM/đĩa và loại bỏ thừa bao nhiêu dòng.',
        syntax: `EXPLAIN (ANALYZE, BUFFERS)\nSELECT ping_id FROM delivery_pings\nWHERE geom && ST_MakeEnvelope(106.690, 10.770, 106.698, 10.778, 4326);`,
        sections: [
          {
            heading: '5 dấu hiệu cần soi ngay trong Execution Plan',
            table: {
              headers: ['Node / chỉ số', 'Ý nghĩa', 'Khi nào là báo động đỏ?'],
              rows: [
                ['`Seq Scan`', 'Đọc tuần tự toàn bộ bảng từ đầu tới cuối', 'Xuất hiện trên bảng lớn dù lọc khung BBox/bán kính hẹp'],
                ['`Index Scan` / `Bitmap Index Scan`', 'Dùng cây GiST / SP-GiST cắt nhanh ứng viên', 'Tốt — lưu ý xem `Bitmap Heap Scan` có `Recheck` nặng không'],
                ['`Rows Removed by Filter`', 'Số dòng đọc lên rồi mới vứt bỏ', 'Gấp hàng chục–hàng trăm lần `actual rows` → thiếu index hoặc viết `ST_Distance <= r`'],
                ['`Buffers: shared hit / read`', 'Số block 8KB đọc từ cache (`hit`) hay đĩa (`read`)', '`read` cao đột biến = tốn I/O đĩa'],
                ['`Sort`', 'Phải sắp xếp toàn tập kết quả trước `LIMIT`', 'Thường gặp khi dùng `ORDER BY ST_Distance` thay vì KNN `<->`']
              ]
            }
          },
          {
            heading: 'Ví dụ 1: Chạy EXPLAIN trực tiếp trên delivery_pings (chưa có GiST)',
            example: {
              title: 'Quan sát Seq Scan và Rows Removed by Filter',
              desc: 'Thời gian chạy và số buffer phụ thuộc máy/runtime nên không đặt output cố định.',
              sql: `EXPLAIN (ANALYZE, BUFFERS)\nSELECT ping_id FROM delivery_pings\nWHERE geom && ST_MakeEnvelope(106.690, 10.770, 106.698, 10.778, 4326);`
            }
          },
          {
            heading: 'Ví dụ 2: Tự động quét JSON của EXPLAIN để bắt node xấu',
            example: {
              title: 'Phân tích EXPLAIN (FORMAT JSON) bằng jsonb_array_elements',
              sql: `WITH sample AS (\n  SELECT '[\n    {"Node Type":"Seq Scan","Relation Name":"delivery_pings","Actual Rows":18,"Rows Removed by Filter":2982},\n    {"Node Type":"Index Scan","Relation Name":"facilities","Actual Rows":4,"Rows Removed by Filter":0},\n    {"Node Type":"Seq Scan","Relation Name":"roads","Actual Rows":2,"Rows Removed by Filter":5}\n  ]'::jsonb AS doc\n)\nSELECT n->>'Node Type' AS node_type,\n  n->>'Relation Name' AS rel_name,\n  COALESCE((n->>'Rows Removed by Filter')::int, 0) AS removed_rows,\n  (n->>'Actual Rows')::int AS actual_rows\nFROM sample, jsonb_array_elements(doc) AS n\nWHERE n->>'Node Type' = 'Seq Scan'\n  AND COALESCE((n->>'Rows Removed by Filter')::int, 0) > 1000\nORDER BY removed_rows DESC;`,
              output: {
                cols: ['node_type', 'rel_name', 'removed_rows', 'actual_rows'],
                rows: [
                  ['Seq Scan', 'delivery_pings', 2982, 18]
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Tùy chọn nào thêm vào `EXPLAIN (ANALYZE, ______)` để xem số page 8KB đọc từ cache (`shared hit`) và đĩa (`shared read`)?',
          code: 'EXPLAIN (ANALYZE, ______) SELECT * FROM wards;',
          answer: 'BUFFERS',
          hint: 'Số nhiều của "bộ đệm".',
          explain: '`BUFFERS` là thước đo chính xác hơn thời gian chạy (mili-giây có thể nhiễu do CPU/cache nóng).'
        },
        practice: {
          prompt: 'Từ mảng JSON kế hoạch mẫu (trong `starter`), lọc các node có `Node Type = \'Seq Scan\'` và `Rows Removed by Filter > 1000`, trả về `node_type`, `rel_name`, `removed_rows`, `actual_rows`.',
          starter: `WITH sample AS (\n  SELECT '[\n    {"Node Type":"Seq Scan","Relation Name":"delivery_pings","Actual Rows":18,"Rows Removed by Filter":2982},\n    {"Node Type":"Index Scan","Relation Name":"facilities","Actual Rows":4,"Rows Removed by Filter":0},\n    {"Node Type":"Seq Scan","Relation Name":"roads","Actual Rows":2,"Rows Removed by Filter":5}\n  ]'::jsonb AS doc\n)\nSELECT n->>'Node Type' AS node_type,\n  n->>'Relation Name' AS rel_name\nFROM sample, jsonb_array_elements(doc) AS n\n;`,
          hint: 'Ép kiểu `COALESCE((n->>\'Rows Removed by Filter\')::int, 0) > 1000` và `ORDER BY removed_rows DESC`.',
          sql: `WITH sample AS (\n  SELECT '[\n    {"Node Type":"Seq Scan","Relation Name":"delivery_pings","Actual Rows":18,"Rows Removed by Filter":2982},\n    {"Node Type":"Index Scan","Relation Name":"facilities","Actual Rows":4,"Rows Removed by Filter":0},\n    {"Node Type":"Seq Scan","Relation Name":"roads","Actual Rows":2,"Rows Removed by Filter":5}\n  ]'::jsonb AS doc\n)\nSELECT n->>'Node Type' AS node_type,\n  n->>'Relation Name' AS rel_name,\n  COALESCE((n->>'Rows Removed by Filter')::int, 0) AS removed_rows,\n  (n->>'Actual Rows')::int AS actual_rows\nFROM sample, jsonb_array_elements(doc) AS n\nWHERE n->>'Node Type' = 'Seq Scan'\n  AND COALESCE((n->>'Rows Removed by Filter')::int, 0) > 1000\nORDER BY removed_rows DESC;`
        }
      },
      {
        id: 'gis-dwithin-opt',
        levelRef: 7,
        sample: 'gis_roadmap',
        title: 'Viết lại ST_Distance → ST_DWithin & ORDER BY → KNN <->',
        lvl: 'Trung cấp',
        intro: 'Hai quy tắc vàng tăng tốc truy vấn không gian 10–100× chỉ bằng đổi cú pháp: dùng **`ST_DWithin`** thay vì `ST_Distance <= r`, và dùng **KNN `<->`** trong `ORDER BY ... LIMIT K`.',
        syntax: `-- Chậm (Seq Scan):\nWHERE ST_Distance(geom, pt) <= 0.002\n\n-- Nhanh (ăn GiST Index):\nWHERE ST_DWithin(geom, pt, 0.002)\n\n-- Tìm Top-5 gần nhất không cần Sort:\nORDER BY geom <-> pt LIMIT 5;`,
        sections: [
          {
            heading: 'So sánh cách viết chậm vs SARGable ăn GiST Index',
            table: {
              headers: ['Mục đích', 'Cách viết chậm (Anti-pattern)', 'Cách viết chuẩn PostGIS'],
              rows: [
                ['Lọc trong bán kính `r`', '`WHERE ST_Distance(a, b) <= r`', '`WHERE ST_DWithin(a, b, r)` (tự chèn prefilter `&&`)'],
                ['Top-K gần nhất', '`ORDER BY ST_Distance(a, b) LIMIT 5`', '`ORDER BY a <-> b LIMIT 5` (đọc thẳng cây GiST)'],
                ['Đo mét WGS84', '`ST_DWithin(geom, pt, 500)` (sai đơn vị độ!)', '`ST_DWithin(geom::geography, pt::geography, 500)` kèm Expression Index'],
                ['Box distance nhanh', 'Dùng cho Polygon rất lớn', 'Toán tử `<#>` đo khoảng cách giữa 2 bounding box']
              ]
            }
          },
          {
            heading: 'Ví dụ 1: Lọc facilities trong bán kính 1.000m bằng ST_DWithin',
            example: {
              title: 'Tìm địa điểm gần tâm Q.1 bằng ST_DWithin (::geography)',
              desc: 'Khoảng cách trắc địa tính bằng mét nên không cố định bảng output mẫu.',
              sql: `WITH hub AS (\n  SELECT ST_SetSRID(ST_MakePoint(106.7009, 10.7769), 4326)::geography AS pt\n)\nSELECT f.fac_id, f.fac_name, f.category,\n  ROUND(ST_Distance(f.geom::geography, h.pt)::numeric, 1) AS dist_m\nFROM facilities f, hub h\nWHERE f.is_active = 1\n  AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\n  AND ST_DWithin(f.geom::geography, h.pt, 1000)\nORDER BY dist_m ASC, f.fac_id ASC;`
            }
          },
          {
            heading: 'Ví dụ 2: KNN Top-5 delivery_pings gần Chợ Bến Thành',
            example: {
              title: 'Tìm 5 tài xế GPS gần fac_id = 4 nhất bằng toán tử <->',
              sql: `SELECT p.ping_id, p.shipper_id,\n  ROUND(ST_Distance(p.geom::geography, f.geom::geography)::numeric, 1) AS dist_m\nFROM delivery_pings p\nJOIN facilities f ON f.fac_id = 4\nORDER BY p.geom::geography <-> f.geom::geography ASC, p.ping_id ASC\nLIMIT 5;`
            },
            note: {
              kind: 'tip',
              title: 'Gắn thêm tie-breaker sau <->',
              text: 'Nếu 2 điểm trùng khít khoảng cách, thêm `, p.ping_id ASC` giúp kết quả phân trang và kiểm thử luôn ổn định.'
            }
          }
        ],
        quiz: {
          prompt: 'Hàm nào cho kết quả giống `ST_Distance(a, b) <= r` nhưng tự động chèn bộ lọc bounding-box để ăn **GiST Index**?',
          code: 'WHERE ______(geom::geography, pt::geography, 500);',
          answer: 'ST_DWithin',
          hint: 'D = Distance, Within = nằm trong.',
          explain: '`ST_DWithin` mở rộng bounding box thêm `r` để lọc nhanh qua GiST trước khi tính khoảng cách chính xác cho vài dòng ứng viên.'
        },
        practice: {
          prompt: 'Tìm 5 điểm `delivery_pings` gần Chợ Bến Thành (`fac_id = 4`) nhất bằng toán tử KNN `p.geom::geography <-> f.geom::geography`, trả về `ping_id`, `shipper_id`, `dist_m`.',
          starter: "SELECT p.ping_id, p.shipper_id,\n  ROUND(ST_Distance(p.geom::geography, f.geom::geography)::numeric, 1) AS dist_m\nFROM delivery_pings p\nJOIN facilities f ON f.fac_id = 4\n-- sắp xếp bằng KNN <-> và LIMIT 5\n;",
          hint: 'Dùng `ORDER BY p.geom::geography <-> f.geom::geography ASC, p.ping_id ASC LIMIT 5`.',
          sql: `SELECT p.ping_id, p.shipper_id,\n  ROUND(ST_Distance(p.geom::geography, f.geom::geography)::numeric, 1) AS dist_m\nFROM delivery_pings p\nJOIN facilities f ON f.fac_id = 4\nORDER BY p.geom::geography <-> f.geom::geography ASC, p.ping_id ASC\nLIMIT 5;`
        }
      },
      {
        id: 'gis-subdivide-perf',
        levelRef: 7,
        sample: 'gis_roadmap',
        title: 'Tối ưu Polygon lớn bằng ST_Subdivide + GiST & ANALYZE',
        lvl: 'Nâng cao',
        intro: 'Một đa giác hình chữ L hay ranh giới tỉnh có hàng nghìn đỉnh sẽ tạo bounding box khổng lồ chứa đầy khoảng trống, làm giảm hiệu quả GiST. **`ST_Subdivide`** chặt nhỏ nó thành nhiều mảnh gọn gàng mà vẫn bảo toàn 100% diện tích.',
        syntax: `CREATE TABLE wards_sub AS\nSELECT ward_id, ST_Subdivide(geom, 64) AS geom\nFROM wards\nWHERE ST_IsValid(geom);\nCREATE INDEX idx_wsub_g ON wards_sub USING gist (geom);\nANALYZE wards_sub;`,
        sections: [
          {
            heading: 'Quy trình chuẩn khi Point-in-Polygon chậm do Polygon lớn',
            bullets: [
              '1) Dùng `ST_Subdivide(geom, 64)` (hoặc `256` cho ranh giới quốc gia) chặt đa giác gốc kèm giữ khóa gốc `ward_id`.',
              '2) Đánh `GiST Index` lên bảng mảnh đã chặt và chạy `ANALYZE`.',
              '3) Spatial Join vào bảng mảnh nhanh gấp 10–50× vì 99% điểm ngoài ranh giới bị loại ngay ở bước bounding box.',
              '4) Vì các mảnh không chồng lấn nhau, mỗi điểm vẫn chỉ khớp **1 mảnh** và tổng diện tích các mảnh bằng chính xác diện tích đa giác gốc!'
            ]
          },
          {
            heading: 'Ví dụ: Gộp 3 phường rồi chặt nhỏ bằng ST_Subdivide(g, 6)',
            example: {
              title: 'Kiểm chứng số mảnh, đỉnh tối đa và bảo toàn diện tích',
              desc: 'Diện tích trắc địa được tính lại từ các mảnh sau khi chặt.',
              sql: `WITH u AS (\n  SELECT ST_Union(geom) AS g\n  FROM wards WHERE ward_id IN (1, 2, 3)\n),\nt AS (\n  SELECT ST_Subdivide(g, 6) AS tile FROM u\n)\nSELECT COUNT(*)::int AS tile_cnt,\n  MAX(ST_NPoints(tile))::int AS max_pts,\n  ROUND((SUM(ST_Area(tile::geography)) / 1000000.0)::numeric, 2) AS sum_tile_km2\nFROM t;`
            },
            note: {
              kind: 'tip',
              title: 'Khi nào đừng quên DISTINCT?',
              text: 'Nếu một điểm rơi đúng vào đường cắt nội bộ giữa 2 mảnh con của cùng 1 phường, `ST_Covers` có thể trả 2 dòng — thêm `DISTINCT (f.fac_id, s.ward_id)` để khử trùng!'
            }
          }
        ],
        quiz: {
          prompt: 'Hàm PostGIS nào chặt đa giác nhiều đỉnh thành các mảnh nhỏ hơn mà **không làm thay đổi tổng diện tích**?',
          code: 'SELECT ward_id, ______(geom, 64) AS tile FROM wards WHERE ST_IsValid(geom);',
          answer: 'ST_Subdivide',
          hint: 'Tiếng Anh nghĩa là "chia nhỏ".',
          explain: '`ST_Subdivide(geom, max_vertices)` giảm số đỉnh mỗi mảnh và thu gọn bounding box để tăng tốc GiST Index vượt trội.'
        },
        practice: {
          prompt: 'Hợp nhất (`ST_Union`) 3 phường `ward_id IN (1, 2, 3)`, chặt bằng `ST_Subdivide(g, 6)` và trả về `tile_cnt`, `max_pts`, `sum_tile_km2` (làm tròn 2 chữ số).',
          starter: "WITH u AS (\n  SELECT ST_Union(geom) AS g FROM wards WHERE ward_id IN (1, 2, 3)\n),\nt AS (\n  -- gọi ST_Subdivide(g, 6)\n)\nSELECT COUNT(*)::int AS tile_cnt,\n  MAX(ST_NPoints(tile))::int AS max_pts,\n  ROUND((SUM(ST_Area(tile::geography)) / 1000000.0)::numeric, 2) AS sum_tile_km2\nFROM t;",
          hint: 'Viết `SELECT ST_Subdivide(g, 6) AS tile FROM u`.',
          sql: `WITH u AS (\n  SELECT ST_Union(geom) AS g FROM wards WHERE ward_id IN (1, 2, 3)\n),\nt AS (\n  SELECT ST_Subdivide(g, 6) AS tile FROM u\n)\nSELECT COUNT(*)::int AS tile_cnt,\n  MAX(ST_NPoints(tile))::int AS max_pts,\n  ROUND((SUM(ST_Area(tile::geography)) / 1000000.0)::numeric, 2) AS sum_tile_km2\nFROM t;`
        }
      }
    ]
  },

  /* ======================================================================
   * CHƯƠNG 9 · Hình học 3D, Linear Referencing & Raster (5 bài, Level 8)
   * ====================================================================== */
  {
    id: 'ch-gis-09',
    name: 'Chương 9 · Hình học 3D, Linear Referencing & Raster',
    summary: 'Tọa độ Z/M, phép toán 3D trên UTM 32648, định vị lý trình Linear Referencing (LRS) và khái niệm Raster/DEM (kèm server template).',
    levelRef: 8,
    lessons: [
      {
        id: 'gis-3d-basics',
        levelRef: 8,
        sample: 'gis_roadmap',
        title: 'Tọa độ Z/M, ST_Force3D, ST_Force2D & ST_Z / ST_M',
        lvl: 'Cơ bản',
        intro: 'Ngoài `(X, Y)` phẳng, PostGIS hỗ trợ thêm **độ cao `Z`** (nhà cao tầng, drone, ống ngầm) và **giá trị đo `M`** (lý trình km, timestamp hành trình GPS).',
        syntax: `SELECT ST_Force3D(geom, 12.5) AS geom_3d,\n  ST_Z(ST_Force3D(geom, 12.5)) AS elev_z,\n  ST_Force2D(ST_Force3D(geom, 12.5)) AS back_2d\nFROM facilities;`,
        sections: [
          {
            heading: 'Các hàm quản lý số chiều tọa độ',
            table: {
              headers: ['Hàm', 'Chức năng', 'Ví dụ kết quả'],
              rows: [
                ['`ST_CoordDim(g)`', 'Đếm số chiều tọa độ (`2`, `3`, `4`)', '`POINT Z` trả về `3`'],
                ['`ST_Force3D(g, z)`', 'Nâng 2D lên `XYZ` (mặc định `z = 0`)', 'Gắn cao độ `12.5` m cho điểm cảm biến'],
                ['`ST_Force2D(g)`', 'Ép bỏ `Z` và `M` về phẳng `XY`', 'Chuẩn bị GeoJSON 2D cho bản đồ Leaflet'],
                ['`ST_Z(pt)` / `ST_M(pt)`', 'Đọc cao độ `Z` hoặc giá trị đo `M` của `Point`', 'Trả `NULL` nếu điểm không có chiều đó']
              ]
            }
          },
          {
            heading: 'Ví dụ: Nâng 3 địa điểm lên 3D rồi ép lại 2D',
            example: {
              title: 'Gắn cao độ Z = 12.5m cho fac_id IN (1, 2, 3)',
              sql: `SELECT fac_id, fac_name,\n  ST_CoordDim(ST_Force3D(geom, 12.5))::int AS dim_3d,\n  ROUND(ST_Z(ST_Force3D(geom, 12.5))::numeric, 1) AS elev_z,\n  ST_CoordDim(ST_Force2D(ST_Force3D(geom, 12.5)))::int AS dim_2d\nFROM facilities\nWHERE fac_id IN (1, 2, 3)\nORDER BY fac_id ASC;`,
              output: {
                cols: ['fac_id', 'fac_name', 'dim_3d', 'elev_z', 'dim_2d'],
                rows: [
                  [1, 'BV Nhi Đồng 2', 3, '12.5', 2],
                  [2, 'BV Nhân Dân Gia Định', 3, '12.5', 2],
                  [3, 'THPT Lê Quý Đôn', 3, '12.5', 2]
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Hàm nào nâng hình học 2D lên 3D và cho phép truyền giá trị cao độ `Z` mặc định?',
          code: 'SELECT ______(geom, 12.5) FROM facilities WHERE fac_id = 1;',
          answer: 'ST_Force3D',
          hint: 'Bắt đầu bằng `ST_Force...`.',
          explain: '`ST_Force3D(geom, z_value)` gắn chiều `Z` (nếu bỏ tham số thứ 2 sẽ mặc định `Z = 0`).'
        },
        practice: {
          prompt: 'Nâng các bệnh viện đang hoạt động trong `facilities` (loại `fac_id = 14`, kiểm `NOT NULL` và `NOT EMPTY`) lên cao độ `Z = 25.0`, trả về `fac_id`, `fac_name`, `dim`, `elev_z`.',
          starter: "SELECT fac_id, fac_name\nFROM facilities\nWHERE category = 'hospital' AND fac_id <> 14\n  AND is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\nORDER BY fac_id ASC;",
          hint: 'Dùng `ST_CoordDim(ST_Force3D(geom, 25.0))::int` và `ROUND(ST_Z(ST_Force3D(geom, 25.0))::numeric, 1)`.',
          sql: `SELECT fac_id, fac_name,\n  ST_CoordDim(ST_Force3D(geom, 25.0))::int AS dim,\n  ROUND(ST_Z(ST_Force3D(geom, 25.0))::numeric, 1) AS elev_z\nFROM facilities\nWHERE category = 'hospital' AND fac_id <> 14\n  AND is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\nORDER BY fac_id ASC;`
        }
      },
      {
        id: 'gis-3d-ops',
        levelRef: 8,
        sample: 'gis_roadmap',
        title: 'ST_3DDistance, ST_3DLength, ST_3DIntersects & ST_3DClosestPoint',
        lvl: 'Trung cấp',
        intro: 'Trên mặt phẳng 2D, một cầu vượt và con đường phía dưới cắt nhau hình chữ `+`. Chỉ **nhóm hàm** `ST_3D*` mới nhận ra chúng đang cách nhau an toàn 15 mét theo chiều cao!',
        syntax: `SELECT ST_3DDistance(a, b),\n  ST_3DLength(line_3d),\n  ST_3DIntersects(l1, l2),\n  ST_AsText(ST_3DClosestPoint(l1, l2))\nFROM du_lieu_utm_32648;`,
        sections: [
          {
            heading: 'Bắt buộc dùng hệ tọa độ mét (UTM 32648) cho 3D!',
            bullets: [
              'Đừng gọi `ST_3DDistance` trên `EPSG:4326` vì `X, Y` là **độ** còn `Z` là **mét** — trộn đơn vị cho kết quả hoàn toàn sai!',
              'Với đường ống dốc, dây cáp hay đường bay drone, dùng `ST_3DLength(line_3d)` thay cho `ST_Length` (vốn bỏ qua độ dốc `Z`).'
            ]
          },
          {
            heading: 'Ví dụ 1: Tam giác Pytago 300 – 400 – 500 trên UTM 32648',
            example: {
              title: 'So sánh ST_Distance (2D) vs ST_3DDistance (3D)',
              sql: `WITH pts AS (\n  SELECT ST_SetSRID(ST_MakePoint(685000, 1191000, 0), 32648) AS a,\n         ST_SetSRID(ST_MakePoint(685400, 1191000, 300), 32648) AS b\n)\nSELECT ROUND(ST_Distance(a, b)::numeric, 1) AS dist_2d_m,\n  ROUND(ST_3DDistance(a, b)::numeric, 1) AS dist_3d_m\nFROM pts;`,
              output: {
                cols: ['dist_2d_m', 'dist_3d_m'],
                rows: [
                  ['400.0', '500.0']
                ]
              }
            }
          },
          {
            heading: 'Ví dụ 2: Kiểm tra va chạm 2 tuyến cáp chéo tầng',
            example: {
              title: 'ST_Intersects (2D) vs ST_3DIntersects (3D) & điểm gần nhất',
              sql: `WITH lines AS (\n  SELECT ST_GeomFromText('LINESTRING Z (0 50 0, 100 50 0)', 32648) AS l1,\n         ST_GeomFromText('LINESTRING Z (50 0 15, 50 100 15)', 32648) AS l2\n)\nSELECT ST_Intersects(l1, l2) AS hit_2d,\n  ST_3DIntersects(l1, l2) AS hit_3d,\n  ROUND(ST_3DDistance(l1, l2)::numeric, 1) AS clearance_m,\n  ST_AsText(ST_3DClosestPoint(l1, l2)) AS closest_pt\nFROM lines;`,
              output: {
                cols: ['hit_2d', 'hit_3d', 'clearance_m', 'closest_pt'],
                rows: [
                  ['true', 'false', '15.0', 'POINT Z (50 50 0)']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Hàm nào kiểm tra 2 tuyến cáp ở cao độ khác nhau có thực sự chạm nhau trong không gian 3D hay không?',
          code: 'SELECT ______(l1, l2) FROM lines;',
          answer: 'ST_3DIntersects',
          hint: 'Giống `ST_Intersects` nhưng có tiền tố `3D`.',
          explain: '`ST_3DIntersects` xét cả 3 trục `X, Y, Z` nên trả về `false` khi cầu vượt nằm tách hẳn bên trên đường mặt đất.'
        },
        practice: {
          prompt: 'Với 2 đường `LINESTRING Z (0 50 0, 100 50 0)` và `LINESTRING Z (50 0 15, 50 100 15)` trong `32648`, trả về `hit_2d`, `hit_3d`, `clearance_m` (`ST_3DDistance` làm tròn 1 số) và `len_3d_l1` (`ST_3DLength(l1)` làm tròn 1 số).',
          starter: "WITH lines AS (\n  SELECT ST_GeomFromText('LINESTRING Z (0 50 0, 100 50 0)', 32648) AS l1,\n         ST_GeomFromText('LINESTRING Z (50 0 15, 50 100 15)', 32648) AS l2\n)\nSELECT ST_Intersects(l1, l2) AS hit_2d\nFROM lines;",
          hint: 'Dùng `ST_3DIntersects(l1, l2)`, `ROUND(ST_3DDistance(l1, l2)::numeric, 1)`, `ROUND(ST_3DLength(l1)::numeric, 1)`.',
          sql: `WITH lines AS (\n  SELECT ST_GeomFromText('LINESTRING Z (0 50 0, 100 50 0)', 32648) AS l1,\n         ST_GeomFromText('LINESTRING Z (50 0 15, 50 100 15)', 32648) AS l2\n)\nSELECT ST_Intersects(l1, l2) AS hit_2d,\n  ST_3DIntersects(l1, l2) AS hit_3d,\n  ROUND(ST_3DDistance(l1, l2)::numeric, 1) AS clearance_m,\n  ROUND(ST_3DLength(l1)::numeric, 1) AS len_3d_l1\nFROM lines;`
        }
      },
      {
        id: 'gis-lrs-basic',
        levelRef: 8,
        sample: 'gis_roadmap',
        title: 'Linear Referencing: ST_LineInterpolatePoint, LocatePoint & Substring',
        lvl: 'Trung cấp',
        intro: 'Linear Referencing (LRS) biến tọa độ `(lon, lat)` phức tạp thành tỷ lệ **`[0..1]`** dọc theo tuyến đường — cực hữu ích cho quản lý giao thông, ống nước và rải cột mốc.',
        syntax: `ST_LineInterpolatePoint(line, 0.5)       -- điểm giữa tuyến\nST_LineLocatePoint(line, point)          -- tỷ lệ [0..1] của điểm chiếu\nST_LineSubstring(line, 0.25, 0.75)       -- cắt đoạn giữa 25% -> 75%`,
        sections: [
          {
            heading: 'Lưu ý quan trọng trước khi dùng nhóm LRS',
            bullets: [
              'Đầu vào bắt buộc là **`LineString` đơn**, **không** nhận `MultiLineString` (cần `ST_LineMerge` hoặc `ST_Dump` trước).',
              'Khi rải mốc bằng `generate_series(0, 4)`, nhớ chia cho **`4.0`** (số thực) chứ không phải `4` (chia nguyên sẽ làm `1/4 = 0`!).'
            ]
          },
          {
            heading: 'Ví dụ 1: Tìm tỷ lệ vị trí Chợ Bến Thành dọc 2 tuyến đường',
            example: {
              title: 'Chiếu fac_id = 4 lên Lê Duẩn (2) và Võ Văn Kiệt (5)',
              sql: `SELECT r.road_id, r.road_name,\n  ROUND(ST_LineLocatePoint(r.geom, f.geom)::numeric, 3) AS frac_pos,\n  ROUND((ST_LineLocatePoint(r.geom, f.geom) * ST_Length(r.geom::geography))::numeric, 1) AS chainage_m\nFROM roads r\nJOIN facilities f ON f.fac_id = 4\nWHERE r.road_id IN (2, 5)\nORDER BY r.road_id ASC;`
            }
          },
          {
            heading: 'Ví dụ 2: Cắt đoạn giữa [25% → 75%] của Điện Biên Phủ',
            example: {
              title: 'So sánh chiều dài gốc và đoạn cắt bằng ST_LineSubstring',
              sql: `SELECT road_name,\n  ROUND(ST_Length(geom::geography)::numeric, 1) AS full_len_m,\n  ROUND(ST_Length(ST_LineSubstring(geom, 0.25, 0.75)::geography)::numeric, 1) AS sub_len_m,\n  ST_LineSubstring(geom, 0.25, 0.75) AS sub_geom\nFROM roads\nWHERE road_id = 4;`
            }
          }
        ],
        quiz: {
          prompt: 'Hàm nào trả về tỷ lệ `[0..1]` cho biết một điểm đang chiếu vào đâu dọc theo `LineString`?',
          code: 'SELECT ______(r.geom, f.geom) FROM roads r, facilities f;',
          answer: 'ST_LineLocatePoint',
          hint: 'Khác với `Interpolate` (từ tỷ lệ ra điểm), hàm này từ điểm ra tỷ lệ.',
          explain: '`ST_LineLocatePoint(line, point)` là phép ngược của `ST_LineInterpolatePoint` — nhân với chiều dài tuyến sẽ ra ngay lý trình mét.'
        },
        practice: {
          prompt: 'Dùng `generate_series(0, 4) AS k` rải 5 điểm mốc đều nhau (`0, 25, 50, 75, 100%`) dọc phố Nguyễn Huệ (`road_id = 1`), trả về `milestone_id` (`k + 1`), `pct` (`k * 25`) và `pt_geom` (`ST_LineInterpolatePoint`).',
          starter: "SELECT (k + 1)::int AS milestone_id,\n  (k * 25)::int AS pct\nFROM roads r\nCROSS JOIN generate_series(0, 4) AS k\nWHERE r.road_id = 1\nORDER BY milestone_id ASC;",
          hint: 'Thêm `ST_LineInterpolatePoint(r.geom, k / 4.0) AS pt_geom`.',
          sql: `SELECT (k + 1)::int AS milestone_id,\n  (k * 25)::int AS pct,\n  ST_LineInterpolatePoint(r.geom, k / 4.0) AS pt_geom\nFROM roads r\nCROSS JOIN generate_series(0, 4) AS k\nWHERE r.road_id = 1\nORDER BY milestone_id ASC;`
        }
      },
      {
        id: 'gis-lrs-measure',
        levelRef: 8,
        sample: 'gis_roadmap',
        title: 'ST_AddMeasure, ST_LocateAlong, ST_LocateBetween & Trajectory',
        lvl: 'Nâng cao',
        intro: 'Khi tuyến đường hoặc hành trình GPS mang sẵn chiều **`M`** (mét lý trình hoặc Unix timestamp), bạn có thể tra thẳng sự cố *"tại Km 0+350"* hoặc cắt *"đoạn thi công 200m–600m"* bằng SQL.',
        syntax: `m_geom := ST_AddMeasure(geom_32648, 0, ST_Length(geom_32648));\nST_LocateAlong(m_geom, 350)          -- trả MultiPoint tại M = 350\nST_LocateBetween(m_geom, 200, 600)   -- cắt đoạn 200m -> 600m`,
        sections: [
          {
            heading: 'Ví dụ 1: Gắn thước đo lý trình M lên Lê Duẩn & tra mốc 350m',
            example: {
              title: 'ST_AddMeasure trên UTM 32648 + ST_LocateAlong',
              desc: '`ST_LocateAlong` trả `MultiPoint` (do tuyến có thể quay lại cùng mốc `M`) nên lấy `ST_GeometryN(..., 1)`.',
              sql: `WITH m AS (\n  SELECT road_name,\n    ST_AddMeasure(\n      ST_Transform(geom, 32648), 0, ST_Length(ST_Transform(geom, 32648))\n    ) AS m_geom\n  FROM roads WHERE road_id = 2\n),\np AS (\n  SELECT road_name, ST_GeometryN(ST_LocateAlong(m_geom, 350), 1) AS pt FROM m\n)\nSELECT road_name,\n  ST_CoordDim(pt)::int AS dim,\n  ROUND(ST_M(pt)::numeric, 1) AS m_val,\n  ST_AsText(ST_Transform(ST_Force2D(pt), 4326)) AS wkt_4326\nFROM p;`
            }
          },
          {
            heading: 'Ví dụ 2: Cắt đoạn thi công [200m → 600m] bằng ST_LocateBetween',
            example: {
              title: 'Trích đúng 400 mét trên Điện Biên Phủ (road_id = 4)',
              sql: `WITH m AS (\n  SELECT road_name,\n    ST_AddMeasure(\n      ST_Transform(geom, 32648), 0, ST_Length(ST_Transform(geom, 32648))\n    ) AS m_geom\n  FROM roads WHERE road_id = 4\n),\ns AS (\n  SELECT road_name, ST_LocateBetween(m_geom, 200, 600) AS seg FROM m\n)\nSELECT road_name,\n  ROUND(ST_Length(seg)::numeric, 1) AS seg_len_m,\n  ST_GeometryType(seg) AS seg_type\nFROM s;`,
              output: {
                cols: ['road_name', 'seg_len_m', 'seg_type'],
                rows: [
                  ['Điện Biên Phủ', '400.0', 'ST_LineString']
                ]
              }
            },
            note: {
              kind: 'info',
              title: 'Trajectory & CPA (Closest Point of Approach)',
              text: 'Nếu gắn chiều `M` bằng Unix timestamp (giây) cho hai quỹ đạo xe/tàu (`LINESTRING M`), PostGIS Server có thể tìm thời điểm chúng suýt va chạm bằng `ST_ClosestPointOfApproach(track_a, track_b)` và khoảng cách nhỏ nhất `ST_DistanceCPA(track_a, track_b)`.'
            }
          }
        ],
        quiz: {
          prompt: 'Hàm nào trả về tập điểm (`MultiPoint`) tại đúng giá trị lý trình `M = 350`?',
          code: 'SELECT ______(m_geom, 350) FROM measured_roads;',
          answer: 'ST_LocateAlong',
          hint: 'Khác với `ST_LocateBetween` (trích cả đoạn).',
          explain: '`ST_LocateAlong(m_geom, measure)` tìm vị trí chính xác tại 1 mốc `M`; kết hợp `ST_GeometryN(..., 1)` khi cần 1 điểm đơn.'
        },
        practice: {
          prompt: 'Chiếu `Điện Biên Phủ (road_id = 4)` sang `UTM 32648`, gắn `M = 0..ST_Length`, cắt đoạn `[200, 600]` bằng `ST_LocateBetween` và trả về `road_name`, `seg_len_m`, `seg_type`.',
          starter: "WITH m AS (\n  SELECT road_name,\n    ST_AddMeasure(ST_Transform(geom, 32648), 0, ST_Length(ST_Transform(geom, 32648))) AS m_geom\n  FROM roads WHERE road_id = 4\n)\n-- gọi ST_LocateBetween(m_geom, 200, 600)\n;",
          hint: 'Dùng `ST_Length(seg)` trực tiếp trên `UTM 32648` (không cast `::geography`!).',
          sql: `WITH m AS (\n  SELECT road_name,\n    ST_AddMeasure(ST_Transform(geom, 32648), 0, ST_Length(ST_Transform(geom, 32648))) AS m_geom\n  FROM roads WHERE road_id = 4\n),\ns AS (\n  SELECT road_name, ST_LocateBetween(m_geom, 200, 600) AS seg FROM m\n)\nSELECT road_name,\n  ROUND(ST_Length(seg)::numeric, 1) AS seg_len_m,\n  ST_GeometryType(seg) AS seg_type\nFROM s;`
        }
      },
      {
        id: 'gis-raster-concepts',
        levelRef: 8,
        sample: 'gis_roadmap',
        title: 'Khái niệm Raster/DEM (postgis_raster Server Template)',
        lvl: 'Trung cấp',
        intro: 'Khác với dữ liệu Vector (điểm, đường, vùng), **Raster** lưu dữ liệu dạng lưới ô pixel đều nhau (độ cao địa hình DEM, ảnh vệ tinh, bản đồ mưa/nhiệt).',
        syntax: `-- Mô phỏng nguyên lý trích giá trị ô pixel (Vector SQL live):\nSELECT p.id, d.cell_id, d.elev_m\nFROM pts p\nJOIN dem_cells d ON ST_Intersects(d.geom, p.geom);`,
        sections: [
          {
            heading: 'Template Server-side cho Raster / DEM',
            table: {
              headers: ['Công cụ / Hàm', 'Vai trò trên PostgreSQL Server'],
              rows: [
                ['`raster2pgsql`', 'CLI nạp GeoTIFF vào bảng PostGIS (vd: `raster2pgsql -s 4326 -I -C -M -t 100x100 hcm_dem.tif public.dem_hcm`)'],
                ['`ST_Clip(rast, geom)`', 'Cắt mảnh ảnh Raster vừa khít ranh giới phường `wards.geom`'],
                ['`ST_Value(rast, point)`', 'Đọc giá trị cao độ/mưa của đúng pixel chứa điểm `facilities.geom`'],
                ['`ST_SummaryStats(rast)`', 'Tính `count, sum, mean, stddev, min, max` và tự bỏ qua pixel `NoData`']
              ]
            },
            note: {
              kind: 'warn',
              title: 'Môi trường WASM không bật postgis_raster',
              text: 'Các hàm `ST_Clip`/`ST_Value`/`ST_SummaryStats` và lệnh CLI `raster2pgsql` chạy trên PostgreSQL Server / Docker `postgis/postgis`. Hai ví dụ dưới mô phỏng chính xác nguyên lý lưới pixel bằng Vector SQL chạy live ngay trong SQLab!'
            }
          },
          {
            heading: 'Ví dụ 1: Mô phỏng ST_Value(raster, point) bằng 2 ô pixel vuông',
            example: {
              title: 'Tra cao độ DEM tại 2 điểm nằm trên lưới C1 và C2',
              sql: `WITH dem_cells(cell_id, elev_m, geom) AS (\n  VALUES\n    ('C1', 1.8, ST_MakeEnvelope(106.69, 10.77, 106.70, 10.78, 4326)),\n    ('C2', 4.5, ST_MakeEnvelope(106.70, 10.77, 106.71, 10.78, 4326))\n),\npts(id, geom) AS (\n  VALUES\n    (1, ST_SetSRID(ST_MakePoint(106.695, 10.775), 4326)),\n    (2, ST_SetSRID(ST_MakePoint(106.705, 10.775), 4326))\n)\nSELECT p.id, d.cell_id, d.elev_m\nFROM pts p\nJOIN dem_cells d ON ST_Intersects(d.geom, p.geom)\nORDER BY p.id ASC;`,
              output: {
                cols: ['id', 'cell_id', 'elev_m'],
                rows: [
                  [1, 'C1', '1.8'],
                  [2, 'C2', '4.5']
                ]
              }
            }
          },
          {
            heading: 'Ví dụ 2: Mô phỏng ST_SummaryStats bỏ qua pixel NoData (NULL)',
            example: {
              title: 'Thống kê cao độ và đếm pixel ngập (< 2.0m)',
              sql: `WITH dem_px(elev_m) AS (\n  VALUES (1.2), (1.8), (2.5), (3.4), (4.1), (NULL::numeric)\n)\nSELECT COUNT(elev_m)::int AS valid_cnt,\n  MIN(elev_m) AS min_elev,\n  MAX(elev_m) AS max_elev,\n  ROUND(AVG(elev_m)::numeric, 2) AS mean_elev,\n  COUNT(*) FILTER (WHERE elev_m < 2.0)::int AS flood_risk_px\nFROM dem_px;`,
              output: {
                cols: ['valid_cnt', 'min_elev', 'max_elev', 'mean_elev', 'flood_risk_px'],
                rows: [
                  [5, '1.2', '4.1', '2.60', 2]
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Trên PostgreSQL Server có `postgis_raster`, hàm nào trích giá trị độ cao của đúng **1 pixel** tại tọa độ điểm `Point`?',
          code: 'SELECT f.fac_name, ______(r.rast, f.geom) AS elev_m FROM facilities f, dem_hcm r;',
          answer: 'ST_Value',
          hint: 'Nghĩa là "giá trị" tại vị trí điểm.',
          explain: '`ST_Value(rast, geom)` lấy giá trị band của pixel chứa điểm, tương tự cách `JOIN` ô vuông `ST_Intersects` ở ví dụ trên.'
        },
        practice: {
          prompt: 'Từ lưới cao độ giả lập `dem_px(elev_m)` gồm `(1.2), (1.8), (2.5), (3.4), (4.1), (NULL::numeric)`, tính `valid_cnt`, `min_elev`, `max_elev`, `mean_elev` (2 số lẻ) và `flood_risk_px` (`elev_m < 2.0`).',
          starter: "WITH dem_px(elev_m) AS (\n  VALUES (1.2), (1.8), (2.5), (3.4), (4.1), (NULL::numeric)\n)\nSELECT COUNT(elev_m)::int AS valid_cnt\nFROM dem_px;",
          hint: 'Dùng `COUNT(*) FILTER (WHERE elev_m < 2.0)::int AS flood_risk_px`.',
          sql: `WITH dem_px(elev_m) AS (\n  VALUES (1.2), (1.8), (2.5), (3.4), (4.1), (NULL::numeric)\n)\nSELECT COUNT(elev_m)::int AS valid_cnt,\n  MIN(elev_m) AS min_elev,\n  MAX(elev_m) AS max_elev,\n  ROUND(AVG(elev_m)::numeric, 2) AS mean_elev,\n  COUNT(*) FILTER (WHERE elev_m < 2.0)::int AS flood_risk_px\nFROM dem_px;`
        }
      }
    ]
  },

  /* ======================================================================
   * CHƯƠNG 10 · Tích hợp Python, QGIS & GDAL (4 bài, Level 9)
   * ====================================================================== */
  {
    id: 'ch-gis-10',
    name: 'Chương 10 · Tích hợp Python, QGIS & GDAL',
    summary: 'Thiết kế bảng/VIEW chuẩn cho QGIS, template ogr2ogr & bẫy Shapefile 10 ký tự, tích hợp GeoPandas/Shapely/psycopg và audit log ETL.',
    levelRef: 9,
    lessons: [
      {
        id: 'gis-qgis-ready',
        levelRef: 9,
        sample: 'gis_roadmap',
        title: 'Chuẩn bị bảng & VIEW sạch để QGIS Edit mượt (PK, SRID≠0, GiST)',
        lvl: 'Cơ bản',
        intro: 'QGIS sẽ khóa nút **Toggle Editing** hoặc treo máy khi zoom nếu bảng PostGIS thiếu `PRIMARY KEY`, thiếu `SRID` (`= 0`) hoặc chưa đánh `GiST Index`.',
        syntax: `CREATE OR REPLACE VIEW ph_qgis_wards AS\nSELECT ward_id, ward_name, district, population,\n  ROUND((ST_Area(geom::geography) / 1000000.0)::numeric, 2) AS area_km2,\n  geom\nFROM wards\nWHERE ST_IsValid(geom);`,
        sections: [
          {
            heading: 'Checklist 4 mục trước khi bàn giao lớp cho QGIS',
            bullets: [
              '**`PRIMARY KEY` đơn kiểu số nguyên** (vd `ward_id INT PRIMARY KEY`) để QGIS định danh từng feature khi sửa.',
              '**`SRID ≠ 0`** khai báo rõ trong DDL `geometry(Polygon, 4326)` thay vì để trống.',
              '**`GiST Index` + `ANALYZE`** giúp QGIS pan/zoom mượt trên bảng > 50k đối tượng.',
              '**`VIEW` lọc sạch** (`ST_IsValid(geom)`) giúp chuyên viên phân tích không vẽ nhầm đa giác tự cắt.'
            ]
          },
          {
            heading: 'Ví dụ 1: Kiểm toán điều kiện QGIS Edit trên gis_roadmap',
            example: {
              title: 'Kiểm tra đồng thời PK và SRID > 0 qua pg_constraint',
              sql: `WITH info AS (\n  SELECT g.f_table_name AS table_name, g.srid,\n    EXISTS (\n      SELECT 1 FROM pg_constraint c\n      WHERE c.conrelid = format('%I.%I', g.f_table_schema, g.f_table_name)::regclass\n        AND c.contype = 'p'\n    ) AS has_pk\n  FROM geometry_columns g\n  WHERE g.f_table_schema = 'public'\n)\nSELECT table_name, srid, has_pk, (has_pk AND srid > 0) AS qgis_edit_ready\nFROM info\nORDER BY table_name ASC;`,
              output: {
                cols: ['table_name', 'srid', 'has_pk', 'qgis_edit_ready'],
                rows: [
                  ['delivery_pings', 4326, 'true', 'true'],
                  ['facilities', 4326, 'true', 'true'],
                  ['flood_zones', 4326, 'true', 'true'],
                  ['roads', 4326, 'true', 'true'],
                  ['wards', 4326, 'true', 'true']
                ]
              }
            }
          },
          {
            heading: 'Ví dụ 2: Tạo VIEW sạch ph_qgis_wards cho QGIS DB Manager',
            example: {
              title: 'Loại ward_id = 6 khỏi lớp bản đồ bàn giao',
              sql: `CREATE OR REPLACE VIEW ph_qgis_wards AS\nSELECT ward_id, ward_name, district, population, geom\nFROM wards\nWHERE ST_IsValid(geom);\n\nSELECT ward_id, ward_name, district FROM ph_qgis_wards ORDER BY ward_id ASC;`,
              output: {
                cols: ['ward_id', 'ward_name', 'district'],
                rows: [
                  [1, 'Phường Bến Nghé', 'Quận 1'],
                  [2, 'Phường Đa Kao', 'Quận 1'],
                  [3, 'Phường Võ Thị Sáu', 'Quận 3'],
                  [4, 'Phường Bình Thạnh Tây', 'Bình Thạnh'],
                  [5, 'Phường Chợ Lớn Demo', 'Quận 5']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Ngoài `SRID > 0`, ràng buộc bắt buộc nào cần có trên bảng để QGIS cho phép bật **Toggle Editing**?',
          code: 'CREATE TABLE clean_pois (id INT ______, geom geometry(Point, 4326));',
          answer: 'PRIMARY KEY',
          hint: 'QGIS cần khóa duy nhất nhận diện từng dòng khi cập nhật.',
          explain: 'Thiếu `PRIMARY KEY`, QGIS sẽ báo *Layer has no unique primary key* và vô hiệu hóa chế độ chỉnh sửa.'
        },
        practice: {
          prompt: 'Tạo `VIEW ph_qgis_kpi_wards` tính `pop_density` (dân/`km²`, làm tròn 0 số) và `fac_cnt` (số `facilities` active, non-null, non-empty trong phường theo `ST_Covers`) cho các phường hợp lệ, kèm cột `geom`. Sau đó `SELECT ward_id, ward_name, pop_density, fac_cnt`.',
          starter: "CREATE OR REPLACE VIEW ph_qgis_kpi_wards AS\nSELECT w.ward_id, w.ward_name,\n  ROUND((w.population / NULLIF(ST_Area(w.geom::geography) / 1000000.0, 0))::numeric, 0) AS pop_density,\n  COUNT(f.fac_id)::int AS fac_cnt,\n  w.geom\nFROM wards w\n-- LEFT JOIN facilities bằng ST_Covers\nWHERE ST_IsValid(w.geom)\nGROUP BY w.ward_id, w.ward_name, w.population, w.geom;\n\nSELECT ward_id, ward_name, pop_density, fac_cnt\nFROM ph_qgis_kpi_wards\nORDER BY pop_density DESC, ward_id ASC;",
          hint: 'Dùng `LEFT JOIN facilities f ON f.is_active = 1 AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom) AND ST_Covers(w.geom, f.geom)`.',
          sql: `CREATE OR REPLACE VIEW ph_qgis_kpi_wards AS\nSELECT w.ward_id, w.ward_name,\n  ROUND((w.population / NULLIF(ST_Area(w.geom::geography) / 1000000.0, 0))::numeric, 0) AS pop_density,\n  COUNT(f.fac_id)::int AS fac_cnt,\n  w.geom\nFROM wards w\nLEFT JOIN facilities f\n  ON f.is_active = 1 AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\n AND ST_Covers(w.geom, f.geom)\nWHERE ST_IsValid(w.geom)\nGROUP BY w.ward_id, w.ward_name, w.population, w.geom;\n\nSELECT ward_id, ward_name, pop_density, fac_cnt\nFROM ph_qgis_kpi_wards\nORDER BY pop_density DESC, ward_id ASC;`
        }
      },
      {
        id: 'gis-ogr-shp',
        levelRef: 9,
        sample: 'gis_roadmap',
        title: 'ogr2ogr Template, bảng Staging linh hoạt & xuất Shapefile (≤ 10 ký tự)',
        lvl: 'Trung cấp',
        intro: 'Khi nhận file GeoJSON/Shapefile trộn lẫn `Polygon` và `MultiPolygon` từ đối tác, hãy nạp vào bảng staging kiểu rộng `geometry(Geometry, 4326)` rồi mới ép chặt khi đưa sang `CORE`.',
        syntax: `CREATE TEMP TABLE ph_ogr_stage (\n  id INT PRIMARY KEY,\n  name TEXT NOT NULL,\n  category TEXT,\n  geom geometry(Geometry, 4326)\n);`,
        sections: [
          {
            heading: 'Template CLI ogr2ogr & quy tắc xuất Shapefile',
            bullets: [
              'Ưu tiên giao nhận bằng **GeoPackage (`.gpkg`)** thay cho Shapefile (`.shp`) cũ vì `.shp` giới hạn tên cột **≤ 10 ký tự ASCII**, không lưu được timezone hay chuỗi dài > 254 bytes.',
              'Nếu bắt buộc xuất `.shp`, đặt alias ngắn ≤ 10 ký tự trước khi xuất (vd `population AS pop_cnt`, `ward_name` = 9 ký tự).'
            ],
            note: {
              kind: 'info',
              title: 'Lệnh CLI ogr2ogr mẫu (chạy ở Terminal Server)',
              text: 'Nạp file vào PostGIS tự ép `EPSG:4326` và `MultiPolygon`: `ogr2ogr -f "PostgreSQL" PG:"host=localhost dbname=gis user=postgres password=<MAT_KHAU>" wards.geojson -nln stg_wards -nlt PROMOTE_TO_MULTI -t_srs EPSG:4326 -lco GEOMETRY_NAME=geom -overwrite`.'
            }
          },
          {
            heading: 'Ví dụ 1: Bảng Staging linh hoạt đón nhiều loại hình học',
            example: {
              title: 'Chứa cả Point và Polygon trong cùng cột geometry(Geometry, 4326)',
              sql: `CREATE TEMP TABLE ph_ogr_stage (\n  id INT PRIMARY KEY,\n  name TEXT NOT NULL,\n  geom geometry(Geometry, 4326)\n);\nINSERT INTO ph_ogr_stage VALUES\n  (1, 'Điểm Q1', ST_SetSRID(ST_MakePoint(106.70, 10.77), 4326)),\n  (2, 'Vùng Q1', ST_GeomFromText('POLYGON((106.69 10.77, 106.70 10.77, 106.70 10.78, 106.69 10.78, 106.69 10.77))', 4326));\n\nSELECT id, name, ST_GeometryType(geom) AS gtype, ST_SRID(geom)::int AS srid\nFROM ph_ogr_stage\nORDER BY id ASC;`,
              output: {
                cols: ['id', 'name', 'gtype', 'srid'],
                rows: [
                  [1, 'Điểm Q1', 'ST_Point', 4326],
                  [2, 'Vùng Q1', 'ST_Polygon', 4326]
                ]
              }
            }
          },
          {
            heading: 'Ví dụ 2: Alias ≤ 10 ký tự an toàn cho xuất Shapefile',
            example: {
              title: 'Kiểm tra độ dài tên cột (ward_id=7, ward_name=9, pop_cnt=7, area_km2=8)',
              sql: `SELECT ward_id, ward_name,\n  population AS pop_cnt,\n  ROUND((ST_Area(geom::geography) / 1000000.0)::numeric, 2) AS area_km2\nFROM wards\nWHERE ST_IsValid(geom)\nORDER BY ward_id ASC;`
            }
          }
        ],
        quiz: {
          prompt: 'Định dạng **Shapefile (`.shp`)** giới hạn tên mỗi cột thuộc tính tối đa bao nhiêu ký tự?',
          code: 'population_estimate -> bị cắt cụt nếu dài hơn ___ ký tự',
          answer: '10',
          hint: 'Số tròn chục đầu tiên.',
          explain: 'Chuẩn DBF của Shapefile chỉ cho phép tối đa `10` ký tự; vượt quá sẽ bị `ogr2ogr` tự cắt gây trùng cột (`populati_1`).'
        },
        practice: {
          prompt: 'Xuất bảng `wards` (chỉ dòng hợp lệ `ST_IsValid(geom)`) với đúng 4 alias an toàn ≤ 10 ký tự cho Shapefile: `ward_id`, `ward_name`, `pop_cnt` (từ `population`), `area_km2` (làm tròn 2 số).',
          starter: "SELECT ward_id, ward_name\nFROM wards\nWHERE ST_IsValid(geom)\nORDER BY ward_id ASC;",
          hint: 'Đặt alias `population AS pop_cnt` và `ROUND((ST_Area(geom::geography) / 1000000.0)::numeric, 2) AS area_km2`.',
          sql: `SELECT ward_id, ward_name,\n  population AS pop_cnt,\n  ROUND((ST_Area(geom::geography) / 1000000.0)::numeric, 2) AS area_km2\nFROM wards\nWHERE ST_IsValid(geom)\nORDER BY ward_id ASC;`
        }
      },
      {
        id: 'gis-python-geo',
        levelRef: 9,
        sample: 'gis_roadmap',
        title: 'GeoPandas, Shapely & psycopg (WKB Hex, EWKT, Function)',
        lvl: 'Trung cấp',
        intro: 'Khi kết nối Python với PostGIS, luôn truyền tham số an toàn qua **SQL Function / `%s`** (chống SQL Injection) và ưu tiên **WKB Hex** khi trao đổi hình học với `Shapely`.',
        syntax: `CREATE OR REPLACE FUNCTION ph_fn_pois_in_bbox(\n  xmin FLOAT, ymin FLOAT, xmax FLOAT, ymax FLOAT\n)\nRETURNS TABLE(fac_id INT, fac_name TEXT, category TEXT)\nLANGUAGE sql STABLE AS $$\n  SELECT fac_id, fac_name, category FROM facilities\n  WHERE is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n    AND geom && ST_MakeEnvelope(xmin, ymin, xmax, ymax, 4326)\n  ORDER BY fac_id ASC;\n$$;`,
        sections: [
          {
            heading: 'Quy trình chuẩn khi đọc/ghi bằng Python',
            bullets: [
              '**`WKB Hex`**: một `Point 2D` luôn chỉ chiếm `21 bytes` = **`42` ký tự Hex**, `shapely.wkb.loads(..., hex=True)` giải mã rất nhanh.',
              '**`EWKT`**: tiện log debug vì giữ nguyên tiền tố `SRID=4326;POINT(...)`.',
              '**`Parameterized Function`**: Python gọi `cur.execute("SELECT * FROM ph_fn_pois_in_bbox(%s,%s,%s,%s)", params)` — cấm dùng f-string ghép chuỗi tọa độ!'
            ],
            note: {
              kind: 'info',
              title: 'Snippet GeoPandas + psycopg3 mẫu (chạy trên Python)',
              text: '`eng = create_engine("postgresql+psycopg://user:pass@localhost:5432/gis")` → `gdf = gpd.read_postgis("SELECT ward_id, ward_name, geom FROM ph_qgis_wards", eng, geom_col="geom")` → `gdf.to_postgis("core_wards", eng, if_exists="replace", index=False)`.'
            }
          },
          {
            heading: 'Ví dụ 1: Kiểm tra kích thước WKB Hex cho Shapely',
            example: {
              title: 'Xuất độ dài WKB Hex và EWKT cho fac_id IN (1, 2, 3)',
              sql: `SELECT fac_id, fac_name,\n  length(encode(ST_AsBinary(geom), 'hex'))::int AS hex_len,\n  ST_AsEWKT(geom) AS ewkt\nFROM facilities\nWHERE fac_id IN (1, 2, 3)\nORDER BY fac_id ASC;`,
              output: {
                cols: ['fac_id', 'fac_name', 'hex_len', 'ewkt'],
                rows: [
                  [1, 'BV Nhi Đồng 2', 42, 'SRID=4326;POINT(106.7015 10.7803)'],
                  [2, 'BV Nhân Dân Gia Định', 42, 'SRID=4326;POINT(106.7105 10.8005)'],
                  [3, 'THPT Lê Quý Đôn', 42, 'SRID=4326;POINT(106.6955 10.7785)']
                ]
              }
            }
          },
          {
            heading: 'Ví dụ 2: Tạo SQL Function tham số hóa chống SQL Injection',
            example: {
              title: 'Hàm ph_fn_pois_in_bbox lọc khung trung tâm Quận 1',
              sql: `CREATE OR REPLACE FUNCTION ph_fn_pois_in_bbox(\n  xmin FLOAT, ymin FLOAT, xmax FLOAT, ymax FLOAT\n)\nRETURNS TABLE(fac_id INT, fac_name TEXT, category TEXT)\nLANGUAGE sql STABLE AS $$\n  SELECT f.fac_id, f.fac_name, f.category\n  FROM facilities f\n  WHERE f.is_active = 1\n    AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\n    AND f.geom && ST_MakeEnvelope(xmin, ymin, xmax, ymax, 4326)\n  ORDER BY f.fac_id ASC;\n$$;\n\nSELECT * FROM ph_fn_pois_in_bbox(106.690, 10.770, 106.705, 10.785);`,
              output: {
                cols: ['fac_id', 'fac_name', 'category'],
                rows: [
                  [1, 'BV Nhi Đồng 2', 'hospital'],
                  [3, 'THPT Lê Quý Đôn', 'school'],
                  [4, 'Chợ Bến Thành', 'market'],
                  [5, 'Nhà thờ Đức Bà', 'landmark'],
                  [6, 'Hồ Con Rùa', 'landmark'],
                  [11, 'Cửa hàng Biên Giới', 'store']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Một `Point 2D` mã hóa bằng `encode(ST_AsBinary(geom), \'hex\')` luôn có độ dài bao nhiêu ký tự Hex?',
          code: 'SELECT length(encode(ST_AsBinary(geom), \'hex\')) FROM facilities WHERE fac_id = 1; -- __ ký tự',
          answer: '42',
          hint: '21 byte × 2 ký tự hex mỗi byte.',
          explain: 'Chuẩn WKB cho Point 2D gồm 1 byte endian + 4 byte type + 8 byte X + 8 byte Y = 21 bytes = `42` ký tự hex.'
        },
        practice: {
          prompt: 'Xuất bảng phẳng cho Python từ `facilities` (`fac_id IN (1, 2, 3)`): `fac_id`, `fac_name`, `wkb_hex_len` (`length(encode(ST_AsBinary(geom), \'hex\'))::int`) và `ewkt` (`ST_AsEWKT(geom)`).',
          starter: "SELECT fac_id, fac_name\nFROM facilities\nWHERE fac_id IN (1, 2, 3)\nORDER BY fac_id ASC;",
          hint: 'Dùng `encode(ST_AsBinary(geom), \'hex\')` và `ST_AsEWKT(geom)`.',
          sql: `SELECT fac_id, fac_name,\n  length(encode(ST_AsBinary(geom), 'hex'))::int AS wkb_hex_len,\n  ST_AsEWKT(geom) AS ewkt\nFROM facilities\nWHERE fac_id IN (1, 2, 3)\nORDER BY fac_id ASC;`
        }
      },
      {
        id: 'gis-etl-log',
        levelRef: 9,
        sample: 'gis_roadmap',
        title: 'Audit & Metadata (COMMENT ON, pg_description, ph_etl_log)',
        lvl: 'Trung cấp',
        intro: 'Ghi chú trực tiếp metadata vào catalog bằng `COMMENT ON` và ghi log từng batch ETL vào `ph_etl_log` giúp cả team nhìn thấy ngay độ tin cậy của lớp bản đồ trong DBeaver, QGIS hay Airflow.',
        syntax: `COMMENT ON TABLE ph_etl_log IS 'Nhật ký chạy job GIS ETL';\nCOMMENT ON COLUMN ph_etl_log.rejected_cnt IS 'Số dòng bị loại ở bước validate';\n\nSELECT obj_description('ph_etl_log'::regclass, 'pg_class');`,
        sections: [
          {
            heading: 'Ví dụ 1: Ghi metadata vào pg_description & đọc lại',
            example: {
              title: 'Gắn COMMENT ON TABLE và tra cứu qua pg_description',
              sql: `CREATE TEMP TABLE ph_etl_meta (\n  job_name TEXT PRIMARY KEY,\n  total_in INT NOT NULL\n);\nCOMMENT ON TABLE ph_etl_meta IS 'Bảng mẫu ghi nhận metadata GIS ETL';\nCOMMENT ON COLUMN ph_etl_meta.total_in IS 'Tổng số dòng đọc từ nguồn thô';\n\nSELECT obj_description('ph_etl_meta'::regclass, 'pg_class') AS table_comment,\n  col_description('ph_etl_meta'::regclass, 2) AS col2_comment;`,
              output: {
                cols: ['table_comment', 'col2_comment'],
                rows: [
                  ['Bảng mẫu ghi nhận metadata GIS ETL', 'Tổng số dòng đọc từ nguồn thô']
                ]
              }
            }
          },
          {
            heading: 'Ví dụ 2: Ghi audit số dòng vào bảng ph_etl_log',
            example: {
              title: 'Ghi log 1 lần nạp raw_poi_dirty (8 đọc, 5 POINT, 3 bị loại)',
              sql: `CREATE TEMP TABLE ph_etl_log (\n  job_name TEXT,\n  total_in INT,\n  valid_point_cnt INT,\n  rejected_cnt INT\n);\nINSERT INTO ph_etl_log\nSELECT 'raw_poi_load',\n  COUNT(*)::int,\n  COUNT(*) FILTER (WHERE raw_wkt LIKE 'POINT(%')::int,\n  (COUNT(*) - COUNT(*) FILTER (WHERE raw_wkt LIKE 'POINT(%'))::int\nFROM raw_poi_dirty;\n\nSELECT job_name, total_in, valid_point_cnt, rejected_cnt FROM ph_etl_log;`,
              output: {
                cols: ['job_name', 'total_in', 'valid_point_cnt', 'rejected_cnt'],
                rows: [
                  ['raw_poi_load', 8, 5, 3]
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Câu lệnh DDL nào lưu trực tiếp mô tả bảng/cột vào catalog `pg_description` của PostgreSQL?',
          code: '______ TABLE ph_etl_log IS \'Log các batch nạp POI\';',
          answer: 'COMMENT ON',
          hint: 'Hai từ tiếng Anh mang nghĩa "ghi chú trên".',
          explain: '`COMMENT ON TABLE / COLUMN` được DBeaver, pgAdmin, QGIS và các công cụ Data Catalog tự động hiển thị.'
        },
        practice: {
          prompt: 'Tạo bảng tạm `ph_py_etl_log(job_name TEXT, total_in INT, valid_point_cnt INT, rejected_cnt INT)`, nạp 1 dòng audit cho `job_name = \'raw_poi_load\'` từ `raw_poi_dirty` (đếm `POINT(%`), rồi `SELECT` lại cả 4 cột.',
          starter: "CREATE TEMP TABLE ph_py_etl_log (\n  job_name TEXT,\n  total_in INT,\n  valid_point_cnt INT,\n  rejected_cnt INT\n);\n-- INSERT thống kê từ raw_poi_dirty\nSELECT job_name, total_in, valid_point_cnt, rejected_cnt FROM ph_py_etl_log;",
          hint: 'Dùng `COUNT(*) FILTER (WHERE raw_wkt LIKE \'POINT(%\')::int`.',
          sql: `CREATE TEMP TABLE ph_py_etl_log (\n  job_name TEXT,\n  total_in INT,\n  valid_point_cnt INT,\n  rejected_cnt INT\n);\nINSERT INTO ph_py_etl_log\nSELECT 'raw_poi_load',\n  COUNT(*)::int,\n  COUNT(*) FILTER (WHERE raw_wkt LIKE 'POINT(%')::int,\n  (COUNT(*) - COUNT(*) FILTER (WHERE raw_wkt LIKE 'POINT(%'))::int\nFROM raw_poi_dirty;\nSELECT job_name, total_in, valid_point_cnt, rejected_cnt FROM ph_py_etl_log;`
        }
      }
    ]
  },

  /* ======================================================================
   * CHƯƠNG 11 · WebGIS, API, GeoServer & Vector Tiles (5 bài, Level 10)
   * ====================================================================== */
  {
    id: 'ch-gis-11',
    name: 'Chương 11 · WebGIS, API, GeoServer & Vector Tiles',
    summary: 'Xuất GeoJSON RFC 7946 an toàn, lọc Viewport BBox + Pagination + Whitelist, simplify theo mức zoom, sinh MVT Vector Tiles và tổng quan OGC Server.',
    levelRef: 10,
    lessons: [
      {
        id: 'gis-geojson-api',
        levelRef: 10,
        sample: 'gis_roadmap',
        title: 'Xuất Feature & FeatureCollection chuẩn RFC 7946',
        lvl: 'Cơ bản',
        intro: 'Dữ liệu nhỏ–vừa (< 5.000 feature) có thể trả thẳng dưới dạng **GeoJSON `FeatureCollection`** từ SQL. Hai chi tiết hay sai nhất là quên cast `::jsonb` và quên `COALESCE(..., \'[]\'::jsonb)`.',
        syntax: `SELECT jsonb_build_object(\n  'type', 'FeatureCollection',\n  'features', COALESCE(jsonb_agg(\n    jsonb_build_object(\n      'type', 'Feature',\n      'id', zone_id,\n      'geometry', ST_AsGeoJSON(geom, 5)::jsonb,\n      'properties', jsonb_build_object('name', zone_name)\n    ) ORDER BY zone_id ASC\n  ), '[]'::jsonb)\n) AS fc\nFROM flood_zones;`,
        sections: [
          {
            heading: '3 quy tắc vàng khi build GeoJSON bằng PostGIS',
            bullets: [
              '**Cast `ST_AsGeoJSON(geom, 5)::jsonb`**: nếu thiếu `::jsonb`, frontend nhận chuỗi string bị escape và không vẽ được bản đồ!',
              '**`maxdecimaldigits = 5`**: giữ độ chính xác ~1.1m ở xích đạo nhưng giảm 35–45% dung lượng mạng so với mặc định 15 số lẻ.',
              '**Bọc `COALESCE(jsonb_agg(... ORDER BY ...), \'[]\'::jsonb)`**: đảm bảo khi lọc ra 0 kết quả vẫn trả `features: []` chuẩn RFC 7946 thay vì `null` gây crash JS.'
            ]
          },
          {
            heading: 'Ví dụ 1: Đóng gói toàn bộ flood_zones thành FeatureCollection',
            example: {
              title: '1 dòng JSONB sẵn sàng trả thẳng qua REST API',
              sql: `SELECT jsonb_build_object(\n  'type', 'FeatureCollection',\n  'features', COALESCE(jsonb_agg(\n    jsonb_build_object(\n      'type', 'Feature',\n      'id', zone_id,\n      'geometry', ST_AsGeoJSON(geom, 5)::jsonb,\n      'properties', jsonb_build_object(\n        'zone_name', zone_name,\n        'severity', severity,\n        'depth_cm', depth_cm\n      )\n    ) ORDER BY zone_id ASC\n  ), '[]'::jsonb)\n) AS feature_collection\nFROM flood_zones;`
            }
          },
          {
            heading: 'Ví dụ 2: Kiểm thử trường hợp 0 kết quả (Empty-Safe)',
            example: {
              title: 'Lọc category = airport không tồn tại vẫn trả mảng [] hợp lệ',
              sql: `WITH agg AS (\n  SELECT COALESCE(jsonb_agg(\n    jsonb_build_object(\n      'type', 'Feature', 'id', fac_id,\n      'geometry', ST_AsGeoJSON(geom, 5)::jsonb,\n      'properties', jsonb_build_object('name', fac_name)\n    ) ORDER BY fac_id ASC\n  ), '[]'::jsonb) AS feats\n  FROM facilities\n  WHERE is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n    AND category = 'airport'\n)\nSELECT jsonb_build_object('type', 'FeatureCollection', 'features', feats) AS fc,\n  jsonb_array_length(feats)::int AS feature_count\nFROM agg;`,
              output: {
                cols: ['fc', 'feature_count'],
                rows: [
                  ['{"type":"FeatureCollection","features":[]}', 0]
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Hàm SQL nào bọc quanh `jsonb_agg(...)` để bảo đảm trả về mảng `[]` thay vì `NULL` khi không có dòng nào?',
          code: 'SELECT ______(jsonb_agg(f ORDER BY id), \'[]\'::jsonb) FROM facilities WHERE false;',
          answer: 'COALESCE',
          hint: 'Hàm chuẩn SQL trả về giá trị khác NULL đầu tiên.',
          explain: '`COALESCE(jsonb_agg(...), \'[]\'::jsonb)` là lớp bảo vệ bắt buộc cho mọi API trả danh sách GeoJSON.'
        },
        practice: {
          prompt: 'Đóng gói toàn bộ `flood_zones` thành 1 dòng `feature_collection` (`jsonb`) gồm `type = \'FeatureCollection\'` và `features` (mảng an toàn `COALESCE`, sắp xếp `zone_id ASC`, mỗi feature có `zone_name`, `severity`, `depth_cm`).',
          starter: "SELECT jsonb_build_object(\n  'type', 'FeatureCollection',\n  'features', COALESCE(jsonb_agg(\n    -- jsonb_build_object cho từng Feature\n  ), '[]'::jsonb)\n) AS feature_collection\nFROM flood_zones;",
          hint: 'Nhớ `ST_AsGeoJSON(geom, 5)::jsonb` và `ORDER BY zone_id ASC` bên trong `jsonb_agg(...)`.',
          sql: `SELECT jsonb_build_object(\n  'type', 'FeatureCollection',\n  'features', COALESCE(jsonb_agg(\n    jsonb_build_object(\n      'type', 'Feature',\n      'id', zone_id,\n      'geometry', ST_AsGeoJSON(geom, 5)::jsonb,\n      'properties', jsonb_build_object('zone_name', zone_name, 'severity', severity, 'depth_cm', depth_cm)\n    ) ORDER BY zone_id ASC\n  ), '[]'::jsonb)\n) AS feature_collection\nFROM flood_zones;`
        }
      },
      {
        id: 'gis-bbox-pag',
        levelRef: 10,
        sample: 'gis_roadmap',
        title: 'Viewport BBox (ST_MakeEnvelope + &&), Pagination & Whitelist',
        lvl: 'Trung cấp',
        intro: 'Không bao giờ đổ cả bảng 100.000 điểm xuống trình duyệt. Luôn cắt theo khung nhìn người dùng (`&& ST_MakeEnvelope`), phân trang có `ORDER BY` cố định và **whitelist cột** trả ra ngoài.',
        syntax: `SELECT fac_id, fac_name, category\nFROM facilities\nWHERE is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n  AND geom && ST_MakeEnvelope(106.690, 10.770, 106.705, 10.785, 4326)\nORDER BY fac_id ASC\nLIMIT 20 OFFSET 0;`,
        sections: [
          {
            heading: 'Bảo mật & ổn định API bản đồ',
            bullets: [
              '**`&& ST_MakeEnvelope(...)`**: dùng thẳng **GiST Index** để chỉ đọc các điểm nằm trong khung màn hình hiện tại.',
              '**Phân trang ổn định**: luôn kèm `ORDER BY fac_id ASC`; với bảng hàng triệu dòng hãy chuyển sang **Keyset Pagination** (`WHERE fac_id > last_id ORDER BY fac_id LIMIT 20`).',
              '**Whitelist cột tường minh (OWASP API3)**: tránh `to_jsonb(t.*) - \'geom\'` vì cột nhạy cảm mới thêm vào bảng sau này sẽ tự động bị lộ ra API!'
            ]
          },
          {
            heading: 'Ví dụ 1: Lọc Viewport BBox trung tâm Quận 1',
            example: {
              title: 'Lấy đúng 6 tiện ích active nằm trong khung (106.690..106.705, 10.770..10.785)',
              sql: `SELECT fac_id, fac_name, category,\n  ROUND(ST_X(geom)::numeric, 4) AS lon,\n  ROUND(ST_Y(geom)::numeric, 4) AS lat\nFROM facilities\nWHERE is_active = 1\n  AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n  AND geom && ST_MakeEnvelope(106.690, 10.770, 106.705, 10.785, 4326)\nORDER BY fac_id ASC;`,
              output: {
                cols: ['fac_id', 'fac_name', 'category', 'lon', 'lat'],
                rows: [
                  [1, 'BV Nhi Đồng 2', 'hospital', '106.7015', '10.7803'],
                  [3, 'THPT Lê Quý Đôn', 'school', '106.6955', '10.7785'],
                  [4, 'Chợ Bến Thành', 'market', '106.6980', '10.7725'],
                  [5, 'Nhà thờ Đức Bà', 'landmark', '106.6990', '10.7798'],
                  [6, 'Hồ Con Rùa', 'landmark', '106.6920', '10.7827'],
                  [11, 'Cửa hàng Biên Giới', 'store', '106.6980', '10.7820']
                ]
              }
            }
          },
          {
            heading: 'Ví dụ 2: Phân trang trang 2 & kiểm chứng Whitelist JSONB',
            example: {
              title: 'LIMIT 4 OFFSET 4 đảm bảo không trùng/sót giữa các trang',
              sql: `SELECT fac_id, fac_name, category,\n  jsonb_build_object('name', fac_name, 'category', category) ? 'geom' AS leaked_geom\nFROM facilities\nWHERE is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\nORDER BY fac_id ASC\nLIMIT 4 OFFSET 4;`,
              output: {
                cols: ['fac_id', 'fac_name', 'category', 'leaked_geom'],
                rows: [
                  [5, 'Nhà thờ Đức Bà', 'landmark', 'false'],
                  [6, 'Hồ Con Rùa', 'landmark', 'false'],
                  [7, 'Siêu thị Đa Kao', 'store', 'false'],
                  [8, 'Nhà thuốc Q3', 'pharmacy', 'false']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Toán tử bounding-box nào kết hợp với `ST_MakeEnvelope` để tận dụng trực tiếp **GiST Index**?',
          code: 'WHERE geom __ ST_MakeEnvelope(106.690, 10.770, 106.705, 10.785, 4326);',
          answer: '&&',
          hint: 'Hai dấu và liền nhau.',
          explain: 'Toán tử `&&` kiểm tra giao nhau giữa 2 bounding box và là toán tử cốt lõi của GiST R-Tree.'
        },
        practice: {
          prompt: 'Lọc các điểm `facilities` active, non-null, non-empty nằm trong khung BBox `(106.690, 10.770, 106.705, 10.785)` (SRID `4326`), trả về `fac_id`, `fac_name`, `category`, `lon` (4 số lẻ), `lat` (4 số lẻ), sắp xếp `fac_id ASC`.',
          starter: "SELECT fac_id, fac_name, category,\n  ROUND(ST_X(geom)::numeric, 4) AS lon,\n  ROUND(ST_Y(geom)::numeric, 4) AS lat\nFROM facilities\nWHERE is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n-- lọc && ST_MakeEnvelope\nORDER BY fac_id ASC;",
          hint: 'Thêm `AND geom && ST_MakeEnvelope(106.690, 10.770, 106.705, 10.785, 4326)`.',
          sql: `SELECT fac_id, fac_name, category,\n  ROUND(ST_X(geom)::numeric, 4) AS lon,\n  ROUND(ST_Y(geom)::numeric, 4) AS lat\nFROM facilities\nWHERE is_active = 1\n  AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n  AND geom && ST_MakeEnvelope(106.690, 10.770, 106.705, 10.785, 4326)\nORDER BY fac_id ASC;`
        }
      },
      {
        id: 'gis-zoom-gen',
        levelRef: 10,
        sample: 'gis_roadmap',
        title: 'Rút gọn hình học theo mức zoom (ST_SimplifyPreserveTopology)',
        lvl: 'Trung cấp',
        intro: 'Ở mức zoom nhỏ, gửi toàn bộ đỉnh chi tiết làm phình dung lượng JSON mà mắt thường không nhìn thấy. Hãy chiếu sang **`EPSG:3857`** trước khi rút gọn bằng **`ST_SimplifyPreserveTopology`**.',
        syntax: `SELECT road_id,\n  ST_SimplifyPreserveTopology(ST_Transform(geom, 3857), 250) AS geom_z12\nFROM roads;`,
        sections: [
          {
            heading: 'Chiến lược Generalization theo mức Zoom',
            table: {
              headers: ['Mức Zoom', 'Dung sai gợi ý (`EPSG:3857`)', 'Phục vụ'],
              rows: [
                ['`z6 – z9`', '`500 – 2000 m`', 'Nhìn toàn vùng/quốc gia, ưu tiên tải cực nhẹ'],
                ['`z10 – z13`', '`100 – 250 m`', 'Cấp thành phố/quận'],
                ['`z14+`', 'Hình gốc (không simplify)', 'Chi tiết ngõ hẻm, thửa đất']
              ]
            },
            note: {
              kind: 'warn',
              title: 'Tuyệt đối đừng truyền tolerance 250 lên EPSG:4326!',
              text: 'Trên `EPSG:4326`, con số `250` có nghĩa là **250 độ** (lớn hơn nửa trái đất!) khiến cả tuyến đường biến mất hoặc hỏng hoàn toàn. Luôn `ST_Transform(geom, 3857)` trước!'
            }
          },
          {
            heading: 'Ví dụ 1: Rút gọn bảng roads ở mức zoom 12 (tolerance 250m)',
            example: {
              title: 'So sánh số đỉnh trước & sau ST_SimplifyPreserveTopology',
              sql: `WITH simp AS (\n  SELECT road_id, road_name, geom,\n    ST_SimplifyPreserveTopology(ST_Transform(geom, 3857), 250) AS g_simp\n  FROM roads\n)\nSELECT road_id, road_name,\n  ST_NPoints(geom)::int AS pts_raw,\n  ST_NPoints(g_simp)::int AS pts_z12,\n  ST_IsValid(g_simp) AS is_valid_z12\nFROM simp\nORDER BY road_id ASC;`
            }
          },
          {
            heading: 'Ví dụ 2: Đo dung lượng GeoJSON để quyết định chuyển sang MVT',
            example: {
              title: 'So sánh byte UTF-8 của 3 lớp wards, roads, facilities',
              sql: `WITH all_layers AS (\n  SELECT 'wards'::text AS layer_name, geom FROM wards WHERE ST_IsValid(geom)\n  UNION ALL\n  SELECT 'roads'::text, geom FROM roads\n  UNION ALL\n  SELECT 'facilities'::text, geom FROM facilities\n  WHERE is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n)\nSELECT layer_name,\n  COUNT(*)::int AS feature_cnt,\n  SUM(octet_length(ST_AsGeoJSON(geom, 5)))::int AS geojson_bytes,\n  ROUND((SUM(octet_length(ST_AsGeoJSON(geom, 5)))::numeric / NULLIF(COUNT(*), 0)), 1) AS avg_bytes\nFROM all_layers\nGROUP BY layer_name\nORDER BY geojson_bytes DESC, layer_name ASC;`
            }
          }
        ],
        quiz: {
          prompt: 'Trước khi gọi `ST_SimplifyPreserveTopology(..., 250)` theo đơn vị mét Web Mercator, cần `ST_Transform` sang mã SRID nào?',
          code: 'ST_SimplifyPreserveTopology(ST_Transform(geom, ____), 250)',
          answer: '3857',
          hint: 'Hệ tọa độ Web Mercator dùng cho Google Maps/Leaflet/MapLibre.',
          explain: '`EPSG:3857` dùng đơn vị mét giúp đặt dung sai rút gọn `100–250m` dễ kiểm soát và khớp thẳng với hệ Vector Tiles.'
        },
        practice: {
          prompt: 'Chiếu `roads.geom` sang `EPSG:3857`, rút gọn bằng `ST_SimplifyPreserveTopology(..., 250)`, trả về `road_id`, `road_name`, `pts_raw`, `pts_z12`, `is_valid_z12`, sắp xếp `road_id ASC`.',
          starter: "WITH simp AS (\n  SELECT road_id, road_name, geom,\n    -- transform 3857 rồi simplify 250m\n  FROM roads\n)\nSELECT road_id, road_name,\n  ST_NPoints(geom)::int AS pts_raw,\n  ST_NPoints(g_simp)::int AS pts_z12,\n  ST_IsValid(g_simp) AS is_valid_z12\nFROM simp\nORDER BY road_id ASC;",
          hint: 'Viết `ST_SimplifyPreserveTopology(ST_Transform(geom, 3857), 250) AS g_simp`.',
          sql: `WITH simp AS (\n  SELECT road_id, road_name, geom,\n    ST_SimplifyPreserveTopology(ST_Transform(geom, 3857), 250) AS g_simp\n  FROM roads\n)\nSELECT road_id, road_name,\n  ST_NPoints(geom)::int AS pts_raw,\n  ST_NPoints(g_simp)::int AS pts_z12,\n  ST_IsValid(g_simp) AS is_valid_z12\nFROM simp\nORDER BY road_id ASC;`
        }
      },
      {
        id: 'gis-mvt-tiles',
        levelRef: 10,
        sample: 'gis_roadmap',
        title: 'Pipeline Vector Tiles MVT (ST_TileEnvelope, ST_AsMVT)',
        lvl: 'Nâng cao',
        intro: 'Khi dữ liệu lớn (50k–hàng triệu đối tượng), hãy sinh thẳng gói **Mapbox Vector Tile (`.pbf`)** siêu nhẹ từ PostGIS bằng `ST_TileEnvelope` → `ST_AsMVTGeom` → `ST_AsMVT`.',
        syntax: `WITH b AS (SELECT ST_TileEnvelope(12, 3262, 1924) AS env),\nmvt_rows AS (\n  SELECT fac_id, fac_name,\n    ST_AsMVTGeom(ST_Transform(geom, 3857), b.env, 4096, 256, true) AS geom\n  FROM facilities, b\n  WHERE is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n)\nSELECT ST_AsMVT(q, 'facilities', 4096, 'geom') AS tile\nFROM mvt_rows q WHERE q.geom IS NOT NULL;`,
        sections: [
          {
            heading: '3 bước cốt lõi & tọa độ tile TP.HCM ở zoom 12',
            bullets: [
              '**`ST_TileEnvelope(z, x, y)`**: sinh hộp bao `EPSG:3857` cho ô tile. Tâm Quận 1 `(106.7009, 10.7769)` rơi vào tile **`(12, 3262, 1924)`** có `lonMin = 106.69921875` (chứa trực tiếp `fac_id = 1, 2, 10, 14`).',
              '**Tile láng giềng phía tây `(12, 3261, 1924)`** chứa `fac_id = 3, 4, 5, 6, 7, 8, 9, 11, 15`. Vì mép `106.6992` cắt giữa Quận 1 nên luôn đặt **`buffer = 256`** chống đứt đường/nhãn ở viền tile!',
              '**`ST_AsMVTGeom`** chuyển tọa độ sang lưới nguyên `0..4096` với **`SRID = 0`**; phải lọc `WHERE geom IS NOT NULL` trước khi gọi `ST_AsMVT`.',
              '**Multi-layer `.pbf`**: nối nhiều lớp bằng toán tử `bytea` **`||`** (`wards_bytes + fac_bytes = combined_bytes`) để giảm số HTTP request!'
            ]
          },
          {
            heading: 'Ví dụ 1: Kiểm tra hộp bao tile (12, 3262, 1924) & cắt MVTGeom',
            example: {
              title: 'Quan sát SRID = 0 sau khi gọi ST_AsMVTGeom trên tile 3261',
              sql: `WITH b AS (\n  SELECT ST_TileEnvelope(12, 3261, 1924) AS env\n),\npre AS (\n  SELECT r.road_id, r.road_name,\n    ST_AsMVTGeom(ST_Transform(r.geom, 3857), b.env, 4096, 256, true) AS mvt_geom\n  FROM roads r, b\n)\nSELECT road_id, road_name,\n  ST_GeometryType(mvt_geom) AS geom_type,\n  ST_SRID(mvt_geom)::int AS srid_mvt\nFROM pre\nWHERE mvt_geom IS NOT NULL\nORDER BY road_id ASC;`
            }
          },
          {
            heading: 'Ví dụ 2: Ghép 2 lớp wards + facilities thành 1 tile .pbf duy nhất',
            example: {
              title: 'Nối Protobuf bằng || tại tile trung tâm Q.1 (12, 3262, 1924)',
              desc: 'Kích thước nhị phân `.pbf` phụ thuộc phiên bản PostGIS nên không đặt output số byte cố định.',
              sql: `WITH b AS (\n  SELECT ST_TileEnvelope(12, 3262, 1924) AS env\n),\nw_rows AS (\n  SELECT w.ward_id, w.ward_name,\n    ST_AsMVTGeom(ST_Transform(w.geom, 3857), b.env, 4096, 256, true) AS geom\n  FROM wards w, b WHERE ST_IsValid(w.geom)\n),\nf_rows AS (\n  SELECT f.fac_id, f.fac_name, f.category,\n    ST_AsMVTGeom(ST_Transform(f.geom, 3857), b.env, 4096, 256, true) AS geom\n  FROM facilities f, b\n  WHERE f.is_active = 1 AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\n),\nmvt_w AS (\n  SELECT ST_AsMVT(q, 'wards', 4096, 'geom') AS tile FROM w_rows q WHERE q.geom IS NOT NULL\n),\nmvt_f AS (\n  SELECT ST_AsMVT(q, 'facilities', 4096, 'geom') AS tile FROM f_rows q WHERE q.geom IS NOT NULL\n)\nSELECT COALESCE(octet_length(w.tile), 0)::int AS wards_bytes,\n  COALESCE(octet_length(f.tile), 0)::int AS fac_bytes,\n  octet_length(COALESCE(w.tile, ''::bytea) || COALESCE(f.tile, ''::bytea))::int AS combined_bytes\nFROM mvt_w w, mvt_f f;`
            }
          }
        ],
        quiz: {
          prompt: 'Hàm PostGIS nào sinh hộp bao `EPSG:3857` cho một ô bản đồ chuẩn XYZ `(z, x, y)`?',
          code: 'WITH b AS (SELECT ______(12, 3262, 1924) AS env)',
          answer: 'ST_TileEnvelope',
          hint: 'Tile = ô bản đồ, Envelope = hộp bao.',
          explain: '`ST_TileEnvelope(z, x, y)` chuẩn hóa đúng vùng Web Mercator khớp với `ST_AsMVTGeom` và Leaflet/MapLibre.'
        },
        practice: {
          prompt: 'Xây truy vấn Multi-Layer MVT ghép 2 lớp `wards` (`ST_IsValid`) và `facilities` (active, non-null, non-empty) tại tile **`(12, 3262, 1924)`** (`extent = 4096, buffer = 256, clip = true`), trả về `wards_bytes`, `fac_bytes`, `combined_bytes`.',
          starter: "WITH b AS (\n  SELECT ST_TileEnvelope(12, 3262, 1924) AS env\n),\nw_rows AS (\n  SELECT w.ward_id, w.ward_name,\n    ST_AsMVTGeom(ST_Transform(w.geom, 3857), b.env, 4096, 256, true) AS geom\n  FROM wards w, b WHERE ST_IsValid(w.geom)\n)\n-- bổ sung f_rows, mvt_w, mvt_f và nối bytea bằng ||\n;",
          hint: 'Dùng `COALESCE(w.tile, \'\'::bytea) || COALESCE(f.tile, \'\'::bytea)` để tránh kết quả `NULL` nếu 1 lớp rỗng.',
          sql: `WITH b AS (\n  SELECT ST_TileEnvelope(12, 3262, 1924) AS env\n),\nw_rows AS (\n  SELECT w.ward_id, w.ward_name,\n    ST_AsMVTGeom(ST_Transform(w.geom, 3857), b.env, 4096, 256, true) AS geom\n  FROM wards w, b WHERE ST_IsValid(w.geom)\n),\nf_rows AS (\n  SELECT f.fac_id, f.fac_name, f.category,\n    ST_AsMVTGeom(ST_Transform(f.geom, 3857), b.env, 4096, 256, true) AS geom\n  FROM facilities f, b\n  WHERE f.is_active = 1 AND f.geom IS NOT NULL AND NOT ST_IsEmpty(f.geom)\n),\nmvt_w AS (\n  SELECT ST_AsMVT(q, 'wards', 4096, 'geom') AS tile FROM w_rows q WHERE q.geom IS NOT NULL\n),\nmvt_f AS (\n  SELECT ST_AsMVT(q, 'facilities', 4096, 'geom') AS tile FROM f_rows q WHERE q.geom IS NOT NULL\n)\nSELECT COALESCE(octet_length(w.tile), 0)::int AS wards_bytes,\n  COALESCE(octet_length(f.tile), 0)::int AS fac_bytes,\n  octet_length(COALESCE(w.tile, ''::bytea) || COALESCE(f.tile, ''::bytea))::int AS combined_bytes\nFROM mvt_w w, mvt_f f;`
        }
      },
      {
        id: 'gis-ogc-server',
        levelRef: 10,
        sample: 'gis_roadmap',
        title: 'WMS, WFS, WFS-T, WMTS & Template FastAPI / GeoServer',
        lvl: 'Trung cấp',
        intro: 'Ngoài REST GeoJSON và MVT, doanh nghiệp còn giao tiếp bản đồ qua chuẩn **OGC (WMS, WFS, WFS-T, WMTS)** trên GeoServer hoặc bọc API FastAPI/Express trước PostGIS.',
        syntax: `-- Truy vấn lọc kiểu WFS (BBox + category + GeoJSON 5 số lẻ):\nSELECT fac_id, fac_name, category, ST_AsGeoJSON(geom, 5) AS geojson\nFROM facilities\nWHERE is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n  AND geom && ST_MakeEnvelope(106.680, 10.770, 106.715, 10.805, 4326)\n  AND category IN ('hospital', 'school');`,
        sections: [
          {
            heading: 'So sánh 5 giao thức WebGIS phổ biến',
            table: {
              headers: ['Giao thức', 'Trả về', 'Khi nào nên dùng'],
              rows: [
                ['**GeoJSON REST**', 'JSON text', 'Dữ liệu nhỏ–vừa (< 5k features), dễ debug ở web/mobile'],
                ['**MVT Vector Tiles**', '`.pbf` nhị phân', 'Dữ liệu lớn, zoom mượt 60fps & đổi style linh hoạt'],
                ['**WMS**', 'Ảnh PNG/JPEG render ở server', 'Lớp Raster/DEM nặng, kiểm soát chặt style SLD'],
                ['**WFS / WFS-T**', 'GML / GeoJSON (`-T` cho phép sửa)', 'Tải/biên tập vector chuẩn OGC trực tiếp từ QGIS'],
                ['**WMTS**', 'Ảnh tile cache sẵn', 'Basemap ít thay đổi, chịu tải cực cao']
              ]
            },
            note: {
              kind: 'info',
              title: 'Template FastAPI & GeoServer (Server-only)',
              text: 'FastAPI tile endpoint trả `media_type="application/vnd.mapbox-vector-tile"` kèm header `Cache-Control: public, max-age=3600` và gọi SQL **parameterized (`%s`)**. Luôn bật CORS whitelist, giới hạn diện tích BBox tối đa, rate-limit và whitelist cột JSON trước khi publish Internet.'
            }
          },
          {
            heading: 'Ví dụ: Mô phỏng bộ lọc WFS (BBox + thuộc tính) & hàm API',
            example: {
              title: 'Lọc bệnh viện & trường học trong khung Q.1–Q.3–Bình Thạnh',
              sql: `SELECT fac_id, fac_name, category,\n  ST_AsGeoJSON(geom, 5) AS geojson\nFROM facilities\nWHERE is_active = 1\n  AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n  AND geom && ST_MakeEnvelope(106.680, 10.770, 106.715, 10.805, 4326)\n  AND category IN ('hospital', 'school')\nORDER BY fac_id ASC;`
            }
          }
        ],
        quiz: {
          prompt: 'Chuẩn OGC nào trả về **ảnh PNG/JPEG được render sẵn ở server** (hợp với lớp Raster/DEM nặng)?',
          code: 'GET /geoserver/gis/___?service=___&request=GetMap&format=image/png',
          answer: 'WMS',
          hint: 'Web Map Service.',
          explain: '`WMS` (Web Map Service) vẽ sẵn ảnh ở GeoServer; `WFS` mới trả về dữ liệu vector thô (và `WFS-T` hỗ trợ thêm/sửa/xóa).'
        },
        practice: {
          prompt: 'Viết truy vấn kiểu WFS lọc `facilities` active, non-null, non-empty trong BBox `(106.680, 10.770, 106.715, 10.805)` thuộc `category IN (\'hospital\', \'school\')`, trả về `fac_id`, `fac_name`, `category`, `geojson` (`ST_AsGeoJSON(geom, 5)`).',
          starter: "SELECT fac_id, fac_name, category,\n  ST_AsGeoJSON(geom, 5) AS geojson\nFROM facilities\nWHERE is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n-- lọc BBox && và category\nORDER BY fac_id ASC;",
          hint: 'Kết hợp `geom && ST_MakeEnvelope(106.680, 10.770, 106.715, 10.805, 4326)` và `category IN (\'hospital\', \'school\')`.',
          sql: `SELECT fac_id, fac_name, category,\n  ST_AsGeoJSON(geom, 5) AS geojson\nFROM facilities\nWHERE is_active = 1\n  AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n  AND geom && ST_MakeEnvelope(106.680, 10.770, 106.715, 10.805, 4326)\n  AND category IN ('hospital', 'school')\nORDER BY fac_id ASC;`
        }
      }
    ]
  },

  /* ======================================================================
   * CHƯƠNG 12 · Geospatial ETL, Production & Reference (5 bài, Level 11)
   * ====================================================================== */
  {
    id: 'ch-gis-12',
    name: 'Chương 12 · Geospatial ETL, Production & Reference',
    summary: 'Kiến trúc Medallion, Upsert/MERGE idempotent & Watermark, Declarative Partitioning GPS, Spatial Reconciliation/DQ Gate và bảng tra cứu chốt hạ.',
    levelRef: 11,
    lessons: [
      {
        id: 'gis-medallion',
        levelRef: 11,
        sample: 'gis_roadmap',
        title: 'Kiến trúc RAW → QUARANTINE → STAGING → CORE → MART',
        lvl: 'Trung cấp',
        intro: 'Đừng nạp thẳng CSV/WKT bẩn từ đối tác vào bảng bản đồ production. Hãy tách lớp theo **kiến trúc Medallion** để 1 dòng rác không bao giờ làm sập cả batch ETL.',
        syntax: `RAW (append-only, raw_wkt)\n  ├── QUARANTINE (lỗi + dq_reason)\n  └── STAGING (chuẩn hóa, ST_FlipCoordinates, dedup)\n        └── CORE (PK, SRID≠0, GiST, upsert idempotent)\n              └── MART (VIEW / tổng hợp BI & WebGIS)`,
        sections: [
          {
            heading: 'Vai trò từng tầng trong pipeline không gian',
            table: {
              headers: ['Tầng', 'Mục đích', 'Quy tắc thiết kế'],
              rows: [
                ['`RAW`', 'Lưu nguyên bản nguồn (`raw_poi_dirty`)', 'Append-only + `ingested_at`; **không** chặn lỗi cứng để giữ dấu vết'],
                ['`QUARANTINE`', 'Hứng dòng lỗi (`NULL`, `EMPTY`, thiếu SRID, đảo trục, tự cắt)', 'Ghi rõ `dq_reason` để gửi báo cáo về nguồn sửa'],
                ['`STAGING`', 'Chuẩn hóa chuỗi, sửa SRID/đảo trục, `ST_MakeValid`, khử trùng', 'Dùng `DISTINCT ON` theo khóa tự nhiên + `ingested_at DESC`'],
                ['`CORE`', 'Dữ liệu sạch chuẩn duy nhất', '`PRIMARY KEY`, `NOT NULL`, `SRID ≠ 0`, `GiST Index`'],
                ['`MART`', 'Bảng tổng hợp/View cho BI, QGIS & API', 'Chỉ publish khi Spatial DQ Gate đạt `PASS`']
              ]
            }
          },
          {
            heading: 'Ví dụ 1: Cổng kiểm duyệt Quarantine cho raw_poi_dirty',
            example: {
              title: 'Phân loại PASS vs QUARANTINE (guard ST_GeomFromText bằng CASE WHEN)',
              sql: `WITH r AS (\n  SELECT raw_id, poi_name,\n    CASE\n      WHEN raw_wkt IS NULL THEN 'NULL_WKT'\n      WHEN raw_wkt = 'POINT EMPTY' THEN 'EMPTY_GEOM'\n      WHEN raw_wkt NOT LIKE 'POINT(%' THEN 'NON_POINT'\n      WHEN src_srid IS NULL THEN 'MISSING_SRID'\n      WHEN ST_X(ST_GeomFromText(raw_wkt, src_srid)) BETWEEN 8 AND 24\n       AND ST_Y(ST_GeomFromText(raw_wkt, src_srid)) BETWEEN 102 AND 110 THEN 'SWAPPED_LATLON'\n      ELSE 'OK'\n    END AS dq_reason\n  FROM raw_poi_dirty\n)\nSELECT raw_id, poi_name,\n  CASE WHEN dq_reason = 'OK' THEN 'PASS' ELSE 'QUARANTINE' END AS dq_status,\n  dq_reason\nFROM r\nORDER BY raw_id ASC;`,
              output: {
                cols: ['raw_id', 'poi_name', 'dq_status', 'dq_reason'],
                rows: [
                  [1, '  Quán Cà Phê Q1 ', 'PASS', 'OK'],
                  [2, 'Quán Cà Phê Q1', 'PASS', 'OK'],
                  [3, 'Điểm Đảo LatLon Lỗi', 'QUARANTINE', 'SWAPPED_LATLON'],
                  [4, 'Điểm Thiếu SRID', 'QUARANTINE', 'MISSING_SRID'],
                  [5, 'Điểm NULL WKT', 'QUARANTINE', 'NULL_WKT'],
                  [6, 'Điểm Empty Demo', 'QUARANTINE', 'EMPTY_GEOM'],
                  [7, 'Polygon Tự Cắt', 'QUARANTINE', 'NON_POINT'],
                  [8, 'Nhà Sách Nguyễn Huệ', 'PASS', 'OK']
                ]
              }
            }
          },
          {
            heading: 'Ví dụ 2: Chạy trọn STAGING → CORE → MART thu nhỏ',
            example: {
              title: 'Khử trùng 4 POI sạch và tổng hợp Mart theo category',
              sql: `CREATE TEMP TABLE ph_stg_poi AS\nSELECT DISTINCT ON (TRIM(poi_name))\n  TRIM(poi_name) AS poi_name,\n  LOWER(TRIM(category)) AS category,\n  CASE\n    WHEN ST_X(g) BETWEEN 8 AND 24 AND ST_Y(g) BETWEEN 102 AND 110 THEN ST_FlipCoordinates(g)\n    ELSE g\n  END AS geom\nFROM (\n  SELECT raw_id, poi_name, category, ingested_at,\n    ST_GeomFromText(raw_wkt, COALESCE(src_srid, 4326)) AS g\n  FROM raw_poi_dirty\n  WHERE raw_wkt LIKE 'POINT(%'\n) s\nORDER BY TRIM(poi_name) ASC, ingested_at DESC, raw_id DESC;\n\nCREATE TEMP TABLE ph_mart_poi_cat AS\nSELECT category, COUNT(*)::int AS poi_cnt\nFROM ph_stg_poi\nGROUP BY category;\n\nSELECT category, poi_cnt FROM ph_mart_poi_cat ORDER BY category ASC;`,
              output: {
                cols: ['category', 'poi_cnt'],
                rows: [
                  ['bookstore', 1],
                  ['cafe', 1],
                  ['store', 2]
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Tầng nào trong kiến trúc Medallion giữ riêng các dòng lỗi (`NULL`, sai SRID, đảo trục) kèm `dq_reason` để không làm gãy batch?',
          code: 'RAW -> ______ (lỗi + dq_reason) & STAGING -> CORE -> MART',
          answer: 'QUARANTINE',
          hint: 'Tiếng Anh nghĩa là "khu cách ly".',
          explain: 'Đẩy bản ghi lỗi sang `QUARANTINE` giúp pipeline giữ nguyên SLA và dễ đối chiếu báo lại cho đội cung cấp dữ liệu.'
        },
        practice: {
          prompt: 'Phân loại `raw_poi_dirty` thành `PASS` vs `QUARANTINE` theo thứ tự ưu tiên: `NULL_WKT`, `EMPTY_GEOM`, `NON_POINT`, `MISSING_SRID`, `SWAPPED_LATLON`, `OK` (nhớ guard `ST_GeomFromText` trong `CASE WHEN`!), trả về `raw_id`, `poi_name`, `dq_status`, `dq_reason`.',
          starter: "WITH r AS (\n  SELECT raw_id, poi_name,\n    CASE\n      WHEN raw_wkt IS NULL THEN 'NULL_WKT'\n      -- bổ sung 4 nhánh còn lại\n      ELSE 'OK'\n    END AS dq_reason\n  FROM raw_poi_dirty\n)\nSELECT raw_id, poi_name,\n  CASE WHEN dq_reason = 'OK' THEN 'PASS' ELSE 'QUARANTINE' END AS dq_status,\n  dq_reason\nFROM r\nORDER BY raw_id ASC;",
          hint: 'Kiểm `EMPTY_GEOM`, `NON_POINT`, `MISSING_SRID` trước khi gọi `ST_GeomFromText(raw_wkt, src_srid)`.',
          sql: `WITH r AS (\n  SELECT raw_id, poi_name,\n    CASE\n      WHEN raw_wkt IS NULL THEN 'NULL_WKT'\n      WHEN raw_wkt = 'POINT EMPTY' THEN 'EMPTY_GEOM'\n      WHEN raw_wkt NOT LIKE 'POINT(%' THEN 'NON_POINT'\n      WHEN src_srid IS NULL THEN 'MISSING_SRID'\n      WHEN ST_X(ST_GeomFromText(raw_wkt, src_srid)) BETWEEN 8 AND 24\n       AND ST_Y(ST_GeomFromText(raw_wkt, src_srid)) BETWEEN 102 AND 110 THEN 'SWAPPED_LATLON'\n      ELSE 'OK'\n    END AS dq_reason\n  FROM raw_poi_dirty\n)\nSELECT raw_id, poi_name,\n  CASE WHEN dq_reason = 'OK' THEN 'PASS' ELSE 'QUARANTINE' END AS dq_status,\n  dq_reason\nFROM r\nORDER BY raw_id ASC;`
        }
      },
      {
        id: 'gis-upsert-merge',
        levelRef: 11,
        sample: 'gis_roadmap',
        title: 'ON CONFLICT DO UPDATE (IS DISTINCT FROM), MERGE INTO & Watermark',
        lvl: 'Nâng cao',
        intro: 'Pipeline chạy lại 2 lần trên cùng một batch **không được phép sinh bản sao hay dead tuple rác**. Hãy kết hợp `ON CONFLICT ... IS DISTINCT FROM`, `MERGE INTO` và `Watermark` nguyên tử.',
        syntax: `INSERT INTO core_poi (poi_id, poi_name, geom)\nSELECT poi_id, poi_name, geom FROM stg_poi\nON CONFLICT (poi_id) DO UPDATE SET\n  poi_name = EXCLUDED.poi_name,\n  geom = EXCLUDED.geom\nWHERE core_poi.poi_name IS DISTINCT FROM EXCLUDED.poi_name\n   OR core_poi.geom IS DISTINCT FROM EXCLUDED.geom;`,
        sections: [
          {
            heading: '3 mẫu nạp Idempotent sống còn',
            bullets: [
              '**`IS DISTINCT FROM`** trong `DO UPDATE`: ngăn PostgreSQL ghi lại dòng giống hệt (tránh phình MVCC dead tuples & tăng `version` sai!).',
              '**`MERGE INTO` (PG15+)**: gộp đủ 3 nhánh CDC `I` (Insert), `U` (Update), `D` (Delete) trong 1 câu lệnh nguyên tử.',
              '**Watermark `GREATEST(last_ts, MAX(ingested_at))`**: cập nhật bằng `RETURNING ingested_at` của dữ liệu vừa nạp xong — **cấm dùng `NOW()`** vì sẽ bỏ sót dữ liệu về muộn!'
            ]
          },
          {
            heading: 'Ví dụ 1: Upsert chống MVCC Bloat bằng IS DISTINCT FROM',
            example: {
              title: 'Dòng 1 không đổi giữ version = 1; dòng 2 đổi tọa độ lên version = 2',
              sql: `CREATE TEMP TABLE ph_poi_upsert (\n  poi_id INT PRIMARY KEY, poi_name TEXT, version INT, geom geometry(Point, 4326)\n);\nINSERT INTO ph_poi_upsert VALUES\n  (1, 'Shop A', 1, ST_SetSRID(ST_MakePoint(106.700, 10.775), 4326)),\n  (2, 'Shop B', 1, ST_SetSRID(ST_MakePoint(106.705, 10.780), 4326));\n\nINSERT INTO ph_poi_upsert (poi_id, poi_name, version, geom) VALUES\n  (1, 'Shop A', 1, ST_SetSRID(ST_MakePoint(106.700, 10.775), 4326)),\n  (2, 'Shop B', 1, ST_SetSRID(ST_MakePoint(106.706, 10.781), 4326)),\n  (3, 'Shop C', 1, ST_SetSRID(ST_MakePoint(106.710, 10.785), 4326))\nON CONFLICT (poi_id) DO UPDATE SET\n  poi_name = EXCLUDED.poi_name,\n  geom = EXCLUDED.geom,\n  version = ph_poi_upsert.version + 1\nWHERE ph_poi_upsert.poi_name IS DISTINCT FROM EXCLUDED.poi_name\n   OR ph_poi_upsert.geom IS DISTINCT FROM EXCLUDED.geom;\n\nSELECT poi_id, poi_name, version FROM ph_poi_upsert ORDER BY poi_id ASC;`,
              output: {
                cols: ['poi_id', 'poi_name', 'version'],
                rows: [
                  [1, 'Shop A', 1],
                  [2, 'Shop B', 2],
                  [3, 'Shop C', 1]
                ]
              }
            }
          },
          {
            heading: 'Ví dụ 2: Đồng bộ CDC (I / U / D) bằng 1 câu MERGE INTO',
            example: {
              title: 'Cập nhật id=1, xóa id=2, chèn id=4 trong 1 lệnh duy nhất',
              sql: `CREATE TEMP TABLE ph_tgt_poi (poi_id INT PRIMARY KEY, poi_name TEXT, geom geometry(Point, 4326));\nINSERT INTO ph_tgt_poi VALUES\n  (1, 'POI 1 Cũ', ST_SetSRID(ST_MakePoint(106.700, 10.770), 4326)),\n  (2, 'POI 2', ST_SetSRID(ST_MakePoint(106.701, 10.771), 4326)),\n  (3, 'POI 3', ST_SetSRID(ST_MakePoint(106.702, 10.772), 4326));\n\nCREATE TEMP TABLE ph_cdc_poi (poi_id INT PRIMARY KEY, op TEXT, poi_name TEXT, geom geometry(Point, 4326));\nINSERT INTO ph_cdc_poi VALUES\n  (1, 'U', 'POI 1 Mới', ST_SetSRID(ST_MakePoint(106.705, 10.775), 4326)),\n  (2, 'D', NULL, NULL),\n  (4, 'I', 'POI 4', ST_SetSRID(ST_MakePoint(106.710, 10.780), 4326));\n\nMERGE INTO ph_tgt_poi t\nUSING ph_cdc_poi s ON t.poi_id = s.poi_id\nWHEN MATCHED AND s.op = 'D' THEN DELETE\nWHEN MATCHED AND s.op = 'U' THEN UPDATE SET poi_name = s.poi_name, geom = s.geom\nWHEN NOT MATCHED AND s.op = 'I' THEN INSERT (poi_id, poi_name, geom) VALUES (s.poi_id, s.poi_name, s.geom);\n\nSELECT poi_id, poi_name FROM ph_tgt_poi ORDER BY poi_id ASC;`,
              output: {
                cols: ['poi_id', 'poi_name'],
                rows: [
                  [1, 'POI 1 Mới'],
                  [3, 'POI 3'],
                  [4, 'POI 4']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Mệnh đề so sánh an toàn với `NULL` nào gắn ở `WHERE` của `ON CONFLICT DO UPDATE` để tránh ghi dead tuple khi dữ liệu không đổi?',
          code: 'WHERE target.geom ______ EXCLUDED.geom',
          answer: 'IS DISTINCT FROM',
          hint: '3 từ tiếng Anh nghĩa là "khác biệt so với" (kể cả khi 1 bên là NULL).',
          explain: '`IS DISTINCT FROM` coi `NULL` bằng `NULL` và khác mọi giá trị không rỗng, giúp tránh update thừa làm phình bảng.'
        },
        practice: {
          prompt: 'Bước Extract Incremental: lấy các dòng trong `raw_poi_dirty` mới hơn mốc `last_ts` của job `\'poi_inc\'` trong `gis_watermark`, trả về `raw_id`, `poi_name`, `category`, `raw_wkt`, `src_srid`, `ingested_at` (`raw_id ASC`).',
          starter: "SELECT raw_id, poi_name, category, raw_wkt, src_srid, ingested_at\nFROM raw_poi_dirty\n-- lọc > last_ts của 'poi_inc'\nORDER BY raw_id ASC;",
          hint: 'Dùng `WHERE ingested_at > (SELECT last_ts FROM gis_watermark WHERE job_name = \'poi_inc\')`.',
          sql: `SELECT raw_id, poi_name, category, raw_wkt, src_srid, ingested_at\nFROM raw_poi_dirty\nWHERE ingested_at > (SELECT last_ts FROM gis_watermark WHERE job_name = 'poi_inc')\nORDER BY raw_id ASC;`
        }
      },
      {
        id: 'gis-partition-gis',
        levelRef: 11,
        sample: 'gis_roadmap',
        title: 'Declarative Partitioning cho GPS (RANGE), Pruning & GiST lan truyền',
        lvl: 'Nâng cao',
        intro: 'Với bảng GPS/IoT hàng trăm triệu dòng, chia **Declarative `RANGE` Partition** theo thời gian giúp cắt bỏ nhanh partition thừa (**Pruning**), xóa dữ liệu cũ tức thì và tự động lan truyền `GiST Index` xuống từng phân vùng con.',
        syntax: `CREATE TABLE ph_pings_part (\n  ping_id INT NOT NULL,\n  recorded_at TIMESTAMPTZ NOT NULL,\n  geom geometry(Point, 4326) NOT NULL,\n  PRIMARY KEY (ping_id, recorded_at) -- bắt buộc chứa partition key!\n) PARTITION BY RANGE (recorded_at);`,
        sections: [
          {
            heading: '3 quy tắc vàng khi vận hành Partition PostGIS',
            bullets: [
              '**`PRIMARY KEY` / `UNIQUE`** bắt buộc phải chứa cột `partition key` (`recorded_at`).',
              '**`GiST` tự lan truyền**: tạo 1 index `USING gist (geom)` trên bảng cha → PostgreSQL tự tạo GiST con cho mọi partition hiện tại và tương lai!',
              '**Partition Pruning đòi hỏi SARGable**: lọc `recorded_at >= TIMESTAMPTZ \'...\' AND recorded_at < TIMESTAMPTZ \'...\'` — cấm bọc `recorded_at::date` hay `EXTRACT(...)`!'
            ],
            note: {
              kind: 'tip',
              title: 'Retention Zero-Downtime (PG14+)',
              text: 'Thay vì `DELETE` hàng triệu dòng cũ gây bão dead tuples, chạy `ALTER TABLE pings DETACH PARTITION pings_2025_01 CONCURRENTLY;` rồi `DROP TABLE` mất vài mili-giây!'
            }
          },
          {
            heading: 'Ví dụ 1: Chia 3.000 delivery_pings vào 3 khung 6 giờ UTC',
            example: {
              title: 'Kiểm chứng phân bố chính xác bằng tableoid::regclass',
              sql: `CREATE TEMP TABLE ph_pings_part (\n  ping_id INT NOT NULL,\n  shipper_id INT NOT NULL,\n  recorded_at TIMESTAMPTZ NOT NULL,\n  geom geometry(Point, 4326) NOT NULL,\n  PRIMARY KEY (ping_id, recorded_at)\n) PARTITION BY RANGE (recorded_at);\n\nCREATE TEMP TABLE ph_pings_part_06_12 PARTITION OF ph_pings_part\n  FOR VALUES FROM ('2026-03-01 06:00:00+00') TO ('2026-03-01 12:00:00+00');\nCREATE TEMP TABLE ph_pings_part_12_18 PARTITION OF ph_pings_part\n  FOR VALUES FROM ('2026-03-01 12:00:00+00') TO ('2026-03-01 18:00:00+00');\nCREATE TEMP TABLE ph_pings_part_18_24 PARTITION OF ph_pings_part\n  FOR VALUES FROM ('2026-03-01 18:00:00+00') TO ('2026-03-02 00:00:00+00');\nCREATE TEMP TABLE ph_pings_part_def PARTITION OF ph_pings_part DEFAULT;\n\nINSERT INTO ph_pings_part (ping_id, shipper_id, recorded_at, geom)\nSELECT ping_id, shipper_id, recorded_at, geom FROM delivery_pings;\n\nSELECT tableoid::regclass::text AS part_name, COUNT(*)::int AS cnt\nFROM ph_pings_part\nGROUP BY 1\nORDER BY 1 ASC;`,
              output: {
                cols: ['part_name', 'cnt'],
                rows: [
                  ['ph_pings_part_06_12', 1199],
                  ['ph_pings_part_12_18', 1440],
                  ['ph_pings_part_18_24', 361]
                ]
              }
            }
          },
          {
            heading: 'Ví dụ 2: Tạo GiST Index trên bảng cha tự lan truyền xuống con',
            example: {
              title: 'Kiểm chứng pruning & kế thừa GiST index ở partition con',
              sql: `CREATE TEMP TABLE ph_dp_pt (\n  ping_id INT NOT NULL,\n  recorded_at TIMESTAMPTZ NOT NULL,\n  geom geometry(Point, 4326) NOT NULL,\n  PRIMARY KEY (ping_id, recorded_at)\n) PARTITION BY RANGE (recorded_at);\nCREATE TEMP TABLE ph_dp_pt_h1 PARTITION OF ph_dp_pt\n  FOR VALUES FROM ('2026-03-01 06:00:00+00') TO ('2026-03-01 12:00:00+00');\nCREATE TEMP TABLE ph_dp_pt_h2 PARTITION OF ph_dp_pt\n  FOR VALUES FROM ('2026-03-01 12:00:00+00') TO ('2026-03-02 00:00:00+00');\n\nCREATE INDEX idx_ph_dp_pt_geom ON ph_dp_pt USING gist (geom);\n\nSELECT c.relname AS part_name,\n  EXISTS (\n    SELECT 1 FROM pg_indexes i\n    WHERE i.tablename = c.relname AND i.indexdef ILIKE '%USING gist%'\n  ) AS has_gist\nFROM pg_inherits inh\nJOIN pg_class c ON c.oid = inh.inhrelid\nWHERE inh.inhparent = 'ph_dp_pt'::regclass\nORDER BY part_name ASC;`,
              output: {
                cols: ['part_name', 'has_gist'],
                rows: [
                  ['ph_dp_pt_h1', 'true'],
                  ['ph_dp_pt_h2', 'true']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Chiến lược chia partition nào phù hợp nhất với bảng GPS/IoT theo cột thời gian `recorded_at`?',
          code: 'CREATE TABLE pings (...) ______ (recorded_at);',
          answer: 'PARTITION BY RANGE',
          hint: '3 từ tiếng Anh nghĩa là "phân vùng theo khoảng".',
          explain: '`PARTITION BY RANGE (recorded_at)` hỗ trợ tối đa Partition Pruning theo khoảng nửa mở và xóa nhanh dữ liệu hết hạn.'
        },
        practice: {
          prompt: 'Tạo bảng tạm `ph_pings_part` chia `PARTITION BY RANGE (recorded_at)` gồm 3 partition 6 giờ (`06–12`, `12–18`, `18–24` ngày `2026-03-01 UTC`) + `DEFAULT`, nạp toàn bộ `delivery_pings`, rồi đếm dòng theo `tableoid::regclass::text AS part_name`.',
          starter: "CREATE TEMP TABLE ph_pings_part (\n  ping_id INT NOT NULL,\n  shipper_id INT NOT NULL,\n  recorded_at TIMESTAMPTZ NOT NULL,\n  geom geometry(Point, 4326) NOT NULL,\n  PRIMARY KEY (ping_id, recorded_at)\n) PARTITION BY RANGE (recorded_at);\n-- tạo 4 partition con và INSERT từ delivery_pings\nSELECT tableoid::regclass::text AS part_name, COUNT(*)::int AS cnt\nFROM ph_pings_part\nGROUP BY 1 ORDER BY 1 ASC;",
          hint: 'Kỳ vọng đúng 3 nhóm: `1199`, `1440`, `361`.',
          sql: `CREATE TEMP TABLE ph_pings_part (\n  ping_id INT NOT NULL,\n  shipper_id INT NOT NULL,\n  recorded_at TIMESTAMPTZ NOT NULL,\n  geom geometry(Point, 4326) NOT NULL,\n  PRIMARY KEY (ping_id, recorded_at)\n) PARTITION BY RANGE (recorded_at);\nCREATE TEMP TABLE ph_pings_part_06_12 PARTITION OF ph_pings_part\n  FOR VALUES FROM ('2026-03-01 06:00:00+00') TO ('2026-03-01 12:00:00+00');\nCREATE TEMP TABLE ph_pings_part_12_18 PARTITION OF ph_pings_part\n  FOR VALUES FROM ('2026-03-01 12:00:00+00') TO ('2026-03-01 18:00:00+00');\nCREATE TEMP TABLE ph_pings_part_18_24 PARTITION OF ph_pings_part\n  FOR VALUES FROM ('2026-03-01 18:00:00+00') TO ('2026-03-02 00:00:00+00');\nCREATE TEMP TABLE ph_pings_part_def PARTITION OF ph_pings_part DEFAULT;\nINSERT INTO ph_pings_part (ping_id, shipper_id, recorded_at, geom)\nSELECT ping_id, shipper_id, recorded_at, geom FROM delivery_pings;\nSELECT tableoid::regclass::text AS part_name, COUNT(*)::int AS cnt\nFROM ph_pings_part\nGROUP BY 1 ORDER BY 1 ASC;`
        }
      },
      {
        id: 'gis-dq-reconcile',
        levelRef: 11,
        sample: 'gis_roadmap',
        title: 'Spatial Reconciliation (FULL OUTER JOIN) & Spatial DQ Gate',
        lvl: 'Nâng cao',
        intro: 'Đối soát số dòng thôi là chưa đủ với GIS — tọa độ vẫn có thể lệch cả trăm mét do transform sai CRS. Dùng **`FULL OUTER JOIN` + `NOT ST_Equals` + `drift_m`** và gắn **DQ Gate** chặn publish khi lỗi.',
        syntax: `FROM src s\nFULL OUTER JOIN tgt t ON s.fac_id = t.fac_id\nWHERE t.fac_id IS NULL\n   OR s.fac_id IS NULL\n   OR NOT ST_Equals(s.geom, t.geom);`,
        sections: [
          {
            heading: 'Ví dụ 1: Đối soát nguồn vs đích (phát hiện thiếu, thừa & trôi tọa độ)',
            example: {
              title: 'Bắt fac_id 15 (thiếu), 99 (thừa) và 4 (lệch +0.001° kinh)',
              desc: 'Cột `drift_m` tính bằng khoảng cách trắc địa nên không đặt output cố định.',
              sql: `WITH src AS (\n  SELECT fac_id, geom FROM facilities\n  WHERE is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom)\n),\ntgt AS (\n  SELECT fac_id,\n    CASE WHEN fac_id = 4 THEN ST_Translate(geom, 0.001, 0) ELSE geom END AS geom\n  FROM src WHERE fac_id <> 15\n  UNION ALL\n  SELECT 99, ST_SetSRID(ST_MakePoint(106.720, 10.780), 4326)\n)\nSELECT\n  CASE\n    WHEN t.fac_id IS NULL THEN 'MISSING_IN_CORE'\n    WHEN s.fac_id IS NULL THEN 'EXTRA_IN_CORE'\n    ELSE 'GEOM_DRIFT'\n  END AS status,\n  COALESCE(s.fac_id, t.fac_id) AS fac_id,\n  CASE\n    WHEN s.geom IS NOT NULL AND t.geom IS NOT NULL\n    THEN ROUND(ST_Distance(s.geom::geography, t.geom::geography)::numeric, 1)\n  END AS drift_m\nFROM src s\nFULL OUTER JOIN tgt t ON s.fac_id = t.fac_id\nWHERE t.fac_id IS NULL OR s.fac_id IS NULL OR NOT ST_Equals(s.geom, t.geom)\nORDER BY status ASC, fac_id ASC;`
            }
          },
          {
            heading: 'Ví dụ 2: Spatial DQ Gate (Circuit Breaker trước khi publish Mart)',
            example: {
              title: 'Bảng kiểm tra 4 điều kiện PASS/FAIL tự động trên gis_roadmap',
              sql: `WITH checks AS (\n  SELECT 'wards_valid'::text AS check_name,\n    COUNT(*)::int AS bad_cnt FROM wards WHERE NOT ST_IsValid(geom)\n  UNION ALL\n  SELECT 'fac_null_geom'::text,\n    COUNT(*)::int FROM facilities\n    WHERE is_active = 1 AND (geom IS NULL OR ST_IsEmpty(geom))\n  UNION ALL\n  SELECT 'flood_srid_4326'::text,\n    COUNT(*)::int FROM flood_zones WHERE ST_SRID(geom) <> 4326\n  UNION ALL\n  SELECT 'pings_has_gist'::text,\n    CASE WHEN EXISTS (\n      SELECT 1 FROM pg_indexes\n      WHERE schemaname = 'public' AND tablename = 'delivery_pings'\n        AND indexdef ILIKE '%USING gist%'\n    ) THEN 0 ELSE 1 END\n)\nSELECT check_name, bad_cnt,\n  CASE WHEN bad_cnt = 0 THEN 'PASS' ELSE 'FAIL' END AS gate_status\nFROM checks\nORDER BY check_name ASC;`,
              output: {
                cols: ['check_name', 'bad_cnt', 'gate_status'],
                rows: [
                  ['fac_null_geom', 1, 'FAIL'],
                  ['flood_srid_4326', 0, 'PASS'],
                  ['pings_has_gist', 1, 'FAIL'],
                  ['wards_valid', 1, 'FAIL']
                ]
              }
            }
          }
        ],
        quiz: {
          prompt: 'Hàm PostGIS nào kiểm tra hai hình học ở nguồn và đích có **trùng khớp hoàn toàn về mặt không gian** (không chỉ so chuỗi binary) hay không?',
          code: 'WHERE t.fac_id IS NULL OR s.fac_id IS NULL OR NOT ______(s.geom, t.geom);',
          answer: 'ST_Equals',
          hint: 'Khác với `=` (chỉ so bounding box/binary) — hàm này so đẳng trị hình học.',
          explain: '`ST_Equals(a, b)` bắt đúng lệch tọa độ dù thứ tự đỉnh đa giác hay hướng đường bị đổi khác.'
        },
        practice: {
          prompt: 'Xây bảng **Spatial DQ Gate** gồm 4 check: `wards_valid`, `fac_null_geom`, `flood_srid_4326`, `pings_has_gist`, trả về `check_name`, `bad_cnt`, `gate_status` (`PASS` khi `bad_cnt = 0`, ngược lại `FAIL`), sắp xếp `check_name ASC`.',
          starter: "WITH checks AS (\n  SELECT 'wards_valid'::text AS check_name, COUNT(*)::int AS bad_cnt FROM wards WHERE NOT ST_IsValid(geom)\n  -- nối thêm 3 nhánh UNION ALL\n)\nSELECT check_name, bad_cnt,\n  CASE WHEN bad_cnt = 0 THEN 'PASS' ELSE 'FAIL' END AS gate_status\nFROM checks\nORDER BY check_name ASC;",
          hint: 'Check `pings_has_gist` trả `0` nếu `pg_indexes` có `USING gist` trên `delivery_pings`, ngược lại `1`.',
          sql: `WITH checks AS (\n  SELECT 'wards_valid'::text AS check_name,\n    COUNT(*)::int AS bad_cnt FROM wards WHERE NOT ST_IsValid(geom)\n  UNION ALL\n  SELECT 'fac_null_geom'::text,\n    COUNT(*)::int FROM facilities\n    WHERE is_active = 1 AND (geom IS NULL OR ST_IsEmpty(geom))\n  UNION ALL\n  SELECT 'flood_srid_4326'::text,\n    COUNT(*)::int FROM flood_zones WHERE ST_SRID(geom) <> 4326\n  UNION ALL\n  SELECT 'pings_has_gist'::text,\n    CASE WHEN EXISTS (\n      SELECT 1 FROM pg_indexes\n      WHERE schemaname = 'public' AND tablename = 'delivery_pings'\n        AND indexdef ILIKE '%USING gist%'\n    ) THEN 0 ELSE 1 END\n)\nSELECT check_name, bad_cnt,\n  CASE WHEN bad_cnt = 0 THEN 'PASS' ELSE 'FAIL' END AS gate_status\nFROM checks\nORDER BY check_name ASC;`
        }
      },
      {
        id: 'gis-ref-cheatsheet',
        levelRef: 11,
        sample: 'gis_roadmap',
        title: 'Bảng tra cứu nhanh hàm PostGIS & Top 10 bẫy đi làm',
        lvl: 'Cơ bản',
        intro: 'Trang tổng hợp cuối giáo trình để tra nhanh nhóm hàm cốt lõi, né 10 cái bẫy kinh điển và soát lại checklist Go-Live trước khi đưa PostGIS lên Production.',
        sections: [
          {
            heading: 'Tra cứu nhanh theo nhóm tác vụ',
            table: {
              headers: ['Nhóm', 'Hàm / Toán tử chủ lực'],
              rows: [
                ['**Kiểm tra & Sửa lỗi**', '`ST_IsValid`, `ST_IsValidDetail`, `ST_MakeValid`, `ST_CollectionExtract(..., 3)`, `ST_IsEmpty`, `ST_FlipCoordinates`'],
                ['**Đo đạc & CRS**', '`ST_Transform(g, 32648/3857)`, `::geography`, `ST_Area`, `ST_Length`, `ST_Distance`, `ST_Perimeter`'],
                ['**Overlay & Quan hệ**', '`ST_Covers`, `ST_Intersects`, `ST_Overlaps`, `ST_Disjoint`, `ST_Intersection`, `ST_Union`, `ST_Subdivide`'],
                ['**Index & KNN**', '`USING gist`, `((geom::geography))`, `SP-GiST`, `BRIN`, `&&`, `ST_DWithin`, `<->`, `EXPLAIN (ANALYZE, BUFFERS)`'],
                ['**3D & LRS**', '`ST_Force3D`, `ST_Force2D`, `ST_3DDistance`, `ST_3DIntersects`, `ST_LineLocatePoint`, `ST_LineSubstring`, `ST_AddMeasure`, `ST_LocateAlong`'],
                ['**WebGIS & MVT**', '`ST_AsGeoJSON(g, 5)::jsonb`, `ST_MakeEnvelope`, `ST_SimplifyPreserveTopology`, `ST_TileEnvelope`, `ST_AsMVTGeom`, `ST_AsMVT`'],
                ['**ETL & Production**', '`CASE WHEN` guard, `DISTINCT ON`, `ON CONFLICT ... IS DISTINCT FROM`, `MERGE INTO`, `PARTITION BY RANGE`, `ST_Equals`']
              ]
            }
          },
          {
            heading: 'Top 10 bẫy PostGIS hay gặp nhất khi đi làm',
            table: {
              headers: ['#', 'Bẫy', 'Cách phòng tránh'],
              rows: [
                ['1', 'Đo khoảng cách/diện tích ra **độ** trên `4326`', 'Cast `::geography` hoặc `ST_Transform(..., 32648)`'],
                ['2', 'Đảo thứ tự `(Lat, Lon)` khi tạo điểm', 'Luôn `(X = Lon, Y = Lat)`; bắt đảo trục & `ST_FlipCoordinates`'],
                ['3', 'Viết `WHERE ST_Distance(a, b) <= r`', 'Đổi sang `ST_DWithin(a, b, r)` để ăn GiST Index'],
                ['4', 'Dùng `ST_Contains` làm sót điểm trên biên', 'Dùng `ST_Covers` khi gán đơn/tiện ích vào phường'],
                ['5', 'Đánh GiST `(geom)` nhưng query `geom::geography`', 'Tạo Expression GiST `((geom::geography))`'],
                ['6', 'Đẩy thẳng `ST_MakeValid` vào cột `Polygon`', 'Bọc `ST_Multi(ST_CollectionExtract(ST_MakeValid(g), 3))`'],
                ['7', 'Quên `::jsonb` sau `ST_AsGeoJSON`', 'Luôn `ST_AsGeoJSON(geom, 5)::jsonb`'],
                ['8', 'Trả `features: null` khi lọc rỗng', 'Bọc `COALESCE(jsonb_agg(...), \'[]\'::jsonb)`'],
                ['9', 'Parse `raw_wkt` không guard `CASE WHEN`', 'Kiểm `NULL`, `EMPTY`, `NON_POINT`, `MISSING_SRID` trước'],
                ['10', 'Dùng `NOW()` làm watermark / thiếu `IS DISTINCT FROM`', 'Tiến watermark bằng `MAX(ingested_at)` sau `RETURNING`']
              ]
            },
            note: {
              kind: 'info',
              title: 'Checklist Go-Live Hạ tầng (Docker / Airflow / PgBouncer)',
              text: '1) Docker `postgis/postgis:16-3.4` + volume bền vững. 2) `PgBouncer` chế độ `transaction` cho API đọc tải cao. 3) DAG Airflow chuẩn: `extract_raw >> validate_quarantine >> transform_core >> dq_gate >> refresh_mart`. 4) Backup `pg_dump -Fc` + diễn tập `pg_restore -j 4`. 5) Tách role least-privilege: `etl_writer`, `api_reader`, `qgis_analyst`. 6) Kiểm tra `PK`, `SRID ≠ 0`, `GiST`, `ANALYZE`, `autovacuum` và cảnh báo DQ.'
            }
          },
          {
            heading: 'Ví dụ: Bảng Health & Freshness toàn kho gis_roadmap',
            example: {
              title: 'Dashboard giám sát số dòng, dòng hợp lệ và độ tươi dữ liệu',
              desc: 'Cột `latest_ts` hiển thị theo định dạng timestamp runtime nên không đặt output cố định.',
              sql: `WITH rep AS (\n  SELECT 'delivery_pings'::text AS layer,\n    COUNT(*)::int AS total_rows,\n    COUNT(*) FILTER (WHERE geom IS NOT NULL AND NOT ST_IsEmpty(geom))::int AS valid_rows,\n    MAX(recorded_at)::text AS latest_ts\n  FROM delivery_pings\n  UNION ALL\n  SELECT 'facilities'::text,\n    COUNT(*)::int,\n    COUNT(*) FILTER (WHERE is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom))::int,\n    NULL::text\n  FROM facilities\n  UNION ALL\n  SELECT 'raw_poi_dirty'::text,\n    COUNT(*)::int,\n    COUNT(*) FILTER (WHERE CASE\n      WHEN raw_wkt LIKE 'POINT(%' AND src_srid IS NOT NULL\n      THEN NOT (ST_X(ST_GeomFromText(raw_wkt, src_srid)) BETWEEN 8 AND 24\n                AND ST_Y(ST_GeomFromText(raw_wkt, src_srid)) BETWEEN 102 AND 110)\n      ELSE false\n    END)::int,\n    MAX(ingested_at)::text\n  FROM raw_poi_dirty\n  UNION ALL\n  SELECT 'wards'::text,\n    COUNT(*)::int,\n    COUNT(*) FILTER (WHERE ST_IsValid(geom))::int,\n    NULL::text\n  FROM wards\n)\nSELECT layer, total_rows, valid_rows,\n  (total_rows - valid_rows)::int AS dirty_rows,\n  latest_ts\nFROM rep\nORDER BY layer ASC;`
            }
          }
        ],
        quiz: {
          prompt: 'Hàm nào luôn được chọn thay cho `ST_Distance <= r` trong `WHERE` để truy vấn bán kính tận dụng GiST Index?',
          code: 'WHERE ______(geom::geography, hub::geography, 1000);',
          answer: 'ST_DWithin',
          hint: 'Nhớ quy tắc vàng số 3 ở bảng Top 10 bẫy phía trên.',
          explain: '`ST_DWithin` là công cụ số 1 giữ hiệu năng Spatial Query ổn định từ bảng nghìn dòng lên hàng chục triệu dòng.'
        },
        practice: {
          prompt: 'Viết báo cáo Health & Freshness cho 4 bảng `delivery_pings`, `facilities`, `raw_poi_dirty` (nhớ guard `ST_GeomFromText` trong `CASE WHEN`!) và `wards`, trả về `layer`, `total_rows`, `valid_rows`, `dirty_rows`, `latest_ts` (`layer ASC`).',
          starter: "WITH rep AS (\n  SELECT 'delivery_pings'::text AS layer,\n    COUNT(*)::int AS total_rows,\n    COUNT(*) FILTER (WHERE geom IS NOT NULL AND NOT ST_IsEmpty(geom))::int AS valid_rows,\n    MAX(recorded_at)::text AS latest_ts\n  FROM delivery_pings\n  -- bổ sung facilities, raw_poi_dirty, wards\n)\nSELECT layer, total_rows, valid_rows,\n  (total_rows - valid_rows)::int AS dirty_rows,\n  latest_ts\nFROM rep\nORDER BY layer ASC;",
          hint: 'Với `raw_poi_dirty`, đặt `CASE WHEN raw_wkt LIKE \'POINT(%\' AND src_srid IS NOT NULL THEN NOT (...) ELSE false END`.',
          sql: `WITH rep AS (\n  SELECT 'delivery_pings'::text AS layer,\n    COUNT(*)::int AS total_rows,\n    COUNT(*) FILTER (WHERE geom IS NOT NULL AND NOT ST_IsEmpty(geom))::int AS valid_rows,\n    MAX(recorded_at)::text AS latest_ts\n  FROM delivery_pings\n  UNION ALL\n  SELECT 'facilities'::text,\n    COUNT(*)::int,\n    COUNT(*) FILTER (WHERE is_active = 1 AND geom IS NOT NULL AND NOT ST_IsEmpty(geom))::int,\n    NULL::text\n  FROM facilities\n  UNION ALL\n  SELECT 'raw_poi_dirty'::text,\n    COUNT(*)::int,\n    COUNT(*) FILTER (WHERE CASE\n      WHEN raw_wkt LIKE 'POINT(%' AND src_srid IS NOT NULL\n      THEN NOT (ST_X(ST_GeomFromText(raw_wkt, src_srid)) BETWEEN 8 AND 24\n                AND ST_Y(ST_GeomFromText(raw_wkt, src_srid)) BETWEEN 102 AND 110)\n      ELSE false\n    END)::int,\n    MAX(ingested_at)::text\n  FROM raw_poi_dirty\n  UNION ALL\n  SELECT 'wards'::text,\n    COUNT(*)::int,\n    COUNT(*) FILTER (WHERE ST_IsValid(geom))::int,\n    NULL::text\n  FROM wards\n)\nSELECT layer, total_rows, valid_rows,\n  (total_rows - valid_rows)::int AS dirty_rows,\n  latest_ts\nFROM rep\nORDER BY layer ASC;`
        }
      }
    ]
  }
];
