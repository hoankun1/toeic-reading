using System.Collections.Generic;
using Abp.Web.Models;

namespace TOEIC.Errors;

/// <summary>
/// Cấu trúc lỗi thống nhất của API: <c>{ success: false, message, errors: [...], error: {...} }</c>.
/// <list type="bullet">
/// <item><c>message</c>: thông báo tiếng Việt để hiển thị.</item>
/// <item><c>errors</c>: danh sách lỗi chi tiết (vị trí, loại lỗi, mô tả), có thể rỗng.</item>
/// <item><c>error</c>: giữ nguyên dạng ErrorInfo của ABP để các client cũ (app sinh viên) vẫn đọc được.</item>
/// </list>
/// Kế thừa AjaxResponse để bộ lọc bọc kết quả của ABP không bọc thêm lần nữa.
/// </summary>
public class ApiErrorResponse : AjaxResponse
{
    public ApiErrorResponse(ErrorInfo error) : base(error)
    {
        Message = error.Message;
    }

    public string Message { get; set; }

    public List<ApiErrorItem> Errors { get; set; } = new();
}

/// <summary>Một lỗi chi tiết; cùng tên trường với lỗi kiểm tra file Word (position, type, typeLabel, message).</summary>
public class ApiErrorItem
{
    public string Position { get; set; }
    public string Type { get; set; }
    public string TypeLabel { get; set; }
    public string Message { get; set; }
}
