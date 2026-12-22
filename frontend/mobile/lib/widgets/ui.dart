import 'package:material_ui/material_ui.dart';

import '../theme.dart';
import 'app_icon.dart';

enum ButtonTone { primary, outline }

/// Nút của thiết kế: cao 48, bo 12, chữ 14 semibold.
class AppButton extends StatelessWidget {
  const AppButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.tone = ButtonTone.primary,
    this.leading,
    this.trailing,
    this.loading = false,
    this.foreground,
    this.borderColor,
    this.expand = true,
  });

  final String label;
  final VoidCallback? onPressed;
  final ButtonTone tone;
  final String? leading;
  final String? trailing;
  final bool loading;
  final Color? foreground;
  final Color? borderColor;
  final bool expand;

  @override
  Widget build(BuildContext context) {
    final disabled = onPressed == null || loading;
    final primary = tone == ButtonTone.primary;
    final bg = disabled && !loading
        ? AppColors.slate100
        : primary
        ? AppColors.blue600
        : Colors.white;
    final fg = disabled && !loading ? AppColors.slate600 : foreground ?? (primary ? Colors.white : AppColors.slate800);
    final border = disabled && !loading
        ? AppColors.slate200
        : primary
        ? Colors.transparent
        : (borderColor ?? AppColors.slate200);

    final content = Row(
      mainAxisSize: expand ? MainAxisSize.max : MainAxisSize.min,
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        if (loading)
          SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2.2, color: fg))
        else if (leading != null)
          AppIcon(leading!, size: 17, color: fg),
        if (loading || leading != null) const SizedBox(width: 8),
        Flexible(
          child: Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: AppText.inter(14, weight: FontWeight.w600, color: fg),
          ),
        ),
        if (trailing != null && !loading) ...[const SizedBox(width: 8), AppIcon(trailing!, size: 16, color: fg)],
      ],
    );

    return Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(12),
        boxShadow: primary && !disabled
            ? const [BoxShadow(color: Color(0x292563EB), blurRadius: 10, offset: Offset(0, 4))]
            : null,
      ),
      child: Material(
        color: bg,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
          side: BorderSide(color: border),
        ),
        child: InkWell(
          borderRadius: BorderRadius.circular(12),
          onTap: disabled ? null : onPressed,
          child: ConstrainedBox(
            constraints: const BoxConstraints(minHeight: 48),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Center(widthFactor: expand ? null : 1, child: content),
            ),
          ),
        ),
      ),
    );
  }
}

/// Nút biểu tượng vuông 48x48 (ví dụ Đăng xuất ở đầu trang).
class SquareIconButton extends StatelessWidget {
  const SquareIconButton({super.key, required this.icon, required this.onPressed, required this.tooltip});

  final String icon;
  final VoidCallback? onPressed;
  final String tooltip;

  @override
  Widget build(BuildContext context) => Tooltip(
    message: tooltip,
    child: Material(
      color: Colors.white,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: const BorderSide(color: AppColors.slate200),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(12),
        onTap: onPressed,
        child: SizedBox(
          width: 48,
          height: 48,
          child: Center(child: AppIcon(icon, size: 18, color: AppColors.slate700)),
        ),
      ),
    ),
  );
}

class Brand extends StatelessWidget {
  const Brand({super.key});

  @override
  Widget build(BuildContext context) => Row(
    mainAxisSize: MainAxisSize.min,
    children: [
      Container(
        width: 40,
        height: 40,
        decoration: BoxDecoration(
          color: AppColors.blue600,
          borderRadius: BorderRadius.circular(13),
          boxShadow: const [BoxShadow(color: Color(0x352563EB), blurRadius: 9, offset: Offset(0, 4))],
        ),
        child: const Center(child: AppIcon('book', size: 21, color: Colors.white)),
      ),
      const SizedBox(width: 12),
      Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Text.rich(
            TextSpan(
              text: 'TOEIC Reading',
              style: AppText.inter(16, weight: FontWeight.w700, letterSpacing: -0.56),
              children: [
                TextSpan(
                  text: '.',
                  style: AppText.inter(16, weight: FontWeight.w700, color: AppColors.blue600),
                ),
              ],
            ),
          ),
          const SizedBox(height: 4),
          Text(
            'LUYỆN THI ĐỌC HIỂU',
            style: AppText.inter(12, weight: FontWeight.w600, color: AppColors.slate600, letterSpacing: 0.3),
          ),
        ],
      ),
    ],
  );
}

/// Viên thuốc nhỏ (nhãn trạng thái, số lượng...).
class Pill extends StatelessWidget {
  const Pill(this.text, {super.key, this.background = AppColors.blue100, this.foreground = AppColors.blue800});

  final String text;
  final Color background;
  final Color foreground;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
    decoration: BoxDecoration(color: background, borderRadius: BorderRadius.circular(999)),
    child: Text(
      text,
      style: AppText.inter(12, weight: FontWeight.w700, color: foreground, features: AppText.tabular),
    ),
  );
}

class AppProgress extends StatelessWidget {
  const AppProgress({super.key, required this.value, required this.max, this.semanticLabel});

  final num value;
  final num max;
  final String? semanticLabel;

