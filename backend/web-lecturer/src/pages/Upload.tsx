// Tải đề từ file Word – 4 trạng thái: mặc định, đang kiểm tra, lỗi, thành công.
// Tên đề và thời gian đọc từ thẻ [..._BEGIN] / [..._TIME] trong file (không nhập tay). Mọi kiểm tra do server làm.
import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { importExam, type ExamError, type ImportResult } from '../api'
import { useExamActions } from '../components/ExamActions'
import { fmt } from '../format'
import { Button, Header, Icon, TableWrap, panel, td, th } from '../ui'

type Phase = 'idle' | 'checking' | 'error' | 'success'

const tags: [string, string, string][] = [
  ['BEGIN', 'Tên đề (ghi sau thẻ)', 'Bắt buộc'],
  ['TIME', 'Thời gian làm bài, phải là 75', 'Bắt buộc'],
  ['INSTRUCTIONS', 'Hướng dẫn chung của đề', 'Bắt buộc'],
  ['PART / DIRECTIONS', 'Số Part (5, 6, 7) và chỉ dẫn của Part', 'Bắt buộc'],
  ['GROUP … END_GROUP', 'Nhóm câu Part 6/7, ví dụ “Questions 131-134 refer to …”', 'Bắt buộc với Part 6, 7'],
  ['PASSAGE', 'Loại văn bản ở dòng thẻ, nội dung ở các đoạn sau', 'Bắt buộc với Part 6, 7'],
  ['Q', 'Số câu, liên tiếp 101–200', 'Bắt buộc'],
  ['TEXT', 'Nội dung câu hỏi (Part 6 không có)', 'Part 5, 7'],
  ['A / B / C / D', 'Bốn phương án, không trùng nhau', 'Bắt buộc'],
  ['KEY', 'Đáp án đúng: A, B, C hoặc D', 'Bắt buộc'],
  ['HINT', 'Gợi ý / giải thích (kết thúc một câu)', 'Bắt buộc'],
  ['SHUFFLE_Q / SHUFFLE_A', '1 = cho hoán vị câu / phương án, 0 = giữ nguyên', 'Bắt buộc'],
  ['STOP / END', 'Lời kết và kết thúc đề', 'Bắt buộc'],
]
const example = `[2380600702_Q] 101
[2380600702_TEXT] The office will be closed _____ the national holiday.
[2380600702_A] during
[2380600702_B] among
[2380600702_C] except
[2380600702_D] until
[2380600702_KEY] A
[2380600702_HINT] "During" diễn tả sự việc xảy ra trong một khoảng thời gian.
[2380600702_SHUFFLE_Q] 1
[2380600702_SHUFFLE_A] 1`

const csvCell = (v: string) => `"${v.replace(/"/g, '""')}"`

