using System.Collections.Generic;

namespace TOEIC.Exams.Parsing;

/// <summary>Một lỗi định dạng trong file Word: vị trí, loại lỗi, mô tả tiếng Việt.</summary>
public class ExamError
{
    public string Position { get; set; }
    public string Type { get; set; }
    public string Message { get; set; }
    public int? Paragraph { get; set; }
}

public class ExamSummary
{
    public string Title { get; set; }
    public int Minutes { get; set; }
    public int TotalQuestions { get; set; }
    public int TotalOptions { get; set; }
    public int Part5Questions { get; set; }
    public int Part6Questions { get; set; }
    public int Part7Questions { get; set; }
    public int Groups { get; set; }
    public int Passages { get; set; }
    public int ShuffleQuestions { get; set; }
    public int ShuffleOptions { get; set; }
}

public class ParseResult
{
    public List<ExamError> Errors { get; } = new();
    public bool IsValid => Errors.Count == 0;

    /// <summary>JSON đúng định dạng dbo.NhapDe (chỉ có khi hợp lệ).</summary>
    public string Json { get; set; }

    public ExamSummary Summary { get; set; }
}

/// <summary>Loại lỗi (mã ổn định để giao diện/test dùng).</summary>
public static class ErrorTypes
{
    public const string MissingTag = "THIEU_THE";
    public const string UnknownTag = "THE_KHONG_HOP_LE";
    public const string MissingOption = "THIEU_PHUONG_AN";
    public const string BadKey = "KEY_SAI";
    public const string Numbering = "SAI_SO_THU_TU";
    public const string DuplicateQuestion = "TRUNG_CAU_HOI";
    public const string DuplicateOption = "TRUNG_PHUONG_AN";
    public const string MissingBlank = "THIEU_CHO_TRONG";
    public const string GroupIncomplete = "NHOM_THIEU_CAU";
    public const string BadShuffle = "SHUFFLE_SAI";
    public const string MssvMismatch = "MSSV_KHONG_NHAT_QUAN";
    public const string BadValue = "GIA_TRI_SAI";
    public const string Structure = "SAI_CAU_TRUC";
    public const string File = "TEP_KHONG_HOP_LE";

    public static string Label(string type) => type switch
    {
        MissingTag => "Thiếu thẻ",
        UnknownTag => "Thẻ không hợp lệ",
        MissingOption => "Thiếu phương án",
        BadKey => "Đáp án KEY sai",
        Numbering => "Sai số thứ tự câu",
        DuplicateQuestion => "Trùng câu hỏi",
        DuplicateOption => "Trùng phương án",
        MissingBlank => "Thiếu chỗ trống",
        GroupIncomplete => "Nhóm thiếu câu",
        BadShuffle => "SHUFFLE sai giá trị",
        MssvMismatch => "Mã sinh viên không nhất quán",
        BadValue => "Giá trị không hợp lệ",
        Structure => "Sai cấu trúc",
        File => "Tệp không hợp lệ",
        _ => type,
    };
}
