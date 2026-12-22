// Lớp gọi API DUY NHẤT của website: gắn Authorization: Bearer, gỡ lớp bọc { result } của ABP,
// chuẩn hóa lỗi thành ApiError (message tiếng Việt + errors[]), 401 → đăng xuất về màn đăng nhập.

export const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')

/* ---------- kiểu dữ liệu (camelCase đúng như JSON của Web.Host) ---------- */
export type ExamStatus = 'NHAP' | 'DA_XUAT_BAN' | 'DA_DONG'

export type ExamListItem = {
  examId: number
  title: string
  minutes: number
  questionCount: number
  createdAt: string
  publishedAt: string | null
  closedAt: string | null
  status: ExamStatus
}
export type ExamListResult = {
  items: ExamListItem[]
  total: number
  page: number
  pageSize: number
  countAll: number
  countDraft: number
  countPublished: number
  countClosed: number
}
export type ExamHeader = {
  examId: number
  title: string
  sourceFile: string
  mssvTag: string
  minutes: number
  intro: string
  ending: string
  createdAt: string
  publishedAt: string | null
  closedAt: string | null
  status: ExamStatus
}
export type Passage = { order: number; kind: string; body: string | null; image: string | null }
export type Group = { part: number; groupId: number; lastQuestion: number; label: string; passages: Passage[] }
export type Option = { code: string; body: string; isCorrect: boolean }
export type Question = {
  number: number
  part: number
  groupId: number | null
  stem: string | null
  hint: string
  shuffleQuestion: boolean
  shuffleOptions: boolean
  options: Option[]
}
export type ExamPreview = {
  exam: ExamHeader
  parts: { part: number; directions: string }[]
  groups: Group[]
  questions: Question[]
}
export type ExamError = { position: string; type: string; typeLabel: string; message: string; paragraph?: number | null }
export type ImportSummary = {
  title: string
  minutes: number
  totalQuestions: number
  totalOptions: number
  part5Questions: number
  part6Questions: number
  part7Questions: number
  groups: number
  passages: number
  shuffleQuestions: number
  shuffleOptions: number
}
export type ImportResult = {
  success: boolean
  message: string | null
  examId: number | null
  summary: ImportSummary | null
  errors: ExamError[]
}
export type ExamStats = {
  examId: number
  title: string
  startedCount: number
  submittedCount: number
  averageScore: number | null
}
export type WrongQuestion = {
  number: number
  part: number | null
  stem: string | null
  wrongStudents: number
  wrongAttempts: number
  wrongRate: number
}
export type ExamStatsDetail = ExamStats & { topWrong: WrongQuestion[] }
export type UpdateQuestionInput = {
  examId: number
  stem: string | null
  hint: string
  shuffleQuestion: boolean
  shuffleOptions: boolean
  options: Option[]
}
export type UpdatePassageInput = { examId: number; groupId: number; order: number; body: string }
export type LoginResult = { accessToken: string; expireInSeconds: number; userId: number }
export type CurrentUser = { id: number; name: string; surname: string; userName: string; emailAddress: string }

/* ---------- lỗi ---------- */
export class ApiError extends Error {
  status: number
  errors: ExamError[]
  network: boolean
  constructor(message: string, status = 0, errors: ExamError[] = [], network = false) {
    super(message)
    this.status = status
    this.errors = errors
    this.network = network
  }
}

const GENERIC_500 = 'Máy chủ gặp lỗi khi xử lý yêu cầu. Vui lòng thử lại sau.'
const ENGLISH: [RegExp, string][] = [
  [/internal error occurred/i, GENERIC_500],
  [/your request is not valid/i, 'Dữ liệu gửi lên không hợp lệ.'],
  [/invalid user name or password/i, 'Sai tên đăng nhập hoặc mật khẩu.'],
  [/not authorized|authorization/i, 'Bạn không có quyền thực hiện thao tác này.'],
]
const vi = (m: string) => ENGLISH.find(([re]) => re.test(m))?.[1] ?? m

type AnyBody = {
  message?: string | null
  errors?: ExamError[] | null
  error?: { message?: string | null; details?: string | null; validationErrors?: { message: string; members: string[] }[] | null } | null
} | null

/** Chuẩn hóa mọi dạng lỗi của backend: { message, errors[] } hoặc { error: { message, validationErrors } } của ABP. */
function toApiError(status: number, body: AnyBody): ApiError {
  const errors = body?.errors ?? []
  let message = (body?.message ?? body?.error?.message ?? '').trim()
  if (!message && body?.error?.validationErrors?.length) message = body.error.validationErrors[0].message
  if (!message && body?.error?.details) message = body.error.details
  if (!message) {
    message =
      status === 401 ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
      : status === 403 ? 'Tài khoản này không có quyền giảng viên.'
      : status === 404 ? 'Không tìm thấy dữ liệu yêu cầu.'
      : status === 409 ? 'Thao tác không phù hợp với trạng thái hiện tại.'
      : status >= 500 ? GENERIC_500
      : 'Yêu cầu không hợp lệ.'
  }
  return new ApiError(vi(message), status, errors)
}

