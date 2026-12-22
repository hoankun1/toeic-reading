/// Mô hình dữ liệu khớp đúng JSON (camelCase) của /api/student/* ở backend.
DateTime _date(dynamic v) => DateTime.parse(v as String).toUtc();
int _int(dynamic v) => (v as num).toInt();

class OpenExam {
  OpenExam({
    required this.examId,
    required this.title,
    required this.minutes,
    required this.questionCount,
    this.inProgressAttemptId,
  });

  final int examId;
  final String title;
  final int minutes;
  final int questionCount;

  /// Có giá trị khi sinh viên đang làm dở đề này.
  final int? inProgressAttemptId;

  factory OpenExam.fromJson(Map<String, dynamic> j) => OpenExam(
    examId: _int(j['examId']),
    title: j['title'] as String,
    minutes: _int(j['minutes']),
    questionCount: _int(j['questionCount']),
    inProgressAttemptId: j['inProgressAttemptId'] == null ? null : _int(j['inProgressAttemptId']),
  );
}

class Passage {
  Passage({required this.order, required this.kind, this.body, this.image});

  final int order;
  final String kind;
  final String? body;
  final String? image;

  factory Passage.fromJson(Map<String, dynamic> j) => Passage(
    order: _int(j['order']),
    kind: (j['kind'] ?? '') as String,
    body: j['body'] as String?,
    image: j['image'] as String?,
  );
}

class Group {
  Group({
    required this.part,
    required this.groupId,
    required this.lastQuestion,
    required this.label,
    required this.passages,
  });

  final int part;
  final int groupId;
  final int lastQuestion;
  final String label;
  final List<Passage> passages;

  factory Group.fromJson(Map<String, dynamic> j) => Group(
    part: _int(j['part']),
    groupId: _int(j['groupId']),
    lastQuestion: _int(j['lastQuestion']),
    label: (j['label'] ?? '') as String,
    passages: ((j['passages'] ?? []) as List).map((e) => Passage.fromJson(e as Map<String, dynamic>)).toList()
      ..sort((a, b) => a.order.compareTo(b.order)),
  );
}

class Option {
  Option({required this.label, required this.body});

  final String label;
  final String body;

  factory Option.fromJson(Map<String, dynamic> j) =>
      Option(label: j['label'] as String, body: (j['body'] ?? '') as String);
}

/// Câu hỏi khi đang thi: KHÔNG có đáp án đúng và gợi ý (server không trả).
class Question {
  Question({required this.position, required this.part, this.groupId, this.stem, this.selected, required this.options});

  final int position;
  final int part;
  final int? groupId;
  final String? stem;
  final String? selected;
  final List<Option> options;

  factory Question.fromJson(Map<String, dynamic> j) => Question(
    position: _int(j['position']),
    part: _int(j['part']),
    groupId: j['groupId'] == null ? null : _int(j['groupId']),
    stem: j['stem'] as String?,
    selected: j['selected'] as String?,
    options: ((j['options'] ?? []) as List).map((e) => Option.fromJson(e as Map<String, dynamic>)).toList(),
  );
}

class AttemptData {
  AttemptData({
    required this.attemptId,
    required this.title,
    required this.remainingMs,
    required this.groups,
    required this.questions,
  });

  final int attemptId;
  final String title;

  /// Thời gian còn lại tại thời điểm máy chủ trả lời (mili giây).
  final int remainingMs;
  final List<Group> groups;
  final List<Question> questions;

  factory AttemptData.fromJson(Map<String, dynamic> j) => AttemptData(
    attemptId: _int(j['attemptId']),
    title: (j['title'] ?? '') as String,
    remainingMs: _int(j['remainingMs']),
    groups: ((j['groups'] ?? []) as List).map((e) => Group.fromJson(e as Map<String, dynamic>)).toList(),
    questions: ((j['questions'] ?? []) as List).map((e) => Question.fromJson(e as Map<String, dynamic>)).toList()
      ..sort((a, b) => a.position.compareTo(b.position)),
  );
}

class AttemptResult {
  AttemptResult({
    required this.attemptId,
    required this.examId,
    required this.startedAt,
    required this.submittedAt,
    required this.reason,
    required this.correct,
    required this.wrong,
    required this.skipped,
    required this.score100,
  });

