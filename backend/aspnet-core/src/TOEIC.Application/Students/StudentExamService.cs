using System;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Threading.Tasks;
using Abp.Dependency;
using Abp.UI;
using Microsoft.Data.SqlClient;
using TOEIC.Exams.Dto;
using TOEIC.Toeic;

namespace TOEIC.Students;

public interface IStudentExamService
{
    Task<List<OpenExamDto>> OpenExamsAsync(string mssv);
    Task<StartAttemptDto> StartAsync(string mssv, int examId);
    Task<AttemptDto> GetAttemptAsync(string mssv, long attemptId);
    Task SaveAnswerAsync(string mssv, long attemptId, int position, string choice);
    Task<SubmitResultDto> SubmitAsync(string mssv, long attemptId, bool confirm);
    Task<AttemptResultDto> ResultAsync(string mssv, long attemptId);
    Task<ReviewDto> ReviewAsync(string mssv, long attemptId);
    Task<List<AttemptHistoryItemDto>> HistoryAsync(string mssv);
}

/// <summary>Chỉ gọi stored procedure/view của CSDL. Không trả đáp án đúng và gợi ý khi đang thi (DocBai không có).</summary>
public class StudentExamService : IStudentExamService, ITransientDependency
{
    private readonly ToeicDb _db;

    public StudentExamService(ToeicDb db)
    {
        _db = db;
    }

    private static DateTime Utc(object o) => DateTime.SpecifyKind((DateTime)o, DateTimeKind.Utc);
    private static string Str(object o) => o is DBNull or null ? null : (string)o;
    private static string Label(object o) => o is DBNull or null ? null : ((string)o).Trim();

    private Task Sweep() => _db.RunAsync(async con =>
    {
        using var cmd = ToeicDb.Proc(con, "dbo.ThuBaiHetGio");
        await cmd.ExecuteNonQueryAsync();
    });

    public async Task<List<OpenExamDto>> OpenExamsAsync(string mssv)
    {
        return await _db.RunAsync(async con =>
        {
            using var cmd = con.CreateCommand();
            // Chỉ đọc: đề đang mở (view có sẵn) kèm lượt làm dở của chính sinh viên (nếu có).
            cmd.CommandText = @"SELECT e.DeID,e.TenDe,e.SoPhut,e.SoCau,
  (SELECT TOP 1 l.LuotID FROM dbo.LuotThi l
    WHERE l.MSSV=@MSSV AND l.DeID=e.DeID AND l.NopLuc IS NULL AND l.HanNop>SYSUTCDATETIME()) AS DangLam
  FROM dbo.v_DeDangMo e ORDER BY e.DeID DESC";
            cmd.Parameters.AddWithValue("@MSSV", mssv);
            var list = new List<OpenExamDto>();
            using var r = await cmd.ExecuteReaderAsync();
            while (await r.ReadAsync())
                list.Add(new OpenExamDto
                {
                    ExamId = (int)r["DeID"], Title = (string)r["TenDe"],
                    Minutes = Convert.ToInt32(r["SoPhut"]), QuestionCount = Convert.ToInt32(r["SoCau"]),
                    InProgressAttemptId = r["DangLam"] is DBNull ? null : (long)r["DangLam"],
                });
            return list;
        });
    }

    public async Task<StartAttemptDto> StartAsync(string mssv, int examId)
    {
        await Sweep();
        return await _db.RunAsync(async con =>
        {
            using var cmd = ToeicDb.Proc(con, "dbo.BatDau");
            cmd.Parameters.AddWithValue("@MSSV", mssv);
            cmd.Parameters.AddWithValue("@DeID", examId);
            var p = new SqlParameter("@LuotID", SqlDbType.BigInt) { Direction = ParameterDirection.Output };
            cmd.Parameters.Add(p);
            await cmd.ExecuteNonQueryAsync();
            return new StartAttemptDto { AttemptId = (long)p.Value };
        });
    }

