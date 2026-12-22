using System;
using System.Linq;
using System.Threading.Tasks;
using System.Transactions;
using Abp.Authorization.Users;
using Abp.Dependency;
using Abp.Domain.Uow;using Abp.EntityFrameworkCore.Uow;
using Abp.MultiTenancy;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using TOEIC.Authorization.Roles;
using TOEIC.Authorization.Users;
using TOEIC.Toeic;

namespace TOEIC.EntityFrameworkCore.Seed;

/// <summary>
/// Tạo tài khoản giảng viên/sinh viên bằng dòng lệnh (mật khẩu truyền qua biến môi trường, không nằm trong mã nguồn):
/// tạo user ABP với role tương ứng rồi gọi dbo.TaoGiangVien/TaoSinhVien với cùng bản băm mật khẩu.
/// </summary>
public static class AccountCreator
{
    public static async Task CreateAsync(IIocResolver iocResolver, string role, string userName, string fullName, string password)
    {
        if (role != AppRoleNames.Lecturer && role != AppRoleNames.Student)
            throw new ArgumentException("Role phải là Lecturer hoặc Student.");
        if (string.IsNullOrWhiteSpace(userName) || userName.Length > 32)
            throw new ArgumentException("UserName (mã giảng viên/MSSV) bắt buộc, tối đa 32 ký tự.");
        if (string.IsNullOrWhiteSpace(fullName))
            throw new ArgumentException("Họ tên bắt buộc.");
        if (string.IsNullOrEmpty(password) || password.Length < 6)
            throw new ArgumentException("Mật khẩu tối thiểu 6 ký tự.");

        var parts = fullName.Trim().Split(' ', 2, StringSplitOptions.RemoveEmptyEntries);
        var surname = parts[0];
        var name = parts.Length > 1 ? parts[1] : parts[0];

        string hash = null;
        long userId = 0;

        using (var uowManager = iocResolver.ResolveAsDisposable<IUnitOfWorkManager>())
        using (var uow = uowManager.Object.Begin(TransactionScopeOption.Suppress))
        {
            var ctx = uowManager.Object.Current.GetDbContext<TOEICDbContext>(MultiTenancySides.Host);
            ctx.SuppressAutoSetTenantId = true;
            var tenantId = MultiTenancyConsts.DefaultTenantId;

            var roleEntity = ctx.Roles.IgnoreQueryFilters().FirstOrDefault(r => r.TenantId == tenantId && r.Name == role)
                ?? throw new InvalidOperationException($"Chưa có role {role}. Hãy chạy Migrator (migrate) trước.");
            if (ctx.Users.IgnoreQueryFilters().Any(u => u.TenantId == tenantId && u.UserName == userName))
                throw new InvalidOperationException($"Tài khoản \"{userName}\" đã tồn tại.");

            var user = new User
            {
                TenantId = tenantId, UserName = userName, Name = name, Surname = surname,
                EmailAddress = $"{userName.ToLowerInvariant()}@toeic.local",
                IsEmailConfirmed = true, IsActive = true,
            };
            user.Password = hash = new PasswordHasher<User>(new OptionsWrapper<PasswordHasherOptions>(new PasswordHasherOptions()))
                .HashPassword(user, password);
            user.SetNormalizedNames();
            ctx.Users.Add(user);
            ctx.SaveChanges();
            ctx.UserRoles.Add(new UserRole(tenantId, user.Id, roleEntity.Id));
            ctx.SaveChanges();
            userId = user.Id;
            uow.Complete();
        }

        try
        {
            using var sync = iocResolver.ResolveAsDisposable<ToeicAccountSync>();
            await sync.Object.SyncAsync(role, userName, fullName.Trim(), hash);
        }
        catch
        {
            // Hoàn tác tài khoản ABP để không để lại bản ghi lệch với CSDL đề thi.
            using var uowManager = iocResolver.ResolveAsDisposable<IUnitOfWorkManager>();
            using var uow = uowManager.Object.Begin(TransactionScopeOption.Suppress);
            var ctx = uowManager.Object.Current.GetDbContext<TOEICDbContext>(MultiTenancySides.Host);
            ctx.UserRoles.RemoveRange(ctx.UserRoles.IgnoreQueryFilters().Where(x => x.UserId == userId));
            ctx.Users.RemoveRange(ctx.Users.IgnoreQueryFilters().Where(x => x.Id == userId));
            ctx.SaveChanges();
            uow.Complete();
            throw;
        }
    }
}
