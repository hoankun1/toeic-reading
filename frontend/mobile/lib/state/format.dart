/// Định dạng hiển thị. Thời gian server là UTC; hiển thị theo giờ máy.
String clock(int totalSeconds) {
  final s = totalSeconds < 0 ? 0 : totalSeconds;
  final m = (s ~/ 60).toString().padLeft(2, '0');
  final r = (s % 60).toString().padLeft(2, '0');
  return '$m:$r';
}

String formatDuration(Duration d) => clock(d.inSeconds);

String two(int n) => n.toString().padLeft(2, '0');

String formatDateTime(DateTime utc) {
  final t = utc.toLocal();
  return '${two(t.day)}/${two(t.month)}/${t.year} ${two(t.hour)}:${two(t.minute)}';
}
