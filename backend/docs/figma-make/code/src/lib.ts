export type Status = 'Nháp' | 'Đã xuất bản' | 'Đang thi' | 'Đã đóng'
export const statuses: Status[] = ['Nháp', 'Đã xuất bản', 'Đang thi', 'Đã đóng']
export type Exam = {
  id: number; name: string; date: Date; status: Status; minutes: number
  attempts: number; score: number; completion: number
  shuffleQ: boolean; shuffleA: boolean; opening: string; closing: string
}
export type Page = 'login' | 'dashboard' | 'exams' | 'upload' | 'preview' | 'edit' | 'session' | 'stats' | 'frames'
export const pageLabels: Record<Page, string> = {
  login: 'Đăng nhập', dashboard: 'Tổng quan', exams: 'Đề thi', upload: 'Tải đề lên', preview: 'Xem trước đề thi',
  edit: 'Chỉnh sửa đề thi', session: 'Ca thi', stats: 'Thống kê', frames: 'Danh mục màn hình',
}
export type RichRun = { text: string; bold?: boolean; italic?: boolean; underline?: boolean }
export type Question = {
  text: string; rich?: RichRun[]; passage?: string; passageRich?: RichRun[]
  answers: string[]; correct: number; hint: string; shuffleQ: boolean; shuffleA: boolean
}
export type Issue = { kind: 'no-correct' | 'empty-option' | 'empty-text' | 'duplicate'; msg: string; opt?: number }
export type ErrRow = { row: string; type: string; desc: string }

/* ---------- dates & formatting ---------- */
const pad = (n: number) => String(n).padStart(2, '0')
export const daysAgo = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return d }
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const localIso = (offset: number, hour: number) => {
  const d = new Date(); d.setDate(d.getDate() + offset)
  return `${ymd(d)}T${pad(hour)}:00`
}
export const dateLabel = (d: Date) => d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
export const dateTimeLabel = (d: Date) => `${dateLabel(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`
export const fmt = (n: number) => n.toLocaleString('vi-VN')
export const part = (q: number) => (q <= 30 ? 5 : q <= 46 ? 6 : 7)

/* ---------- seed exams ---------- */
const mk = (id: number, name: string, status: Status, attempts: number, score: number, completion: number): Exam => ({
  id, name, status, attempts, score, completion, date: daysAgo((8 - id) * 3 + 1 > 0 ? (8 - id) * 3 + 1 : 1), minutes: 75,
  shuffleQ: id % 2 === 0, shuffleA: true,
  opening: status === 'Đang thi' ? localIso(-2, 8) : status === 'Đã xuất bản' ? localIso(1, 8) : status === 'Đã đóng' ? localIso(-12, 8) : '',
  closing: status === 'Đang thi' ? localIso(5, 17) : status === 'Đã xuất bản' ? localIso(1, 17) : status === 'Đã đóng' ? localIso(-10, 17) : '',
})
export const initialExams: Exam[] = [
  mk(8, 'TOEIC Reading Practice 08', 'Nháp', 0, 0, 0),
  mk(7, 'TOEIC Reading Practice 07', 'Đang thi', 240, 360, 91),
  mk(6, 'TOEIC Reading Practice 06', 'Đang thi', 315, 382, 95),
  mk(5, 'TOEIC Reading Practice 05', 'Đã đóng', 195, 348, 89),
  mk(4, 'TOEIC Reading Practice 04', 'Đã đóng', 272, 379, 94),
  mk(3, 'TOEIC Reading Practice 03', 'Đã xuất bản', 0, 0, 0),
  mk(2, 'TOEIC Reading Practice 02', 'Đã đóng', 78, 361, 92),
  mk(1, 'TOEIC Reading Practice 01', 'Nháp', 0, 0, 0),
]

