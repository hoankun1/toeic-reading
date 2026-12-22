import 'package:material_ui/material_ui.dart';

import '../api/api_client.dart';
import '../api/student_api.dart';
import '../models/models.dart';
import '../theme.dart';
import '../widgets/app_icon.dart';
import '../widgets/exam_widgets.dart';
import '../widgets/ui.dart';

enum _Filter { all, right, wrong, skipped }

/// Xem lại đáp án: chỉ gọi được sau khi nộp / hết giờ (server từ chối trước đó).
class ReviewScreen extends StatefulWidget {
  const ReviewScreen({super.key, required this.attemptId, required this.title, this.preloaded});

  final int attemptId;
  final String title;
  final Review? preloaded;

  @override
  State<ReviewScreen> createState() => _ReviewScreenState();
}

class _ReviewScreenState extends State<ReviewScreen> {
  Review? _review;
  String? _error;
  bool _loading = true;
  _Filter _filter = _Filter.all;

  @override
  void initState() {
    super.initState();
    _review = widget.preloaded;
    _loading = _review == null;
    if (_review == null) _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final r = await StudentApi.instance.review(widget.attemptId);
      if (mounted) {
        setState(() {
          _review = r;
          _loading = false;
        });
      }
    } on ApiException catch (e) {
      if (mounted) {
        setState(() {
          _error = e.message;
          _loading = false;
        });
      }
    }
  }

  bool _match(ReviewQuestion q) => switch (_filter) {
    _Filter.all => true,
    _Filter.right => q.isCorrect,
    _Filter.wrong => q.isWrong,
    _Filter.skipped => q.isSkipped,
  };

  @override
  Widget build(BuildContext context) {
    final review = _review;
    return Scaffold(
      backgroundColor: AppColors.canvas,
      body: SafeArea(
        child: Column(
          children: [
            const Padding(
              padding: EdgeInsets.fromLTRB(24, 24, 24, 16),
              child: Align(alignment: Alignment.centerLeft, child: Brand()),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 24),
              child: Align(
                alignment: Alignment.centerLeft,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Xem lại đáp án', style: AppText.inter(24, weight: FontWeight.w700, letterSpacing: -0.5)),
                    const SizedBox(height: 8),
                    Text(widget.title, style: AppText.inter(14, color: AppColors.slate600)),
                  ],
                ),
              ),
            ),
            if (review != null) _filters(review),
            Expanded(child: _body(review)),
            Container(
              decoration: const BoxDecoration(
                color: Colors.white,
                border: Border(top: BorderSide(color: AppColors.slate200)),
              ),
              padding: EdgeInsets.fromLTRB(16, 8, 16, 8 + MediaQuery.paddingOf(context).bottom),
              child: AppButton(
                label: 'Về danh sách',
                leading: 'home',
                tone: ButtonTone.outline,
                onPressed: () => Navigator.of(context).popUntil((route) => route.isFirst),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _filters(Review r) {
    int count(bool Function(ReviewQuestion) f) => r.questions.where(f).length;
    final items = [
      (_Filter.all, 'Tất cả', r.questions.length),
      (_Filter.right, 'Đúng', count((q) => q.isCorrect)),
      (_Filter.wrong, 'Sai', count((q) => q.isWrong)),
      (_Filter.skipped, 'Bỏ qua', count((q) => q.isSkipped)),
    ];
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 8, 24, 8),
      child: Row(
        children: [
          for (var i = 0; i < items.length; i++) ...[
            if (i > 0) const SizedBox(width: 8),
            Expanded(
              child: Semantics(
                button: true,
                selected: _filter == items[i].$1,
                child: Material(
                  color: _filter == items[i].$1 ? AppColors.blue100 : Colors.white,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                    side: BorderSide(color: _filter == items[i].$1 ? AppColors.blue200 : AppColors.slate200),
                  ),
                  child: InkWell(
                    borderRadius: BorderRadius.circular(12),
                    onTap: () => setState(() => _filter = items[i].$1),
                    child: Container(
                      constraints: const BoxConstraints(minHeight: 48),
                      alignment: Alignment.center,
                      padding: const EdgeInsets.symmetric(horizontal: 2),
                      child: FittedBox(
                        fit: BoxFit.scaleDown,
                        child: Text(
                          '${items[i].$2} (${items[i].$3})',
                          maxLines: 1,
                          style: AppText.inter(
                            13,
                            weight: FontWeight.w700,
                            color: _filter == items[i].$1 ? AppColors.blue800 : AppColors.slate700,
                            features: AppText.tabular,
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _body(Review? review) {
    if (_loading) return const Center(child: CircularProgressIndicator(color: AppColors.blue600));
    if (review == null) {
      return Padding(
        padding: const EdgeInsets.all(24),
        child: ErrorState(title: 'Không tải được bài xem lại', message: _error ?? 'Đã có lỗi xảy ra.', onRetry: _load),
      );
    }
    final shown = review.questions.where(_match).toList();
    if (shown.isEmpty) {
      final (title, msg) = switch (_filter) {
        _Filter.wrong => ('Không có câu sai', 'Không có đáp án sai trong bài làm này.'),
        _Filter.skipped => ('Không có câu bỏ qua', 'Bạn đã trả lời tất cả câu hỏi.'),
        _Filter.right => ('Không có câu đúng', 'Chưa có câu nào đúng trong bài làm này.'),
        _Filter.all => ('Chưa có câu hỏi', 'Bài làm này không có câu hỏi.'),
      };
      return ListView(
        padding: const EdgeInsets.all(24),
        children: [EmptyState(title: title, message: msg, icon: 'check')],
      );
    }
    final groups = {for (final g in review.groups) g.groupId: g};
    return ListView.builder(
      key: ValueKey(_filter),
      padding: const EdgeInsets.fromLTRB(24, 8, 24, 16),
      itemCount: shown.length,
      itemBuilder: (context, i) => Padding(
        padding: const EdgeInsets.only(bottom: 16),
        child: _ReviewCard(question: shown[i], group: shown[i].groupId == null ? null : groups[shown[i].groupId]),
      ),
    );
  }
}

class _ReviewCard extends StatefulWidget {
  const _ReviewCard({required this.question, required this.group});

  final ReviewQuestion question;
  final Group? group;

  @override
  State<_ReviewCard> createState() => _ReviewCardState();
}

class _ReviewCardState extends State<_ReviewCard> {
  bool _hintOpen = false;

  @override
  Widget build(BuildContext context) {
    final q = widget.question;
    final chosenText = q.optionBody(q.selected);
    final correctText = q.optionBody(q.correctLabel);
    final chosenColor = q.isWrong ? AppColors.red800 : (q.isSkipped ? AppColors.slate700 : AppColors.emerald800);
    final hint = (q.hint ?? '').trim();

    return AppCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text.rich(
            TextSpan(
              text: 'Câu ${q.position} ',
              style: AppText.inter(14, weight: FontWeight.w700, color: AppColors.blue800),
              children: [
                TextSpan(
                  text: '· Part ${q.part}',
                  style: AppText.inter(14, weight: FontWeight.w600, color: AppColors.slate600),
                ),
              ],
            ),
          ),
          const SizedBox(height: 8),
          if (widget.group != null && widget.group!.passages.isNotEmpty)
            PassagePanel(key: ValueKey('review-${q.position}-${widget.group!.groupId}'), group: widget.group!),
          Text(promptOf(q.stem, q.position), style: AppText.inter(14, weight: FontWeight.w600, height: 1.7)),
          const SizedBox(height: 8),
          Text(
            q.isSkipped ? 'Bạn chọn: Bỏ qua' : 'Bạn chọn: ${q.selected}${chosenText == null ? '' : ' · $chosenText'}',
            style: AppText.inter(14, weight: FontWeight.w600, color: chosenColor, height: 1.7),
          ),
          Text(
            'Đáp án đúng: ${q.correctLabel}${correctText == null ? '' : ' · $correctText'}',
            style: AppText.inter(14, weight: FontWeight.w600, color: AppColors.emerald800, height: 1.7),
          ),
          const SizedBox(height: 8),
          const Divider(height: 1, thickness: 1, color: AppColors.slate100),
          InkWell(
            borderRadius: BorderRadius.circular(8),
            onTap: () => setState(() => _hintOpen = !_hintOpen),
            child: Container(
              constraints: const BoxConstraints(minHeight: 48),
              child: Row(
                children: [
                  const AppIcon('book', size: 16, color: AppColors.blue800),
                  const SizedBox(width: 8),
                  Text(
                    'Gợi ý',
                    style: AppText.inter(14, weight: FontWeight.w700, color: AppColors.blue800),
                  ),
                  const Spacer(),
                  RotatedBox(
                    quarterTurns: _hintOpen ? 2 : 0,
                    child: const AppIcon('chevron', size: 16, color: AppColors.blue800),
                  ),
                ],
              ),
            ),
          ),
          if (_hintOpen)
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(color: AppColors.blue50, borderRadius: BorderRadius.circular(8)),
              child: Text(
                hint.isEmpty ? 'Câu này chưa có gợi ý.' : hint,
                style: AppText.inter(14, color: AppColors.slate700, height: 1.7),
              ),
            ),
        ],
      ),
    );
  }
}