/* ---------- token ---------- */
let token: string | null = null
let onUnauthorized: (() => void) | null = null
export const setToken = (t: string | null) => { token = t }
export const setUnauthorizedHandler = (fn: (() => void) | null) => { onUnauthorized = fn }

async function readJson(res: Response): Promise<unknown> {
  const text = await res.text()
  if (!text) return null
  try { return JSON.parse(text) } catch { return null }
}

/** Gọi API JSON. Kết quả ABP dạng { result, success } được gỡ bọc. */
export async function request<T>(method: string, url: string, body?: unknown, opts: { auth?: boolean } = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (opts.auth !== false && token) headers.Authorization = `Bearer ${token}`
  let res: Response
  try {
    res = await fetch(API_BASE + url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch {
    throw new ApiError('Không kết nối được máy chủ. Kiểm tra Web.Host đang chạy rồi thử lại.', 0, [], true)
  }
  const json = (await readJson(res)) as (AnyBody & { result?: unknown; success?: boolean }) | null
  if (res.status === 401 && opts.auth !== false) {
    onUnauthorized?.()
    throw toApiError(401, null)
  }
  if (!res.ok || (json && json.success === false)) throw toApiError(res.status, json)
  return (json && typeof json === 'object' && 'result' in json ? json.result : json) as T
}

/* ---------- các API ---------- */
export const api = {
  login: (userNameOrEmailAddress: string, password: string) =>
    request<LoginResult>('POST', '/api/TokenAuth/Authenticate', { userNameOrEmailAddress, password, rememberClient: false }, { auth: false }),
  currentUser: () =>
    request<{ user: CurrentUser | null }>('GET', '/api/services/app/Session/GetCurrentLoginInformations').then((r) => r.user),

  exams: (q: { keyword?: string; status?: string; page?: number; pageSize?: number; sort?: 'newest' | 'oldest' }) => {
    const p = new URLSearchParams()
    if (q.keyword) p.set('keyword', q.keyword)
    if (q.status) p.set('status', q.status)
    p.set('page', String(q.page ?? 1))
    p.set('pageSize', String(q.pageSize ?? 10))
    p.set('sort', q.sort ?? 'newest')
    return request<ExamListResult>('GET', `/api/lecturer/exams?${p}`)
  },
  preview: (id: number) => request<ExamPreview>('GET', `/api/lecturer/exams/${id}`),
  updateQuestion: (number: number, input: UpdateQuestionInput) => request<void>('PUT', `/api/lecturer/questions/${number}`, input),
  updatePassage: (input: UpdatePassageInput) => request<void>('PUT', '/api/lecturer/passages', input),
  publish: (id: number) => request<void>('POST', `/api/lecturer/exams/${id}/publish`),
  close: (id: number) => request<void>('POST', `/api/lecturer/exams/${id}/close`),
  remove: (id: number) => request<void>('DELETE', `/api/lecturer/exams/${id}`),
  statsAll: () => request<ExamStats[]>('GET', '/api/lecturer/stats/exams'),
  stats: (id: number) => request<ExamStatsDetail>('GET', `/api/lecturer/stats/exams/${id}`),
}

/**
 * Tải .docx (multipart, trường "file"). Dùng XMLHttpRequest để có tiến độ tải lên THẬT.
 * 200 → đề đã lưu (Nháp); 400 → danh sách lỗi, không có gì được ghi vào CSDL.
 */
export function importExam(file: File, onProgress: (percent: number) => void): { promise: Promise<ImportResult>; abort: () => void } {
  const xhr = new XMLHttpRequest()
  const promise = new Promise<ImportResult>((resolve, reject) => {
    xhr.open('POST', `${API_BASE}/api/lecturer/exams/import`)
    xhr.setRequestHeader('Accept', 'application/json')
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100)) }
    xhr.upload.onload = () => onProgress(100)
    xhr.onerror = () => reject(new ApiError('Không kết nối được máy chủ. Kiểm tra Web.Host đang chạy rồi thử lại.', 0, [], true))
    xhr.onabort = () => reject(new ApiError('Đã hủy tải lên. Chưa lưu gì vào CSDL.', 0))
    xhr.onload = () => {
      let body: (ImportResult & AnyBody) | null = null
      try { body = xhr.responseText ? JSON.parse(xhr.responseText) : null } catch { body = null }
      if (xhr.status === 401) { onUnauthorized?.(); reject(toApiError(401, null)); return }
      if ((xhr.status === 200 || xhr.status === 400) && body && Array.isArray(body.errors) && 'success' in body) {
        resolve({ success: !!body.success, message: body.message ?? null, examId: body.examId ?? null, summary: body.summary ?? null, errors: body.errors })
        return
      }
      reject(toApiError(xhr.status, body))
    }
    const form = new FormData()
    form.append('file', file, file.name)
    xhr.send(form)
  })
  return { promise, abort: () => xhr.abort() }
}
