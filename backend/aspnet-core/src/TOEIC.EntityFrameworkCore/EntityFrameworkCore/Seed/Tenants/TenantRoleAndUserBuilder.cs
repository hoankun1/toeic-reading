using Abp.Authorization;
using Abp.Authorization.Roles;
using Abp.Authorization.Users;
using Abp.MultiTenancy;
using TOEIC.Authorization;
using TOEIC.Authorization.Roles;
using TOEIC.Authorization.Users;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using System.Linq;

namespace TOEIC.EntityFrameworkCore.Seed.Tenants;

public class TenantRoleAndUserBuilder
{
    private readonly TOEICDbContext _context;
    private readonly int _tenantId;

    public TenantRoleAndUserBuilder(TOEICDbContext context, int tenantId)
    {
        _context = context;
        _tenantId = tenantId;
    }

    public void Create()
    {
        CreateRolesAndUsers();
    }

    private void CreateAppRoles()
    {
        foreach (var (name, display) in new[] { (AppRoleNames.Lecturer, "Giảng viên"), (AppRoleNames.Student, "Sinh viên") })
        {
            if (!_context.Roles.IgnoreQueryFilters().Any(r => r.TenantId == _tenantId && r.Name == name))
            {
                _context.Roles.Add(new Role(_tenantId, name, display) { IsStatic = false });
                _context.SaveChanges();
            }
        }
    }

    /// <summary>Giảng viên đầu tiên: LECTURER_USER / LECTURER_PASSWORD từ biến môi trường; gọi dbo.TaoGiangVien với cùng bản băm.</summary>
    private void CreateFirstLecturer()
    {
        var userName = System.Environment.GetEnvironmentVariable("LECTURER_USER");
        var password = System.Environment.GetEnvironmentVariable("LECTURER_PASSWORD");
        if (string.IsNullOrWhiteSpace(userName) || string.IsNullOrEmpty(password)) return;

        var role = _context.Roles.IgnoreQueryFilters().First(r => r.TenantId == _tenantId && r.Name == AppRoleNames.Lecturer);
        var user = _context.Users.IgnoreQueryFilters().FirstOrDefault(u => u.TenantId == _tenantId && u.UserName == userName);
        if (user == null)
        {
            user = new User
            {
                TenantId = _tenantId, UserName = userName, Name = userName, Surname = "Giảng viên",
                EmailAddress = userName.ToLowerInvariant() + "@toeic.local", IsEmailConfirmed = true, IsActive = true,
            };
            user.Password = new PasswordHasher<User>(new OptionsWrapper<PasswordHasherOptions>(new PasswordHasherOptions()))
                .HashPassword(user, password);
            user.SetNormalizedNames();
            _context.Users.Add(user);
            _context.SaveChanges();
            _context.UserRoles.Add(new UserRole(_tenantId, user.Id, role.Id));
            _context.SaveChanges();
        }

        using var con = new Microsoft.Data.SqlClient.SqlConnection(_context.Database.GetDbConnection().ConnectionString);
        con.Open();
        using (var chk = con.CreateCommand())
        {
            chk.CommandText = "dbo.LayTaiKhoanGV";
            chk.CommandType = System.Data.CommandType.StoredProcedure;
            chk.Parameters.AddWithValue("@MaGV", userName);
            using var rd = chk.ExecuteReader();
            if (rd.Read()) return; // đã có bên CSDL đề thi
        }
        using var cmd = con.CreateCommand();
        cmd.CommandText = "dbo.TaoGiangVien";
        cmd.CommandType = System.Data.CommandType.StoredProcedure;
        cmd.Parameters.AddWithValue("@MaGV", userName);
        cmd.Parameters.AddWithValue("@HoTen", userName);
        cmd.Parameters.AddWithValue("@MatKhauHash", user.Password);
        cmd.ExecuteNonQuery();
    }

    private void CreateRolesAndUsers()
    {
        CreateAppRoles();
        CreateFirstLecturer();

        // Admin role

        var adminRole = _context.Roles.IgnoreQueryFilters().FirstOrDefault(r => r.TenantId == _tenantId && r.Name == StaticRoleNames.Tenants.Admin);
        if (adminRole == null)
        {
            adminRole = _context.Roles.Add(new Role(_tenantId, StaticRoleNames.Tenants.Admin, StaticRoleNames.Tenants.Admin) { IsStatic = true }).Entity;
            _context.SaveChanges();
        }

        // Grant all permissions to admin role

        var grantedPermissions = _context.Permissions.IgnoreQueryFilters()
            .OfType<RolePermissionSetting>()
            .Where(p => p.TenantId == _tenantId && p.RoleId == adminRole.Id)
            .Select(p => p.Name)
            .ToList();

        var permissions = PermissionFinder
            .GetAllPermissions(new TOEICAuthorizationProvider())
            .Where(p => p.MultiTenancySides.HasFlag(MultiTenancySides.Tenant) &&
                        !grantedPermissions.Contains(p.Name))
            .ToList();

        if (permissions.Any())
        {
            _context.Permissions.AddRange(
                permissions.Select(permission => new RolePermissionSetting
                {
                    TenantId = _tenantId,
                    Name = permission.Name,
                    IsGranted = true,
                    RoleId = adminRole.Id
                })
            );
            _context.SaveChanges();
        }

        // Admin user

        var adminUser = _context.Users.IgnoreQueryFilters().FirstOrDefault(u => u.TenantId == _tenantId && u.UserName == AbpUserBase.AdminUserName);
        var adminPassword = System.Environment.GetEnvironmentVariable("TOEIC_ADMIN_PASSWORD");
        if (adminUser == null && !string.IsNullOrWhiteSpace(adminPassword))
        {
            adminUser = User.CreateTenantAdminUser(_tenantId, "admin@defaulttenant.com");
            adminUser.Password = new PasswordHasher<User>(new OptionsWrapper<PasswordHasherOptions>(new PasswordHasherOptions())).HashPassword(adminUser, adminPassword);
            adminUser.IsEmailConfirmed = true;
            adminUser.IsActive = true;

            _context.Users.Add(adminUser);
            _context.SaveChanges();

            // Assign Admin role to admin user
            _context.UserRoles.Add(new UserRole(_tenantId, adminUser.Id, adminRole.Id));
            _context.SaveChanges();
        }
    }
}
