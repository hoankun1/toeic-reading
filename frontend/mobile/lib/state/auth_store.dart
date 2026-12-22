import 'dart:convert';

import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../api/api_client.dart';
import '../api/student_api.dart';

/// Phiên đăng nhập. Máy chỉ lưu JWT; tên người dùng và vai trò đọc từ chính JWT.
class AuthStore extends ChangeNotifier {
  AuthStore._();
  static final AuthStore instance = AuthStore._();

  static const _tokenKey = 'toeic_jwt';
  static const _nameClaim = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name';
  static const _roleClaim = 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role';

  /// Dùng để đưa người dùng về màn đăng nhập từ bất kỳ đâu (ví dụ khi hết phiên).
  final GlobalKey<NavigatorState> navigatorKey = GlobalKey<NavigatorState>();

  String? _token;
  String _userName = '';
  bool _ready = false;

  bool get ready => _ready;
  bool get loggedIn => _token != null;
  String get userName => _userName;

  Future<void> restore() async {
    ApiClient.instance.onUnauthorized = () => logout();
    final prefs = await SharedPreferences.getInstance();
    final saved = prefs.getString(_tokenKey);
    if (saved != null && _validForStudent(saved)) {
      _apply(saved);
    } else if (saved != null) {
      await prefs.remove(_tokenKey);
    }
    _ready = true;
    notifyListeners();
  }

  Future<void> login(String userName, String password) async {
    final token = await StudentApi.instance.login(userName.trim(), password);
    if (!_validForStudent(token)) {
      throw ApiException('Tài khoản này không phải tài khoản sinh viên.');
    }
    _apply(token);
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_tokenKey, token);
    notifyListeners();
  }

  Future<void> logout() async {
    if (_token == null) return;
    _token = null;
    _userName = '';
    ApiClient.instance.token = null;
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_tokenKey);
    navigatorKey.currentState?.popUntil((route) => route.isFirst);
    notifyListeners();
  }

  void _apply(String token) {
    _token = token;
    ApiClient.instance.token = token;
    final claims = _claims(token);
    _userName = (claims[_nameClaim] ?? claims['name'] ?? '').toString();
  }

  static Map<String, dynamic> _claims(String token) {
    try {
      final part = token.split('.')[1];
      return jsonDecode(utf8.decode(base64Url.decode(base64Url.normalize(part)))) as Map<String, dynamic>;
    } catch (_) {
      return {};
    }
  }

  /// Token hợp lệ cho app sinh viên: còn hạn và có vai trò Student.
  static bool _validForStudent(String token) {
    final c = _claims(token);
    final exp = c['exp'];
    if (exp is num &&
        DateTime.fromMillisecondsSinceEpoch(exp.toInt() * 1000, isUtc: true).isBefore(DateTime.now().toUtc())) {
      return false;
    }
    final role = c[_roleClaim];
    final roles = role is List ? role.map((e) => e.toString()).toList() : [role?.toString()];
    return roles.contains('Student');
  }
}
