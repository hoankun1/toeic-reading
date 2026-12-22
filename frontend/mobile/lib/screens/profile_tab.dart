import 'package:material_ui/material_ui.dart';

import '../state/auth_store.dart';
import '../theme.dart';
import '../widgets/ui.dart';

class ProfileTab extends StatelessWidget {
  const ProfileTab({super.key});

  @override
  Widget build(BuildContext context) {
    final name = AuthStore.instance.userName;
    return ListView(
      padding: const EdgeInsets.fromLTRB(24, 0, 24, 16),
      children: [
        Text('Cá nhân', style: AppText.inter(24, weight: FontWeight.w700, letterSpacing: -0.5)),
        const SizedBox(height: 16),
        AppCard(
          child: Row(
            children: [
              const IconBox('user', size: 48, background: AppColors.blue100, color: AppColors.blue800),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Sinh viên', style: AppText.inter(16, weight: FontWeight.w700)),
                    const SizedBox(height: 2),
                    Text('Mã sinh viên: $name', style: AppText.inter(14, color: AppColors.slate600, height: 1.5)),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        AppButton(
          label: 'Đăng xuất',
          leading: 'logout',
          tone: ButtonTone.outline,
          onPressed: () => AuthStore.instance.logout(),
        ),
      ],
    );
  }
}
