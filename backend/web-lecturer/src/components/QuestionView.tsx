// Hiển thị câu hỏi và bài đọc khi xem trước (PassageView / QuestionBlock của Make, dữ liệu thật từ dbo.XemTruoc).
import type { ReactNode } from 'react'
import type { ExamPreview, Group, Question } from '../api'
import { norm } from '../format'
import { Button, Hl, Icon, tones } from '../ui'

/* ---------- mô hình đề ---------- */
export type Model = {
  data: ExamPreview
  numbers: number[]
  byNumber: Map<number, Question>
  groupOf: (n: number) => Group | undefined
  membersOf: (n: number) => number[]
}
export function buildModel(data: ExamPreview): Model {
  const qs = [...data.questions].sort((a, b) => a.number - b.number)
  const byNumber = new Map(qs.map((q) => [q.number, q]))
  const groups = new Map(data.groups.map((g) => [g.groupId, g]))
  const members = new Map<number, number[]>()
  for (const q of qs) if (q.groupId !== null) members.set(q.groupId, [...(members.get(q.groupId) ?? []), q.number])
  return {
    data,
    numbers: qs.map((q) => q.number),
    byNumber,
    groupOf: (n) => { const g = byNumber.get(n)?.groupId; return g === null || g === undefined ? undefined : groups.get(g) },
    membersOf: (n) => { const g = byNumber.get(n)?.groupId; return g === null || g === undefined ? [n] : members.get(g) ?? [n] },
  }
}

/** Câu có chứa từ khóa (nội dung, phương án, gợi ý, hoặc bài đọc/nhãn nhóm của câu). */
export function matches(m: Model, n: number, term: string) {
  const t = norm(term)
  if (!t) return false
  const q = m.byNumber.get(n)
  if (!q) return false
  const g = m.groupOf(n)
  const text = [q.stem ?? '', q.hint, ...q.options.map((o) => o.body), g?.label ?? '', ...(g?.passages.map((p) => `${p.kind}\n${p.body ?? ''}`) ?? [])].join('\n')
  return norm(text).includes(t)
}

/** Tô đậm chỗ trống "(131)" của câu đang xem trong bài đọc Part 6, đồng thời tô từ khóa tìm kiếm. */
function PassageText({ text, term, current }: { text: string; term?: string; current?: number }) {
  if (!current) return <Hl text={text} term={term} />
  const parts = text.split(/(\(\d{3}\))/)
  return <>{parts.map((p, i) => (p === `(${current})` ? <mark key={i} className="rounded bg-[#dbe6ff] px-1 font-bold text-brand">{p}</mark> : <Hl key={i} text={p} term={term} />))}</>
}

export function PassagePanel({ m, n, term, footer }: { m: Model; n: number; term?: string; footer?: ReactNode }) {
  const g = m.groupOf(n)
  if (!g) return null
  const mem = m.membersOf(n)
  const passages = [...g.passages].sort((a, b) => a.order - b.order)
  return <div className="grid gap-3">
    <div><h2 className="font-bold">Đoạn văn · câu {mem[0]}–{mem.at(-1)}<span className="ml-2 text-sm font-medium text-muted">({passages.length === 1 ? 'văn bản đơn' : passages.length === 2 ? 'văn bản đôi' : `${passages.length} văn bản`})</span></h2><p className="mt-1 text-sm text-muted" lang="en"><Hl text={g.label} term={term} /></p></div>
    {passages.map((p) => <section key={p.order} aria-label={`Văn bản ${p.order}: ${p.kind}`} className="rounded-lg border border-line bg-canvas p-4">
      <p className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted"><Icon name={p.image ? 'image' : 'file'} size={14} />{passages.length > 1 && `Văn bản ${p.order} · `}<Hl text={p.kind} term={term} /></p>
      {p.image && <p className="mb-3 flex items-center gap-2 rounded-lg border border-dashed border-[#c9d3e3] bg-white p-3 text-sm text-muted"><Icon name="image" size={16} />Hình ảnh: <span className="break-all font-mono">{p.image}</span></p>}
      {p.body ? <p className="whitespace-pre-wrap leading-relaxed [overflow-wrap:anywhere]" lang="en"><PassageText text={p.body} term={term} current={g.part === 6 ? n : undefined} /></p> : !p.image && <p className="text-muted">(Không có nội dung)</p>}
    </section>)}
    {footer}
  </div>
}

export function ShuffleBadges({ q }: { q: Question }) {
  return <>
    {q.shuffleQuestion && <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${tones[2]}`}><Icon name="shuffle" size={12} />Cho đảo câu</span>}
    {q.shuffleOptions && <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${tones[1]}`}><Icon name="shuffle" size={12} />Cho đảo phương án</span>}
  </>
}

export function QuestionBlock({ q, term, showAnswer, onEdit }: { q: Question; term?: string; showAnswer: boolean; onEdit?: () => void }) {
  return <article id={`q-${q.number}`} className="rounded-lg border border-line bg-white p-4">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h3 className="flex flex-wrap items-center gap-2 text-base font-bold">Câu {q.number}<span className="text-sm font-medium text-muted">Part {q.part}</span><ShuffleBadges q={q} /></h3>
      {onEdit && <Button kind="secondary" onClick={onEdit}><Icon name="edit" size={16} />Chỉnh sửa</Button>}
    </div>
    {q.stem ? <p className="mb-4 whitespace-pre-wrap text-base leading-relaxed [overflow-wrap:anywhere]" lang="en"><Hl text={q.stem} term={term} /></p>
      : <p className="mb-4 italic text-muted">Chọn phương án phù hợp cho chỗ trống ({q.number}) trong đoạn văn.</p>}
    <div className="grid gap-2">{[...q.options].sort((a, b) => a.code.localeCompare(b.code)).map((o) => { const right = showAnswer && o.isCorrect; return <div key={o.code} className={`flex min-h-11 items-center gap-3 rounded-lg border px-3 py-2 ${right ? 'border-[#6fc9a4] bg-[#e5f7ee] text-[#0e5a3c]' : 'border-line bg-white'}`}><span className="grid size-7 shrink-0 place-items-center rounded-md bg-[#edf2f8] font-bold text-ink">{o.code}</span><span className="min-w-0 flex-1 [overflow-wrap:anywhere]" lang="en"><Hl text={o.body} term={term} /></span>{right && <span className="flex items-center gap-1 font-semibold"><Icon name="check" size={16} /><span>Đáp án đúng</span></span>}</div> })}</div>
    <details key={`${q.number}-${showAnswer}`} open={showAnswer && !!term?.trim() && norm(q.hint).includes(norm(term))} className="mt-4 rounded-lg border border-line bg-canvas px-3"><summary className="flex min-h-11 items-center gap-1 py-2.5 font-semibold text-brand"><Icon name="bulb" size={16} /><span className="ml-1">Gợi ý</span></summary><p className="whitespace-pre-wrap pb-3 text-muted"><Hl text={q.hint || 'Chưa có gợi ý.'} term={term} /></p></details>
  </article>
}