/* ---------- question generation ---------- */
const subjects = ['sales', 'marketing', 'finance', 'legal', 'design', 'logistics', 'research', 'training', 'support', 'security', 'catering', 'recruiting', 'facilities', 'payroll', 'shipping', 'quality', 'events', 'records']
type Tpl = { t: string; o: string[]; h: string }
const p5 = (s: string): Tpl[] => [
  { t: `The ${s} team must submit all travel expenses _____ Friday afternoon.`, o: ['by', 'at', 'in', 'on'], h: 'Dùng “by” để chỉ hạn chót phải hoàn thành một việc.' },
  { t: `The ${s} office will be closed _____ the national holiday.`, o: ['during', 'among', 'except', 'until'], h: '“During” diễn tả sự việc xảy ra trong một khoảng thời gian.' },
  { t: `Please confirm your _____ at the ${s} training session by Monday.`, o: ['attendance', 'attend', 'attended', 'attending'], h: 'Sau tính từ sở hữu “your” cần một danh từ.' },
  { t: `The new ${s} guidelines were _____ to all department managers.`, o: ['distributed', 'distributing', 'distribution', 'distribute'], h: 'Cấu trúc bị động: were + quá khứ phân từ.' },
]
export type PassageKind = 'text' | 'email' | 'image'
export const passageKind = (n: number): PassageKind | undefined => {
  if (n <= 30) return undefined
  if (n <= 46) return 'email'
  return (['text', 'email', 'image'] as const)[Math.floor((n - 31) / 4) % 3]
}
export const groupOf = (n: number) => {
  if (n <= 30) return { start: n, end: n }
  const start = 31 + Math.floor((n - 31) / 4) * 4
  return { start, end: Math.min(100, start + 3) }
}
const passages: Record<PassageKind, (s: string) => string> = {
  email: (s) => `To: All ${s} staff\nFrom: Mia Tran, Administration\nSubject: Office relocation\n\nOur ${s} team will move to the second floor on Monday. Please label your equipment before leaving on Friday. The facilities team will handle the move over the weekend. If you have any questions, please contact Mia in Administration.`,
  text: (s) => `NOTICE – RIVERSIDE LIBRARY (${s} section)\n\nStarting May 12, the library will extend its weekday opening hours until 8 P.M. The ${s} meeting room may be reserved online up to one week in advance. Weekend opening hours will remain unchanged.`,
  image: (s) => `${s.toUpperCase()} OPEN DAY\nSaturday, 9 A.M. to 3 P.M.\nFree parking for all visitors\nRegister online by Friday`,
}
const hintDep = 'Đối chiếu từ khóa trong câu hỏi với thông tin trong đoạn văn.'
const deps: Record<PassageKind, (s: string) => Tpl[]> = {
  email: (s) => [
    { t: `When will the ${s} team move to the second floor?`, o: ['On Monday', 'On Thursday', 'On Friday', 'On Saturday'], h: hintDep },
    { t: `What are ${s} staff asked to do before leaving on Friday?`, o: ['Label their equipment', 'Reserve a room', 'Call a customer', 'Pack library books'], h: hintDep },
    { t: `Who will handle the ${s} move?`, o: ['The facilities team', 'A moving vendor', 'The regional office', 'The tenants'], h: hintDep },
    { t: `Who can answer questions about the ${s} move?`, o: ['Mia', 'The director', 'A librarian', 'The receptionist'], h: hintDep },
  ],
  text: (s) => [
    { t: `What is the purpose of the ${s} notice?`, o: ['To announce longer opening hours', 'To advertise a new branch', 'To recruit volunteers', 'To cancel an event'], h: hintDep },
    { t: `When will the new ${s} hours begin?`, o: ['May 12', 'May 1', 'June 12', 'June 1'], h: hintDep },
    { t: `How can visitors reserve the ${s} meeting room?`, o: ['Online', 'By post', 'At a branch only', 'Through a vendor'], h: hintDep },
    { t: `Which ${s} hours will remain unchanged?`, o: ['Weekend hours', 'Monday hours', 'All weekday hours', 'Friday hours'], h: hintDep },
  ],
  image: (s) => [
    { t: `What kind of event is advertised for ${s}?`, o: ['An open day', 'A job fair', 'A concert', 'A sale'], h: hintDep },
    { t: `When does the ${s} event end?`, o: ['3 P.M.', '9 A.M.', '5 P.M.', 'Noon'], h: hintDep },
    { t: `What is provided for free at ${s}?`, o: ['Parking', 'Lunch', 'Tickets', 'Souvenirs'], h: hintDep },
    { t: `How can attendees register for ${s}?`, o: ['Online', 'By phone', 'In person', 'By mail'], h: hintDep },
  ],
}
const place = (o: string[], r: number) => { const rest = o.slice(1); return [...rest.slice(0, r), o[0], ...rest.slice(r)] }
export function makeQuestion(n: number): Question {
  if (n <= 30) {
    const t = p5(subjects[(n - 1) % 18])[(n - 1) % 4]; const r = n % 4
    return { text: t.t, answers: place(t.o, r), correct: r, hint: t.h, shuffleQ: true, shuffleA: true }
  }
  const g = Math.floor((n - 31) / 4); const s = subjects[g % 18]; const kind = passageKind(n)!
  const t = deps[kind](s)[(n - 31) % 4]; const r = (n + 1) % 4
  return { text: t.t, passage: passages[kind](s), answers: place(t.o, r), correct: r, hint: t.h, shuffleQ: true, shuffleA: true }
}
/** Seed content with realistic mistakes so the edit page can demonstrate inline validation. */
export function seedQuestions(): Record<string, Question> {
  const q57 = makeQuestion(57)
  return {
    '1-12': { ...makeQuestion(12), correct: -1 },
    '1-57': { ...q57, answers: [...q57.answers.slice(0, 3), ''] },
    '1-88': { ...makeQuestion(88), text: makeQuestion(23).text },
  }
}
export const seedHistory = [
  { time: '21/12/2026 13:00', note: 'Sửa câu 45 (Part 6)' },
  { time: '20/12/2026 09:30', note: 'Import đề từ file Word' },
]

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ')
export function computeIssues(get: (n: number) => Question): Record<number, Issue[]> {
  const out: Record<number, Issue[]> = {}
  const seen = new Map<string, number[]>()
  const all: Question[] = []
  for (let n = 1; n <= 100; n++) {
    const qn = get(n); all[n] = qn
    const k = norm(qn.text)
    if (k) seen.set(k, [...(seen.get(k) ?? []), n])
  }
  for (let n = 1; n <= 100; n++) {
    const qn = all[n]; const list: Issue[] = []
    if (!qn.text.trim()) list.push({ kind: 'empty-text', msg: 'Nội dung câu hỏi đang trống' })
    if (qn.correct < 0 || qn.correct > 3) list.push({ kind: 'no-correct', msg: 'Chưa chọn đáp án đúng' })
    qn.answers.forEach((a, i) => { if (!a.trim()) list.push({ kind: 'empty-option', msg: `Thiếu đáp án ${'ABCD'[i]}`, opt: i }) })
    const dup = seen.get(norm(qn.text))?.filter((x) => x !== n)
    if (dup?.length) list.push({ kind: 'duplicate', msg: `Nội dung trùng với câu ${dup[0]}` })
    if (list.length) out[n] = list
  }
  return out
}

