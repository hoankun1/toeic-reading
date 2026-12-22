import 'dart:async';
import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';

import '../api/api_client.dart';
import '../api/student_api.dart';
import '../config.dart';
import '../models/models.dart';
import '../state/format.dart';
import '../theme.dart';
import '../widgets/app_icon.dart';
import '../widgets/exam_widgets.dart';
import '../widgets/ui.dart';
import 'result_screen.dart';

/// Màn làm bài. Đồng hồ dựa vào thời gian còn lại do SERVER trả (remainingMs) và được đồng bộ
/// lại định kỳ / khi app quay lại từ nền. Mọi lần chọn hoặc hủy chọn đều gọi PUT answers ngay.
class ExamScreen extends StatefulWidget {
  const ExamScreen({super.key, required this.attemptId, required this.title});

  final int attemptId;
  final String title;

  @override
  State<ExamScreen> createState() => _ExamScreenState();
}

class _ExamScreenState extends State<ExamScreen> with WidgetsBindingObserver {
  static const int _firstPosition = 101;

  final _api = StudentApi.instance;
  final _scroll = ScrollController();

  AttemptData? _data;
  Map<int, Question> _byPosition = {};
  Map<int, Group> _groupById = {};
  String? _loadError;

  /// Đáp án đang hiển thị: vị trí -> nhãn A–D (null = chưa chọn).
  final Map<int, String?> _answers = {};

  /// Các vị trí có thay đổi chưa được máy chủ xác nhận.
  final Set<int> _dirty = {};

  /// Các vị trí lưu thất bại do mất mạng (giữ nguyên trên màn hình, cho thử lại).
  final Set<int> _failed = {};
  final Map<int, Future<void>> _flights = {};

  int _current = _firstPosition;

  // Đồng hồ: mốc thời gian còn lại do server trả + đồng hồ đơn điệu cục bộ.
  final Stopwatch _clock = Stopwatch();
  int _baseRemainingMs = 0;
  int _seconds = 0;
  Timer? _ticker;
  Timer? _syncTimer;
  Timer? _retrySubmitTimer;

