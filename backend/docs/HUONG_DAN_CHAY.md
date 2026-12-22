# Hướng dẫn chạy: backend và website giảng viên (TOEIC Reading, 2380600702)

## Thành phần

| Thư mục | Vai trò |
|---|---|
| `backend\aspnet-core` | ASP.NET Boilerplate (net9.0). `TOEIC.Web.Host` cung cấp API, JWT và Swagger, đồng thời phục vụ website giảng viên trong `wwwroot`. |
| `backend\web-lecturer` | Website giảng viên: Vite, React 19, TypeScript, Tailwind 4. Giao diện lấy từ `docs\figma-make`. |
| `backend\docs\01_schema.sql` | Bảng và stored procedure nghiệp vụ. Backend chỉ gọi các thủ tục này. |
| `frontend\mobile` | App sinh viên (Flutter), xem `frontend\mobile\HUONG_DAN_CHAY.md`. |

Cần cài:
- .NET SDK 9. Máy chỉ có .NET 10 vẫn chạy được, vì các project chạy có `RollForward=LatestMajor`.
- SQL Server Express (`localhost\SQLEXPRESS`) và `sqlcmd`.
- Node.js 20.19+ hoặc 22.12+, kèm npm. Đã thử với Node 24.20 và npm 11.19.

## 1. CSDL và tài khoản

Lần đầu, hoặc khi muốn làm lại từ đầu, làm theo `RESET_DB.md`:
1. Chạy `01_schema.sql`.
2. Chạy Migrator để tạo bảng `Abp*` và giảng viên đầu tiên. Giảng viên lấy từ biến môi trường `LECTURER_USER` và `LECTURER_PASSWORD`.
3. Chạy `create-user --role Student` để tạo tài khoản sinh viên.

Chuỗi kết nối nằm ở `src\TOEIC.Web.Host\appsettings.json` và `src\TOEIC.Migrator\appsettings.json`:

```
Server=localhost\SQLEXPRESS;Database=TOEIC_2380600702;Trusted_Connection=True;TrustServerCertificate=True
```

Có thể ghi đè chuỗi này bằng biến môi trường `ConnectionStrings__Default`.

Mật khẩu chỉ lưu dạng băm. Bảng `GiangVien` và `SinhVien` giữ cùng bản băm với tài khoản ABP, và mã của họ chính là `UserName`.

## 2. Build website giảng viên

```powershell
cd backend\web-lecturer
npm install
npm run build
```

`npm run build` làm ba việc:
1. Kiểm tra TypeScript (`tsc --noEmit`).
2. Build bằng Vite ra `dist\`.
3. Chạy `scripts\copy-to-wwwroot.mjs`: chép `dist\` vào `aspnet-core\src\TOEIC.Web.Host\wwwroot`. Script thay `index.html`, `favicon.png` và `assets\`, giữ nguyên `wwwroot\swagger`.

Đặt `SKIP_WWWROOT=1` nếu chỉ muốn build mà không chép.

## 3. Chạy backend

```powershell
cd backend\aspnet-core\src\TOEIC.Web.Host
dotnet run
```

| Địa chỉ | Nội dung |
|---|---|
| `https://localhost:44311/` | Website giảng viên. Các đường dẫn như `/exams/1/edit` đều trả `index.html` để React Router xử lý. |
| `https://localhost:44311/swagger` | Tài liệu API. |

Muốn dùng HTTP (ví dụ cho emulator Android), chạy:

```powershell
$env:Kestrel__Endpoints__Http__Url = "http://localhost:5099/"
dotnet run
```

## 4. Chế độ phát triển giao diện (tùy chọn)

```powershell
cd backend\web-lecturer
npm run dev        # http://localhost:3000
```

Vite chuyển tiếp `/api` sang `https://localhost:44311`. Đổi đích bằng `VITE_PROXY_TARGET`, xem `.env.example`.

Có thể gọi thẳng backend bằng `VITE_API_URL=https://localhost:44311`; CORS đã cho phép `http://localhost:3000`.

## 5. Chạy thử toàn bộ luồng

1. Mở `https://localhost:44311/` và đăng nhập bằng tài khoản giảng viên. Sai mật khẩu thì trang báo "Sai tên đăng nhập hoặc mật khẩu.".
2. **Tải đề lên** `backend\docs\2380600702_TOEIC_Reading.docx`. Kết quả: import thành công 100 câu (Part 5: 30, Part 6: 16, Part 7: 54), 19 nhóm, 27 văn bản. Tên đề và thời gian 75 phút đọc từ thẻ BEGIN/TIME. Đề ở trạng thái **Nháp**.
3. Thử một file lỗi, ví dụ xóa một thẻ `[2380600702_KEY]`. Trang hiện bảng lỗi (Vị trí, Loại lỗi, Mô tả), dòng "Chưa lưu gì vào CSDL", và nút *Lưu đề thi* bị khóa. CSDL không có bản ghi mới.
4. **Xem trước**:
   - Chuyển Part 5/6/7 và nhảy câu bằng lưới số câu.
   - Bài đọc hiển thị cạnh các câu của nhóm.
   - Bật hoặc tắt đáp án đúng.
   - Tìm từ trong đề để rà chính tả.
