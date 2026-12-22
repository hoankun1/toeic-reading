/// Cấu hình duy nhất của app. Đổi địa chỉ máy chủ ở đây hoặc khi chạy:
/// flutter run --dart-define=API_BASE_URL=http://10.0.2.2:5099
///
/// Emulator Android gọi máy tính qua 10.0.2.2. Web.Host mặc định chỉ có HTTPS
/// (https://localhost:44311, xem launchSettings.json) nên mặc định dùng cổng đó;
/// chứng chỉ dev tự ký chỉ được chấp nhận ở chế độ debug (xem api/dev_http_overrides_io.dart).
class AppConfig {
  static const String baseUrl = String.fromEnvironment('API_BASE_URL', defaultValue: 'https://10.0.2.2:44311');

  /// Thời gian chờ tối đa cho mỗi yêu cầu.
  static const Duration requestTimeout = Duration(seconds: 20);

  /// Chu kỳ đồng bộ lại thời gian còn lại với máy chủ khi đang thi.
  static const Duration timeSyncInterval = Duration(seconds: 60);
}
