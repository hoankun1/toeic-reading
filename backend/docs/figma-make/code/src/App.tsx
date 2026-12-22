import { useEffect, useRef, useState, type ReactNode, type FormEvent } from 'react'

const paths = {
  logo: 'M4 19V5a2 2 0 0 1 2-2h13v17H6a2 2 0 0 1 0-4h13M8 7h7M8 11h5',
  home: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  file: 'M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10zM13 3v7h7M8 14h8m-8 3h5',
  upload: 'M12 16V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  chart: 'M4 4v16h16M9 15v-4m5 4V7m5 8V4',
  logout: 'M10 17l5-5-5-5m5 5H3m10-9h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5',
  search: 'M21 21l-4.3-4.3M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0z',
  chevron: 'm6 9 6 6 6-6', right: 'm9 18 6-6-6-6', left:'m15 18-6-6 6-6',
  plus: 'M12 5v14M5 12h14', arrow: 'M4 12h15m-6-6 6 6-6 6',
  users: 'M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m18 0v-2a4 4 0 0 0-3-4M13.5 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM17 3a4 4 0 0 1 0 8',
  check: 'm5 12 4 4L19 6', checkCircle:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0zM7 12l3 3 7-7',
  target:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zm-4 0a5 5 0 1 1-10 0 5 5 0 0 1 10 0zm-4 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0z',
  eye: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  edit: 'm16 4 4 4M4 20l4-.8L21 6l-3-3L4.8 16z', send:'m22 2-7 20-4-9-9-4 20-7zM11 13 22 2',
  trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  x:'m6 6 12 12M18 6 6 18', menu:'M4 6h16M4 12h16M4 18h16',
  calendar:'M8 3v4m8-4v4M4 10h16M5 5h14a1 1 0 0 1 1 1v14H4V6a1 1 0 0 1 1-1z',
  clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0zM12 6v6l4 2',
  alert:'M12 3 2 20h20L12 3zm0 6v4m0 3v.5', bulb:'M9 18h6m-5 3h4m-5-6c0-2-3-3-3-7a6 6 0 0 1 12 0c0 4-3 5-3 7',
} as const
type IconName = keyof typeof paths
function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><path d={paths[name]} /></svg>
}

