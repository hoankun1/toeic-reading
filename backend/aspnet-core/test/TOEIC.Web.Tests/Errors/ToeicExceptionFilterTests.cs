using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Threading.Tasks;
using Abp.Runtime.Validation;
using Abp.UI;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Abstractions;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.AspNetCore.Routing;
using Shouldly;
using TOEIC.Errors;
using TOEIC.Toeic;
using Xunit;

namespace TOEIC.Web.Tests.Errors;

/// <summary>Lỗi nghiệp vụ trả 400/404/409 với cấu trúc thống nhất; lỗi hệ thống để ABP trả 500.</summary>
public class ToeicExceptionFilterTests
{
    private static ExceptionContext Context(Exception ex, string path = "/api/lecturer/exams/1/publish")
    {
        var http = new DefaultHttpContext();
        http.Request.Path = path;
        var action = new ActionContext(http, new RouteData(), new ActionDescriptor());
        return new ExceptionContext(action, new List<IFilterMetadata>()) { Exception = ex };
    }

    [Fact]
    public async Task Conflict_business_error_becomes_409_with_unified_body()
    {
        var ctx = Context(ToeicBusinessException.Conflict("Đề không thuộc giảng viên hoặc đã xuất bản.", 51114));
        await new ToeicExceptionFilter().OnExceptionAsync(ctx);

        ctx.ExceptionHandled.ShouldBeTrue();
        var result = ctx.Result.ShouldBeOfType<ObjectResult>();
        result.StatusCode.ShouldBe(409);
        var body = result.Value.ShouldBeOfType<ApiErrorResponse>();
        body.Success.ShouldBeFalse();
        body.Message.ShouldBe("Đề không thuộc giảng viên hoặc đã xuất bản.");
        body.Error.Message.ShouldBe(body.Message);
        body.Error.Code.ShouldBe(51114);
        body.Errors.ShouldBeEmpty();
    }

    [Fact]
    public async Task Not_found_business_error_becomes_404()
    {
        var ctx = Context(ToeicBusinessException.NotFound("Không tìm thấy câu hỏi.", 51414));
        await new ToeicExceptionFilter().OnExceptionAsync(ctx);
        ((ObjectResult)ctx.Result).StatusCode.ShouldBe(404);
    }

    [Fact]
    public async Task User_friendly_error_becomes_400()
    {
        var ctx = Context(new UserFriendlyException("Sai tên đăng nhập hoặc mật khẩu."), "/api/TokenAuth/Authenticate");
        await new ToeicExceptionFilter().OnExceptionAsync(ctx);
        var result = (ObjectResult)ctx.Result;
        result.StatusCode.ShouldBe(400);
        ((ApiErrorResponse)result.Value).Message.ShouldBe("Sai tên đăng nhập hoặc mật khẩu.");
    }

    [Fact]
    public async Task Validation_error_becomes_400_with_error_list()
    {
        var ex = new AbpValidationException("invalid", new List<ValidationResult>
        {
            new("The Hint field is required.", new[] { "Hint" }),
        });
        var ctx = Context(ex);
        await new ToeicExceptionFilter().OnExceptionAsync(ctx);
        var result = (ObjectResult)ctx.Result;
        result.StatusCode.ShouldBe(400);
        var body = (ApiErrorResponse)result.Value;
        body.Message.ShouldBe("Dữ liệu gửi lên không hợp lệ.");
        body.Errors.Count.ShouldBe(1);
        body.Errors[0].Position.ShouldBe("Hint");
    }

    [Fact]
    public async Task System_error_is_left_for_abp_as_500()
    {
        var ctx = Context(new InvalidOperationException("boom"));
        await new ToeicExceptionFilter().OnExceptionAsync(ctx);
        ctx.ExceptionHandled.ShouldBeFalse();
        ctx.Result.ShouldBeNull();
    }

    [Fact]
    public async Task Non_api_paths_are_not_touched()
    {
        var ctx = Context(new UserFriendlyException("x"), "/Account/Login");
        await new ToeicExceptionFilter().OnExceptionAsync(ctx);
        ctx.ExceptionHandled.ShouldBeFalse();
    }
}
