// Tổng quan – chỉ số thật từ API (danh sách đề + thống kê từng đề); chưa có dữ liệu thì hiện trạng thái rỗng.
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { api } from '../api'
import { useAuth } from '../auth'
import ExamTable from '../components/ExamTable'
import { dateLabel, fmt, score } from '../format'
import { useLoad } from '../hooks'
import { Art, Button, Chart, Empty, ErrorState, Header, Icon, Metric, Skeleton, TableSkeleton, panel, selectField, tones, type IconName } from '../ui'

export default function Dashboard() {
  const navigate = useNavigate()
  const { displayName } = useAuth()
  const [range, setRange] = useState<'all' | 'open'>('all')
  const { data, error, loading, reload } = useLoad(() => Promise.all([api.exams({ page: 1, pageSize: 100 }), api.statsAll()]), [])
  const list = data?.[0]
  const stats = data?.[1] ?? []

  const attempts = stats.reduce((t, s) => t + s.startedCount, 0)
  const submitted = stats.reduce((t, s) => t + (s.averageScore === null ? 0 : s.submittedCount), 0)
  const avg = submitted ? stats.reduce((t, s) => t + (s.averageScore ?? 0) * s.submittedCount, 0) / submitted : null
  const statusOf = new Map(list?.items.map((e) => [e.examId, e.status]) ?? [])
  const chartRows = stats.filter((s) => s.startedCount > 0 && (range === 'all' || statusOf.get(s.examId) === 'DA_XUAT_BAN')).sort((a, b) => a.examId - b.examId).slice(-6)

  const quick: { title: string; sub: string; icon: IconName; to: string }[] = [
    { title: 'Tải đề thi mới', sub: 'Nhập đề từ file Word (.docx)', icon: 'upload', to: '/upload' },
    { title: 'Quản lý đề thi', sub: 'Xem và chỉnh sửa đề thi', icon: 'file', to: '/exams' },
    { title: 'Xem thống kê', sub: 'Phân tích kết quả làm bài', icon: 'chart', to: '/stats' },
  ]

  return <>
    <Header title="Tổng quan" description="Theo dõi và quản lý hoạt động thi TOEIC Reading." action={<div className="flex min-h-11 items-center gap-2 rounded-lg border border-line bg-white px-3 font-medium text-muted"><Icon name="calendar" size={17} />{dateLabel(new Date())}</div>} />
    <section className="relative isolate flex min-h-[168px] items-center overflow-hidden rounded-xl bg-gradient-to-r from-[#173ebd] via-[#1e4fd8] to-[#2a58dc] px-6 py-6 text-white sm:px-8">
      <div className="relative z-10"><p className="mb-1 text-xs font-bold tracking-[.13em] text-white">KHÔNG GIAN GIẢNG VIÊN</p><h2 className="text-[26px] font-bold tracking-[-.5px] sm:text-[28px]">Chào {displayName || 'giảng viên'}!</h2><p className="mt-1 text-white">Sẵn sàng tạo đề thi TOEIC Reading tiếp theo?</p><button onClick={() => navigate('/upload')} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-white px-4 font-bold text-[#1948c7] hover:bg-[#ebf1ff] focus-visible:outline-white"><Icon name="plus" size={18} />Tải đề thi mới</button></div>
      <div className="pointer-events-none absolute inset-y-0 right-4 hidden w-[38%] justify-end sm:flex"><Art /></div>
    </section>

    {error ? <section className={panel}><ErrorState text={error} retry={reload} /></section> : <>
      <section aria-label="Chỉ số tổng quan" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading || !list ? [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[108px]" />) : <>
          <Metric label="Tổng số đề" value={fmt(list.countAll)} icon="file" tone={tones[0]} note={`${fmt(list.countDraft)} nháp · ${fmt(list.countClosed)} đã đóng`} />
          <Metric label="Đề đang mở thi" value={fmt(list.countPublished)} icon="checkCircle" tone={tones[1]} note="Đã xuất bản, sinh viên làm được" />
          <Metric label="Tổng lượt thi" value={fmt(attempts)} icon="users" tone={tones[2]} note="Lượt bắt đầu trên tất cả các đề" />
          <Metric label="Điểm trung bình" value={<>{score(avg)} <span className="text-sm font-semibold text-muted">/ 100</span></>} icon="target" tone={tones[3]} note={submitted ? `Trên ${fmt(submitted)} lượt đã nộp` : 'Chưa có lượt nộp bài'} />
        </>}
      </section>
      <div className="grid items-stretch gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(270px,1fr)]">
        <section className={`${panel} min-w-0 p-6`}><div className="mb-6 flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-bold tracking-tight">Lượt làm bài theo đề</h2><p className="mt-1 text-muted">So sánh lượt thi giữa các đề có dữ liệu.</p></div><select aria-label="Lọc biểu đồ theo trạng thái" value={range} onChange={(e) => setRange(e.target.value as 'all' | 'open')} className={`${selectField} text-sm`}><option value="all">Tất cả đề</option><option value="open">Đang mở thi</option></select></div>
          {loading ? <Skeleton className="h-[190px]" /> : chartRows.length ? <Chart name="Lượt làm bài theo đề" values={chartRows.map((s) => s.startedCount)} labels={chartRows.map((s) => `Đề ${String(s.examId).padStart(2, '0')}`)} /> : <Empty icon="chart" title="Chưa có lượt thi" text="Biểu đồ sẽ hiển thị khi sinh viên bắt đầu làm bài." />}
        </section>
        <section className={`${panel} p-6`}><h2 className="text-lg font-bold tracking-tight">Thao tác nhanh</h2><p className="mt-1 text-muted">Công cụ quản lý đề thi thường dùng.</p><div className="mt-4 grid gap-2">{quick.map((x, i) => <button key={x.title} onClick={() => navigate(x.to)} className="flex min-h-[64px] w-full items-center gap-3 rounded-lg border border-line px-3 py-2 text-left hover:border-[#a4baff] hover:bg-[#f8faff]"><span className={`grid size-9 shrink-0 place-items-center rounded-lg ${tones[i]}`}><Icon name={x.icon} size={18} /></span><span className="min-w-0 flex-1"><strong className="block">{x.title}</strong><span className="block text-muted">{x.sub}</span></span><span className="text-muted"><Icon name="right" size={16} /></span></button>)}</div></section>
      </div>
      <section className={`${panel} overflow-hidden`}><div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4"><div><h2 className="text-lg font-bold tracking-tight">Đề thi mới nhất</h2><p className="mt-1 text-muted">Các đề thi được thêm gần đây.</p></div><button onClick={() => navigate('/exams')} className="flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold text-brand hover:bg-[#edf2ff]">Xem tất cả <Icon name="arrow" size={17} /></button></div>
        {loading || !list ? <TableSkeleton rows={4} /> : list.items.length ? <ExamTable rows={list.items.slice(0, 4)} /> : <Empty icon="file" title="Chưa có đề thi" text="Tải đề thi đầu tiên từ file Word để bắt đầu quản lý." action={<Button onClick={() => navigate('/upload')}><Icon name="plus" size={18} />Tải đề thi mới</Button>} />}
      </section>
    </>}
  </>
}
