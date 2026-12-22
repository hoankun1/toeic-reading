import 'package:material_ui/material_ui.dart';

import '../api/api_client.dart';
import '../api/student_api.dart';
import '../models/models.dart';
import '../state/auth_store.dart';
import '../theme.dart';
import '../widgets/app_icon.dart';
import '../widgets/ui.dart';
import 'exam_screen.dart';
import 'preflight_screen.dart';

/// Tab "Đề thi": chỉ liệt kê đề đã được giảng viên xuất bản (GET /api/student/exams).
class ExamListTab extends StatefulWidget {
  const ExamListTab({super.key, required this.refresh, required this.onGoHistory});

  final ValueNotifier<int> refresh;
  final VoidCallback onGoHistory;

  @override
  State<ExamListTab> createState() => _ExamListTabState();
}

class _ExamListTabState extends State<ExamListTab> {
  List<OpenExam>? _exams;
  String? _error;
  bool _loading = true;
  int? _opening;
  final _search = TextEditingController();
  String _query = '';

  @override
  void initState() {
    super.initState();
    widget.refresh.addListener(_silentReload);
    _load();
  }

  @override
  void dispose() {
    widget.refresh.removeListener(_silentReload);
    _search.dispose();
    super.dispose();
  }

  Future<void> _load({bool silent = false}) async {
    if (!silent) {
      setState(() {
        _loading = true;
        _error = null;
      });
    }
    try {
      final r = await StudentApi.instance.exams();
      if (!mounted) return;
      setState(() {
        _exams = r;
        _error = null;
        _loading = false;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        // Tải lại ngầm thất bại thì giữ danh sách cũ, chỉ báo lỗi khi chưa có dữ liệu.
        if (_exams == null || !silent) _error = e.message;
        _loading = false;
      });
    }
  }

  void _silentReload() => _load(silent: true);

  Future<void> _start(OpenExam exam) async {
    if (exam.inProgressAttemptId == null) {
      await Navigator.of(context).push(MaterialPageRoute(builder: (_) => PreflightScreen(exam: exam)));
      if (mounted) _load(silent: true);
      return;
    }
    // Tiếp tục: start trả lại đúng lượt đang làm dở (hoặc lượt mới nếu lượt cũ đã hết hạn).
    setState(() => _opening = exam.examId);
    try {
      final attemptId = await StudentApi.instance.start(exam.examId);
      if (!mounted) return;
      await Navigator.of(context).push(
        MaterialPageRoute(
          builder: (_) => ExamScreen(attemptId: attemptId, title: exam.title),
        ),
      );
    } on ApiException catch (e) {
      if (mounted) showToast(context, e.message, error: true);
    } finally {
      if (mounted) {
        setState(() => _opening = null);
        _load(silent: true);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final exams = _exams;
    final q = _query.trim().toLowerCase();
    final shown = exams == null ? <OpenExam>[] : exams.where((e) => e.title.toLowerCase().contains(q)).toList();

    return RefreshIndicator(
      color: AppColors.blue600,
      onRefresh: () => _load(silent: true),
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
        padding: const EdgeInsets.fromLTRB(24, 0, 24, 16),
        children: [
          _Hero(name: AuthStore.instance.userName),
          const SizedBox(height: 16),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text('Danh sách đề thi', style: AppText.inter(19, weight: FontWeight.w700, letterSpacing: -0.19)),
              if (exams != null) Pill('${shown.length} đề thi'),
            ],
          ),
          const SizedBox(height: 16),
          _SearchBox(
            controller: _search,
            onChanged: (v) => setState(() => _query = v),
            onClear: () {
              _search.clear();
              setState(() => _query = '');
            },
          ),
          const SizedBox(height: 16),
          if (_loading && exams == null)
            for (var i = 0; i < 3; i++) const Padding(padding: EdgeInsets.only(bottom: 8), child: _CardSkeleton())
          else if (_error != null && exams == null)
            ErrorState(message: _error!, onRetry: _load)
          else if (exams != null && exams.isEmpty)
            const EmptyState(
              title: 'Chưa có đề nào được xuất bản',
              message: 'Khi giảng viên xuất bản đề thi, đề sẽ xuất hiện ở đây.',
            )
          else if (shown.isEmpty)
            EmptyState(
              title: 'Chưa có đề thi',
              message: 'Không tìm thấy đề thi phù hợp. Hãy thử một tên khác.',
              icon: 'search',
              action: AppButton(
                label: 'Xóa tìm kiếm',
                tone: ButtonTone.outline,
                expand: false,
                onPressed: () {
                  _search.clear();
                  setState(() => _query = '');
                },
              ),
            )
          else
            for (var i = 0; i < shown.length; i++)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: _ExamCard(
                  exam: shown[i],
                  primary: i == 0 || shown[i].inProgressAttemptId != null,
                  busy: _opening == shown[i].examId,
                  onPressed: _opening != null ? null : () => _start(shown[i]),
                ),
              ),
          if (_error != null && exams != null) ...[
            const SizedBox(height: 8),
            Text(
              _error!,
              style: AppText.inter(14, weight: FontWeight.w600, color: AppColors.red800),
            ),
          ],
        ],
      ),
    );
  }
}

class _Hero extends StatelessWidget {
  const _Hero({required this.name});

  final String name;

