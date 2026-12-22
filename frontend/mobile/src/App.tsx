import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'

const paths = {
  book: 'M12 7v14m0-14C9 4 5 4 2 5v14c3-1 7-1 10 2 3-3 7-3 10-2V5c-3-1-7-1-10 2Z',
  arrow: 'M4 12h15m-6-6 6 6-6 6', back: 'M20 12H5m6-6-6 6 6 6',
  clock: 'M12 8v4l2.5 2.5M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Zm0 0v6h6M8 13h8m-8 4h6',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m12-14a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  lock: 'M6 10V7a6 6 0 0 1 12 0v3M5 10h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z',
  eye: 'M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  hide: 'm3 3 18 18M10 6a14 14 0 0 1 2 0c6.4 0 10 6 10 6a16 16 0 0 1-3 3.4M6.5 7.5C3.6 9.2 2 12 2 12s3.6 6 10 6a11 11 0 0 0 4.5-1',
  grid: 'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
  check: 'm5 12 4 4L19 6', close: 'm6 6 12 12M18 6 6 18', minus: 'M6 12h12',
  alert: 'M12 8v5m0 3h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
  logout: 'M10 17l5-5-5-5m5 5H2m12-8h6a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6',
  trophy: 'M8 21h8m-4-4v4M7 4h10v7a5 5 0 0 1-10 0Zm0 2H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4',
  home: 'm3 10 9-7 9 7v10H3zm6 10v-6h6v6',
  search: 'M20 20l-4-4m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
  chevron: 'm6 9 6 6 6-6',
  mail: 'M3 5h18v14H3zm0 1 9 7 9-7',
  image: 'M3 4h18v16H3zm0 13 5-5 4 4 3-3 6 6m-5-9h.01',
} as const