5. **Chỉnh sửa** (chỉ khi đề còn Nháp):
   - Sửa nội dung câu, 4 phương án, đáp án đúng, gợi ý, cờ hoán vị và bài đọc, rồi bấm *Lưu thay đổi*.
   - Part 6 không có nội dung câu và không cho đảo câu.
6. **Xuất bản**: hộp xác nhận có danh sách kiểm tra (100 câu, 75 phút, đã xem trước). Sau khi xuất bản, đề chỉ còn đọc và sinh viên thấy đề trong app.
7. Sinh viên làm bài trên app Flutter, hoặc thử qua `/swagger` với các API `api/student/...`.
8. **Đóng ca thi**: sinh viên không bắt đầu được lượt mới nữa.
9. **Thống kê**: mỗi đề có số lượt bắt đầu, số lượt đã nộp, điểm trung bình (thang 100), và Top 10 câu sai nhiều nhất.

## 6. Quy ước Top 10 câu sai

Giữ nguyên cách tính của `dbo.ThongKe`:
- Chỉ tính câu sinh viên **chọn sai**. Câu bỏ trống **không** tính là sai.
- Chỉ xét các lượt **đã nộp**, gồm tự nộp và hết giờ hệ thống tự nộp.
- Sắp xếp theo *số sinh viên chọn sai* giảm dần, rồi theo *số lượt chọn sai*.
- Tỷ lệ sai trên web = số lượt chọn sai / số lượt đã nộp của đề.
- Điểm trung bình (thang 100) = trung bình số câu đúng của các lượt đã nộp, mỗi câu 1 điểm.

## 7. Lỗi API

Lỗi nghiệp vụ trả về cùng một cấu trúc:

```json
{ "message": "…tiếng Việt…", "errors": [ { "position": "Câu 105", "type": "THIEU_THE", "typeLabel": "Thiếu thẻ", "message": "…" } ],
  "success": false, "error": { "code": 51114, "message": "…" } }
```

| HTTP | Khi nào |
|---|---|
| 400 | File Word sai định dạng (danh sách lỗi đầy đủ, không ghi CSDL), dữ liệu gửi lên không hợp lệ, sai mật khẩu. |
| 404 | Không tìm thấy đề, câu hoặc bài đọc. |
| 409 | Trạng thái không cho phép, ví dụ sửa hoặc xóa đề đã xuất bản, xuất bản lại, lượt thi đã kết thúc. |
| 401 / 403 | Chưa đăng nhập hoặc token hết hạn (web tự về màn đăng nhập) / sai vai trò. |
| 500 | Chỉ khi có lỗi hệ thống thật. |

Mã `THROW 51xxx` của SQL được chuyển sang câu tiếng Việt trong `TOEIC.Core\Toeic\ToeicSqlErrors.cs`.

## 8. API giảng viên

Mọi API giảng viên yêu cầu vai trò `Lecturer`. MaGV lấy từ `UserName` của tài khoản đăng nhập.

| Phương thức | Đường dẫn | Thủ tục SQL |
|---|---|---|
| POST | `/api/TokenAuth/Authenticate` | Đăng nhập ABP, trả JWT |
| POST | `/api/lecturer/exams/import` (multipart, trường `file`) | Bộ đọc .docx, rồi `NhapDe` |
| GET | `/api/lecturer/exams?keyword=&status=NHAP\|DA_XUAT_BAN\|DA_DONG&sort=newest\|oldest&page=&pageSize=` | `DanhSachDe` |
| GET | `/api/lecturer/exams/{id}` | `XemTruoc` |
| PUT | `/api/lecturer/questions/{soCau}` | `SuaCauHoi` |
| PUT | `/api/lecturer/passages` | `SuaBaiDoc` |
| POST | `/api/lecturer/exams/{id}/publish` · `/close` | `XuatBan` · `DongDe` |
| DELETE | `/api/lecturer/exams/{id}` | `XoaDe` |
| GET | `/api/lecturer/stats/exams` · `/stats/exams/{id}` | `ThongKeTatCa` · `ThongKe` |

## 9. Kiểm thử

```powershell
cd backend\aspnet-core
dotnet build TOEIC.sln
dotnet test TOEIC.sln
cd ..\web-lecturer
npm run build
```

`dotnet test` gồm các test của bộ đọc file Word: file mẫu hợp lệ cho đúng 100 câu, 400 phương án, 19 nhóm, 27 văn bản, cùng các file lỗi. Ngoài ra có test chuyển mã lỗi SQL sang HTTP 400/404/409 và test bộ lọc lỗi API.
