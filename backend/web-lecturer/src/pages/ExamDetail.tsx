// Chi tiết đề: tab Xem trước / Chỉnh sửa / Ca thi (ExamDetail.tsx của Make), dữ liệu thật từ GET /api/lecturer/exams/{id}.
import { useEffect, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router'
import { api } from '../api'
import { useExamActions, type ExamRef } from '../components/ExamActions'
import { buildModel } from '../components/QuestionView'
import { dateLabel, markPreviewed } from '../format'
import { useLoad } from '../hooks'
import { Badge, Button, ErrorState, Header, Icon, PageSkeleton, Tabs, panel } from '../ui'
import EditTab from './detail/EditTab'
import PreviewTab from './detail/PreviewTab'
import SessionTab from './detail/SessionTab'

export type Tab = 'preview' | 'edit' | 'session'

export default function ExamDetail() {
  const { id, tab: rawTab } = useParams()
  const tab: Tab | null = !rawTab ? 'preview' : rawTab === 'edit' || rawTab === 'session' ? rawTab : null
  const examId = Number(id)
  const navigate = useNavigate()
  const { data, error, loading, reload } = useLoad(() => api.preview(examId), [examId])
  const model = useMemo(() => (data ? buildModel(data) : null), [data])
  const actions = useExamActions((mode) => { if (mode === 'delete') navigate('/exams'); else reload() })

  useEffect(() => { if (data && tab === 'preview') markPreviewed(examId) }, [data, tab, examId])

  if (!Number.isInteger(examId) || examId <= 0 || !tab) return <section className={panel}><ErrorState title="Không tìm thấy trang" text="Đường dẫn đề thi không hợp lệ." /></section>
  if (error && !data) return <>
    <button className="flex min-h-11 w-fit items-center gap-2 rounded-md font-semibold text-brand" onClick={() => navigate('/exams')}><Icon name="left" size={16} />Danh sách đề thi</button>
    <section className={panel}><ErrorState text={error} retry={reload} /></section>
  </>
  if (loading && !data) return <PageSkeleton />
  if (!data || !model) return null

  const e = data.exam
  const ref: ExamRef = { examId: e.examId, title: e.title, minutes: e.minutes, questionCount: data.questions.length, status: e.status }
  const go = (t: Tab) => navigate(t === 'preview' ? `/exams/${examId}` : `/exams/${examId}/${t}`)

  return <>
    <div><button className="mb-1 flex min-h-11 items-center gap-2 rounded-md font-semibold text-brand" onClick={() => navigate('/exams')}><Icon name="left" size={16} />Danh sách đề thi</button>
      <Header
        title={<span className="flex flex-wrap items-center gap-3 [overflow-wrap:anywhere]">{e.title}<Badge status={e.status} /></span>}
        description={<span className="flex items-start gap-2"><span className="mt-[3px] shrink-0"><Icon name="clock" size={16} /></span><span className="min-w-0">{data.questions.length} câu hỏi · {e.minutes} phút · Tạo ngày {dateLabel(e.createdAt)}{e.publishedAt && ` · Xuất bản ${dateLabel(e.publishedAt)}`}{e.closedAt && ` · Đóng ${dateLabel(e.closedAt)}`}</span></span>}
        action={<div className="flex flex-wrap items-center gap-2">
          {e.status === 'NHAP' && tab !== 'edit' && <Button kind="secondary" onClick={() => go('edit')}><Icon name="edit" size={17} />Chỉnh sửa</Button>}
          {e.status === 'NHAP' && <Button onClick={() => actions.openPublish(ref)}><Icon name="send" size={17} />Xuất bản đề thi</Button>}
          {e.status === 'DA_XUAT_BAN' && <Button kind="secondary" onClick={() => actions.openClose(ref)}><Icon name="lock" size={17} />Đóng ca thi</Button>}
          {e.status !== 'NHAP' && <Button onClick={() => navigate(`/stats?exam=${examId}`)}><Icon name="chart" size={17} />Xem thống kê</Button>}
        </div>}
      />
    </div>
    <Tabs label="Chi tiết đề thi" value={tab} onChange={go} items={[{ id: 'preview', label: 'Xem trước' }, { id: 'edit', label: 'Chỉnh sửa' }, { id: 'session', label: 'Ca thi' }]} />
    {tab === 'preview' && <PreviewTab m={model} />}
    {tab === 'edit' && <EditTab key={examId} m={model} onSaved={reload} />}
    {tab === 'session' && <SessionTab m={model} exam={ref} actions={actions} />}
    {actions.modal}
  </>
}
