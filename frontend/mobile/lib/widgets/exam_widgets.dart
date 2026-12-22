import 'package:material_ui/material_ui.dart';

import '../models/models.dart';
import '../theme.dart';
import 'app_icon.dart';

/// Biểu tượng theo loại văn bản (server trả tên loại, ví dụ "E-mail", "Online chat").
String _iconForKind(String kind) {
  final k = kind.toLowerCase();
  if (k.contains('mail')) return 'mail';
  if (k.contains('image') || k.contains('photo') || k.contains('picture')) return 'image';
  return 'file';
}

/// Bài đọc của một nhóm: một hoặc nhiều văn bản (chuyển tab giữa các văn bản trong nhóm).
/// Thu gọn 112, mở rộng 288 như thiết kế; vuốt xuống / chạm thanh dưới để mở rộng.
class PassagePanel extends StatefulWidget {
  const PassagePanel({super.key, required this.group});

  final Group group;

  @override
  State<PassagePanel> createState() => _PassagePanelState();
}

class _PassagePanelState extends State<PassagePanel> {
  bool _expanded = false;
  int _index = 0;
  final _scroll = ScrollController();

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  void _toggle([bool? value]) {
    final next = value ?? !_expanded;
    if (!next && _scroll.hasClients) _scroll.jumpTo(0);
    setState(() => _expanded = next);
  }

