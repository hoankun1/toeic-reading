using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using TOEIC.Exams.Parsing;

namespace TOEIC.Exams.Dto;

public static class ExamStatus
{
    public const string Draft = "NHAP";
    public const string Published = "DA_XUAT_BAN";
    public const string Closed = "DA_DONG";
}

public class ExamListItemDto
{
    public int ExamId { get; set; }
    public string Title { get; set; }
    public int Minutes { get; set; }
    public int QuestionCount { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? PublishedAt { get; set; }
    public DateTime? ClosedAt { get; set; }
    /// <summary>NHAP | DA_XUAT_BAN | DA_DONG</summary>
    public string Status { get; set; }
}

public class ExamListResultDto
{
    public List<ExamListItemDto> Items { get; set; } = new();
    public int Total { get; set; }
    public int Page { get; set; }
    public int PageSize { get; set; }
    public int CountAll { get; set; }
    public int CountDraft { get; set; }
    public int CountPublished { get; set; }
    public int CountClosed { get; set; }
}

public class ExamHeaderDto
{
    public int ExamId { get; set; }
    public string Title { get; set; }
    public string SourceFile { get; set; }
    public string MssvTag { get; set; }
    public int Minutes { get; set; }
    public string Intro { get; set; }
    public string Ending { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? PublishedAt { get; set; }
    public DateTime? ClosedAt { get; set; }
    public string Status { get; set; }
}

public class PartDto
{
    public int Part { get; set; }
    public string Directions { get; set; }
}

public class PassageDto
{
    public int Order { get; set; }
    public string Kind { get; set; }
    public string Body { get; set; }
    public string Image { get; set; }
}

public class GroupDto
{
    public int Part { get; set; }
    public int GroupId { get; set; }
    public int LastQuestion { get; set; }
    public string Label { get; set; }
    public List<PassageDto> Passages { get; set; } = new();
}

public class OptionDto
{
    public string Code { get; set; }
    public string Body { get; set; }
    public bool IsCorrect { get; set; }
}

public class QuestionDto
{
    public int Number { get; set; }
    public int Part { get; set; }
    public int? GroupId { get; set; }
    public string Stem { get; set; }
    public string Hint { get; set; }
    public bool ShuffleQuestion { get; set; }
    public bool ShuffleOptions { get; set; }
    public List<OptionDto> Options { get; set; } = new();
}

public class ExamPreviewDto
{
    public ExamHeaderDto Exam { get; set; }
    public List<PartDto> Parts { get; set; } = new();
    public List<GroupDto> Groups { get; set; } = new();
    public List<QuestionDto> Questions { get; set; } = new();
}

public class ImportResultDto
{
    public bool Success { get; set; }
    /// <summary>Thông báo tiếng Việt (thành công hoặc tóm tắt lỗi) – cùng tên trường với cấu trúc lỗi chung.</summary>
    public string Message { get; set; }
    public int? ExamId { get; set; }
    public ExamSummary Summary { get; set; }
    public List<ExamErrorDto> Errors { get; set; } = new();
}

public class ExamErrorDto
{
    public string Position { get; set; }
    public string Type { get; set; }
    public string TypeLabel { get; set; }
    public string Message { get; set; }
    public int? Paragraph { get; set; }
}

public class OptionInputDto
{
    [Required(ErrorMessage = "Thiếu mã phương án (A–D).")] public string Code { get; set; }
    public string Body { get; set; }
    public bool IsCorrect { get; set; }
}

public class UpdateQuestionInput
{
    [Range(1, int.MaxValue, ErrorMessage = "Mã đề không hợp lệ.")] public int ExamId { get; set; }
    /// <summary>Null với Part 6 (không có nội dung câu hỏi).</summary>
    public string Stem { get; set; }
    [Required(ErrorMessage = "Gợi ý không được để trống.")] public string Hint { get; set; }
    public bool ShuffleQuestion { get; set; }
    public bool ShuffleOptions { get; set; }
    [Required(ErrorMessage = "Thiếu danh sách phương án.")] public List<OptionInputDto> Options { get; set; }
}

public class UpdatePassageInput
{
    [Range(1, int.MaxValue, ErrorMessage = "Mã đề không hợp lệ.")] public int ExamId { get; set; }
    [Range(1, 1000, ErrorMessage = "Mã nhóm bài đọc không hợp lệ.")] public int GroupId { get; set; }
    [Range(1, 100, ErrorMessage = "Thứ tự văn bản không hợp lệ.")] public int Order { get; set; }
    [Required(ErrorMessage = "Nội dung bài đọc không được để trống.")] public string Body { get; set; }
}

public class ExamStatsDto
{
    public int ExamId { get; set; }
    public string Title { get; set; }
    public int StartedCount { get; set; }
    public int SubmittedCount { get; set; }
    /// <summary>Điểm trung bình trên thang 100 (null nếu chưa có lượt nộp).</summary>
    public decimal? AverageScore { get; set; }
}

public class WrongQuestionDto
{
    public int Number { get; set; }
    public int? Part { get; set; }
    public string Stem { get; set; }
    public int WrongStudents { get; set; }
    public int WrongAttempts { get; set; }
    /// <summary>Tỷ lệ sai (%) = số lượt chọn sai / số lượt đã nộp của đề (làm tròn 1 chữ số).</summary>
    public decimal WrongRate { get; set; }
}

public class ExamStatsDetailDto : ExamStatsDto
{
    /// <summary>Top 10 câu nhiều sinh viên CHỌN SAI nhất (không tính câu bỏ qua), đúng như dbo.ThongKe.</summary>
    public List<WrongQuestionDto> TopWrong { get; set; } = new();
}