  bool _warned5 = false;
  bool _warned1 = false;
  bool _timeUp = false;
  bool _submitBusy = false;
  bool _leaving = false;
  String? _timeUpError;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _load();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _ticker?.cancel();
    _syncTimer?.cancel();
    _retrySubmitTimer?.cancel();
    _scroll.dispose();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    // Quay lại từ nền / mở lại: tính lại thời gian từ server.
    if (state == AppLifecycleState.resumed) _resync();
  }

  // ---------------------------------------------------------------- tải dữ liệu

  Future<void> _load() async {
    setState(() => _loadError = null);
    try {
      final d = await _api.attempt(widget.attemptId);
      if (!mounted) return;
      _applyAttempt(d, initial: true);
    } on ApiException catch (e) {
      if (!mounted) return;
      if (_looksEnded(e)) {
        // Lượt đã nộp hoặc hết hạn: chuyển thẳng sang kết quả.
        await _openResultOrError(e);
      } else {
        setState(() => _loadError = e.message);
      }
    }
  }

  bool _looksEnded(ApiException e) => !e.network && e.message.toLowerCase().contains('kết thúc');

  Future<void> _openResultOrError(ApiException original) async {
    try {
      final r = await _api.result(widget.attemptId);
      _goResult(r);
    } on ApiException {
      if (mounted) setState(() => _loadError = original.message);
    }
  }

  void _applyAttempt(AttemptData d, {bool initial = false, bool overwriteAll = false}) {
    _byPosition = {for (final q in d.questions) q.position: q};
    _groupById = {for (final g in d.groups) g.groupId: g};
    setState(() {
      _data = d;
      for (final q in d.questions) {
        if (initial || overwriteAll || !_dirty.contains(q.position)) _answers[q.position] = q.selected;
      }
      if (overwriteAll) {
        _dirty.clear();
        _failed.clear();
      }
      if (initial) {
        final firstBlank = d.questions.where((q) => _answers[q.position] == null);
        _current = firstBlank.isEmpty ? _firstPosition : firstBlank.first.position;
      }
    });
    _anchor(d.remainingMs);
    if (initial) {
      _ticker = Timer.periodic(const Duration(milliseconds: 250), (_) => _tick());
      _syncTimer = Timer.periodic(AppConfig.timeSyncInterval, (_) => _periodicSync());
    }
  }

  void _anchor(int remainingMs) {
    _baseRemainingMs = remainingMs;
    _clock
      ..reset()
      ..start();
    _tick();
  }

  int get _remainingMs => _baseRemainingMs - _clock.elapsedMilliseconds;

  void _tick() {
    if (!mounted || _data == null || _leaving) return;
    final ms = _remainingMs;
    final sec = math.max(0, (ms / 1000).ceil());
    if (sec != _seconds) setState(() => _seconds = sec);
    if (sec <= 60 && !_warned1) {
      _warned1 = true;
      _warned5 = true;
      if (sec > 0) showToast(context, 'Chỉ còn 1 phút! Hãy kiểm tra lại các câu chưa làm.', error: true);
    } else if (sec <= 300 && !_warned5) {
      _warned5 = true;
      showToast(context, 'Còn 5 phút! Hãy kiểm tra lại bài làm.', error: true);
    }
    if (ms <= 0 && !_timeUp) _onTimeUp();
  }

  Future<void> _periodicSync() async {
    final ok = await _resync();
    if (ok && _failed.isNotEmpty) _retryFailed();
  }

  /// Đồng bộ lại với server: thời gian còn lại và các đáp án không có thay đổi chờ gửi.
  /// Trả true nếu liên lạc được với máy chủ.
  Future<bool> _resync({bool overwriteAll = false}) async {
    if (_data == null || _timeUp || _leaving) return false;
    try {
      final d = await _api.attempt(widget.attemptId);
      if (!mounted || _leaving) return true;
      _applyAttempt(d, overwriteAll: overwriteAll);
      return true;
    } on ApiException catch (e) {
      if (e.network) return false;
      if (_looksEnded(e) && mounted) _onTimeUp();
      return false;
    }
  }

  // ------------------------------------------------------------------- hết giờ

  void _onTimeUp() {
    if (_timeUp || _leaving) return;
    setState(() {
      _timeUp = true;
      _seconds = 0;
    });
    // Đóng bảng câu hỏi / hộp thoại đang mở (nếu có).
    Navigator.of(context).popUntil((route) => route is! PopupRoute);
    _autoSubmit();
  }

  Future<void> _autoSubmit() async {
    _retrySubmitTimer?.cancel();
    if (_leaving) return;
    setState(() => _timeUpError = null);
    try {
      // Quá hạn thì server tự khóa lượt khi nhận lệnh nộp.
      final o = await _api.submit(widget.attemptId, confirm: true);
      final result = o.result ?? await _api.result(widget.attemptId);
      _goResult(result);
    } on ApiException catch (e) {
      if (!mounted || _leaving) return;
      setState(() => _timeUpError = e.message);
      _retrySubmitTimer = Timer(const Duration(seconds: 4), _autoSubmit);
    }
  }

  void _goResult(AttemptResult result) {
    if (!mounted || _leaving) return;
    _leaving = true;
    _ticker?.cancel();
    _syncTimer?.cancel();
    _retrySubmitTimer?.cancel();
    Navigator.of(context).pushReplacement(
      MaterialPageRoute(
        builder: (_) => ResultScreen(attemptId: widget.attemptId, title: widget.title, initial: result),
      ),
    );
  }

  // --------------------------------------------------------------- chọn đáp án

  void _choose(Question q, String label) {
    if (_timeUp || _submitBusy) return;
    final next = _answers[q.position] == label ? null : label; // chạm lại = hủy chọn
    setState(() {
      _answers[q.position] = next;
      _dirty.add(q.position);
      _failed.remove(q.position);
    });
    _flush(q.position);
  }

  /// Gửi giá trị mới nhất của một câu; nếu sinh viên đổi tiếp khi đang gửi thì gửi lại.
  Future<void> _flush(int position) {
    final existing = _flights[position];
    if (existing != null) return existing;
    final f = _flushLoop(position).whenComplete(() => _flights.remove(position));
    _flights[position] = f;
    return f;
  }

  Future<void> _flushLoop(int position) async {
    while (true) {
      final value = _answers[position];
      try {
        await _api.saveAnswer(widget.attemptId, position, value);
      } on ApiException catch (e) {
        if (!mounted) return;
        if (e.network) {
          setState(() => _failed.add(position));
          showToast(context, 'Chưa lưu được đáp án câu $position. ${e.message}', error: true);
        } else {
          // Server từ chối (ví dụ quá hạn): hiển thị đúng lỗi và quay về trạng thái của server.
          showToast(context, e.message, error: true);
          setState(() {
            _dirty.remove(position);
            _failed.remove(position);
          });
          _resync(overwriteAll: true);
        }
        return;
      }
      if (!mounted) return;
      if (_answers[position] == value) {
        setState(() {
          _dirty.remove(position);
          _failed.remove(position);
        });
        return;
      }
      // Giá trị đã đổi trong lúc gửi: gửi lại giá trị mới.
    }
  }

  Future<void> _retryFailed() async {
    final list = _failed.toList();
    setState(() => _failed.clear());
    await Future.wait(list.map(_flush));
  }

  // ------------------------------------------------------------------- nộp bài

  Future<void> _submit() async {
    if (_timeUp || _submitBusy || _data == null) return;
    setState(() => _submitBusy = true);
    try {
      if (_failed.isNotEmpty) await _retryFailed();
      await Future.wait(_flights.values.toList());
      if (_dirty.isNotEmpty || _failed.isNotEmpty) {
        if (mounted) {
          await _info(
            'Chưa lưu được đáp án',
            'Còn ${_dirty.length + _failed.length} đáp án chưa được lưu lên máy chủ. Kiểm tra kết nối rồi thử nộp lại.',
          );
        }
        return;
      }
      final first = await _api.submit(widget.attemptId, confirm: false);
      if (first.submitted && first.result != null) {
        _goResult(first.result!);
        return;
      }
      if (!mounted) return;
      final missing = _data!.questions.where((q) => _answers[q.position] == null).map((q) => q.position).toList();
      final go = await _confirmSubmit(first.unanswered, missing);
      if (go != true) return;
      final done = await _api.submit(widget.attemptId, confirm: true);
      _goResult(done.result ?? await _api.result(widget.attemptId));
    } on ApiException catch (e) {
      if (!mounted) return;
      if (_looksEnded(e)) {
        _onTimeUp();
      } else {
        showToast(context, e.message, error: true);
      }
    } finally {
      if (mounted) setState(() => _submitBusy = false);
    }
  }

  Future<bool?> _confirmSubmit(int unanswered, List<int> missing) => showDialog<bool>(
    context: context,
    barrierDismissible: true,
    builder: (context) => Dialog(
      backgroundColor: Colors.white,
      insetPadding: const EdgeInsets.all(16),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const IconBox('file', size: 48, background: AppColors.blue100, color: AppColors.blue800),
              const SizedBox(height: 16),
              Text(
                'Xác nhận nộp bài',
                style: AppText.inter(20, weight: FontWeight.w700, height: 1.25, letterSpacing: -0.4),
              ),
              const SizedBox(height: 8),
              Text(
                unanswered > 0
                    ? 'Bạn còn $unanswered câu chưa làm. Nộp bài?'
                    : 'Bạn đã hoàn thành tất cả ${_data!.questions.length} câu. Nộp bài?',
                style: AppText.inter(14, color: AppColors.slate600, height: 1.7),
              ),
              if (unanswered > 0 && missing.isNotEmpty) ...[
                const SizedBox(height: 16),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(color: AppColors.slate100, borderRadius: BorderRadius.circular(12)),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 8),
                        child: Text('Câu chưa làm', style: AppText.inter(14, weight: FontWeight.w700)),
                      ),
                      ConstrainedBox(
                        constraints: const BoxConstraints(maxHeight: 96),
                        child: SingleChildScrollView(
                          padding: const EdgeInsets.symmetric(horizontal: 8),
                          child: Text(
                            'Câu ${missing.join(', ')}',
                            style: AppText.inter(14, color: AppColors.slate700, height: 1.7),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
              const SizedBox(height: 16),
              AppButton(
                label: 'Tiếp tục làm bài',
                tone: ButtonTone.outline,
                onPressed: () => Navigator.of(context).pop(false),
              ),
              const SizedBox(height: 8),
              AppButton(label: 'Nộp bài', onPressed: () => Navigator.of(context).pop(true)),
            ],
          ),
        ),
      ),
    ),
  );

  Future<void> _info(String title, String message) => showDialog<void>(
    context: context,
    builder: (context) => AlertDialog(
      backgroundColor: Colors.white,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
      title: Text(title, style: AppText.inter(20, weight: FontWeight.w700)),
      content: Text(message, style: AppText.inter(14, color: AppColors.slate600, height: 1.7)),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: Text(
            'Đóng',
            style: AppText.inter(14, weight: FontWeight.w700, color: AppColors.blue800),
          ),
        ),
      ],
    ),
  );

  Future<void> _onBack() async {
    if (_timeUp || _submitBusy || _data == null) return;
    final leave = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
        title: Text('Thoát khỏi bài thi?', style: AppText.inter(20, weight: FontWeight.w700)),
        content: Text(
          'Thoát không có nghĩa là nộp bài. Các đáp án đã chọn được giữ lại và đồng hồ vẫn chạy; bạn có thể quay lại bằng "Tiếp tục làm bài" trong danh sách đề.',
          style: AppText.inter(14, color: AppColors.slate600, height: 1.7),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: Text(
              'Ở lại',
              style: AppText.inter(14, weight: FontWeight.w700, color: AppColors.blue800),
            ),
          ),
          TextButton(
            onPressed: () => Navigator.of(context).pop(true),
            child: Text(
              'Thoát',
              style: AppText.inter(14, weight: FontWeight.w700, color: AppColors.red800),
            ),
          ),
        ],
      ),
    );
    if (leave == true && mounted) {
      _leaving = true;
      Navigator.of(context).pop();
    }
  }

  // ------------------------------------------------------------------ điều hướng

  void _go(int position) {
    final last = _firstPosition + (_data?.questions.length ?? 100) - 1;
    final p = position.clamp(_firstPosition, last);
    setState(() => _current = p);
    if (_scroll.hasClients) _scroll.jumpTo(0);
  }

  Future<void> _openPalette() async {
    final picked = await showModalBottomSheet<int>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _PaletteSheet(questions: _data!.questions, answers: Map.of(_answers), current: _current),
    );
    if (picked != null) _go(picked);
  }

  // ------------------------------------------------------------------------ UI

  @override
  Widget build(BuildContext context) {
    final data = _data;
    return PopScope(
      canPop: data == null,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _onBack();
      },
      child: Scaffold(
        backgroundColor: AppColors.canvas,
        body: data == null ? _buildLoading() : (_timeUp ? _buildTimeUp() : _buildExam(data)),
      ),
    );
  }

  Widget _buildLoading() => SafeArea(
    child: Column(
      children: [
        const Padding(
          padding: EdgeInsets.fromLTRB(24, 24, 24, 16),
          child: Align(alignment: Alignment.centerLeft, child: Brand()),
        ),
        Expanded(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24),
            child: _loadError != null
                ? Column(
                    children: [
                      ErrorState(title: 'Không mở được bài thi', message: _loadError!, onRetry: _load),
                      const SizedBox(height: 16),
                      AppButton(
                        label: 'Quay lại danh sách đề',
                        tone: ButtonTone.outline,
                        onPressed: () => Navigator.of(context).pop(),
                      ),
                    ],
                  )
                : const Center(child: CircularProgressIndicator(color: AppColors.blue600)),
          ),
        ),
      ],
    ),
  );

  Widget _buildTimeUp() => SafeArea(
    child: Center(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 24),
        child: Container(
          width: double.infinity,
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 32),
          decoration: BoxDecoration(
            color: AppColors.blue50,
            borderRadius: BorderRadius.circular(24),
            border: Border.all(color: AppColors.blue100),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const IconBox(
                'lock',
                size: 64,
                iconSize: 28,
                radius: 16,
                background: AppColors.blue600,
                color: Colors.white,
              ),
              const SizedBox(height: 16),
              Text('Hết giờ làm bài!', style: AppText.inter(24, weight: FontWeight.w700, letterSpacing: -0.5)),
              const SizedBox(height: 16),
              if (_timeUpError == null) ...[
                Text(
                  'Bài làm đang được nộp tự động…',
                  textAlign: TextAlign.center,
                  style: AppText.inter(14, weight: FontWeight.w600, color: AppColors.blue800, height: 1.7),
                ),
                const SizedBox(height: 8),
                Text(
                  'Các đáp án đã được khóa. Kết quả sẽ hiển thị ngay sau khi nộp.',
                  textAlign: TextAlign.center,
                  style: AppText.inter(14, color: AppColors.slate600, height: 1.7),
                ),
                const SizedBox(height: 16),
                const SizedBox(
                  width: 24,
                  height: 24,
                  child: CircularProgressIndicator(strokeWidth: 2.5, color: AppColors.blue600),
                ),
              ] else ...[
                Text(
                  _timeUpError!,
                  textAlign: TextAlign.center,
                  style: AppText.inter(14, weight: FontWeight.w600, color: AppColors.red800, height: 1.7),
                ),
                const SizedBox(height: 8),
                Text(
                  'Các đáp án đã được khóa. App sẽ tự thử nộp lại.',
                  textAlign: TextAlign.center,
                  style: AppText.inter(14, color: AppColors.slate600, height: 1.7),
                ),
                const SizedBox(height: 16),
                AppButton(
                  label: 'Thử nộp lại',
                  leading: 'refresh',
                  tone: ButtonTone.outline,
                  expand: false,
                  onPressed: _autoSubmit,
                ),
              ],
            ],
          ),
        ),
      ),
    ),
  );

  Widget _buildExam(AttemptData data) {
    final total = data.questions.length;
    final q = _byPosition[_current] ?? data.questions.first;
    final group = q.groupId == null ? null : _groupById[q.groupId];
    final done = _answers.values.where((v) => v != null).length;
    final last = _firstPosition + total - 1;
    final hasPassage = group != null && group.passages.isNotEmpty;

    return Column(
      children: [
        _ExamHeader(
          seconds: _seconds,
          part: q.part,
          done: done,
          total: total,
          submitBusy: _submitBusy,
          onSubmit: _submit,
        ),
        Expanded(
          child: ListView(
            controller: _scroll,
            padding: const EdgeInsets.all(16),
            children: [
              Align(
                alignment: Alignment.centerLeft,
                child: Pill('Câu ${q.position} · ${q.position - _firstPosition + 1}/$total'),
              ),
              const SizedBox(height: 16),
              if (_failed.isNotEmpty) ...[
                _UnsavedBanner(count: _failed.length, onRetry: _retryFailed),
                const SizedBox(height: 16),
              ],
              if (hasPassage) PassagePanel(key: ValueKey('group-${group.groupId}'), group: group),
              Padding(
                padding: const EdgeInsets.only(bottom: 16),
                child: Text(
                  promptOf(q.stem, q.position),
                  style: AppText.inter(
                    hasPassage ? 17 : 21,
                    weight: FontWeight.w600,
                    height: hasPassage ? 1.4 : 1.45,
                    letterSpacing: hasPassage ? -0.43 : -0.53,
                  ),
                ),
              ),
              for (final o in q.options)
                Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: AnswerCard(
                    label: o.label,
                    text: o.body,
                    selected: _answers[q.position] == o.label,
                    disabled: _timeUp,
                    onTap: () => _choose(q, o.label),
                  ),
                ),
              Padding(
                padding: const EdgeInsets.only(top: 8),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Padding(
                      padding: EdgeInsets.only(top: 3),
                      child: AppIcon('alert', size: 16, color: AppColors.blue700),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        'Chạm lại vào đáp án đã chọn để bỏ chọn.',
                        style: AppText.inter(14, color: AppColors.slate600, height: 1.7),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        Container(
          decoration: const BoxDecoration(
            color: Colors.white,
            border: Border(top: BorderSide(color: AppColors.slate200)),
          ),
          padding: EdgeInsets.fromLTRB(16, 16, 16, 16 + MediaQuery.paddingOf(context).bottom),
          child: Row(
            children: [
              Expanded(
                child: AppButton(
                  label: 'Câu trước',
                  leading: 'back',
                  tone: ButtonTone.outline,
                  onPressed: _current <= _firstPosition ? null : () => _go(_current - 1),
                ),
              ),
              const SizedBox(width: 8),
              SizedBox(
                width: 48,
                height: 48,
                child: Material(
                  color: AppColors.blue50,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                    side: const BorderSide(color: AppColors.blue100),
                  ),
                  child: InkWell(
                    borderRadius: BorderRadius.circular(12),
                    onTap: _openPalette,
                    child: const Center(child: AppIcon('grid', size: 18, color: AppColors.blue800)),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: _current >= last
                    ? AppButton(label: 'Nộp bài', trailing: 'arrow', loading: _submitBusy, onPressed: _submit)
                    : AppButton(label: 'Câu tiếp', trailing: 'arrow', onPressed: () => _go(_current + 1)),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _UnsavedBanner extends StatelessWidget {
  const _UnsavedBanner({required this.count, required this.onRetry});

  final int count;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(12),
    decoration: BoxDecoration(
      color: AppColors.orange100,
      borderRadius: BorderRadius.circular(12),
      border: Border.all(color: const Color(0xFFFED7AA)),
    ),
    child: Row(
      children: [
        const AppIcon('wifi', size: 18, color: AppColors.orange800),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            'Chưa lưu được $count đáp án lên máy chủ.',
            style: AppText.inter(14, weight: FontWeight.w600, color: AppColors.orange800, height: 1.4),
          ),
        ),
        TextButton(
          onPressed: onRetry,
          child: Text(
            'Thử lại',
            style: AppText.inter(14, weight: FontWeight.w700, color: AppColors.blue800),
          ),
        ),
      ],
    ),
  );
}

class _ExamHeader extends StatelessWidget {
  const _ExamHeader({
    required this.seconds,
    required this.part,
    required this.done,
    required this.total,
    required this.submitBusy,
    required this.onSubmit,
  });

  final int seconds;
  final int part;
  final int done;
  final int total;
  final bool submitBusy;
  final VoidCallback onSubmit;

  @override
  Widget build(BuildContext context) {
    final urgent = seconds <= 300;
    final warn = seconds < 600;
    final timerBg = urgent ? AppColors.red100 : (warn ? AppColors.orange100 : AppColors.blue50);
    final timerFg = urgent ? AppColors.red800 : (warn ? AppColors.orange800 : AppColors.blue800);
    return Container(
      decoration: const BoxDecoration(
        color: Colors.white,
        border: Border(bottom: BorderSide(color: AppColors.slate200)),
      ),
      padding: EdgeInsets.fromLTRB(16, 16 + MediaQuery.paddingOf(context).top, 16, 16),
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Semantics(
                label: 'Thời gian còn lại: ${seconds ~/ 60} phút ${seconds % 60} giây',
                child: Container(
                  constraints: const BoxConstraints(minHeight: 48),
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  decoration: BoxDecoration(color: timerBg, borderRadius: BorderRadius.circular(12)),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      AppIcon('clock', size: 17, color: timerFg),
                      const SizedBox(width: 8),
                      Text(
                        clock(seconds),
                        style: AppText.inter(14, weight: FontWeight.w700, color: timerFg, features: AppText.tabular),
                      ),
                    ],
                  ),
                ),
              ),
              AppButton(
                label: 'Nộp bài',
                leading: 'file',
                tone: ButtonTone.outline,
                expand: false,
                foreground: AppColors.blue800,
                borderColor: AppColors.blue200,
                loading: submitBusy,
                onPressed: seconds == 0 ? null : onSubmit,
              ),
            ],
          ),
          if (urgent) ...[
            const SizedBox(height: 8),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              decoration: BoxDecoration(
                color: AppColors.red50,
                borderRadius: BorderRadius.circular(8),
                border: Border.all(color: AppColors.red200),
              ),
              child: Row(
                children: [
                  const AppIcon('alert', size: 18, color: AppColors.red800),
                  const SizedBox(width: 8),
                  Text(
                    seconds <= 60 ? 'Còn dưới 1 phút!' : 'Còn 5 phút!',
                    style: AppText.inter(14, weight: FontWeight.w700, color: AppColors.red800),
                  ),
                ],
              ),
            ),
          ],
          const SizedBox(height: 8),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Pill('Part $part'),
              Text(
                'Đã làm $done/$total',
                style: AppText.inter(14, weight: FontWeight.w500, color: AppColors.slate600, features: AppText.tabular),
              ),
            ],
          ),
          const SizedBox(height: 8),
          AppProgress(value: done, max: total, semanticLabel: 'Tiến độ làm bài'),
        ],
      ),
    );
  }
}

