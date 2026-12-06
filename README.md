# SQLab — Web SQL Studio chuẩn VS Code ngay trên trình duyệt

**SQLab** là phòng thí nghiệm & trình soạn thảo SQL chạy **100% phía trình duyệt** (không cần cài đặt server hay phần mềm database trên máy), thiết kế theo phong cách **VS Code Workbench** với trải nghiệm gõ code mượt mà, bộ chủ đề dịu mắt, hiệu ứng Power Mode / chuột tùy biến, cùng công cụ trực quan hóa dữ liệu (**Bảng CRUD**, **Biểu đồ SVG**, **Sơ đồ ERD**, **Bản đồ PostGIS**).

---

## Mục lục

1. [Cách mở và sử dụng nhanh](#-1-cách-mở-và-sử-dụng-nhanh)
2. [Các ngôn ngữ & Engine CSDL hỗ trợ](#-2-các-ngôn-ngữ--engine-csdl-hỗ-trợ)
3. [Giao diện VS Code Workbench](#-3-giao-diện-vs-code-workbench)
4. [Trình soạn thảo SQL & Bảng phím tắt](#-4-trình-soạn-thảo-sql--bảng-phím-tắt)
5. [Hiệu ứng gõ chữ & rê chuột (VS Code FX)](#-5-hiệu-ứng-gõ-chữ--rê-chuột-vs-code-fx)
6. [Chủ đề dịu mắt & Bố cục màn hình](#-6-chủ-đề-dịu-mắt--bố-cục-màn-hình)
7. [Dữ liệu mẫu 1 chạm & Nhập CSV thành bảng](#-7-dữ-liệu-mẫu-1-chạm--nhập-csv-thành-bảng)
8. [Bảng kết quả tương tác (CRUD & Xuất dữ liệu)](#-8-bảng-kết-quả-tương-tác-crud--xuất-dữ-liệu)
9. [Biểu đồ nhanh (Quick Chart SVG)](#-9-biểu-đồ-nhanh-quick-chart-svg)
10. [Sơ đồ quan hệ bảng (ERD Diagram)](#-10-sơ-đồ-quan-hệ-bảng-erd-diagram)
11. [Bản đồ không gian PostGIS & Kiểm tra SRID](#-11-bản-đồ-không-gian-postgis--kiểm-tra-srid)
12. [Quản lý Database, Chuột phải nhanh, Đổi Engine, Lịch sử & Sao lưu](#12-quản-lý-database-chuột-phải-nhanh-đổi-engine-lịch-sử--sao-lưu)
13. [Không gian làm bài tập SQL (Đề bài & Câu hỏi tích hợp)](#-13-không-gian-làm-bài-tập-sql-đề-bài--câu-hỏi-tích-hợp)
14. [Sổ tay Kiến thức & Thực hành SQL Data Engineer (`F2`)](#-14-sổ-tay-kiến-thức--thực-hành-sql-data-engineer-f2)
15. [Data Engineering Workbench (`Visual EXPLAIN`, `Profiler`, `Lineage DAG`, `CDC/Incremental`)](#-15-data-engineering-workbench-visual-explain-profiler-lineage-dag-cdc)

---

## 1. Cách mở và sử dụng nhanh

- **Chạy offline ngay lập tức (SQLite):** Mở trực tiếp file `index.html` bằng trình duyệt (Chrome, Edge, Firefox...). Engine SQLite WebAssembly được nhúng sẵn nên hoạt động hoàn toàn không cần Internet.
- **Chạy đầy đủ cả 5 Engine (PostgreSQL, PostGIS, DuckDB, MySQL):** Mở thư mục dự án qua một HTTP server cục bộ để trình duyệt cho phép tải CDN ESM và chạy Web Worker:
  ```bash
  # Cách 1: Dùng Python
  python -m http.server 8080

  # Cách 2: Dùng Node.js
  npx serve .
  ```
  Sau đó truy cập `http://localhost:8080`.
- **Dữ liệu tự lưu:** Mọi bảng, dữ liệu, tab code, lịch sử thao tác, mẫu đã lưu và cài đặt giao diện đều được tự động lưu vào `IndexedDB` và `localStorage` của trình duyệt.

---

## 2. Các ngôn ngữ & Engine CSDL hỗ trợ

Bấm nút **`+`** cạnh ô chọn Database trên thanh tiêu đề để tạo database theo một trong **5 ngôn ngữ / engine** chạy trực tiếp trong trình duyệt:

| Engine | Công nghệ nền | Điểm mạnh & cú pháp đặc trưng | Lưu ý |
| :--- | :--- | :--- | :--- |
| **SQLite** | `sql.js` (WASM nhúng sẵn) | Nhẹ, bật tức thì, hỗ trợ `PRAGMA`, CTE, Window Functions, Trigger, lệnh nhanh `.tables`, `.schema`, `.indexes` | Chạy 100% offline, kể cả mở bằng `file://` |
| **PostgreSQL** | `@electric-sql/pglite` (WASM) | PostgreSQL thật trên trình duyệt: `SERIAL`, `IDENTITY`, `JSONB`, mảng `ARRAY`, `FILTER`, `LATERAL`, `DISTINCT ON`, `PL/pgSQL`, lệnh `psql` (`\dt`, `\d`, `\dv`, `\df`) | Cần Internet lần đầu (~16 MB), sau đó trình duyệt cache |
| **PostgreSQL + PostGIS** | `PGlite + PostGIS` (WASM) | Hỗ trợ `geometry`, `geography`, các hàm `ST_*`, kiểm tra bẫy hệ tọa độ `SRID 4326`, vẽ trực tiếp bản đồ Leaflet | Cần Internet lần đầu (~35 MB), mở qua HTTP/HTTPS |
| **DuckDB (OLAP)** | `@duckdb/duckdb-wasm` | Phân tích dữ liệu tốc độ cao: `SUMMARIZE`, `GROUP BY ALL`, `QUALIFY`, `PIVOT` / `UNPIVOT`, `* EXCLUDE (...)`, `LIST`, `STRUCT`, `MEDIAN`, `QUANTILE_CONT` | Cần mở qua HTTP server (`localhost`/web) do Web Worker |
| **MySQL / JS-SQL** | `AlaSQL` (ESM) | Hỗ trợ cú pháp kiểu MySQL: `AUTO_INCREMENT`, `REGEXP`, `SHOW TABLES`, `SHOW COLUMNS`, `IFNULL`, `IF(...)`, `CONCAT`, `LIMIT offset, count` | Nhẹ (~200 KB), cần mạng lần đầu để nạp CDN |

---

## 3. Giao diện VS Code Workbench

Giao diện được tổ chức theo cấu trúc chuẩn IDE:

- **Title Bar (Thanh trên cùng):**
  - Chọn / Tạo (`+`) / Đổi tên / Xóa Database kèm huy hiệu Engine.
  - **Thanh tìm kiếm & Bảng lệnh (`Ctrl+Shift+P` / `F1`)** ở giữa: tìm nhanh bất kỳ lệnh nào, chuyển chủ đề, hoặc nhảy thẳng tới bảng/cột.
  - **4 nút Bố cục màn hình**, ô bật/tắt **Giao dịch an toàn**, nút **Mẫu**, **CSV**, **Chia sẻ**, **Sao lưu**, **Hiệu ứng FX**, **Chủ đề**, **Phím tắt**.
- **Activity Bar (Thanh icon dọc ngoài cùng bên trái):**
  - `Cấu trúc` (Explorer): cây Schema → Bảng / View / Hàm / Trigger / Index kèm bộ lọc và menu chuột phải. Bấm lại icon đang chọn để thu gọn/mở rộng nhanh Sidebar.
  - `Lịch sử` & `Đã lưu ★`: xem lại các câu lệnh đã chạy hoặc các truy vấn mẫu đã đánh dấu sao.
  - `Học & Cú pháp mẫu`: thư viện mẫu SQL phân theo đúng Engine đang mở, bấm 1 lần để chèn vào editor.
  - Nút ẩn/hiện khung kết quả bên dưới (`Ctrl+J`) và nút mở Bảng lệnh (`Ctrl+Shift+P`).
- **2 Khung soạn thảo song song (`Script` bên trái & `Truy vấn` bên phải):**
  - Mỗi khung hỗ trợ tối đa **14 tab**, mở dữ liệu bảng ngay thành tab bên trái.
  - **Bấm đúp vào tên tab** để đổi tên trực tiếp tại chỗ; **bấm chuột giữa** hoặc bấm `×` để đóng tab.
  - Kéo các thanh chia giữa Sidebar (`#sres`), giữa 2 khung code (`#vres`) và giữa code với kết quả (`#hres`) để tùy chỉnh kích thước tùy ý.
- **Status Bar (Thanh trạng thái dưới đáy):**
  - Hiển thị nhanh: Tên Database, trạng thái `Giao dịch an toàn`, tổng số **lỗi / cảnh báo** (bấm để mở tab `Vấn đề`), thông báo lưu dữ liệu, vị trí con trỏ `Dòng X, Cột Y` (bấm để tới dòng `Ctrl+G`), số ký tự đang bôi đen, trạng thái `Wrap`, cỡ chữ (`13px`), chế độ `FX` đang bật và **Đồng hồ tập trung / Pomodoro (`25:00`)** (bấm để chạy/tạm dừng, chuột phải để đổi chế độ đếm xuôi hoặc đặt lại).

---

## 4. Trình soạn thảo SQL & Bảng phím tắt

Trình soạn thảo hỗ trợ đầy đủ các tính năng quen thuộc của VS Code:
- **Gợi ý thông minh (IntelliSense) + Inline Ghost Text:** Tự gợi ý theo ngữ cảnh (`ten_bang.cot`, sau `FROM`/`JOIN`/`INTO`/`TRUNCATE`/`FROM tbl1, ...`, điều kiện **`JOIN ... ON` theo khóa ngoại / cột khớp**, toán tử sau `WHERE`, bí danh cột `AS` trong `ORDER BY`/`GROUP BY`/`HAVING`/`QUALIFY`), hỗ trợ đầy đủ **bảng & cột tự đặt** gồm **multi-CTE `WITH ... AS (...)`** (kể cả `SELECT *` kế thừa cột, hàm lồng ngoặc như `ROUND(x, 2)`), **Subquery có bí danh** `FROM (SELECT ...) sub`, và **bảng/view mới viết trong `CREATE TABLE/VIEW`** ngay trước khi bấm Chạy; tô sáng chữ khớp, và hiển thị **chữ gợi ý mờ (Ghost Text)** ngay tại con trỏ (nhấn `Tab` hoặc `→` ở cuối dòng để nhận nhanh).
- **Hover Docs & Signature Help:** Rê chuột lên tên bảng để xem nhanh danh sách cột & kiểu dữ liệu; rê lên tên hàm để xem giải thích; khi gõ bên trong `HAM(...)` sẽ hiện nhắc tham số ngay cạnh con trỏ.
- **Kiểm tra lỗi trực tiếp & Overview Ruler:** Tự phân tích cú pháp bằng chính Engine đang dùng, gạch sóng đỏ/vàng, chấm lỗi ở lề số dòng, hiện vạch đánh dấu trên thanh cuộn bên phải (bấm vạch để nhảy tới dòng) và gom toàn bộ vào tab **Vấn đề**.
- **Highlight dòng hiện tại, khớp ngoặc & tự đóng cặp:** Tự động làm nổi dòng đang đặt con trỏ, tô sáng cặp ngoặc `(...)` / `[...]`, tự đóng `(`, `[`, `'`, `"` (hoặc bọc quanh đoạn đang bôi đen) và xóa cả cặp khi bấm `Backspace`.

### Bảng phím tắt đầy đủ

| Phím tắt | Chức năng |
| :--- | :--- |
| `Ctrl + Shift + P` hoặc `F1` | Mở **Bảng lệnh nhanh (Command Palette)** |
| `Ctrl + Enter` | Chạy đoạn SQL đang bôi đen (hoặc toàn bộ tab) |
| `F9` hoặc `Ctrl + Alt + Enter` | Chạy riêng **câu lệnh tại vị trí con trỏ** |
| `Ctrl + F` | Mở thanh **Tìm kiếm** trong editor (`Aa`, nguyên từ `ab`, Regex `.*`) |
| `Ctrl + H` | Mở thanh **Tìm kiếm & Thay thế** trong editor |
| `Ctrl + G` | Đi tới dòng bất kỳ (`:số_dòng`) |
| `Shift + Alt + F` | Định dạng (Format) code SQL theo đúng chuẩn Engine |
| `Ctrl + Space` | Bật gợi ý thủ công (IntelliSense) |
| `Ctrl + /` | Bật / tắt chú thích `--` cho dòng hoặc khối đang chọn |
| `Alt + ↑` / `Alt + ↓` | Di chuyển dòng hiện tại (hoặc vùng chọn) lên / xuống |
| `Shift + Alt + ↑` / `Shift + Alt + ↓` | Nhân đôi dòng hiện tại lên trên / xuống dưới |
| `Ctrl + Shift + K` | Xóa dòng hiện tại |
| `Tab` / `Shift + Tab` | Thụt lề / bỏ thụt lề nhiều dòng |
| `Ctrl + D` | Chọn từ đang trỏ, bấm tiếp để nhảy tới lần xuất hiện kế |
| `Ctrl + Shift + L` | Mở nhanh Thay thế cho từ đang chọn |
| `Alt + Z` | Bật / tắt tự xuống dòng (**Word Wrap**) |
| `Alt + Q` | Bật / tắt **cửa sổ nổi Đề bài (Kiểu B)** |
| `Ctrl + =` / `Ctrl + -` / `Ctrl + 0` | Phóng to / thu nhỏ / đặt lại cỡ chữ (`11px`–`20px`) |
| `Ctrl + B` | Thu gọn / mở rộng Sidebar |
| `Ctrl + J` | Thu gọn / mở rộng khung Kết quả bên dưới |
| `Ctrl + S` | Tải tab đang mở thành file `.sql` |

---

## 5. Hiệu ứng gõ chữ & rê chuột (VS Code FX)

Bấm biểu tượng **Cây đũa phép (`✨`)** ở góc trên bên phải hoặc mục **`FX: ...`** trên thanh trạng thái dưới đáy (hoặc dùng `Ctrl+Shift+P` -> gõ `FX`) để chọn và phối hợp tự do:

- **10 hiệu ứng khi gõ chữ (Power Mode) + chế độ `Tắt`:**
  - `Hạt lấp lánh` — Tia hạt nhiều màu đồng bộ chủ đề bắn ra tại con trỏ
  - `Pháo hoa mini` — Chùm sao bùng nổ tỏa tròn mỗi phím gõ
  - `Khói nhẹ` — Làn khói mờ dịu mắt bay lên nhẹ nhàng
  - `Ký tự SQL` — Ký tự vừa gõ và biểu tượng code (`λ`, `◈`, `*`, `;`) bay lên
  - `Sóng lan` — Vòng sóng tròn lan tỏa quanh con trỏ theo nhịp gõ
  - `Hoa giấy` — Các mảnh ruy băng màu xoay nhẹ rơi xuống
  - `Tia lửa` — Đốm sáng ấm bay lượn hữu cơ
  - `Tia sét` — Tia chớp mini phân nhánh tại con trỏ
  - `Đom đóm / Tuyết` — Hạt sáng dịu bay lơ lửng chậm rãi
  - `Tia quét` — Vệt sáng ngang lướt nhanh theo nhịp gõ
- **8 hiệu ứng khi rê chuột / Click + chế độ `Tắt`:**
  - `Đèn rọi Fluent` — Ánh sáng dịu rọi theo con trỏ trên các panel và nút bấm
  - `Cực quang` — Vầng sáng đa sắc dịu chuyển động mượt quanh con trỏ
  - `Đuôi sao băng` — Dải lụa sáng mượt uốn lượn theo đường di chuyển chuột
  - `Bụi tiên` — Ngôi sao nhỏ lấp lánh rơi phía sau con trỏ
  - `Hào quang & Sóng click` — Vòng sáng nhẹ quanh trỏ chuột + gợn sóng lan khi click
  - `Bong bóng nổi` — Bong bóng trong suốt nổi nhẹ theo chuột
  - `Mạng tinh thể` — Các hạt lơ lửng tự nối đường tơ mảnh với con trỏ chuột
  - `Xoáy hút từ` — Các hạt nhỏ xoay quỹ đạo quanh con trỏ
- **Tùy chỉnh bổ sung:**
  - **Mức độ:** `Dịu nhẹ` (mặc định, ít chói), `Vừa`, `Rực rỡ`.
  - **Combo & Dòng sáng:** Bộ đếm nhịp gõ (`15× COMBO`) nổi ở cạnh con trỏ và vệt nhấn sáng dòng đang sửa (`Dòng sáng`).

---

## 6. Chủ đề dịu mắt & Bố cục màn hình

Bấm biểu tượng **Bảng màu** ở góc phải để chọn trong **13 chủ đề được cân chỉnh độ tương phản**:
- **Nhóm Tối (8 chủ đề ít mỏi mắt ban đêm):**
  - `VS Code Dark+` (mặc định) · `Nord Bắc Âu` · `Tokyo Night` · `Dracula` · `Gruvbox Ấm` · `Rừng dịu (Everforest)` · `Catppuccin Mocha` · `Đêm sâu (Midnight)`
- **Nhóm Sáng (5 chủ đề nền dịu, không chói trắng):**
  - `Giấy ấm (Warm Paper)` · `Solarized Cát` · `Rosé Dawn` · `Sáng dịu (Ocean)` · `Bạc hà (Emerald)`

**5 bố cục màn hình** ở thanh trên:
1. **Chuẩn:** Script (trái) | Truy vấn (phải), Kết quả bên dưới.
2. **Tập trung:** Ẩn khung Script để có không gian tối đa viết truy vấn.
3. **Kết quả | Bản đồ:** Chia đôi khung dưới (dành cho PostGIS).
4. **Code | Bản đồ:** Chia đôi khung trên giữa Editor và Bản đồ (dành cho PostGIS).
5. **Bài tập (Đề bài | Truy vấn):** Thế chỗ khung Script bên trái bằng khung Đề bài (Kiểu A).

---

## 7. Dữ liệu mẫu 1 chạm & Nhập CSV thành bảng

### Dữ liệu mẫu (Playground)
- Bấm nút **`Mẫu`** trên thanh trên cùng (hoặc chọn ngay trong hộp thoại **Tạo database mới**, hoặc bấm ở màn hình trống trong Sidebar):
  - **Quản lý Sinh viên & Môn học:** 4 bảng có khóa chính/khóa ngoại (`khoa`, `sinh_vien`, `mon_hoc`, `dang_ky`) — phù hợp thử `JOIN`, `GROUP BY`, và **Sơ đồ ERD**.
  - **Bán hàng & Doanh thu:** 4 bảng (`khach_hang`, `san_pham`, `don_hang`, `chi_tiet_don`) — phù hợp thử **Biểu đồ nhanh** và các hàm phân tích **DuckDB**.
  - **Địa điểm & Quận TP.HCM (PostGIS):** Tự tạo bảng điểm + vùng đa giác `SRID 4326` để trải nghiệm **Bản đồ Leaflet**.

### Nhập file CSV / TSV thành bảng
1. Bấm nút **`CSV`** trên thanh trên cùng (hoặc gõ `CSV` trong `Ctrl+Shift+P`).
2. Chọn file `.csv` / `.tsv` từ máy hoặc dán trực tiếp nội dung CSV vào khung nhập.
3. Công cụ tự nhận diện dấu ngăn cách (`,`, `;`, `Tab`), tự chuẩn hóa tên cột và suy luận kiểu dữ liệu (`INTEGER`, `REAL`/`DOUBLE`, `TEXT`), cho xem trước 8 dòng đầu trước khi bấm **Nhập vào database**.

---

## 8. Bảng kết quả tương tác (CRUD & Xuất dữ liệu)

- **Lọc, Sắp xếp, Phân trang & Thống kê cột:** Gõ vào ô `Lọc nhanh...` để lọc tức thì mọi cột; bấm tiêu đề cột để sắp xếp tăng/giảm; **chuột phải vào tiêu đề cột** để xem bảng thống kê nhanh (`Distinct`, `NULL`, `Min`, `Max`, `Avg`, `Sum`, Top 3 giá trị phổ biến); bấm nút phóng to (`#bMax`) ở góc phải khung dưới để mở rộng bảng kết quả 70% chiều cao màn hình.
- **Sửa trực tiếp trong bảng (`UPDATE`):** Khi xem dữ liệu bảng hoặc chạy `SELECT` trên một bảng có khóa chính (`PK`), **bấm đúp vào ô** để sửa giá trị (`Enter` để xác nhận, gõ `NULL` để đặt null), rồi bấm **Lưu N thay đổi**.
- **Thêm dòng mới (`INSERT`):** Bấm **`+ Thêm dòng`** trên thanh công cụ bảng để mở form nhập theo từng cột.
- **Xem & Xóa bản ghi (`DELETE`):** Bấm vào **số thứ tự dòng (`#`)** bên trái để mở hộp thoại xem toàn bộ các cột của dòng đó, đồng thời có nút **Xóa dòng này** (xác nhận an toàn trước khi chạy `DELETE`).
- **Ghim kết quả (`📌 Ghim`):** Khi chạy truy vấn xong, bấm **`Ghim`** ở thanh chip kết quả để lưu lại bảng kết quả hiện tại (tối đa 6 bản ghim) nhằm đối chiếu trước/sau khi sửa câu truy vấn.
- **Xuất 8 định dạng:** Bấm `Xuất ▾` để tải về `CSV (.csv)`, `JSON (.json)`, `Excel (.xlsx)`, `Markdown (.md)`, `Lệnh INSERT (.sql)`, `Sao chép TSV` (dán thẳng vào Excel/Google Sheets), và `GeoJSON (.geojson)` / `KML (.kml)` khi có cột hình học.

---

## 9. Biểu đồ nhanh (Quick Chart SVG)

Chuyển sang tab **`Biểu đồ`** ở khung dưới sau khi chạy một truy vấn `SELECT`:
- Chọn loại biểu đồ: **Cột (Bar)**, **Đường (Line)**, hoặc **Tròn / Donut (Pie)**.
- Chọn cột **Nhãn (X)**, cột **Giá trị (Y)** và phép gộp (**Không gộp**, **Tổng SUM**, **Trung bình AVG**, **Đếm COUNT**).
- Rê chuột vào cột, điểm hoặc lát cắt để xem giá trị chính xác và tỷ lệ `%`.
- Bấm **`Tải SVG`** để tải file ảnh vector chất lượng cao.

---

## 10. Sơ đồ quan hệ bảng (ERD Diagram)

Chuyển sang tab **`Sơ đồ ERD`** ở khung dưới để xem cấu trúc trực quan của database đang mở:
- Tự động đọc khóa chính (`PK`), khóa ngoại (`FK`) và vẽ đường nối cong giữa các bảng.
- Bật/tắt **`Gợi ý liên kết theo tên cột`** để tự nối thêm các cột dạng `ten_bang_id` ngay cả khi chưa khai báo ràng buộc `FOREIGN KEY`.
- **Kéo thả tự do** từng thẻ bảng để sắp xếp bố cục, bấm **`Tự sắp xếp`**, **`Chỉ hiện khóa`**, phóng to/thu nhỏ (`Zoom`), bấm nút ▶ trên thẻ bảng để `SELECT *`, bấm đúp tiêu đề bảng để mở **Table Inspector**, hoặc bấm **`Tải SVG`** để lưu sơ đồ.

---

## 11. Bản đồ không gian PostGIS & Kiểm tra SRID

Khi sử dụng database loại **PostgreSQL + PostGIS**:
- Kết quả chứa cột `geometry`, `geography` hoặc chuỗi WKT / EWKT / GeoJSON hợp lệ (như `ST_AsText(geom)`) sẽ tự động hiển thị trên tab **`Bản đồ`** (Leaflet).
- Hỗ trợ hiển thị **nhiều cột hình học cùng lúc** với màu riêng biệt, bật/tắt từng lớp trong hộp chú giải, bấm vào hình để xem popup thuộc tính và chọn **6 lớp nền** (OpenStreetMap, Sáng Carto, Tối Carto, Vệ tinh Esri, Địa hình OpenTopoMap, hoặc Không nền để làm việc offline).
- **Cảnh báo bẫy hệ tọa độ (`gis-lint`):** Nếu bạn dùng `ST_Distance`, `ST_Area`, `ST_Buffer`, `ST_DWithin`... trực tiếp trên dữ liệu `geometry` hệ `4326` (tính bằng độ thay vì mét) hoặc ghép 2 hình khác SRID, editor sẽ tự gạch vàng và nhắc chuyển sang `::geography` hoặc `ST_Transform`.

---

## 12. Quản lý Database, Chuột phải nhanh, Đổi Engine, Lịch sử & Sao lưu

- **Menu chuột phải toàn diện (Context Menu):**
  - **Chuột phải vào Database** (nút gốc trong Explorer, thanh chọn database ở header, hoặc tên database ở thanh Status Bar): mở nhanh **Tạo mới**, **Đổi tên**, **Đổi ngôn ngữ / Engine...**, **Nhân bản database**, **Nạp dữ liệu mẫu**, **Nhập CSV**, **Xem ERD**, **Làm mới**, **Copy tên**, **Sao lưu / Chia sẻ**, **Làm trống tất cả bảng**, **Xóa database**.
  - **Chuột phải vào Schema / Bảng / View / Cột / Trigger / Index / Function:** xem dữ liệu, mở Inspector, `SELECT *`, `COUNT(*)`, tạo mẫu `INSERT INTO...`, chèn tên cột, `GROUP BY cột COUNT(*)`, lọc `IS NULL`, copy DDL / danh sách cột, xóa bảng/index/trigger.
  - **Chuột phải vào Tab Editor & Mục Lịch sử / Đã lưu:** đổi tên tab, nhân đôi tab, tải `.sql`, đóng tab khác, mở lại/chạy/lưu mẫu `★`/xóa lịch sử.
- **Đổi ngôn ngữ / Engine ngay trên Database đang mở:** Chọn **Đổi ngôn ngữ / Engine...** (chuột phải DB hoặc Command Palette `Ctrl+Shift+P`), chọn engine đích (**SQLite**, **PostgreSQL**, **PostGIS**, **DuckDB**, **MySQL**) và bật/tắt tùy chọn **Tự chuyển bảng & dữ liệu sang engine mới** (giữ nguyên toàn bộ tab Script/Truy vấn, lịch sử và đề bài).
- **Giao dịch an toàn (`Auto ROLLBACK`):** Khi bật (mặc định), toàn bộ cụm câu lệnh được bọc trong `BEGIN ... COMMIT`. Nếu lỗi xảy ra ở bất kỳ câu nào giữa chừng, hệ thống tự `ROLLBACK` để dữ liệu không bị sửa dở dang.
- **Lịch sử & Truy vấn đã lưu (`★`):**
  - Mọi câu lệnh chạy thành công hay lỗi đều ghi lại trong tab **Lịch sử** (tối đa 300 mục/database) và **Thông báo**; bấm vào để nạp lại vào editor.
  - Bấm biểu tượng **`★`** trên thanh công cụ editor để đặt tên và lưu các câu truy vấn hay dùng vào mục **Đã lưu ★**.
- **Sao lưu & Khôi phục (`Sao lưu`):**
  - Xuất/nhập file **JSON** (`.sqlab.json` — dùng được trên mọi engine), nén thành **mã chuỗi `SQLAB1:...`** hoặc liên kết `#sqlab=...`, tải file **`.sqlite`** (với SQLite) hoặc **`.sql`** (dump cấu trúc + dữ liệu cho PostgreSQL, DuckDB, MySQL), và mở file `.sql` có sẵn vào tab mới.
  - Khôi phục luôn tạo thành một **database mới**, không ghi đè dữ liệu hiện tại.
- **Chia sẻ code (`Chia sẻ`):** Tạo mã `SQLABQ1:...` hoặc liên kết `#share=...` (giống DB Fiddle) chứa toàn bộ các tab Script & Truy vấn đang mở (không kèm dữ liệu) để gửi cho người khác chạy thử nhanh.

---

## 13. Không gian làm bài tập SQL (Đề bài & Câu hỏi tích hợp)

Giúp bạn vừa đọc câu hỏi vừa viết SQL ngay trong một màn hình mà không phải chuyển tab trình duyệt:

- **3 chế độ hiển thị linh hoạt (chuyển đổi 1 bấm):**
  - **Kiểu A — Khung trái (`Đề bài | Truy vấn`):** Bấm nút thứ 5 trên thanh Bố cục hoặc chọn `A · Khung trái` — thế chỗ khung Script bằng bảng đề bài, giữ nguyên khung Truy vấn và Kết quả bên dưới.
  - **Kiểu B — Cửa sổ nổi PiP (`Alt + Q` / nút `Đề bài`):** Cửa sổ lơ lửng có thể **kéo thả tự do**, kéo góc dưới phải để đổi kích thước, làm mờ nhẹ (`◐`) hoặc thu gọn còn 1 thanh tiêu đề (`_`) kèm nút `◀` / `▶` chuyển câu.
  - **Kiểu C — Tab trên Activity Bar (`C · Sidebar`):** Nằm ngay cạnh `Cấu trúc`, `Lịch sử`, `Học` ở thanh dọc bên trái.
- **Tự tách câu hỏi & Checklist tiến độ:**
  - Dán nguyên văn đề bài dạng `Câu 1...`, `Bài 2...`, `1. ...`, hoặc comment SQL `-- Mức 1...` / `-- Câu 1...` → hệ thống tự tách thành từng thẻ câu hỏi riêng.
  - Chọn xem **1 câu tập trung** (nút `Trước` / `Sau`) hoặc **Xem tất cả**, đánh dấu tick hoàn thành (`☑`) kèm thanh tiến độ.
- **Dán cả CHỮ lẫn ẢNH (`Ctrl + V`):**
  - Chụp màn hình đề bài từ PDF/Slide/Web rồi bấm **`Ctrl + V`** thẳng vào khung Đề bài (hoặc modal dán đề) để đính kèm ảnh vào câu hỏi. Bấm vào ảnh để mở **Lightbox phóng to/thu nhỏ**.
- **Tô sáng tên Bảng & Cột ngay trong đề:**
  - Tự động nhận diện tên bảng/cột có thật trong database đang mở; **bấm thẳng vào tên bảng/cột được tô màu trong đề** để chèn vào khung Truy vấn.
- **Liên kết Câu hỏi ↔ Bài làm & Xuất nộp bài:**
  - Dùng nút **`Chèn -- Câu`** để chèn đề bài thành comment `--`, hoặc bật **`Tự lưu code theo câu`** để mỗi câu hỏi tự lưu bài giải riêng.
  - Bấm biểu tượng **Tải về** trên thanh Đề bài để xuất toàn bộ đề bài + bài làm thành 1 file `.sql` sạch đẹp.
  - Mọi câu hỏi, ảnh, tiến độ và code bài làm tự lưu riêng theo từng Database trong `IndexedDB`.

---

## 14. Sổ tay Kiến thức & Thực hành SQL Data Engineer (`F2`)

Hệ thống giảng dạy & ôn tập có phân loại bài bản theo từng ngôn ngữ và từng dạng bài thực chiến, mở qua nút **`Kiến thức`** trên header, phím **`F2`**, nút **`Mở Sổ tay Kiến thức`** trong tab Học ở Sidebar, hoặc từ **Command Palette (`Ctrl+Shift+P`)**:

- **Lộ trình đầy đủ cho mọi ngôn ngữ trong SQLab:**
  - **PostgreSQL (Data Engineer Track — 8 Dạng, 28 bài chuyên sâu):** Thứ tự thực thi & `FILTER`, bẫy `NULL` (`NOT IN` vs `NOT EXISTS`, `IS DISTINCT FROM`), chống Fan-out Join, `DISTINCT ON` khử trùng, `ROLLUP / CUBE / GROUPING SETS`, `STRING_AGG / ARRAY_AGG`, bộ Window Functions (`ROW_NUMBER / RANK / DENSE_RANK / NTILE`, `LAG / LEAD / LAST_VALUE`, `ROWS` vs `RANGE`), `CTE MATERIALIZED`, `LATERAL`, `WITH RECURSIVE`, `TIMESTAMPTZ` & `GENERATE_SERIES` Date Spine, `JSONB` & `UNNEST WITH ORDINALITY`, `NUMERIC` tiền tệ, DDL `IDENTITY / GENERATED`, `UPSERT ON CONFLICT` Idempotent, `MERGE` CDC, **SCD Type 2 Point-in-time Join**, `SAVEPOINT / MVCC / lock_timeout`, `EXPLAIN (ANALYZE, BUFFERS)`, Index (`B-Tree / Partial / GIN / BRIN`) & Table Partitioning.
  - **DuckDB (OLAP & Analytics):** `SUMMARIZE`, `GROUP BY ALL`, `EXCLUDE / REPLACE`, `QUALIFY`, `ASOF JOIN`, `PIVOT`, `ARG_MAX / MEDIAN / QUANTILE_CONT`, đọc/ghi trực tiếp CSV & Parquet.
  - **SQLite, MySQL & PostGIS:** Type Affinity vs `STRICT`, bẫy `INSERT OR REPLACE`, `ON DUPLICATE KEY UPDATE`, `SRID 4326` vs `32648` & `GEOMETRY` vs `GEOGRAPHY`, `ST_DWithin` GiST & KNN `<->`.
  - **So sánh & Phỏng vấn Data Engineer:** Bảng Rosetta Stone đối chiếu PostgreSQL ↔ DuckDB ↔ SQLite ↔ MySQL và phân biệt nhanh các cặp dễ nhầm (`UNION` vs `UNION ALL`, `DELETE` vs `TRUNCATE`, `EXISTS` vs `IN`, `View` vs `Materialized View`).
- **Học đi đôi với Thực hành ngay trên dữ liệu thật (`de_lab`):**
  - Mỗi bài gồm: *Khi nào dùng*, *Giải thích cơ chế*, *Giải phẫu cú pháp*, *Bảng so sánh*, *Bẫy hay gặp*, *Mẹo Data Engineer đi làm*, *Code mẫu chạy thử 1 chạm*, và *Bài tập Thực hành* có **Gợi ý**, **Đáp án mẫu**, hoặc nút **Gửi sang Đề bài** để vừa đọc vừa code.
  - Bộ dữ liệu mẫu **`Data Engineer Lab` (`de_lab`)** tạo sẵn 4 bảng thực chiến (`de_users`, `de_orders`, `de_events`, `de_dim_customer_scd`) để thử ngay mọi kỹ thuật ETL, JSONB, Funnel và SCD Type 2.
  - Tự động lưu tiến độ **Đã nắm (`✓`)** theo từng bài học và hỗ trợ tìm kiếm nhanh + lọc theo mức độ (`Cơ bản`, `Trung cấp`, `Data Engineer`).

---

## 15. Data Engineering Workbench (`Visual EXPLAIN`, `Profiler`, `Lineage DAG`, `CDC`)

Bộ công cụ thực chiến giúp chuyển từ việc gõ SQL đơn lẻ sang xây dựng, kiểm soát chất lượng và tối ưu hệ thống dữ liệu ngay trong trình duyệt:

- **CTE Step Debugger & Smart DE SQL Linter (`sql-lang.js`, `editor.js`):**
  - Tự động hiện nút **`▶`** ngay tại lề số dòng của từng khối CTE (`WITH ... AS (...)`) — bấm vào (hoặc bấm nút **`CTE`** trên toolbar / chuột phải ở lề dòng) để chạy riêng CTE đó tới `SELECT * ... LIMIT 200` mà không sửa code chính.
  - Tự động gạch sóng vàng cảnh báo các bẫy kinh điển lúc đang gõ (`NOT IN (SELECT ...)`, `LEFT JOIN ... WHERE right.col`, `LAST_VALUE` thiếu `UNBOUNDED FOLLOWING`, hàm bọc cột Index ở `WHERE`, `INSERT OR REPLACE` trên SQLite, `ORDER BY DESC` thiếu `NULLS LAST` trên PG).
- **Visual `EXPLAIN ANALYZE` Đa Engine (`explain-viz.js`):**
  - Bấm nút **`Plan`** (hoặc chạy lệnh `EXPLAIN ...`) để mở tab **`Visual Plan`**: tự động dùng Adapter đúng chuẩn theo từng engine (**PostgreSQL** `FORMAT JSON`, **DuckDB** JSON/Text tree, **SQLite** `EXPLAIN QUERY PLAN`), tô màu node nóng chiếm nhiều ms, cảnh báo `Seq Scan` bỏ qua nhiều dòng và đề xuất lệnh `CREATE INDEX`.
- **Data Quality Profiler, Auto-Grader & Data Diff (`de-studio.js`):**
  - Tab **`Data Quality`** ở Activity Bar (hoặc chuột phải bảng → *Quét Data Quality / Profile*): tự tính điểm chất lượng `0–100`, % `NULL`, trùng khóa chính, ô trống/khoảng trắng bẩn, giá trị Min/Max/Avg/Top và sinh nhanh SQL làm sạch.
  - **Diff với Pin (`⚖️ Diff Pin`)** và **Auto-Grader (`✔ Chấm bài`):** So sánh trực tiếp bảng kết quả hiện tại với tab đã Ghim hoặc đáp án mẫu, chỉ ra từng dòng thừa/thiếu.
- **Pipeline Studio: Data Lineage DAG, Incremental Load & CDC Simulator (`pipeline-lab.js`):**
  - Tab **`Lineage DAG`**: tự phân tích phụ thuộc giữa các tab `Script` / `Truy vấn` (hỗ trợ cả cú pháp `{{ ref('ten_bang') }}` và `-- depends:`), vẽ đồ thị DAG và nút **`▶ Run Pipeline (Topo Order)`** chạy tuần tự từ Staging đến Mart.
  - **Incremental Load Lab & CDC Simulator:** Thực hành mô hình `Watermark`, bắn batch mới kèm dữ liệu đến trễ/trùng lặp, chạy nút **`🧪 Test Idempotent (2x)`** kiểm chứng chạy lại nhiều lần không sai số, và giả lập luồng Debezium (`I / U / D` theo `lsn`) với `MERGE`.
- **Bộ sinh dữ liệu lớn 50k dòng & DW Lab + Kéo-thả Parquet/XLSX (`de-studio.js`, `exporters.js`, `samples.js`):**
  - Tạo nhanh 50.000 dòng (`perf_users`, `perf_events`) và bật/tắt Index để đo thực tế `Seq Scan` vs `Index Scan` trên Visual Plan; nạp mẫu **Star Schema** vs **Snowflake Schema**.
  - Hỗ trợ kéo thả thẳng file **`.sql`**, **`.csv`**, **`.json`**, **`.xlsx`** (đọc offline không cần mạng) và **`.parquet`** (đọc trực tiếp trên DuckDB-Wasm).
- **Flashcard & Mock Interview 10 phút + Backup Toàn Workspace (`IndexedDB`):**
  - Tab **`🎯 Quiz & Phỏng vấn DE`** trong mục Kiến thức (`F2`) giúp ôn bẫy DE bằng thẻ lật và thi thử tính giờ 5 câu SQL chấm tự động.
  - Tab/Bookmark tự động đồng bộ qua **IndexedDB** vượt giới hạn 5MB `localStorage`, kèm tính năng **Xuất / Khôi phục Toàn Workspace (`.sqlab-workspace.json`)** trong mục Sao lưu.
