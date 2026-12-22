using Abp;
using Abp.Authorization;
using Abp.Dependency;
using Abp.UI;
using System;

namespace TOEIC.Authorization;

public class AbpLoginResultTypeHelper : AbpServiceBase, ITransientDependency
{
    public AbpLoginResultTypeHelper()
    {
        LocalizationSourceName = TOEICConsts.LocalizationSourceName;
    }

    public Exception CreateExceptionForFailedLoginAttempt(AbpLoginResultType result, string usernameOrEmailAddress, string tenancyName)
    {
        switch (result)
        {
            case AbpLoginResultType.Success:
                return new Exception("Don't call this method with a success result!");
            case AbpLoginResultType.InvalidUserNameOrEmailAddress:
            case AbpLoginResultType.InvalidPassword:
                return new UserFriendlyException("Sai tên đăng nhập hoặc mật khẩu.");
            case AbpLoginResultType.InvalidTenancyName:
                return new UserFriendlyException(L("LoginFailed"), L("ThereIsNoTenantDefinedWithName{0}", tenancyName));
            case AbpLoginResultType.TenantIsNotActive:
                return new UserFriendlyException(L("LoginFailed"), L("TenantIsNotActive", tenancyName));
            case AbpLoginResultType.UserIsNotActive:
                return new UserFriendlyException("Tài khoản chưa được kích hoạt hoặc đã bị vô hiệu hóa.");
            case AbpLoginResultType.UserEmailIsNotConfirmed:
                return new UserFriendlyException("Email của tài khoản chưa được xác nhận.");
            case AbpLoginResultType.LockedOut:
                return new UserFriendlyException("Tài khoản tạm thời bị khóa do đăng nhập sai nhiều lần. Vui lòng thử lại sau.");
            default: // Can not fall to default actually. But other result types can be added in the future and we may forget to handle it
                Logger.Warn("Unhandled login fail reason: " + result);
                return new UserFriendlyException("Đăng nhập thất bại.");
        }
    }

    public string CreateLocalizedMessageForFailedLoginAttempt(AbpLoginResultType result, string usernameOrEmailAddress, string tenancyName)
    {
        switch (result)
        {
            case AbpLoginResultType.Success:
                throw new Exception("Don't call this method with a success result!");
            case AbpLoginResultType.InvalidUserNameOrEmailAddress:
            case AbpLoginResultType.InvalidPassword:
                return L("InvalidUserNameOrPassword");
            case AbpLoginResultType.InvalidTenancyName:
                return L("ThereIsNoTenantDefinedWithName{0}", tenancyName);
            case AbpLoginResultType.TenantIsNotActive:
                return L("TenantIsNotActive", tenancyName);
            case AbpLoginResultType.UserIsNotActive:
                return L("UserIsNotActiveAndCanNotLogin", usernameOrEmailAddress);
            case AbpLoginResultType.UserEmailIsNotConfirmed:
                return L("UserEmailIsNotConfirmedAndCanNotLogin");
            default: // Can not fall to default actually. But other result types can be added in the future and we may forget to handle it
                Logger.Warn("Unhandled login fail reason: " + result);
                return L("LoginFailed");
        }
    }
}
