using System;
using System.Collections.Generic;
using System.Data;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using Abp.Dependency;
using Abp.UI;
using Microsoft.Data.SqlClient;
using TOEIC.Exams.Dto;
using TOEIC.Exams.Parsing;
using TOEIC.Toeic;

namespace TOEIC.Exams;

public interface ILecturerExamService
{
    Task<ImportResultDto> ImportAsync(string maGv, Stream docx, string fileName);
    Task<ExamListResultDto> ListAsync(string maGv, string keyword, string status, int page, int pageSize, string sort = null);
    Task<ExamPreviewDto> PreviewAsync(string maGv, int examId);
    Task UpdateQuestionAsync(string maGv, int number, UpdateQuestionInput input);
    Task UpdatePassageAsync(string maGv, UpdatePassageInput input);
    Task PublishAsync(string maGv, int examId);
    Task CloseAsync(string maGv, int examId);
    Task DeleteAsync(string maGv, int examId);
    Task<List<ExamStatsDto>> StatsAllAsync(string maGv);
    Task<ExamStatsDetailDto> StatsAsync(string maGv, int examId);
}

/// <summary>Nghiệp vụ nằm trong stored procedure của CSDL; lớp này chỉ gọi thủ tục và chuyển kết quả sang DTO.</summary>
public class LecturerExamService : ILecturerExamService, ITransientDependency
{
    private const long MaxFileBytes = 20 * 1024 * 1024;

    private readonly ToeicDb _db;
    private readonly DocxExamParser _parser = new();

    public LecturerExamService(ToeicDb db)
    {
        _db = db;
    }

    private static DateTime Utc(DateTime d) => DateTime.SpecifyKind(d, DateTimeKind.Utc);
    private static DateTime? Utc(object o) => o is DateTime d ? Utc(d) : null;
    private static string Str(object o) => o is DBNull or null ? null : (string)o;

    // ---------- import ----------
    public async Task<ImportResultDto> ImportAsync(string maGv, Stream docx, string fileName)
    {
        var result = new ImportResultDto();

        var ms = new MemoryStream();
        await docx.CopyToAsync(ms);
        if (ms.Length == 0)
            return Fail(result, ErrorTypes.File, "Tệp rỗng.");
        if (ms.Length > MaxFileBytes)
            return Fail(result, ErrorTypes.File, "Tệp lớn hơn 20 MB.");
        ms.Position = 0;

        // Kiểm tra TOÀN BỘ trước khi gọi SQL; có lỗi thì không ghi gì vào CSDL.
        var parsed = _parser.Parse(ms, fileName);
        if (!parsed.IsValid)
        {
            result.Errors = parsed.Errors.Select(ToDto).ToList();
            result.Message = $"File Word có {result.Errors.Count} lỗi định dạng. Toàn bộ đề bị hủy, chưa lưu gì vào CSDL.";
            return result;
        }

        try
        {
            var examId = await _db.RunAsync(async con =>
            {
                using (var chk = ToeicDb.Proc(con, "dbo.LayTaiKhoanGV"))
                {
                    chk.Parameters.AddWithValue("@MaGV", maGv);
                    using var rd = await chk.ExecuteReaderAsync();
                    if (!await rd.ReadAsync())
                        throw new UserFriendlyException(
                            "Tài khoản giảng viên chưa có trong CSDL đề thi (bảng GiangVien). Hãy tạo tài khoản bằng lệnh create-user của Migrator.");
                }

                using var cmd = ToeicDb.Proc(con, "dbo.NhapDe");
                cmd.Parameters.AddWithValue("@MaGV", maGv);
                cmd.Parameters.Add(new SqlParameter("@Json", SqlDbType.NVarChar, -1) { Value = parsed.Json });
                var outId = new SqlParameter("@DeID", SqlDbType.Int) { Direction = ParameterDirection.InputOutput, Value = DBNull.Value };
                cmd.Parameters.Add(outId);
                await cmd.ExecuteNonQueryAsync();
                return (int)outId.Value;
            });

            result.Success = true;
            result.ExamId = examId;
            result.Summary = parsed.Summary;
            result.Message = $"Đã lưu đề \"{parsed.Summary.Title}\" vào CSDL ở trạng thái Nháp.";
            return result;
        }
        catch (UserFriendlyException ex)
        {
            return Fail(result, "CSDL_TU_CHOI", "Cơ sở dữ liệu từ chối đề: " + ex.Message, "Cơ sở dữ liệu");
        }
    }

