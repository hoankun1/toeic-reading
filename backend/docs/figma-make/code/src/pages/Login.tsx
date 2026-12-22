import { useApp } from '../store'
import { Art, Brand, Button, Icon, field, panel } from '../ui'

export default function Login() {
  const a = useApp()
  return <main data-frame="GV/Login" className="grid min-h-screen place-items-center p-4 sm:p-8"><div className={`${panel} grid w-full max-w-[1056px] overflow-hidden md:grid-cols-2`}>
    <section className="relative hidden min-h-[560px] flex-col justify-between overflow-hidden bg-gradient-to-br from-[#1638ae] via-brand to-[#2652d6] p-10 text-white md:flex"><div className="relative z-10 flex items-center gap-3 text-lg font-bold"><span className="grid size-10 place-items-center rounded-lg bg-white/15"><Icon name="logo" /></span> TOEIC Admin.</div><Art login /><div><p className="text-[30px] font-extrabold leading-tight tracking-tight">Quản lý đề thi TOEIC Reading</p><p className="mt-3 text-white">Soạn đề, xuất bản và theo dõi kết quả thi trong cùng một không gian làm việc.</p></div></section>
    <section className="self-center p-6 sm:p-12"><div className="mb-8 md:hidden"><Brand /></div><h1 className="text-3xl font-bold tracking-tight">Đăng nhập</h1><p className="mt-2 text-muted">Chào mừng giảng viên đến với TOEIC Admin.</p>
      <form className="mt-8 grid gap-5" onSubmit={(e) => { e.preventDefault(); a.go('dashboard'); a.notify('Đăng nhập thành công. Chào thầy Hoàn!') }}>
        <label className="grid gap-2 font-semibold">Email<input type="email" required autoComplete="username" placeholder="giangvien@example.edu.vn" className={field} /></label>
        <label className="grid gap-2 font-semibold">Mật khẩu<input type="password" required autoComplete="current-password" placeholder="Nhập mật khẩu" className={field} /></label>
        <Button type="submit">Đăng nhập <Icon name="arrow" size={17} /></Button>
        <p className="text-muted">Chế độ dùng thử: nhập email hợp lệ và mật khẩu bất kỳ.</p>
      </form></section></div></main>
}