export default function Upload() {
  const navigate = useNavigate()
  const [phase, setPhase] = useState<Phase>('idle')
  const [file, setFile] = useState<File | null>(null)
  const [pickError, setPickError] = useState('')
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [filter, setFilter] = useState('all')
  const [drag, setDrag] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const abortRef = useRef<() => void>(() => {})
  const actions = useExamActions((mode, exam) => { if (mode === 'publish') navigate(`/exams/${exam.examId}/session`) })

  const receive = (f?: File | null) => {
    if (!f || phase === 'checking') return
    setPickError('')
    if (!/\.docx$/i.test(f.name)) { setFile(null); setPickError('Chỉ nhận file Word .docx. Hãy chọn lại file.'); return }
    setFile(f)
  }
  const reset = () => { setPhase('idle'); setFile(null); setResult(null); setFilter('all'); setProgress(0); setPickError(''); if (input.current) input.current.value = '' }

  const start = async () => {
    if (!file) { setPickError('Vui lòng chọn một file .docx.'); return }
    setPhase('checking'); setProgress(0); setResult(null)
    const job = importExam(file, setProgress)
    abortRef.current = job.abort
    try {
      const r = await job.promise
      setResult(r)
      setPhase(r.success ? 'success' : 'error')
    } catch (e) {
      setResult({ success: false, message: e instanceof Error ? e.message : 'Không gửi được file.', examId: null, summary: null, errors: [] })
      setPhase('error')
    }
  }

  const errors = result?.errors ?? []
  const groups = useMemo(() => {
    const m = new Map<string, ExamError[]>()
    for (const e of errors) m.set(e.typeLabel, [...(m.get(e.typeLabel) ?? []), e])
    return [...m.entries()]
  }, [errors])
  const shownGroups = filter === 'all' ? groups : groups.filter(([t]) => t === filter)
  const exportErrors = () => {
    const rows = [['Vị trí', 'Loại lỗi', 'Mô tả'], ...errors.map((e) => [e.position, e.typeLabel, e.message])]
    const blob = new Blob(['\ufeff' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `loi-import-${(file?.name ?? 'de').replace(/\.docx$/i, '')}.csv`; a.click(); URL.revokeObjectURL(a.href)
  }
  const s = result?.summary

  return <>
    <Header title="Tải đề thi từ file Word" description="Thêm đề TOEIC Reading gồm 100 câu hỏi (101–200) từ file .docx." action={<Button kind="secondary" onClick={() => navigate('/exams')}><Icon name="left" size={17} />Danh sách đề</Button>} />
    <details className={`${panel} group w-full max-w-4xl`}>
      <summary className="flex min-h-14 items-center gap-3 rounded-xl px-5 py-2 font-semibold"><span className="grid size-9 place-items-center rounded-lg bg-[#eaf0ff] text-brand"><Icon name="info" size={18} /></span>Hướng dẫn định dạng file<span className="ml-auto text-muted transition group-open:rotate-180"><Icon name="chevron" size={18} /></span></summary>
      <div className="grid gap-4 border-t border-line p-5">
        <p className="text-muted">Mỗi thẻ có dạng <strong className="text-ink">[MSSV_TÊN]</strong>, ví dụ <code className="rounded bg-canvas px-1">[2380600702_Q]</code>. Mọi thẻ trong một file phải dùng cùng một mã. Các dấu <code className="rounded bg-canvas px-1">[1]</code>…<code className="rounded bg-canvas px-1">[4]</code> trong bài đọc không phải thẻ. Đề gồm Part 5 (101–130), Part 6 (131–146, 4 bài đọc × 4 chỗ trống) và Part 7 (147–200).</p>
        <pre className="overflow-x-auto rounded-lg bg-[#14213d] p-4 text-sm leading-7 text-[#e6edff]" tabIndex={0} aria-label="Ví dụ định dạng thẻ"><code>{example}</code></pre>
        <TableWrap label="Danh sách thẻ"><table className="w-full min-w-[560px]"><thead className="bg-canvas"><tr>{['Thẻ', 'Ý nghĩa', 'Yêu cầu'].map((t) => <th key={t} className={th}>{t}</th>)}</tr></thead><tbody className="divide-y divide-line">{tags.map((t) => <tr key={t[0]}><td className={`${td} whitespace-nowrap font-mono text-sm`}>{t[0]}</td><td className={td}>{t[1]}</td><td className={`${td} whitespace-nowrap ${t[2] === 'Bắt buộc' ? 'font-semibold' : 'text-muted'}`}>{t[2]}</td></tr>)}</tbody></table></TableWrap>
        <p className="text-muted">Nếu file sai định dạng (thiếu thẻ, thiếu đáp án, sai số thứ tự câu, trùng nội dung câu hỏi…), hệ thống hủy toàn bộ đề, không lưu gì vào CSDL và liệt kê đầy đủ lỗi để bạn sửa file.</p>
      </div>
    </details>

    <section className={`${panel} w-full max-w-4xl p-5 sm:p-6`}>
      {phase === 'checking' ? <div className="grid gap-4 py-5" role="status" aria-live="polite">
        <h2 className="text-lg font-bold">{progress < 100 ? 'Đang tải file lên…' : 'Đang kiểm tra định dạng…'}</h2>
        {progress < 100 ? <progress aria-label="Tiến độ tải lên" max={100} value={progress} className="h-3 w-full accent-brand" /> : <div className="h-3 w-full overflow-hidden rounded-full bg-[#dde4f0]"><div className="h-full w-1/3 animate-[slide_1.2s_ease-in-out_infinite] rounded-full bg-brand" /></div>}
        <p className="text-muted">{progress < 100 ? `${progress}% · ${file?.name}` : 'Máy chủ đang đọc từng đoạn văn: kiểm tra thẻ, số thứ tự, đáp án và nội dung trùng lặp…'}</p>
        <div><Button kind="secondary" onClick={() => abortRef.current()}><Icon name="x" size={17} />Hủy</Button></div>
      </div>

      : phase === 'error' ? <div className="grid gap-5">
        <div role="alert" className="flex items-start gap-3 rounded-lg border border-[#e7b3b6] bg-[#fdecec] p-4 font-semibold text-[#8f1d23]"><Icon name="alert" /><div>Import thất bại – toàn bộ dữ liệu không được lưu<p className="mt-1 font-medium">{errors.length ? `Phát hiện ${errors.length} lỗi trong file ${file?.name ?? ''}. Chưa lưu gì vào CSDL.` : `${result?.message ?? 'Không gửi được file.'} Chưa lưu gì vào CSDL.`}</p></div></div>
        {errors.length > 0 && <>
          <div role="group" aria-label="Lọc theo loại lỗi" className="flex flex-wrap gap-2">
            <button aria-pressed={filter === 'all'} onClick={() => setFilter('all')} className={`min-h-11 rounded-full border px-4 font-semibold ${filter === 'all' ? 'border-brand bg-brand text-white' : 'border-[#c9d3e3] bg-white hover:bg-canvas'}`}>Tất cả ({errors.length})</button>
            {groups.map(([t, list]) => <button key={t} aria-pressed={filter === t} onClick={() => setFilter(t)} className={`min-h-11 rounded-full border px-4 font-semibold ${filter === t ? 'border-brand bg-brand text-white' : 'border-[#c9d3e3] bg-white hover:bg-canvas'}`}>{t} ({list.length})</button>)}
          </div>
          <div className="rounded-lg border border-line"><TableWrap label="Danh sách lỗi import"><table className="w-full min-w-[560px]"><thead className="bg-canvas"><tr>{['Vị trí', 'Loại lỗi', 'Mô tả'].map((t) => <th key={t} className={th}>{t}</th>)}</tr></thead>
            {shownGroups.map(([t, list]) => <tbody key={t} className="divide-y divide-line border-t border-line">
              <tr className="bg-[#fbfcfe]"><th colSpan={3} scope="rowgroup" className="px-4 py-2 text-left text-sm font-bold text-[#8f1d23]">{t} · {list.length} lỗi</th></tr>
              {list.map((r, i) => <tr key={`${r.position}-${i}`} className="hover:bg-[#fff6f6]"><td className={`${td} whitespace-nowrap font-semibold`}>{r.position}</td><td className={`${td} whitespace-nowrap`}><span className="rounded-full bg-[#fdecec] px-2.5 py-1 text-xs font-semibold text-[#8f1d23]">{r.typeLabel}</span></td><td className={td}>{r.message}</td></tr>)}
            </tbody>)}
          </table></TableWrap></div>
        </>}
        <div className="flex flex-wrap items-center gap-2"><Button onClick={reset}><Icon name="upload" size={17} />Tải lại file</Button>{errors.length > 0 && <Button kind="secondary" onClick={exportErrors}><Icon name="download" size={17} />Xuất danh sách lỗi</Button>}<Button disabled describedBy="save-hint"><Icon name="save" size={17} />Lưu đề thi</Button></div>
        <p id="save-hint" className="text-muted">Chưa lưu gì vào CSDL. Đề chỉ được lưu khi file vượt qua toàn bộ kiểm tra – hãy sửa lỗi trong file Word rồi tải lại.</p>
      </div>

      : phase === 'success' && s && result?.examId ? <div className="grid gap-5">
        <div role="status" className="flex items-center gap-3 rounded-lg border border-[#8fd1b1] bg-[#e5f7ee] p-4 font-semibold text-[#0e5a3c]"><Icon name="checkCircle" /><div>Import thành công {s.totalQuestions} câu hỏi<p className="mt-1 font-medium">{result.message ?? 'Đã lưu đề ở trạng thái Nháp.'}</p></div></div>
        <dl className="grid gap-3 rounded-lg border border-line p-4 sm:grid-cols-[2fr_1fr_1fr]"><div><dt className="text-muted">Tên đề (thẻ BEGIN)</dt><dd className="mt-1 text-lg font-bold [overflow-wrap:anywhere]">{s.title}</dd></div><div><dt className="text-muted">Thời gian (thẻ TIME)</dt><dd className="mt-1 text-lg font-bold">{s.minutes} phút</dd></div><div><dt className="text-muted">Trạng thái</dt><dd className="mt-1 text-lg font-bold">Nháp</dd></div></dl>
        <div><h2 className="mb-3 text-lg font-bold">Tóm tắt theo Part</h2><div className="grid gap-3 sm:grid-cols-3">{([[5, s.part5Questions, '101–130'], [6, s.part6Questions, '131–146'], [7, s.part7Questions, '147–200']] as const).map(([p, n, r]) => <div key={p} className="rounded-lg border border-line p-4"><p className="text-muted">Part {p} · câu {r}</p><p className="mt-1 text-xl font-bold">{n} câu</p></div>)}</div></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{([['Nhóm bài đọc', s.groups, 'Part 6 và 7'], ['Bài đọc (văn bản)', s.passages, 'Đơn / đôi / ba'], ['Câu cho hoán vị câu', s.shuffleQuestions, `trên ${s.totalQuestions} câu`], ['Câu cho hoán vị phương án', s.shuffleOptions, `${fmt(s.totalOptions)} phương án`]] as const).map(([l, v, n]) => <div key={l} className="rounded-lg bg-canvas p-4"><p className="text-muted">{l}</p><p className="mt-1 text-xl font-bold">{fmt(v)}</p><p className="text-sm text-muted">{n}</p></div>)}</div>
        <div><h2 className="mb-3 text-lg font-bold">Kết quả kiểm tra</h2><ul className="grid gap-2 sm:grid-cols-2">{['Đủ 100 câu, đúng thứ tự 101–200', 'Đủ thẻ bắt buộc', 'Không trùng nội dung câu hỏi', 'Mỗi câu có 4 phương án và 1 đáp án đúng'].map((c) => <li key={c} className="flex min-h-11 items-center gap-3 rounded-lg bg-canvas px-3 font-medium"><span className="grid size-6 place-items-center rounded-full bg-[#0e7a52] text-white"><Icon name="check" size={14} /></span>{c}</li>)}</ul></div>
        <div className="flex flex-wrap gap-2"><Button kind="secondary" onClick={() => navigate(`/exams/${result.examId}`)}><Icon name="eye" size={17} />Xem trước</Button><Button onClick={() => actions.openPublish({ examId: result.examId!, title: s.title, minutes: s.minutes, questionCount: s.totalQuestions, status: 'NHAP' })}><Icon name="send" size={17} />Xuất bản ngay</Button><Button kind="secondary" onClick={reset}><Icon name="upload" size={17} />Tải đề khác</Button></div>
      </div>

      : <form className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5" onSubmit={(e) => { e.preventDefault(); void start() }}>
        <div><h2 className="text-lg font-bold">Tệp đề thi</h2>
          <input ref={input} type="file" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" aria-label="Chọn file Word" className="hidden" onChange={(e) => receive(e.target.files?.[0])} />
          <button type="button" onClick={() => input.current?.click()} onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); receive(e.dataTransfer.files[0]) }} className={`mt-3 grid min-h-[176px] w-full content-center justify-items-center gap-2 rounded-xl border-2 border-dashed p-4 text-center ${drag ? 'border-brand bg-blue-100' : pickError ? 'border-[#b42329] bg-[#fff5f5]' : 'border-[#8aa3e0] bg-[#f5f8ff] hover:bg-blue-50'}`}><span className="grid size-11 place-items-center rounded-lg bg-[#e4edff] text-brand"><Icon name="upload" /></span><strong className="max-w-full break-all">{file ? file.name : <span>Kéo thả file .docx vào đây hoặc <span className="text-brand underline">chọn file</span></span>}</strong><span className="text-muted">{file ? `${(file.size / 1024).toLocaleString('vi-VN', { maximumFractionDigits: 0 })} KB · bấm để chọn file khác` : 'Định dạng chấp nhận: .docx (tối đa 20 MB)'}</span></button>
          {pickError && <p role="alert" className="mt-2 flex items-center gap-2 font-semibold text-[#b42329]"><Icon name="alert" size={16} />{pickError}</p>}
        </div>
        <p className="flex items-start gap-2 rounded-lg bg-canvas p-3 text-muted"><Icon name="info" size={18} /><span className="min-w-0">Tên đề và thời gian làm bài được đọc từ thẻ <strong className="text-ink">BEGIN</strong> và <strong className="text-ink">TIME</strong> trong file; cờ hoán vị đọc từ <strong className="text-ink">SHUFFLE_Q</strong>, <strong className="text-ink">SHUFFLE_A</strong> của từng câu.</span></p>
        <div className="flex flex-wrap gap-2"><Button type="submit" disabled={!file}><Icon name="upload" size={17} />Kiểm tra và nhập đề</Button>{file && <Button kind="secondary" onClick={reset}>Bỏ chọn</Button>}</div>
      </form>}
    </section>
    {actions.modal}
  </>
}
