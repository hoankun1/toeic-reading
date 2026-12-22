using Abp;
using Abp.Castle.Logging.Log4Net;
using Abp.Collections.Extensions;
using Abp.Dependency;
using Castle.Facilities.Logging;
using System;

namespace TOEIC.Migrator;

public class Program
{
    private static bool _quietMode;

    public static void Main(string[] args)
    {
        if (args.Length > 0 && args[0] == "create-user")
        {
            Environment.Exit(CreateUser(args));
            return;
        }

        ParseArgs(args);

        using (var bootstrapper = AbpBootstrapper.Create<TOEICMigratorModule>())
        {
            bootstrapper.IocManager.IocContainer
                .AddFacility<LoggingFacility>(
                    f => f.UseAbpLog4Net().WithConfig("log4net.config")
                );

            bootstrapper.Initialize();

            using (var migrateExecuter = bootstrapper.IocManager.ResolveAsDisposable<MultiTenantMigrateExecuter>())
            {
                var migrationSucceeded = migrateExecuter.Object.Run(_quietMode);

                if (_quietMode)
                {
                    // exit clean (with exit code 0) if migration is a success, otherwise exit with code 1
                    var exitCode = Convert.ToInt32(!migrationSucceeded);
                    Environment.Exit(exitCode);
                }
                else
                {
                    Console.WriteLine("Press ENTER to exit...");
                    Console.ReadLine();
                }
            }
        }
    }

    /// <summary>
    /// dotnet run --project TOEIC.Migrator -- create-user --role Lecturer|Student --username MA --name "Họ tên"
    /// Mật khẩu đọc từ biến môi trường TOEIC_USER_PASSWORD (hoặc nhập khi được hỏi).
    /// </summary>
    private static int CreateUser(string[] args)
    {
        string Arg(string key)
        {
            var i = Array.IndexOf(args, key);
            return i >= 0 && i + 1 < args.Length ? args[i + 1] : null;
        }

        var role = Arg("--role");
        var userName = Arg("--username");
        var fullName = Arg("--name");
        var password = Environment.GetEnvironmentVariable("TOEIC_USER_PASSWORD");
        if (string.IsNullOrEmpty(password) && !Console.IsInputRedirected)
        {
            Console.Write("Mật khẩu: ");
            password = Console.ReadLine();
        }

        if (role == null || userName == null || fullName == null)
        {
            Console.Error.WriteLine("Cách dùng: create-user --role Lecturer|Student --username <mã> --name \"<họ tên>\"  (mật khẩu: biến môi trường TOEIC_USER_PASSWORD)");
            return 2;
        }

        using (var bootstrapper = AbpBootstrapper.Create<TOEICMigratorModule>())
        {
            bootstrapper.IocManager.IocContainer
                .AddFacility<LoggingFacility>(f => f.UseAbpLog4Net().WithConfig("log4net.config"));
            bootstrapper.Initialize();
            try
            {
                TOEIC.EntityFrameworkCore.Seed.AccountCreator
                    .CreateAsync(bootstrapper.IocManager, role, userName, fullName, password).GetAwaiter().GetResult();
                Console.WriteLine($"Đã tạo tài khoản {role}: {userName}");
                return 0;
            }
            catch (Exception ex)
            {
                Console.Error.WriteLine("Lỗi: " + (ex is Abp.UI.UserFriendlyException || ex is ArgumentException || ex is InvalidOperationException ? ex.Message : ex.ToString()));
                return 1;
            }
        }
    }

    private static void ParseArgs(string[] args)
    {
        if (args.IsNullOrEmpty())
        {
            return;
        }

        foreach (var arg in args)
        {
            switch (arg)
            {
                case "-q":
                    _quietMode = true;
                    break;
            }
        }
    }
}
