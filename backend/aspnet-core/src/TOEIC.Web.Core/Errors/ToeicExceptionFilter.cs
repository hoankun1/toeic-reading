using System.Linq;
using System.Threading.Tasks;
using Abp.Domain.Entities;
using Abp.Runtime.Validation;
using Abp.UI;
using Abp.Web.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using TOEIC.Toeic;

namespace TOEIC.Errors;

/// <summary>
/// Đổi lỗi nghiệp vụ thành HTTP 400/404/409 với cấu trúc <see cref="ApiErrorResponse"/>.
/// Chỉ xử lý lỗi nghiệp vụ (ToeicBusinessException, UserFriendlyException, AbpValidationException,
/// EntityNotFoundException); lỗi hệ thống thật để bộ lọc mặc định của ABP xử lý (HTTP 500, có ghi log).
/// Đăng ký với Order lớn để chạy trước AbpExceptionFilter (bộ lọc ngoại lệ chạy từ trong ra ngoài).
/// </summary>
public class ToeicExceptionFilter : IAsyncExceptionFilter
{
    public const int FilterOrder = 1000;

    public Task OnExceptionAsync(ExceptionContext context)
    {
        if (context.ExceptionHandled || !context.HttpContext.Request.Path.StartsWithSegments("/api"))
        {
            return Task.CompletedTask;
        }

        var mapped = Map(context.Exception);
        if (mapped == null)
        {
            return Task.CompletedTask;
        }

        context.Result = new ObjectResult(mapped.Value.Body) { StatusCode = mapped.Value.Status };
        context.ExceptionHandled = true;
        return Task.CompletedTask;
    }

    /// <summary>Trả null nếu không phải lỗi nghiệp vụ (để ABP trả 500).</summary>
    public static (int Status, ApiErrorResponse Body)? Map(System.Exception exception)
    {
        switch (exception)
        {
            case ToeicBusinessException b:
                return (b.StatusCode, new ApiErrorResponse(new ErrorInfo(b.Code, b.Message, b.Details)));

            case UserFriendlyException u:
                return (400, new ApiErrorResponse(new ErrorInfo(u.Code, u.Message, u.Details)));

            case AbpValidationException v:
            {
                var info = new ErrorInfo("Dữ liệu gửi lên không hợp lệ.")
                {
                    ValidationErrors = v.ValidationErrors
                        .Select(e => new ValidationErrorInfo(e.ErrorMessage, e.MemberNames.ToArray()))
                        .ToArray(),
                };
                var body = new ApiErrorResponse(info)
                {
                    Errors = v.ValidationErrors.Select(e => new ApiErrorItem
                    {
                        Position = string.Join(", ", e.MemberNames),
                        Type = "DU_LIEU_KHONG_HOP_LE",
                        TypeLabel = "Dữ liệu không hợp lệ",
                        Message = e.ErrorMessage,
                    }).ToList(),
                };
                return (400, body);
            }

            case EntityNotFoundException:
                return (404, new ApiErrorResponse(new ErrorInfo("Không tìm thấy dữ liệu yêu cầu.")));

            default:
                return null;
        }
    }
}