    public Task<AttemptDto> GetAttemptAsync(string mssv, long attemptId) => _db.RunAsync(async con =>
    {
        using var cmd = ToeicDb.Proc(con, "dbo.DocBai");
        cmd.Parameters.AddWithValue("@MSSV", mssv);
        cmd.Parameters.AddWithValue("@LuotID", attemptId);
        var dto = new AttemptDto { AttemptId = attemptId };
        using var r = await cmd.ExecuteReaderAsync();

        if (await r.ReadAsync())
        {
            dto.Title = (string)r["TenDe"];
            dto.Intro = (string)r["HuongDan"];
            dto.Ending = (string)r["LoiKet"];
            dto.ServerTime = Utc(r["GioMayChu"]);
            dto.Deadline = Utc(r["HanNop"]);
            dto.RemainingMs = Convert.ToInt64(r["ConLaiMs"]);
            dto.Unanswered = Convert.ToInt32(r["ChuaLam"]);
        }
        await r.NextResultAsync();
        while (await r.ReadAsync())
            dto.Parts.Add(new PartDto { Part = Convert.ToInt32(r["PartNo"]), Directions = (string)r["ChiDan"] });
        await r.NextResultAsync();
        while (await r.ReadAsync())
            dto.Groups.Add(new GroupDto
            {
                Part = Convert.ToInt32(r["PartNo"]), GroupId = Convert.ToInt32(r["NhomID"]),
                LastQuestion = Convert.ToInt32(r["DenCau"]), Label = (string)r["ChiDan"],
            });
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
        await r.NextResultAsync();
        while (await r.ReadAsync())
            dto.Questions.Add(new AttemptQuestionDto
            {
                Position = Convert.ToInt32(r["ViTriCau"]), Part = Convert.ToInt32(r["PartNo"]),
                GroupId = r["NhomID"] is DBNull ? null : Convert.ToInt32(r["NhomID"]),
                Stem = Str(r["NoiDung"]), Selected = Label(r["DaChon"]),
            });
        await r.NextResultAsync();
        var byPos = dto.Questions.ToDictionary(q => q.Position);
        while (await r.ReadAsync())
            byPos[Convert.ToInt32(r["ViTriCau"])].Options.Add(
                new AttemptOptionDto { Label = ((string)r["HienThi"]).Trim(), Body = (string)r["NoiDung"] });
        return dto;
    });

    public Task SaveAnswerAsync(string mssv, long attemptId, int position, string choice) => _db.RunAsync(async con =>
    {
        using var cmd = ToeicDb.Proc(con, "dbo.LuuChon");
        cmd.Parameters.AddWithValue("@MSSV", mssv);
        cmd.Parameters.AddWithValue("@LuotID", attemptId);
        cmd.Parameters.AddWithValue("@ViTriCau", (short)position);
        // null = hủy chọn; SQL tự kiểm tra hạn nộp và chỉ nhận A/B/C/D.
        cmd.Parameters.Add(new SqlParameter("@HienThi", SqlDbType.VarChar, 20)
        {
            Value = string.IsNullOrEmpty(choice) ? DBNull.Value : choice,
        });
        await cmd.ExecuteNonQueryAsync();
    });

    private static AttemptResultDto ReadResult(SqlDataReader r) => new()
    {
        AttemptId = (long)r["LuotID"],
        ExamId = (int)r["DeID"],
        StartedAt = Utc(r["BatDau"]),
        SubmittedAt = Utc(r["NopThucTe"]),
        Reason = (string)r["LyDo"],
        Correct = Convert.ToInt32(r["SoDung"]),
        Wrong = Convert.ToInt32(r["SoSai"]),
        Skipped = Convert.ToInt32(r["BoQua"]),
        Score100 = Convert.ToInt32(r["Diem100"]),
    };

