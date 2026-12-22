using Shouldly;
using TOEIC.Toeic;
using Xunit;

namespace TOEIC.Tests.Errors;

/// <summary>Mã THROW 51xxx của 01_schema.sql được đổi sang HTTP 404 / 409 / 400 (không còn 500).</summary>
public class ToeicErrorMappingTests
{
    [Theory]
    [InlineData(51113, 404)] // Không tìm thấy đề của giảng viên
    [InlineData(51208, 404)]
    [InlineData(51414, 404)] // Không tìm thấy câu hỏi
    [InlineData(51421, 404)] // Không tìm thấy bài đọc
    [InlineData(51114, 409)] // Đề đã xuất bản
    [InlineData(51115, 409)] // Không có đề đang mở để đóng
    [InlineData(51413, 409)] // Chỉ sửa đề nháp
    [InlineData(51430, 409)] // Chỉ xóa đề nháp
    [InlineData(51204, 409)] // Lưu đáp án sau hạn
    [InlineData(51101, 400)] // Dữ liệu đề sai
    [InlineData(51412, 400)] // Phương án không hợp lệ
    [InlineData(547, 400)]
    public void Sql_business_codes_map_to_http_status(int number, int status)
    {
        ToeicSqlErrors.StatusOf(number).ShouldBe(status);
    }

    [Fact]
    public void Business_exception_keeps_status_code_and_vietnamese_message()
    {
        var nf = ToeicBusinessException.NotFound("Không tìm thấy đề của giảng viên.", 51208);
        nf.StatusCode.ShouldBe(404);
        nf.Code.ShouldBe(51208);
        nf.Message.ShouldBe("Không tìm thấy đề của giảng viên.");

        ToeicBusinessException.Conflict("Đề đã xuất bản.").StatusCode.ShouldBe(409);
        new ToeicBusinessException("Sai dữ liệu.").StatusCode.ShouldBe(400);
    }
}
