import { useMemo, useState } from 'react'
import { displayOrder, groupOf, part, passageKind, statuses, type Exam } from '../lib'
import { matchesTerm, PassageView, QuestionBlock, QuestionEditor } from '../question'
import { useApp } from '../store'
import { Badge, Button, Empty, Header, Icon, Tabs, Toggle, field, panel } from '../ui'

type Tab = 'preview' | 'edit' | 'session'

export default function ExamDetail() {
  const a = useApp(); const { exam, page, isStaged } = a
  if (!exam) return <section className={panel}><Empty title="Chưa có đề thi" text="Hãy tải một đề thi từ file Word để xem chi tiết." action={<Button onClick={a.startUpload}><Icon name="plus" size={18} />Tải đề thi mới</Button>} /></section>
  const tab = page as Tab
  const flagged = a.flaggedNums(exam.id)
  const jumpFlag = () => { if (!flagged.length) { a.notify('Chưa có câu nào được đánh dấu cần sửa.', 'info'); return } a.setQ(flagged.find((n) => n > a.q) ?? flagged[0]); if (tab !== 'preview') a.openExam(exam.id, 'preview', flagged.find((n) => n > a.q) ?? flagged[0]) }
  return <>
    <Header
      title={<span className="flex flex-wrap items-center gap-3">{exam.name}<Badge status={exam.status} /></span>}
      description={<span className="flex items-center gap-2"><Icon name="clock" size={16} />100 câu hỏi · {exam.minutes} phút{isStaged && ' · Chưa lưu vào hệ thống'}</span>}
      action={tab === 'preview' ? <div className="flex flex-wrap items-center gap-2">
        <button onClick={jumpFlag} className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 font-semibold ${flagged.length ? 'border-[#e6c27a] bg-[#fff1d6] text-[#7a4a05]' : 'border-[#c9d3e3] bg-white text-muted'}`}><Icon name="flag" size={16} />{flagged.length} câu cần sửa</button>
        <Button kind="secondary" disabled={isStaged} title={isStaged ? 'Hãy lưu đề vào hệ thống trước' : undefined} onClick={() => a.openExam(exam.id, 'edit')}><Icon name="edit" size={17} />Chỉnh sửa</Button>
        {isStaged ? <Button onClick={a.saveStaged}><Icon name="save" size={17} />Lưu vào hệ thống</Button> : exam.status === 'Nháp' ? <Button onClick={() => a.openPublish(exam.id)}><Icon name="send" size={17} />Xuất bản đề thi</Button> : <Button onClick={() => { a.setStatsId(exam.id); a.go('stats') }}><Icon name="chart" size={17} />Xem thống kê</Button>}
      </div> : undefined}
    />
    <Tabs label="Chi tiết đề thi" value={tab} onChange={(t) => a.openExam(exam.id, t)} items={[{ id: 'preview', label: 'Xem trước' }, { id: 'edit', label: 'Chỉnh sửa', disabled: isStaged }, { id: 'session', label: 'Ca thi', disabled: isStaged }]} />
    {tab === 'preview' && <PreviewTab exam={exam} />}
    {tab === 'edit' && <EditTab exam={exam} />}
    {tab === 'session' && <SessionTab key={exam.id} exam={exam} />}
  </>
}

function PreviewTab({ exam }: { exam: Exam }) {
  const a = useApp()
  const [term, setTerm] = useState('')
  const [showAnswers, setShowAnswers] = useState(true)
  const [shuffle, setShuffle] = useState(false)
  const display = useMemo(() => displayOrder(shuffle), [shuffle])
  const posOf = (n: number) => display.indexOf(n) + 1
  const matches = display.filter((n) => matchesTerm(a.effQ(exam.id, n), term))
  const matchSet = new Set(matches)
  const flagged = new Set(a.flaggedNums(exam.id))
  const nextMatch = () => { if (!matches.length) return; const cur = posOf(a.q); a.setQ(matches.find((n) => posOf(n) > cur) ?? matches[0]) }
  const g = groupOf(a.q); const p = part(a.q)
  const members = display.filter((n) => n >= g.start && n <= g.end)
  const qn = a.effQ(exam.id, a.q)
  const parts: [number, number, number][] = [[5, 0, 30], [6, 30, 46], [7, 46, 100]]
  const seg = (on: boolean) => `min-h-11 px-3 font-semibold ${on ? 'bg-brand text-white' : 'bg-white text-ink hover:bg-canvas'}`
  return <>
    <section className={`${panel} flex flex-wrap items-center gap-3 p-4`} aria-label="Công cụ xem trước">
      <div className="flex min-w-[220px] flex-1 items-center gap-2 rounded-lg border border-[#c9d3e3] px-3 text-muted focus-within:ring-2 focus-within:ring-brand"><Icon name="search" size={17} /><input aria-label="Tìm kiếm trong đề" placeholder="Tìm kiếm trong đề (kiểm tra chính tả)..." value={term} onChange={(e) => setTerm(e.target.value)} className="min-h-11 w-full min-w-0 text-ink outline-none focus-visible:outline-none" /></div>
      {term.trim() && <><span role="status" className="font-medium text-muted">{matches.length ? `${matches.length} câu có kết quả` : 'Không tìm thấy'}</span><Button kind="secondary" disabled={!matches.length} onClick={nextMatch}>Kết quả tiếp<Icon name="right" size={15} /></Button></>}
      <div role="group" aria-label="Hiển thị đáp án" className="flex overflow-hidden rounded-lg border border-[#c9d3e3]"><button aria-pressed={showAnswers} onClick={() => setShowAnswers(true)} className={seg(showAnswers)}>Hiển thị đáp án đúng</button><button aria-pressed={!showAnswers} onClick={() => setShowAnswers(false)} className={`${seg(!showAnswers)} border-l border-[#c9d3e3]`}>Ẩn đáp án</button></div>
      <div className="min-w-[210px]"><Toggle label="Xem chế độ hoán vị" checked={shuffle} onChange={setShuffle} /></div>
    </section>
    {shuffle && <div role="status" className="flex items-center gap-2 rounded-lg border border-[#b9cdfb] bg-[#eaf0ff] p-3 font-medium text-[#173f9f]"><Icon name="shuffle" size={18} />Đang xem bản hoán vị minh họa: thứ tự câu và đáp án mỗi sinh viên nhận được sẽ khác nhau. Đoạn văn Part 6/7 được giữ nguyên nhóm câu hỏi.</div>}
    <div className="grid items-start gap-5 md:grid-cols-[272px_minmax(0,1fr)]">
      <section className={`${panel} p-4`} aria-label="Danh sách câu hỏi"><h2 className="text-lg font-bold">Danh sách câu hỏi</h2>
        <div className="mt-3 flex gap-1 rounded-lg bg-canvas p-1">{[5, 6, 7].map((n) => <button key={n} aria-pressed={p === n} className={`min-h-11 flex-1 rounded-md text-sm font-semibold ${n === p ? 'bg-white text-brand shadow-sm' : 'text-muted hover:text-brand'}`} onClick={() => a.setQ(display[n === 5 ? 0 : n === 6 ? 30 : 46])}>Part {n}</button>)}</div>
        <div className="mt-4 max-h-[520px] space-y-4 overflow-auto pr-1">{parts.map(([pn, s, e]) => <details key={pn} open={pn === p}><summary className="min-h-11 rounded-md py-2 font-semibold">Part {pn} <span className="font-normal text-muted">· {e - s} câu</span></summary><div className="grid grid-cols-[repeat(auto-fill,minmax(44px,1fr))] gap-1.5">{display.slice(s, e).map((n, i) => <button key={n} onClick={() => a.setQ(n)} aria-current={a.q === n ? 'true' : undefined} title={shuffle ? `Câu gốc ${n}` : undefined} aria-label={`Câu ${s + i + 1}${flagged.has(n) ? ', cần sửa' : ''}${matchSet.has(n) ? ', có kết quả tìm kiếm' : ''}`} className={`relative min-h-11 rounded-lg border font-semibold ${a.q === n ? 'border-brand bg-brand text-white' : matchSet.has(n) ? 'border-[#0a7a6c] bg-[#d9f5ee] text-[#0a4f45] ring-2 ring-[#0a7a6c]' : 'border-[#c9d3e3] bg-white text-ink hover:border-brand'}`}>{s + i + 1}{flagged.has(n) && <span className="absolute right-1 top-1 size-2 rounded-full bg-[#d4262e] ring-1 ring-white" />}</button>)}</div></details>)}</div>
        <p className="mt-3 flex items-center gap-2 text-xs text-muted"><span className="size-2 rounded-full bg-[#d4262e]" />Câu được đánh dấu cần sửa</p>
      </section>
      <section className="grid min-w-0 gap-4" aria-label={`Nội dung câu ${posOf(a.q)}`}>
        {p === 5 ? <div className={`${panel} p-5 sm:p-6`}><QuestionBlock examId={exam.id} n={a.q} label={posOf(a.q)} term={term} showAnswer={showAnswers} shuffled={shuffle} /></div>
        : <div className="grid items-start gap-4 lg:grid-cols-2">
          <div className={`${panel} p-4 lg:sticky lg:top-4`}><h2 className="mb-3 font-bold">Đoạn văn · câu {posOf(members[0])}–{posOf(members.at(-1)!)}{!!passageKind(a.q) && <span className="ml-2 text-sm font-medium text-muted">({passageKind(a.q) === 'email' ? 'email' : passageKind(a.q) === 'image' ? 'hình ảnh' : 'văn bản'})</span>}</h2><PassageView n={a.q} qn={qn} term={term} /></div>
          <div className="grid gap-3">{members.map((n) => <div key={n} className={n === a.q ? 'rounded-xl ring-2 ring-brand ring-offset-2' : ''} onClick={() => a.setQ(n)}><QuestionBlock examId={exam.id} n={n} label={posOf(n)} term={term} showAnswer={showAnswers} shuffled={shuffle} /></div>)}</div>
        </div>}
        <div className="flex justify-between gap-2"><Button kind="secondary" disabled={posOf(a.q) === 1} onClick={() => a.setQ(display[posOf(a.q) - 2])}><Icon name="left" size={15} />Câu trước</Button><Button kind="secondary" disabled={posOf(a.q) === 100} onClick={() => a.setQ(display[posOf(a.q)])}>Câu tiếp<Icon name="right" size={15} /></Button></div>
      </section>
    </div>
  </>
}

function EditTab({ exam }: { exam: Exam }) {
  const a = useApp(); const n = a.q
  const qn = a.effQ(exam.id, n); const saved = a.savedQ(exam.id, n)
  const errs = a.issues[n] ?? []
  const modified = a.dirtyKeys.includes(`${exam.id}-${n}`)
  const hist = a.history[exam.id] ?? (exam.id === 8 || exam.id === 1 ? undefined : undefined)
  const historyList = hist ?? [{ time: '21/12/2026 13:00', note: 'Sửa câu 45 (Part 6)' }, { time: '20/12/2026 09:30', note: 'Import đề từ file Word' }]
  const bad = Object.keys(a.issues).map(Number)
  const dirtyNums = new Set(a.dirtyKeys.map((k) => Number(k.split('-')[1])))
  const L = a.locked
  const msg = (kinds: string[]) => errs.filter((e) => kinds.includes(e.kind))
  const textErr = msg(['empty-text', 'duplicate'])
  const noCorrect = msg(['no-correct'])
  const parts: [number, number, number][] = [[5, 1, 30], [6, 31, 46], [7, 47, 100]]
  return <>
    {L && <div role="status" className="flex items-center gap-3 rounded-lg border border-[#e6c27a] bg-[#fff6e0] p-4 font-semibold text-[#6b3f04]"><Icon name="lock" />{a.isStaged ? 'Đề chưa được lưu vào hệ thống. Hãy lưu trước khi chỉnh sửa.' : 'Đề đã xuất bản, không thể chỉnh sửa'}</div>}
    <section className={`${panel} flex flex-wrap items-center justify-between gap-3 p-4`}>
      <div className="flex flex-wrap items-center gap-3" aria-live="polite">
        {a.dirty ? <span className="inline-flex min-h-8 items-center gap-2 rounded-full bg-[#fff1d6] px-3 font-semibold text-[#7a4a05]"><span className="size-2 rounded-full bg-[#c77700]" />Đã chỉnh sửa chưa lưu ({a.dirtyKeys.length} câu)</span> : <span className="inline-flex min-h-8 items-center gap-2 rounded-full bg-canvas px-3 font-semibold text-muted"><Icon name="check" size={14} />Mọi thay đổi đã được lưu</span>}
        <span className="flex items-center gap-2 text-muted"><Icon name="history" size={16} />Sửa lần cuối: {historyList[0].time}</span>
      </div>
      <div className="flex flex-wrap gap-2"><Button kind="secondary" disabled={L || !modified} onClick={() => a.undoDraft(n)}><Icon name="undo" size={17} />Hoàn tác</Button><Button disabled={L || !a.dirty} onClick={() => a.saveDrafts()}><Icon name="save" size={17} />Lưu thay đổi</Button></div>
    </section>
    {bad.length > 0 && <div role="status" className="flex flex-wrap items-center gap-2 rounded-lg border border-[#e7b3b6] bg-[#fdecec] p-3 text-[#8f1d23]"><Icon name="alert" size={18} /><span className="font-semibold">{bad.length} câu cần kiểm tra:</span>{bad.slice(0, 8).map((b) => <button key={b} onClick={() => a.setQ(b)} className="min-h-8 rounded-full bg-white px-3 font-semibold underline">Câu {b}</button>)}{bad.length > 8 && <span>và {bad.length - 8} câu khác</span>}</div>}
    <div className="grid items-start gap-5 md:grid-cols-[272px_minmax(0,1fr)]">
      <section className={`${panel} p-4`} aria-label="Danh sách câu hỏi"><h2 className="text-lg font-bold">Danh sách câu hỏi</h2>
        <div className="mt-3 max-h-[560px] space-y-3 overflow-auto pr-1">{parts.map(([pn, s, e]) => <details key={pn} open={pn === part(n)}><summary className="min-h-11 py-2 font-semibold">Part {pn} <span className="font-normal text-muted">· {e - s + 1} câu</span></summary><div className="grid grid-cols-[repeat(auto-fill,minmax(44px,1fr))] gap-1.5">{Array.from({ length: e - s + 1 }, (_, i) => s + i).map((c) => <button key={c} onClick={() => a.setQ(c)} aria-current={n === c ? 'true' : undefined} aria-label={`Câu ${c}${a.issues[c] ? ', có lỗi' : ''}${dirtyNums.has(c) ? ', chưa lưu' : ''}`} className={`relative min-h-11 rounded-lg border font-semibold ${n === c ? 'border-brand bg-brand text-white' : a.issues[c] ? 'border-[#b42329] bg-[#fdecec] text-[#8f1d23]' : 'border-[#c9d3e3] bg-white hover:border-brand'}`}>{c}{dirtyNums.has(c) && <span className="absolute right-1 top-1 size-2 rounded-full bg-[#c77700] ring-1 ring-white" />}</button>)}</div></details>)}</div>
        <p className="mt-3 grid gap-1 text-xs text-muted"><span className="flex items-center gap-2"><span className="size-2 rounded-full bg-[#b42329]" />Câu có lỗi nội dung</span><span className="flex items-center gap-2"><span className="size-2 rounded-full bg-[#c77700]" />Có thay đổi chưa lưu</span></p>
      </section>
      <div className="grid min-w-0 gap-5">
        <section className={`${panel} p-5 sm:p-6`}>
          <h2 className="mb-4 text-lg font-bold">Câu {n} <span className="text-sm font-medium text-muted">· Part {part(n)}</span></h2>
          <div className="grid gap-5" key={`${exam.id}-${n}-${a.editVersion}`}>
            {part(n) > 5 && <QuestionEditor label={passageKind(n) === 'image' ? 'Đoạn văn (nội dung hình ảnh)' : 'Đoạn văn'} text={qn.passage ?? ''} rich={qn.passageRich} disabled={L} change={(passage, passageRich) => a.updateDraft(n, { passage, passageRich })} />}
            <div><QuestionEditor label="Nội dung câu hỏi" text={qn.text} rich={qn.rich} disabled={L} invalid={textErr.length > 0} describedBy="err-text" change={(text, rich) => a.updateDraft(n, { text, rich })} />
              <div id="err-text" aria-live="polite">{textErr.map((e) => <p key={e.msg} className="mt-2 flex items-center gap-2 font-semibold text-[#b42329]"><Icon name="alert" size={16} />{e.msg}</p>)}</div></div>
            <fieldset className="grid gap-2" aria-describedby="err-correct" disabled={L}><legend className="mb-2 font-semibold">Đáp án · chọn một đáp án đúng</legend>
              {qn.answers.map((ans, i) => { const empty = errs.some((e) => e.kind === 'empty-option' && e.opt === i); return <div key={i}><div className="flex items-center gap-2"><label className={`grid size-11 shrink-0 place-items-center rounded-lg ${noCorrect.length ? 'bg-[#fdecec]' : 'bg-canvas'}`}><input aria-label={`Đánh dấu ${'ABCD'[i]} là đáp án đúng`} type="radio" name="correct" className="size-4 accent-brand" checked={qn.correct === i} onChange={() => a.updateDraft(n, { correct: i })} /></label>
                <label className="flex flex-1 items-center gap-2 font-semibold">{'ABCD'[i]}<input aria-label={`Nội dung đáp án ${'ABCD'[i]}`} aria-invalid={empty || undefined} className={`${field} ${empty ? '!border-[#b42329] !bg-[#fff5f5]' : ''}`} value={ans} onChange={(e) => a.updateDraft(n, { answers: qn.answers.map((v, j) => (j === i ? e.target.value : v)) })} /></label></div>
                {empty && <p className="ml-[52px] mt-1 flex items-center gap-2 font-semibold text-[#b42329]"><Icon name="alert" size={16} />Thiếu đáp án {'ABCD'[i]}</p>}</div> })}
              <div id="err-correct" aria-live="polite">{noCorrect.map((e) => <p key={e.msg} className="flex items-center gap-2 font-semibold text-[#b42329]"><Icon name="alert" size={16} />{e.msg}</p>)}</div>
            </fieldset>
            <label className="grid gap-2 font-semibold">Gợi ý<textarea disabled={L} className={field} rows={2} value={qn.hint} onChange={(e) => a.updateDraft(n, { hint: e.target.value })} /></label>
            <div className="divide-y divide-line rounded-lg border border-line px-3"><Toggle disabled={L} label="Cho phép hoán vị câu hỏi" checked={qn.shuffleQ} onChange={(v) => a.updateDraft(n, { shuffleQ: v })} /><Toggle disabled={L} label="Cho phép hoán vị đáp án" checked={qn.shuffleA} onChange={(v) => a.updateDraft(n, { shuffleA: v })} /></div>
          </div>
          {modified && <p className="mt-3 text-sm text-muted">Bản đã lưu: {saved.text.slice(0, 80)}{saved.text.length > 80 ? '…' : ''}</p>}
        </section>
        <section className={`${panel} p-5`}><h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><Icon name="history" size={18} />Lịch sử chỉnh sửa</h2>
          <ol className="grid gap-2">{historyList.map((h, i) => <li key={i} className="flex flex-wrap items-center gap-x-3 rounded-lg bg-canvas px-3 py-2"><span className="font-semibold">{i === 0 ? 'Sửa lần cuối: ' : ''}{h.time}</span><span className="text-muted">{h.note} · GV. Nguyễn Ngọc Hoàn</span></li>)}</ol></section>
      </div>
    </div>
  </>
}

function SessionTab({ exam }: { exam: Exam }) {
  const a = useApp()
  const [start, setStart] = useState(exam.opening); const [end, setEnd] = useState(exam.closing)
  const [minutes, setMinutes] = useState(exam.minutes); const [sq, setSq] = useState(exam.shuffleQ); const [sa, setSa] = useState(exam.shuffleA)
  const frozen = exam.status === 'Đang thi' || exam.status === 'Đã đóng'
  const invalid = !!start && !!end && end <= start
  const idx = statuses.indexOf(exam.status)
  const save = () => {
    if (invalid) { a.notify('Thời gian kết thúc phải sau thời gian bắt đầu.', 'error'); return }
    if (!minutes || minutes < 1) { a.notify('Thời lượng phải lớn hơn 0 phút.', 'error'); return }
    a.updateExam(exam.id, { opening: start, closing: end, minutes, shuffleQ: sq, shuffleA: sa }); a.notify('Đã lưu cấu hình ca thi.')
  }
  return <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]" data-frame="GV/ExamDetail/Session">
    <section className={`${panel} p-5 sm:p-6`}><h2 className="text-lg font-bold">Cấu hình ca thi</h2><p className="mt-1 text-muted">Thiết lập thời gian mở/đóng và cách xáo trộn đề cho sinh viên.</p>
      {frozen && <p className="mt-4 flex items-center gap-2 rounded-lg bg-canvas p-3 font-medium"><Icon name="lock" size={16} />Ca thi {exam.status === 'Đang thi' ? 'đang diễn ra' : 'đã đóng'}, không thể thay đổi cấu hình.</p>}
      <form className="mt-5 grid gap-4" onSubmit={(e) => { e.preventDefault(); save() }}>
        <div className="grid gap-4 sm:grid-cols-2"><label className="grid min-w-0 gap-2 font-semibold">Thời gian bắt đầu<input type="datetime-local" disabled={frozen} className={`${field} min-w-0`} value={start} onChange={(e) => setStart(e.target.value)} /></label>
          <label className="grid min-w-0 gap-2 font-semibold">Thời gian kết thúc<input type="datetime-local" disabled={frozen} aria-invalid={invalid || undefined} className={`${field} min-w-0 ${invalid ? '!border-[#b42329]' : ''}`} value={end} onChange={(e) => setEnd(e.target.value)} /></label></div>
        {invalid && <p role="alert" className="flex items-center gap-2 font-semibold text-[#b42329]"><Icon name="alert" size={16} />Thời gian kết thúc phải sau thời gian bắt đầu.</p>}
        <label className="grid gap-2 font-semibold sm:max-w-[240px]">Thời lượng (phút)<input type="number" min={1} max={300} disabled={frozen} className={field} value={minutes || ''} onChange={(e) => setMinutes(Number(e.target.value))} /></label>
        <div className="divide-y divide-line rounded-lg border border-line px-4"><Toggle disabled={frozen} label="Hoán vị câu hỏi" checked={sq} onChange={setSq} /><Toggle disabled={frozen} label="Hoán vị đáp án" checked={sa} onChange={setSa} /></div>
        <div><Button type="submit" disabled={frozen}><Icon name="save" size={17} />Lưu cấu hình ca thi</Button></div>
      </form></section>
    <div className="grid gap-5">
      <section className={`${panel} p-5`}><h2 className="text-lg font-bold">Quy trình trạng thái</h2>
        <ol className="mt-4 grid gap-3">{statuses.map((s, i) => <li key={s} aria-current={i === idx ? 'step' : undefined} className="flex items-center gap-3"><span className={`grid size-7 place-items-center rounded-full text-xs font-bold ${i < idx ? 'bg-[#0e7a52] text-white' : i === idx ? 'bg-brand text-white' : 'bg-[#e3e8f1] text-muted'}`}>{i < idx ? <Icon name="check" size={14} /> : i + 1}</span><Badge status={s} ring={i === idx} />{i === idx && <span className="text-sm font-semibold text-brand">Hiện tại</span>}</li>)}</ol></section>
      <section className={`${panel} p-5`}><h2 className="text-lg font-bold">Hành động</h2>
        <div className="mt-3 grid gap-3">
          {exam.status === 'Nháp' && <><p className="text-muted">Xuất bản để cho phép sinh viên truy cập khi đến giờ mở ca thi.</p><Button onClick={() => a.openPublish(exam.id)}><Icon name="send" size={17} />Xuất bản đề thi</Button></>}
          {exam.status === 'Đã xuất bản' && <><p className="text-muted">Đề đã xuất bản. Bạn có thể bắt đầu ca thi ngay hoặc chờ đến giờ mở.</p><Button onClick={() => { a.setStatus(exam.id, 'Đang thi'); a.notify('Ca thi đã bắt đầu. Trạng thái: Đang thi.') }}><Icon name="clock" size={17} />Bắt đầu ca thi ngay</Button><Button kind="danger" onClick={() => a.askClose(exam.id)}>Đóng ca thi</Button></>}
          {exam.status === 'Đang thi' && <><p className="text-muted">Sinh viên đang làm bài. Đóng ca thi sẽ chặn các lượt làm bài mới.</p><Button kind="danger" onClick={() => a.askClose(exam.id)}>Đóng ca thi</Button></>}
          {exam.status === 'Đã đóng' && <><p className="text-muted">Ca thi đã đóng. Xem kết quả trong trang thống kê.</p><Button onClick={() => { a.setStatsId(exam.id); a.go('stats') }}><Icon name="chart" size={17} />Xem thống kê</Button></>}
        </div></section>
    </div>
  </div>
}
