import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useAuth } from '../auth'
import { Art, Brand, Button, Icon, field, iconButton, panel } from '../ui'

export default function Login() {
  const { session, login, expired } = useAuth()
  const loc = useLocation()
  const from = (loc.state as { from?: string } | null)?.from ?? '/'
  const [userName, setUserName] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { document.title = 'Đăng nhập · TOEIC Admin' }, [])
  if (session) return <Navigate to={from.startsWith('/login') ? '/' : from} replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setError('')
    if (!userName.trim() || !password) { setError('Vui lòng nhập tên đăng nhập và mật khẩu.'); return }
    setBusy(true)
    try {
      await login(userName, password)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập thất bại.')
      setPassword('')
    } finally {
      setBusy(false)
    }
  }

  return <main className="grid min-h-screen place-items-center p-4 sm:p-8"><div className={`${panel} grid w-full max-w-[1056px] overflow-hidden md:grid-cols-2`}>
    <section className="relative hidden min-h-[560px] flex-col justify-between overflow-hidden bg-gradient-to-br from-[#1638ae] via-brand to-[#2652d6] p-10 text-white md:flex"><div className="relative z-10 flex items-center gap-3 text-lg font-bold"><span className="grid size-10 place-items-center rounded-lg bg-white/15"><Icon name="logo" /></span> TOEIC Admin.</div><Art login /><div><p className="text-[30px] font-extrabold leading-tight tracking-tight">Quản lý đề thi TOEIC Reading</p><p className="mt-3 text-white">Soạn đề, xuất bản và theo dõi kết quả thi trong cùng một không gian làm việc.</p></div></section>
    <section className="self-center p-6 sm:p-12"><div className="mb-8 md:hidden"><Brand /></div><h1 className="text-3xl font-bold tracking-tight">Đăng nhập</h1><p className="mt-2 text-muted">Chào mừng giảng viên đến với TOEIC Admin.</p>
      {expired && !error && <p role="status" className="mt-6 flex items-start gap-2 rounded-lg border border-[#e6c27a] bg-[#fff6e0] p-3 font-medium text-[#6b3f04]"><Icon name="clock" size={18} />Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.</p>}
      {error && <p role="alert" className="mt-6 flex items-start gap-2 rounded-lg border border-[#e7b3b6] bg-[#fdecec] p-3 font-semibold text-[#8f1d23]"><Icon name="alert" size={18} />{error}</p>}
      <form className="mt-8 grid gap-5" onSubmit={submit} noValidate>
        <label className="grid gap-2 font-semibold">Tên đăng nhập<input name="username" autoComplete="username" placeholder="Mã giảng viên hoặc email" value={userName} onChange={(e) => setUserName(e.target.value)} className={field} disabled={busy} /></label>
        <label className="grid gap-2 font-semibold">Mật khẩu
          <span className="relative block"><input name="password" type={show ? 'text' : 'password'} autoComplete="current-password" placeholder="Nhập mật khẩu" value={password} onChange={(e) => setPassword(e.target.value)} className={`${field} pr-12`} disabled={busy} /><button type="button" onClick={() => setShow(!show)} className={`${iconButton} absolute right-0 top-0`} aria-label={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} aria-pressed={show}><Icon name={show ? 'eyeOff' : 'eye'} size={18} /></button></span>
        </label>
        <Button type="submit" busy={busy}>{busy ? 'Đang đăng nhập…' : <>Đăng nhập <Icon name="arrow" size={17} /></>}</Button>
        <p className="text-sm text-muted">Tài khoản giảng viên do quản trị tạo bằng lệnh <code className="rounded bg-canvas px-1">create-user</code> của TOEIC.Migrator.</p>
      </form></section></div></main>
}
