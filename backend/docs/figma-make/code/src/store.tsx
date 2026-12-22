import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  computeIssues, dateTimeLabel, groupOf, initialExams, makeQuestion, pageLabels, sampleErrors, seedHistory, seedQuestions,
  type ErrRow, type Exam, type Page, type Question, type Status,
} from './lib'

type Toast = { id: number; text: string; type: 'success' | 'error' | 'info' }
type ModalKind = null | 'publish' | 'delete' | 'close'
export type Up = { phase: 'idle' | 'checking' | 'error' | 'success'; file: File | null; name: string; minutes: number; shuffleQ: boolean; shuffleA: boolean; progress: number; errors: ErrRow[] }
const freshUp: Up = { phase: 'idle', file: null, name: '', minutes: 75, shuffleQ: false, shuffleA: false, progress: 0, errors: [] }
const readPage = (): Page => { const p = window.location.hash.slice(1); return Object.hasOwn(pageLabels, p) ? (p as Page) : 'dashboard' }

function useAppState() {
  const [page, setPage] = useState<Page>(readPage)
  const [exams, setExams] = useState(initialExams)
  const [staged, setStaged] = useState<Exam | null>(null)
  const [active, setActive] = useState(8)
  const [statsId, setStatsId] = useState(6)
  const [q, setQ] = useState(1)
  const [collapsed, setCollapsed] = useState(false)
  const [mobile, setMobile] = useState(false)
  const [profile, setProfile] = useState(false)
  const [toast, setToast] = useState<Toast | null>(null)
  const [modal, setModal] = useState<ModalKind>(null)
  const [qView, setQView] = useState<{ examId: number; n: number } | null>(null)
  const [leave, setLeave] = useState<{ run: () => void } | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [pg, setPg] = useState(1)
  const [flags, setFlags] = useState<Record<string, boolean>>({ '8-12': true, '8-57': true, '8-91': true })
  const [questions, setQuestions] = useState<Record<string, Question>>(seedQuestions)
  const [drafts, setDrafts] = useState<Record<string, Question>>({})
  const [editVersion, setEditVersion] = useState(0)
  const [history, setHistory] = useState<Record<number, { time: string; note: string }[]>>({})
  const [previewed, setPreviewed] = useState<Record<number, boolean>>({ 2: true, 3: true, 4: true, 5: true, 6: true, 7: true })
  const [up, setUp] = useState<Up>(freshUp)
  const timer = useRef<number | undefined>(undefined)
  const guard = useRef(false)
  const goRef = useRef<(p: Page, force?: boolean) => void>(() => {})

  const notify = useCallback((text: string, type: Toast['type'] = 'success') => setToast({ id: Date.now(), text, type }), [])

  const exam = exams.find((e) => e.id === active) ?? (staged && staged.id === active ? staged : undefined) ?? exams[0]
  const isStaged = !!staged && staged.id === active && !exams.some((e) => e.id === active)
  const locked = !!exam && (exam.status !== 'Nháp' || isStaged)

  const savedQ = (id: number, n: number) => questions[`${id}-${n}`] ?? makeQuestion(n)
  const effQ = (id: number, n: number) => drafts[`${id}-${n}`] ?? savedQ(id, n)
  const dirtyKeys = useMemo(
    () => Object.keys(drafts).filter((k) => JSON.stringify(drafts[k]) !== JSON.stringify(questions[k] ?? makeQuestion(Number(k.split('-')[1])))),
    [drafts, questions],
  )
  const dirty = dirtyKeys.length > 0
  const issues = useMemo(
    () => (exam ? computeIssues((n) => drafts[`${exam.id}-${n}`] ?? questions[`${exam.id}-${n}`] ?? makeQuestion(n)) : {}),
    [exam?.id, drafts, questions], // eslint-disable-line react-hooks/exhaustive-deps
  )
  const savedIssues = (id: number) => computeIssues((n) => savedQ(id, n))
  const flaggedNums = (id: number) => Object.keys(flags).filter((k) => flags[k] && k.startsWith(`${id}-`)).map((k) => Number(k.split('-')[1])).sort((a, b) => a - b)

  useEffect(() => { guard.current = page === 'edit' && dirty })

  const go = (p: Page, force = false) => {
    if (force) guard.current = false
    if (!force && guard.current && p !== 'edit') { setLeave({ run: () => go(p, true) }); return }
    setPage(p); setMobile(false); setProfile(false); setModal(null); setQView(null)
    if (window.location.hash !== `#${p}`) window.location.hash = p
    window.scrollTo(0, 0)
  }
  goRef.current = go

  useEffect(() => {
    const onHash = () => {
      const next = readPage()
      if (guard.current && next !== 'edit') { window.location.hash = 'edit'; setLeave({ run: () => goRef.current(next, true) }); return }
      setPage(next); setMobile(false); setProfile(false); setModal(null); window.scrollTo(0, 0)
    }
    const onUnload = (e: BeforeUnloadEvent) => { if (guard.current) e.preventDefault() }
    window.addEventListener('hashchange', onHash); window.addEventListener('beforeunload', onUnload)
    return () => { window.removeEventListener('hashchange', onHash); window.removeEventListener('beforeunload', onUnload); window.clearInterval(timer.current) }
  }, [])
  useEffect(() => { document.title = `${pageLabels[page]} · TOEIC Admin` }, [page])

  const list = () => { setSearch(''); setStatusFilter('all'); setPg(1); go('exams') }
  const openExam = (id: number, target: 'preview' | 'edit' | 'session', n?: number) => {
    if (n !== undefined) setQ(n); else if (id !== active) setQ(1)
    setActive(id)
    if (target === 'preview') setPreviewed((p) => ({ ...p, [id]: true }))
    go(target)
  }
  const updateExam = (id: number, patch: Partial<Exam>) => {
    setExams((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)))
    setStaged((s) => (s && s.id === id ? { ...s, ...patch } : s))
  }
  const setStatus = (id: number, status: Status) => updateExam(id, { status })
  const openPublish = (id: number) => { setActive(id); setModal('publish') }
  const askDelete = (id: number) => { setActive(id); setModal('delete') }
  const askClose = (id: number) => { setActive(id); setModal('close') }
  const deleteExam = (id: number) => {
    const rest = exams.filter((e) => e.id !== id)
    setExams(rest); if (rest[0]) { setActive(rest[0].id); setStatsId(rest[0].id) }
    setModal(null); notify('Đã xóa đề thi.')
  }
  const toggleFlag = (id: number, n: number) => {
    const k = `${id}-${n}`; const on = !flags[k]
    setFlags((f) => ({ ...f, [k]: on })); notify(on ? `Đã đánh dấu câu ${n} cần sửa.` : `Đã bỏ đánh dấu câu ${n}.`, 'info')
  }

  /* ----- editing ----- */
  const updateDraft = (n: number, patch: Partial<Question>) => {
    if (!exam || locked) return
    const k = `${exam.id}-${n}`
    setDrafts((d) => ({ ...d, [k]: { ...(d[k] ?? savedQ(exam.id, n)), ...patch } }))
  }
  const undoDraft = (n: number) => {
    if (!exam) return
    setDrafts((d) => { const c = { ...d }; delete c[`${exam.id}-${n}`]; return c })
    setEditVersion((v) => v + 1); notify(`Đã hoàn tác thay đổi chưa lưu của câu ${n}.`, 'info')
  }
  const discardDrafts = () => { setDrafts({}); setEditVersion((v) => v + 1) }
  const saveDrafts = (silent = false) => {
    if (!exam || !dirtyKeys.length || locked) return false
    const id = exam.id; const nums = dirtyKeys.map((k) => Number(k.split('-')[1])).sort((a, b) => a - b)
    setQuestions((prev) => {
      const next = { ...prev }
      for (const k of dirtyKeys) {
        const n = Number(k.split('-')[1]); const d = drafts[k]; const base = prev[k] ?? makeQuestion(n)
        next[k] = d
        if (d.passage !== undefined && (d.passage !== base.passage || JSON.stringify(d.passageRich) !== JSON.stringify(base.passageRich))) {
          const g = groupOf(n)
          for (let m = g.start; m <= g.end; m++) if (m !== n) { const mk = `${id}-${m}`; next[mk] = { ...(next[mk] ?? makeQuestion(m)), passage: d.passage, passageRich: d.passageRich } }
        }
      }
      return next
    })
    setDrafts({})
    setHistory((h) => ({ ...h, [id]: [{ time: dateTimeLabel(new Date()), note: `Sửa câu ${nums.join(', ')}` }, ...(h[id] ?? seedHistory)] }))
    if (!silent) notify(`Đã lưu thay đổi (${nums.length} câu).`)
    return true
  }

  /* ----- upload ----- */
  const patchUp = (p: Partial<Up>) => setUp((u) => ({ ...u, ...p }))
  const startUpload = () => { window.clearInterval(timer.current); setUp(freshUp); setStaged(null); go('upload') }
  const receiveFile = (f?: File) => {
    if (!f || up.phase === 'checking') return
    setUp((u) => ({ ...u, file: f, phase: 'idle', errors: [], name: u.name.trim() ? u.name : f.name.replace(/\.docx$/i, '') }))
  }
  const makeStaged = (u: Up): Exam => ({ id: Date.now(), name: u.name.trim() || 'TOEIC Reading – Đề mới', date: new Date(), status: 'Nháp', minutes: u.minutes || 75, attempts: 0, score: 0, completion: 0, shuffleQ: u.shuffleQ, shuffleA: u.shuffleA, opening: '', closing: '' })
  const runImport = async (mode: 'file' | 'error' | 'success') => {
    if (up.phase === 'checking') return
    if (mode === 'file' && !up.file) { notify('Vui lòng chọn file .docx trước khi kiểm tra.', 'error'); return }
    const snap = up
    setUp((u) => ({ ...u, phase: 'checking', progress: 8, errors: [] }))
    let invalid = ''
    if (mode === 'file' && snap.file) {
      try {
        const b = new Uint8Array(await snap.file.slice(0, 4).arrayBuffer())
        if (!/\.docx$/i.test(snap.file.name) || b[0] !== 80 || b[1] !== 75) invalid = 'File không đúng định dạng Word (.docx). Hãy chọn lại file.'
      } catch { invalid = 'Không đọc được file. Hãy chọn lại file.' }
    }
    let n = 8
    timer.current = window.setInterval(() => {
      n = Math.min(n + 23, 100); setUp((u) => ({ ...u, progress: n }))
      if (n < 100) return
      window.clearInterval(timer.current)
      if (invalid || mode === 'error') {
        setUp((u) => ({ ...u, phase: 'error', errors: invalid ? [{ row: 'Tệp tải lên', type: 'Định dạng tệp', desc: invalid }] : sampleErrors }))
        notify('Import thất bại – không có dữ liệu nào được lưu.', 'error'); return
      }
      setStaged(makeStaged(snap)); setUp((u) => ({ ...u, phase: 'success' }))
      notify('Import thành công 100 câu hỏi. Hãy xem trước rồi lưu vào hệ thống.')
    }, 210)
  }
  const saveStaged = () => {
    if (!staged || exams.some((e) => e.id === staged.id)) return
    setExams((prev) => [staged, ...prev]); setActive(staged.id)
    notify('Đã lưu đề thi vào hệ thống (trạng thái Nháp).')
  }
  const seedUpload = (phase: Up['phase']) => {
    window.clearInterval(timer.current)
    const u: Up = { ...freshUp, phase, name: 'TOEIC Reading Practice 09', file: null, progress: phase === 'checking' ? 62 : 0, errors: phase === 'error' ? sampleErrors : [] }
    setUp(u); setStaged(phase === 'success' ? makeStaged(u) : null)
    go('upload')
  }
  useEffect(() => { if (up.phase === 'success' && staged) setActive(staged.id) }, [up.phase, staged?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  return {
    page, go, exams, setExams, staged, active, setActive, statsId, setStatsId, q, setQ, collapsed, setCollapsed, mobile, setMobile, profile, setProfile,
    toast, notify, dismissToast: () => setToast(null), modal, setModal, qView, setQView, leave, setLeave, search, setSearch, statusFilter, setStatusFilter, pg, setPg,
    flags, toggleFlag, flaggedNums, questions, drafts, savedQ, effQ, dirty, dirtyKeys, issues, savedIssues, updateDraft, undoDraft, discardDrafts, saveDrafts, editVersion,
    history, previewed, exam, isStaged, locked, list, openExam, updateExam, setStatus, openPublish, askDelete, askClose, deleteExam,
    up, patchUp, startUpload, receiveFile, runImport, saveStaged, seedUpload,
  }
}
export type App = ReturnType<typeof useAppState>
const Ctx = createContext<App | null>(null)
export function AppProvider({ children }: { children: ReactNode }) {
  const state = useAppState()
  return <Ctx.Provider value={state}>{children}</Ctx.Provider>
}
export function useApp() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useApp must be used inside AppProvider')
  return c
}
