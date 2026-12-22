// Hộp thoại Xuất bản / Đóng ca thi / Xóa đề – gọi API thật, hiển thị lỗi tiếng Việt do server trả.
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { api, ApiError, type ExamStatus } from '../api'
import { wasPreviewed } from '../format'
import { useToast } from '../toast'
import { Badge, Button, Icon, Modal } from '../ui'

export type ExamRef = { examId: number; title: string; minutes: number; questionCount: number; status: ExamStatus }
type Mode = 'publish' | 'close' | 'delete'

export function useExamActions(onChanged: (mode: Mode, exam: ExamRef) => void) {
  const [state, setState] = useState<{ mode: Mode; exam: ExamRef } | null>(null)
  const open = (mode: Mode) => (exam: ExamRef) => setState({ mode, exam })
  const close = () => setState(null)
  let modal: ReactNode = null
  if (state?.mode === 'publish') modal = <PublishModal exam={state.exam} close={close} done={() => { close(); onChanged('publish', state.exam) }} />
  if (state?.mode === 'close') modal = <CloseModal exam={state.exam} close={close} done={() => { close(); onChanged('close', state.exam) }} />
  if (state?.mode === 'delete') modal = <DeleteModal exam={state.exam} close={close} done={() => { close(); onChanged('delete', state.exam) }} />
  return { openPublish: open('publish'), openClose: open('close'), openDelete: open('delete'), modal }
}

function useRun(done: () => void, success: string) {
  const notify = useToast()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setError('')
    try { await fn(); notify(success); done() }
    catch (e) { setError(e instanceof ApiError || e instanceof Error ? e.message : 'Thao tác thất bại.') }
    finally { setBusy(false) }
  }
  return { busy, error, run }
}

const ErrorBox = ({ text }: { text: string }) =>
  text ? <p role="alert" className="flex items-start gap-2 rounded-lg border border-[#e7b3b6] bg-[#fdecec] p-3 font-semibold text-[#8f1d23]"><Icon name="alert" size={18} />{text}</p> : null

function ExamBox({ exam }: { exam: ExamRef }) {
  return <div className="rounded-lg bg-canvas p-4"><p className="font-semibold">{exam.title}</p><p className="mt-1 flex flex-wrap items-center gap-2 text-muted">{exam.questionCount} câu · {exam.minutes} phút · <Badge status={exam.status} /></p></div>
}

function CheckRow({ ok, children }: { ok: boolean; children: ReactNode }) {
  return <li className="flex min-h-11 items-center gap-3 rounded-lg bg-canvas px-3 font-medium"><span className={`grid size-6 shrink-0 place-items-center rounded-full text-white ${ok ? 'bg-[#0e7a52]' : 'bg-[#b42329]'}`}><Icon name={ok ? 'check' : 'x'} size={14} /></span>{children}</li>
}

function PublishModal({ exam, close, done }: { exam: ExamRef; close: () => void; done: () => void }) {
  const navigate = useNavigate()
  const { busy, error, run } = useRun(done, 'Đã xuất bản đề thi. Sinh viên có thể bắt đầu làm bài.')
  const [reviewed, setReviewed] = useState(() => wasPreviewed(exam.examId))
  const full = exam.questionCount === 100
  const time = exam.minutes === 75
  const ready = full && time && reviewed && exam.status === 'NHAP'
  return <Modal title="Xuất bản đề thi" close={close}>
    <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); if (ready) void run(() => api.publish(exam.examId)) }}>
      <p className="font-semibold">Bạn có chắc muốn cho phép sinh viên bắt đầu thi?</p>
      <ExamBox exam={exam} />
      <div><p className="mb-2 font-semibold">Danh sách kiểm tra</p>
        <ul className="grid gap-2">
          <CheckRow ok={full}>Đủ 100 câu (101–200){!full && <span className="text-[#8f1d23]"> – hiện có {exam.questionCount} câu</span>}</CheckRow>
          <CheckRow ok={time}>Thời gian làm bài 75 phút{!time && <span className="text-[#8f1d23]"> – hiện là {exam.minutes} phút</span>}</CheckRow>
          <li><label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-[#c9d3e3] px-3 font-medium"><input type="checkbox" checked={reviewed} onChange={(e) => setReviewed(e.target.checked)} className="size-4 accent-brand" />Tôi đã xem trước và rà soát nội dung, chính tả của đề<button type="button" onClick={() => { close(); navigate(`/exams/${exam.examId}`) }} className="ml-auto shrink-0 rounded px-1 text-sm font-semibold text-brand hover:underline">Mở xem trước</button></label></li>
        </ul>
      </div>
      <p className="flex items-start gap-2 rounded-lg border border-[#b9cdfb] bg-[#eaf0ff] p-3 text-[#173f9f]"><Icon name="info" size={18} />Sau khi xuất bản, đề không thể chỉnh sửa hay xóa. Sinh viên thi được ngay cho đến khi bạn đóng ca thi (CSDL không hỗ trợ hẹn giờ mở/đóng).</p>
      <ErrorBox text={error} />
      <div className="flex flex-wrap justify-end gap-2"><Button kind="secondary" onClick={close} disabled={busy}>Hủy</Button><Button type="submit" disabled={!ready} busy={busy}><Icon name="send" size={17} />{busy ? 'Đang xuất bản…' : 'Xác nhận xuất bản'}</Button></div>
    </form>
  </Modal>
}

function CloseModal({ exam, close, done }: { exam: ExamRef; close: () => void; done: () => void }) {
  const { busy, error, run } = useRun(done, 'Đã đóng ca thi. Sinh viên không thể bắt đầu lượt mới.')
  return <Modal title="Đóng ca thi?" close={close}>
    <div className="grid gap-4">
      <ExamBox exam={exam} />
      <p className="text-muted">Sau khi đóng, đề không còn trong danh sách thi của sinh viên và không thể mở lại. Kết quả các lượt đã làm vẫn được giữ để thống kê.</p>
      <ErrorBox text={error} />
      <div className="flex flex-wrap justify-end gap-2"><Button kind="secondary" onClick={close} disabled={busy}>Hủy</Button><Button kind="danger" busy={busy} onClick={() => void run(() => api.close(exam.examId))}><Icon name="lock" size={17} />{busy ? 'Đang đóng…' : 'Đóng ca thi'}</Button></div>
    </div>
  </Modal>
}

function DeleteModal({ exam, close, done }: { exam: ExamRef; close: () => void; done: () => void }) {
  const { busy, error, run } = useRun(done, 'Đã xóa đề thi.')
  return <Modal title="Xóa đề thi?" close={close}>
    <div className="grid gap-4">
      <p className="text-muted">Đề <strong className="text-ink">{exam.title}</strong> cùng toàn bộ câu hỏi, phương án và bài đọc sẽ bị xóa vĩnh viễn khỏi CSDL. Chỉ đề ở trạng thái Nháp mới xóa được.</p>
      <ErrorBox text={error} />
      <div className="flex flex-wrap justify-end gap-2"><Button kind="secondary" onClick={close} disabled={busy}>Hủy</Button><Button kind="danger" busy={busy} onClick={() => void run(() => api.remove(exam.examId))}><Icon name="trash" size={17} />{busy ? 'Đang xóa…' : 'Xóa đề thi'}</Button></div>
    </div>
  </Modal>
}
