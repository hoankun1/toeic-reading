import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';

import '../api/api_client.dart';
import '../api/student_api.dart';
import '../models/models.dart';
import '../state/format.dart';
import '../theme.dart';
import '../widgets/app_icon.dart';
import '../widgets/ui.dart';
import 'review_screen.dart';

/// Kết quả sau khi nộp / hết giờ: số câu đúng, sai, bỏ qua và điểm (GET .../result).
class ResultScreen extends StatefulWidget {
  const ResultScreen({super.key, required this.attemptId, required this.title, this.initial});

  final int attemptId;
  final String title;

  /// Kết quả đã có sẵn từ lệnh nộp bài (nếu có).
  final AttemptResult? initial;

  @override
  State<ResultScreen> createState() => _ResultScreenState();
}

class _ResultScreenState extends State<ResultScreen> {
  AttemptResult? _result;
  Review? _review;
  String? _error;
  String? _reviewError;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _result = widget.initial;
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = _result == null;
      _error = null;
      _reviewError = null;
    });
    try {
      _result ??= await StudentApi.instance.result(widget.attemptId);
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.message;
        _loading = false;
      });
      return;
    }
    if (!mounted) return;
    setState(() => _loading = false);
    try {
      final r = await StudentApi.instance.review(widget.attemptId);
      if (mounted) setState(() => _review = r);
    } on ApiException catch (e) {
      if (mounted) setState(() => _reviewError = e.message);
    }
  }

  void _home() => Navigator.of(context).popUntil((route) => route.isFirst);

  @override
  Widget build(BuildContext context) {
    final result = _result;
    return Scaffold(
      backgroundColor: AppColors.canvas,
      body: SafeArea(
        child: Column(
          children: [
            const Padding(
              padding: EdgeInsets.fromLTRB(24, 24, 24, 16),
              child: Align(alignment: Alignment.centerLeft, child: Brand()),
            ),
            Expanded(
              child: ListView(
                padding: const EdgeInsets.fromLTRB(24, 0, 24, 24),
                children: [
                  if (_loading)
                    const Padding(
                      padding: EdgeInsets.only(top: 64),
                      child: Center(child: CircularProgressIndicator(color: AppColors.blue600)),
                    )
                  else if (result == null)
                    ErrorState(title: 'Không tải được kết quả', message: _error ?? 'Đã có lỗi xảy ra.', onRetry: _load)
                  else ...[
                    _Summary(result: result, title: widget.title),
                    const SizedBox(height: 16),
                    Row(
                      children: [
                        Expanded(
                          child: _Stat(
                            label: 'Câu đúng',
                            value: result.correct,
                            icon: 'check',
                            bg: AppColors.emerald100,
                            fg: AppColors.emerald800,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: _Stat(
                            label: 'Câu sai',
                            value: result.wrong,
                            icon: 'close',
                            bg: AppColors.red100,
                            fg: AppColors.red800,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: _Stat(
                            label: 'Câu bỏ qua',
                            value: result.skipped,
                            icon: 'minus',
                            bg: AppColors.slate100,
                            fg: AppColors.slate700,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    _PartBreakdown(review: _review, error: _reviewError, onRetry: _load),
                    const SizedBox(height: 16),
                    AppButton(
                      label: 'Xem lại đáp án',
                      leading: 'book',
                      onPressed: () => Navigator.of(context).push(
                        MaterialPageRoute(
                          builder: (_) =>
                              ReviewScreen(attemptId: widget.attemptId, title: widget.title, preloaded: _review),
                        ),
                      ),
                    ),
                    const SizedBox(height: 8),
                    AppButton(label: 'Về danh sách', leading: 'home', tone: ButtonTone.outline, onPressed: _home),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _Summary extends StatelessWidget {
  const _Summary({required this.result, required this.title});

  final AttemptResult result;
  final String title;

  @override
  Widget build(BuildContext context) => AppCard(
    color: AppColors.blue50,
    border: AppColors.blue100,
    radius: 24,
    child: Column(
      children: [
        Text('Kết quả bài thi', style: AppText.inter(24, weight: FontWeight.w700, letterSpacing: -0.5)),
        const SizedBox(height: 8),
        Text(
          title,
          textAlign: TextAlign.center,
          style: AppText.inter(14, color: AppColors.slate600),
        ),
        const SizedBox(height: 8),
        SizedBox(
          width: 112,
          height: 112,
          child: Stack(
            alignment: Alignment.center,
            children: [
              CustomPaint(size: const Size(112, 112), painter: _GaugePainter(result.score100 / 100)),
              Semantics(
                label: 'Điểm: ${result.score100} trên 100',
                child: Text.rich(
                  TextSpan(
                    text: '${result.score100}',
                    style: AppText.inter(32, weight: FontWeight.w700, color: AppColors.blue800, letterSpacing: -0.64),
                    children: [
                      TextSpan(
                        text: '/100',
                        style: AppText.inter(14, color: AppColors.slate600),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 8),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const AppIcon('clock', size: 16, color: AppColors.slate700),
            const SizedBox(width: 8),
            Text(
              'Thời gian làm bài: ${formatDuration(result.duration)}',
              style: AppText.inter(14, weight: FontWeight.w500, color: AppColors.slate700),
            ),
          ],
        ),
        if (result.autoSubmitted) ...[
          const SizedBox(height: 8),
          Text(
            'Bài đã được tự động nộp khi hết giờ.',
            textAlign: TextAlign.center,
            style: AppText.inter(14, weight: FontWeight.w600, color: AppColors.slate700),
          ),
        ],
      ],
    ),
  );
}

class _GaugePainter extends CustomPainter {
  _GaugePainter(this.fraction);

  final double fraction;

  @override
  void paint(Canvas canvas, Size size) {
    final rect = Rect.fromCircle(center: size.center(Offset.zero), radius: size.width * 0.44);
    final track = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = size.width * 0.07
      ..color = AppColors.blue200;
    canvas.drawCircle(rect.center, rect.width / 2, track);
    if (fraction > 0) {
      canvas.drawArc(
        rect,
        -math.pi / 2,
        2 * math.pi * fraction.clamp(0, 1),
        false,
        track
          ..color = AppColors.blue600
          ..strokeCap = StrokeCap.round,
      );
    }
  }

  @override
  bool shouldRepaint(covariant _GaugePainter old) => old.fraction != fraction;
}

class _Stat extends StatelessWidget {
  const _Stat({required this.label, required this.value, required this.icon, required this.bg, required this.fg});

  final String label;
  final int value;
  final String icon;
  final Color bg;
  final Color fg;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 8),
    decoration: BoxDecoration(
      color: Colors.white,
      borderRadius: BorderRadius.circular(16),
      border: Border.all(color: AppColors.slate200),
    ),
    child: Column(
      children: [
        Container(
          constraints: const BoxConstraints(minWidth: 40),
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
          decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(8)),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              AppIcon(icon, size: 14, color: fg),
              const SizedBox(width: 4),
              Text(
                '$value',
                style: AppText.inter(14, weight: FontWeight.w700, color: fg, features: AppText.tabular),
              ),
            ],
          ),
        ),
        const SizedBox(height: 8),
        Text(
          label,
          textAlign: TextAlign.center,
          style: AppText.inter(14, weight: FontWeight.w600),
        ),
      ],
    ),
  );
}

class _PartBreakdown extends StatelessWidget {
  const _PartBreakdown({required this.review, required this.error, required this.onRetry});

  final Review? review;
  final String? error;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    final r = review;
    return AppCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Số câu đúng theo phần', style: AppText.inter(16, weight: FontWeight.w700)),
          const SizedBox(height: 8),
          if (r == null && error == null)
            const Column(
              children: [
                Skeleton(height: 14),
                SizedBox(height: 12),
                Skeleton(height: 14),
                SizedBox(height: 12),
                Skeleton(height: 14),
              ],
            )
          else if (r == null)
            Row(
              children: [
                Expanded(
                  child: Text(error!, style: AppText.inter(14, color: AppColors.red800, height: 1.5)),
                ),
                TextButton(
                  onPressed: onRetry,
                  child: Text(
                    'Thử lại',
                    style: AppText.inter(14, weight: FontWeight.w700, color: AppColors.blue800),
                  ),
                ),
              ],
            )
          else
            for (final part in (r.questions.map((q) => q.part).toSet().toList()..sort()))
              _row(part, r.questions.where((q) => q.part == part).toList()),
        ],
      ),
    );
  }

  Widget _row(int part, List<ReviewQuestion> qs) {
    final total = qs.length;
    final ok = qs.where((q) => q.isCorrect).length;
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text('Part $part', style: AppText.inter(14, weight: FontWeight.w600)),
              Text(
                '$ok/$total',
                style: AppText.inter(14, weight: FontWeight.w600, color: AppColors.slate600, features: AppText.tabular),
              ),
            ],
          ),
          const SizedBox(height: 8),
          AppProgress(value: ok, max: total, semanticLabel: 'Số câu đúng Part $part'),
        ],
      ),
    );
  }
}
