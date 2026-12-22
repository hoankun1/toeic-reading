// Xem trước đề: điều hướng Part 5/6/7 + lưới số câu 101–200, bài đọc cạnh các câu phụ thuộc,
// bật/tắt đáp án đúng, tìm kiếm trong đề để rà chính tả, đánh dấu câu cho hoán vị.
import { useState, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { matches, PassagePanel, QuestionBlock, type Model } from '../../components/QuestionView'
import { partOf } from '../../format'
import { Button, Hl, Icon, panel } from '../../ui'

export function useCurrent(m: Model) {
  const [params, setParams] = useSearchParams()
  const raw = Number(params.get('q'))
  const n = m.byNumber.has(raw) ? raw : m.numbers[0] ?? 101
  const setN = (x: number) => { const p = new URLSearchParams(params); p.set('q', String(x)); setParams(p, { replace: true }) }
  return [n, setN] as const
}

export function QuestionGrid({ m, n, setN, mark, legend }: { m: Model; n: number; setN: (x: number) => void; mark: (x: number) => { cls?: string; dot?: string; label?: string }; legend: ReactNode }) {
  const p = partOf(n)
  const firstOf = (pn: number) => m.numbers.find((x) => partOf(x) === pn)
  return <section className={`${panel} p-4 md:sticky md:top-4`} aria-label="Danh sách câu hỏi"><h2 className="text-lg font-bold">Danh sách câu hỏi</h2>
    <div className="mt-3 flex gap-1 rounded-lg bg-canvas p-1">{[5, 6, 7].map((pn) => { const f = firstOf(pn); return <button key={pn} disabled={!f} aria-pressed={p === pn} className={`min-h-11 flex-1 rounded-md text-sm font-semibold disabled:opacity-40 ${pn === p ? 'bg-white text-brand shadow-sm' : 'text-muted hover:text-brand'}`} onClick={() => f && setN(f)}>Part {pn}</button> })}</div>
    <div className="mt-4 max-h-[520px] space-y-4 overflow-auto pr-1">{[5, 6, 7].map((pn) => { const list = m.numbers.filter((x) => partOf(x) === pn); return <details key={`${pn}-${pn === p}`} open={pn === p}><summary className="min-h-11 rounded-md py-2 font-semibold">Part {pn} <span className="font-normal text-muted">· {list.length} câu{list.length ? ` (${list[0]}–${list.at(-1)})` : ''}</span></summary><div className="grid grid-cols-[repeat(auto-fill,minmax(44px,1fr))] gap-1.5">{list.map((x) => { const k = mark(x); return <button key={x} onClick={() => setN(x)} aria-current={n === x ? 'true' : undefined} aria-label={`Câu ${x}${k.label ?? ''}`} className={`relative min-h-11 rounded-lg border text-sm font-semibold ${n === x ? 'border-brand bg-brand text-white' : k.cls ?? 'border-[#c9d3e3] bg-white text-ink hover:border-brand'}`}>{x}{k.dot && <span className={`absolute right-1 top-1 size-2 rounded-full ring-1 ring-white ${k.dot}`} />}</button> })}</div></details> })}</div>
    <div className="mt-3 grid gap-1 text-xs text-muted">{legend}</div>
  </section>
}

export default function PreviewTab({ m }: { m: Model }) {
  const navigate = useNavigate()
  const [n, setN] = useCurrent(m)
  const [term, setTerm] = useState('')
  const [showAnswers, setShowAnswers] = useState(true)
  const status = m.data.exam.status
  const found = term.trim() ? m.numbers.filter((x) => matches(m, x, term)) : []
  const foundSet = new Set(found)
  const q = m.byNumber.get(n)
  const members = m.membersOf(n)
  const directions = m.data.parts.find((p) => p.part === partOf(n))?.directions
  const idx = m.numbers.indexOf(n)
  const edit = status === 'NHAP' ? (x: number) => navigate(`/exams/${m.data.exam.examId}/edit?q=${x}`) : undefined
  const nextMatch = () => { if (found.length) setN(found.find((x) => x > n) ?? found[0]) }
  const seg = (on: boolean) => `min-h-11 px-3 font-semibold ${on ? 'bg-brand text-white' : 'bg-white text-ink hover:bg-canvas'}`
  const shuffleQ = m.data.questions.filter((x) => x.shuffleQuestion).length
  const shuffleA = m.data.questions.filter((x) => x.shuffleOptions).length

  return <>
    <section className={`${panel} flex flex-wrap items-center gap-3 p-4`} aria-label="Công cụ xem trước">
      <div className="flex min-w-[220px] flex-1 items-center gap-2 rounded-lg border border-[#c9d3e3] px-3 text-muted focus-within:ring-2 focus-within:ring-brand"><Icon name="search" size={17} /><input aria-label="Tìm kiếm trong đề" placeholder="Tìm kiếm trong đề (kiểm tra chính tả)..." value={term} onChange={(e) => setTerm(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') nextMatch() }} className="min-h-11 w-full min-w-0 text-ink outline-none focus-visible:outline-none" />{term && <button aria-label="Xóa từ khóa" className="hover:text-ink" onClick={() => setTerm('')}><Icon name="x" size={16} /></button>}</div>
      {term.trim() && <><span role="status" className="font-medium text-muted">{found.length ? `${found.length} câu có kết quả` : 'Không tìm thấy'}</span><Button kind="secondary" disabled={!found.length} onClick={nextMatch}>Kết quả tiếp<Icon name="right" size={15} /></Button></>}
      <div role="group" aria-label="Hiển thị đáp án" className="flex overflow-hidden rounded-lg border border-[#c9d3e3]"><button aria-pressed={showAnswers} onClick={() => setShowAnswers(true)} className={seg(showAnswers)}>Hiển thị đáp án đúng</button><button aria-pressed={!showAnswers} onClick={() => setShowAnswers(false)} className={`${seg(!showAnswers)} border-l border-[#c9d3e3]`}>Ẩn đáp án</button></div>
    </section>
    <p className="flex flex-wrap items-center gap-2 rounded-lg border border-[#b9cdfb] bg-[#eaf0ff] p-3 font-medium text-[#173f9f]"><Icon name="shuffle" size={18} />{shuffleQ} câu cho hoán vị câu, {shuffleA} câu cho hoán vị phương án (theo thẻ SHUFFLE_Q / SHUFFLE_A). Thứ tự thật do hệ thống xáo riêng cho từng lượt thi của sinh viên; nhóm bài đọc Part 6/7 luôn đi cùng nhau.</p>
    <div className="grid items-start gap-5 md:grid-cols-[272px_minmax(0,1fr)]">
      <QuestionGrid m={m} n={n} setN={setN}
        mark={(x) => ({ cls: foundSet.has(x) ? 'border-[#0a7a6c] bg-[#d9f5ee] text-[#0a4f45] ring-2 ring-[#0a7a6c]' : undefined, dot: m.byNumber.get(x)?.shuffleQuestion ? 'bg-[#5a37ad]' : undefined, label: `${foundSet.has(x) ? ', có kết quả tìm kiếm' : ''}${m.byNumber.get(x)?.shuffleQuestion ? ', cho đảo câu' : ''}` })}
        legend={<><span className="flex items-center gap-2"><span className="size-2 rounded-full bg-[#5a37ad]" />Câu cho hoán vị câu</span>{term.trim() && <span className="flex items-center gap-2"><span className="size-2 rounded-full bg-[#0a7a6c]" />Có kết quả tìm kiếm</span>}</>} />
      <section className="grid min-w-0 gap-4" aria-label={`Nội dung câu ${n}`}>
        {directions && <details className={`${panel} px-4`}><summary className="flex min-h-11 items-center gap-2 py-2 font-semibold"><Icon name="info" size={16} />Chỉ dẫn Part {partOf(n)}</summary><p className="whitespace-pre-wrap pb-4 text-muted" lang="en"><Hl text={directions} term={term} /></p></details>}
        {!q ? null : partOf(n) === 5 || !m.groupOf(n) ? <div className={`${panel} p-5 sm:p-6`}><QuestionBlock q={q} term={term} showAnswer={showAnswers} onEdit={edit && (() => edit(n))} /></div>
          : <div className="grid items-start gap-4 xl:grid-cols-2">
            <div className={`${panel} p-4 xl:sticky xl:top-4 xl:max-h-[calc(100dvh-2rem)] xl:overflow-auto`}><PassagePanel m={m} n={n} term={term} /></div>
            <div className="grid gap-3">{members.map((x) => { const qx = m.byNumber.get(x)!; return <div key={x} className={x === n ? 'rounded-xl ring-2 ring-brand ring-offset-2' : ''} onClick={() => { if (x !== n) setN(x) }}><QuestionBlock q={qx} term={term} showAnswer={showAnswers} onEdit={edit && (() => edit(x))} /></div> })}</div>
          </div>}
        <div className="flex justify-between gap-2"><Button kind="secondary" disabled={idx <= 0} onClick={() => setN(m.numbers[idx - 1])}><Icon name="left" size={15} />Câu trước</Button><Button kind="secondary" disabled={idx >= m.numbers.length - 1} onClick={() => setN(m.numbers[idx + 1])}>Câu tiếp<Icon name="right" size={15} /></Button></div>
      </section>
    </div>
  </>
}