  final int attemptId;
  final int examId;
  final DateTime startedAt;
  final DateTime submittedAt;

  /// TU_NOP | HET_GIO
  final String reason;
  final int correct;
  final int wrong;
  final int skipped;
  final int score100;

  bool get autoSubmitted => reason == 'HET_GIO';
  Duration get duration => submittedAt.difference(startedAt);

  factory AttemptResult.fromJson(Map<String, dynamic> j) => AttemptResult(
    attemptId: _int(j['attemptId']),
    examId: _int(j['examId']),
    startedAt: _date(j['startedAt']),
    submittedAt: _date(j['submittedAt']),
    reason: (j['reason'] ?? '') as String,
    correct: _int(j['correct']),
    wrong: _int(j['wrong']),
    skipped: _int(j['skipped']),
    score100: _int(j['score100']),
  );
}

class SubmitOutcome {
  SubmitOutcome({required this.submitted, required this.needConfirm, required this.unanswered, this.result});

  final bool submitted;
  final bool needConfirm;
  final int unanswered;
  final AttemptResult? result;

  factory SubmitOutcome.fromJson(Map<String, dynamic> j) => SubmitOutcome(
    submitted: j['submitted'] == true,
    needConfirm: j['needConfirm'] == true,
    unanswered: _int(j['unanswered'] ?? 0),
    result: j['result'] == null ? null : AttemptResult.fromJson(j['result'] as Map<String, dynamic>),
  );
}

class ReviewQuestion {
  ReviewQuestion({
    required this.position,
    required this.part,
    this.groupId,
    this.stem,
    this.hint,
    this.selected,
    required this.correctLabel,
    required this.outcome,
    required this.options,
  });

  final int position;
  final int part;
  final int? groupId;
  final String? stem;
  final String? hint;
  final String? selected;
  final String correctLabel;

  /// DUNG | SAI | BO_QUA
  final String outcome;
  final List<Option> options;

  bool get isCorrect => outcome == 'DUNG';
  bool get isWrong => outcome == 'SAI';
  bool get isSkipped => outcome == 'BO_QUA';

  String? optionBody(String? label) {
    if (label == null) return null;
    for (final o in options) {
      if (o.label == label) return o.body;
    }
    return null;
  }

  factory ReviewQuestion.fromJson(Map<String, dynamic> j) => ReviewQuestion(
    position: _int(j['position']),
    part: _int(j['part']),
    groupId: j['groupId'] == null ? null : _int(j['groupId']),
    stem: j['stem'] as String?,
    hint: j['hint'] as String?,
    selected: j['selected'] as String?,
    correctLabel: (j['correctLabel'] ?? '') as String,
    outcome: (j['outcome'] ?? '') as String,
    options: ((j['options'] ?? []) as List).map((e) => Option.fromJson(e as Map<String, dynamic>)).toList(),
  );
}

class Review {
  Review({required this.groups, required this.questions});

  final List<Group> groups;
  final List<ReviewQuestion> questions;

  factory Review.fromJson(Map<String, dynamic> j) => Review(
    groups: ((j['groups'] ?? []) as List).map((e) => Group.fromJson(e as Map<String, dynamic>)).toList(),
    questions: ((j['questions'] ?? []) as List).map((e) => ReviewQuestion.fromJson(e as Map<String, dynamic>)).toList()
      ..sort((a, b) => a.position.compareTo(b.position)),
  );
}

class HistoryItem {
  HistoryItem({
    required this.attemptId,
    required this.title,
    required this.startedAt,
    required this.submittedAt,
    required this.reason,
    required this.correct,
    required this.score100,
  });

  final int attemptId;
  final String title;
  final DateTime startedAt;
  final DateTime submittedAt;
  final String reason;
  final int correct;
  final int score100;

  bool get autoSubmitted => reason == 'HET_GIO';
  Duration get duration => submittedAt.difference(startedAt);

  factory HistoryItem.fromJson(Map<String, dynamic> j) => HistoryItem(
    attemptId: _int(j['attemptId']),
    title: (j['title'] ?? '') as String,
    startedAt: _date(j['startedAt']),
    submittedAt: _date(j['submittedAt']),
    reason: (j['reason'] ?? '') as String,
    correct: _int(j['correct']),
    score100: _int(j['score100']),
  );
}