    private static ImportResultDto Fail(ImportResultDto r, string type, string msg, string pos = "Toàn bộ tệp")
    {
        r.Errors.Add(new ExamErrorDto
        {
            Position = pos, Type = type, TypeLabel = type == "CSDL_TU_CHOI" ? "CSDL từ chối" : ErrorTypes.Label(type),
            Message = msg,
        });
        r.Message = type == "CSDL_TU_CHOI"
            ? "Cơ sở dữ liệu từ chối đề. Toàn bộ đề bị hủy, chưa lưu gì vào CSDL."
            : "Tệp không hợp lệ. Chưa lưu gì vào CSDL.";
        return r;
    }

    private static ExamErrorDto ToDto(ExamError e) => new()
    {
        Position = e.Position, Type = e.Type, TypeLabel = ErrorTypes.Label(e.Type), Message = e.Message, Paragraph = e.Paragraph,
    };

    // ---------- danh sách ----------
    public async Task<ExamListResultDto> ListAsync(string maGv, string keyword, string status, int page, int pageSize, string sort = null)
    {
        var all = await _db.RunAsync(async con =>
        {
            using var cmd = ToeicDb.Proc(con, "dbo.DanhSachDe");
            cmd.Parameters.AddWithValue("@MaGV", maGv);
            var list = new List<ExamListItemDto>();
            using var r = await cmd.ExecuteReaderAsync();
            while (await r.ReadAsync())
            {
                list.Add(new ExamListItemDto
                {
                    ExamId = (int)r["DeID"],
                    Title = (string)r["TenDe"],
                    Minutes = Convert.ToInt32(r["SoPhut"]),
                    QuestionCount = Convert.ToInt32(r["SoCau"]),
                    CreatedAt = Utc((DateTime)r["TaoLuc"]),
                    PublishedAt = Utc(r["XuatBanLuc"]),
                    ClosedAt = Utc(r["DongLuc"]),
                    Status = (string)r["TrangThai"],
                });
            }
            return list;
        });

        page = page < 1 ? 1 : page;
        pageSize = pageSize is < 1 or > 100 ? 10 : pageSize;

        IEnumerable<ExamListItemDto> q = all;
        if (!string.IsNullOrWhiteSpace(status)) q = q.Where(x => x.Status == status);
        if (!string.IsNullOrWhiteSpace(keyword))
            q = q.Where(x => x.Title.Contains(keyword.Trim(), StringComparison.CurrentCultureIgnoreCase));
        // Sắp xếp theo ngày tạo (mặc định mới nhất trước) – chỉ là cách trình bày, không phải nghiệp vụ.
        q = string.Equals(sort, "oldest", StringComparison.OrdinalIgnoreCase)
            ? q.OrderBy(x => x.CreatedAt).ThenBy(x => x.ExamId)
            : q.OrderByDescending(x => x.CreatedAt).ThenByDescending(x => x.ExamId);
        var filtered = q.ToList();

        return new ExamListResultDto
        {
            Items = filtered.Skip((page - 1) * pageSize).Take(pageSize).ToList(),
            Total = filtered.Count,
            Page = page,
            PageSize = pageSize,
            CountAll = all.Count,
            CountDraft = all.Count(x => x.Status == ExamStatus.Draft),
            CountPublished = all.Count(x => x.Status == ExamStatus.Published),
            CountClosed = all.Count(x => x.Status == ExamStatus.Closed),
        };
    }

