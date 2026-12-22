import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';
import 'package:path_drawing/path_drawing.dart';

/// Hình minh họa màn đăng nhập (vẽ lại từ SVG trong thiết kế: 340x181, bo 22).
class ReadingArt extends StatelessWidget {
  const ReadingArt({super.key});

  @override
  Widget build(BuildContext context) => Container(
    height: 181,
    decoration: BoxDecoration(
      color: const Color(0xFFEAF2FF),
      borderRadius: BorderRadius.circular(22),
      border: Border.all(color: const Color(0xFFDBEAFE)),
    ),
    clipBehavior: Clip.antiAlias,
    child: CustomPaint(size: const Size(double.infinity, 181), painter: _ArtPainter()),
  );
}

class _ArtPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    // "xMidYMid slice": phủ kín khung, giữ tỉ lệ 340x181.
    final scale = math.max(size.width / 340, size.height / 181);
    canvas.save();
    canvas.translate((size.width - 340 * scale) / 2, (size.height - 181 * scale) / 2);
    canvas.scale(scale);

    final full = const Rect.fromLTWH(0, 0, 340, 181);
    canvas.drawRect(
      full,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFFF0F6FF), Color(0xFFCDDEFF)],
        ).createShader(full),
    );
    final dot = Paint()..color = const Color(0x8C9ABCFF);
    for (double x = 2; x < 340; x += 14) {
      for (double y = 2; y < 181; y += 14) {
        canvas.drawCircle(Offset(x, y), 1, dot);
      }
    }

    final ring = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1
      ..color = const Color(0xFFB1CBFD);
    canvas.drawCircle(const Offset(170, 93), 66, ring);
    final dashed = Path()..addOval(Rect.fromCircle(center: const Offset(170, 93), radius: 80));
    canvas.drawPath(dashPath(dashed, dashArray: CircularIntervalList<double>([3, 5])), ring);

    canvas.save();
    canvas.translate(170, 99);
    canvas.rotate(-13 * math.pi / 180);
    canvas.drawOval(
      Rect.fromCenter(center: Offset.zero, width: 260, height: 66),
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1
        ..color = const Color(0xB38DB4FF),
    );
    canvas.restore();

    // Cuốn sách (xoay -8° quanh (170, 92)).
    canvas.save();
    canvas.translate(170, 92);
    canvas.rotate(-8 * math.pi / 180);
    canvas.translate(-170, -92);

    final cover = parseSvgPathData('M91 60q40-18 79 3 39-21 79-3v79q-39-13-79 8-40-21-79-8Z');
    canvas.drawShadow(cover.shift(const Offset(0, 6)), const Color(0xFF245AC6), 8, false);
    canvas.drawPath(
      cover,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF538BFF), Color(0xFF124BCC)],
        ).createShader(const Rect.fromLTWH(91, 47, 157, 97)),
    );
    canvas.drawPath(parseSvgPathData('M97 54q34-15 73 5v80q-36-20-73-10Z'), Paint()..color = const Color(0xFFF8FBFF));
    final paperRect = const Rect.fromLTWH(170, 54, 73, 90);
    canvas.drawPath(
      parseSvgPathData('M170 59q37-20 73-5v75q-37-10-73 10Z'),
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFFDAE8FF), Colors.white],
          stops: [0, 0.55],
        ).createShader(paperRect),
    );
    canvas.drawPath(
      parseSvgPathData(
        'M110 70q20-5 45 6m-45 6q20-5 45 6m-45 6q20-5 35 2m39-20q23-10 46-6m-46 18q23-10 46-6m-46 18q16-7 33-7',
      ),
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.5
        ..strokeCap = StrokeCap.round
        ..color = const Color(0xFFA1BEF6),
    );
    canvas.drawPath(parseSvgPathData('M216 49q6 0 12 1v30l-6-5-6 5Z'), Paint()..color = const Color(0xFF3170F2));
    canvas.restore();

    final plus = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2
      ..strokeCap = StrokeCap.round
      ..color = const Color(0xFF2563EB);
    canvas.drawPath(parseSvgPathData('M265 42v18m-9-9h18M73 114v14m-7-7h14'), plus);
    final blue = Paint()..color = const Color(0xFF4B83F4);
    canvas.drawCircle(const Offset(69, 61), 3, blue);
    canvas.drawCircle(const Offset(273, 115), 3, blue);
    canvas.drawCircle(const Offset(249, 149), 2, blue);
    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
