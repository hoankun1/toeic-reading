import type { ExamStatus } from './api'

export const statusLabel: Record<ExamStatus, string> = {
  NHAP: 'Nháp',
  DA_XUAT_BAN: 'Đã xuất bản',
  DA_DONG: 'Đã đóng',
}
export const statusOrder: ExamStatus[] = ['NHAP', 'DA_XUAT_BAN', 'DA_DONG']

const pad = (n: number) => String(n).padStart(2, '0')
/** Server trả giờ UTC (ISO); hiển thị theo giờ máy người dùng. */
export const toDate = (iso: string) => new Date(/[zZ]|[+-]\d\d:\d\d$/.test(iso) ? iso : `${iso}Z`)
export const dateLabel = (d: Date | string) =>
  (typeof d === 'string' ? toDate(d) : d).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
export const dateTimeLabel = (d: Date | string) => {
  const x = typeof d === 'string' ? toDate(d) : d
  return `${dateLabel(x)} ${pad(x.getHours())}:${pad(x.getMinutes())}`
}
export const fmt = (n: number) => n.toLocaleString('vi-VN')
export const score = (n: number | null | undefined) =>
  n === null || n === undefined ? '—' : n.toLocaleString('vi-VN', { maximumFractionDigits: 1 })
export const partOf = (n: number) => (n <= 130 ? 5 : n <= 146 ? 6 : 7)
export const partRange: Record<number, [number, number]> = { 5: [101, 130], 6: [131, 146], 7: [147, 200] }

/** Chuẩn hóa để so trùng: bỏ khoảng trắng đầu cuối, không phân biệt hoa thường (giống bộ đọc Word). */
export const norm = (s: string | null | undefined) => (s ?? '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi')
export const short = (s: string, max = 90) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s)

/** Đề đã được mở xem trước trong phiên làm việc này (dùng cho danh sách kiểm tra trước khi xuất bản). */
const SEEN = 'toeic.lecturer.previewed'
export const markPreviewed = (id: number) => {
  const s = new Set<number>(JSON.parse(sessionStorage.getItem(SEEN) ?? '[]'))
  s.add(id)
  sessionStorage.setItem(SEEN, JSON.stringify([...s]))
}
export const wasPreviewed = (id: number) => (JSON.parse(sessionStorage.getItem(SEEN) ?? '[]') as number[]).includes(id)
