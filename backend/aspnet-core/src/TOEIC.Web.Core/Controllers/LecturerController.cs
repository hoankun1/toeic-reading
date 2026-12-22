using System.Threading.Tasks;
using Abp.Runtime.Session;
using Abp.Web.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using TOEIC.Authorization.Roles;
using TOEIC.Authorization.Users;
using TOEIC.Exams;
using TOEIC.Exams.Dto;

namespace TOEIC.Controllers
{
    /// <summary>API giảng viên. Toàn bộ yêu cầu vai trò Lecturer; MaGV lấy từ UserName của người đăng nhập.</summary>
    [Route("api/lecturer")]
    [Authorize(Roles = AppRoleNames.Lecturer)]
    public class LecturerController : TOEICControllerBase
    {
        private readonly ILecturerExamService _service;
        private readonly UserManager _userManager;

        public LecturerController(ILecturerExamService service, UserManager userManager)
        {
            _service = service;
            _userManager = userManager;
        }

        private async Task<string> MaGv()
        {
            var user = await _userManager.GetUserByIdAsync(AbpSession.GetUserId());
            return user.UserName;
        }

        /// <summary>Tải file .docx. Thành công: 200 + tóm tắt. Sai định dạng: 400 + danh sách lỗi (không ghi gì vào CSDL).</summary>
        [HttpPost("exams/import")]
        [DontWrapResult]
        [RequestSizeLimit(25 * 1024 * 1024)]
        public async Task<IActionResult> Import(IFormFile file)
        {
            if (file == null || file.Length == 0)
            {
                return BadRequest(new ImportResultDto
                {
                    Message = "Chưa chọn tệp .docx. Chưa lưu gì vào CSDL.",
                    Errors =
                    {
                        new ExamErrorDto
                        {
                            Position = "Toàn bộ tệp", Type = "TEP_KHONG_HOP_LE", TypeLabel = "Tệp không hợp lệ",
                            Message = "Chưa chọn tệp .docx.",
                        },
                    },
                });
            }

            await using var stream = file.OpenReadStream();
            var result = await _service.ImportAsync(await MaGv(), stream, System.IO.Path.GetFileName(file.FileName));
            return result.Success ? Ok(result) : BadRequest(result);
        }

        /// <summary>status: NHAP | DA_XUAT_BAN | DA_DONG; sort: newest (mặc định) | oldest theo ngày tạo.</summary>
        [HttpGet("exams")]
        public async Task<ExamListResultDto> List([FromQuery] string keyword, [FromQuery] string status,
            [FromQuery] int page = 1, [FromQuery] int pageSize = 10, [FromQuery] string sort = "newest")
            => await _service.ListAsync(await MaGv(), keyword, status, page, pageSize, sort);

        [HttpGet("exams/{id:int}")]
        public async Task<ExamPreviewDto> Preview(int id) => await _service.PreviewAsync(await MaGv(), id);

        [HttpPut("questions/{id:int}")]
        public async Task UpdateQuestion(int id, [FromBody] UpdateQuestionInput input)
            => await _service.UpdateQuestionAsync(await MaGv(), id, input);

        [HttpPut("passages")]
        public async Task UpdatePassage([FromBody] UpdatePassageInput input)
            => await _service.UpdatePassageAsync(await MaGv(), input);

        [HttpPost("exams/{id:int}/publish")]
        public async Task Publish(int id) => await _service.PublishAsync(await MaGv(), id);

        [HttpPost("exams/{id:int}/close")]
        public async Task Close(int id) => await _service.CloseAsync(await MaGv(), id);

        [HttpDelete("exams/{id:int}")]
        public async Task Delete(int id) => await _service.DeleteAsync(await MaGv(), id);

        [HttpGet("stats/exams")]
        public async Task<System.Collections.Generic.List<ExamStatsDto>> StatsAll()
            => await _service.StatsAllAsync(await MaGv());

        [HttpGet("stats/exams/{id:int}")]
        public async Task<ExamStatsDetailDto> Stats(int id) => await _service.StatsAsync(await MaGv(), id);
    }
}
