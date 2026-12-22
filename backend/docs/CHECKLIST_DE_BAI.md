# Đối chiếu yêu cầu đề bài: phần giảng viên (MSSV 2380600702)

Ký hiệu: ✅ đã làm và đã chạy thử với backend thật · ⚠️ làm có giới hạn (ghi rõ lý do) · ❌ chưa làm.

"Đã chạy thử" nghĩa là đã kiểm tra trên SQL Server thật (một CSDL thử riêng, tạo từ `01_schema.sql`) bằng hai cách:
- gọi API trực tiếp;
- trình duyệt Edge headless thao tác trên website.

## 1. Tải đề lên bằng file Word (.docx)

| Yêu cầu | Trạng thái | Cách làm / bằng chứng |
|---|---|---|
| Upload .docx để tạo đề | ✅ | Màn *Tải đề lên*: kéo thả hoặc chọn file, có thanh tiến trình tải lên. API `POST /api/lecturer/exams/import`. |
| Đọc file theo thẻ `[2380600702_TÊN]` | ✅ | `TOEIC.Application\Exams\Parsing\DocxExamParser.cs` đọc từng đoạn bằng OpenXML. Nhiều thẻ có thể nằm cùng một dòng. Dấu `[1]..[4]` trong bài đọc không bị coi là thẻ. |
| Tên đề và thời gian đọc từ file, không nhập tay | ✅ | Lấy từ thẻ BEGIN và TIME. TIME phải là 75. |
| Sai định dạng thì **hủy toàn bộ, không lưu CSDL**, hiện lỗi | ✅ | Bộ đọc gom **mọi** lỗi trước khi gọi SQL. Có lỗi thì trả HTTP 400 và không gọi `dbo.NhapDe`. Web hiện bảng *Vị trí / Loại lỗi / Mô tả*, nhóm theo loại lỗi, có dòng "Chưa lưu gì vào CSDL" và nút *Tải lại file*; nút *Lưu đề thi* bị khóa. |
| Thiếu thẻ | ✅ | Đã thử: thiếu KEY (câu 105), thiếu HINT (câu 110). |
| Thiếu đáp án / phương án | ✅ | Đã thử: thiếu phương án D (câu 112). |
| Sai số thứ tự câu | ✅ | Đã thử: nhảy số ở câu 121. Số câu phải liên tiếp 101–200. |
| Nội dung câu hỏi trùng lặp | ✅ | Đã thử: câu 108 trùng câu 107. So sánh không phân biệt hoa thường và bỏ khoảng trắng đầu cuối. |
| Các lỗi khác | ✅ | KEY không thuộc A–D, trùng phương án trong câu, Part 6 thiếu chỗ trống `(131)`, nhóm thiếu câu, SHUFFLE khác 0/1 (đã thử câu 115), MSSV trong thẻ không nhất quán. |
| CSDL không đổi khi file lỗi | ✅ | Đếm `DeThi`, `CauHoi`, `PhuongAn`, `NhomDoc`, `TaiLieu`, `PhanThi` trước và sau 7 file lỗi: không đổi. |
| Chỉ lưu khi đúng | ✅ | File mẫu được lưu: 100 câu, 400 phương án, 19 nhóm, 27 văn bản, trạng thái Nháp. Màn thành công hiện tóm tắt thật: số câu theo Part 30/16/54, số nhóm, số câu cho đảo câu (84) và cho đảo phương án (98). |
| Unit test | ✅ | `test\TOEIC.Tests`: file mẫu hợp lệ (100/400/19/27) và các file lỗi (thiếu KEY, thiếu HINT, nhảy số câu, trùng câu, thiếu D, SHUFFLE sai, …). |

## 2. Hoán vị câu hỏi và hoán vị câu trả lời

