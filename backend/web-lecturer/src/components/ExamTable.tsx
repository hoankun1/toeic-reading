// Bảng đề thi (ExamTable.tsx của Make). Hành động theo trạng thái:
// Nháp = Xem trước, Chỉnh sửa, Xuất bản, Xóa · Đã xuất bản = Xem trước, Đóng ca thi, Thống kê · Đã đóng = Xem trước, Thống kê.
import { useNavigate } from 'react-router'
import type { ExamListItem } from '../api'
import { dateLabel } from '../format'
import { Badge, Icon, iconButton, TableWrap, td, th, type IconName } from '../ui'
import type { ExamRef } from './ExamActions'

const wide = new Set(['Số câu', 'Thời gian', 'Ngày xuất bản'])

type Actions = { openPublish: (e: ExamRef) => void; openClose: (e: ExamRef) => void; openDelete: (e: ExamRef) => void }

export default function ExamTable({ rows, actions, detailed = false }: { rows: ExamListItem[]; actions?: Actions; detailed?: boolean }) {
  const navigate = useNavigate()
  const head = detailed ? ['Tên đề', 'Số câu', 'Thời gian', 'Ngày import', 'Ngày xuất bản', 'Trạng thái', 'Hành động'] : ['Tên đề', 'Số câu', 'Thời gian', 'Ngày import', 'Trạng thái', 'Hành động']
  return <TableWrap label="Bảng đề thi, cuộn ngang để xem thêm cột">
    <table className={`w-full text-left min-w-[600px] ${detailed ? 'xl:min-w-[880px]' : 'xl:min-w-[760px]'}`}>
      <thead className="border-y border-line bg-[#f7f9fc]"><tr>{head.map((x) => <th key={x} scope="col" className={`${th} ${wide.has(x) ? 'hidden xl:table-cell' : ''}`}>{x}</th>)}</tr></thead>
      <tbody className="divide-y divide-line">{rows.map((e) => {
        const preview = { label: 'Xem trước', icon: 'eye' as IconName, click: () => navigate(`/exams/${e.examId}`) }
        const stats = { label: 'Thống kê', icon: 'chart' as IconName, click: () => navigate(`/stats?exam=${e.examId}`) }
        const acts: { label: string; icon: IconName; click: () => void; danger?: boolean }[] = !detailed || !actions ? [preview]
          : e.status === 'NHAP' ? [preview,
            { label: 'Chỉnh sửa', icon: 'edit', click: () => navigate(`/exams/${e.examId}/edit`) },
            { label: 'Xuất bản', icon: 'send', click: () => actions.openPublish(e) },
            { label: 'Xóa', icon: 'trash', click: () => actions.openDelete(e), danger: true }]
          : e.status === 'DA_XUAT_BAN' ? [preview, { label: 'Đóng ca thi', icon: 'lock', click: () => actions.openClose(e), danger: true }, stats]
          : [preview, stats]
        return <tr key={e.examId} className="hover:bg-[#eef3ff] focus-within:bg-[#eef3ff]">
          <td className={td}><button className="flex min-h-11 items-center gap-3 text-left font-semibold hover:text-brand" onClick={preview.click}><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#edf2ff] text-brand"><Icon name="file" size={16} /></span><span>{e.title}<span className="block text-sm font-normal text-muted xl:hidden">{e.questionCount} câu · {e.minutes} phút{detailed && e.publishedAt ? ` · xuất bản ${dateLabel(e.publishedAt)}` : ''}</span></span></button></td>
          <td className={`${td} hidden whitespace-nowrap text-muted xl:table-cell`}>{e.questionCount} câu</td>
          <td className={`${td} hidden whitespace-nowrap text-muted xl:table-cell`}>{e.minutes} phút</td>
          <td className={`${td} whitespace-nowrap text-muted`}>{dateLabel(e.createdAt)}</td>
          {detailed && <td className={`${td} hidden whitespace-nowrap text-muted xl:table-cell`}>{e.publishedAt ? dateLabel(e.publishedAt) : '—'}</td>}
          <td className={td}><Badge status={e.status} /></td>
          <td className={td}><div className="flex">{acts.map((x) => <button key={x.label} className={`${iconButton} ${x.danger ? 'hover:bg-red-50 hover:text-red-700' : ''}`} onClick={x.click} aria-label={`${x.label}: ${e.title}`} title={x.label}><Icon name={x.icon} size={17} /></button>)}</div></td>
        </tr>
      })}</tbody>
    </table>
  </TableWrap>
}
