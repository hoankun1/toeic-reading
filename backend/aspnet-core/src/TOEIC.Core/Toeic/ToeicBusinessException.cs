using Abp.UI;

namespace TOEIC.Toeic;

/// <summary>
/// Lỗi nghiệp vụ (THROW 51xxx của 01_schema.sql hoặc kiểm tra của ứng dụng) kèm mã HTTP phù hợp:
/// 400 dữ liệu sai, 404 không tìm thấy, 409 xung đột trạng thái (ví dụ đề đã xuất bản).
/// Lỗi hệ thống thật không dùng lớp này nên vẫn là 500.
/// </summary>
public class ToeicBusinessException : UserFriendlyException
{
    public int StatusCode { get; }

    public ToeicBusinessException(string message, int statusCode = 400, int code = 0)
        : base(code, message)
    {
        StatusCode = statusCode;
    }

    public static ToeicBusinessException NotFound(string message, int code = 0) => new(message, 404, code);

    public static ToeicBusinessException Conflict(string message, int code = 0) => new(message, 409, code);
}