  @override
  Widget build(BuildContext context) {
    final passages = widget.group.passages;
    if (passages.isEmpty) return const SizedBox.shrink();
    final current = passages[_index.clamp(0, passages.length - 1)];
    final body = (current.body ?? '').trim();

    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      decoration: BoxDecoration(
        color: AppColors.blue50,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.blue100),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            decoration: const BoxDecoration(
              border: Border(bottom: BorderSide(color: AppColors.blue100)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    AppIcon(_iconForKind(current.kind), size: 16, color: AppColors.blue800),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        current.kind.isEmpty ? 'Bài đọc' : current.kind,
                        style: AppText.inter(14, weight: FontWeight.w700, color: AppColors.blue800),
                      ),
                    ),
                  ],
                ),
                if (widget.group.label.isNotEmpty) ...[
                  const SizedBox(height: 2),
                  Text(widget.group.label, style: AppText.inter(12, color: AppColors.slate600, height: 1.4)),
                ],
                if (passages.length > 1) ...[
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      for (var i = 0; i < passages.length; i++)
                        Material(
                          color: i == _index ? AppColors.blue600 : Colors.white,
                          shape: StadiumBorder(
                            side: BorderSide(color: i == _index ? AppColors.blue600 : AppColors.blue200),
                          ),
                          child: InkWell(
                            customBorder: const StadiumBorder(),
                            onTap: () {
                              if (_scroll.hasClients) _scroll.jumpTo(0);
                              setState(() => _index = i);
                            },
                            child: Container(
                              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                              child: Text(
                                '${i + 1}. ${passages[i].kind.isEmpty ? 'Văn bản' : passages[i].kind}',
                                style: AppText.inter(
                                  12,
                                  weight: FontWeight.w700,
                                  color: i == _index ? Colors.white : AppColors.blue800,
                                ),
                              ),
                            ),
                          ),
                        ),
                    ],
                  ),
                ],
              ],
            ),
          ),
          AnimatedSize(
            duration: const Duration(milliseconds: 180),
            curve: Curves.easeOut,
            alignment: Alignment.topCenter,
            child: ConstrainedBox(
              constraints: BoxConstraints(maxHeight: _expanded ? 288 : 112),
              child: Scrollbar(
                controller: _scroll,
                child: SingleChildScrollView(
                  controller: _scroll,
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                  child: SizedBox(
                    width: double.infinity,
                    child: Text(
                      body.isEmpty ? 'Văn bản này không có nội dung chữ.' : body,
                      style: AppText.inter(14, color: AppColors.slate700, height: 1.7),
                    ),
                  ),
                ),
              ),
            ),
          ),
          GestureDetector(
            // Vuốt xuống để mở rộng, vuốt lên để thu gọn; chạm để bật/tắt.
            onVerticalDragEnd: (d) {
              final v = d.primaryVelocity ?? 0;
              if (v > 80) _toggle(true);
              if (v < -80) _toggle(false);
            },
            child: Semantics(
              button: true,
              expanded: _expanded,
              label: _expanded ? 'Thu gọn đoạn văn' : 'Mở rộng đoạn văn',
              excludeSemantics: true,
              onTap: _toggle,
              child: Material(
                color: Colors.transparent,
                child: InkWell(
                  onTap: _toggle,
                  child: Container(
                    height: 48,
                    decoration: const BoxDecoration(
                      border: Border(top: BorderSide(color: AppColors.blue100)),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Container(
                          width: 24,
                          height: 4,
                          decoration: BoxDecoration(color: AppColors.blue400, borderRadius: BorderRadius.circular(999)),
                        ),
                        const SizedBox(width: 8),
                        Text(
                          _expanded ? 'Thu gọn đoạn văn' : 'Mở rộng đoạn văn',
                          style: AppText.inter(14, weight: FontWeight.w600, color: AppColors.blue800),
                        ),
                        const SizedBox(width: 8),
                        RotatedBox(
                          quarterTurns: _expanded ? 2 : 0,
                          child: const AppIcon('chevron', size: 16, color: AppColors.blue800),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// Thẻ phương án A–D. Chạm lại phương án đã chọn để hủy chọn.
class AnswerCard extends StatelessWidget {
  const AnswerCard({
    super.key,
    required this.label,
    required this.text,
    required this.selected,
    required this.disabled,
    required this.onTap,
  });

  final String label;
  final String text;
  final bool selected;
  final bool disabled;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final bg = disabled ? AppColors.slate100 : (selected ? AppColors.blue50 : Colors.white);
    final border = disabled ? AppColors.slate200 : (selected ? AppColors.blue600 : AppColors.slate200);
    final fg = disabled ? AppColors.slate600 : (selected ? AppColors.blue800 : AppColors.slate800);
    return Semantics(
      button: true,
      selected: selected,
      label: 'Phương án $label: $text',
      child: Material(
        color: bg,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
          side: BorderSide(color: border, width: selected && !disabled ? 1.5 : 1),
        ),
        child: InkWell(
          borderRadius: BorderRadius.circular(12),
          onTap: disabled ? null : onTap,
          child: Container(
            constraints: const BoxConstraints(minHeight: 56),
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            child: Row(
              children: [
                Container(
                  width: 32,
                  height: 32,
                  decoration: BoxDecoration(
                    color: selected && !disabled ? AppColors.blue600 : AppColors.slate200,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  alignment: Alignment.center,
                  child: Text(
                    label,
                    style: AppText.inter(
                      14,
                      weight: FontWeight.w700,
                      color: selected && !disabled ? Colors.white : AppColors.slate700,
                    ),
                  ),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Text(
                    text,
                    style: AppText.inter(14, weight: FontWeight.w500, color: fg, height: 1.45),
                  ),
                ),
                const SizedBox(width: 8),
                if (disabled)
                  const AppIcon('lock', size: 16, color: AppColors.slate600)
                else
                  Container(
                    width: 18,
                    height: 18,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: selected ? AppColors.blue600 : Colors.transparent,
                      border: Border.all(color: selected ? AppColors.blue600 : AppColors.slate400),
                    ),
                    alignment: Alignment.center,
                    child: selected ? const AppIcon('check', size: 12, color: Colors.white, stroke: 2.2) : null,
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

String promptOf(String? stem, int position) =>
    (stem != null && stem.trim().isNotEmpty) ? stem.trim() : 'Chọn phương án phù hợp điền vào chỗ trống ($position).';
