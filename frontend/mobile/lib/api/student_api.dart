import '../models/models.dart';
import 'api_client.dart';

/// Các lời gọi /api/student/* — route và tên trường lấy từ StudentController ở backend.
class StudentApi {
  StudentApi._();
  static final StudentApi instance = StudentApi._();

  final ApiClient _c = ApiClient.instance;

  Future<String> login(String userName, String password) async {
    final r = await _c.post(
      '/api/TokenAuth/Authenticate',
      body: {'userNameOrEmailAddress': userName, 'password': password},
    );
    return (r as Map<String, dynamic>)['accessToken'] as String;
  }

  Future<List<OpenExam>> exams() async {
    final r = await _c.get('/api/student/exams') as List;
    return r.map((e) => OpenExam.fromJson(e as Map<String, dynamic>)).toList();
  }

  Future<int> start(int examId) async {
    final r = await _c.post('/api/student/exams/$examId/start') as Map<String, dynamic>;
    return (r['attemptId'] as num).toInt();
  }

  Future<AttemptData> attempt(int id) async =>
      AttemptData.fromJson(await _c.get('/api/student/attempts/$id') as Map<String, dynamic>);

  /// [choice] = null để hủy chọn.
  Future<void> saveAnswer(int attemptId, int position, String? choice) =>
      _c.put('/api/student/attempts/$attemptId/answers', body: {'position': position, 'choice': choice});

  Future<SubmitOutcome> submit(int attemptId, {required bool confirm}) async => SubmitOutcome.fromJson(
    await _c.post('/api/student/attempts/$attemptId/submit', query: {'xacNhan': '$confirm'}) as Map<String, dynamic>,
  );

  Future<AttemptResult> result(int id) async =>
      AttemptResult.fromJson(await _c.get('/api/student/attempts/$id/result') as Map<String, dynamic>);

  Future<Review> review(int id) async =>
      Review.fromJson(await _c.get('/api/student/attempts/$id/review') as Map<String, dynamic>);

  Future<List<HistoryItem>> history() async {
    final r = await _c.get('/api/student/attempts') as List;
    return r.map((e) => HistoryItem.fromJson(e as Map<String, dynamic>)).toList();
  }
}
