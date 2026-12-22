import 'dart:io';

import 'package:flutter/foundation.dart';

/// CHỈ chế độ debug: chấp nhận chứng chỉ HTTPS tự ký của Web.Host khi chạy trên emulator.
class _DevHttpOverrides extends HttpOverrides {
  @override
  HttpClient createHttpClient(SecurityContext? context) {
    final client = super.createHttpClient(context);
    client.badCertificateCallback = (cert, host, port) =>
        kDebugMode && (host == '10.0.2.2' || host == 'localhost' || host == '127.0.0.1');
    return client;
  }
}

void installDevHttpOverrides() {
  if (kDebugMode) HttpOverrides.global = _DevHttpOverrides();
}
