import 'package:material_ui/material_ui.dart';

import '../api/api_client.dart';
import '../state/auth_store.dart';
import '../theme.dart';
import '../widgets/app_icon.dart';
import '../widgets/reading_art.dart';
import '../widgets/ui.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _user = TextEditingController();
  final _password = TextEditingController();
  final _passwordFocus = FocusNode();
  bool _visible = false;
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    _user.dispose();
    _password.dispose();
    _passwordFocus.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_busy) return;
    if (_user.text.trim().isEmpty || _password.text.isEmpty) {
      setState(() => _error = 'Vui lòng nhập mã sinh viên và mật khẩu.');
      return;
    }
    FocusScope.of(context).unfocus();
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await AuthStore.instance.login(_user.text, _password.text);
      // Đăng nhập xong, AuthStore thông báo và gốc ứng dụng tự chuyển sang màn chính.
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: AppColors.canvas,
    body: SafeArea(
      child: Column(
        children: [
          const Padding(
            padding: EdgeInsets.fromLTRB(24, 24, 24, 16),
            child: Align(alignment: Alignment.centerLeft, child: Brand()),
          ),
          Expanded(
            child: SingleChildScrollView(
              keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
              padding: const EdgeInsets.fromLTRB(24, 0, 24, 24),
              child: Center(
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 342),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const ReadingArt(),
                      const SizedBox(height: 24),
                      Row(
                        children: [
                          Container(width: 20, height: 1, color: AppColors.blue600),
                          const SizedBox(width: 8),
                          Text(
                            'CỔNG LUYỆN THI',
                            style: AppText.inter(
                              12,
                              weight: FontWeight.w700,
                              color: AppColors.blue800,
                              letterSpacing: 1.44,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Đăng nhập',
                        style: AppText.inter(30, weight: FontWeight.w700, height: 1.25, letterSpacing: -1.35),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Chào mừng bạn! Đăng nhập để bắt đầu luyện thi TOEIC Reading.',
                        style: AppText.inter(14, color: AppColors.slate600, height: 1.7),
                      ),
                      const SizedBox(height: 16),
                      _Field(
                        label: 'Mã sinh viên',
                        icon: 'user',
                        controller: _user,
                        hint: 'Nhập mã sinh viên',
                        enabled: !_busy,
                        action: TextInputAction.next,
                        onSubmitted: (_) => _passwordFocus.requestFocus(),
                      ),
                      const SizedBox(height: 16),
                      _Field(
                        label: 'Mật khẩu',
                        icon: 'lock',
                        controller: _password,
                        focusNode: _passwordFocus,
                        hint: 'Nhập mật khẩu',
                        obscure: !_visible,
                        enabled: !_busy,
                        action: TextInputAction.done,
                        onSubmitted: (_) => _submit(),
                        trailing: _VisibilityButton(
                          visible: _visible,
                          onPressed: () => setState(() => _visible = !_visible),
                        ),
                      ),
                      if (_error != null) ...[
                        const SizedBox(height: 16),
                        Container(
                          width: double.infinity,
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
                                  style: AppText.inter(
                                    14,
                                    weight: FontWeight.w600,
                                    color: AppColors.red800,
                                    height: 1.5,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                      const SizedBox(height: 18),
                      AppButton(label: 'Đăng nhập', trailing: 'arrow', loading: _busy, onPressed: _submit),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    ),
  );
}

class _VisibilityButton extends StatelessWidget {
  const _VisibilityButton({required this.visible, required this.onPressed});

  final bool visible;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) => Semantics(
    button: true,
    label: visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu',
    child: InkWell(
      borderRadius: BorderRadius.circular(12),
      onTap: onPressed,
      child: SizedBox(
        width: 48,
        height: 48,
        child: Center(child: AppIcon(visible ? 'hide' : 'eye', size: 18, color: AppColors.slate600)),
      ),
    ),
  );
}

class _Field extends StatefulWidget {
  const _Field({
    required this.label,
    required this.icon,
    required this.controller,
    required this.hint,
    this.focusNode,
    this.obscure = false,
    this.enabled = true,
    this.trailing,
    this.action,
    this.onSubmitted,
  });

  final String label;
  final String icon;
  final TextEditingController controller;
  final String hint;
  final FocusNode? focusNode;
  final bool obscure;
  final bool enabled;
  final Widget? trailing;
  final TextInputAction? action;
  final ValueChanged<String>? onSubmitted;

  @override
  State<_Field> createState() => _FieldState();
}

class _FieldState extends State<_Field> {
  late final FocusNode _node = widget.focusNode ?? FocusNode();

  @override
  void initState() {
    super.initState();
    _node.addListener(() => setState(() {}));
  }

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Text(
        widget.label,
        style: AppText.inter(14, weight: FontWeight.w600, color: AppColors.slate800),
      ),
      const SizedBox(height: 8),
      Container(
        height: 48,
        padding: const EdgeInsets.only(left: 16),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: _node.hasFocus ? AppColors.blue600 : AppColors.slate200),
        ),
        child: Row(
          children: [
            AppIcon(widget.icon, size: 18, color: AppColors.slate600),
            const SizedBox(width: 8),
            Expanded(
              child: TextField(
                controller: widget.controller,
                focusNode: _node,
                enabled: widget.enabled,
                obscureText: widget.obscure,
                autocorrect: false,
                enableSuggestions: false,
                textInputAction: widget.action,
                onSubmitted: widget.onSubmitted,
                style: AppText.inter(14, weight: FontWeight.w500),
                cursorColor: AppColors.blue600,
                decoration: InputDecoration(
                  border: InputBorder.none,
                  enabledBorder: InputBorder.none,
                  focusedBorder: InputBorder.none,
                  disabledBorder: InputBorder.none,
                  isDense: true,
                  contentPadding: const EdgeInsets.symmetric(vertical: 14),
                  hintText: widget.hint,
                  hintStyle: AppText.inter(14, weight: FontWeight.w500, color: AppColors.slate600),
                ),
              ),
            ),
            if (widget.trailing != null) widget.trailing!,
          ],
        ),
      ),
    ],
  );
}
