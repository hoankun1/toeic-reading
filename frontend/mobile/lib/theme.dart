import 'package:google_fonts/google_fonts.dart';
import 'package:material_ui/material_ui.dart';

/// Bảng màu lấy từ bản thiết kế Figma Make (Tailwind: blue / slate / emerald / red / orange).
class AppColors {
  static const canvas = Color(0xFFF8FAFC); // #f8fafc
  static const blue50 = Color(0xFFEFF6FF);
  static const blue100 = Color(0xFFDBEAFE);
  static const blue200 = Color(0xFFBFDBFE);
  static const blue400 = Color(0xFF60A5FA);
  static const blue600 = Color(0xFF2563EB);
  static const blue700 = Color(0xFF1D4ED8);
  static const blue800 = Color(0xFF1E40AF);
  static const blue950 = Color(0xFF172554);
  static const slate50 = Color(0xFFF8FAFC);
  static const slate100 = Color(0xFFF1F5F9);
  static const slate200 = Color(0xFFE2E8F0);
  static const slate300 = Color(0xFFCBD5E1);
  static const slate400 = Color(0xFF94A3B8);
  static const slate600 = Color(0xFF475569);
  static const slate700 = Color(0xFF334155);
  static const slate800 = Color(0xFF1E293B);
  static const slate950 = Color(0xFF020617);
  static const emerald100 = Color(0xFFD1FAE5);
  static const emerald800 = Color(0xFF065F46);
  static const red50 = Color(0xFFFEF2F2);
  static const red100 = Color(0xFFFEE2E2);
  static const red200 = Color(0xFFFECACA);
  static const red800 = Color(0xFF991B1B);
  static const orange100 = Color(0xFFFFEDD5);
  static const orange800 = Color(0xFF9A3412);
}

class AppText {
  static TextStyle inter(
    double size, {
    FontWeight weight = FontWeight.w400,
    Color color = AppColors.slate950,
    double? height,
    double letterSpacing = 0,
    List<FontFeature>? features,
  }) => GoogleFonts.inter(
    fontSize: size,
    fontWeight: weight,
    color: color,
    height: height,
    letterSpacing: letterSpacing,
    fontFeatures: features,
  );

  static const tabular = [FontFeature.tabularFigures()];
}

ThemeData buildTheme() {
  final base = ThemeData(
    useMaterial3: true,
    colorScheme: ColorScheme.fromSeed(seedColor: AppColors.blue600, primary: AppColors.blue600, surface: Colors.white),
    scaffoldBackgroundColor: AppColors.canvas,
  );
  return base.copyWith(textTheme: GoogleFonts.interTextTheme(base.textTheme), splashFactory: InkRipple.splashFactory);
}
