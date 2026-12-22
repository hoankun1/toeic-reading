import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;

import '../config.dart';

/// Lỗi đã được chuyển thành thông báo tiếng Việt, hiển thị thẳng cho sinh viên.
class ApiException implements Exception {
  ApiException(this.message, {this.status, this.network = false});

  final String message;
  final int? status;

  /// True khi không tới được máy chủ (mất mạng, hết thời gian chờ).
  final bool network;

  @override
  String toString() => message;
}

/// Một nơi duy nhất gọi HTTP: gắn JWT, bóc lớp bao {result, success, error} của ABP,
/// đổi mọi lỗi mạng / lỗi API thành [ApiException] tiếng Việt, và báo khi hết phiên (401).
class ApiClient {
  ApiClient._();
  static final ApiClient instance = ApiClient._();

  String? token;

  /// Được gọi khi máy chủ trả 401 trong lúc đã đăng nhập.
  void Function()? onUnauthorized;

  Uri _uri(String path, [Map<String, String>? query]) {
    final base = Uri.parse(AppConfig.baseUrl);
    return base.replace(
      path: '${base.path.endsWith('/') ? base.path.substring(0, base.path.length - 1) : base.path}$path',
      queryParameters: query,
    );
  }

  Future<dynamic> get(String path) => _send('GET', path);

  Future<dynamic> post(String path, {Object? body, Map<String, String>? query}) =>
      _send('POST', path, body: body, query: query);

  Future<dynamic> put(String path, {Object? body}) => _send('PUT', path, body: body);

  Future<dynamic> _send(String method, String path, {Object? body, Map<String, String>? query}) async {
    final request = http.Request(method, _uri(path, query));
    request.headers['Accept'] = 'application/json';
    if (token != null) request.headers['Authorization'] = 'Bearer $token';
    if (body != null || method != 'GET') {
      request.headers['Content-Type'] = 'application/json';
      request.body = jsonEncode(body ?? <String, dynamic>{});
    }

    http.Response response;
    try {
      response = await http.Response.fromStream(await request.send().timeout(AppConfig.requestTimeout));
    } on TimeoutException {
      throw ApiException('Máy chủ phản hồi quá chậm. Vui lòng thử lại.', network: true);
    } catch (_) {
      throw ApiException('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.', network: true);
    }

    final text = utf8.decode(response.bodyBytes);
    Map<String, dynamic>? json;
    try {
      final decoded = text.isEmpty ? null : jsonDecode(text);
      if (decoded is Map<String, dynamic>) json = decoded;
    } catch (_) {}

    if (response.statusCode == 401) {
      if (token != null) onUnauthorized?.call();
      throw ApiException('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.', status: 401);
    }
    if (response.statusCode == 403) {
      throw ApiException('Tài khoản này không có quyền thực hiện thao tác này.', status: 403);
    }

    final error = json?['error'];
    if (response.statusCode >= 400 || (json != null && json['success'] == false)) {
      throw ApiException(_messageOf(error, response.statusCode), status: response.statusCode);
    }

    if (json != null && json.containsKey('result')) return json['result'];
    return json;
  }

  /// Lấy thông báo tiếng Việt do máy chủ trả (lỗi nghiệp vụ SQL 51xxx đã được backend dịch).
  static String _messageOf(dynamic error, int status) {
    if (error is Map) {
      final message = (error['message'] ?? '').toString().trim();
      final details = (error['details'] ?? '').toString().trim();
      final validation = error['validationErrors'];
      if (validation is List && validation.isNotEmpty) {
        final first = validation.first;
        if (first is Map && (first['message'] ?? '').toString().isNotEmpty) {
          return first['message'].toString();
        }
      }
      final known = _knownEnglish(message, details);
      if (known != null) return known;
      if (message.isNotEmpty) return message;
      if (details.isNotEmpty) return details;
    }
    return status >= 500
        ? 'Máy chủ đang gặp sự cố (mã $status). Vui lòng thử lại sau.'
        : 'Yêu cầu không hợp lệ (mã $status).';
  }

  /// Các thông báo mặc định của ABP (tiếng Anh) khi đăng nhập.
  static String? _knownEnglish(String message, String details) {
    final all = '$message $details'.toLowerCase();
    if (all.contains('invalid user name or password')) return 'Sai tên đăng nhập hoặc mật khẩu.';
    if (all.contains('locked')) return 'Tài khoản đang bị khóa tạm thời do đăng nhập sai nhiều lần. Hãy thử lại sau.';
    if (all.contains('not active') || all.contains('inactive')) return 'Tài khoản chưa được kích hoạt.';
    if (all.contains('your request is not valid')) return 'Dữ liệu gửi lên không hợp lệ.';
    return null;
  }
}
