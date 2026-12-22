import 'package:material_ui/material_ui.dart';
import 'package:path_drawing/path_drawing.dart';

/// Bộ biểu tượng nét 1.7 (viewBox 24) lấy nguyên đường vẽ SVG từ bản thiết kế Figma Make.
const Map<String, String> _paths = {
  'book': 'M12 7v14m0-14C9 4 5 4 2 5v14c3-1 7-1 10 2 3-3 7-3 10-2V5c-3-1-7-1-10 2Z',
  'arrow': 'M4 12h15m-6-6 6 6-6 6',
  'back': 'M20 12H5m6-6-6 6 6 6',
  'clock': 'M12 8v4l2.5 2.5M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
  'file': 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Zm0 0v6h6M8 13h8m-8 4h6',
  'user': 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m12-14a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  'lock': 'M6 10V7a6 6 0 0 1 12 0v3M5 10h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z',
  'eye': 'M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  'hide': 'm3 3 18 18M10 6a14 14 0 0 1 2 0c6.4 0 10 6 10 6a16 16 0 0 1-3 3.4M6.5 7.5C3.6 9.2 2 12 2 12s3.6 6 10 6a11 11 0 0 0 4.5-1',
  'grid': 'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
  'check': 'm5 12 4 4L19 6',
  'close': 'm6 6 12 12M18 6 6 18',
  'minus': 'M6 12h12',
  'alert': 'M12 8v5m0 3h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
  'logout': 'M10 17l5-5-5-5m5 5H2m12-8h6a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6',
  'trophy': 'M8 21h8m-4-4v4M7 4h10v7a5 5 0 0 1-10 0Zm0 2H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4',
  'home': 'm3 10 9-7 9 7v10H3zm6 10v-6h6v6',
  'search': 'M20 20l-4-4m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
  'chevron': 'm6 9 6 6 6-6',
  'mail': 'M3 5h18v14H3zm0 1 9 7 9-7',
  'image': 'M3 4h18v16H3zm0 13 5-5 4 4 3-3 6 6m-5-9h.01',
  'refresh': 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7',
  'wifi': 'M2 9a15 15 0 0 1 20 0M5 12.5a10.5 10.5 0 0 1 14 0M8.5 16a5.5 5.5 0 0 1 7 0M12 19.5h.01',
};

final Map<String, Path> _cache = {};

Path _pathOf(String name) => _cache.putIfAbsent(name, () => parseSvgPathData(_paths[name]!));

class AppIcon extends StatelessWidget {
  const AppIcon(this.name, {super.key, this.size = 20, this.color, this.stroke = 1.7});

  final String name;
  final double size;
  final Color? color;
  final double stroke;

  @override
  Widget build(BuildContext context) {
    final c = color ?? DefaultTextStyle.of(context).style.color ?? Colors.black;
    return SizedBox(
      width: size,
      height: size,
      child: CustomPaint(painter: _IconPainter(_pathOf(name), c, stroke)),
    );
  }
}

class _IconPainter extends CustomPainter {
  _IconPainter(this.path, this.color, this.stroke);

  final Path path;
  final Color color;
  final double stroke;

  @override
  void paint(Canvas canvas, Size size) {
    final scale = size.width / 24;
    canvas.save();
    canvas.scale(scale);
    canvas.drawPath(
      path,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = stroke
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round
        ..color = color,
    );
    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant _IconPainter old) => old.color != color || old.path != path || old.stroke != stroke;
}
