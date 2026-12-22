// Ca thi: thông tin thật của đề + quy trình trạng thái + hành động (Xuất bản / Đóng ca thi / Thống kê).
// Không có chọn giờ mở/đóng hay đổi thời lượng: CSDL không hỗ trợ (thời gian lấy từ thẻ TIME của file Word).
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import type { ExamRef, useExamActions } from '../../components/ExamActions'
import type { Model } from '../../components/QuestionView'
import { dateTimeLabel, statusOrder } from '../../format'
import { Badge, Button, Icon, panel } from '../../ui'

export default function SessionTab({ m, exam, actions }: { m: Model; exam: ExamRef; actions: ReturnType<typeof useExamActions> }) {
  const navigate = useNavigate()
  const e = m.data.exam
  const idx = statusOrder.indexOf(e.status)
  const qs = m.data.questions
  const rows: [string, ReactNode][] = [
    ['Trạng thái', <Badge status={e.status} />],
    ['Thời gian làm bài', `${e.minutes} phút (thẻ TIME trong file)`],
    ['Số câu', `${qs.length} câu · Part 5: ${qs.filter((q) => q.part === 5).length} · Part 6: ${qs.filter((q) => q.part === 6).length} · Part 7: ${qs.filter((q) => q.part === 7).length}`],
    ['Nhóm bài đọc', `${m.data.groups.length} nhóm · ${m.data.groups.reduce((t, g) => t + g.passages.length, 0)} văn bản`],
    ['Hoán vị', `${qs.filter((q) => q.shuffleQuestion).length} câu cho đảo câu · ${qs.filter((q) => q.shuffleOptions).length} câu cho đảo phương án`],
    ['Ngày tạo (import)', dateTimeLabel(e.createdAt)],
    ['Ngày xuất bản', e.publishedAt ? dateTimeLabel(e.publishedAt) : 'Chưa xuất bản'],
    ['Ngày đóng ca thi', e.closedAt ? dateTimeLabel(e.closedAt) : e.publishedAt ? 'Đang mở' : '—'],
    ['Tệp nguồn', e.sourceFile],
    ['Mã trong thẻ', e.mssvTag],
  ]
  return <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
    <div className="grid gap-5">
      <section className={`${panel} p-5 sm:p-6`}><h2 className="text-lg font-bold">Thông tin ca thi</h2><p className="mt-1 text-muted">Cấu hình đọc từ file Word khi import; sinh viên chỉ thi được khi đề đã xuất bản.</p>
        <dl className="mt-5 grid gap-x-6 gap-y-3 sm:grid-cols-[200px_minmax(0,1fr)]">{rows.map(([k, v]) => <div key={k} className="contents"><dt className="font-semibold text-muted">{k}</dt><dd className="[overflow-wrap:anywhere]">{v}</dd></div>)}</dl>
        <p className="mt-5 flex items-start gap-2 rounded-lg bg-canvas p-3 font-medium"><Icon name="info" size={18} />CSDL không hỗ trợ hẹn giờ mở/đóng: sinh viên thi được ngay khi đề được xuất bản và cho đến khi bạn đóng ca thi. Mỗi lượt thi có {e.minutes} phút tính từ lúc sinh viên bắt đầu; hết giờ hệ thống tự nộp bài.</p>
      </section>
      <section className={`${panel} grid gap-4 p-5 sm:p-6`}>
        <details open><summary className="min-h-11 py-2 text-lg font-bold">Hướng dẫn chung (INSTRUCTIONS)</summary><p className="whitespace-pre-wrap text-muted" lang="en">{e.intro || '—'}</p></details>
        <details><summary className="min-h-11 py-2 text-lg font-bold">Lời kết (STOP)</summary><p className="whitespace-pre-wrap text-muted" lang="en">{e.ending || '—'}</p></details>
      </section>
    </div>
    <div className="grid gap-5">
      <section className={`${panel} p-5`}><h2 className="text-lg font-bold">Quy trình trạng thái</h2>
        <ol className="mt-4 grid gap-3">{statusOrder.map((s, i) => <li key={s} aria-current={i === idx ? 'step' : undefined} className="flex items-center gap-3"><span className={`grid size-7 place-items-center rounded-full text-xs font-bold ${i < idx ? 'bg-[#0e7a52] text-white' : i === idx ? 'bg-brand text-white' : 'bg-[#e3e8f1] text-muted'}`}>{i < idx ? <Icon name="check" size={14} /> : i + 1}</span><Badge status={s} ring={i === idx} />{i === idx && <span className="text-sm font-semibold text-brand">Hiện tại</span>}</li>)}</ol></section>
      <section className={`${panel} p-5`}><h2 className="text-lg font-bold">Hành động</h2>
        <div className="mt-3 grid gap-3">
          {e.status === 'NHAP' && <><p className="text-muted">Xuất bản để sinh viên bắt đầu làm bài. Sau khi xuất bản, đề không thể chỉnh sửa hay xóa.</p><Button onClick={() => actions.openPublish(exam)}><Icon name="send" size={17} />Xuất bản đề thi</Button><Button kind="secondary" onClick={() => navigate(`/exams/${e.examId}/edit`)}><Icon name="edit" size={17} />Chỉnh sửa nội dung</Button></>}
          {e.status === 'DA_XUAT_BAN' && <><p className="text-muted">Sinh viên đang có thể làm bài. Đóng ca thi sẽ chặn các lượt làm bài mới.</p><Button kind="danger" onClick={() => actions.openClose(exam)}><Icon name="lock" size={17} />Đóng ca thi</Button><Button kind="secondary" onClick={() => navigate(`/stats?exam=${e.examId}`)}><Icon name="chart" size={17} />Xem thống kê</Button></>}
          {e.status === 'DA_DONG' && <><p className="text-muted">Ca thi đã đóng. Xem kết quả trong trang thống kê.</p><Button onClick={() => navigate(`/stats?exam=${e.examId}`)}><Icon name="chart" size={17} />Xem thống kê</Button></>}
        </div></section>
    </div>
  </div>
}
