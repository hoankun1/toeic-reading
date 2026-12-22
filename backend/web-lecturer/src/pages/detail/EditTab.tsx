// Chỉnh sửa câu hỏi / bài đọc – chỉ khi đề ở trạng thái Nháp (SQL cũng kiểm tra lại: dbo.SuaCauHoi, dbo.SuaBaiDoc).
// Part 6 không có nội dung câu hỏi và không cho hoán vị câu. Kiểm tra trước khi lưu: đủ 4 phương án, không trùng,
// đúng 1 đáp án đúng, không trùng nội dung câu khác, bài đọc Part 6 còn đủ chỗ trống "(131)".
import { useEffect, useMemo, useState } from 'react'
import { useBlocker } from 'react-router'
import { api, type Option, type Question } from '../../api'
import { type Model } from '../../components/QuestionView'
import { norm, partOf, short } from '../../format'
import { useToast } from '../../toast'
import { Button, Icon, Modal, Toggle, field, panel } from '../../ui'
import { QuestionGrid, useCurrent } from './PreviewTab'

type Draft = { stem: string; hint: string; shuffleQuestion: boolean; shuffleOptions: boolean; options: Option[] }
type Issue = { where: 'stem' | 'hint' | 'correct' | 'passage' | `opt${number}`; msg: string }

const toDraft = (q: Question): Draft => ({
  stem: q.stem ?? '', hint: q.hint, shuffleQuestion: q.shuffleQuestion, shuffleOptions: q.shuffleOptions,
  options: [...q.options].sort((a, b) => a.code.localeCompare(b.code)).map((o) => ({ ...o })),
})
const same = (a: Draft, b: Draft) => JSON.stringify(a) === JSON.stringify(b)
const pkey = (groupId: number, order: number) => `${groupId}:${order}`

