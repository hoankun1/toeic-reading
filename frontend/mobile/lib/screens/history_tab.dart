import 'package:material_ui/material_ui.dart';

import '../api/api_client.dart';
import '../api/student_api.dart';
import '../models/models.dart';
import '../state/format.dart';
import '../theme.dart';
import '../widgets/ui.dart';
import 'result_screen.dart';

/// Tab "Lịch sử": các lượt đã nộp hoặc hết giờ (GET /api/student/attempts).
class HistoryTab extends StatefulWidget {
  const HistoryTab({super.key, required this.refresh, required this.onGoExams});

  final ValueNotifier<int> refresh;
  final VoidCallback onGoExams;

  @override
  State<HistoryTab> createState() => _HistoryTabState();
}

class _HistoryTabState extends State<HistoryTab> {
  List<HistoryItem>? _items;
  String? _error;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    widget.refresh.addListener(_silentReload);
    _load();
  }

  @override
  void dispose() {
    widget.refresh.removeListener(_silentReload);
    super.dispose();
  }

  void _silentReload() => _load(silent: true);

  Future<void> _load({bool silent = false}) async {
    if (!silent) {
      setState(() {
        _loading = true;
        _error = null;
      });
    }
    try {
      final r = await StudentApi.instance.history();
      if (!mounted) return;
      setState(() {
        _items = r;
        _error = null;
        _loading = false;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        if (_items == null || !silent) _error = e.message;
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final items = _items;
    return RefreshIndicator(
      color: AppColors.blue600,
      onRefresh: () => _load(silent: true),
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(24, 0, 24, 16),
        children: [
          Text('Lịch sử luyện thi', style: AppText.inter(24, weight: FontWeight.w700, letterSpacing: -0.5)),
          const SizedBox(height: 8),
          Text('Các bài bạn đã nộp hoặc đã hết giờ.', style: AppText.inter(14, color: AppColors.slate600)),
          const SizedBox(height: 16),
          if (_loading && items == null)
            for (var i = 0; i < 3; i++)
              const Padding(
                padding: EdgeInsets.only(bottom: 16),
                child: AppCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Skeleton(height: 14, width: 180),
                      SizedBox(height: 8),
                      Skeleton(height: 12, width: 120),
                      SizedBox(height: 12),
                      Skeleton(height: 48, radius: 12),
                    ],
                  ),
                ),
              )
          else if (_error != null && items == null)
            ErrorState(message: _error!, onRetry: _load)
          else if (items != null && items.isEmpty)
            EmptyState(
              title: 'Chưa có bài làm',
              message: 'Kết quả sẽ xuất hiện tại đây sau khi bạn nộp bài.',
              icon: 'clock',
              action: AppButton(
                label: 'Tìm đề thi',
                tone: ButtonTone.outline,
                expand: false,
                onPressed: widget.onGoExams,
              ),
            )
          else if (items != null)
            for (final item in items)
              Padding(
                padding: const EdgeInsets.only(bottom: 16),
                child: AppCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Expanded(
                            child: Text(item.title, style: AppText.inter(14, weight: FontWeight.w700, height: 1.4)),
                          ),
                          const SizedBox(width: 8),
                          Pill('${item.score100}/100'),
                        ],
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '${formatDuration(item.duration)} · ${item.autoSubmitted ? 'Hết giờ, tự động nộp' : 'Đã nộp'}',
                        style: AppText.inter(14, color: AppColors.slate600, height: 1.6),
                      ),
                      Text(
                        formatDateTime(item.submittedAt),
                        style: AppText.inter(13, color: AppColors.slate600, height: 1.6),
                      ),
                      const SizedBox(height: 8),
                      AppButton(
                        label: 'Xem kết quả',
                        tone: ButtonTone.outline,
                        onPressed: () => Navigator.of(context).push(
                          MaterialPageRoute(
                            builder: (_) => ResultScreen(attemptId: item.attemptId, title: item.title),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
          if (_error != null && items != null)
            Text(
              _error!,
              style: AppText.inter(14, weight: FontWeight.w600, color: AppColors.red800),
            ),
        ],
      ),
    );
  }
}