  @override
  Widget build(BuildContext context) => ClipRRect(
    borderRadius: BorderRadius.circular(24),
    child: Container(
      width: double.infinity,
      color: AppColors.blue700,
      padding: const EdgeInsets.all(16),
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          // Trang trí như thiết kế: vòng 192 (viền trắng 30%), vành 20px trắng 10%, đường ngoài lệch 41px trắng 15%.
          const Positioned(
            right: -40 - 16 - 41,
            bottom: -80 - 16 - 41,
            child: CustomPaint(size: Size(274, 274), painter: _HeroRings()),
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'GÓC LUYỆN THI',
                style: AppText.inter(12, weight: FontWeight.w600, color: AppColors.blue100, letterSpacing: 1.44),
              ),
              const SizedBox(height: 8),
              Text(
                name.isEmpty ? 'Xin chào!' : 'Xin chào, $name',
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: AppText.inter(
                  28,
                  weight: FontWeight.w700,
                  color: Colors.white,
                  height: 1.25,
                  letterSpacing: -1.12,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                'Sẵn sàng thử sức với phần Đọc hiểu?',
                style: AppText.inter(14, color: AppColors.blue50, height: 1.7),
              ),
            ],
          ),
        ],
      ),
    ),
  );
}

class _SearchBox extends StatelessWidget {
  const _SearchBox({required this.controller, required this.onChanged, required this.onClear});

  final TextEditingController controller;
  final ValueChanged<String> onChanged;
  final VoidCallback onClear;

  @override
  Widget build(BuildContext context) => Container(
    constraints: const BoxConstraints(minHeight: 48),
    padding: const EdgeInsets.only(left: 16),
    decoration: BoxDecoration(
      color: Colors.white,
      borderRadius: BorderRadius.circular(12),
      border: Border.all(color: AppColors.slate200),
    ),
    child: Row(
      children: [
        const AppIcon('search', size: 18, color: AppColors.slate600),
        const SizedBox(width: 8),
        Expanded(
          child: TextField(
            controller: controller,
            onChanged: onChanged,
            style: AppText.inter(14),
            cursorColor: AppColors.blue600,
            decoration: InputDecoration(
              border: InputBorder.none,
              enabledBorder: InputBorder.none,
              focusedBorder: InputBorder.none,
              isDense: true,
              contentPadding: const EdgeInsets.symmetric(vertical: 14),
              hintText: 'Tìm theo tên đề thi',
              hintStyle: AppText.inter(14, color: AppColors.slate600),
            ),
          ),
        ),
        if (controller.text.isNotEmpty)
          InkWell(
            borderRadius: BorderRadius.circular(12),
            onTap: onClear,
            child: const SizedBox(
              width: 48,
              height: 48,
              child: Center(child: AppIcon('close', size: 18, color: AppColors.slate600)),
            ),
          )
        else
          const SizedBox(width: 16),
      ],
    ),
  );
}

class _ExamCard extends StatelessWidget {
  const _ExamCard({required this.exam, required this.primary, required this.busy, required this.onPressed});

  final OpenExam exam;
  final bool primary;
  final bool busy;
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    final resuming = exam.inProgressAttemptId != null;
    return AppCard(
      shadow: true,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const IconBox('file'),
              const SizedBox(width: 8),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(exam.title, style: AppText.inter(14, weight: FontWeight.w700, height: 1.4)),
                    const SizedBox(height: 4),
                    Wrap(
                      crossAxisAlignment: WrapCrossAlignment.center,
                      spacing: 8,
                      children: [
                        Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const AppIcon('clock', size: 14, color: AppColors.slate600),
                            const SizedBox(width: 4),
                            Text('${exam.minutes} phút', style: AppText.inter(14, color: AppColors.slate600)),
                          ],
                        ),
                        Text('${exam.questionCount} câu', style: AppText.inter(14, color: AppColors.slate600)),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              resuming
                  ? const Pill('Đang làm dở', background: AppColors.orange100, foreground: AppColors.orange800)
                  : const Pill('Đang mở', background: AppColors.emerald100, foreground: AppColors.emerald800),
            ],
          ),
          const SizedBox(height: 8),
          AppButton(
            label: resuming ? 'Tiếp tục làm bài' : 'Bắt đầu thi',
            trailing: 'arrow',
            tone: primary ? ButtonTone.primary : ButtonTone.outline,
            loading: busy,
            onPressed: onPressed,
          ),
        ],
      ),
    );
  }
}

class _CardSkeleton extends StatelessWidget {
  const _CardSkeleton();

  @override
  Widget build(BuildContext context) => const AppCard(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Skeleton(width: 40, height: 40, radius: 12),
            SizedBox(width: 8),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [Skeleton(height: 14, width: 160), SizedBox(height: 8), Skeleton(height: 12, width: 100)],
              ),
            ),
          ],
        ),
        SizedBox(height: 12),
        Skeleton(height: 48, radius: 12),
      ],
    ),
  );
}

class _HeroRings extends CustomPainter {
  const _HeroRings();

  @override
  void paint(Canvas canvas, Size size) {
    final c = size.center(Offset.zero);
    // vành 20px trắng 10% bên ngoài vòng 192
    canvas.drawCircle(
      c,
      96 + 10,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 20
        ..color = const Color(0x1AFFFFFF),
    );
    // viền vòng chính trắng 30%
    canvas.drawCircle(
      c,
      95.5,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1
        ..color = const Color(0x4DFFFFFF),
    );
    // đường ngoài lệch 41px trắng 15%
    canvas.drawCircle(
      c,
      136.5,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1
        ..color = const Color(0x26FFFFFF),
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
