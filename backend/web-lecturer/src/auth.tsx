import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, setToken, setUnauthorizedHandler, type CurrentUser } from './api'

// Chỉ lưu JWT (không lưu mật khẩu). Hết hạn hoặc 401 → xóa token và quay về màn đăng nhập.
const KEY = 'toeic.lecturer.jwt'
const ROLE = 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role'
const NAME = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'

type Claims = { exp?: number; [k: string]: unknown }
function decode(token: string): Claims | null {
  try {
    const b64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const json = decodeURIComponent(atob(b64).split('').map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join(''))
    return JSON.parse(json) as Claims
  } catch { return null }
}
const rolesOf = (c: Claims) => { const r = c[ROLE] ?? c.role; return Array.isArray(r) ? r.map(String) : r ? [String(r)] : [] }

type Session = { token: string; exp: number; userName: string }
function readSession(token: string | null): Session | null {
  if (!token) return null
  const c = decode(token)
  if (!c?.exp || c.exp * 1000 <= Date.now() + 5000) return null
  if (!rolesOf(c).includes('Lecturer')) return null
  return { token, exp: c.exp * 1000, userName: String(c[NAME] ?? c.unique_name ?? '') }
}

type Auth = {
  session: Session | null
  user: CurrentUser | null
  displayName: string
  expired: boolean
  login: (userName: string, password: string) => Promise<void>
  logout: (expired?: boolean) => void
}
const Ctx = createContext<Auth | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => {
    const s = readSession(localStorage.getItem(KEY))
    if (!s) localStorage.removeItem(KEY)
    setToken(s?.token ?? null)
    return s
  })
  const [user, setUser] = useState<CurrentUser | null>(null)
  const [expired, setExpired] = useState(false)

  const logout = useCallback((isExpired = false) => {
    localStorage.removeItem(KEY)
    setToken(null)
    setSession(null)
    setUser(null)
    setExpired(isExpired)
  }, [])

  useEffect(() => { setUnauthorizedHandler(() => logout(true)); return () => setUnauthorizedHandler(null) }, [logout])

  // Tự đăng xuất đúng lúc JWT hết hạn.
  useEffect(() => {
    if (!session) return
    const id = window.setTimeout(() => logout(true), Math.max(0, session.exp - Date.now()))
    return () => window.clearTimeout(id)
  }, [session, logout])

  // Họ tên giảng viên lấy từ API phiên của ABP (không nhúng cứng).
  useEffect(() => {
    if (!session) return
    let alive = true
    api.currentUser().then((u) => { if (alive) setUser(u) }).catch(() => { /* chỉ để hiển thị tên */ })
    return () => { alive = false }
  }, [session])

  const login = useCallback(async (userName: string, password: string) => {
    const r = await api.login(userName.trim(), password)
    const s = readSession(r.accessToken)
    if (!s) {
      const c = decode(r.accessToken)
      throw new Error(c && !rolesOf(c).includes('Lecturer') ? 'Tài khoản này không phải tài khoản giảng viên.' : 'Không đọc được phiên đăng nhập. Vui lòng thử lại.')
    }
    localStorage.setItem(KEY, s.token)
    setToken(s.token)
    setExpired(false)
    setSession(s)
  }, [])

  const displayName = useMemo(() => {
    // Họ tên kiểu Việt: Họ (Surname) + Tên (Name). Seeder giảng viên đầu tiên dùng họ giữ chỗ "Giảng viên" → chỉ hiện Name.
    const surname = user?.surname && user.surname !== 'Giảng viên' && user.surname !== user.name ? user.surname : ''
    const full = [surname, user?.name].filter(Boolean).join(' ').trim()
    return full || session?.userName || ''
  }, [user, session])

  return <Ctx.Provider value={{ session, user, displayName, expired, login, logout }}>{children}</Ctx.Provider>
}

export function useAuth() {
  const a = useContext(Ctx)
  if (!a) throw new Error('useAuth phải nằm trong AuthProvider')
  return a
}