| Yêu cầu | Trạng thái | Cách làm |
|---|---|---|
| Hoán vị câu hỏi | ✅ | Thẻ SHUFFLE_Q thành `mix`. `dbo.BatDau` xáo thứ tự riêng cho từng lượt thi. Nhóm Part 7 được đảo cả nhóm. Part 6 không đảo. |
| Hoán vị câu trả lời | ✅ | Thẻ SHUFFLE_A thành `opt`. `dbo.BatDau` xáo nhãn A–D riêng cho từng lượt thi. |
| Giảng viên xem và sửa cờ hoán vị | ✅ | Xem trước hiện huy hiệu "Cho đảo câu" và "Cho đảo phương án". Màn chỉnh sửa có công tắc; với Part 6 công tắc đảo câu bị khóa. |

## 3. Xem trước đề để rà chính tả

| Yêu cầu | Trạng thái | Cách làm |
|---|---|---|
| Điều hướng Part 5 / 6 / 7, câu 101–200 | ✅ | Tab Part và lưới số câu, có nút Câu trước / Câu tiếp. |
| Part 6/7 hiện bài đọc cạnh câu phụ thuộc | ✅ | Hiện cả văn bản đơn, đôi, ba (đã chụp nhóm 186–190 có 3 văn bản). Part 6 tô sáng chỗ trống đang xem. |
| Đáp án đúng, gợi ý, bật/tắt đáp án | ✅ | Có công tắc *Hiển thị đáp án đúng* / *Ẩn đáp án*. Gợi ý mở hoặc thu gọn được. |
| Tìm kiếm trong đề | ✅ | Tìm trong nội dung câu, phương án, gợi ý và bài đọc; tô sáng từ khóa; Enter để nhảy tới kết quả tiếp theo. |

## 4. Chỉnh sửa nội dung đề

| Yêu cầu | Trạng thái | Cách làm |
|---|---|---|
| Sửa câu hỏi | ✅ | Sửa nội dung, 4 phương án, đáp án đúng, gợi ý, cờ hoán vị. Lưu qua `PUT /api/lecturer/questions/{soCau}` (`dbo.SuaCauHoi`). Đã thử sửa câu 101, API trả về nội dung mới. |
| Sửa bài đọc | ✅ | `PUT /api/lecturer/passages` (`dbo.SuaBaiDoc`). Đã thử sửa bài đọc nhóm 131–134. |
| Kiểm tra trước khi lưu | ✅ | Kiểm tra: phương án không trùng, đúng 1 đáp án đúng, không để trống, bài đọc Part 6 còn đủ chỗ trống. Câu có lỗi được đánh dấu và không cho lưu. Đã thử trường hợp trùng phương án. |
| Part 6 không có nội dung câu, không đảo câu | ✅ | Ô nội dung câu và công tắc đảo câu bị khóa. Server cũng ép giá trị này. |
| Chỉ sửa khi đề Nháp | ✅ | Đề đã xuất bản hoặc đã đóng thì chỉ đọc, có thông báo khóa. Server trả 409 nếu vẫn cố sửa. |
| Không mất thay đổi chưa lưu | ✅ | Hỏi xác nhận khi rời trang lúc còn thay đổi chưa lưu. Có nút Hoàn tác. |

## 5. Xuất bản đề

| Yêu cầu | Trạng thái | Cách làm |
|---|---|---|
| Chỉ khi giảng viên cho phép thì sinh viên mới thi được | ✅ | `dbo.XuatBan`. App sinh viên chỉ thấy đề trong `v_DeDangMo`. Đã thử: sau khi xuất bản, sinh viên thấy 1 đề và bắt đầu được. |
| Hộp xác nhận kèm danh sách kiểm tra | ✅ | Kiểm tra đủ 100 câu, đủ 75 phút, và ô "Tôi đã xem trước" (tự đánh dấu nếu đã mở xem trước). |
| Đóng ca thi | ✅ | `dbo.DongDe`, có ở danh sách đề, trang chi tiết và tab Ca thi. Sau khi đóng, sinh viên không bắt đầu được lượt mới. |
| Hẹn giờ mở/đóng | ⚠️ | Không làm: `01_schema.sql` không có cột hoặc thủ tục cho việc này. Giao diện ghi rõ. |
| Xóa đề | ✅ | Chỉ xóa được đề Nháp, có hộp xác nhận (`dbo.XoaDe`). |

