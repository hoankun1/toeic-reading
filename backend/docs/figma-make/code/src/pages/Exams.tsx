import { statuses } from '../lib'
import { useApp } from '../store'
import { Button, Header, Icon, field, panel } from '../ui'
import ExamTable from './ExamTable'

export default function Exams() {
  const a = useApp()
  const term = a.search.trim().toLocaleLowerCase('vi')
  const rows = a.exams.filter((e) => e.name.toLocaleLowerCase('vi').includes(term) && (a.statusFilter === 'all' || e.status === a.statusFilter))
  const count = Math.max(1, Math.ceil(rows.length / 5)); const cur = Math.min(a.pg, count)
  return <>
    <Header title="Danh sách đề thi" description="Tìm, xem trước và quản lý các đề thi TOEIC Reading." action={<Button onClick={a.startUpload}><Icon name="plus" size={18} />Tải đề thi mới</Button>} />
    <section className={`${panel} overflow-hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex w-full max-w-[320px] items-center gap-2 rounded-lg border border-[#c9d3e3] px-3 text-muted focus-within:ring-2 focus-within:ring-brand"><Icon name="search" size={17} /><input aria-label="Tìm theo tên đề" placeholder="Tìm theo tên đề..." value={a.search} onChange={(e) => { a.setSearch(e.target.value); a.setPg(1) }} className="min-h-11 w-full min-w-0 text-ink outline-none focus-visible:outline-none" /></div>
        <select aria-label="Lọc theo trạng thái" value={a.statusFilter} onChange={(e) => { a.setStatusFilter(e.target.value); a.setPg(1) }} className={`${field} w-auto`}><option value="all">Tất cả trạng thái</option>{statuses.map((s) => <option key={s}>{s}</option>)}</select>
      </div>
      <ExamTable rows={rows.slice((cur - 1) * 5, cur * 5)} detailed />
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line p-4"><p className="text-muted">{rows.length ? `${(cur - 1) * 5 + 1}–${Math.min(cur * 5, rows.length)} / ${rows.length} đề thi` : '0 đề thi'}</p><div className="flex items-center gap-2"><Button kind="secondary" disabled={cur === 1} onClick={() => a.setPg(cur - 1)}><Icon name="left" size={15} />Trước</Button><span className="px-1 font-semibold">{cur} / {count}</span><Button kind="secondary" disabled={cur === count} onClick={() => a.setPg(cur + 1)}>Sau<Icon name="right" size={15} /></Button></div></div>
    </section>
  </>
}