    // ---------- xem trước ----------
    public Task<ExamPreviewDto> PreviewAsync(string maGv, int examId) => _db.RunAsync(async con =>
    {
        using var cmd = ToeicDb.Proc(con, "dbo.XemTruoc");
        cmd.Parameters.AddWithValue("@MaGV", maGv);
        cmd.Parameters.AddWithValue("@DeID", examId);
        var dto = new ExamPreviewDto();
        using var r = await cmd.ExecuteReaderAsync();

        // 1. DeThi
        if (await r.ReadAsync())
        {
            var published = Utc(r["XuatBanLuc"]);
            var closed = Utc(r["DongLuc"]);
            dto.Exam = new ExamHeaderDto
            {
                ExamId = (int)r["DeID"],
                Title = (string)r["TenDe"],
                SourceFile = (string)r["TepNguon"],
                MssvTag = (string)r["MSSVTag"],
                Minutes = Convert.ToInt32(r["SoPhut"]),
                Intro = (string)r["HuongDan"],
                Ending = (string)r["LoiKet"],
                CreatedAt = Utc((DateTime)r["TaoLuc"]),
                PublishedAt = published,
                ClosedAt = closed,
                Status = published == null ? ExamStatus.Draft : closed == null ? ExamStatus.Published : ExamStatus.Closed,
            };
        }
        // 2. PhanThi
        await r.NextResultAsync();
        while (await r.ReadAsync())
            dto.Parts.Add(new PartDto { Part = Convert.ToInt32(r["PartNo"]), Directions = (string)r["ChiDan"] });
        // 3. NhomDoc
        await r.NextResultAsync();
        while (await r.ReadAsync())
            dto.Groups.Add(new GroupDto
            {
                Part = Convert.ToInt32(r["PartNo"]),
                GroupId = Convert.ToInt32(r["NhomID"]),
                LastQuestion = Convert.ToInt32(r["DenCau"]),
                Label = (string)r["ChiDan"],
            });
        // 4. TaiLieu
        await r.NextResultAsync();
        while (await r.ReadAsync())
        {
            var g = dto.Groups.First(x => x.Part == Convert.ToInt32(r["PartNo"]) && x.GroupId == Convert.ToInt32(r["NhomID"]));
            g.Passages.Add(new PassageDto
            {
                Order = Convert.ToInt32(r["ThuTu"]), Kind = (string)r["Loai"],
                Body = Str(r["NoiDung"]), Image = Str(r["DuongDanAnh"]),
            });
        }
        // 5. CauHoi
        await r.NextResultAsync();
        while (await r.ReadAsync())
            dto.Questions.Add(new QuestionDto
            {
                Number = Convert.ToInt32(r["SoCau"]),
                Part = Convert.ToInt32(r["PartNo"]),
                GroupId = r["NhomID"] is DBNull ? null : Convert.ToInt32(r["NhomID"]),
                Stem = Str(r["NoiDung"]),
                Hint = (string)r["GoiY"],
                ShuffleQuestion = (bool)r["DaoCau"],
                ShuffleOptions = (bool)r["DaoPA"],
            });
        // 6. PhuongAn
        await r.NextResultAsync();
        var byNumber = dto.Questions.ToDictionary(x => x.Number);
        while (await r.ReadAsync())
            byNumber[Convert.ToInt32(r["SoCau"])].Options.Add(new OptionDto
            {
                Code = ((string)r["MaPA"]).Trim(), Body = (string)r["NoiDung"], IsCorrect = (bool)r["LaDung"],
            });
        return dto;
    });

    // ---------- chỉnh sửa (chỉ đề nháp - do SQL kiểm tra) ----------
    public Task UpdateQuestionAsync(string maGv, int number, UpdateQuestionInput input)
    {
        var opts = (input.Options ?? new()).Select(o => new
        {
            code = (o.Code ?? "").Trim().ToUpperInvariant(),
            body = o.Body,
            correct = o.IsCorrect ? 1 : 0,
        }).ToList();
        var json = System.Text.Json.JsonSerializer.Serialize(opts);

        return _db.RunAsync(async con =>
        {
            using var cmd = ToeicDb.Proc(con, "dbo.SuaCauHoi");
            cmd.Parameters.AddWithValue("@MaGV", maGv);
            cmd.Parameters.AddWithValue("@DeID", input.ExamId);
            cmd.Parameters.AddWithValue("@SoCau", (short)number);
            cmd.Parameters.Add(new SqlParameter("@NoiDung", SqlDbType.NVarChar, -1) { Value = (object)input.Stem ?? DBNull.Value });
            cmd.Parameters.Add(new SqlParameter("@GoiY", SqlDbType.NVarChar, -1) { Value = input.Hint });
            cmd.Parameters.AddWithValue("@DaoCau", input.ShuffleQuestion);
            cmd.Parameters.AddWithValue("@DaoPA", input.ShuffleOptions);
            cmd.Parameters.Add(new SqlParameter("@Json", SqlDbType.NVarChar, -1) { Value = json });
            await cmd.ExecuteNonQueryAsync();
        });
    }