type Status = 'Nháp' | 'Đã xuất bản' | 'Đã đóng'
type Exam = { id: number; name: string; date: Date; status: Status; minutes: number; attempts: number; score: number; completion: number; shuffleQ?: boolean; shuffleA?: boolean; opening?: string; closing?: string }
type Page = 'login' | 'dashboard' | 'exams' | 'upload' | 'preview' | 'stats'
type RichRun = { text:string; bold?:boolean; italic?:boolean; underline?:boolean }
type Question = { text: string; rich?:RichRun[]; passage?: string; passageRich?:RichRun[]; answers: string[]; correct: number; hint: string; shuffleQ: boolean; shuffleA: boolean }
const statuses: Status[] = ['Nháp', 'Đã xuất bản', 'Đã đóng']
const pageLabels: Record<Page, string> = { login: 'Đăng nhập', dashboard: 'Tổng quan', exams: 'Đề thi', upload: 'Tải đề lên', preview: 'Xem trước đề thi', stats: 'Thống kê' }
const nav: { page: Page; icon: IconName }[] = [{ page:'dashboard', icon:'home' }, { page:'exams', icon:'file' }, { page:'upload', icon:'upload' }, { page:'stats', icon:'chart' }]
const daysAgo = (offset: number) => { const date = new Date(); date.setDate(date.getDate() - offset); return date }
const dateLabel = (date: Date) => date.toLocaleDateString('vi-VN', {day:'2-digit',month:'2-digit',year:'numeric'})
const number = (n: number) => n.toLocaleString('vi-VN')
const initialExams: Exam[] = [
  ['TOEIC Reading Practice 08', 'Nháp', 0, 0, 0],
  ['TOEIC Reading Practice 07', 'Đã xuất bản', 240, 360, 91],
  ['TOEIC Reading Practice 06', 'Đã xuất bản', 315, 382, 95],
  ['TOEIC Reading Practice 05', 'Đã xuất bản', 195, 348, 89],
  ['TOEIC Reading Practice 04', 'Đã đóng', 272, 379, 94],
  ['TOEIC Reading Practice 03', 'Đã xuất bản', 148, 345, 90],
  ['TOEIC Reading Practice 02', 'Đã đóng', 78, 361, 92],
  ['TOEIC Reading Practice 01', 'Nháp', 0, 0, 0],
].map(([name,status,attempts,score,completion], i) => ({ id:8-i, name:String(name), status:status as Status, attempts:Number(attempts), score:Number(score), completion:Number(completion), date:daysAgo(i*3+1), minutes:75 }))
const part = (q: number) => q <= 30 ? 5 : q <= 46 ? 6 : 7
const templates = [
  ['All employees are required to submit their travel expenses _____ Friday afternoon.', 'by', 'at', 'in', 'on', 'Dùng “by” để chỉ hạn chót phải hoàn thành một việc.'],
  ['The office will be closed _____ the national holiday.', 'during', 'among', 'except', 'until', '“During” diễn tả sự việc xảy ra trong một khoảng thời gian.'],
  ['Please confirm your _____ for the training session by Monday.', 'attendance', 'attend', 'attended', 'attending', 'Sau tính từ sở hữu “your” cần một danh từ.'],
  ['The new guidelines were _____ to all department managers.', 'distributed', 'distributing', 'distribution', 'distribute', 'Cấu trúc bị động sử dụng “were” và quá khứ phân từ.'],
]
function makeQuestion(q: number, exam?: Exam): Question {
  const p = part(q)
  const item = templates[(q-1) % templates.length]
  const passage = p === 6 ? 'To: All staff\nSubject: Office relocation\n\nOur customer service team will move to the second floor on Monday. Please label your equipment before leaving on Friday. The facilities team will handle the move over the weekend. If you have any questions, please contact Mia in Administration.' : 'Notice: Riverside Library\n\nStarting May 12, the library will extend its weekday opening hours until 8 P.M. The meeting room may be reserved online up to one week in advance. Weekend opening hours will remain unchanged.'
  const dependent = (p === 6 ? [
    ['When will the team move to the second floor?', 'On Monday', 'On Thursday', 'On Friday', 'On Saturday'],
    ['What are staff asked to do before leaving?', 'Label their equipment', 'Reserve a room', 'Call a customer', 'Pack the library books'],
    ['Who will handle the move?', 'The facilities team', 'The finance team', 'The customer service team', 'A vendor'],
    ['Who can answer questions about the move?', 'Mia', 'The director', 'A librarian', 'The receptionist'],
  ] : [
    ['What is the purpose of the notice?', 'To announce longer opening hours', 'To advertise a new branch', 'To recruit volunteers', 'To cancel an event'],
    ['When will the new hours begin?', 'May 12', 'May 1', 'June 12', 'June 1'],
    ['How can visitors reserve the meeting room?', 'Online', 'By post', 'At a branch only', 'Through a vendor'],
    ['Which opening hours will remain unchanged?', 'Weekend hours', 'Monday hours', 'All weekday hours', 'Friday hours'],
  ])[q % 4]
  return { text:p === 5 ? item[0] : dependent[0], passage:p === 5 ? undefined : passage, answers:(p === 5 ? item : dependent).slice(1,5), correct:0, hint:p === 5 ? item[5] : 'Đối chiếu từ khóa trong câu hỏi với thông tin trong đoạn văn.', shuffleQ:!!exam?.shuffleQ, shuffleA:!!exam?.shuffleA }
}
const panel = 'rounded-xl border border-line bg-white shadow-[0_2px_5px_#17243c05]'
const field = 'min-h-11 w-full rounded-lg border border-[#dce3ef] bg-white px-3 py-2 text-ink placeholder:text-muted'
const iconButton = 'inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-[#edf2ff] hover:text-brand'
const btn = (kind = 'primary') => 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-center font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ' + (kind === 'primary' ? 'bg-brand text-white hover:bg-[#1842b9]' : kind === 'danger' ? 'bg-[#b42329] text-white hover:bg-[#951b22]' : 'border border-line bg-white text-ink hover:bg-slate-50')
function Button({ children, onClick, kind, type = 'button', disabled }: {children: ReactNode; onClick?: () => void; kind?: string; type?: 'submit' | 'button'; disabled?: boolean}) {
  return <button type={type} onClick={onClick} disabled={disabled} className={btn(kind)}>{children}</button>
}
function Badge({ status }: { status: Status }) {
  return <span className={'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ' + (status === 'Đã xuất bản' ? 'bg-[#e5f7ef] text-[#136648]' : status === 'Nháp' ? 'bg-[#fff4de] text-[#87520c]' : 'bg-[#edf0f5] text-[#4d5b70]')}><span className="size-1.5 rounded-full bg-current" />{status}</span>
}
function Brand() {
  return <div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-[11px] bg-brand text-white"><Icon name="logo" size={22}/></span><div><div className="text-lg font-extrabold tracking-[-.55px]">TOEIC Admin<span className="text-brand">.</span></div><div className="text-xs font-semibold text-muted">Reading Management</div></div></div>
}
function Art({ login = false }: {login?: boolean}) {
  return <svg aria-hidden="true" viewBox="0 0 360 190" className={login ? 'w-full max-w-lg' : 'h-full w-full max-w-[355px]'} fill="none">
    <circle cx="213" cy="102" r="91" stroke="#a7c1ff" strokeOpacity=".30"/><circle cx="213" cy="102" r="72" stroke="#a7c1ff" strokeOpacity=".22"/><circle cx="213" cy="102" r="109" stroke="#a7c1ff" strokeOpacity=".20"/><path d="M15 144h45m-31 13h32m242-112h43m-28 12h23" stroke="#a8caff" strokeOpacity=".36" strokeLinecap="round"/>
    <g transform="rotate(-13 168 95)"><rect x="124" y="39" width="105" height="118" rx="13" fill="#83a6ff" stroke="#a9c1ff"/><path d="M139 65h51m-51 14h64m-64 14h54" stroke="#dbe6ff" strokeWidth="5" strokeLinecap="round"/></g>
    <g transform="rotate(10 218 99)"><rect x="169" y="39" width="101" height="119" rx="12" fill="#153bb4" fillOpacity=".32" transform="translate(4 6)"/><rect x="169" y="39" width="101" height="119" rx="12" fill="#eef4ff"/><rect x="183" y="54" width="30" height="27" rx="6" fill="#d7e5ff"/><path d="M190 63h15m-15 8h10m27-9h26m-26 10h18m-62 27h69m-69 13h62m-62 13h42m-42 13h59" stroke="#6c91ef" strokeWidth="4" strokeLinecap="round"/></g>
    <circle cx="271" cy="127" r="22" fill="#71e5cc" stroke="#d0fff5" strokeWidth="2"/><path d="m262 127 6 6 12-13" stroke="#095e58" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/><path d="M101 50v16m-8-8h16m189 18v14m-7-7h14" stroke="#a9f2ea" strokeWidth="2" strokeLinecap="round"/><circle cx="112" cy="133" r="3" fill="#bdd0ff"/><circle cx="283" cy="33" r="4" fill="#9be9e2"/>
  </svg>
}
function Header({ title, description, action }: {title: string; description: string; action?: ReactNode}) {
  return <div className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-[30px] font-bold leading-tight tracking-[-.85px]">{title}</h1><p className="mt-2 text-muted">{description}</p></div>{action}</div>
}
function Metric({ label, value, icon, tone, note }: {label:string; value:ReactNode; icon:IconName; tone:string; note:string}) {
  return <article className={`${panel} flex min-w-0 gap-3 p-4 xl:p-5`}><span className={`grid size-11 shrink-0 place-items-center rounded-[10px] ${tone}`}><Icon name={icon}/></span><div className="min-w-0"><p className="font-medium text-muted">{label}</p><div className="mt-1 text-[27px] font-bold leading-tight tracking-[-.7px]">{value}</div><p className="mt-1 text-sm text-muted">{note}</p></div></article>
}
function Empty({ text }: {text:string}) {
  return <div className="grid justify-items-center gap-3 p-8 text-center text-muted"><span className="grid size-12 place-items-center rounded-xl bg-[#edf2ff] text-brand"><Icon name="file"/></span><p>{text}</p></div>
}
function Chart({ values, labels, mode = 'bar', max, name }: {values:number[]; labels:string[]; mode?:'bar'|'line'; max?:number; name:string}) {
  const limit = max ?? Math.max(40, Math.ceil(Math.max(...values)/40)*40)
  return <div role="img" aria-label={`${name}: ${labels.map((l,i)=>`${l}: ${values[i]}`).join(', ')}`} className="flex gap-2" >
    <div aria-hidden="true" className="relative h-[156px] w-8 shrink-0 text-right text-xs text-muted">{[4,3,2,1,0].map(n=><span key={n} className="absolute right-0 -translate-y-1/2" style={{top:`${(4-n)*25}%`}}>{Math.round(limit*n/4)}</span>)}</div>
    <div aria-hidden="true" className="min-w-0 flex-1">
      <div className="relative h-[156px] border-b border-line">
        {[0,25,50,75].map(n=><div key={n} className="absolute inset-x-0 border-t border-dashed border-line" style={{top:`${n}%`}}/>)}
        {mode === 'bar' ? <div className="absolute inset-0 flex items-end">{values.map((v,i)=><div key={i} className="flex h-full flex-1 items-end justify-center"><div title={`${labels[i]}: ${v}`} className={`w-[58%] max-w-[54px] rounded-t-md ${v > 0 && v === Math.max(...values) ? 'bg-brand' : 'bg-[#9eb8ff]'}`} style={{height:`${v/limit*100}%`}}/></div>)}</div> : <svg className="absolute inset-0 size-full overflow-visible" viewBox="0 0 600 156" preserveAspectRatio="none"><defs><linearGradient id="area" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#dbe6ff"/><stop offset="1" stopColor="#f6f9ff"/></linearGradient></defs><polygon points={`0,156 ${values.map((v,i)=>`${(i+.5)*600/values.length},${156-v/limit*156}`).join(' ')} 600,156`} fill="url(#area)"/><polyline points={values.map((v,i)=>`${(i+.5)*600/values.length},${156-v/limit*156}`).join(' ')} fill="none" stroke="#1e4fd8" strokeWidth="3" vectorEffect="non-scaling-stroke"/>{values.map((v,i)=><circle key={i} cx={(i+.5)*600/values.length} cy={156-v/limit*156} r="4" fill="#1e4fd8"><title>{labels[i]}: {v}</title></circle>)}</svg>}
      </div>
      <div className="mt-3 flex text-center text-xs font-medium text-muted">{labels.map((l,i)=><span key={i} className="flex-1">{l}</span>)}</div>
    </div>
  </div>
}
function Modal({ title, children, close }: {title:string; children:ReactNode; close:()=>void}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(()=>{ const dialog=ref.current; dialog?.showModal(); return ()=>dialog?.close() },[])
  return <dialog ref={ref} aria-labelledby="modal-title" onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget)close()}} className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl rounded-2xl bg-white p-0 text-ink shadow-2xl backdrop:bg-[#15233e]/50"><div className="p-5 sm:p-6"><div className="mb-4 flex items-center justify-between gap-3"><h2 id="modal-title" className="text-xl font-bold">{title}</h2><button className={iconButton} onClick={close} aria-label="Đóng hộp thoại"><Icon name="x"/></button></div>{children}</div></dialog>
}
function Toggle({ label, checked, onChange }: {label:string; checked:boolean; onChange:(v:boolean)=>void}) {
  return <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 font-medium"><span>{label}</span><input type="checkbox" role="switch" checked={checked} onChange={e=>onChange(e.target.checked)} className="peer sr-only"/><span className="relative h-6 w-11 shrink-0 rounded-full bg-[#77859c] after:absolute after:left-[3px] after:top-[3px] after:size-[18px] after:rounded-full after:bg-white peer-checked:bg-brand peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand"/></label>
}

const errors = [
  ['Câu 12','Đáp án','Thiếu tag đáp án đúng'],
  ['Câu 57','Thứ tự','Sai số thứ tự câu 57'],
  ['Câu 23 và 88','Trùng lặp','Nội dung câu hỏi bị trùng lặp (câu 23 và 88)'],
  ['Câu 91','Đáp án','Thiếu đáp án D'],
]
const tones = ['bg-[#eaf0ff] text-brand','bg-[#e1f7f2] text-[#0b7163]','bg-[#f0ebff] text-[#6543bb]','bg-[#fff1de] text-[#945308]']
const th = 'px-4 py-3 text-left text-sm font-semibold text-muted'
const td = 'px-4 py-2.5'
const readPage = (): Page => {
  const p = window.location.hash.slice(1)
  return Object.hasOwn(pageLabels,p) ? p as Page : 'dashboard'
}

export default function App() {
  const [page,setPage] = useState<Page>(readPage)
  const [exams,setExams] = useState(initialExams)
  const [active,setActive] = useState(8)
  const [statsId,setStatsId] = useState(6)
  const [search,setSearch] = useState('')
  const [status,setStatus] = useState('all')
  const [pg,setPg] = useState(1)
  const [range,setRange] = useState('all')
  const [mobile,setMobile] = useState(false)
  const [profile,setProfile] = useState(false)
  const [toast,setToast] = useState('')
  const [modal,setModal] = useState<'publish'|'delete'|'edit'|null>(null)
  const [q,setQ] = useState(1)
  const [questions,setQuestions] = useState<Record<string,Question>>({})
  const [draft,setDraft] = useState<Question | null>(null)
  const [openTime,setOpenTime] = useState('')
  const [closeTime,setCloseTime] = useState('')
  const [examName,setExamName] = useState('')
  const [minutes,setMinutes] = useState(75)
  const [shuffleQ,setShuffleQ] = useState(false)
  const [shuffleA,setShuffleA] = useState(false)
  const [file,setFile] = useState<File | null>(null)
  const [drag,setDrag] = useState(false)
  const [upload,setUpload] = useState<'idle'|'checking'|'error'|'success'>('idle')
  const [uploadError,setUploadError] = useState('')
  const [progress,setProgress] = useState(0)
  const [importId,setImportId] = useState<number|null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const globalSearch = useRef<HTMLInputElement>(null)
  const overview = useRef<HTMLElement>(null)
  const uploadTimer = useRef<number | undefined>(undefined)
  const exam = exams.find(e=>e.id===active) ?? exams[0]
  const statsExam = exams.find(e=>e.id===statsId) ?? exams[0]
  const currentQuestion = questions[`${exam?.id}-${q}`] ?? makeQuestion(q,exam)
  const [partTab,setPartTab] = useState(5)

  useEffect(()=>{
    const onHash = ()=>{setPage(readPage());setMobile(false);setProfile(false);setModal(null);window.scrollTo(0,0)}
    const onKey = (e:KeyboardEvent)=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'&&globalSearch.current){e.preventDefault();globalSearch.current.focus()}}
    window.addEventListener('hashchange',onHash);window.addEventListener('keydown',onKey)
    return ()=>{window.removeEventListener('hashchange',onHash);window.removeEventListener('keydown',onKey);window.clearInterval(uploadTimer.current)}
  },[])
  useEffect(()=>{if(!toast)return;const id=window.setTimeout(()=>setToast(''),3800);return ()=>window.clearTimeout(id)},[toast])
  useEffect(()=>{document.title=`${pageLabels[page]} · TOEIC Admin`},[page])
  const go = (p:Page) => {setPage(p);setMobile(false);setProfile(false);setModal(null);if(window.location.hash!==`#${p}`)window.location.hash=p;window.scrollTo(0,0)}
  const list = () => {setSearch('');setStatus('all');setPg(1);go('exams')}
  const preview = (id:number) => {setActive(id);setQ(1);setPartTab(5);go('preview')}
  const selectQuestion = (id:number) => {setQ(id);setPartTab(part(id))}
  const edit = (e:Exam, n=1) => {setActive(e.id);selectQuestion(n);const question=questions[`${e.id}-${n}`]??makeQuestion(n,e);setDraft({...question,answers:[...question.answers]});setModal('edit')}
  const publish = (e:Exam) => {setActive(e.id);setOpenTime(e.opening??'');setCloseTime(e.closing??'');setModal('publish')}
  const startUpload = () => {window.clearInterval(uploadTimer.current);setFile(null);setExamName('');setMinutes(75);setShuffleQ(false);setShuffleA(false);setUpload('idle');setUploadError('');setImportId(null);go('upload')}
  const receive = (f?:File) => {if(!f || upload==='checking')return;setFile(f);setUpload('idle');setUploadError('');if(!examName.trim())setExamName(f.name.replace(/\.docx$/i,''))}
  const runImport = async (mode:'file'|'error'|'success') => {
    if(upload==='checking')return
    if(mode==='file'&&!file){setUploadError('Vui lòng chọn một file .docx.');return}
    setUpload('checking');setUploadError('');setProgress(8)
    let invalid = ''
    if(mode==='file'&&file){
      try { const bytes=new Uint8Array(await file.slice(0,4).arrayBuffer());if(!/\.docx$/i.test(file.name)||bytes[0]!==80||bytes[1]!==75)invalid='File không đúng định dạng Word (.docx). Hãy chọn lại file.' }
      catch {invalid='Không đọc được file. Hãy chọn lại file.'}
    }
    let n=8
    uploadTimer.current=window.setInterval(()=>{
      n=Math.min(n+23,100);setProgress(n)
      if(n<100)return
      window.clearInterval(uploadTimer.current)
      if(invalid||mode==='error'){setUploadError(invalid);setUpload('error');return}
      const id=Date.now()
      setExams(prev=>[{id,name:examName.trim()||'TOEIC Reading – Đề mới',date:new Date(),status:'Nháp',minutes,attempts:0,score:0,completion:0,shuffleQ,shuffleA},...prev])
      setImportId(id);setUpload('success');setToast('Đã thêm đề nháp vào danh sách.')
    },210)
  }
  const searched = exams.filter(e=>e.name.toLocaleLowerCase('vi').includes(search.trim().toLocaleLowerCase('vi'))&&(status==='all'||e.status===status))
  const pageCount=Math.max(1,Math.ceil(searched.length/5))
  const currentPage=Math.min(pg,pageCount)
  const totals = exams.reduce((acc,e)=>({attempts:acc.attempts+e.attempts,score:acc.score+e.score*e.attempts}),{attempts:0,score:0})
  const chartExams=[...exams].filter(e=>e.attempts>0&&(range==='all'||e.status==='Đã xuất bản')).sort((a,b)=>a.id-b.id).slice(-6)
  const totalOpen=exams.filter(e=>e.status==='Đã xuất bản'&&(!e.opening||new Date(e.opening)<=new Date())&&(!e.closing||new Date(e.closing)>new Date())).length
  const searchSubmit = (e:FormEvent) => {e.preventDefault();setStatus('all');setPg(1);go('exams')}

  function examTable(rows:Exam[], detailed=false) {
    if(!rows.length)return <Empty text="Không tìm thấy đề thi phù hợp."/>
    return <div className="overflow-x-auto"><table className="w-full min-w-[670px] text-left"><thead className="border-y border-line bg-[#f7f9fc]"><tr>{['Tên đề','Số câu','Thời gian','Ngày import','Trạng thái','Hành động'].map(x=><th key={x} scope="col" className={th}>{x}</th>)}</tr></thead><tbody className="divide-y divide-line">{rows.map(e=><tr key={e.id} className="hover:bg-[#fafbfe]"><td className={td}><button className="flex min-h-11 items-center gap-3 text-left font-semibold hover:text-brand" onClick={()=>preview(e.id)}><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#edf2ff] text-brand"><Icon name="file" size={16}/></span>{e.name}</button></td><td className={`${td} whitespace-nowrap text-muted`}>100 câu</td><td className={`${td} whitespace-nowrap text-muted`}>{e.minutes} phút</td><td className={`${td} whitespace-nowrap text-muted`}>{dateLabel(e.date)}</td><td className={td}><Badge status={e.status}/></td><td className={td}><div className="flex">{([{label:'Xem trước',icon:'eye',click:()=>preview(e.id)}, ...(detailed ? [{label:'Chỉnh sửa',icon:'edit',click:()=>edit(e)}, {label:'Xuất bản',icon:'send',click:()=>publish(e)}, {label:'Xóa',icon:'trash',click:()=>{setActive(e.id);setModal('delete')}}] : [])] as {label:string;icon:IconName;click:()=>void}[]).map(a=><button key={a.label} className={`${iconButton} ${a.icon==='trash'?'hover:bg-red-50 hover:text-red-700':''}`} onClick={a.click} aria-label={`${a.label}: ${e.name}`} title={a.label}><Icon name={a.icon} size={17}/></button>)}</div></td></tr>)}</tbody></table></div>
  }

  if(page==='login')return <main data-frame="GV/Login" className="grid min-h-screen place-items-center p-4 sm:p-8"><div className={`${panel} grid w-full max-w-[1056px] overflow-hidden md:grid-cols-2`}><section className="relative hidden min-h-[560px] flex-col justify-between overflow-hidden bg-gradient-to-br from-[#1638ae] via-brand to-[#3265eb] p-10 text-white md:flex"><div className="relative z-10 flex items-center gap-3 text-lg font-bold"><span className="grid size-10 place-items-center rounded-lg bg-white/15"><Icon name="logo"/></span> TOEIC Admin.</div><Art login/><div><p className="text-[30px] font-extrabold leading-tight tracking-tight">Quản lý đề thi TOEIC Reading</p><p className="mt-3 text-[#eef3ff]">Soạn đề, xuất bản và theo dõi kết quả thi trong cùng một không gian làm việc.</p></div></section><section className="self-center p-6 sm:p-12"><div className="mb-8 md:hidden"><Brand/></div><h1 className="text-3xl font-bold tracking-tight">Đăng nhập</h1><p className="mt-2 text-muted">Chào mừng giảng viên đến với TOEIC Admin.</p><form className="mt-7 grid gap-5" onSubmit={e=>{e.preventDefault();go('dashboard');setToast('Chào mừng thầy Hoàn!')}}><label className="grid gap-2 font-semibold">Email<input type="email" required autoComplete="username" placeholder="giangvien@example.edu.vn" className={field}/></label><label className="grid gap-2 font-semibold">Mật khẩu<input type="password" required autoComplete="current-password" placeholder="Nhập mật khẩu" className={field}/></label><Button type="submit">Đăng nhập <Icon name="arrow" size={17}/></Button><p className="text-muted">Chế độ dùng thử: nhập email hợp lệ và mật khẩu bất kỳ.</p></form></section></div></main>

  return <div className="min-h-screen lg:grid lg:grid-cols-[244px_minmax(0,1fr)]">
    {mobile&&<button aria-label="Đóng thanh điều hướng" className="fixed inset-0 z-30 bg-ink/40 lg:hidden" onClick={()=>setMobile(false)}/>}
    <aside className={`${mobile?'flex':'hidden'} fixed inset-y-0 left-0 z-40 w-[244px] flex-col border-r border-line bg-white lg:sticky lg:top-0 lg:flex lg:h-dvh`}><div className="px-6 py-6"><Brand/></div><div className="mx-5 border-t border-line"/><nav aria-label="Điều hướng chính" className="px-4 pt-6"><p className="mb-3 px-3 text-xs font-bold tracking-[.1em] text-muted">KHÔNG GIAN QUẢN LÝ</p><div className="grid gap-1.5">{nav.map(n=>{const selected=page===n.page||(page==='preview'&&n.page==='exams');return <button key={n.page} aria-current={selected?'page':undefined} onClick={()=>n.page==='exams'?list():n.page==='upload'?startUpload():go(n.page)} className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-left font-semibold ${selected?'bg-[#eaf0ff] text-brand':'text-muted hover:bg-canvas hover:text-ink'}`}><Icon name={n.icon} size={19}/>{pageLabels[n.page]}{selected&&<span className="ml-auto size-1.5 rounded-full bg-brand"/>}</button>})}</div></nav><div className="mt-auto p-4"><div className="mb-3 flex items-center gap-2.5 rounded-lg bg-[#f1f5fd] px-3 py-3 text-muted"><span className="size-2 shrink-0 rounded-full bg-[#0b816b]"/><span className="text-xs font-semibold">Môi trường dùng thử</span></div><button className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 font-semibold text-muted hover:bg-canvas" onClick={()=>go('login')}><Icon name="logout" size={19}/>Đăng xuất</button></div></aside>
    <div className="min-w-0">
      <header className="relative z-20 flex min-h-[72px] items-center gap-2 border-b border-line bg-white px-3 sm:gap-4 sm:px-6 xl:px-8">
        <button className={`${iconButton} lg:hidden`} aria-label="Mở thanh điều hướng" aria-expanded={mobile} onClick={()=>setMobile(!mobile)}><Icon name="menu"/></button>
        <div className="hidden items-center gap-2 whitespace-nowrap lg:flex"><span className="text-muted">Quản lý</span><Icon name="right" size={14}/><span className="font-semibold">{pageLabels[page]}</span></div>
        <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-4">
          <form onSubmit={searchSubmit} role="search" className="flex min-w-0 items-center gap-2 rounded-lg border border-line bg-[#f7f9fc] px-3 text-muted focus-within:ring-2 focus-within:ring-brand"><Icon name="search" size={17}/><input ref={globalSearch} aria-label="Tìm kiếm đề thi" placeholder="Tìm kiếm đề thi..." value={search} onChange={e=>{setSearch(e.target.value);setPg(1)}} className="min-h-11 w-full min-w-0 bg-transparent outline-none focus-visible:outline-none sm:w-[174px]"/><kbd className="hidden shrink-0 rounded border border-line bg-white px-1.5 py-0.5 text-xs sm:block">Ctrl K</kbd></form>
          <div className="relative shrink-0 sm:border-l sm:border-line sm:pl-4"><button className="flex min-h-11 items-center gap-2 rounded-lg text-left" aria-label="GV. Nguyễn Ngọc Hoàn, mở tài khoản" aria-expanded={profile} onClick={()=>setProfile(!profile)}><span className="grid size-9 place-items-center rounded-full bg-[#dce7ff] text-xs font-bold text-[#1843b8]">NH</span><span className="hidden sm:block"><strong className="block text-sm">GV. Nguyễn Ngọc Hoàn</strong><span className="block text-xs text-muted">Giảng viên</span></span><span className="hidden text-muted sm:block"><Icon name="chevron" size={15}/></span></button>{profile&&<div className={`${panel} absolute right-0 top-[calc(100%+.5rem)] w-44 p-1`}><button onClick={()=>go('login')} className="flex min-h-11 w-full items-center gap-2 rounded-md px-3 text-left hover:bg-canvas"><Icon name="logout" size={17}/>Đăng xuất</button></div>}</div>
        </div>
      </header>
      <main ref={overview} data-frame={`GV/${page==='upload'?`Upload/${{idle:'Default',checking:'Validating',error:'Error',success:'Success'}[upload]}`:({dashboard:'Dashboard',exams:'ExamList',preview:'Preview',stats:'Analytics'} as const)[page]}`} className="mx-auto grid max-w-[1600px] gap-6 p-4 sm:p-6 xl:px-8 xl:py-7">
        {page==='dashboard'&&<>
          <Header title="Tổng quan" description="Theo dõi và quản lý hoạt động thi TOEIC Reading." action={<div className="flex min-h-11 items-center gap-2 rounded-lg border border-line bg-white px-3 font-medium text-muted"><Icon name="calendar" size={17}/>{dateLabel(new Date())}</div>}/>
          <section className="relative isolate flex min-h-[164px] items-center overflow-hidden rounded-xl bg-gradient-to-r from-[#173ebd] via-[#1e4fd8] to-[#3565e9] px-5 py-5 text-white sm:px-7">
            <div className="relative z-10"><p className="mb-1 text-xs font-bold tracking-[.13em] text-[#e4edff]">KHÔNG GIAN GIẢNG VIÊN</p><h2 className="text-[25px] font-bold tracking-[-.5px] sm:text-[28px]">Chào thầy Hoàn!</h2><p className="mt-1 text-[#eef3ff]">Sẵn sàng tạo đề thi TOEIC Reading tiếp theo?</p><button onClick={startUpload} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg bg-white px-3.5 font-bold text-[#1948c7] hover:bg-[#ebf1ff]"><Icon name="plus" size={18}/>Tải đề thi mới</button></div>
            <div className="pointer-events-none absolute inset-y-0 right-4 hidden w-[38%] justify-end sm:flex"><Art/></div>
          </section>
          <section aria-label="Chỉ số tổng quan" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label="Tổng số đề" value={exams.length} icon="file" tone={tones[0]} note="Trong thư viện đề"/>
            <Metric label="Đề đang mở thi" value={totalOpen} icon="checkCircle" tone={tones[1]} note="Sinh viên có thể làm bài"/>
            <Metric label="Tổng lượt thi" value={number(totals.attempts)} icon="users" tone={tones[2]} note="Trên tất cả các đề"/>
            <Metric label="Điểm trung bình" value={<>{totals.attempts?number(Math.round(totals.score/totals.attempts)):'—'} <span className="text-sm font-semibold text-muted">/ 495</span></>} icon="target" tone={tones[3]} note="Thang điểm Reading"/>
          </section>
          <div className="grid items-stretch gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(270px,1fr)]">
            <section className={`${panel} min-w-0 p-5`}><div className="mb-6 flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-bold tracking-tight">Lượt làm bài theo đề</h2><p className="mt-1 text-muted">So sánh lượt thi giữa các đề có dữ liệu.</p></div><select aria-label="Lọc biểu đồ theo trạng thái" value={range} onChange={e=>setRange(e.target.value)} className={`${field} w-auto text-sm`}><option value="all">Tất cả đề</option><option value="open">Đã xuất bản</option></select></div>
              {chartExams.length?<Chart name="Lượt làm bài theo đề" values={chartExams.map(e=>e.attempts)} labels={chartExams.map(e=>`Đề ${String(e.id).padStart(2,'0')}`)} max={Math.max(400,Math.ceil(Math.max(...chartExams.map(e=>e.attempts))/100)*100)}/>:<Empty text="Chưa có lượt làm bài."/>}
            </section>
            <section className={`${panel} p-5`}><h2 className="text-lg font-bold tracking-tight">Thao tác nhanh</h2><p className="mt-1 text-muted">Công cụ quản lý đề thi thường dùng.</p><div className="mt-4 grid gap-2.5">{[
              {title:'Tải đề thi mới', sub:'Nhập đề từ file Word (.docx)',icon:'upload', click:startUpload},
              {title:'Quản lý đề thi', sub:'Xem và chỉnh sửa đề thi',icon:'file', click:list},
              {title:'Xem thống kê', sub:'Phân tích kết quả làm bài',icon:'chart', click:()=>go('stats')},
            ].map((a,i)=><button key={a.title} onClick={a.click} className="flex min-h-[60px] w-full items-center gap-3 rounded-lg border border-line px-3 py-2 text-left hover:border-[#a4baff] hover:bg-[#f8faff]"><span className={`grid size-9 shrink-0 place-items-center rounded-lg ${tones[i]}`}><Icon name={a.icon as IconName} size={18}/></span><span className="min-w-0 flex-1"><strong className="block">{a.title}</strong><span className="block text-muted">{a.sub}</span></span><span className="text-muted"><Icon name="right" size={16}/></span></button>)}</div></section>
          </div>
          <section className={`${panel} overflow-hidden`}><div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5"><div><h2 className="text-lg font-bold tracking-tight">Đề thi mới nhất</h2><p className="mt-1 text-muted">Các đề thi được thêm gần đây.</p></div><button onClick={list} className="flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold text-brand hover:bg-[#edf2ff]">Xem tất cả <Icon name="arrow" size={17}/></button></div>{examTable(exams.slice(0,4))}</section>
        </>}
        {page==='exams'&&<>
          <Header title="Danh sách đề thi" description="Tìm, xem trước và quản lý các đề thi TOEIC Reading." action={<Button onClick={startUpload}><Icon name="plus" size={18}/>Tải đề thi mới</Button>}/>
          <section className={`${panel} overflow-hidden`}><div className="flex flex-wrap items-center justify-between gap-3 p-4"><div className="flex w-full max-w-[320px] items-center gap-2 rounded-lg border border-line px-3 text-muted"><Icon name="search" size={17}/><input aria-label="Tìm theo tên đề" placeholder="Tìm theo tên đề..." value={search} onChange={e=>{setSearch(e.target.value);setPg(1)}} className="min-h-11 w-full min-w-0"/></div><select aria-label="Trạng thái đề thi" value={status} onChange={e=>{setStatus(e.target.value);setPg(1)}} className={`${field} w-auto`}><option value="all">Tất cả trạng thái</option>{statuses.map(s=><option key={s}>{s}</option>)}</select></div>{examTable(searched.slice((currentPage-1)*5,currentPage*5),true)}<div className="flex flex-wrap items-center justify-between gap-2 border-t border-line p-4"><p className="text-muted">{searched.length?`${(currentPage-1)*5+1}–${Math.min(currentPage*5,searched.length)} / ${searched.length} đề thi`:'0 đề thi'}</p><div className="flex items-center gap-2"><Button kind="secondary" disabled={currentPage===1} onClick={()=>setPg(currentPage-1)}><Icon name="left" size={15}/>Trước</Button><span className="px-1 font-semibold">{currentPage} / {pageCount}</span><Button kind="secondary" disabled={currentPage===pageCount} onClick={()=>setPg(currentPage+1)}>Sau<Icon name="right" size={15}/></Button></div></div></section>
        </>}
        {page==='upload'&&<>
          <Header title="Tải đề thi từ file Word" description="Thêm đề TOEIC Reading gồm 100 câu hỏi từ file .docx." action={<Button kind="secondary" onClick={list}><Icon name="left" size={17}/>Danh sách đề</Button>}/>
          <section className={`${panel} w-full max-w-4xl p-5 sm:p-6`}>
            {upload==='checking'?<div className="grid gap-4 py-5" role="status"><h2 className="text-lg font-bold">Đang kiểm tra định dạng…</h2><progress aria-label="Tiến độ kiểm tra" max={100} value={progress} className="h-3 w-full accent-brand"/><p className="text-muted">{progress}%</p></div>:
            upload==='error'?<div className="grid gap-5"><div role="alert" className="flex items-start gap-3 rounded-lg bg-red-50 p-4 font-semibold text-red-800"><Icon name="alert"/>Import thất bại – toàn bộ dữ liệu không được lưu</div>{uploadError?<p className="text-red-800">{uploadError}</p>:<div className="overflow-x-auto rounded-lg border border-line"><table className="w-full min-w-[450px]"><thead className="bg-canvas"><tr>{['Dòng/Câu số','Loại lỗi','Mô tả'].map(t=><th key={t} className={th}>{t}</th>)}</tr></thead><tbody className="divide-y divide-line">{errors.map(r=><tr key={r[0]}>{r.map(c=><td key={c} className={td}>{c}</td>)}</tr>)}</tbody></table></div>}<div><Button onClick={()=>{setUpload('idle');setFile(null);setUploadError('')}}><Icon name="upload" size={17}/>Tải lại file</Button></div></div>:
            upload==='success'?<div className="grid gap-5"><div role="status" className="flex items-center gap-3 rounded-lg bg-emerald-50 p-4 font-semibold text-emerald-900"><Icon name="checkCircle"/>Import thành công 100 câu hỏi</div><div className="grid gap-3 sm:grid-cols-3">{[30,16,54].map((n,i)=><div key={n} className="rounded-lg border border-line p-4"><p className="text-muted">Part {i+5}</p><p className="mt-1 text-xl font-bold">{n} câu</p></div>)}</div><div><Button onClick={()=>{if(importId!==null)preview(importId)}}><Icon name="eye" size={17}/>Xem trước đề thi</Button></div></div>:
            <form className="grid gap-5" onSubmit={e=>{e.preventDefault();void runImport('file')}}>
              <div><h2 className="text-lg font-bold">Tệp đề thi</h2><input ref={fileInput} type="file" accept=".docx" aria-label="Chọn file Word" className="hidden" onChange={e=>receive(e.target.files?.[0])}/><button type="button" onClick={()=>fileInput.current?.click()} onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);receive(e.dataTransfer.files[0])}} className={`mt-3 grid min-h-[170px] w-full justify-items-center content-center gap-2 rounded-xl border-2 border-dashed p-4 text-center ${drag?'border-brand bg-blue-100':'border-[#a8bce8] bg-[#f5f8ff] hover:bg-blue-50'}`}><span className="grid size-11 place-items-center rounded-lg bg-[#e4edff] text-brand"><Icon name="upload"/></span><strong className="max-w-full break-all">{file?file.name:<span>Kéo thả file .docx vào đây hoặc <span className="text-brand">chọn file</span></span>}</strong><span className="text-muted">Định dạng chấp nhận: .docx</span></button>{uploadError&&<p role="alert" className="mt-2 text-red-800">{uploadError}</p>}</div>
              <div className="grid gap-4 sm:grid-cols-[2fr_1fr]"><label className="grid gap-2 font-semibold">Tên đề thi<input className={field} value={examName} onChange={e=>setExamName(e.target.value)} placeholder="VD: TOEIC Reading Practice 09" required/></label><label className="grid gap-2 font-semibold">Thời gian làm bài (phút)<input type="number" min={1} max={300} required value={minutes||''} onChange={e=>setMinutes(Number(e.target.value))} className={field}/></label></div>
              <div className="divide-y divide-line rounded-lg border border-line px-4"><Toggle label="Cho phép hoán vị câu hỏi" checked={shuffleQ} onChange={setShuffleQ}/><Toggle label="Cho phép hoán vị đáp án" checked={shuffleA} onChange={setShuffleA}/></div>
              <div className="flex flex-wrap gap-2"><Button type="submit"><Icon name="upload" size={17}/>Kiểm tra và nhập đề</Button><Button kind="secondary" onClick={()=>void runImport('error')}>Thử lỗi mẫu</Button><Button kind="secondary" onClick={()=>void runImport('success')}>Thử nhập đề mẫu</Button></div>
            </form>}
          </section>
          <p className="text-muted">Chế độ dùng thử: hệ thống kiểm tra sơ bộ định dạng tệp. Luồng nhập đề sử dụng 100 câu hỏi mẫu và không phân tích nội dung Word.</p>
        </>}
        {page==='preview'&&(exam?<><div className="flex flex-wrap items-end justify-between gap-4"><div><button className="mb-1 flex min-h-11 items-center gap-2 rounded-md font-semibold text-brand" onClick={list}><Icon name="left" size={16}/>Danh sách đề thi</button><div className="flex flex-wrap items-center gap-3"><h1 className="text-[28px] font-bold tracking-tight">{exam.name}</h1><Badge status={exam.status}/></div><p className="mt-2 flex items-center gap-2 text-muted"><Icon name="clock" size={16}/>100 câu hỏi · {exam.minutes} phút</p></div><div className="flex flex-wrap gap-2"><Button kind="secondary" onClick={()=>edit(exam,q)}><Icon name="edit" size={17}/>Chỉnh sửa</Button>{exam.status!=='Đã xuất bản'?<Button onClick={()=>publish(exam)}><Icon name="send" size={17}/>Xuất bản đề thi</Button>:<Button onClick={()=>{setStatsId(exam.id);go('stats')}}><Icon name="chart" size={17}/>Xem thống kê</Button>}</div></div>
          <div className="grid items-start gap-5 md:grid-cols-[272px_minmax(0,1fr)]"><section className={`${panel} p-4`}><h2 className="text-lg font-bold">Danh sách câu hỏi</h2><div aria-label="Chọn phần thi" className="mt-3 flex gap-1 rounded-lg bg-canvas p-1">{[5,6,7].map(n=><button key={n} aria-pressed={partTab===n} className={`min-h-11 flex-1 rounded-md text-sm font-semibold ${n===partTab?'bg-white text-brand shadow-sm':'text-muted hover:text-brand'}`} onClick={()=>selectQuestion(n===5?1:n===6?31:47)}>Part {n}</button>)}</div><div className="mt-4 max-h-[520px] space-y-4 overflow-auto pr-1">{[[5,1,30],[6,31,46],[7,47,100]].map(([p,start,end])=><details key={p} open={p===partTab} onToggle={undefined}><summary className="min-h-11 rounded-md py-2 font-semibold">Part {p} <span className="font-normal text-muted">· {end-start+1} câu</span></summary><div className="grid grid-cols-[repeat(auto-fill,minmax(44px,1fr))] gap-1.5">{Array.from({length:end-start+1},(_,i)=>start+i).map(n=><button key={n} onClick={()=>selectQuestion(n)} aria-current={q===n?'true':undefined} className={`min-h-11 rounded-lg border font-semibold ${q===n?'border-brand bg-brand text-white':'border-line bg-white text-muted hover:border-brand'}`}>{n}</button>)}</div></details>)}</div></section>
          <section className={`${panel} min-w-0 p-5 sm:p-6`}><div className="mb-4 flex items-center justify-between gap-2"><div><p className="font-semibold text-brand">Part {part(q)}</p><h2 className="mt-1 text-xl font-bold">Câu {q}</h2></div><Button kind="secondary" onClick={()=>edit(exam,q)}><Icon name="edit" size={17}/>Chỉnh sửa</Button></div>{currentQuestion.passage&&<div className="mb-5 rounded-lg border border-line bg-canvas p-4"><p className="mb-2 font-semibold">Đoạn văn</p><p className="whitespace-pre-wrap leading-relaxed [overflow-wrap:anywhere]" lang="en"><RichText text={currentQuestion.passage} runs={currentQuestion.passageRich}/></p></div>}<p className="mb-5 whitespace-pre-wrap text-base leading-relaxed [overflow-wrap:anywhere]" lang="en"><RichText text={currentQuestion.text} runs={currentQuestion.rich}/></p><div className="grid gap-2.5">{currentQuestion.answers.map((a,i)=><div key={i} className={`flex min-h-11 items-center gap-3 rounded-lg border px-3 py-2 ${i===currentQuestion.correct?'border-[#a8dfc9] bg-[#eaf9f1] text-[#166246]':'border-line bg-white'}`}><span className="grid size-7 shrink-0 place-items-center rounded-md bg-[#edf2f8] font-bold">{'ABCD'[i]}</span><span className="min-w-0 flex-1 [overflow-wrap:anywhere]" lang="en">{a}</span>{i===currentQuestion.correct&&<span aria-label="Đáp án đúng" className="flex items-center gap-1 font-semibold"><Icon name="check" size={16}/><span className="sr-only sm:not-sr-only">Đáp án đúng</span></span>}</div>)}</div><details key={q} className="mt-5 rounded-lg border border-line bg-canvas px-3"><summary className="min-h-11 py-2.5 font-semibold text-brand">Gợi ý</summary><p className="pb-3 text-muted">{currentQuestion.hint||'Chưa có gợi ý.'}</p></details><div className="mt-5 flex flex-wrap justify-between gap-2"><Button kind="secondary" disabled={q===1} onClick={()=>selectQuestion(q-1)}><Icon name="left" size={15}/>Câu trước</Button><Button kind="secondary" disabled={q===100} onClick={()=>selectQuestion(q+1)}>Câu tiếp<Icon name="right" size={15}/></Button></div></section></div>
        </>:<Empty text="Chưa có đề thi để xem trước."/>)}
        {page==='stats'&&<>
          <Header title="Thống kê & phân tích" description="Theo dõi hiệu suất làm bài và xác định các câu hỏi khó." action={<label className="flex items-center gap-2 font-semibold">Đề thi <select aria-label="Chọn đề để xem thống kê" className={`${field} w-auto max-w-[min(270px,70vw)]`} value={statsExam?.id??''} onChange={e=>setStatsId(Number(e.target.value))}>{!exams.length&&<option value="">Chưa có đề thi</option>}{exams.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select></label>}/>
          <div className="grid gap-4 md:grid-cols-3"><Metric label="Số lượt làm bài" value={number(statsExam?.attempts??0)} icon="users" tone={tones[0]} note="Tổng lượt thi của đề đã chọn"/><Metric label="Điểm trung bình" value={statsExam?.attempts?`${number(statsExam.score)} / 495`:'—'} icon="target" tone={tones[2]} note="Thang điểm Reading"/><Metric label="Tỷ lệ hoàn thành" value={statsExam?.attempts?`${statsExam.completion}%`:'—'} icon="checkCircle" tone={tones[1]} note="Tính trên số lượt bắt đầu"/></div>
          {statsExam&&statsExam.attempts>0?(()=>{const attempts=statsExam.attempts;const split=(weights:number[])=>{const base=weights.map(v=>Math.floor(attempts*v/100));base[base.length-1]+=attempts-base.reduce((a,b)=>a+b,0);return base};const daily=split([7,12,10,15,13,23,20]);const distribution=split([3,9,18,42,28]);const wrong=[12,57,23,88,91,44,62,18,72,36];return <><div className="grid gap-5 lg:grid-cols-2"><section className={`${panel} p-5`}><h2 className="text-lg font-bold">Lượt thi theo ngày</h2><p className="mb-6 mt-1 text-muted">Dữ liệu mẫu trong 7 ngày gần nhất.</p><Chart name="Lượt thi theo ngày" mode="line" values={daily} labels={daily.map((_,i)=>daysAgo(6-i).toLocaleDateString('vi-VN',{day:'2-digit',month:'2-digit'}))}/></section><section className={`${panel} p-5`}><h2 className="text-lg font-bold">Phân bố điểm</h2><p className="mb-6 mt-1 text-muted">Số lượt thi theo khoảng điểm Reading.</p><Chart name="Phân bố điểm" values={distribution} labels={['0–99','100–199','200–299','300–399','400–495']}/></section></div><section className={`${panel} overflow-hidden`}><h2 className="p-5 text-lg font-bold">Top 10 câu hỏi sai nhiều nhất</h2><div className="overflow-x-auto"><table className="w-full min-w-[700px]"><thead className="border-y border-line bg-canvas"><tr>{['Hạng','Câu số','Part','Nội dung rút gọn','Số SV sai','Tỷ lệ sai (%)'].map(t=><th key={t} className={th}>{t}</th>)}</tr></thead><tbody className="divide-y divide-line">{wrong.map((n,i)=>{const count=Math.round(attempts*(76-i*5)/100);const percent=Math.round(count/attempts*100);return <tr key={n}><td className={td}>{i+1}</td><td className={td}>{n}</td><td className={td}>{part(n)}</td><td className={td} lang="en">{(questions[`${statsExam.id}-${n}`]??makeQuestion(n,statsExam)).text}</td><td className={td}>{count}</td><td className={td}><div className="flex min-w-28 items-center gap-2"><div className="h-2 flex-1 rounded-full bg-red-100"><div className="h-full rounded-full bg-[#be343f]" style={{width:`${percent}%`}}/></div><span className="font-semibold text-red-800">{percent}%</span></div></td></tr>})}</tbody></table></div></section></>})():<section className={panel}><Empty text="Đề thi này chưa có lượt làm bài để phân tích."/></section>}
        </>}
      </main>
    </div>
    {modal==='edit'&&exam&&draft&&<Modal title={`Chỉnh sửa câu ${q}`} close={()=>setModal(null)}><form data-frame="GV/Question/Edit" className="grid gap-4" onSubmit={e=>{e.preventDefault();setQuestions(prev=>({...prev,[`${exam.id}-${q}`]:draft}));setModal(null);setToast(`Đã lưu câu ${q}.`)}}>
      {draft.passage!==undefined&&<QuestionEditor label="Đoạn văn" text={draft.passage} rich={draft.passageRich} change={(passage,passageRich)=>setDraft(prev=>prev&&({...prev,passage,passageRich}))}/>}
      <QuestionEditor label="Nội dung câu hỏi" text={draft.text} rich={draft.rich} change={(text,rich)=>setDraft(prev=>prev&&({...prev,text,rich}))}/>
      <fieldset className="grid gap-2"><legend className="mb-2 font-semibold">Đáp án · chọn một đáp án đúng</legend>{draft.answers.map((a,i)=><div key={i} className="flex items-center gap-2"><label className="grid size-11 shrink-0 place-items-center rounded-lg bg-canvas"><input aria-label={`Đánh dấu ${'ABCD'[i]} là đáp án đúng`} type="radio" name="correct" className="size-4 accent-brand" checked={draft.correct===i} onChange={()=>setDraft({...draft,correct:i})}/></label><label className="flex flex-1 items-center gap-2 font-semibold">{'ABCD'[i]}<input aria-label={`Nội dung đáp án ${'ABCD'[i]}`} required className={field} value={a} onChange={e=>setDraft({...draft,answers:draft.answers.map((v,j)=>i===j?e.target.value:v)})}/></label></div>)}</fieldset>
      <label className="grid gap-2 font-semibold">Gợi ý<textarea className={field} rows={2} value={draft.hint} onChange={e=>setDraft({...draft,hint:e.target.value})}/></label><div className="divide-y divide-line rounded-lg border border-line px-3"><Toggle label="Cho phép hoán vị câu hỏi" checked={draft.shuffleQ} onChange={v=>setDraft({...draft,shuffleQ:v})}/><Toggle label="Cho phép hoán vị đáp án" checked={draft.shuffleA} onChange={v=>setDraft({...draft,shuffleA:v})}/></div><div className="flex justify-end gap-2"><Button kind="secondary" onClick={()=>setModal(null)}>Hủy</Button><Button type="submit">Lưu</Button></div></form></Modal>}
    {modal==='publish'&&exam&&<Modal title="Xuất bản đề thi" close={()=>setModal(null)}><form data-frame="GV/Publish" className="grid gap-4" onSubmit={e=>{e.preventDefault();setExams(prev=>prev.map(a=>a.id===exam.id?{...a,status:'Đã xuất bản',opening:openTime,closing:closeTime}:a));setModal(null);setToast('Đã xuất bản đề thi.')}}><p className="font-semibold">Bạn có chắc muốn cho phép sinh viên bắt đầu thi?</p><div className="rounded-lg bg-canvas p-4"><p className="font-semibold">{exam.name}</p><p className="mt-1 text-muted">100 câu · {exam.minutes} phút · <Badge status={exam.status}/></p></div><div className="grid gap-3 sm:grid-cols-2"><label className="grid min-w-0 gap-2 font-semibold">Thời gian mở (tùy chọn)<input type="datetime-local" className={`${field} min-w-0`} max={closeTime||undefined} value={openTime} onChange={e=>setOpenTime(e.target.value)}/></label><label className="grid min-w-0 gap-2 font-semibold">Thời gian đóng (tùy chọn)<input type="datetime-local" className={`${field} min-w-0`} min={openTime||undefined} value={closeTime} onChange={e=>setCloseTime(e.target.value)}/></label></div><div className="flex flex-wrap justify-end gap-2"><Button kind="secondary" onClick={()=>setModal(null)}>Hủy</Button><Button type="submit">Xác nhận xuất bản</Button></div></form></Modal>}
    {modal==='delete'&&exam&&<Modal title="Xóa đề thi?" close={()=>setModal(null)}><p className="mb-5 text-muted">Đề <strong>{exam.name}</strong> sẽ bị xóa khỏi danh sách trong phiên dùng thử này.</p><div className="flex justify-end gap-2"><Button kind="secondary" onClick={()=>setModal(null)}>Hủy</Button><Button kind="danger" onClick={()=>{setExams(prev=>prev.filter(e=>e.id!==exam.id));setModal(null);setToast('Đã xóa đề thi.')}}>Xóa đề thi</Button></div></Modal>}
    {toast&&<div role="status" className={`${panel} fixed bottom-5 right-4 z-50 flex max-w-[calc(100%-2rem)] items-center gap-3 px-4 py-1.5 font-semibold shadow-lg sm:right-6`}><span className="text-emerald-700"><Icon name="checkCircle"/></span>{toast}<button onClick={()=>setToast('')} aria-label="Đóng thông báo" className={iconButton}><Icon name="x" size={17}/></button></div>}
  </div>
}

function RichText({text,runs}:{text:string;runs?:RichRun[]}) {
  return runs ? runs.map((r,i)=><span key={i} className={`${r.bold?'font-bold':''} ${r.italic?'italic':''} ${r.underline?'underline':''}`}>{r.text}</span>) : text
}
function QuestionEditor({label,text,change,rich}:{label:string;text:string;change:(v:string,r:RichRun[])=>void;rich?:RichRun[]}) {
  const ref=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if(!ref.current)return
    if(!rich){ref.current.textContent=text;return}
    for(const run of rich){
      let node:Node=document.createTextNode(run.text)
      for(const [flag,tag] of [[run.bold,'b'],[run.italic,'i'],[run.underline,'u']] as const)if(flag){const wrapper=document.createElement(tag);wrapper.append(node);node=wrapper}
      ref.current.append(node)
    }
    return ()=>ref.current?.replaceChildren()
  },[])
  const emit=(el:HTMLElement)=>{
    const runs:RichRun[]=[]
    const walk=(node:Node,style:Omit<RichRun,'text'>)=>{
      if(node.nodeType===Node.TEXT_NODE){runs.push({...style,text:node.textContent??''});return}
      if(!(node instanceof HTMLElement))return
      const tag=node.tagName
      if(tag==='BR'){runs.push({text:'\n'});return}
      if((tag==='DIV'||tag==='P')&&runs.length&&!runs.at(-1)?.text.endsWith('\n'))runs.push({text:'\n'})
      node.childNodes.forEach(child=>walk(child,{bold:style.bold||tag==='B'||tag==='STRONG',italic:style.italic||tag==='I'||tag==='EM',underline:style.underline||tag==='U'}))
    }
    el.childNodes.forEach(n=>walk(n,{}))
    change(el.innerText,runs)
  }
  const wrap=(tag:string)=>{
    const el=ref.current
    if(!el)return
    el.focus()
    const sel=window.getSelection()
    if(!sel?.rangeCount||sel.isCollapsed)return
    const range=sel.getRangeAt(0)
    if(!el.contains(range.commonAncestorContainer))return
    const value=document.createElement(tag)
    value.append(range.extractContents());range.insertNode(value);sel.selectAllChildren(value)
    emit(el)
  }
  return <div><p className="mb-2 font-semibold">{label}</p><div className="rounded-lg border border-line"><div className="flex gap-1 border-b border-line bg-canvas px-2">{[['b','Đậm'],['i','Nghiêng'],['u','Gạch chân']].map(([tag,label])=><button key={tag} type="button" className="min-h-11 rounded-md px-2 font-semibold text-muted hover:text-brand" onMouseDown={e=>e.preventDefault()} onClick={()=>wrap(tag)}>{label}</button>)}</div><div ref={ref} role="textbox" aria-label={label} aria-multiline="true" contentEditable suppressContentEditableWarning onInput={e=>emit(e.currentTarget)} onPaste={e=>{e.preventDefault();const sel=window.getSelection();if(!sel?.rangeCount)return;const range=sel.getRangeAt(0);range.deleteContents();const node=document.createTextNode(e.clipboardData.getData('text/plain'));range.insertNode(node);range.setStartAfter(node);range.collapse(true);sel.removeAllRanges();sel.addRange(range);emit(e.currentTarget)}} className="min-h-20 whitespace-pre-wrap p-3 outline-offset-2 [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-brand"/></div></div>
}
