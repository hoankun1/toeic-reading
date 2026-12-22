import 'package:material_ui/material_ui.dart';

import '../state/auth_store.dart';
import '../theme.dart';
import '../widgets/app_icon.dart';
import '../widgets/ui.dart';
import 'exam_list_tab.dart';
import 'history_tab.dart';
import 'profile_tab.dart';

/// Khung chính sau đăng nhập: đầu trang (logo + Đăng xuất) và thanh điều hướng 3 tab như thiết kế.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _tab = 0;

  /// Tăng lên mỗi khi cần tải lại dữ liệu các tab (ví dụ vừa nộp bài xong).
  final ValueNotifier<int> _refresh = ValueNotifier(0);

  static const _tabs = [('Đề thi', 'file'), ('Lịch sử', 'clock'), ('Cá nhân', 'user')];

  @override
  void dispose() {
    _refresh.dispose();
    super.dispose();
  }

  void _goTab(int i) {
    setState(() => _tab = i);
    if (i != 2) _refresh.value++;
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: AppColors.canvas,
    body: SafeArea(
      bottom: false,
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(24, 24, 24, 16),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Flexible(child: Brand()),
                const SizedBox(width: 8),
                SquareIconButton(icon: 'logout', tooltip: 'Đăng xuất', onPressed: () => AuthStore.instance.logout()),
              ],
            ),
          ),
          Expanded(
            child: IndexedStack(
              index: _tab,
              children: [
                ExamListTab(refresh: _refresh, onGoHistory: () => _goTab(1)),
                HistoryTab(refresh: _refresh, onGoExams: () => _goTab(0)),
                const ProfileTab(),
              ],
            ),
          ),
          Container(
            decoration: const BoxDecoration(
              color: Colors.white,
              border: Border(top: BorderSide(color: AppColors.slate200)),
            ),
            padding: EdgeInsets.fromLTRB(16, 8, 16, 8 + MediaQuery.paddingOf(context).bottom),
            child: Row(
              children: [
                for (var i = 0; i < _tabs.length; i++) ...[
                  if (i > 0) const SizedBox(width: 8),
                  Expanded(
                    child: _NavItem(label: _tabs[i].$1, icon: _tabs[i].$2, selected: _tab == i, onTap: () => _goTab(i)),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    ),
  );
}

class _NavItem extends StatelessWidget {
  const _NavItem({required this.label, required this.icon, required this.selected, required this.onTap});

  final String label;
  final String icon;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final color = selected ? AppColors.blue800 : AppColors.slate700;
    return Semantics(
      selected: selected,
      button: true,
      label: label,
      child: Material(
        color: selected ? AppColors.blue100 : Colors.transparent,
        borderRadius: BorderRadius.circular(12),
        child: InkWell(
          borderRadius: BorderRadius.circular(12),
          onTap: onTap,
          child: Container(
            constraints: const BoxConstraints(minHeight: 48),
            padding: const EdgeInsets.symmetric(vertical: 8),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                AppIcon(icon, size: 17, color: color),
                const SizedBox(height: 4),
                Text(
                  label,
                  style: AppText.inter(14, weight: FontWeight.w600, color: color),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
