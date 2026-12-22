using System.Collections.Generic;
using Microsoft.Data.SqlClient;

namespace TOEIC.Toeic;

/// <summary>Chuyển mã lỗi THROW 51xxx của 01_schema.sql thành thông báo tiếng Việt.</summary>
public static class ToeicSqlErrors
{
    private static readonly Dictionary<int, string> Messages = new()
    {
        [51101] = "Đề phải có Part 5, 6, 7 và đủ 100 câu liên tiếp 101–200.",
        [51102] = "Mỗi câu phải có bốn phương án A–D và đúng một đáp án.",
        [51103] = "Nhóm thiếu câu, thiếu bài đọc hoặc thứ tự không khớp.",
        [51104] = "Part 6 thiếu số chỗ trống tương ứng trong bài đọc.",
        [51105] = "Trùng nội dung câu hỏi.",
        [51106] = "Có phương án trùng nhau trong cùng một câu.",
        [51107] = "Trùng bộ lựa chọn của hai chỗ trống Part 6.",
        [51110] = "Dữ liệu đề (JSON) không hợp lệ.",
        [51111] = "Sai mã sinh viên trong thẻ, mã phương án hoặc cờ hoán vị.",
        [51112] = "Chỉ chủ đề mới được sửa đề nháp.",
        [51113] = "Không tìm thấy đề của giảng viên.",
        [51114] = "Đề không thuộc giảng viên hoặc đã được xuất bản.",
        [51115] = "Không có đề đang mở phù hợp để đóng.",
        [51200] = "Không tìm thấy sinh viên.",
        [51201] = "Đề chưa xuất bản hoặc đã đóng ca thi.",
        [51202] = "Lỗi khởi tạo thứ tự đề, vui lòng thử lại.",
        [51203] = "Lượt thi không thuộc sinh viên hoặc đã kết thúc.",
        [51204] = "Không thể sửa bài đã nộp, quá hạn hoặc của người khác.",
        [51205] = "Chỉ nhận lựa chọn A, B, C, D hoặc bỏ trống để hủy chọn.",
        [51206] = "Vị trí câu hoặc lựa chọn không tồn tại.",
        [51207] = "Không tìm thấy lượt thi của sinh viên.",
        [51208] = "Không tìm thấy đề của giảng viên.",
        [51400] = "Mật khẩu phải được băm trước khi lưu.",
        [51401] = "Mật khẩu phải được băm trước khi lưu.",
        [51410] = "Dữ liệu phương án không hợp lệ.",
        [51411] = "Cờ đáp án đúng chỉ nhận 0 hoặc 1.",
        [51412] = "Cần đủ bốn phương án A–D, không để trống và có đúng một đáp án đúng.",
        [51413] = "Chỉ sửa được đề nháp của giảng viên.",
        [51414] = "Không tìm thấy câu hỏi.",
        [51415] = "Không cập nhật đủ bốn phương án.",
        [51420] = "Chỉ sửa được đề nháp của giảng viên.",
        [51421] = "Không tìm thấy bài đọc.",
        [51430] = "Chỉ xóa được đề nháp của giảng viên.",
        [51440] = "Chỉ xem lại sau khi đã nộp bài hoặc hết giờ.",
    };

    /// <summary>Mã THROW nghĩa là "không tìm thấy" → HTTP 404.</summary>
    private static readonly HashSet<int> NotFoundCodes = new() { 51113, 51200, 51207, 51208, 51414, 51421 };

    /// <summary>Mã THROW nghĩa là "trạng thái không cho phép" (đề đã xuất bản, lượt đã nộp...) → HTTP 409.</summary>
    private static readonly HashSet<int> ConflictCodes = new()
    {
        51112, 51114, 51115, 51201, 51203, 51204, 51413, 51420, 51430, 51440, 2627, 2601,
    };

    /// <summary>Mã lỗi SQL đầu tiên thuộc nhóm nghiệp vụ (0 nếu không có).</summary>
    public static int NumberOf(SqlException ex)
    {
        foreach (SqlError e in ex.Errors)
        {
            if (e.Number is >= 51000 and <= 51999 or 2627 or 2601 or 547) return e.Number;
        }
        return 0;
    }

    /// <summary>HTTP status cho một mã lỗi nghiệp vụ: 404, 409 hoặc 400.</summary>
    public static int StatusOf(int number) =>
        NotFoundCodes.Contains(number) ? 404 : ConflictCodes.Contains(number) ? 409 : 400;

    /// <summary>Lỗi nghiệp vụ do thủ tục THROW (51000–51999) hoặc vi phạm khóa/ràng buộc.</summary>
    public static bool IsBusiness(SqlException ex)
    {
        foreach (SqlError e in ex.Errors)
        {
            if (e.Number is >= 51000 and <= 51999 or 2627 or 2601 or 547) return true;
        }
        return false;
    }

    public static string Translate(SqlException ex)
    {
        foreach (SqlError e in ex.Errors)
        {
            if (Messages.TryGetValue(e.Number, out var m)) return m;
            if (e.Number is >= 51000 and <= 51999) return e.Message;
            if (e.Number is 2627 or 2601) return "Dữ liệu đã tồn tại (trùng khóa).";
            if (e.Number == 547) return "Dữ liệu vi phạm ràng buộc của cơ sở dữ liệu.";
        }
        return "Lỗi cơ sở dữ liệu.";
    }
}
