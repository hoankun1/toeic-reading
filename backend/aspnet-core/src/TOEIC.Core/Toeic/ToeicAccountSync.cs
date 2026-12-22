using System.Threading.Tasks;
using Abp.Dependency;
using TOEIC.Authorization.Roles;

namespace TOEIC.Toeic;

/// <summary>
/// Đồng bộ tài khoản ABP sang GiangVien/SinhVien của 01_schema.sql (chỉ phục vụ khóa ngoại).
/// Dùng đúng bản băm mật khẩu của ABP; mã = UserName.
/// </summary>
public class ToeicAccountSync : ITransientDependency
{
    private readonly ToeicDb _db;

    public ToeicAccountSync(ToeicDb db)
    {
        _db = db;
    }

    public static bool IsToeicRole(string role) => role == AppRoleNames.Lecturer || role == AppRoleNames.Student;

    public Task SyncAsync(string role, string userName, string fullName, string passwordHash)
    {
        var proc = role == AppRoleNames.Lecturer ? "dbo.TaoGiangVien" : "dbo.TaoSinhVien";
        var pCode = role == AppRoleNames.Lecturer ? "@MaGV" : "@MSSV";
        return _db.RunAsync(async con =>
        {
            using var cmd = ToeicDb.Proc(con, proc);
            cmd.Parameters.AddWithValue(pCode, userName);
            cmd.Parameters.AddWithValue("@HoTen", string.IsNullOrWhiteSpace(fullName) ? userName : fullName);
            cmd.Parameters.AddWithValue("@MatKhauHash", passwordHash);
            await cmd.ExecuteNonQueryAsync();
        });
    }
}