function Icon({ name, size = 20 }: { name: keyof typeof paths; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>
}

const primary = 'bg-blue-600 text-white shadow-[0_4px_10px_#2563eb29] hover:bg-blue-700'
const outlined = 'border border-slate-200 bg-white text-slate-800 hover:bg-blue-50'
function Button({ children, tone = 'primary', type = 'button', onClick, disabled, className = '' }: { children: ReactNode; tone?: 'primary' | 'outline'; type?: 'button' | 'submit'; onClick?: () => void; disabled?: boolean; className?: string }) {
  return <button type={type} disabled={disabled} onClick={onClick} className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors ${disabled ? 'cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-600' : tone === 'primary' ? primary : outlined} ${className}`}>{children}</button>
}

function Brand() {
  return <div className="flex items-center gap-3">
    <span className="grid size-10 place-items-center rounded-[13px] bg-blue-600 text-white shadow-[0_4px_9px_#2563eb35]"><Icon name="book" size={21} /></span>
    <div className="leading-tight"><div className="text-[16px] font-bold tracking-[-.035em]">TOEIC Reading<span className="text-blue-600">.</span></div><div className="mt-1 text-xs font-semibold tracking-wide text-slate-600">LUYỆN THI ĐỌC HIỂU</div></div>
  </div>
}

function ReadingArt() {
  return <div className="relative h-[181px] overflow-hidden rounded-[22px] border border-blue-100 bg-[#eaf2ff]" aria-hidden="true">
    <svg className="absolute size-full" viewBox="0 0 340 181" preserveAspectRatio="xMidYMid slice" fill="none">
      <defs>
        <pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#9abcff" opacity=".55" /></pattern>
        <linearGradient id="wash" x1="0" y1="0" x2="340" y2="181" gradientUnits="userSpaceOnUse"><stop stopColor="#F0F6FF"/><stop offset="1" stopColor="#CDDEFF"/></linearGradient>
        <linearGradient id="cover" x1="93" y1="47" x2="248" y2="144" gradientUnits="userSpaceOnUse"><stop stopColor="#538BFF"/><stop offset="1" stopColor="#124BCC"/></linearGradient>
        <linearGradient id="paper" x1="171" y1="72" x2="224" y2="125" gradientUnits="userSpaceOnUse"><stop stopColor="#DAE8FF"/><stop offset=".55" stopColor="white"/></linearGradient>
        <filter id="book-shadow" x="55" y="26" width="235" height="156" filterUnits="userSpaceOnUse"><feDropShadow dx="0" dy="11" stdDeviation="8" floodColor="#245AC6" floodOpacity=".22"/></filter>
      </defs>
      <path fill="url(#wash)" d="M0 0h340v181H0z"/><path fill="url(#dots)" d="M0 0h340v181H0z"/>
      <circle cx="170" cy="93" r="66" stroke="#B1CBFD"/><circle cx="170" cy="93" r="80" stroke="#B1CBFD" strokeDasharray="3 5"/>
      <ellipse cx="170" cy="99" rx="130" ry="33" transform="rotate(-13 170 99)" stroke="#8DB4FF" strokeOpacity=".7"/>
      <g filter="url(#book-shadow)" transform="rotate(-8 170 92)">
        <path d="M91 60q40-18 79 3 39-21 79-3v79q-39-13-79 8-40-21-79-8Z" fill="url(#cover)"/>
        <path d="M97 54q34-15 73 5v80q-36-20-73-10Z" fill="#F8FBFF"/>
        <path d="M170 59q37-20 73-5v75q-37-10-73 10Z" fill="url(#paper)"/>
        <path d="M110 70q20-5 45 6m-45 6q20-5 45 6m-45 6q20-5 35 2m39-20q23-10 46-6m-46 18q23-10 46-6m-46 18q16-7 33-7" stroke="#A1BEF6" strokeWidth="2.5" strokeLinecap="round"/>
        <path d="M216 49q6 0 12 1v30l-6-5-6 5Z" fill="#3170F2"/>
      </g>
      <path d="M265 42v18m-9-9h18M73 114v14m-7-7h14" stroke="#2563EB" strokeWidth="2" strokeLinecap="round"/>
      <circle cx="69" cy="61" r="3" fill="#4B83F4"/><circle cx="273" cy="115" r="3" fill="#4B83F4"/><circle cx="249" cy="149" r="2" fill="#4B83F4"/>
    </svg>
  </div>
}

type Passage = { title: string; text: string; kind: 'email' | 'ad' | 'image' }
type Question = { prompt: string; options: string[]; correct: number; passage?: Passage; hint?: string }
const makeQuestion = (prompt: string, correct: number, ...options: string[]): Question => ({ prompt, options, correct })
const part5 = [
  makeQuestion('Please submit your travel expenses _____ Friday.', 1, 'onward', 'by', 'into', 'among'),
  makeQuestion('The new printers operate more _____ than the older models.', 2, 'efficient', 'efficiency', 'efficiently', 'efficiencies'),
  makeQuestion('All visitors are asked to _____ at the front desk.', 0, 'register', 'registration', 'registered', 'registering'),
  makeQuestion('The shipment was delayed _____ heavy rainfall.', 3, 'instead of', 'even though', 'in order to', 'because of'),
  makeQuestion('Ms. Chen will contact you _____ she receives the samples.', 2, 'unless', 'between', 'as soon as', 'during'),
  makeQuestion('The accounting department has hired two _____ analysts.', 1, 'addition', 'additional', 'additionally', 'add'),
  makeQuestion('Neither the manager nor the assistants _____ available this afternoon.', 3, 'is', 'was', 'has been', 'are'),
  makeQuestion('Please keep a copy of the invoice for _____ records.', 0, 'your', 'you', 'yours', 'yourself'),
  makeQuestion('The main entrance will remain closed _____ the renovation.', 2, 'while', 'whereas', 'throughout', 'although'),
  makeQuestion('Customers can return unused products _____ a full refund.', 0, 'for', 'at', 'within', 'along'),
  makeQuestion('The training session was _____ helpful for new employees.', 2, 'particular', 'particularity', 'particularly', 'particulars'),
  makeQuestion('The marketing team will _____ the results of the customer survey at tomorrow’s meeting.', 1, 'presented', 'present', 'presentation', 'presenting'),
  makeQuestion('The rental fee _____ access to the conference room.', 0, 'includes', 'include', 'including', 'inclusive'),
  makeQuestion('Our support team is available to _____ any questions you may have.', 3, 'supply', 'deliver', 'perform', 'answer'),
  makeQuestion('The office is located _____ the bank and the public library.', 1, 'across', 'between', 'underneath', 'inside'),
  makeQuestion('We appreciate your _____ while we update the booking system.', 2, 'patient', 'patiently', 'patience', 'patients'),
  makeQuestion('Only authorized employees may _____ this area.', 0, 'enter', 'entrance', 'entering', 'entered'),
  makeQuestion('If the weather improves, the team _____ the event outdoors.', 3, 'held', 'holds', 'has held', 'will hold'),
  makeQuestion('Please check the schedule before _____ your flight.', 1, 'book', 'booking', 'booked', 'books'),
  makeQuestion('The report should be reviewed _____ it is sent to the client.', 2, 'despite', 'beside', 'before', 'beyond'),
  makeQuestion('Tickets are available online, _____ they can be purchased at the door.', 0, 'or', 'so that', 'because', 'unless'),
  makeQuestion('Mr. Ruiz is responsible _____ organizing the annual exhibition.', 3, 'on', 'with', 'by', 'for'),
  makeQuestion('The updated policy applies to _____ employees in the division.', 1, 'every', 'all', 'much', 'either'),
  makeQuestion('The restaurant received _____ positive reviews last month.', 2, 'numbers', 'number', 'numerous', 'numeral'),
  makeQuestion('The board _____ its decision at yesterday’s meeting.', 3, 'announce', 'announcing', 'announcement', 'announced'),
  makeQuestion('The engineer inspected the equipment to ensure it was working _____.', 0, 'properly', 'proper', 'property', 'properties'),
  makeQuestion('The delivery arrived earlier _____ we had expected.', 1, 'as', 'than', 'that', 'to'),
  makeQuestion('Please let us know _____ you need special assistance.', 2, 'what', 'which', 'if', 'whose'),
  makeQuestion('The temporary position may become _____ next year.', 0, 'permanent', 'permanently', 'permanence', 'permitting'),
  makeQuestion('Staff members must wear their identification badges _____ at work.', 3, 'behind', 'often than', 'soon', 'while'),
]
const grammarHints = [
  'Chọn giới từ chỉ hạn chót: bài phải được nộp không muộn hơn thứ Sáu.',
  'Sau động từ “operate”, cần trạng từ để mô tả máy in hoạt động như thế nào.',
  'Sau “are asked to”, dùng động từ nguyên mẫu.',
  'Sau chỗ trống là cụm danh từ chỉ nguyên nhân, không phải một mệnh đề.',
  'Chọn liên từ chỉ việc liên hệ ngay khi nhận được mẫu.',
  'Cần tính từ đứng trước danh từ “analysts”.',
  'Với “neither … nor”, động từ hòa hợp với chủ ngữ gần nhất: “the assistants”.',
  'Trước danh từ “records”, cần tính từ sở hữu.',
  'Chỗ trống đứng trước cụm danh từ và chỉ toàn bộ thời gian sửa chữa.',
  'Để nói đổi hàng lấy tiền hoàn lại, dùng cấu trúc “return something for a refund”.',
  'Cần trạng từ chỉ mức độ để bổ nghĩa cho “helpful”.',
  'Sau trợ động từ “will”, dùng động từ nguyên mẫu không có “to”.',
  'Chủ ngữ số ít “the rental fee” cần động từ ngôi thứ ba số ít.',
  'Động từ đi với “questions” mang nghĩa trả lời.',
  'Vị trí nằm giữa hai địa điểm: dùng cấu trúc “between A and B”.',
  'Sau tính từ sở hữu “your”, cần danh từ chỉ sự kiên nhẫn.',
  'Động từ theo sau “may” ở dạng nguyên mẫu.',
  'Đây là câu điều kiện loại một: mệnh đề chính dùng “will” và động từ nguyên mẫu.',
  'Sau giới từ “before” có thể dùng dạng động từ thêm “-ing”.',
  'Chọn liên từ chỉ trình tự: báo cáo cần được xem lại trước khi gửi.',
  'Hai cách mua vé là hai lựa chọn thay thế nhau.',
  'Dùng “responsible for” trước danh từ hoặc động từ thêm “-ing”.',
  'Chỗ trống đứng trước danh từ đếm được số nhiều “employees”.',
  'Cần tính từ diễn tả số lượng lớn trước “positive reviews”.',
  '“Yesterday” báo hiệu sự việc đã xảy ra: dùng thì quá khứ đơn.',
  'Cần trạng từ mô tả thiết bị hoạt động như thế nào.',
  'Sau dạng so sánh hơn “earlier”, dùng từ nối chỉ đối tượng so sánh.',
  'Chọn liên từ giới thiệu điều kiện: hãy cho chúng tôi biết nếu cần hỗ trợ.',
  'Sau “become”, cần tính từ đối lập với “temporary”.',
  'Dùng liên từ chỉ hai việc diễn ra cùng lúc; “while at work” là dạng rút gọn.',
]
const noticeHints = ['Chỗ trống cần trạng từ bổ nghĩa cho “closed”.', 'Khi nói một công việc kéo dài bao lâu, dùng “take” với khoảng thời gian.', 'Cấu trúc bị động “are … to use” cần quá khứ phân từ.', 'Dùng cấu trúc “apologize for” trước điều gây bất tiện.']

const notices = [
  { title: 'Office Renovation', place: 'the third-floor lounge', goal: 'replace the flooring', substitute: 'the second-floor break room', issue: 'interruption' },
  { title: 'Scheduled Maintenance', place: 'the main parking lot', goal: 'repaint the parking spaces', substitute: 'the north parking lot', issue: 'inconvenience' },
  { title: 'Library Update', place: 'the west reading room', goal: 'install new lighting', substitute: 'the study hall', issue: 'disruption' },
  { title: 'Facilities Notice', place: 'the staff cafeteria', goal: 'repair the ventilation system', substitute: 'the courtyard café', issue: 'inconvenience' },
]
const part6 = notices.flatMap(({ title, place, goal, substitute, issue }, i) => {
  const start = 31 + i * 4
  const passage: Passage = { title, kind: 'email', text: `Beginning next Monday, ${place} will be [${start}] closed so that our facilities team can ${goal}. The work is expected to [${start + 1}] three days.\n\nDuring this period, staff members are [${start + 2}] to use ${substitute}. We apologize [${start + 3}] any ${issue}.` }
  return [
    makeQuestion(`Choose the best word for blank [${start}].`, 2, 'temporary', 'temperature', 'temporarily', 'temporaries'),
    makeQuestion(`Choose the best word for blank [${start + 1}].`, 1, 'make', 'take', 'spend', 'pass'),
    makeQuestion(`Choose the best word for blank [${start + 2}].`, 3, 'encourages', 'encourage', 'encouraging', 'encouraged'),
    makeQuestion(`Choose the best word for blank [${start + 3}].`, 0, 'for', 'by', 'at', 'from'),
  ].map((question, j) => ({ ...question, passage, hint: noticeHints[j] }))
})

const events = [
  ['Digital Design Workshop', 'Room 204', '10:00 a.m.', 'a laptop'],
  ['Staff Orientation', 'Maple Hall', '9:30 a.m.', 'a photo ID'],
  ['Business Writing Seminar', 'Studio B', '2:00 p.m.', 'a writing sample'],
  ['Customer Service Training', 'Room 105', '11:00 a.m.', 'a notebook'],
  ['Annual Volunteer Briefing', 'West Pavilion', '3:30 p.m.', 'a signed waiver'],
  ['Product Photography Class', 'Media Lab', '1:00 p.m.', 'a camera'],
  ['Regional Sales Meeting', 'Cedar Suite', '8:30 a.m.', 'a sales report'],
  ['Community Garden Tour', 'South Gate', '4:00 p.m.', 'comfortable shoes'],
  ['First Aid Workshop', 'Training Center', '9:00 a.m.', 'a water bottle'],
  ['Software Demonstration', 'Innovation Hub', '1:30 p.m.', 'a tablet'],
  ['Language Exchange', 'Reading Room', '5:00 p.m.', 'a dictionary'],
  ['Portfolio Review', 'Gallery Annex', '10:30 a.m.', 'a printed portfolio'],
  ['Tax Preparation Seminar', 'Oak Lounge', '12:00 p.m.', 'a recent tax form'],
  ['Museum Guide Training', 'Visitor Center', '2:30 p.m.', 'a museum map'],
  ['Coffee Tasting Event', 'Market Hall', '11:30 a.m.', 'a reusable cup'],
  ['Project Planning Clinic', 'Room 310', '3:00 p.m.', 'a project outline'],
  ['Public Speaking Practice', 'Auditorium', '4:30 p.m.', 'a three-minute speech'],
  ['Team Building Session', 'Riverside Park', '8:00 a.m.', 'outdoor clothing'],
]
function eventQuestions(offset: number) {
  return Array.from({ length: events.length }, (_, i) => events[(i + offset) % events.length]).flatMap(([title, room, time, item], i) => {
    const other = events[(i + offset + 1) % events.length]
    const another = events[(i + offset + 2) % events.length]
    const last = events[(i + offset + 3) % events.length]
    const kind = (['ad', 'image', 'email'] as const)[i % 3]
    const passage: Passage = { title, kind, text: kind === 'email'
      ? `Thank you for registering for the ${title}. The event begins at ${time} this Friday in ${room}. Please arrive 15 minutes early to check in, and remember to bring ${item}.\n\nIf your plans change, please email the events team by Thursday so your place can be offered to someone on the waiting list.`
      : `FRIDAY · ${time} · ${room}\n\nBring ${item}. Arrive 15 minutes early to check in.\n\nNeed to cancel? Contact our events team by Thursday so we can offer your place to another participant.` }
    const hints = ['Tìm địa điểm cạnh giờ bắt đầu sự kiện.', 'Tìm vật dụng được liệt kê sau “bring”.', i % 2 ? 'Đọc đoạn cuối để biết hạn liên hệ hủy chỗ.' : 'Tìm lý do được nêu ngay sau yêu cầu đến sớm 15 phút.']
    return [
      makeQuestion('Where will the event take place?', 1, other[1], room, another[1], last[1]),
      makeQuestion('What are participants asked to bring?', 3, other[3], another[3], last[3], item),
      makeQuestion(i % 2 ? 'When is the deadline to cancel a reservation?' : 'Why should participants arrive early?', 2, ...(i % 2 ? ['On Monday', 'On Wednesday', 'On Thursday', 'On Friday'] : ['To meet the instructor', 'To reserve a seat', 'To check in', 'To collect supplies'])),
    ].map((question, j) => ({ ...question, passage, hint: hints[j] }))
  })
}
const exams = ['01', '02', '03']
const published = [true, true, false]
const parts = [{ part: 5, first: 1, last: 30 }, { part: 6, first: 31, last: 46 }, { part: 7, first: 47, last: 100 }]
const letters = ['A', 'B', 'C', 'D']
const partOf = (n: number) => n <= 30 ? 5 : n <= 46 ? 6 : 7
const clock = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`
const duration = 75 * 60
const homeTabs = [['exams', 'Đề thi', 'file'], ['history', 'Lịch sử', 'clock'], ['profile', 'Cá nhân', 'user']] as const
const reviewTabs = [['all', 'Tất cả'], ['wrong', 'Sai'], ['skipped', 'Bỏ qua']] as const
const paletteLegend = [['Chưa làm', 'border-slate-300 bg-slate-100'], ['Đã làm', 'border-blue-600 bg-blue-600'], ['Câu hiện tại', 'border-blue-600 bg-white ring-1 ring-blue-600 ring-offset-1']] as const
type HomeTab = typeof homeTabs[number][0]
type ReviewTab = typeof reviewTabs[number][0]
type Screen = 'login' | 'list' | 'ready' | 'exam' | 'timeout' | 'result' | 'review'
type Answers = Partial<Record<number, number>>
type Layer = 'palette' | 'confirm' | null
type Attempt = { id: number; exam: number; answers: Answers; right: number; elapsed: number; automatic: boolean }

function EmptyState({ title, copy, icon = 'file', children }: { title: string; copy: string; icon?: keyof typeof paths; children?: ReactNode }) {
  return <div className="grid justify-items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-8 text-center">
    <span className="mb-2 grid size-12 place-items-center rounded-xl bg-blue-50 text-blue-800"><Icon name={icon} /></span>
    <h2 className="text-base font-bold">{title}</h2><p className="text-sm leading-6 text-slate-600">{copy}</p>{children}
  </div>
}

function Progress({ value, max = 100, label }: { value: number; max?: number; label: string }) {
  return <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} className="h-1.5 overflow-hidden rounded-full bg-slate-200">
    <div className="h-full rounded-full bg-blue-600 motion-safe:transition-[width]" style={{ width: `${value / max * 100}%` }} />
  </div>
}

function PassagePanel({ passage, id }: { passage: Passage; id: string }) {
  const [expanded, setExpanded] = useState(false)
  const drag = useRef<{ y: number; moved: boolean } | null>(null)
  const body = useRef<HTMLDivElement>(null)
  const label = { email: 'Email', ad: 'Quảng cáo', image: 'Hình ảnh' }[passage.kind]
  const icon = { email: 'mail', ad: 'file', image: 'image' }[passage.kind] as keyof typeof paths
  return <section className="mb-4 overflow-hidden rounded-2xl border border-blue-100 bg-blue-50">
    <div className="flex items-center gap-2 border-b border-blue-100 px-4 py-2 text-sm font-bold text-blue-800"><Icon name={icon} size={16} />{label}</div>
    <div ref={body} id={id} role="region" aria-label={`Nội dung ${label.toLowerCase()}`} tabIndex={0} className={`overflow-y-auto px-4 py-2 text-sm leading-6 text-slate-700 focus-visible:outline-offset-[-3px] ${expanded ? 'max-h-72' : 'max-h-28'}`}>
      {passage.kind === 'email' && <div className="mb-2 border-b border-blue-100 pb-2" lang="en"><span className="font-semibold">From:</span> {passage.title.includes('Workshop') ? 'Events Team' : 'Office Administration'}</div>}
      {passage.kind !== 'email' ? <figure lang="en" className={`relative overflow-hidden rounded-xl border border-blue-200 p-4 ${passage.kind === 'image' ? 'bg-[#deebff]' : 'bg-white'}`}>
        {passage.kind === 'image' && <svg aria-hidden="true" className="mb-2 h-16 w-full rounded-lg bg-[#c6dafe]" viewBox="0 0 280 64" preserveAspectRatio="xMidYMid slice" fill="none">
          <path d="M0 52 70 12l54 52H0zm280-44-80 56h80z" fill="#A6C4FF"/>
          <circle cx="200" cy="24" r="14" fill="#EDF4FF"/><circle cx="200" cy="24" r="20" stroke="#EDF4FF" strokeDasharray="2 4"/>
          <rect x="108" y="9" width="64" height="46" rx="7" fill="#2563EB" transform="rotate(-8 140 32)"/>
          <path d="M124 30h32m-29 9h18" stroke="#fff" strokeWidth="3" strokeLinecap="round"/>
          <path d="M59 28v14m-7-7h14m167 7v12m-6-6h12" stroke="#1d4ed8" strokeWidth="2" strokeLinecap="round"/>
        </svg>}
        <figcaption className="relative mb-2 text-base font-bold leading-tight text-blue-950">{passage.title}</figcaption><p className="relative whitespace-pre-line">{passage.text}</p>
      </figure> : <div lang="en"><h2 className="mb-2 font-bold text-slate-950">{passage.title}</h2><p className="whitespace-pre-line">{passage.text}</p></div>}
    </div>
    <button type="button" aria-expanded={expanded} aria-controls={id}
      onPointerDown={event => { drag.current = { y: event.clientY, moved: false }; event.currentTarget.setPointerCapture(event.pointerId) }}
      onPointerUp={event => {
        if (!drag.current) return
        const dy = event.clientY - drag.current.y
        if (Math.abs(dy) >= 20) { drag.current.moved = true; setExpanded(dy > 0) }
      }}
      onPointerCancel={() => { drag.current = null }}
      onClick={event => {
        if (!drag.current?.moved || event.detail === 0) {
          if (expanded) body.current?.scrollTo(0, 0)
          setExpanded(!expanded)
        }
        drag.current = null
      }}
      className="flex min-h-12 w-full touch-none items-center justify-center gap-2 border-t border-blue-100 text-sm font-semibold text-blue-800 hover:bg-blue-100 focus-visible:outline-offset-[-3px]">
      <span aria-hidden="true" className="h-1 w-6 rounded-full bg-blue-400" />{expanded ? 'Thu gọn đoạn văn' : 'Mở rộng đoạn văn'}<span className={expanded ? 'rotate-180' : ''}><Icon name="chevron" size={16} /></span>
    </button>
  </section>
}

function AnswerCard({ label, text, selected, disabled, onClick }: { label: string; text: string; selected: boolean; disabled: boolean; onClick: () => void }) {
  return <button type="button" aria-pressed={selected} disabled={disabled} onClick={onClick} className={`flex min-h-14 w-full items-center gap-4 rounded-xl border px-4 py-2 text-left text-sm font-medium transition-colors ${disabled ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-600' : selected ? 'border-blue-600 bg-blue-50 text-blue-800 ring-1 ring-blue-600' : 'border-slate-200 bg-white text-slate-800 hover:border-blue-400'}`}>
    <span className={`grid size-8 shrink-0 place-items-center rounded-lg font-bold ${selected && !disabled ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-700'}`}>{label}</span>
    <span className="flex-1">{text}</span>
    {disabled ? <Icon name="lock" size={16} /> : <span className={`grid size-[18px] shrink-0 place-items-center rounded-full border ${selected ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-400'}`}>{selected && <Icon name="check" size={12} />}</span>}
  </button>
}

function Timer({ seconds }: { seconds: number }) {
  return <div role="timer" aria-label={`Thời gian còn lại: ${Math.floor(seconds / 60)} phút ${seconds % 60} giây`} className={`flex min-h-12 items-center gap-2 rounded-xl px-4 text-sm font-bold tabular-nums ${seconds <= 300 ? 'bg-red-100 text-red-800' : seconds < 600 ? 'bg-orange-100 text-orange-800' : 'bg-blue-50 text-blue-800'}`}>
    <Icon name="clock" size={17} />{clock(seconds)}
  </div>
}

function Overlay({ kind, onClose, children }: { kind: Exclude<Layer, null>; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => { dialog?.close() }
  }, [])
  return <dialog ref={ref} data-frame={kind === 'palette' ? 'SV/Exam/Palette' : 'SV/Exam/Submit'} aria-labelledby="dialog-title" onCancel={event => { event.preventDefault(); onClose() }} onClick={event => { if (event.target === event.currentTarget) onClose() }} className="fixed inset-0 m-auto h-full max-h-none w-full max-w-[390px] overflow-hidden bg-transparent text-slate-950 backdrop:bg-slate-950/45 sm:h-[min(844px,calc(100dvh-24px))] sm:rounded-[28px]">
    <div className={`pointer-events-none flex h-full ${kind === 'palette' ? 'items-end' : 'items-center p-4'}`}>
      <div className={`pointer-events-auto flex w-full flex-col bg-white shadow-xl ${kind === 'palette' ? 'max-h-[92%] rounded-t-[24px]' : 'max-h-full overflow-y-auto rounded-[24px] p-4'}`}>{children}</div>
    </div>
  </dialog>
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('login')
  const [homeTab, setHomeTab] = useState<HomeTab>('exams')
  const [reviewTab, setReviewTab] = useState<ReviewTab>('all')
  const [search, setSearch] = useState('')
  const [student, setStudent] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [exam, setExam] = useState(0)
  const [current, setCurrent] = useState(12)
  const [answers, setAnswers] = useState<Answers>({})
  const [seconds, setSeconds] = useState(4499)
  const [deadline, setDeadline] = useState(0)
  const [layer, setLayer] = useState<Layer>(null)
  const [automatic, setAutomatic] = useState(false)
  const [sample, setSample] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [history, setHistory] = useState<Attempt[]>([])
  const main = useRef<HTMLElement>(null)
  const partRefs = useRef<Record<number, HTMLElement | null>>({})
  const startedAt = useRef(0)
  const questions = questionSets[exam]
  const question = questions[current - 1]
  const part = partOf(current)
  const done = Object.keys(answers).length
  const right = questions.reduce((total, item, index) => total + Number(item.correct === answers[index + 1]), 0)
  const unanswered = questions.flatMap((_, index) => answers[index + 1] === undefined ? [index + 1] : [])
  const remaining = unanswered.length
  const examName = `TOEIC Reading Test ${exams[exam]}`
  const query = search.trim().toLocaleLowerCase('vi')
  const matches = exams.map((number, index) => ({ number, index, name: `TOEIC Reading Test ${number}`, open: published[index] })).filter(({ name }) => name.toLocaleLowerCase('vi').includes(query))
  const frame = {
    login: 'SV/Login', list: { exams: 'SV/Exam/List', history: 'SV/History', profile: 'SV/Profile' }[homeTab],
    ready: 'SV/Exam/Preflight', exam: `SV/Exam/Part${part}`, timeout: 'SV/Exam/TimeUp',
    result: 'SV/Result', review: 'SV/Result/Review',
  }[screen]

  useEffect(() => {
    if (screen !== 'exam' || !deadline) return
    const tick = () => {
      const value = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setSeconds(value)
      if (value === 0) {
        setDeadline(0)
        setAutomatic(true)
        setLayer(null)
        setScreen('timeout')
      }
    }
    tick()
    const id = window.setInterval(tick, 250)
    return () => window.clearInterval(id)
  }, [screen, deadline])

  useEffect(() => {
    if (screen !== 'timeout') return
    const id = window.setTimeout(() => {
      setElapsed(duration)
      setHistory(old => [{ id: startedAt.current, exam, answers, right, elapsed: duration, automatic: true }, ...old])
      setScreen('result')
    }, 1800)
    return () => window.clearTimeout(id)
  }, [screen, exam, answers, right])

  useEffect(() => { main.current?.scrollTo(0, 0) }, [screen, current, homeTab, reviewTab])
  useEffect(() => { if (screen !== 'login') main.current?.focus({ preventScroll: true }) }, [screen])

  function prepare(index: number, useSample = false) {
    if (!published[index]) return
    setExam(index)
    setSample(useSample)
    setScreen('ready')
  }
  function start() {
    const sampleAnswers: Answers = {}
    if (sample) {
      const blanks = new Set([12, 15, 19, 23, 28, 32, 37, 45, 49, 54, 60, 71, 83, 92, 99])
      questions.forEach((item, i) => {
        if (!blanks.has(i + 1)) sampleAnswers[i + 1] = i < 7 ? (item.correct + 1) % 4 : item.correct
      })
    }
    setCurrent(sample ? 12 : 1)
    setAnswers(sampleAnswers)
    startedAt.current = Date.now()
    setSeconds(duration)
    setDeadline(startedAt.current + duration * 1000)
    setAutomatic(false)
    setLayer(null)
    setScreen('exam')
  }

  function login(event?: FormEvent) {
    event?.preventDefault()
    setPassword('')
    setVisible(false)
    setHomeTab('exams')
    setSearch('')
    setScreen('list')
  }
  function finish() {
    const timeLeft = deadline - Date.now()
    if (timeLeft <= 0) return
    const time = duration - Math.ceil(timeLeft / 1000)
    setElapsed(time)
    setHistory(old => [{ id: startedAt.current, exam, answers, right, elapsed: time, automatic: false }, ...old])
    setDeadline(0)
    setLayer(null)
    setScreen('result')
  }
  function openAttempt(attempt: Attempt) {
    setExam(attempt.exam)
    setAnswers(attempt.answers)
    setElapsed(attempt.elapsed)
    setAutomatic(attempt.automatic)
    setScreen('result')
  }
  function goHome() {
    setHomeTab('exams')
    setSearch('')
    setScreen('list')
  }
  function logout() {
    setStudent('')
    setHistory([])
    setScreen('login')
  }
  function choose(index: number) {
    if (!deadline || Date.now() >= deadline) return
    setAnswers(old => {
      const next = { ...old }
      if (next[current] === index) delete next[current]
      else next[current] = index
      return next
    })
  }

  return <div className="relative flex min-h-dvh items-center justify-center bg-[#e9eff8] sm:p-3">
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden bg-[radial-gradient(ellipse_at_50%_27%,#f9fbff_0%,transparent_55%),radial-gradient(#9db3d4_0.75px,transparent_0.75px)] bg-[length:100%_100%,22px_22px] sm:block" />
    <div data-frame={frame} className="relative flex h-dvh w-full max-w-[390px] flex-col overflow-hidden bg-[#f8fafc] sm:h-[min(844px,calc(100dvh-24px))] sm:rounded-[28px] sm:shadow-[0_20px_70px_#293f6d24,0_0_0_1px_#becde4]">
      {screen !== 'exam' && screen !== 'timeout' && <header className="flex shrink-0 items-center justify-between gap-2 px-6 pt-6 pb-4">
        <Brand />
        {screen === 'list' && <button type="button" aria-label="Đăng xuất" onClick={logout} className="grid size-12 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-blue-50"><Icon name="logout" size={18} /></button>}
      </header>}
      {screen === 'exam' && <header className="z-10 grid shrink-0 gap-2 border-b border-slate-200 bg-white px-4 py-4">
        <div className="flex items-center justify-between gap-2">
          <Timer seconds={seconds} />
          <Button tone="outline" disabled={seconds === 0} onClick={() => setLayer('confirm')} className="border-blue-200 text-blue-800"><Icon name="file" size={16} />Nộp bài</Button>
        </div>
        {seconds <= 300 && <div role="status" className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-bold text-red-800"><Icon name="alert" size={18} />Còn 5 phút!</div>}
        <div className="flex items-center justify-between gap-2 text-sm font-medium text-slate-600"><span className="rounded-full bg-blue-100 px-2 py-1 text-xs font-bold text-blue-800">Part {part}</span><span>Đã làm {done}/100</span></div>
        <Progress value={done} label="Tiến độ làm bài" />
      </header>}

      <main ref={main} tabIndex={-1} className={`min-h-0 flex-1 overflow-y-auto ${screen === 'exam' ? 'px-4 py-4' : 'px-6 pb-4'} ${screen === 'timeout' ? 'grid place-items-center' : ''}`}>
        {screen === 'login' && <div className="mx-auto max-w-[342px]">
          <ReadingArt />
          <div className="mt-6">
            <div className="flex items-center gap-2 text-xs font-bold tracking-[.12em] text-blue-800"><span className="h-px w-5 bg-blue-600" />CỔNG LUYỆN THI</div>
            <h1 className="mt-2 text-[30px] leading-tight font-bold tracking-[-.045em]">Đăng nhập</h1>
            <p className="mt-2 text-sm leading-6 text-slate-600">Chào mừng bạn! Đăng nhập để bắt đầu luyện thi TOEIC Reading.</p>
          </div>
          <form onSubmit={login} className="mt-4 grid gap-4">
            <label className="grid gap-2 text-sm font-semibold text-slate-800">Mã sinh viên
              <span className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white pl-4 text-slate-600 focus-within:border-blue-600"><Icon name="user" size={18} /><input required autoComplete="off" value={student} onChange={event => setStudent(event.target.value)} placeholder="Nhập mã sinh viên" className="h-12 w-full min-w-0 rounded-r-xl pr-4 text-sm font-medium text-slate-950 placeholder:text-slate-600" /></span>
            </label>
            <div className="grid gap-2"><label htmlFor="password" className="text-sm font-semibold text-slate-800">Mật khẩu</label>
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white pl-4 text-slate-600 focus-within:border-blue-600"><Icon name="lock" size={17} /><input id="password" required type={visible ? 'text' : 'password'} autoComplete="off" value={password} onChange={event => setPassword(event.target.value)} placeholder="Nhập mật khẩu" className="h-12 w-full min-w-0 text-sm font-medium text-slate-950 placeholder:text-slate-600" /><button type="button" aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} aria-pressed={visible} onClick={() => setVisible(!visible)} className="grid size-12 shrink-0 place-items-center rounded-xl hover:bg-slate-100"><Icon name={visible ? 'hide' : 'eye'} size={18} /></button></div>
            </div>
            <Button type="submit" className="mt-0.5 !min-h-12">Đăng nhập <Icon name="arrow" size={17} /></Button>
          </form>
          <button type="button" onClick={() => login()} className="mt-2 min-h-12 w-full rounded-xl text-sm font-semibold text-blue-800 hover:bg-blue-50">Dùng tài khoản mẫu</button>
        </div>}

        {screen === 'list' && homeTab === 'exams' && <>
          <section className="relative overflow-hidden rounded-[24px] bg-blue-700 p-4 text-white">
            <div aria-hidden="true" className="pointer-events-none absolute -right-10 -bottom-20 size-48 rounded-full border border-white/30 ring-[20px] ring-white/10 outline outline-offset-[41px] outline-white/15" />
            <div className="relative"><p className="text-xs font-semibold tracking-[.12em] text-blue-100">GÓC LUYỆN THI</p><h1 className="mt-2 text-[28px] leading-tight font-bold tracking-[-.04em]">Xin chào, Hoàn</h1><p className="mt-2 text-sm leading-6 text-blue-50">Sẵn sàng thử sức với phần Đọc hiểu?</p></div>
          </section>
          <div className="my-4 flex items-center justify-between gap-2"><h2 className="text-[19px] font-bold tracking-tight">Danh sách đề thi</h2><span aria-live="polite" className="rounded-full bg-blue-100 px-2 py-1 text-xs font-bold text-blue-800">{matches.length} đề thi</span></div>
          <div role="search" className="mb-4 flex min-h-12 items-center gap-2 rounded-xl border border-slate-200 bg-white pl-4 text-slate-600 focus-within:border-blue-600">
            <Icon name="search" size={18} /><input aria-label="Tìm kiếm đề thi" type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Tìm theo tên đề thi" className="min-h-12 min-w-0 flex-1 rounded-xl pr-2 text-sm text-slate-950 placeholder:text-slate-600 [&::-webkit-search-cancel-button]:hidden" />
            {search && <button type="button" aria-label="Xóa nội dung tìm kiếm" onClick={() => setSearch('')} className="grid size-12 shrink-0 place-items-center rounded-xl hover:bg-slate-100"><Icon name="close" size={18} /></button>}
          </div>
          <div className="grid gap-2">
            {matches.length === 0 && <EmptyState title="Chưa có đề thi" copy={query ? 'Không tìm thấy đề thi phù hợp. Hãy thử một tên khác.' : 'Các đề thi mới sẽ xuất hiện ở đây.'} icon="search">
              {query && <Button tone="outline" onClick={() => setSearch('')}>Xóa tìm kiếm</Button>}
            </EmptyState>}
            {matches.map(({ number, index, name, open }) => <article key={number} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_2px_5px_#17255408]">
              <div className="flex items-start gap-2"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700"><Icon name="file" /></span><div className="min-w-0 grow"><h3 className="text-sm font-bold">{name}</h3><div className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-slate-600"><span className="inline-flex items-center gap-1"><Icon name="clock" size={14} />75 phút</span><span>100 câu</span></div></div><span className={`shrink-0 rounded-full px-2 py-1 text-xs font-bold ${open ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'}`}>{open ? 'Đang mở' : 'Chưa mở'}</span></div>
              <Button onClick={() => prepare(index)} disabled={!open} tone={index === 0 ? 'primary' : 'outline'} className="mt-2 w-full">Bắt đầu thi<Icon name={open ? 'arrow' : 'lock'} size={16} /></Button>
            </article>)}
          </div>
          {!query && <button type="button" onClick={() => prepare(0, true)} className="mt-2 min-h-12 w-full rounded-xl text-sm font-semibold text-blue-800 hover:bg-blue-50">Xem bài làm mẫu · 85 câu đã làm</button>}
        </>}

        {screen === 'list' && homeTab === 'history' && <section className="grid gap-4">
          <div><h1 className="text-2xl font-bold tracking-tight">Lịch sử luyện thi</h1><p className="mt-2 text-sm text-slate-600">Các bài đã nộp trong phiên này.</p></div>
          {history.length === 0 ? <EmptyState title="Chưa có bài làm" copy="Kết quả sẽ xuất hiện tại đây sau khi bạn nộp bài." icon="clock"><Button tone="outline" onClick={goHome}>Tìm đề thi</Button></EmptyState> : history.map(attempt => <article key={attempt.id} className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-start justify-between gap-2"><h2 className="text-sm font-bold">TOEIC Reading Test {exams[attempt.exam]}</h2><span className="rounded-full bg-blue-100 px-2 py-1 text-xs font-bold text-blue-800">{attempt.right}/100</span></div>
            <p className="text-sm text-slate-600">{clock(attempt.elapsed)} · {attempt.automatic ? 'Nộp tự động' : 'Đã nộp'}</p>
            <Button tone="outline" onClick={() => openAttempt(attempt)} className="mt-2 w-full">Xem kết quả</Button>
          </article>)}
        </section>}

        {screen === 'list' && homeTab === 'profile' && <section className="grid gap-4">
          <h1 className="text-2xl font-bold tracking-tight">Cá nhân</h1>
          <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-blue-100 text-blue-800"><Icon name="user" /></span>
            <div className="min-w-0"><h2 className="font-bold">Hoàn</h2><p className="break-words text-sm text-slate-600">{student ? `Mã sinh viên: ${student}` : 'Tài khoản mẫu'}</p></div>
          </div>
          <p className="text-sm leading-6 text-slate-600">Đây là bản thử nghiệm. Bài làm chỉ được giữ trong phiên hiện tại.</p>
          <Button tone="outline" onClick={logout}><Icon name="logout" size={18} />Đăng xuất</Button>
        </section>}

        {screen === 'ready' && <section className="grid gap-4">
          <Button tone="outline" onClick={() => setScreen('list')} className="justify-self-start"><Icon name="back" size={16} />Danh sách đề</Button>
          <div className="rounded-[24px] border border-blue-100 bg-blue-50 p-4">
            <span className="mb-4 grid size-12 place-items-center rounded-xl bg-blue-600 text-white"><Icon name="file" size={22} /></span>
            <h1 className="text-2xl font-bold tracking-tight">Xác nhận trước khi thi</h1><p className="mt-2 text-sm font-semibold text-blue-800">{examName}</p>
            {sample && <span className="mt-2 inline-flex rounded-full bg-blue-100 px-2 py-1 text-xs font-bold text-blue-800">Bài làm mẫu · 85 câu đã làm</span>}
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="mb-2 text-base font-bold">Quy định làm bài</h2>
            <ul className="divide-y divide-slate-100">
              {([['clock', '75 phút'], ['grid', '100 câu'], ['lock', 'Bài làm được tự động nộp khi hết giờ.'], ['check', 'Có thể đổi đáp án trước khi nộp bài.']] as const).map(([icon, label]) => <li key={label} className="flex items-center gap-2 py-2 text-sm leading-6 text-slate-700"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-800"><Icon name={icon} size={17} /></span>{label}</li>)}
            </ul>
          </div>
          <Button onClick={start}>Bắt đầu làm bài<Icon name="arrow" size={18} /></Button>
        </section>}

        {screen === 'exam' && <>
          <h1 className="mb-4 text-sm font-bold text-blue-800"><span className="inline-flex rounded-full bg-blue-100 px-2 py-1">Câu {current}/100</span></h1>
          {question.passage && <PassagePanel key={question.passage.title} passage={question.passage} id="exam-passage" />}
          <h2 lang="en" className={`mb-4 font-semibold tracking-[-.025em] ${question.passage ? 'text-[17px] leading-6' : 'text-[21px] leading-[1.45]'}`}>{question.prompt}</h2>
          <div lang="en" className="grid gap-2">{question.options.map((option, index) => <AnswerCard key={index} label={letters[index]} text={option} selected={answers[current] === index} disabled={seconds === 0 || !deadline} onClick={() => choose(index)} />)}</div>
          {!question.passage && <p className="mt-4 flex items-start gap-2 text-sm leading-6 text-slate-600"><span className="mt-0.5 text-blue-700"><Icon name="alert" size={16} /></span>Chạm lại vào đáp án đã chọn để bỏ chọn.</p>}
        </>}

        {screen === 'timeout' && <section className="grid w-full justify-items-center gap-4 rounded-[24px] border border-blue-100 bg-blue-50 px-4 py-8 text-center">
          <span className="grid size-16 place-items-center rounded-2xl bg-blue-600 text-white"><Icon name="lock" size={28} /></span>
          <h1 className="text-2xl font-bold tracking-tight">Hết giờ làm bài!</h1>
          <p role="status" className="text-sm font-semibold leading-6 text-blue-800">Bài làm đang được nộp tự động…</p>
          <p className="text-sm leading-6 text-slate-600">Các đáp án đã được khóa. Kết quả sẽ hiển thị ngay sau khi nộp.</p>
        </section>}

        {screen === 'result' && <div className="grid gap-4">
          <section className="grid justify-items-center gap-2 rounded-[24px] border border-blue-100 bg-blue-50 p-4 text-center">
            <h1 className="text-2xl font-bold tracking-tight">Kết quả bài thi</h1>
            <p className="text-sm text-slate-600">{examName}</p>
            <div className="relative grid size-28 place-items-center">
              <svg aria-hidden="true" viewBox="0 0 100 100" className="absolute inset-0 size-full -rotate-90" fill="none">
                <circle cx="50" cy="50" r="44" className="stroke-blue-200" strokeWidth="7" />
                {right > 0 && <circle cx="50" cy="50" r="44" className="stroke-blue-600" strokeWidth="7" strokeLinecap="round" pathLength={100} strokeDasharray={`${right} 100`} />}
              </svg>
              <div aria-label={`Điểm: ${right} trên 100`} className="relative text-[32px] font-bold tracking-tight text-blue-800">{right}<span className="text-sm text-slate-600">/100</span></div>
            </div>
            <p className="flex flex-wrap items-center justify-center gap-2 text-sm font-medium text-slate-700"><Icon name="clock" size={16} />Thời gian làm bài: {clock(elapsed)}</p>
            {automatic && <p className="text-sm font-semibold text-slate-700">Bài đã được tự động nộp khi hết giờ.</p>}
          </section>
          <div className="grid grid-cols-3 gap-2">
            {([
              ['Câu đúng', right, 'check', 'bg-emerald-100 text-emerald-800'],
              ['Câu sai', done - right, 'close', 'bg-red-100 text-red-800'],
              ['Câu bỏ qua', remaining, 'minus', 'bg-slate-100 text-slate-700'],
            ] as const).map(([label, value, icon, color]) => <div key={label} className="grid justify-items-center gap-2 rounded-2xl border border-slate-200 bg-white px-1 py-2 text-center">
              <span className={`flex min-w-10 items-center justify-center gap-1 rounded-lg px-2 py-1 text-sm font-bold tabular-nums ${color}`}><Icon name={icon} size={14} />{value}</span><span className="text-sm font-semibold">{label}</span>
            </div>)}
          </div>
          <section className="grid gap-2 rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="text-base font-bold">Số câu đúng theo phần</h2>
            {parts.map(({ part: section, first, last }) => {
              const total = last - first + 1
              const score = questions.slice(first - 1, last).filter((item, index) => item.correct === answers[first + index]).length
              return <div className="grid gap-2" key={section}>
                <div className="flex items-center justify-between text-sm font-semibold"><span>Part {section}</span><span className="tabular-nums text-slate-600">{score}/{total}</span></div>
                <Progress value={score} max={total} label={`Số câu đúng Part ${section}`} />
              </div>
            })}
          </section>
          <div className="grid gap-2">
            <Button onClick={() => { setReviewTab('all'); setScreen('review') }}><Icon name="book" size={18} />Xem lại đáp án</Button>
            <Button tone="outline" onClick={goHome}><Icon name="home" size={18} />Về trang chủ</Button>
          </div>
        </div>}

        {screen === 'review' && <section className="grid gap-4">
          <div><h1 className="text-2xl font-bold tracking-tight">Xem lại đáp án</h1><p className="mt-2 text-sm text-slate-600">{examName}</p></div>
          <div role="group" aria-label="Lọc câu hỏi theo kết quả" className="sticky -top-px z-10 grid grid-cols-3 gap-2 rounded-xl bg-[#f8fafc] py-2">
            {reviewTabs.map(([tab, label]) => <button key={tab} type="button" aria-pressed={reviewTab === tab} onClick={() => setReviewTab(tab)} className={`min-h-12 rounded-xl border px-1 text-sm font-bold ${reviewTab === tab ? 'border-blue-200 bg-blue-100 text-blue-800' : 'border-slate-200 bg-white text-slate-700 hover:bg-blue-50'}`}>{label} <span className="tabular-nums">({tab === 'all' ? 100 : tab === 'wrong' ? done - right : remaining})</span></button>)}
          </div>
          <div key={reviewTab} className="grid gap-4">
            {reviewTab === 'wrong' && done === right && <EmptyState title="Không có câu sai" copy="Không có đáp án sai trong bài làm này." icon="check" />}
            {reviewTab === 'skipped' && remaining === 0 && <EmptyState title="Không có câu bỏ qua" copy="Bạn đã trả lời tất cả câu hỏi." icon="check" />}
            {questions.map((item, index) => {
              const number = index + 1
              const selected = answers[number]
              const wrong = selected !== undefined && selected !== item.correct
              if ((reviewTab === 'wrong' && !wrong) || (reviewTab === 'skipped' && selected !== undefined)) return null
              return <article key={number} className="rounded-2xl border border-slate-200 bg-white p-4">
                <h2 className="text-sm font-bold text-blue-800">Câu {number} <span className="font-semibold text-slate-600">· Part {partOf(number)}</span></h2>
                {item.passage && <div className="mt-2"><PassagePanel passage={item.passage} id={`review-passage-${number}`} /></div>}
                <p lang="en" className="my-2 text-sm font-semibold leading-6">{item.prompt}</p>
                <p className={`text-sm font-semibold leading-6 ${wrong ? 'text-red-800' : selected === undefined ? 'text-slate-700' : 'text-emerald-800'}`}>Bạn chọn: {selected === undefined ? 'Bỏ qua' : <>{letters[selected]} <span lang="en">· {item.options[selected]}</span></>}</p>
                <p className="text-sm font-semibold leading-6 text-emerald-800">Đáp án đúng: {letters[item.correct]} <span lang="en">· {item.options[item.correct]}</span></p>
                <details className="group mt-2 border-t border-slate-100">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 rounded-lg text-sm font-bold text-blue-800 [&::-webkit-details-marker]:hidden"><Icon name="book" size={16} />Gợi ý<span className="ml-auto group-open:rotate-180"><Icon name="chevron" size={16} /></span></summary>
                  <p className="rounded-lg bg-blue-50 p-2 text-sm leading-6 text-slate-700">{item.hint}</p>
                </details>
              </article>
            })}
          </div>
        </section>}
      </main>

      {screen === 'login' && <footer className="mx-6 shrink-0 border-t border-slate-200 py-4 text-center text-sm leading-5 text-slate-600">Bản thử nghiệm · Không nhập mật khẩu thật.</footer>}
      {screen === 'list' && <nav aria-label="Điều hướng chính" className="grid shrink-0 grid-cols-3 gap-2 border-t border-slate-200 bg-white px-4 py-2">
        {homeTabs.map(([tab, label, icon]) => <button type="button" key={tab} aria-current={homeTab === tab ? 'page' : undefined} onClick={() => setHomeTab(tab)} className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl py-2 text-sm font-semibold ${homeTab === tab ? 'bg-blue-100 text-blue-800' : 'text-slate-700 hover:bg-blue-50'}`}><Icon name={icon} size={17} />{label}</button>)}
      </nav>}
      {screen === 'review' && <footer className="grid shrink-0 border-t border-slate-200 bg-white px-4 py-2"><Button tone="outline" onClick={goHome}><Icon name="home" size={18} />Về trang chủ</Button></footer>}
      {screen === 'exam' && <footer className="grid shrink-0 grid-cols-[1fr_48px_1fr] gap-2 border-t border-slate-200 bg-white px-4 py-4">
        <Button tone="outline" className="!px-2" disabled={seconds === 0 || current === 1} onClick={() => setCurrent(current - 1)}><Icon name="back" size={16} /><span>Câu trước</span></Button>
        <button type="button" aria-label="Mở bảng câu hỏi" aria-haspopup="dialog" disabled={seconds === 0} onClick={() => setLayer('palette')} className="grid min-h-12 place-items-center rounded-xl border border-blue-100 bg-blue-50 text-blue-800 hover:bg-blue-100"><Icon name="grid" size={18} /></button>
        <Button className="!px-2" disabled={seconds === 0} onClick={() => current === 100 ? setLayer('confirm') : setCurrent(current + 1)}>{current === 100 ? 'Nộp bài' : 'Câu tiếp'}<Icon name="arrow" size={16} /></Button>
      </footer>}

      {layer && <Overlay key={layer} kind={layer} onClose={() => setLayer(null)}>
        {layer === 'palette' ? <>
          <div className="mx-auto mt-2 h-1 w-8 shrink-0 rounded-full bg-slate-300" />
          <div className="grid shrink-0 gap-2 px-4 pt-2 pb-4">
            <div className="flex items-center justify-between gap-2"><h2 id="dialog-title" className="text-xl font-bold tracking-tight">Bảng câu hỏi</h2><button autoFocus type="button" onClick={() => setLayer(null)} className="inline-flex min-h-12 items-center gap-2 rounded-xl px-2 text-sm font-bold text-blue-800 hover:bg-blue-50"><Icon name="close" size={16} />Đóng</button></div>
            <p className="text-sm font-semibold text-slate-700">Đã làm {done} / Chưa làm {remaining}</p>
            <ul aria-label="Chú thích trạng thái" className="flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium text-slate-700">{paletteLegend.map(([label, color]) => <li key={label} className="flex items-center gap-2"><span aria-hidden="true" className={`size-3 rounded-full border ${color}`} />{label}</li>)}</ul>
            <div aria-label="Đi đến phần" className="grid grid-cols-3 gap-2">{parts.map(({ part: section }) => <Button key={section} tone="outline" onClick={() => partRefs.current[section]?.scrollIntoView({ block: 'start' })}>Part {section}</Button>)}</div>
          </div>
          <div className="min-h-0 overflow-y-auto overscroll-contain border-t border-slate-100 px-4 pb-4">
            {parts.map(({ part: section, first, last }) => <section key={section} ref={node => { partRefs.current[section] = node }} aria-labelledby={`palette-part-${section}`} className="pt-4">
              <h3 id={`palette-part-${section}`} className="mb-2 text-sm font-bold">Part {section} <span className="font-medium text-slate-600">· Câu {first}–{last}</span></h3>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(48px,1fr))] justify-items-center gap-y-2 py-1">
                {Array.from({ length: last - first + 1 }, (_, index) => first + index).map(number => <button key={number} type="button" aria-label={`Câu ${number}, ${answers[number] === undefined ? 'chưa làm' : 'đã làm'}`} aria-current={number === current ? 'step' : undefined} onClick={() => { setCurrent(number); setLayer(null) }} className={`size-12 rounded-full text-sm font-bold tabular-nums ${answers[number] === undefined ? 'border border-slate-200 bg-slate-100 text-slate-800 hover:bg-slate-200' : 'bg-blue-600 text-white hover:bg-blue-700'} ${number === current ? 'ring-2 ring-inset ring-blue-800' : ''}`}>{number}</button>)}
              </div>
            </section>)}
          </div>
        </> : <>
          <span className="mb-4 grid size-12 place-items-center rounded-xl bg-blue-100 text-blue-800"><Icon name="file" /></span>
          <h2 id="dialog-title" className="text-xl leading-tight font-bold tracking-tight">Xác nhận nộp bài</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">{remaining ? `Bạn còn ${remaining} câu chưa hoàn thành. Bạn có chắc chắn muốn nộp bài?` : 'Bạn đã hoàn thành tất cả 100 câu. Bạn có chắc chắn muốn nộp bài?'}</p>
          {remaining > 0 && <div className="mt-4 rounded-xl bg-slate-100 p-2">
            <h3 className="px-2 text-sm font-bold">Câu chưa làm</h3>
            <p tabIndex={0} className="max-h-24 overflow-y-auto rounded-lg px-2 text-sm leading-6 text-slate-700">Câu {unanswered.join(', ')}</p>
          </div>}
          <div className="mt-4 grid gap-2">
            <button type="button" autoFocus onClick={() => setLayer(null)} className={`min-h-12 rounded-xl text-sm font-semibold ${outlined}`}>Tiếp tục làm bài</button>
            <Button onClick={finish}>Nộp bài</Button>
            {sample && <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-2">
              <button type="button" onClick={() => { if (seconds > 300) setDeadline(Date.now() + 300_000); setSeconds(Math.min(seconds, 300)); setLayer(null) }} className="min-h-12 rounded-xl px-1 text-sm font-semibold text-blue-800 hover:bg-blue-50">Mô phỏng 5 phút cuối</button>
              <button type="button" onClick={() => setDeadline(Date.now())} className="min-h-12 rounded-xl px-1 text-sm font-semibold text-blue-800 hover:bg-blue-50">Mô phỏng hết giờ</button>
            </div>}
          </div>
        </>}
      </Overlay>}
    </div>
  </div>
}

const questionSets = exams.map((_, index) => {
  const grammar = part5.map((item, i) => ({ ...item, hint: grammarHints[i] }))
  return [...grammar.slice(index * 5), ...grammar.slice(0, index * 5), ...part6, ...eventQuestions(index * 5)]
})
