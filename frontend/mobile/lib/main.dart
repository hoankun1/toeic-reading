import 'package:material_ui/material_ui.dart';

import 'api/dev_http_overrides_stub.dart' if (dart.library.io) 'api/dev_http_overrides_io.dart';
import 'screens/home_screen.dart';
import 'screens/login_screen.dart';
import 'state/auth_store.dart';
import 'theme.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  installDevHttpOverrides();
  await AuthStore.instance.restore();
  runApp(const ToeicStudentApp());
}

class ToeicStudentApp extends StatelessWidget {
  const ToeicStudentApp({super.key});

  @override
  Widget build(BuildContext context) {
    final auth = AuthStore.instance;
    return MaterialApp(
      title: 'TOEIC Reading',
      debugShowCheckedModeBanner: false,
      navigatorKey: auth.navigatorKey,
      theme: buildTheme(),
      // Chưa đăng nhập -> màn đăng nhập; có JWT hợp lệ -> màn chính. Đăng xuất / hết phiên (401) tự quay về đăng nhập.
      home: ListenableBuilder(
        listenable: auth,
        builder: (context, _) => auth.loggedIn ? const HomeScreen() : const LoginScreen(),
      ),
    );
  }
}
