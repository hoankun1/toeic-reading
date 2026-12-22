import { useEffect, useRef } from 'react'
import { passageKind, part, seededOrder, type Question, type RichRun } from './lib'
import { useApp } from './store'
import { Button, Icon, iconButton } from './ui'

export function Hl({ text, term }: { text: string; term?: string }) {
  const t = term?.trim()
  if (!t) return <>{text}</>
  const re = new RegExp(`(${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi')
  return <>{text.split(re).map((p, i) => (i % 2 === 1 ? <mark key={i} className="rounded-sm bg-[#ffe08a] px-0.5 text-ink">{p}</mark> : p))}</>
}
export function RichText({ text, runs, term }: { text: string; runs?: RichRun[]; term?: string }) {
  if (!runs) return <Hl text={text} term={term} />
  return <>{runs.map((r, i) => <span key={i} className={`${r.bold ? 'font-bold' : ''} ${r.italic ? 'italic' : ''} ${r.underline ? 'underline' : ''}`}><Hl text={r.text} term={term} /></span>)}</>
}
export const matchesTerm = (qn: Question, term: string) => {
  const t = term.trim().toLowerCase()
  if (!t) return false
  return [qn.text, qn.hint, qn.passage ?? '', ...qn.answers].join('\n').toLowerCase().includes(t)
}

export function PassageView({ n, qn, term }: { n: number; qn: Question; term?: string }) {
  const kind = passageKind(n); const text = qn.passage ?? ''
  if (!kind) return null
  const label = kind === 'email' ? 'Email' : kind === 'image' ? 'Hình ảnh' : 'Đoạn văn'
  let body
  if (kind === 'image') {
    const lines = text.split('\n')
    body = <figure className="grid gap-2"><svg role="img" aria-label={lines.join('. ')} viewBox="0 0 360 220" className="w-full rounded-lg border border-[#c9d3e3] bg-[#eef3ff]">
      <rect x="16" y="16" width="328" height="188" rx="10" fill="#fff" stroke="#9eb8ff" strokeWidth="2" />
      <text x="180" y="62" textAnchor="middle" fontSize="22" fontWeight="800" fill="#17243c">{lines[0]}</text>
      {lines.slice(1, 5).map((l, i) => <text key={i} x="180" y={100 + i * 28} textAnchor="middle" fontSize="14" fill="#17243c">{l}</text>)}
    </svg><figcaption className="text-xs text-muted">Đoạn văn dạng hình ảnh</figcaption></figure>
  } else if (qn.passageRich) {
    body = <p className="whitespace-pre-wrap leading-relaxed [overflow-wrap:anywhere]" lang="en"><RichText text={text} runs={qn.passageRich} term={term} /></p>
  } else if (kind === 'email') {
    const [head, ...rest] = text.split('\n\n')
    body = <div lang="en" className="grid gap-3"><dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-b border-[#c9d3e3] pb-3">{head.split('\n').map((l) => { const [k, ...v] = l.split(': '); return <div key={l} className="contents"><dt className="font-semibold text-muted">{k}:</dt><dd className="[overflow-wrap:anywhere]"><Hl text={v.join(': ')} term={term} /></dd></div> })}</dl><p className="whitespace-pre-wrap leading-relaxed [overflow-wrap:anywhere]"><Hl text={rest.join('\n\n')} term={term} /></p></div>
  } else {
    const [title, ...rest] = text.split('\n\n')
    body = <div lang="en" className="grid gap-2"><p className="font-bold"><Hl text={title} term={term} /></p><p className="whitespace-pre-wrap leading-relaxed [overflow-wrap:anywhere]"><Hl text={rest.join('\n\n')} term={term} /></p></div>
  }
  return <section aria-label={`Đoạn văn: ${label}`} className="rounded-lg border border-line bg-canvas p-4"><p className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted"><Icon name="file" size={14} />{label}</p>{body}</section>
}

export function QuestionBlock({ examId, n, label, term, showAnswer = true, shuffled, hideActions }: { examId: number; n: number; label?: number; term?: string; showAnswer?: boolean; shuffled?: boolean; hideActions?: boolean }) {
  const a = useApp(); const qn = a.effQ(examId, n); const flagged = !!a.flags[`${examId}-${n}`]
  const order = shuffled && qn.shuffleA ? seededOrder(4, n * 7 + 3) : [0, 1, 2, 3]
  const pos = label ?? n
  return <article id={`q-${n}`} className="rounded-lg border border-line bg-white p-4">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-base font-bold">Câu {pos}{label !== undefined && label !== n && <span className="ml-2 text-sm font-medium text-muted">(câu gốc {n})</span>}<span className="ml-2 text-sm font-medium text-muted">Part {part(n)}</span></h3>
      {!hideActions && <div className="flex items-center gap-1">
        <button type="button" aria-pressed={flagged} onClick={() => a.toggleFlag(examId, n)} title="Đánh dấu cần sửa" aria-label={`${flagged ? 'Bỏ đánh dấu' : 'Đánh dấu'} cần sửa câu ${pos}`} className={`${iconButton} ${flagged ? 'bg-[#fff1d6] text-[#7a4a05] hover:bg-[#ffe7b8] hover:text-[#7a4a05]' : ''}`}><Icon name="flag" size={18} /></button>
        <Button kind="secondary" onClick={() => a.openExam(examId, 'edit', n)}><Icon name="edit" size={16} />Chỉnh sửa</Button>
      </div>}
    </div>
    <p className="mb-4 whitespace-pre-wrap text-base leading-relaxed [overflow-wrap:anywhere]" lang="en"><RichText text={qn.text} runs={qn.rich} term={term} /></p>
    <div className="grid gap-2">{order.map((src, i) => { const right = showAnswer && src === qn.correct; return <div key={src} className={`flex min-h-11 items-center gap-3 rounded-lg border px-3 py-2 ${right ? 'border-[#6fc9a4] bg-[#e5f7ee] text-[#0e5a3c]' : 'border-line bg-white'}`}><span className="grid size-7 shrink-0 place-items-center rounded-md bg-[#edf2f8] font-bold text-ink">{'ABCD'[i]}</span><span className="min-w-0 flex-1 [overflow-wrap:anywhere]" lang="en"><Hl text={qn.answers[src]} term={term} /></span>{right && <span className="flex items-center gap-1 font-semibold"><Icon name="check" size={16} /><span>Đáp án đúng</span></span>}</div> })}</div>
    <details key={`${n}-${showAnswer}`} className="mt-4 rounded-lg border border-line bg-canvas px-3"><summary className="min-h-11 py-2.5 font-semibold text-brand"><Icon name="bulb" size={16} /> <span className="ml-1">Gợi ý</span></summary><p className="pb-3 text-muted"><Hl text={qn.hint || 'Chưa có gợi ý.'} term={term} /></p></details>
  </article>
}

export function QuestionEditor({ label, text, change, rich, disabled, invalid, describedBy }: { label: string; text: string; change: (v: string, r: RichRun[]) => void; rich?: RichRun[]; disabled?: boolean; invalid?: boolean; describedBy?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (!rich) { el.textContent = text; return }
    for (const run of rich) {
      let node: Node = document.createTextNode(run.text)
      for (const [flag, tag] of [[run.bold, 'b'], [run.italic, 'i'], [run.underline, 'u']] as const) if (flag) { const w = document.createElement(tag); w.append(node); node = w }
      el.append(node)
    }
    return () => el.replaceChildren()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const emit = (el: HTMLElement) => {
    const runs: RichRun[] = []
    const walk = (node: Node, st: Omit<RichRun, 'text'>) => {
      if (node.nodeType === Node.TEXT_NODE) { runs.push({ ...st, text: node.textContent ?? '' }); return }
      if (!(node instanceof HTMLElement)) return
      const tg = node.tagName
      if (tg === 'BR') { runs.push({ text: '\n' }); return }
      if ((tg === 'DIV' || tg === 'P') && runs.length && !runs.at(-1)?.text.endsWith('\n')) runs.push({ text: '\n' })
      node.childNodes.forEach((c) => walk(c, { bold: st.bold || tg === 'B' || tg === 'STRONG', italic: st.italic || tg === 'I' || tg === 'EM', underline: st.underline || tg === 'U' }))
    }
    el.childNodes.forEach((c) => walk(c, {}))
    change(el.innerText, runs)
  }
  const wrap = (tag: string) => {
    const el = ref.current; if (!el || disabled) return
    el.focus()
    const sel = window.getSelection()
    if (!sel?.rangeCount || sel.isCollapsed) return
    const range = sel.getRangeAt(0)
    if (!el.contains(range.commonAncestorContainer)) return
    const w = document.createElement(tag); w.append(range.extractContents()); range.insertNode(w); sel.selectAllChildren(w)
    emit(el)
  }
  return <div><p className="mb-2 font-semibold">{label}</p>
    <div className={`rounded-lg border ${invalid ? 'border-[#b42329] bg-[#fff5f5]' : 'border-[#c9d3e3]'} ${disabled ? 'bg-canvas' : ''}`}>
      <div className="flex gap-1 border-b border-line bg-canvas px-2">{[['b', 'Đậm'], ['i', 'Nghiêng'], ['u', 'Gạch chân']].map(([tag, l]) => <button key={tag} type="button" disabled={disabled} className="min-h-11 rounded-md px-2 font-semibold text-muted hover:text-brand disabled:opacity-50" onMouseDown={(e) => e.preventDefault()} onClick={() => wrap(tag)}>{l}</button>)}</div>
      <div ref={ref} role="textbox" aria-label={label} aria-multiline="true" aria-invalid={invalid || undefined} aria-describedby={describedBy} aria-disabled={disabled || undefined} contentEditable={!disabled} suppressContentEditableWarning onInput={(e) => emit(e.currentTarget)}
        onPaste={(e) => { e.preventDefault(); const sel = window.getSelection(); if (!sel?.rangeCount) return; const range = sel.getRangeAt(0); range.deleteContents(); const node = document.createTextNode(e.clipboardData.getData('text/plain')); range.insertNode(node); range.setStartAfter(node); range.collapse(true); sel.removeAllRanges(); sel.addRange(range); emit(e.currentTarget) }}
        className="min-h-20 whitespace-pre-wrap p-3 outline-offset-2 [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-brand" />
    </div></div>
}
