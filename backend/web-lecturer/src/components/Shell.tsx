// Khung trang sau đăng nhập: thanh bên 244px + thanh trên 72px (bố cục App.tsx của Figma Make).
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth'
import { Brand, Icon, iconButton, panel, type IconName } from '../ui'

const nav: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Tổng quan', icon: 'home' },
  { to: '/exams', label: 'Đề thi', icon: 'file' },
  { to: '/upload', label: 'Tải đề lên', icon: 'upload' },
  { to: '/stats', label: 'Thống kê', icon: 'chart' },
]
export function pageLabel(path: string) {
  if (path === '/') return 'Tổng quan'
  if (path.startsWith('/upload')) return 'Tải đề lên'
  if (path.startsWith('/stats')) return 'Thống kê'
  if (/^\/exams\/\d+\/edit/.test(path)) return 'Chỉnh sửa đề thi'
  if (/^\/exams\/\d+\/session/.test(path)) return 'Ca thi'
  if (/^\/exams\/\d+/.test(path)) return 'Xem trước đề thi'
  if (path.startsWith('/exams')) return 'Đề thi'
  return 'Không tìm thấy trang'
}
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(-2).map((w) => w[0]).join('').toUpperCase() || 'GV'

export default function Shell() {
  const { session, displayName, logout } = useAuth()
  const loc = useLocation()
  const navigate = useNavigate()
  const [mobile, setMobile] = useState(false)
  const [profile, setProfile] = useState(false)
  const [q, setQ] = useState('')
  const search = useRef<HTMLInputElement>(null)
  const label = pageLabel(loc.pathname)

  useEffect(() => { setMobile(false); setProfile(false); window.scrollTo(0, 0) }, [loc.pathname])
  useEffect(() => { document.title = `${label} · TOEIC Admin` }, [label])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); search.current?.focus() } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (!session) return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />

  const submit = (e: FormEvent) => { e.preventDefault(); navigate(q.trim() ? `/exams?q=${encodeURIComponent(q.trim())}` : '/exams') }
  const isActive = (to: string) => (to === '/' ? loc.pathname === '/' : loc.pathname.startsWith(to))

  return <div className="min-h-screen lg:grid lg:grid-cols-[244px_minmax(0,1fr)]">
    {mobile && <button aria-label="Đóng thanh điều hướng" className="fixed inset-0 z-30 bg-ink/40 lg:hidden" onClick={() => setMobile(false)} />}
    <aside className={`${mobile ? 'flex' : 'hidden'} fixed inset-y-0 left-0 z-40 w-[244px] flex-col border-r border-line bg-white lg:sticky lg:top-0 lg:flex lg:h-dvh`}>
      <div className="px-6 py-6"><Brand /></div><div className="mx-5 border-t border-line" />
      <nav aria-label="Điều hướng chính" className="px-4 pt-6"><p className="mb-3 px-3 text-xs font-bold tracking-[.1em] text-muted">KHÔNG GIAN QUẢN LÝ</p>
        <div className="grid gap-1.5">{nav.map((n) => { const selected = isActive(n.to); return <button key={n.to} aria-current={selected ? 'page' : undefined} onClick={() => navigate(n.to)} className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-left font-semibold ${selected ? 'bg-[#eaf0ff] text-brand' : 'text-muted hover:bg-canvas hover:text-ink'}`}><Icon name={n.icon} size={19} />{n.label}{selected && <span className="ml-auto size-1.5 rounded-full bg-brand" />}</button> })}</div>
      </nav>
      <div className="mt-auto p-4">
        <div className="mb-3 flex items-center gap-2.5 rounded-lg bg-[#f1f5fd] px-3 py-3 text-muted"><span className="size-2 shrink-0 rounded-full bg-[#0b816b]" /><span className="min-w-0 truncate text-xs font-semibold">Mã giảng viên: {session.userName}</span></div>
        <button className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 font-semibold text-muted hover:bg-canvas" onClick={() => logout()}><Icon name="logout" size={19} />Đăng xuất</button>
      </div>
    </aside>
    <div className="min-w-0">
      <header className="relative z-20 flex min-h-[72px] items-center gap-2 border-b border-line bg-white px-3 sm:gap-4 sm:px-6 xl:px-8">
        <button className={`${iconButton} lg:hidden`} aria-label="Mở thanh điều hướng" aria-expanded={mobile} onClick={() => setMobile(!mobile)}><Icon name="menu" /></button>
        <div className="hidden items-center gap-2 whitespace-nowrap lg:flex"><span className="text-muted">Quản lý</span><Icon name="right" size={14} /><span className="font-semibold">{label}</span></div>
        <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-4">
          <form onSubmit={submit} role="search" className="flex min-w-0 items-center gap-2 rounded-lg border border-line bg-[#f7f9fc] px-3 text-muted focus-within:ring-2 focus-within:ring-brand"><Icon name="search" size={17} /><input ref={search} aria-label="Tìm kiếm đề thi" placeholder="Tìm kiếm đề thi..." value={q} onChange={(e) => setQ(e.target.value)} className="min-h-11 w-full min-w-0 bg-transparent text-ink outline-none focus-visible:outline-none sm:w-[174px]" /><kbd className="hidden shrink-0 rounded border border-line bg-white px-1.5 py-0.5 text-xs sm:block">Ctrl K</kbd></form>
          <div className="relative shrink-0 sm:border-l sm:border-line sm:pl-4">
            <button className="flex min-h-11 items-center gap-2 rounded-lg text-left" aria-label={`${displayName}, mở tài khoản`} aria-expanded={profile} onClick={() => setProfile(!profile)}><span className="grid size-9 place-items-center rounded-full bg-[#dce7ff] text-xs font-bold text-[#1843b8]">{initials(displayName)}</span><span className="hidden sm:block"><strong className="block max-w-[180px] truncate text-sm">GV. {displayName}</strong><span className="block text-xs text-muted">Giảng viên</span></span><span className="hidden text-muted sm:block"><Icon name="chevron" size={15} /></span></button>
            {profile && <div className={`${panel} absolute right-0 top-[calc(100%+.5rem)] w-48 p-1`}><p className="px-3 py-2 text-xs text-muted">Đăng nhập: <strong className="text-ink">{session.userName}</strong></p><button onClick={() => logout()} className="flex min-h-11 w-full items-center gap-2 rounded-md px-3 text-left hover:bg-canvas"><Icon name="logout" size={17} />Đăng xuất</button></div>}
          </div>
        </div>
      </header>
      <main className="mx-auto grid max-w-[1600px] grid-cols-[minmax(0,1fr)] gap-6 p-4 sm:p-6 xl:px-8 xl:py-7"><Outlet /></main>
    </div>
  </div>
}
