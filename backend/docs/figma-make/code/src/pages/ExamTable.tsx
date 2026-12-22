import { dateLabel, type Exam } from '../lib'
import { useApp } from '../store'
import { Badge, Button, Empty, Icon, iconButton, TableWrap, td, th, type IconName } from '../ui'

export default function ExamTable({ rows, detailed = false }: { rows: Exam[]; detailed?: boolean }) {
  const a = useApp()
  if (!a.exams.length) return <Empty icon="file" title="Chưa có đề thi" text="Tải đề thi đầu tiên từ file Word để bắt đầu quản lý." action={<Button onClick={a.startUpload}><Icon name="plus" size={18} />Tải đề thi mới</Button>} />
  if (!rows.length) return <Empty icon="search" title="Không tìm thấy đề thi" text="Thử đổi từ khóa hoặc bộ lọc trạng thái." action={<Button kind="secondary" onClick={() => { a.setSearch(''); a.setStatusFilter('all') }}>Xóa bộ lọc</Button>} />
  return <TableWrap label="Bảng đề thi, cuộn ngang để xem thêm cột">
    <table className="w-full min-w-[760px] text-left">
      <thead className="border-y border-line bg-[#f7f9fc]"><tr>{['Tên đề', 'Số câu', 'Thời gian', 'Ngày import', 'Trạng thái', 'Hành động'].map((x) => <th key={x} scope="col" className={th}>{x}</th>)}</tr></thead>
      <tbody className="divide-y divide-line">{rows.map((e) => {
        const acts: { label: string; icon: IconName; click: () => void; off?: boolean; hint?: string }[] = [
          { label: 'Xem trước', icon: 'eye', click: () => a.openExam(e.id, 'preview') },
          ...(detailed ? [
            { label: 'Chỉnh sửa', icon: 'edit' as IconName, click: () => a.openExam(e.id, 'edit') },
            { label: 'Xuất bản', icon: 'send' as IconName, click: () => a.openPublish(e.id), off: e.status !== 'Nháp', hint: 'Chỉ đề ở trạng thái Nháp mới xuất bản được' },
            { label: 'Xóa', icon: 'trash' as IconName, click: () => a.askDelete(e.id), off: e.status === 'Đang thi', hint: 'Không thể xóa đề đang thi' },
          ] : []),
        ]
        return <tr key={e.id} className="hover:bg-[#eef3ff] focus-within:bg-[#eef3ff]">
          <td className={td}><button className="flex min-h-11 items-center gap-3 text-left font-semibold hover:text-brand" onClick={() => a.openExam(e.id, 'preview')}><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#edf2ff] text-brand"><Icon name="file" size={16} /></span>{e.name}</button></td>
          <td className={`${td} whitespace-nowrap text-muted`}>100 câu</td>
          <td className={`${td} whitespace-nowrap text-muted`}>{e.minutes} phút</td>
          <td className={`${td} whitespace-nowrap text-muted`}>{dateLabel(e.date)}</td>
          <td className={td}><Badge status={e.status} /></td>
          <td className={td}><div className="flex">{acts.map((x) => <button key={x.label} disabled={x.off} className={`${iconButton} ${x.icon === 'trash' ? 'hover:bg-red-50 hover:text-red-700' : ''}`} onClick={x.click} aria-label={`${x.label}: ${e.name}`} title={x.off ? x.hint : x.label}><Icon name={x.icon} size={17} /></button>)}</div></td>
        </tr>
      })}</tbody>
    </table>
  </TableWrap>
}