/* ---------- shuffling ---------- */
export function seededOrder(len: number, seed: number) {
  const a = Array.from({ length: len }, (_, i) => i); let s = seed * 9301 + 49297
  for (let i = len - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor((s / 233280) * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
export function displayOrder(shuffle: boolean): number[] {
  if (!shuffle) return Array.from({ length: 100 }, (_, i) => i + 1)
  const out: number[] = seededOrder(30, 7).map((i) => i + 1)
  for (let s = 31; s <= 100; s += 4) { const e = Math.min(100, s + 3); seededOrder(e - s + 1, s).forEach((i) => out.push(s + i)) }
  return out
}

/* ---------- statistics ---------- */
export function dailyFor(e: Exam): number[] {
  if (!e.attempts) return Array(30).fill(0)
  const w = Array.from({ length: 30 }, (_, i) => 1 + 0.6 * Math.sin((i + e.id) * 0.9) + i / 45)
  const sum = w.reduce((a, b) => a + b, 0)
  const arr = w.map((x) => Math.floor((e.attempts * x) / sum))
  arr[29] += e.attempts - arr.reduce((a, b) => a + b, 0)
  return arr
}
export const rangeIdx = (from: string, to: string) =>
  Array.from({ length: 30 }, (_, i) => i).filter((i) => { const d = ymd(daysAgo(29 - i)); return d >= from && d <= to })
export const maxScore = (e: Exam) => Math.min(495, Math.round((e.score + 55 + ((e.id * 7) % 30)) / 5) * 5)
export const minScore = (e: Exam) => Math.max(5, Math.round((e.score - 250 + ((e.id * 13) % 40)) / 5) * 5)
export const TOP_WRONG = [12, 57, 23, 88, 91, 44, 62, 18, 72, 36]
export const TOP_RATES = [68, 63, 59, 55, 52, 48, 45, 42, 39, 36]
export const partRates = (e: Exam) => [24 + ((e.id * 3) % 7), 33 + ((e.id * 5) % 8), 41 + ((e.id * 2) % 9)]

/* ---------- upload samples ---------- */
export const STUDENT_ID = '2386400700'
export const tag = (t: string) => `[${STUDENT_ID}_${t}]`
export const sampleErrors: ErrRow[] = [
  { row: 'Dòng 118 · Câu 12', type: 'Thiếu tag', desc: 'Thiếu tag đáp án đúng' },
  { row: 'Dòng 190 · Câu 23, 88', type: 'Trùng nội dung', desc: 'Nội dung câu hỏi bị trùng lặp (câu 23 và 88)' },
  { row: 'Dòng 402 · Câu 57', type: 'Sai số thứ tự', desc: 'Sai số thứ tự câu 57' },
  { row: 'Dòng 530 · Câu 91', type: 'Thiếu đáp án', desc: 'Thiếu đáp án D' },
]
export const errorTypes = ['Thiếu tag', 'Thiếu đáp án', 'Sai số thứ tự', 'Trùng nội dung']
export const sampleLines = [
  'MẪU ĐỀ TOEIC READING – mỗi tag bắt đầu bằng mã sinh viên/giảng viên',
  `${tag('QUESTION')} 101. The new policy will take effect _____ next month.`,
  `${tag('ANSWER')} (A) in (B) on (C) from (D) at`,
  `${tag('CORRECT')} C`,
  `${tag('HINT')} “from” + mốc thời gian bắt đầu.`,
  `${tag('SHUFFLE_Q')} TRUE`,
  `${tag('SHUFFLE_A')} TRUE`,
]

/* ---------- file helpers ---------- */
const crcTable = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0 } return t })()
const crc32 = (b: Uint8Array) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
/** Builds a minimal valid .docx (store-only ZIP) from plain paragraphs. */
export function buildDocx(lines: string[]): Blob {
  const enc = new TextEncoder()
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
  const files: [string, string][] = [
    ['[Content_Types].xml', `${head}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`],
    ['_rels/.rels', `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`],
    ['word/document.xml', `${head}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${lines.map((l) => `<w:p><w:r><w:t xml:space="preserve">${esc(l)}</w:t></w:r></w:p>`).join('')}</w:body></w:document>`],
  ]
  const parts: BlobPart[] = []; const central: Uint8Array[] = []; let offset = 0
  for (const [name, content] of files) {
    const nb = enc.encode(name); const data = enc.encode(content); const crc = crc32(data)
    const lh = new DataView(new ArrayBuffer(30))
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(12, 33, true)
    lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, nb.length, true)
    parts.push(new Uint8Array(lh.buffer), nb, data)
    const ch = new DataView(new ArrayBuffer(46))
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(14, 33, true)
    ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, nb.length, true); ch.setUint32(42, offset, true)
    central.push(new Uint8Array(ch.buffer), nb)
    offset += 30 + nb.length + data.length
  }
  const cdSize = central.reduce((a, c) => a + c.length, 0)
  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cdSize, true); end.setUint32(16, offset, true)
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })
}
export const toCsv = (rows: (string | number)[][]) =>
  '\uFEFF' + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n')
export function downloadBlob(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob); const a = document.createElement('a')
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