export default function EditTab({ m, onSaved }: { m: Model; onSaved: () => void }) {
  const notify = useToast()
  const [n, setN] = useCurrent(m)
  const [drafts, setDrafts] = useState<Map<number, Draft>>(new Map())
  const [pdrafts, setPdrafts] = useState<Map<string, string>>(new Map())
  const [saving, setSaving] = useState(false)
  const [serverError, setServerError] = useState('')
  const exam = m.data.exam
  const locked = exam.status !== 'NHAP'
  const dirtyCount = drafts.size + pdrafts.size

  const eff = (x: number) => drafts.get(x) ?? toDraft(m.byNumber.get(x)!)
  const groupBody = (groupId: number, order: number) => pdrafts.get(pkey(groupId, order)) ?? m.data.groups.find((g) => g.groupId === groupId)?.passages.find((p) => p.order === order)?.body ?? ''

  // ----- kiểm tra toàn đề (chỉ các bản nháp mới có thể sinh lỗi vì dữ liệu đã lưu hợp lệ) -----
  const issues = useMemo(() => {
    const out = new Map<number, Issue[]>()
    const add = (x: number, i: Issue) => out.set(x, [...(out.get(x) ?? []), i])
    const stems = new Map<string, number>()
    for (const x of m.numbers) {
      const q = m.byNumber.get(x)!
      const d = drafts.get(x) ?? toDraft(q)
      if (q.part !== 6) {
        const k = norm(d.stem)
        if (!k) add(x, { where: 'stem', msg: 'Nội dung câu hỏi không được để trống.' })
        else if (stems.has(k)) { add(x, { where: 'stem', msg: `Trùng nội dung với câu ${stems.get(k)}.` }); if (drafts.has(stems.get(k)!)) add(stems.get(k)!, { where: 'stem', msg: `Trùng nội dung với câu ${x}.` }) }
        else stems.set(k, x)
      }
      if (!drafts.has(x)) continue
      d.options.forEach((o, i) => {
        if (!o.body.trim()) add(x, { where: `opt${i}`, msg: `Thiếu nội dung phương án ${o.code}.` })
        else { const j = d.options.findIndex((p) => norm(p.body) === norm(o.body)); if (j < i) add(x, { where: `opt${i}`, msg: `Phương án ${o.code} trùng với phương án ${d.options[j].code}.` }) }
      })
      if (d.options.filter((o) => o.isCorrect).length !== 1) add(x, { where: 'correct', msg: 'Phải chọn đúng một đáp án đúng.' })
      if (!d.hint.trim()) add(x, { where: 'hint', msg: 'Gợi ý không được để trống.' })
    }
    for (const g of m.data.groups) {
      const touched = g.passages.some((p) => pdrafts.has(pkey(g.groupId, p.order)))
      if (!touched) continue
      const mem = m.numbers.filter((x) => m.byNumber.get(x)!.groupId === g.groupId)
      const all = g.passages.map((p) => groupBody(g.groupId, p.order)).join('\n')
      g.passages.forEach((p) => { if (!groupBody(g.groupId, p.order).trim() && !p.image) mem.forEach((x) => add(x, { where: 'passage', msg: `Văn bản ${p.order} không được để trống.` })) })
      if (g.part === 6) for (const x of mem) if (!all.includes(`(${x})`)) add(x, { where: 'passage', msg: `Bài đọc thiếu chỗ trống (${x}).` })
    }
    return out
  }, [drafts, pdrafts, m]) // eslint-disable-line react-hooks/exhaustive-deps

  const dirtyNums = useMemo(() => {
    const s = new Set(drafts.keys())
    for (const k of pdrafts.keys()) { const gid = Number(k.split(':')[0]); m.numbers.filter((x) => m.byNumber.get(x)!.groupId === gid).forEach((x) => s.add(x)) }
    return s
  }, [drafts, pdrafts, m])

  // ----- chặn rời trang khi còn thay đổi chưa lưu -----
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirtyCount > 0 && !saving && currentLocation.pathname !== nextLocation.pathname)
  useEffect(() => {
    if (!dirtyCount) return
    const h = (e: BeforeUnloadEvent) => { e.preventDefault() }
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [dirtyCount])

  const q = m.byNumber.get(n)
  if (!q) return null
  const d = eff(n)
  const saved = toDraft(q)
  const group = m.groupOf(n)
  const errs = issues.get(n) ?? []
  const errOf = (w: Issue['where']) => errs.filter((e) => e.where === w)
  const isP6 = q.part === 6

  const update = (patch: Partial<Draft>) => {
    if (locked) return
    setServerError('')
    setDrafts((prev) => {
      const next = new Map(prev)
      const v = { ...eff(n), ...patch }
      if (same(v, saved)) next.delete(n); else next.set(n, v)
      return next
    })
  }
  const updatePassage = (order: number, body: string) => {
    if (locked || !group) return
    setServerError('')
    const original = group.passages.find((p) => p.order === order)?.body ?? ''
    setPdrafts((prev) => { const next = new Map(prev); if (body === original) next.delete(pkey(group.groupId, order)); else next.set(pkey(group.groupId, order), body); return next })
  }
  const undo = () => {
    setDrafts((prev) => { const next = new Map(prev); next.delete(n); return next })
    if (group) setPdrafts((prev) => { const next = new Map(prev); group.passages.forEach((p) => next.delete(pkey(group.groupId, p.order))); return next })
  }

  const save = async () => {
    if (locked || !dirtyCount || saving) return
    const bad = [...issues.keys()].filter((x) => dirtyNums.has(x) || drafts.has(x))
    if (bad.length) { notify(`Còn ${bad.length} câu có lỗi (câu ${bad.slice(0, 5).join(', ')}${bad.length > 5 ? '…' : ''}). Hãy sửa trước khi lưu.`, 'error'); setN(bad[0]); return }
    setSaving(true); setServerError('')
    let done = 0
    try {
      for (const [k, body] of pdrafts) {
        const [groupId, order] = k.split(':').map(Number)
        await api.updatePassage({ examId: exam.examId, groupId, order, body })
        setPdrafts((prev) => { const next = new Map(prev); next.delete(k); return next })
        done++
      }
      for (const [x, v] of drafts) {
        const part = partOf(x)
        await api.updateQuestion(x, { examId: exam.examId, stem: part === 6 ? null : v.stem.trim(), hint: v.hint.trim(), shuffleQuestion: part === 6 ? false : v.shuffleQuestion, shuffleOptions: v.shuffleOptions, options: v.options.map((o) => ({ ...o, body: o.body.trim() })) })
        setDrafts((prev) => { const next = new Map(prev); next.delete(x); return next })
        done++
      }
      notify(`Đã lưu ${done} thay đổi vào CSDL.`)
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Lưu thất bại.'
      setServerError(msg)
      notify(done ? `Đã lưu ${done} thay đổi, còn lại bị từ chối: ${msg}` : `Không lưu được: ${msg}`, 'error')
    } finally {
      setSaving(false)
      if (done) onSaved()
    }
  }

  const area = (invalid: boolean) => `${field} min-h-24 resize-y leading-relaxed ${invalid ? '!border-[#b42329] !bg-[#fff5f5]' : ''}`
  const ErrLine = ({ list }: { list: Issue[] }) => <>{list.map((e) => <p key={e.msg} className="mt-2 flex items-center gap-2 font-semibold text-[#b42329]"><Icon name="alert" size={16} />{e.msg}</p>)}</>
  const bad = [...issues.keys()].sort((a, b) => a - b)

  return <>
    {locked && <div role="status" className="flex items-center gap-3 rounded-lg border border-[#e6c27a] bg-[#fff6e0] p-4 font-semibold text-[#6b3f04]"><Icon name="lock" />{exam.status === 'DA_XUAT_BAN' ? 'Đề đã xuất bản, không thể chỉnh sửa. Nội dung bên dưới chỉ để xem.' : 'Đề đã đóng, không thể chỉnh sửa. Nội dung bên dưới chỉ để xem.'}</div>}
    <section className={`${panel} flex flex-wrap items-center justify-between gap-3 p-4`}>
      <div className="flex flex-wrap items-center gap-3" aria-live="polite">
        {dirtyCount ? <span className="inline-flex min-h-8 items-center gap-2 rounded-full bg-[#fff1d6] px-3 font-semibold text-[#7a4a05]"><span className="size-2 rounded-full bg-[#c77700]" />Đã chỉnh sửa chưa lưu ({drafts.size} câu{pdrafts.size ? `, ${pdrafts.size} bài đọc` : ''})</span> : <span className="inline-flex min-h-8 items-center gap-2 rounded-full bg-canvas px-3 font-semibold text-muted"><Icon name="check" size={14} />Mọi thay đổi đã được lưu</span>}
        {!locked && <span className="text-muted">Lưu sẽ ghi vào CSDL ngay (dbo.SuaCauHoi / dbo.SuaBaiDoc).</span>}
      </div>
      <div className="flex flex-wrap gap-2"><Button kind="secondary" disabled={locked || saving || !dirtyNums.has(n)} onClick={undo}><Icon name="undo" size={17} />Hoàn tác</Button><Button disabled={locked || !dirtyCount} busy={saving} onClick={() => void save()}><Icon name="save" size={17} />{saving ? 'Đang lưu…' : 'Lưu thay đổi'}</Button></div>
    </section>
    {serverError && <p role="alert" className="flex items-start gap-2 rounded-lg border border-[#e7b3b6] bg-[#fdecec] p-3 font-semibold text-[#8f1d23]"><Icon name="alert" size={18} />Máy chủ từ chối: {serverError}</p>}
    {bad.length > 0 && <div role="status" className="flex flex-wrap items-center gap-2 rounded-lg border border-[#e7b3b6] bg-[#fdecec] p-3 text-[#8f1d23]"><Icon name="alert" size={18} /><span className="font-semibold">{bad.length} câu cần kiểm tra:</span>{bad.slice(0, 8).map((b) => <button key={b} onClick={() => setN(b)} className="min-h-8 rounded-full bg-white px-3 font-semibold underline">Câu {b}</button>)}{bad.length > 8 && <span>và {bad.length - 8} câu khác</span>}</div>}
    <div className="grid items-start gap-5 md:grid-cols-[272px_minmax(0,1fr)]">
      <QuestionGrid m={m} n={n} setN={setN}
        mark={(x) => ({ cls: issues.has(x) ? 'border-[#b42329] bg-[#fdecec] text-[#8f1d23]' : undefined, dot: dirtyNums.has(x) ? 'bg-[#c77700]' : undefined, label: `${issues.has(x) ? ', có lỗi' : ''}${dirtyNums.has(x) ? ', chưa lưu' : ''}` })}
        legend={<><span className="flex items-center gap-2"><span className="size-2 rounded-full bg-[#b42329]" />Câu có lỗi nội dung</span><span className="flex items-center gap-2"><span className="size-2 rounded-full bg-[#c77700]" />Có thay đổi chưa lưu</span></>} />
      <section className={`${panel} min-w-0 p-5 sm:p-6`} aria-label={`Chỉnh sửa câu ${n}`}>
        <h2 className="mb-4 text-lg font-bold">Câu {n} <span className="text-sm font-medium text-muted">· Part {q.part}</span></h2>
        <fieldset disabled={locked || saving} className="grid gap-5">
          {group && <div className="grid gap-3 rounded-lg border border-line bg-canvas p-4">
            <div><p className="font-semibold">Bài đọc của nhóm (câu {m.membersOf(n)[0]}–{m.membersOf(n).at(-1)})</p><p className="mt-1 text-sm text-muted" lang="en">{group.label}</p></div>
            {[...group.passages].sort((a, b) => a.order - b.order).map((p) => <label key={p.order} className="grid gap-2 font-semibold">{group.passages.length > 1 ? `Văn bản ${p.order} · ` : ''}{p.kind}{p.image && <span className="text-sm font-normal text-muted">Hình ảnh: {p.image}</span>}<textarea lang="en" rows={8} className={area(errOf('passage').length > 0)} value={groupBody(group.groupId, p.order)} onChange={(e) => updatePassage(p.order, e.target.value)} /></label>)}
            <ErrLine list={errOf('passage')} />
            {isP6 && <p className="text-sm text-muted">Bài đọc Part 6 phải giữ các chỗ trống ({m.membersOf(n).join('), (')}).</p>}
          </div>}
          <div><label className="grid gap-2 font-semibold">Nội dung câu hỏi
            <textarea lang="en" rows={3} disabled={isP6 || locked} aria-invalid={errOf('stem').length > 0 || undefined} className={area(errOf('stem').length > 0)} value={isP6 ? '' : d.stem} placeholder={isP6 ? 'Part 6 không có nội dung câu hỏi' : 'Nhập nội dung câu hỏi'} onChange={(e) => update({ stem: e.target.value })} /></label>
            {isP6 && <p className="mt-2 flex items-center gap-2 text-sm text-muted"><Icon name="lock" size={14} />Part 6 không có nội dung câu hỏi – sinh viên chọn phương án điền vào chỗ trống ({n}) trong bài đọc.</p>}
            <ErrLine list={errOf('stem')} /></div>
          <div className="grid gap-2"><p className="mb-1 font-semibold">Đáp án · chọn một đáp án đúng</p>
            {d.options.map((o, i) => { const oe = errOf(`opt${i}`); return <div key={o.code}><div className="flex items-center gap-2"><label className={`grid size-11 shrink-0 place-items-center rounded-lg ${errOf('correct').length ? 'bg-[#fdecec]' : 'bg-canvas'}`}><input aria-label={`Đánh dấu ${o.code} là đáp án đúng`} type="radio" name={`correct-${n}`} className="size-4 accent-brand" checked={o.isCorrect} onChange={() => update({ options: d.options.map((p, j) => ({ ...p, isCorrect: i === j })) })} /></label>
              <label className="flex flex-1 items-center gap-2 font-semibold">{o.code}<input lang="en" aria-label={`Nội dung phương án ${o.code}`} aria-invalid={oe.length > 0 || undefined} className={`${field} ${oe.length ? '!border-[#b42329] !bg-[#fff5f5]' : ''}`} value={o.body} onChange={(e) => update({ options: d.options.map((p, j) => (j === i ? { ...p, body: e.target.value } : p)) })} /></label></div>
              {oe.map((e) => <p key={e.msg} className="ml-[52px] mt-1 flex items-center gap-2 font-semibold text-[#b42329]"><Icon name="alert" size={16} />{e.msg}</p>)}</div> })}
            <ErrLine list={errOf('correct')} />
          </div>
          <div><label className="grid gap-2 font-semibold">Gợi ý<textarea rows={2} className={area(errOf('hint').length > 0)} value={d.hint} onChange={(e) => update({ hint: e.target.value })} /></label><ErrLine list={errOf('hint')} /></div>
          <div className="divide-y divide-line rounded-lg border border-line px-3">
            <Toggle disabled={locked || isP6} label="Cho phép hoán vị câu hỏi" note={isP6 ? 'Part 6 không cho đảo câu (chỗ trống gắn với vị trí trong bài đọc).' : 'Nhóm Part 7 được đảo cùng nhau.'} checked={isP6 ? false : d.shuffleQuestion} onChange={(v) => update({ shuffleQuestion: v })} />
            <Toggle disabled={locked} label="Cho phép hoán vị đáp án" checked={d.shuffleOptions} onChange={(v) => update({ shuffleOptions: v })} />
          </div>
        </fieldset>
        {drafts.has(n) && !isP6 && <p className="mt-3 text-sm text-muted">Bản đã lưu: {short(saved.stem, 100)}</p>}
      </section>
    </div>
    {blocker.state === 'blocked' && <Modal title="Rời trang khi chưa lưu?" close={() => blocker.reset()}><p className="mb-5 text-muted">Bạn có {dirtyCount} thay đổi chưa lưu. Nếu rời trang, các thay đổi này sẽ mất.</p><div className="flex flex-wrap justify-end gap-2"><Button kind="secondary" onClick={() => blocker.reset()}>Ở lại</Button><Button kind="danger" onClick={() => blocker.proceed()}>Bỏ thay đổi và rời đi</Button></div></Modal>}
  </>
}
