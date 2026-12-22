// Thống kê: bảng từng đề (lượt bắt đầu, lượt đã nộp, điểm TB /100) và chi tiết một đề với Top 10 câu sai nhiều nhất.
// Quy ước Top 10 giữ đúng dbo.ThongKe: chỉ tính câu sinh viên CHỌN SAI, không tính câu bỏ trống.
import { useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { api, type ExamStatus } from '../api'
import { fmt, score, short } from '../format'
import { useLoad } from '../hooks'
import { Badge, Button, Chart, Empty, ErrorState, Header, Icon, Metric, Skeleton, TableSkeleton, TableWrap, panel, selectField, td, th, tones } from '../ui'

export default function Stats() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const all = useLoad(() => Promise.all([api.statsAll(), api.exams({ page: 1, pageSize: 100 })]), [])
  const rows = all.data?.[0] ?? []
  const statusOf = new Map<number, ExamStatus>(all.data?.[1].items.map((e) => [e.examId, e.status]) ?? [])
  const raw = Number(params.get('exam'))
  const selected = rows.some((r) => r.examId === raw) ? raw : rows.find((r) => r.submittedCount > 0)?.examId ?? rows[0]?.examId ?? 0
  const select = (id: number) => { const p = new URLSearchParams(params); p.set('exam', String(id)); setParams(p, { replace: true }) }
  useEffect(() => { if (all.data && selected && raw !== selected) select(selected) }, [all.data, selected]) // eslint-disable-line react-hooks/exhaustive-deps

  const detail = useLoad(() => (selected ? api.stats(selected) : Promise.resolve(null)), [selected])
  const d = detail.data

  return <>
    <Header title="Thống kê & phân tích" description="Theo dõi kết quả làm bài và xác định các câu hỏi khó."
      action={rows.length > 0 && <label className="flex items-center gap-2 font-semibold">Đề thi <select aria-label="Chọn đề để xem thống kê" className={`${selectField} max-w-[min(300px,70vw)]`} value={selected || ''} onChange={(e) => select(Number(e.target.value))}>{rows.map((r) => <option key={r.examId} value={r.examId}>{r.title}</option>)}</select></label>} />

    <section className={`${panel} overflow-hidden`}><div className="px-5 pt-5"><h2 className="text-lg font-bold">Tổng hợp theo đề</h2><p className="mt-1 text-muted">Số lượt làm bài và điểm trung bình (thang 100, mỗi câu đúng 1 điểm) của từng đề.</p></div>
      <div className="mt-4">{all.error ? <ErrorState text={all.error} retry={all.reload} />
        : all.loading ? <TableSkeleton rows={3} />
        : !rows.length ? <Empty icon="chart" title="Chưa có đề thi" text="Tải và xuất bản đề để sinh viên làm bài, thống kê sẽ hiển thị tại đây." action={<Button onClick={() => navigate('/upload')}><Icon name="plus" size={18} />Tải đề thi mới</Button>} />
        : <TableWrap label="Bảng thống kê theo đề"><table className="w-full min-w-[720px]"><thead className="border-y border-line bg-canvas"><tr>{['Tên đề', 'Trạng thái', 'Lượt bắt đầu', 'Lượt đã nộp', 'Điểm TB (/100)', ''].map((t, i) => <th key={i} className={th}>{t}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">{rows.map((r) => { const on = r.examId === selected; const st = statusOf.get(r.examId); return <tr key={r.examId} aria-selected={on} className={on ? 'bg-[#eef3ff]' : 'hover:bg-[#fafbfe]'}>
            <td className={`${td} font-semibold`}>{r.title}</td><td className={td}>{st && <Badge status={st} />}</td>
            <td className={`${td} tabular-nums`}>{fmt(r.startedCount)}</td><td className={`${td} tabular-nums`}>{fmt(r.submittedCount)}</td><td className={`${td} font-semibold tabular-nums`}>{score(r.averageScore)}</td>
            <td className={td}><button onClick={() => select(r.examId)} aria-pressed={on} className={`flex min-h-11 items-center gap-1 rounded-lg px-2 font-semibold ${on ? 'text-brand' : 'text-muted hover:text-brand'}`}>{on ? 'Đang xem' : 'Xem chi tiết'}<Icon name="right" size={15} /></button></td>
          </tr> })}</tbody></table></TableWrap>}</div>
    </section>

    {selected > 0 && (detail.error ? <section className={panel}><ErrorState text={detail.error} retry={detail.reload} /></section>
      : detail.loading || !d ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[108px]" />)}</div>
      : <>
        <section aria-label={`Chỉ số của đề ${d.title}`} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="Số lượt bắt đầu" value={fmt(d.startedCount)} icon="users" tone={tones[0]} note="Tổng lượt thi của đề đã chọn" />
          <Metric label="Số lượt đã nộp" value={fmt(d.submittedCount)} icon="checkCircle" tone={tones[1]} note="Gồm tự nộp và hết giờ tự nộp" />
          <Metric label="Điểm trung bình" value={<>{score(d.averageScore)} <span className="text-sm font-semibold text-muted">/ 100</span></>} icon="target" tone={tones[2]} note="Trên các lượt đã nộp" />
          <Metric label="Tỷ lệ hoàn thành" value={d.startedCount ? `${Math.round((d.submittedCount / d.startedCount) * 100)}%` : '—'} icon="flag" tone={tones[3]} note="Lượt đã nộp / lượt bắt đầu" />
        </section>
        {d.submittedCount === 0 ? <section className={panel}><Empty icon="chart" title="Chưa có lượt nộp bài" text="Đề thi này chưa có lượt nộp bài để phân tích câu sai." /></section>
          : <>
            <section className={`${panel} p-5`}><h2 className="text-lg font-bold">Số sinh viên chọn sai – Top 10 câu</h2><p className="mb-6 mt-1 text-muted">Câu có nhiều sinh viên chọn sai nhất được tô đậm.</p>
              {d.topWrong.length ? <Chart name="Số sinh viên chọn sai theo câu" tone="danger" values={d.topWrong.map((w) => w.wrongStudents)} labels={d.topWrong.map((w) => `Câu ${w.number}`)} /> : <Empty icon="checkCircle" title="Không có câu nào bị chọn sai" text="Mọi lựa chọn đã nộp đều đúng (câu bỏ trống không tính)." />}
            </section>
            <section className={`${panel} overflow-hidden`}><div className="p-5"><h2 className="text-lg font-bold">Top 10 câu hỏi sai nhiều nhất</h2>
              <p className="mt-2 flex items-start gap-2 rounded-lg border border-[#b9cdfb] bg-[#eaf0ff] p-3 text-sm font-medium text-[#173f9f]"><Icon name="info" size={16} />Chỉ tính câu sinh viên CHỌN SAI; câu bỏ trống không tính (theo thủ tục dbo.ThongKe). Xếp theo số sinh viên chọn sai. Tỷ lệ sai = số lượt chọn sai / số lượt đã nộp ({fmt(d.submittedCount)}).</p></div>
              {d.topWrong.length ? <TableWrap label="Top 10 câu sai"><table className="w-full min-w-[760px]"><thead className="border-y border-line bg-canvas"><tr>{['Hạng', 'Câu số', 'Part', 'Nội dung rút gọn', 'Số SV sai', 'Số lượt sai', 'Tỷ lệ sai (%)'].map((t) => <th key={t} className={th}>{t}</th>)}</tr></thead>
                <tbody className="divide-y divide-line">{d.topWrong.map((w, i) => <tr key={w.number} className="hover:bg-[#fafbfe]">
                  <td className={td}>{i + 1}</td>
                  <td className={td}><button onClick={() => navigate(`/exams/${d.examId}?q=${w.number}`)} className="min-h-11 font-semibold text-brand hover:underline" title="Mở câu này trong xem trước">{w.number}</button></td>
                  <td className={td}>{w.part ?? '—'}</td>
                  <td className={td} lang="en">{w.stem ? short(w.stem) : <span className="italic text-muted" lang="vi">Chỗ trống ({w.number}) trong bài đọc Part 6</span>}</td>
                  <td className={`${td} tabular-nums`}>{fmt(w.wrongStudents)}</td>
                  <td className={`${td} tabular-nums`}>{fmt(w.wrongAttempts)}</td>
                  <td className={td}><div className="flex min-w-32 items-center gap-2"><div className="h-2 flex-1 rounded-full bg-red-100"><div className="h-full rounded-full bg-[#be343f]" style={{ width: `${Math.min(100, w.wrongRate)}%` }} /></div><span className="w-12 text-right font-semibold tabular-nums text-red-800">{w.wrongRate.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%</span></div></td>
                </tr>)}</tbody></table></TableWrap> : <Empty icon="checkCircle" text="Chưa có câu nào bị chọn sai." />}
            </section>
          </>}
      </>)}
  </>
}