## 6. Thống kê

| Yêu cầu | Trạng thái | Cách làm |
|---|---|---|
| Số lượt làm bài từng đề | ✅ | Bảng từng đề: số lượt bắt đầu và số lượt đã nộp (`dbo.ThongKeTatCa`). |
| Điểm trung bình | ✅ | Thang 100, trung bình số câu đúng của các lượt đã nộp. Đã thử với 2 lượt: 13 và 12 câu đúng, điểm TB 12,5. |
| Top 10 câu sai nhiều nhất | ✅ | `dbo.ThongKe`: biểu đồ cột và bảng (câu số, Part, nội dung rút gọn, số sinh viên sai, số lượt sai, tỷ lệ sai). |
| Quy ước tính câu sai | ✅ | Giữ đúng `dbo.ThongKe`: chỉ tính câu **chọn sai**, câu bỏ trống không tính. Ghi chú ngay trên màn thống kê. |
| Tổng quan | ✅ | Tổng số đề, đề đang mở, tổng lượt thi, điểm trung bình chung, biểu đồ lượt thi theo đề, các đề mới nhất. Tất cả lấy từ API; chưa có dữ liệu thì hiện trạng thái rỗng. |

## 7. Yêu cầu chung

| Yêu cầu | Trạng thái | Ghi chú |
|---|---|---|
| CSDL SQL Server, chỉ gọi stored procedure | ✅ | Dùng ADO.NET (`Microsoft.Data.SqlClient`). Không sửa `01_schema.sql`, không có file `02_*.sql`. |
| Đăng nhập và phân quyền | ✅ | ABP Identity và JWT, vai trò `Lecturer` / `Student`, đã tắt multi-tenancy. Web chỉ nhận tài khoản giảng viên; token hết hạn hoặc gặp 401 thì về màn đăng nhập. |
| Không dữ liệu giả, không tài khoản mẫu | ✅ | Không đề, số liệu hay tài khoản nhúng trong mã. Giảng viên đầu tiên tạo từ biến môi trường `LECTURER_USER` / `LECTURER_PASSWORD`. |
| Lỗi tiếng Việt, mã HTTP đúng | ✅ | Lỗi nghiệp vụ trả 400 / 404 / 409 với `{ message, errors[] }`. Chỉ lỗi hệ thống thật mới trả 500. |
| Giao diện theo Figma Make | ✅ | Giữ màu, font Inter, khoảng cách và bố cục (thanh bên 244 px, header 72 px). Dùng được trên laptop và màn nhỏ: đã thử 1440, 1024 và 390 px, không có thanh cuộn ngang. |
| Website chạy chung với backend | ✅ | `npm run build` chép kết quả vào `Web.Host\wwwroot`. Mọi đường dẫn của React Router đều được trả về trang chính khi tải lại. |

## Chỗ khác so với bản Figma Make

**Bỏ phần giả lập trong bản Make:**
- dữ liệu mẫu và "chế độ dùng thử";
- nút "Thử lỗi mẫu" và "Tải file mẫu";
- chọn giờ mở/đóng;
- ô nhập phút và ô chọn hoán vị khi upload (đọc từ file thay vào đó);
- đánh dấu "câu cần sửa" và bảng "Lịch sử chỉnh sửa";
- nút xem thử chế độ hoán vị;
- trạng thái "Đang thi";
- biểu đồ theo ngày và biểu đồ phân bố điểm. CSDL không có thủ tục cho hai biểu đồ này; chúng được thay bằng biểu đồ Top 10 câu sai.

**Thay đổi:**
- Trình soạn thảo B/I/U được thay bằng ô văn bản thường, vì CSDL lưu văn bản thuần.
- Đăng nhập bằng *tên đăng nhập* (mã giảng viên) thay vì email.

**Thêm:**
- bảng lỗi nhóm theo loại, kèm xuất CSV;
- cột "Ngày xuất bản" và ô sắp xếp theo ngày;
- tab "Ca thi" (thông tin và trạng thái của đề);
- nút hiện/ẩn mật khẩu.
