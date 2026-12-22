import { useState } from 'react'
import { dateLabel, fmt } from '../lib'
import { useApp } from '../store'
import { Art, Chart, Empty, Header, Icon, Metric, field, panel, tones, type IconName } from '../ui'
import ExamTable from './ExamTable'

export default function Dashboard() {
  const a = useApp(); const { exams } = a
  const [range, setRange] = useState('all')
  const totals = exams.reduce((t, e) => ({ attempts: t.attempts + e.attempts, score: t.score + e.score * e.attempts }), { attempts: 0, score: 0 })
  const open = exams.filter((e) => e.status === 'Đã xuất bản' || e.status === 'Đang thi').length
  const chartExams = [...exams].filter((e) => e.attempts > 0 && (range === 'all' || e.status === 'Đang thi')).sort((x, y) => x.id - y.id).slice(-6)
  const quick: { title: string; sub: string; icon: IconName; click: () => void }[] = [
    { title: 'Tải đề thi mới', sub: 'Nhập đề từ file Word (.docx)', icon: 'upload', click: a.startUpload },
    { title: 'Quản lý đề thi', sub: 'Xem và chỉnh sửa đề thi', icon: 'file', click: a.list },
    { title: 'Xem thống kê', sub: 'Phân tích kết quả làm bài', icon: 'chart', click: () => a.go('stats') },
  ]
  return <>
    <Header title="Tổng quan" description="Theo dõi và quản lý hoạt động thi TOEIC Reading." action={<div className="flex min-h-11 items-center gap-2 rounded-lg border border-line bg-white px-3 font-medium text-muted"><Icon name="calendar" size={17} />{dateLabel(new Date())}</div>} />
    <section className="relative isolate flex min-h-[168px] items-center overflow-hidden rounded-xl bg-gradient-to-r from-[#173ebd] via-[#1e4fd8] to-[#2a58dc] px-6 py-6 text-white sm:px-8">
      <div className="relative z-10"><p className="mb-1 text-xs font-bold tracking-[.13em] text-white">KHÔNG GIAN GIẢNG VIÊN</p><h2 className="text-[26px] font-bold tracking-[-.5px] sm:text-[28px]">Chào thầy Hoàn!</h2><p className="mt-1 text-white">Sẵn sàng tạo đề thi TOEIC Reading tiếp theo?</p><button onClick={a.startUpload} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-white px-4 font-bold text-[#1948c7] hover:bg-[#ebf1ff] focus-visible:outline-white"><Icon name="plus" size={18} />Tải đề thi mới</button></div>
      <div className="pointer-events-none absolute inset-y-0 right-4 hidden w-[38%] justify-end sm:flex"><Art /></div>
    </section>
    <section aria-label="Chỉ số tổng quan" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Metric label="Tổng số đề" value={exams.length} icon="file" tone={tones[0]} note="Trong thư viện đề" />
      <Metric label="Đề đang mở thi" value={open} icon="checkCircle" tone={tones[1]} note="Đã xuất bản hoặc đang thi" />
      <Metric label="Tổng lượt thi" value={fmt(totals.attempts)} icon="users" tone={tones[2]} note="Trên tất cả các đề" />
      <Metric label="Điểm trung bình" value={<>{totals.attempts ? fmt(Math.round(totals.score / totals.attempts)) : '—'} <span className="text-sm font-semibold text-muted">/ 495</span></>} icon="target" tone={tones[3]} note="Thang điểm Reading" />
    </section>
    <div className="grid items-stretch gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(270px,1fr)]">
      <section className={`${panel} min-w-0 p-6`}><div className="mb-6 flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-bold tracking-tight">Lượt làm bài theo đề</h2><p className="mt-1 text-muted">So sánh lượt thi giữa các đề có dữ liệu.</p></div><select aria-label="Lọc biểu đồ theo trạng thái" value={range} onChange={(e) => setRange(e.target.value)} className={`${field} w-auto text-sm`}><option value="all">Tất cả đề</option><option value="open">Đang thi</option></select></div>
        {chartExams.length ? <Chart name="Lượt làm bài theo đề" values={chartExams.map((e) => e.attempts)} labels={chartExams.map((e) => `Đề ${String(e.id).padStart(2, '0')}`)} max={Math.max(400, Math.ceil(Math.max(...chartExams.map((e) => e.attempts)) / 100) * 100)} /> : <Empty icon="chart" title="Chưa có lượt thi" text="Biểu đồ sẽ hiển thị khi sinh viên bắt đầu làm bài." />}
      </section>
      <section className={`${panel} p-6`}><h2 className="text-lg font-bold tracking-tight">Thao tác nhanh</h2><p className="mt-1 text-muted">Công cụ quản lý đề thi thường dùng.</p><div className="mt-4 grid gap-2">{quick.map((x, i) => <button key={x.title} onClick={x.click} className="flex min-h-[64px] w-full items-center gap-3 rounded-lg border border-line px-3 py-2 text-left hover:border-[#a4baff] hover:bg-[#f8faff]"><span className={`grid size-9 shrink-0 place-items-center rounded-lg ${tones[i]}`}><Icon name={x.icon} size={18} /></span><span className="min-w-0 flex-1"><strong className="block">{x.title}</strong><span className="block text-muted">{x.sub}</span></span><span className="text-muted"><Icon name="right" size={16} /></span></button>)}</div></section>
    </div>
    <section className={`${panel} overflow-hidden`}><div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4"><div><h2 className="text-lg font-bold tracking-tight">Đề thi mới nhất</h2><p className="mt-1 text-muted">Các đề thi được thêm gần đây.</p></div><button onClick={a.list} className="flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold text-brand hover:bg-[#edf2ff]">Xem tất cả <Icon name="arrow" size={17} /></button></div><ExamTable rows={exams.slice(0, 4)} /></section>
  </>
}
