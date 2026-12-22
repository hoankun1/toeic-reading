import 'package:material_ui/material_ui.dart';

import '../api/api_client.dart';
import '../api/student_api.dart';
import '../models/models.dart';
import '../theme.dart';
import '../widgets/app_icon.dart';
import '../widgets/ui.dart';
import 'exam_screen.dart';

/// "Xác nhận trước khi thi": chỉ khi bấm bắt đầu mới gọi POST /exams/{id}/start.
class PreflightScreen extends StatefulWidget {
  const PreflightScreen({super.key, required this.exam});

  final OpenExam exam;

  @override
  State<PreflightScreen> createState() => _PreflightScreenState();
}

class _PreflightScreenState extends State<PreflightScreen> {
  bool _busy = false;
  String? _error;

  Future<void> _start() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final attemptId = await StudentApi.instance.start(widget.exam.examId);
      if (!mounted) return;
      await Navigator.of(context).pushReplacement(
        MaterialPageRoute(
          builder: (_) => ExamScreen(attemptId: attemptId, title: widget.exam.title),
        ),
      );
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final exam = widget.exam;
    final rules = [
      ('clock', '${exam.minutes} phút'),
      ('grid', '${exam.questionCount} câu'),
      ('lock', 'Bài làm được tự động nộp khi hết giờ.'),
      ('check', 'Có thể đổi hoặc hủy đáp án trước khi nộp bài.'),
    ];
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
                  Align(
                    alignment: Alignment.centerLeft,
                    child: AppButton(
                      label: 'Danh sách đề',
                      leading: 'back',
                      tone: ButtonTone.outline,
                      expand: false,
                      onPressed: _busy ? null : () => Navigator.of(context).pop(),
                    ),
                  ),
                  const SizedBox(height: 16),
                  AppCard(
                    color: AppColors.blue50,
                    border: AppColors.blue100,
                    radius: 24,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const IconBox(
                          'file',
                          size: 48,
                          iconSize: 22,
                          background: AppColors.blue600,
                          color: Colors.white,
                        ),
                        const SizedBox(height: 16),
                        Text(
                          'Xác nhận trước khi thi',
                          style: AppText.inter(24, weight: FontWeight.w700, letterSpacing: -0.5),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          exam.title,
                          style: AppText.inter(14, weight: FontWeight.w600, color: AppColors.blue800),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                  AppCard(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('Quy định làm bài', style: AppText.inter(16, weight: FontWeight.w700)),
                        const SizedBox(height: 8),
                        for (var i = 0; i < rules.length; i++) ...[
                          if (i > 0) const Divider(height: 1, thickness: 1, color: AppColors.slate100),
                          Padding(
                            padding: const EdgeInsets.symmetric(vertical: 8),
                            child: Row(
                              children: [
                                IconBox(rules[i].$1, size: 32, iconSize: 17, radius: 8, color: AppColors.blue800),
                                const SizedBox(width: 8),
                                Expanded(
                                  child: Text(
                                    rules[i].$2,
                                    style: AppText.inter(14, color: AppColors.slate700, height: 1.7),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                  if (_error != null) ...[
                    const SizedBox(height: 16),
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: AppColors.red50,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: AppColors.red200),
                      ),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Padding(
                            padding: EdgeInsets.only(top: 2),
                            child: AppIcon('alert', size: 18, color: AppColors.red800),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              _error!,
                              style: AppText.inter(14, weight: FontWeight.w600, color: AppColors.red800, height: 1.5),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                  const SizedBox(height: 16),
                  AppButton(label: 'Bắt đầu làm bài', trailing: 'arrow', loading: _busy, onPressed: _start),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
