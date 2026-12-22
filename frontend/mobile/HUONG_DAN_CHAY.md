# Hướng dẫn chạy app sinh viên (Flutter)

App nằm trong `frontend\mobile` (thư mục `lib\`, `android\`, `pubspec.yaml`).
Mã React trong `src\` là bản thiết kế Figma Make, app không dùng tới.

## 1. Chạy backend

```powershell
cd backend\aspnet-core\src\TOEIC.Web.Host
dotnet run
```

Mặc định backend nghe ở `https://localhost:44311` (xem `Properties\launchSettings.json`).
Sinh viên chỉ thấy đề đã được giảng viên **xuất bản** trên website giảng viên.

## 2. Tạo tài khoản sinh viên

App không có tài khoản mẫu. Tạo bằng lệnh `create-user` của Migrator; mật khẩu chỉ đọc từ biến môi trường:

```powershell
cd backend\aspnet-core\src
$env:TOEIC_USER_PASSWORD = "<mật khẩu>"
dotnet run --project TOEIC.Migrator -- create-user --role Student --username <MSSV> --name "<Họ tên>"
Remove-Item Env:TOEIC_USER_PASSWORD
```

Lệnh tạo user ABP có vai trò `Student` và gọi `dbo.TaoSinhVien` với cùng bản băm mật khẩu.
Đăng nhập trong app bằng `<MSSV>` và mật khẩu đó.

## 3. Chạy trên Android emulator

1. Cài Android Studio, thêm Android SDK và tạo một máy ảo (AVD) trong Device Manager.
2. Kiểm tra: `flutter doctor` (mục Android toolchain phải có dấu ✓), rồi `flutter emulators --launch <tên AVD>`.
3. Chạy app:

```powershell
cd frontend\mobile
flutter pub get
flutter run
```

Emulator gọi máy tính qua địa chỉ `10.0.2.2`.

## 4. Đổi địa chỉ máy chủ (baseUrl)

Chỉ có một chỗ: `lib\config.dart` (`AppConfig.baseUrl`, mặc định `https://10.0.2.2:44311`).
Có thể ghi đè khi chạy mà không sửa mã:

```powershell
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:5099
```

- **HTTPS (mặc định):** chứng chỉ dev tự ký của Web.Host chỉ được chấp nhận ở chế độ **debug**
  và chỉ cho `10.0.2.2` / `localhost` (xem `lib\api\dev_http_overrides_io.dart`). Bản release không chấp nhận.
- **HTTP:** `AndroidManifest.xml` đã bật `usesCleartextTraffic`. Muốn dùng HTTP thì cho Web.Host nghe thêm
  cổng HTTP, ví dụ: `$env:Kestrel__Endpoints__Http__Url="http://localhost:5099/"; dotnet run`.
- **Điện thoại thật:** dùng IP LAN của máy tính thay cho `10.0.2.2`.

## 5. Ghi chú hành vi

- Máy chỉ lưu JWT (`shared_preferences`). Hết hạn hoặc nhận 401 thì app tự về màn đăng nhập.
- Đồng hồ đếm ngược lấy từ thời gian còn lại do server trả (`remainingMs`, tính từ `HanNop`).
  App đồng bộ lại mỗi 60 giây và mỗi khi quay lại từ nền.
- Mỗi lần chọn hoặc hủy chọn đáp án gọi ngay `PUT /api/student/attempts/{id}/answers`.
  Nếu mất mạng, app giữ lựa chọn trên màn hình, báo "Chưa lưu được…" và cho thử lại.
  App không cho nộp bài khi còn đáp án chưa lưu.
- Hết giờ, app tự gọi nộp bài, khóa mọi lựa chọn rồi chuyển sang màn kết quả.
- Thoát giữa chừng không phải là nộp bài. Vào lại bằng "Tiếp tục làm bài" để khôi phục đáp án và thời gian từ server.