  @override
  Widget build(BuildContext context) {
    final f = max <= 0 ? 0.0 : (value / max).clamp(0, 1).toDouble();
    return Semantics(
      label: semanticLabel,
      value: '$value/$max',
      child: ClipRRect(
        borderRadius: BorderRadius.circular(999),
        child: SizedBox(
          height: 6,
          child: Stack(
            children: [
              Container(color: AppColors.slate200),
              FractionallySizedBox(
                widthFactor: f,
                child: Container(color: AppColors.blue600),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class AppCard extends StatelessWidget {
  const AppCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(16),
    this.color = Colors.white,
    this.border = AppColors.slate200,
    this.radius = 16,
    this.shadow = false,
  });

  final Widget child;
  final EdgeInsets padding;
  final Color color;
  final Color border;
  final double radius;
  final bool shadow;

  @override
  Widget build(BuildContext context) => Container(
    width: double.infinity,
    padding: padding,
    decoration: BoxDecoration(
      color: color,
      borderRadius: BorderRadius.circular(radius),
      border: Border.all(color: border),
      boxShadow: shadow ? const [BoxShadow(color: Color(0x08172554), blurRadius: 5, offset: Offset(0, 2))] : null,
    ),
    child: child,
  );
}

/// Ô biểu tượng bo 12 (nền xanh nhạt) dùng trong thẻ.
class IconBox extends StatelessWidget {
  const IconBox(
    this.icon, {
    super.key,
    this.size = 40,
    this.background = AppColors.blue50,
    this.color = AppColors.blue700,
    this.iconSize = 20,
    this.radius = 12,
  });

  final String icon;
  final double size;
  final Color background;
  final Color color;
  final double iconSize;
  final double radius;

  @override
  Widget build(BuildContext context) => Container(
    width: size,
    height: size,
    decoration: BoxDecoration(color: background, borderRadius: BorderRadius.circular(radius)),
    child: Center(
      child: AppIcon(icon, size: iconSize, color: color),
    ),
  );
}

class EmptyState extends StatelessWidget {
  const EmptyState({super.key, required this.title, required this.message, this.icon = 'file', this.action});

  final String title;
  final String message;
  final String icon;
  final Widget? action;

  @override
  Widget build(BuildContext context) => Container(
    width: double.infinity,
    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 32),
    decoration: BoxDecoration(
      color: Colors.white,
      borderRadius: BorderRadius.circular(16),
      border: Border.all(color: AppColors.slate200),
    ),
    child: Column(
      children: [
        IconBox(icon, size: 48, iconSize: 22, color: AppColors.blue800),
        const SizedBox(height: 16),
        Text(
          title,
          textAlign: TextAlign.center,
          style: AppText.inter(16, weight: FontWeight.w700),
        ),
        const SizedBox(height: 8),
        Text(
          message,
          textAlign: TextAlign.center,
          style: AppText.inter(14, color: AppColors.slate600, height: 1.7),
        ),
        if (action != null) ...[const SizedBox(height: 16), action!],
      ],
    ),
  );
}

/// Trạng thái lỗi: thông báo thật từ máy chủ kèm nút thử lại.
class ErrorState extends StatelessWidget {
  const ErrorState({super.key, required this.message, required this.onRetry, this.title = 'Không tải được dữ liệu'});

  final String title;
  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) => Container(
    width: double.infinity,
    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 28),
    decoration: BoxDecoration(
      color: AppColors.red50,
      borderRadius: BorderRadius.circular(16),
      border: Border.all(color: AppColors.red200),
    ),
    child: Column(
      children: [
        const IconBox('alert', size: 48, iconSize: 22, background: AppColors.red100, color: AppColors.red800),
        const SizedBox(height: 16),
        Text(
          title,
          textAlign: TextAlign.center,
          style: AppText.inter(16, weight: FontWeight.w700),
        ),
        const SizedBox(height: 8),
        Text(
          message,
          textAlign: TextAlign.center,
          style: AppText.inter(14, color: AppColors.red800, height: 1.6),
        ),
        const SizedBox(height: 16),
        AppButton(label: 'Thử lại', leading: 'refresh', tone: ButtonTone.outline, onPressed: onRetry, expand: false),
      ],
    ),
  );
}

/// Khối xám mờ giữ chỗ khi đang tải (không phải dữ liệu giả).
class Skeleton extends StatelessWidget {
  const Skeleton({super.key, this.height = 16, this.width, this.radius = 8});

  final double height;
  final double? width;
  final double radius;

  @override
  Widget build(BuildContext context) => Container(
    width: width,
    height: height,
    decoration: BoxDecoration(color: AppColors.slate200, borderRadius: BorderRadius.circular(radius)),
  );
}

void showToast(BuildContext context, String message, {bool error = false}) {
  final messenger = ScaffoldMessenger.maybeOf(context);
  messenger
    ?..hideCurrentSnackBar()
    ..showSnackBar(
      SnackBar(
        behavior: SnackBarBehavior.floating,
        backgroundColor: error ? AppColors.red800 : AppColors.slate800,
        margin: const EdgeInsets.fromLTRB(16, 0, 16, 16),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        content: Text(
          message,
          style: AppText.inter(14, weight: FontWeight.w600, color: Colors.white),
        ),
      ),
    );
}
