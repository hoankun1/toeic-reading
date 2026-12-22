# Xóa và tạo lại CSDL `TOEIC_2380600702`

Dùng khi muốn bỏ hết dữ liệu chạy thử (tài khoản thử, đề thử, lượt thi thử) và bắt đầu lại từ CSDL trống.
Thao tác này **xóa toàn bộ dữ liệu**: đề thi, lượt thi, tài khoản giảng viên và sinh viên.

Mọi lệnh chạy trong PowerShell, từ thư mục gốc của đồ án (`2380600702_GiuaKy`).

## 1. Dừng backend

Tắt mọi tiến trình `TOEIC.Web.Host` đang chạy (Ctrl+C ở cửa sổ `dotnet run`), để không còn kết nối nào giữ CSDL.

## 2. Xóa CSDL

```powershell
sqlcmd -S "localhost\SQLEXPRESS" -E -C -Q "IF DB_ID(N'TOEIC_2380600702') IS NOT NULL BEGIN ALTER DATABASE [TOEIC_2380600702] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [TOEIC_2380600702]; END"
```

## 3. Tạo lại bảng và thủ tục nghiệp vụ

`01_schema.sql` tự tạo CSDL `TOEIC_2380600702`. Tham số `-f 65001` để sqlcmd đọc đúng tiếng Việt (UTF-8). `-C` để tin chứng chỉ tự ký của SQL Server Express; ODBC Driver 18 bắt buộc có, nếu thiếu sẽ báo lỗi "certificate chain … not trusted".

```powershell
sqlcmd -S "localhost\SQLEXPRESS" -E -C -f 65001 -i "backend\docs\01_schema.sql"
```

Kiểm tra:

```powershell
sqlcmd -S "localhost\SQLEXPRESS" -E -C -d TOEIC_2380600702 -Q "SELECT COUNT(*) AS SoThuTuc FROM sys.procedures; SELECT COUNT(*) AS SoDe FROM dbo.DeThi"
```

Kết quả: có các thủ tục, và `SoDe = 0`.

## 4. Tạo bảng đăng nhập (Abp*) và giảng viên đầu tiên

Migrator của ABP thêm các bảng `Abp*` vào cùng CSDL, tạo hai vai trò `Lecturer` và `Student`, rồi tạo giảng viên đầu tiên.
Thông tin giảng viên đọc từ biến môi trường (mật khẩu không nằm trong mã nguồn). Migrator cũng gọi `dbo.TaoGiangVien` với cùng bản băm mật khẩu.

```powershell
cd backend\aspnet-core\src
$env:LECTURER_USER = "GV01"                  # mã giảng viên = tên đăng nhập
$env:LECTURER_PASSWORD = "<mật khẩu của bạn>"  # tối đa 32 ký tự
dotnet run --project TOEIC.Migrator -- -q
Remove-Item Env:LECTURER_PASSWORD
```

## 5. Tạo tài khoản sinh viên (cho app Flutter)

```powershell
$env:TOEIC_USER_PASSWORD = "<mật khẩu>"
dotnet run --project TOEIC.Migrator -- create-user --role Student --username 2380600702 --name "Họ và tên"
Remove-Item Env:TOEIC_USER_PASSWORD
```

Muốn tạo thêm giảng viên thì dùng cùng lệnh với `--role Lecturer`. Mã sinh viên hoặc mã giảng viên chính là `--username`.

## 6. Chạy lại

Xem `HUONG_DAN_CHAY.md`. Sau khi đăng nhập web giảng viên, danh sách đề trống. Tải file `2380600702_TOEIC_Reading.docx` lên để tạo đề đầu tiên.

## Ghi chú

- Muốn thử trên một CSDL riêng mà không đụng CSDL chính:
  1. Chép `01_schema.sql` ra một file khác và thay tên CSDL trong file đó.
  2. Đặt biến môi trường `ConnectionStrings__Default` trỏ tới CSDL mới trước khi chạy Migrator và Web.Host. Biến này ghi đè `appsettings.json` của cả hai project.
- Các tài khoản thử của những lần chạy trước (`GVTEST01`, `SVTEST01`, `SVTEST02`, `GVSEED01`) không nằm trong mã nguồn. Chúng chỉ có trong CSDL, và mất hết khi làm theo các bước trên.