    public Task<SubmitResultDto> SubmitAsync(string mssv, long attemptId, bool confirm) => _db.RunAsync(async con =>
    {
        using var cmd = ToeicDb.Proc(con, "dbo.NopBai");
        cmd.Parameters.AddWithValue("@MSSV", mssv);
        cmd.Parameters.AddWithValue("@LuotID", attemptId);
        cmd.Parameters.AddWithValue("@XacNhan", confirm);
        using var r = await cmd.ExecuteReaderAsync();
        var res = new SubmitResultDto();
        if (!await r.ReadAsync()) return res;
        var isCheck = Enumerable.Range(0, r.FieldCount).Any(i => r.GetName(i) == "CanXacNhan");
        if (isCheck)
        {
            res.NeedConfirm = true;
            res.Unanswered = Convert.ToInt32(r["ChuaLam"]);
        }
        else
        {
            res.Submitted = true;
            res.Result = ReadResult(r);
        }
        return res;
    });

    public Task<AttemptResultDto> ResultAsync(string mssv, long attemptId) => _db.RunAsync(async con =>
    {
        using var cmd = ToeicDb.Proc(con, "dbo.KetQua");
        cmd.Parameters.AddWithValue("@MSSV", mssv);
        cmd.Parameters.AddWithValue("@LuotID", attemptId);
        using var r = await cmd.ExecuteReaderAsync();
        if (!await r.ReadAsync())
            throw ToeicBusinessException.Conflict("Lượt thi chưa kết thúc hoặc không thuộc sinh viên.");
        return ReadResult(r);
    });

    public Task<ReviewDto> ReviewAsync(string mssv, long attemptId) => _db.RunAsync(async con =>
    {
        using var cmd = ToeicDb.Proc(con, "dbo.XemLai");
        cmd.Parameters.AddWithValue("@MSSV", mssv);
        cmd.Parameters.AddWithValue("@LuotID", attemptId);
        var dto = new ReviewDto { AttemptId = attemptId };
        using var r = await cmd.ExecuteReaderAsync();
        while (await r.ReadAsync())
            dto.Groups.Add(new GroupDto
            {
                Part = Convert.ToInt32(r["PartNo"]), GroupId = Convert.ToInt32(r["NhomID"]),
                LastQuestion = Convert.ToInt32(r["DenCau"]), Label = (string)r["ChiDan"],
            });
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
        await r.NextResultAsync();
        while (await r.ReadAsync())
            dto.Questions.Add(new ReviewQuestionDto
            {
                Position = Convert.ToInt32(r["ViTriCau"]), Part = Convert.ToInt32(r["PartNo"]),
                GroupId = r["NhomID"] is DBNull ? null : Convert.ToInt32(r["NhomID"]),
                Stem = Str(r["NoiDung"]), Hint = Str(r["GoiY"]), Selected = Label(r["DaChon"]),
                CorrectLabel = Label(r["DapAnDung"]), Outcome = (string)r["KetQua"],
            });
        await r.NextResultAsync();
        var byPos = dto.Questions.ToDictionary(q => q.Position);
        while (await r.ReadAsync())
            byPos[Convert.ToInt32(r["ViTriCau"])].Options.Add(
                new AttemptOptionDto { Label = ((string)r["HienThi"]).Trim(), Body = (string)r["NoiDung"] });
        return dto;
    });

    public async Task<List<AttemptHistoryItemDto>> HistoryAsync(string mssv)
    {
        await Sweep();
        return await _db.RunAsync(async con =>
        {
            using var cmd = ToeicDb.Proc(con, "dbo.LichSu");
            cmd.Parameters.AddWithValue("@MSSV", mssv);
            var list = new List<AttemptHistoryItemDto>();
            using var r = await cmd.ExecuteReaderAsync();
            while (await r.ReadAsync())
                list.Add(new AttemptHistoryItemDto
                {
                    AttemptId = (long)r["LuotID"], Title = (string)r["TenDe"],
                    StartedAt = Utc(r["BatDau"]), SubmittedAt = Utc(r["NopThucTe"]),
                    Reason = (string)r["LyDo"], Correct = Convert.ToInt32(r["SoDung"]),
                    Wrong = Convert.ToInt32(r["SoSai"]), Skipped = Convert.ToInt32(r["BoQua"]),
                    Score100 = Convert.ToInt32(r["Diem100"]),
                });
            return list;
        });
    }
}
