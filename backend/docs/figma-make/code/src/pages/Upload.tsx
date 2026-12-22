import { useRef, useState } from 'react'
import { buildDocx, downloadBlob, errorTypes, sampleLines, STUDENT_ID, tag, toCsv } from '../lib'
import { useApp } from '../store'
import { Button, Header, Icon, TableWrap, Toggle, field, panel, td, th } from '../ui'

const tags = [
  ['QUESTION', 'Nội dung câu hỏi (kèm số thứ tự câu)', 'Bắt buộc'],
  ['ANSWER', 'Bốn đáp án (A), (B), (C), (D)', 'Bắt buộc'],
  ['CORRECT', 'Đáp án đúng: A, B, C hoặc D', 'Bắt buộc'],
  ['HINT', 'Gợi ý / giải thích', 'Tùy chọn'],
  ['SHUFFLE_Q', 'TRUE/FALSE – cho phép hoán vị câu hỏi', 'Tùy chọn'],
  ['SHUFFLE_A', 'TRUE/FALSE – cho phép hoán vị đáp án', 'Tùy chọn'],
]

export default function Upload() {
  const a = useApp(); const { up, patchUp } = a
  const [drag, setDrag] = useState(false)
  const [filter, setFilter] = useState('all')
  const input = useRef<HTMLInputElement>(null)
  const saved = !!a.staged && a.exams.some((e) => e.id === a.staged!.id)
  const downloadSample = () => { downloadBlob('mau-de-toeic-reading.docx', buildDocx(sampleLines)); a.notify('Đã tải file mẫu .docx.') }
  const exportErrors = () => {
    downloadBlob('danh-sach-loi-import.csv', new Blob([toCsv([['Dòng/Câu số', 'Loại lỗi', 'Mô tả'], ...up.errors.map((e) => [e.row, e.type, e.desc])])], { type: 'text/csv;charset=utf-8' }))
    a.notify(`Đã xuất danh sách ${up.errors.length} lỗi (CSV).`)
  }
  const countOf = (t: string) => up.errors.filter((e) => e.type === t).length
  const chips = [...errorTypes, ...(countOf('Định dạng tệp') ? ['Định dạng tệp'] : [])]
  const shown = filter === 'all' ? up.errors : up.errors.filter((e) => e.type === filter)
  const parts = [[5, 30], [6, 16], [7, 54]]
  const checks = ['Đủ 100 câu', 'Đúng thứ tự', 'Không trùng nội dung', 'Mỗi câu có đáp án đúng']

  return <>
    <Header title="Tải đề thi từ file Word" description="Thêm đề TOEIC Reading gồm 100 câu hỏi từ file .docx." action={<Button kind="secondary" onClick={a.list}><Icon name="left" size={17} />Danh sách đề</Button>} />
    <details className={`${panel} group w-full max-w-4xl`}>
      <summary className="flex min-h-14 items-center gap-3 rounded-xl px-5 py-2 font-semibold"><span className="grid size-9 place-items-center rounded-lg bg-[#eaf0ff] text-brand"><Icon name="info" size={18} /></span>Hướng dẫn định dạng file<span className="ml-auto text-muted transition group-open:rotate-180"><Icon name="chevron" size={18} /></span></summary>
      <div className="grid gap-4 border-t border-line p-5">
        <p className="text-muted">Mỗi thẻ (tag) bắt đầu bằng mã sinh viên/giảng viên đặt trong ngoặc vuông. Ví dụ dưới đây dùng mã <strong className="text-ink">{STUDENT_ID}</strong>; hãy thay bằng mã của bạn.</p>
        <pre className="overflow-x-auto rounded-lg bg-[#14213d] p-4 text-sm leading-7 text-[#e6edff]" tabIndex={0} aria-label="Ví dụ định dạng tag"><code>{sampleLines.slice(1).join('\n')}</code></pre>
        <TableWrap label="Danh sách tag"><table className="w-full min-w-[520px]"><thead className="bg-canvas"><tr>{['Tag', 'Ý nghĩa', 'Yêu cầu'].map((t) => <th key={t} className={th}>{t}</th>)}</tr></thead><tbody className="divide-y divide-line">{tags.map((t) => <tr key={t[0]}><td className={`${td} whitespace-nowrap font-mono text-sm`}>{tag(t[0])}</td><td className={td}>{t[1]}</td><td className={`${td} whitespace-nowrap ${t[2] === 'Bắt buộc' ? 'font-semibold' : 'text-muted'}`}>{t[2]}</td></tr>)}</tbody></table></TableWrap>
        <div><Button kind="secondary" onClick={downloadSample}><Icon name="download" size={17} />Tải file mẫu .docx</Button></div>
      </div>
    </details>
    <section className={`${panel} w-full max-w-4xl p-5 sm:p-6`}>
      {up.phase === 'checking' ? <div className="grid gap-4 py-5" role="status"><h2 className="text-lg font-bold">Đang kiểm tra định dạng…</h2><progress aria-label="Tiến độ kiểm tra" max={100} value={up.progress} className="h-3 w-full accent-brand" /><p className="text-muted">{up.progress}% · kiểm tra tag, số thứ tự, đáp án và nội dung trùng lặp</p></div>
      : up.phase === 'error' ? <div className="grid gap-5">
        <div role="alert" className="flex items-start gap-3 rounded-lg border border-[#e7b3b6] bg-[#fdecec] p-4 font-semibold text-[#8f1d23]"><Icon name="alert" /><div>Import thất bại – toàn bộ dữ liệu không được lưu<p className="mt-1 font-medium">Phát hiện {up.errors.length} lỗi – không có dữ liệu nào được lưu vào hệ thống</p></div></div>
        <div role="group" aria-label="Lọc theo loại lỗi" className="flex flex-wrap gap-2">
          <button aria-pressed={filter === 'all'} onClick={() => setFilter('all')} className={`min-h-11 rounded-full border px-4 font-semibold ${filter === 'all' ? 'border-brand bg-brand text-white' : 'border-[#c9d3e3] bg-white hover:bg-canvas'}`}>Tất cả ({up.errors.length})</button>
          {chips.map((t) => <button key={t} aria-pressed={filter === t} onClick={() => setFilter(t)} className={`min-h-11 rounded-full border px-4 font-semibold ${filter === t ? 'border-brand bg-brand text-white' : 'border-[#c9d3e3] bg-white hover:bg-canvas'}`}>{t} ({countOf(t)})</button>)}
        </div>
        <div className="rounded-lg border border-line"><TableWrap label="Danh sách lỗi import"><table className="w-full min-w-[560px]"><thead className="bg-canvas"><tr>{['Dòng/Câu số', 'Loại lỗi', 'Mô tả'].map((t) => <th key={t} className={th}>{t}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">{shown.length ? shown.map((r) => <tr key={r.row} className="hover:bg-[#fff6f6]"><td className={`${td} whitespace-nowrap font-semibold`}>{r.row}</td><td className={`${td} whitespace-nowrap`}><span className="rounded-full bg-[#fdecec] px-2.5 py-1 text-xs font-semibold text-[#8f1d23]">{r.type}</span></td><td className={td}>{r.desc}</td></tr>) : <tr><td colSpan={3} className="p-6 text-center text-muted">Không có lỗi thuộc loại “{filter}”.</td></tr>}</tbody></table></TableWrap></div>
        <div className="flex flex-wrap items-center gap-2"><Button onClick={() => { patchUp({ phase: 'idle', file: null, errors: [] }); setFilter('all') }}><Icon name="upload" size={17} />Tải lại file</Button><Button kind="secondary" onClick={exportErrors}><Icon name="download" size={17} />Xuất danh sách lỗi</Button><Button disabled describedBy="save-hint"><Icon name="save" size={17} />Lưu đề thi</Button></div>
        <p id="save-hint" className="text-muted">Nút “Lưu đề thi” bị khóa cho đến khi file vượt qua kiểm tra. Hãy sửa lỗi trong file Word rồi tải lại.</p>
      </div>
      : up.phase === 'success' ? <div className="grid gap-5">
        <div role="status" className="flex items-center gap-3 rounded-lg border border-[#8fd1b1] bg-[#e5f7ee] p-4 font-semibold text-[#0e5a3c]"><Icon name="checkCircle" />Import thành công 100 câu hỏi</div>
        <div><h2 className="mb-3 text-lg font-bold">Tóm tắt theo Part</h2><div className="grid gap-3 sm:grid-cols-3">{parts.map(([p, n]) => <div key={p} className="rounded-lg border border-line p-4"><p className="text-muted">Part {p}</p><p className="mt-1 text-xl font-bold">{n} câu</p></div>)}</div></div>
        <div><h2 className="mb-3 text-lg font-bold">Kết quả kiểm tra</h2><ul className="grid gap-2 sm:grid-cols-2">{checks.map((c) => <li key={c} className="flex min-h-11 items-center gap-3 rounded-lg bg-canvas px-3 font-medium"><span className="grid size-6 place-items-center rounded-full bg-[#0e7a52] text-white"><Icon name="check" size={14} /></span>{c}</li>)}</ul></div>
        <div className="flex flex-wrap gap-2"><Button kind="secondary" onClick={() => a.staged && a.openExam(a.staged.id, 'preview')}><Icon name="eye" size={17} />Xem trước đề thi</Button>{saved ? <><Button disabled><Icon name="check" size={17} />Đã lưu vào hệ thống</Button><Button onClick={a.list}>Về danh sách đề</Button></> : <Button onClick={a.saveStaged}><Icon name="save" size={17} />Lưu vào hệ thống</Button>}</div>
        {!saved && <p className="text-muted">Đề chưa được lưu. Bạn có thể xem trước trước khi lưu vào hệ thống.</p>}
      </div>
      : <form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); void a.runImport('file') }}>
        <div><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold">Tệp đề thi</h2><Button kind="secondary" onClick={downloadSample}><Icon name="download" size={17} />Tải file mẫu .docx</Button></div>
          <input ref={input} type="file" accept=".docx" aria-label="Chọn file Word" className="hidden" onChange={(e) => a.receiveFile(e.target.files?.[0])} />
          <button type="button" onClick={() => input.current?.click()} onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); a.receiveFile(e.dataTransfer.files[0]) }} className={`mt-3 grid min-h-[176px] w-full content-center justify-items-center gap-2 rounded-xl border-2 border-dashed p-4 text-center ${drag ? 'border-brand bg-blue-100' : 'border-[#8aa3e0] bg-[#f5f8ff] hover:bg-blue-50'}`}><span className="grid size-11 place-items-center rounded-lg bg-[#e4edff] text-brand"><Icon name="upload" /></span><strong className="max-w-full break-all">{up.file ? up.file.name : <span>Kéo thả file .docx vào đây hoặc <span className="text-brand underline">chọn file</span></span>}</strong><span className="text-muted">Định dạng chấp nhận: .docx</span></button></div>
        <div className="grid gap-4 sm:grid-cols-[2fr_1fr]"><label className="grid gap-2 font-semibold">Tên đề thi<input className={field} value={up.name} onChange={(e) => patchUp({ name: e.target.value })} placeholder="VD: TOEIC Reading Practice 09" required /></label><label className="grid gap-2 font-semibold">Thời gian làm bài (phút)<input type="number" min={1} max={300} required value={up.minutes || ''} onChange={(e) => patchUp({ minutes: Number(e.target.value) })} className={field} /></label></div>
        <div className="divide-y divide-line rounded-lg border border-line px-4"><Toggle label="Cho phép hoán vị câu hỏi" checked={up.shuffleQ} onChange={(v) => patchUp({ shuffleQ: v })} /><Toggle label="Cho phép hoán vị đáp án" checked={up.shuffleA} onChange={(v) => patchUp({ shuffleA: v })} /></div>
        <div className="flex flex-wrap gap-2"><Button type="submit"><Icon name="upload" size={17} />Kiểm tra và nhập đề</Button><Button kind="secondary" onClick={() => void a.runImport('error')}>Thử lỗi mẫu</Button><Button kind="secondary" onClick={() => void a.runImport('success')}>Thử nhập đề mẫu</Button></div>
      </form>}
    </section>
    <p className="max-w-4xl text-muted">Chế độ dùng thử: hệ thống kiểm tra sơ bộ định dạng tệp. Nội dung file Word không được phân tích; luồng nhập đề sử dụng 100 câu hỏi mẫu.</p>
  </>
}