    public Task UpdatePassageAsync(string maGv, UpdatePassageInput input) => _db.RunAsync(async con =>
    {
        using var cmd = ToeicDb.Proc(con, "dbo.SuaBaiDoc");
        cmd.Parameters.AddWithValue("@MaGV", maGv);
        cmd.Parameters.AddWithValue("@DeID", input.ExamId);
        cmd.Parameters.AddWithValue("@NhomID", (short)input.GroupId);
        cmd.Parameters.AddWithValue("@ThuTu", (short)input.Order);
        cmd.Parameters.Add(new SqlParameter("@NoiDung", SqlDbType.NVarChar, -1) { Value = input.Body });
        await cmd.ExecuteNonQueryAsync();
    });

    // ---------- xuất bản / đóng / xóa ----------
    private Task Exec(string proc, string maGv, int examId) => _db.RunAsync(async con =>
    {
        using var cmd = ToeicDb.Proc(con, proc);
        cmd.Parameters.AddWithValue("@MaGV", maGv);
        cmd.Parameters.AddWithValue("@DeID", examId);
        await cmd.ExecuteNonQueryAsync();
    });

    public Task PublishAsync(string maGv, int examId) => Exec("dbo.XuatBan", maGv, examId);
    public Task CloseAsync(string maGv, int examId) => Exec("dbo.DongDe", maGv, examId);
    public Task DeleteAsync(string maGv, int examId) => Exec("dbo.XoaDe", maGv, examId);

    // ---------- thống kê ----------
    private static ExamStatsDto ReadStats(SqlDataReader r) => new()
    {
        ExamId = (int)r["DeID"],
        Title = (string)r["TenDe"],
        StartedCount = Convert.ToInt32(r["SoLuotBatDau"]),
        SubmittedCount = Convert.ToInt32(r["SoLuotDaNop"]),
        AverageScore = r["DiemTB100"] is DBNull ? null : (decimal)r["DiemTB100"],
    };

    public Task<List<ExamStatsDto>> StatsAllAsync(string maGv) => _db.RunAsync(async con =>
    {
        using var cmd = ToeicDb.Proc(con, "dbo.ThongKeTatCa");
        cmd.Parameters.AddWithValue("@MaGV", maGv);
        var list = new List<ExamStatsDto>();
        using var r = await cmd.ExecuteReaderAsync();
        while (await r.ReadAsync()) list.Add(ReadStats(r));
        return list;
    });

    public async Task<ExamStatsDetailDto> StatsAsync(string maGv, int examId)
    {
        var detail = await _db.RunAsync(async con =>
        {
            using var cmd = ToeicDb.Proc(con, "dbo.ThongKe");
            cmd.Parameters.AddWithValue("@MaGV", maGv);
            cmd.Parameters.AddWithValue("@DeID", examId);
            using var r = await cmd.ExecuteReaderAsync();
            ExamStatsDetailDto d = null;
            if (await r.ReadAsync())
            {
                var s = ReadStats(r);
                d = new ExamStatsDetailDto
                {
                    ExamId = s.ExamId, Title = s.Title, StartedCount = s.StartedCount,
                    SubmittedCount = s.SubmittedCount, AverageScore = s.AverageScore,
                };
            }
            await r.NextResultAsync();
            while (d != null && await r.ReadAsync())
                d.TopWrong.Add(new WrongQuestionDto
                {
                    Number = Convert.ToInt32(r["SoCau"]),
                    WrongStudents = Convert.ToInt32(r["SoSinhVienSai"]),
                    WrongAttempts = Convert.ToInt32(r["SoLuotSai"]),
                });
            return d;
        });
        if (detail == null) throw ToeicBusinessException.NotFound("Không tìm thấy đề của giảng viên.", 51208);

        foreach (var w in detail.TopWrong)
            w.WrongRate = detail.SubmittedCount == 0 ? 0 : Math.Round(w.WrongAttempts * 100m / detail.SubmittedCount, 1);

        // Bổ sung nội dung câu hỏi để giao diện hiển thị (đọc qua dbo.XemTruoc).
        if (detail.TopWrong.Count > 0)
        {
            var preview = await PreviewAsync(maGv, examId);
            foreach (var w in detail.TopWrong)
            {
                var q = preview.Questions.FirstOrDefault(x => x.Number == w.Number);
                w.Part = q?.Part;
                w.Stem = q?.Stem;
            }
        }
        return detail;
    }
}
