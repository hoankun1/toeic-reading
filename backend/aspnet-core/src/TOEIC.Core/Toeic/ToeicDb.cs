using System;
using System.Threading.Tasks;
using Abp.Data;using Abp.Domain.Uow;
using Abp.Dependency;
using Abp.MultiTenancy;
using Abp.UI;
using Microsoft.Data.SqlClient;

namespace TOEIC.Toeic;

/// <summary>Gọi stored procedure của 01_schema.sql bằng ADO.NET (không đưa bảng vào DbContext).</summary>
public class ToeicDb : ITransientDependency
{
    private readonly IConnectionStringResolver _resolver;

    public ToeicDb(IConnectionStringResolver resolver)
    {
        _resolver = resolver;
    }

    public string ConnectionString =>
        _resolver.GetNameOrConnectionString(new ConnectionStringResolveArgs(MultiTenancySides.Host));

    /// <summary>Mở kết nối, chạy hành động; lỗi nghiệp vụ SQL đổi thành ToeicBusinessException tiếng Việt (400/404/409).</summary>
    public async Task<T> RunAsync<T>(Func<SqlConnection, Task<T>> action)
    {
        try
        {
            await using var con = new SqlConnection(ConnectionString);
            await con.OpenAsync();
            return await action(con);
        }
        catch (SqlException ex) when (ToeicSqlErrors.IsBusiness(ex))
        {
            var number = ToeicSqlErrors.NumberOf(ex);
            throw new ToeicBusinessException(ToeicSqlErrors.Translate(ex), ToeicSqlErrors.StatusOf(number), number);
        }
    }

    public Task RunAsync(Func<SqlConnection, Task> action) =>
        RunAsync<object>(async c => { await action(c); return null; });

    public static SqlCommand Proc(SqlConnection con, string name)
    {
        var cmd = con.CreateCommand();
        cmd.CommandText = name;
        cmd.CommandType = System.Data.CommandType.StoredProcedure;
        return cmd;
    }
}
