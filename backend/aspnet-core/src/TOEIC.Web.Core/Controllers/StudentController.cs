using System.Collections.Generic;
using System.Threading.Tasks;
using Abp.Runtime.Session;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TOEIC.Authorization.Roles;
using TOEIC.Authorization.Users;
using TOEIC.Students;

namespace TOEIC.Controllers
{
    /// <summary>API cho app sinh viên. Yêu cầu vai trò Student; MSSV lấy từ UserName của người đăng nhập.</summary>
    [Route("api/student")]
    [Authorize(Roles = AppRoleNames.Student)]
    public class StudentController : TOEICControllerBase
    {
        private readonly IStudentExamService _service;
        private readonly UserManager _userManager;

        public StudentController(IStudentExamService service, UserManager userManager)
        {
            _service = service;
            _userManager = userManager;
        }

        private async Task<string> Mssv() => (await _userManager.GetUserByIdAsync(AbpSession.GetUserId())).UserName;

        [HttpGet("exams")]
        public async Task<List<OpenExamDto>> Exams() => await _service.OpenExamsAsync(await Mssv());

        [HttpPost("exams/{id:int}/start")]
        public async Task<StartAttemptDto> Start(int id) => await _service.StartAsync(await Mssv(), id);

        [HttpGet("attempts/{id:long}")]
        public async Task<AttemptDto> Attempt(long id) => await _service.GetAttemptAsync(await Mssv(), id);

        /// <summary>Lưu hoặc hủy chọn (choice = null). Quá hạn: bị từ chối.</summary>
        [HttpPut("attempts/{id:long}/answers")]
        public async Task SaveAnswer(long id, [FromBody] SaveAnswerInput input)
            => await _service.SaveAnswerAsync(await Mssv(), id, input.Position, input.Choice);

        /// <summary>Lần đầu (xacNhan=false) trả số câu chưa làm; gọi lại với xacNhan=true mới khóa lượt.</summary>
        [HttpPost("attempts/{id:long}/submit")]
        public async Task<SubmitResultDto> Submit(long id, [FromQuery] bool xacNhan = false,
            [FromBody(EmptyBodyBehavior = Microsoft.AspNetCore.Mvc.ModelBinding.EmptyBodyBehavior.Allow)] SubmitInput input = null)
            => await _service.SubmitAsync(await Mssv(), id, xacNhan || (input?.XacNhan ?? false));

        [HttpGet("attempts/{id:long}/result")]
        public async Task<AttemptResultDto> Result(long id) => await _service.ResultAsync(await Mssv(), id);

        [HttpGet("attempts/{id:long}/review")]
        public async Task<ReviewDto> Review(long id) => await _service.ReviewAsync(await Mssv(), id);

        [HttpGet("attempts")]
        public async Task<List<AttemptHistoryItemDto>> History() => await _service.HistoryAsync(await Mssv());
    }
}