/// Bảng câu hỏi: lưới số câu theo Part 5 / 6 / 7, câu đã làm đổi màu, câu hiện tại nổi bật.
class _PaletteSheet extends StatefulWidget {
  const _PaletteSheet({required this.questions, required this.answers, required this.current});

  final List<Question> questions;
  final Map<int, String?> answers;
  final int current;

  @override
  State<_PaletteSheet> createState() => _PaletteSheetState();
}

class _PaletteSheetState extends State<_PaletteSheet> {
  final Map<int, GlobalKey> _keys = {};

  Map<int, List<int>> get _byPart {
    final m = <int, List<int>>{};
    for (final q in widget.questions) {
      m.putIfAbsent(q.part, () => []).add(q.position);
    }
    return m;
  }

  @override
  Widget build(BuildContext context) {
    final parts = _byPart;
    final partNumbers = parts.keys.toList()..sort();
    final done = widget.answers.values.where((v) => v != null).length;
    final remaining = widget.questions.length - done;
    final maxHeight = MediaQuery.sizeOf(context).height * 0.92;

    return Center(
      child: ConstrainedBox(
        constraints: BoxConstraints(maxWidth: 480, maxHeight: maxHeight),
        child: Align(
          alignment: Alignment.bottomCenter,
          child: Container(
            decoration: const BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  margin: const EdgeInsets.only(top: 8),
                  width: 32,
                  height: 4,
                  decoration: BoxDecoration(color: AppColors.slate300, borderRadius: BorderRadius.circular(999)),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text('Bảng câu hỏi', style: AppText.inter(20, weight: FontWeight.w700, letterSpacing: -0.4)),
                          TextButton.icon(
                            onPressed: () => Navigator.of(context).pop(),
                            icon: const AppIcon('close', size: 16, color: AppColors.blue800),
                            label: Text(
                              'Đóng',
                              style: AppText.inter(14, weight: FontWeight.w700, color: AppColors.blue800),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Đã làm $done / Chưa làm $remaining',
                        style: AppText.inter(14, weight: FontWeight.w600, color: AppColors.slate700),
                      ),
                      const SizedBox(height: 8),
                      Wrap(
                        spacing: 16,
                        runSpacing: 8,
                        children: [
                          _legend('Chưa làm', AppColors.slate100, AppColors.slate300),
                          _legend('Đã làm', AppColors.blue600, AppColors.blue600),
                          _legend('Câu hiện tại', Colors.white, AppColors.blue600),
                        ],
                      ),
                      const SizedBox(height: 8),
                      Row(
                        children: [
                          for (var i = 0; i < partNumbers.length; i++) ...[
                            if (i > 0) const SizedBox(width: 8),
                            Expanded(
                              child: AppButton(
                                label: 'Part ${partNumbers[i]}',
                                tone: ButtonTone.outline,
                                onPressed: () {
                                  final ctx = _keys[partNumbers[i]]?.currentContext;
                                  if (ctx != null) {
                                    Scrollable.ensureVisible(ctx, duration: const Duration(milliseconds: 250));
                                  }
                                },
                              ),
                            ),
                          ],
                        ],
                      ),
                    ],
                  ),
                ),
                const Divider(height: 1, thickness: 1, color: AppColors.slate100),
                Flexible(
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                    child: SizedBox(
                      width: double.infinity,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          for (final part in partNumbers)
                            Padding(
                              key: _keys.putIfAbsent(part, () => GlobalKey()),
                              padding: const EdgeInsets.only(top: 16),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text.rich(
                                    TextSpan(
                                      text: 'Part $part ',
                                      style: AppText.inter(14, weight: FontWeight.w700),
                                      children: [
                                        TextSpan(
                                          text: '· Câu ${parts[part]!.first}–${parts[part]!.last}',
                                          style: AppText.inter(14, weight: FontWeight.w500, color: AppColors.slate600),
                                        ),
                                      ],
                                    ),
                                  ),
                                  const SizedBox(height: 8),
                                  // Như thiết kế: lưới auto-fill cột tối thiểu 48, ô căn giữa, cách hàng 8.
                                  LayoutBuilder(
                                    builder: (context, c) {
                                      final cols = math.max(1, (c.maxWidth / 48).floor());
                                      final cellWidth = c.maxWidth / cols;
                                      return Wrap(
                                        runSpacing: 8,
                                        children: [
                                          for (final n in parts[part]!)
                                            SizedBox(
                                              width: cellWidth,
                                              child: Center(child: _cell(n)),
                                            ),
                                        ],
                                      );
                                    },
                                  ),
                                ],
                              ),
                            ),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _legend(String text, Color fill, Color border) => Row(
    mainAxisSize: MainAxisSize.min,
    children: [
      Container(
        width: 12,
        height: 12,
        decoration: BoxDecoration(
          color: fill,
          shape: BoxShape.circle,
          border: Border.all(color: border),
        ),
      ),
      const SizedBox(width: 8),
      Text(
        text,
        style: AppText.inter(14, weight: FontWeight.w500, color: AppColors.slate700),
      ),
    ],
  );

  Widget _cell(int n) {
    final answered = widget.answers[n] != null;
    final isCurrent = n == widget.current;
    return SizedBox(
      width: 48,
      height: 48,
      child: Material(
        color: answered ? AppColors.blue600 : AppColors.slate100,
        shape: CircleBorder(
          side: isCurrent
              ? const BorderSide(color: AppColors.blue800, width: 2.5)
              : (answered ? BorderSide.none : const BorderSide(color: AppColors.slate200)),
        ),
        child: InkWell(
          customBorder: const CircleBorder(),
          onTap: () => Navigator.of(context).pop(n),
          child: Center(
            child: Semantics(
              label: 'Câu $n, ${answered ? 'đã làm' : 'chưa làm'}',
              child: Text(
                '$n',
                style: AppText.inter(
                  14,
                  weight: FontWeight.w700,
                  color: answered ? Colors.white : AppColors.slate800,
                  features: AppText.tabular,
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
