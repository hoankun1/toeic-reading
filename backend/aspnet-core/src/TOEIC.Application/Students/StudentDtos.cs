using System;
using System.Collections.Generic;
using TOEIC.Exams.Dto;

namespace TOEIC.Students;

public class OpenExamDto
{
    public int ExamId { get; set; }
    public string Title { get; set; }
    public int Minutes { get; set; }
    public int QuestionCount { get; set; }
    /// <summary>Mã lượt thi đang làm dở (chưa nộp, chưa hết hạn) của sinh viên này; null nếu chưa có.</summary>
    public long? InProgressAttemptId { get; set; }
}

public class StartAttemptDto
{
    public long AttemptId { get; set; }
}

public class AttemptOptionDto
{
    /// <summary>Nhãn hiển thị A–D (đã hoán vị theo lượt thi).</summary>
    public string Label { get; set; }
    public string Body { get; set; }
}

public class AttemptQuestionDto
{
    /// <summary>Vị trí hiển thị 101–200 (đã hoán vị theo lượt thi).</summary>
    public int Position { get; set; }
    public int Part { get; set; }
    public int? GroupId { get; set; }
    public string Stem { get; set; }
    /// <summary>Nhãn A–D đang chọn, null nếu chưa chọn.</summary>
    public string Selected { get; set; }
    public List<AttemptOptionDto> Options { get; set; } = new();
}

public class AttemptDto
{
    public long AttemptId { get; set; }
    public string Title { get; set; }
    public string Intro { get; set; }
    public string Ending { get; set; }
    public DateTime ServerTime { get; set; }
    /// <summary>Hạn nộp do máy chủ quyết định (UTC); đếm ngược dựa vào đây.</summary>
    public DateTime Deadline { get; set; }
    public long RemainingMs { get; set; }
    public int Unanswered { get; set; }
    public List<PartDto> Parts { get; set; } = new();
    public List<GroupDto> Groups { get; set; } = new();
    public List<AttemptQuestionDto> Questions { get; set; } = new();
}

public class SaveAnswerInput
{
    [System.ComponentModel.DataAnnotations.Range(101, 200, ErrorMessage = "Vị trí câu phải từ 101 đến 200.")]
    public int Position { get; set; }
    /// <summary>A, B, C, D hoặc null để hủy chọn.</summary>
    public string Choice { get; set; }
}

public class SubmitInput
{
    public bool XacNhan { get; set; }
}

public class AttemptResultDto
{
    public long AttemptId { get; set; }
    public int ExamId { get; set; }
    public DateTime StartedAt { get; set; }
    public DateTime SubmittedAt { get; set; }
    /// <summary>TU_NOP | HET_GIO</summary>
    public string Reason { get; set; }
    public int Correct { get; set; }
    public int Wrong { get; set; }
    public int Skipped { get; set; }
    public int Score100 { get; set; }
}

public class SubmitResultDto
{
    /// <summary>True khi lượt đã khóa và có kết quả.</summary>
    public bool Submitted { get; set; }
    /// <summary>True ở lần đầu: client phải hỏi lại sinh viên rồi gọi lại với xacNhan=true.</summary>
    public bool NeedConfirm { get; set; }
    public int Unanswered { get; set; }
    public AttemptResultDto Result { get; set; }
}

public class ReviewQuestionDto
{
    public int Position { get; set; }
    public int Part { get; set; }
    public int? GroupId { get; set; }
    public string Stem { get; set; }
    public string Hint { get; set; }
    public string Selected { get; set; }
    public string CorrectLabel { get; set; }
    /// <summary>DUNG | SAI | BO_QUA</summary>
    public string Outcome { get; set; }
    public List<AttemptOptionDto> Options { get; set; } = new();
}

public class ReviewDto
{
    public long AttemptId { get; set; }
    public List<GroupDto> Groups { get; set; } = new();
    public List<ReviewQuestionDto> Questions { get; set; } = new();
}

public class AttemptHistoryItemDto
{
    public long AttemptId { get; set; }
    public string Title { get; set; }
    public DateTime StartedAt { get; set; }
    public DateTime SubmittedAt { get; set; }
    public string Reason { get; set; }
    public int Correct { get; set; }
    public int Wrong { get; set; }
    public int Skipped { get; set; }
    public int Score100 { get; set; }
}
