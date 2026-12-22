// Danh sách đề thi: tìm theo tên, lọc trạng thái, sắp xếp theo ngày, phân trang (đều do API xử lý).
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { api, type ExamStatus } from '../api'
import { useExamActions } from '../components/ExamActions'
import ExamTable from '../components/ExamTable'
import { statusLabel, statusOrder } from '../format'
import { useDebounced, useLoad } from '../hooks'
import { Button, Empty, ErrorState, Header, Icon, TableSkeleton, panel, selectField } from '../ui'

const PAGE_SIZE = 5

export default function Exams() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const status = (params.get('status') ?? '') as ExamStatus | ''
  const sort = params.get('sort') === 'oldest' ? 'oldest' : 'newest'
  const page = Math.max(1, Number(params.get('page')) || 1)
  const [term, setTerm] = useState(q)
  const debounced = useDebounced(term)

  const patch = (next: Record<string, string | null>) => {
    const p = new URLSearchParams(params)
    for (const [k, v] of Object.entries(next)) { if (v) p.set(k, v); else p.delete(k) }
    setParams(p, { replace: true })
  }
  useEffect(() => { setTerm(q) }, [q])
  useEffect(() => { if (debounced.trim() !== q) patch({ q: debounced.trim() || null, page: null }) }, [debounced]) // eslint-disable-line react-hooks/exhaustive-deps

  const { data, error, loading, reload } = useLoad(() => api.exams({ keyword: q, status, page, pageSize: PAGE_SIZE, sort }), [q, status, page, sort])
  const actions = useExamActions(() => reload())
  const pageCount = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1
  const cur = Math.min(page, pageCount)
  const counts: Record<ExamStatus, number> = { NHAP: data?.countDraft ?? 0, DA_XUAT_BAN: data?.countPublished ?? 0, DA_DONG: data?.countClosed ?? 0 }

  useEffect(() => { if (data && page > pageCount) patch({ page: pageCount > 1 ? String(pageCount) : null }) }, [data]) // eslint-disable-line react-hooks/exhaustive-deps

  return <>
    <Header title="Danh sách đề thi" description="Tìm, xem trước và quản lý các đề thi TOEIC Reading." action={<Button onClick={() => navigate('/upload')}><Icon name="plus" size={18} />Tải đề thi mới</Button>} />
    <section className={`${panel} overflow-hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex w-full max-w-[320px] items-center gap-2 rounded-lg border border-[#c9d3e3] px-3 text-muted focus-within:ring-2 focus-within:ring-brand"><Icon name="search" size={17} /><input aria-label="Tìm theo tên đề" placeholder="Tìm theo tên đề..." value={term} onChange={(e) => setTerm(e.target.value)} className="min-h-11 w-full min-w-0 text-ink outline-none focus-visible:outline-none" />{term && <button aria-label="Xóa từ khóa" className="text-muted hover:text-ink" onClick={() => setTerm('')}><Icon name="x" size={16} /></button>}</div>
        <div className="flex flex-wrap gap-2">
          <select aria-label="Lọc theo trạng thái" value={status} onChange={(e) => patch({ status: e.target.value || null, page: null })} className={selectField}><option value="">Tất cả trạng thái{data ? ` (${data.countAll})` : ''}</option>{statusOrder.map((s) => <option key={s} value={s}>{statusLabel[s]}{data ? ` (${counts[s]})` : ''}</option>)}</select>
          <select aria-label="Sắp xếp theo ngày" value={sort} onChange={(e) => patch({ sort: e.target.value === 'oldest' ? 'oldest' : null, page: null })} className={selectField}><option value="newest">Mới nhất trước</option><option value="oldest">Cũ nhất trước</option></select>
        </div>
      </div>
      {error ? <ErrorState text={error} retry={reload} />
        : loading && !data ? <TableSkeleton />
        : !data?.countAll ? <Empty icon="file" title="Chưa có đề thi" text="Tải đề thi đầu tiên từ file Word để bắt đầu quản lý." action={<Button onClick={() => navigate('/upload')}><Icon name="plus" size={18} />Tải đề thi mới</Button>} />
        : !data.items.length ? <Empty icon="search" title="Không tìm thấy đề thi" text="Thử đổi từ khóa hoặc bộ lọc trạng thái." action={<Button kind="secondary" onClick={() => { setTerm(''); setParams(new URLSearchParams(), { replace: true }) }}>Xóa bộ lọc</Button>} />
        : <div className={loading ? 'opacity-60 transition' : ''} aria-busy={loading}><ExamTable rows={data.items} detailed actions={actions} /></div>}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line p-4"><p className="text-muted">{data?.total ? `${(cur - 1) * PAGE_SIZE + 1}–${Math.min(cur * PAGE_SIZE, data.total)} / ${data.total} đề thi` : '0 đề thi'}</p><div className="flex items-center gap-2"><Button kind="secondary" disabled={cur <= 1 || loading} onClick={() => patch({ page: cur - 1 > 1 ? String(cur - 1) : null })}><Icon name="left" size={15} />Trước</Button><span className="px-1 font-semibold">{cur} / {pageCount}</span><Button kind="secondary" disabled={cur >= pageCount || loading} onClick={() => patch({ page: String(cur + 1) })}>Sau<Icon name="right" size={15} /></Button></div></div>
    </section>
    {actions.modal}
  </>
}
