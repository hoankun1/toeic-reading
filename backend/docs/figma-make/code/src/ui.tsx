import { useEffect, useRef, type ReactNode } from 'react'
import type { Status } from './lib'

const paths = {
  logo: 'M4 19V5a2 2 0 0 1 2-2h13v17H6a2 2 0 0 1 0-4h13M8 7h7M8 11h5',
  home: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  file: 'M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10zM13 3v7h7M8 14h8m-8 3h5',
  upload: 'M12 16V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  chart: 'M4 4v16h16M9 15v-4m5 4V7m5 8V4',
  logout: 'M10 17l5-5-5-5m5 5H3m10-9h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5',
  search: 'M21 21l-4.3-4.3M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0z',
  chevron: 'm6 9 6 6 6-6', right: 'm9 18 6-6-6-6', left: 'm15 18-6-6 6-6',
  plus: 'M12 5v14M5 12h14', arrow: 'M4 12h15m-6-6 6 6-6 6',
  users: 'M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m18 0v-2a4 4 0 0 0-3-4M13.5 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM17 3a4 4 0 0 1 0 8',
  check: 'm5 12 4 4L19 6', checkCircle: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0zM7 12l3 3 7-7',
  target: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zm-4 0a5 5 0 1 1-10 0 5 5 0 0 1 10 0zm-4 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0z',
  eye: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  edit: 'm16 4 4 4M4 20l4-.8L21 6l-3-3L4.8 16z', send: 'm22 2-7 20-4-9-9-4 20-7zM11 13 22 2',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  x: 'm6 6 12 12M18 6 6 18', menu: 'M4 6h16M4 12h16M4 18h16',
  calendar: 'M8 3v4m8-4v4M4 10h16M5 5h14a1 1 0 0 1 1 1v14H4V6a1 1 0 0 1 1-1z',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0zM12 6v6l4 2',
  alert: 'M12 3 2 20h20L12 3zm0 6v4m0 3v.5', bulb: 'M9 18h6m-5 3h4m-5-6c0-2-3-3-3-7a6 6 0 0 1 12 0c0 4-3 5-3 7',
  flag: 'M5 21V4m0 0h11l-2.5 4L16 12H5', lock: 'M6 11V8a6 6 0 0 1 12 0v3M5 11h14v10H5z',
  undo: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', download: 'M12 3v12m-5-5 5 5 5-5M4 19h16',
  info: 'M12 8h.01M11 12h1v5h1M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z',
  shuffle: 'M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5',
  history: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2', panel: 'M3 5h18v14H3zM9 5v14',
  save: 'M5 3h11l4 4v14H5zM8 3v5h7M8 21v-7h8v7',
} as const
export type IconName = keyof typeof paths
export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><path d={paths[name]} /></svg>
}

export const panel = 'rounded-xl border border-line bg-white shadow-[0_2px_5px_#17243c05]'
export const field = 'min-h-11 w-full rounded-lg border border-[#c9d3e3] bg-white px-3 py-2 text-ink placeholder:text-muted disabled:bg-canvas disabled:text-muted'
export const iconButton = 'inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-[#edf2ff] hover:text-brand disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-muted'
export const th = 'whitespace-nowrap px-4 py-3 text-left text-sm font-semibold text-muted'
export const td = 'px-4 py-2'
export const tones = ['bg-[#eaf0ff] text-brand', 'bg-[#dcf5f0] text-[#0a6256]', 'bg-[#f0ebff] text-[#5a37ad]', 'bg-[#fff1de] text-[#85500a]']
const btnClass = (kind = 'primary') =>
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-center font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ' +
  (kind === 'primary' ? 'bg-brand text-white hover:bg-[#1842b9]' : kind === 'danger' ? 'bg-[#b42329] text-white hover:bg-[#951b22]' : 'border border-[#c9d3e3] bg-white text-ink hover:bg-slate-50')
export function Button({ children, onClick, kind, type = 'button', disabled, title, describedBy }: { children: ReactNode; onClick?: () => void; kind?: 'primary' | 'secondary' | 'danger'; type?: 'submit' | 'button'; disabled?: boolean; title?: string; describedBy?: string }) {
  return <button type={type} onClick={onClick} disabled={disabled} title={title} aria-describedby={describedBy} className={btnClass(kind)}>{children}</button>
}

const badgeTone: Record<Status, string> = {
  'Nháp': 'bg-[#fff1d6] text-[#7a4a05]', 'Đã xuất bản': 'bg-[#e0ecff] text-[#173f9f]',
  'Đang thi': 'bg-[#dff6e9] text-[#0f5f3d]', 'Đã đóng': 'bg-[#e8ecf2] text-[#3f4d62]',
}
export function Badge({ status, ring }: { status: Status; ring?: boolean }) {
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${badgeTone[status]} ${ring ? 'ring-2 ring-brand ring-offset-2' : ''}`}><span className="size-1.5 rounded-full bg-current" />{status}</span>
}
export function Brand({ compact }: { compact?: boolean }) {
  return <div className="flex items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-[11px] bg-brand text-white"><Icon name="logo" size={22} /></span><div className={compact ? 'lg:hidden' : ''}><div className="text-lg font-extrabold tracking-[-.55px]">TOEIC Admin<span className="text-brand">.</span></div><div className="text-xs font-semibold text-muted">Reading Management</div></div></div>
}
export function Art({ login = false }: { login?: boolean }) {
  return <svg aria-hidden="true" viewBox="0 0 360 190" className={login ? 'w-full max-w-lg' : 'h-full w-full max-w-[355px]'} fill="none">
    <circle cx="213" cy="102" r="91" stroke="#a7c1ff" strokeOpacity=".30" /><circle cx="213" cy="102" r="72" stroke="#a7c1ff" strokeOpacity=".22" /><circle cx="213" cy="102" r="109" stroke="#a7c1ff" strokeOpacity=".20" /><path d="M15 144h45m-31 13h32m242-112h43m-28 12h23" stroke="#a8caff" strokeOpacity=".36" strokeLinecap="round" />
    <g transform="rotate(-13 168 95)"><rect x="124" y="39" width="105" height="118" rx="13" fill="#83a6ff" stroke="#a9c1ff" /><path d="M139 65h51m-51 14h64m-64 14h54" stroke="#dbe6ff" strokeWidth="5" strokeLinecap="round" /></g>
    <g transform="rotate(10 218 99)"><rect x="169" y="39" width="101" height="119" rx="12" fill="#153bb4" fillOpacity=".32" transform="translate(4 6)" /><rect x="169" y="39" width="101" height="119" rx="12" fill="#eef4ff" /><rect x="183" y="54" width="30" height="27" rx="6" fill="#d7e5ff" /><path d="M190 63h15m-15 8h10m27-9h26m-26 10h18m-62 27h69m-69 13h62m-62 13h42m-42 13h59" stroke="#6c91ef" strokeWidth="4" strokeLinecap="round" /></g>
    <circle cx="271" cy="127" r="22" fill="#71e5cc" stroke="#d0fff5" strokeWidth="2" /><path d="m262 127 6 6 12-13" stroke="#095e58" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /><path d="M101 50v16m-8-8h16m189 18v14m-7-7h14" stroke="#a9f2ea" strokeWidth="2" strokeLinecap="round" /><circle cx="112" cy="133" r="3" fill="#bdd0ff" /><circle cx="283" cy="33" r="4" fill="#9be9e2" />
  </svg>
}
export function Header({ title, description, action }: { title: ReactNode; description?: ReactNode; action?: ReactNode }) {
  return <div className="flex flex-wrap items-end justify-between gap-4"><div className="min-w-0"><h1 className="text-[30px] font-bold leading-tight tracking-[-.85px]">{title}</h1>{description && <p className="mt-2 text-muted">{description}</p>}</div>{action}</div>
}
export function Metric({ label, value, icon, tone, note }: { label: string; value: ReactNode; icon: IconName; tone: string; note: string }) {
  return <article className={`${panel} flex min-w-0 gap-3 p-4 xl:p-5`}><span className={`grid size-11 shrink-0 place-items-center rounded-[10px] ${tone}`}><Icon name={icon} /></span><div className="min-w-0"><p className="font-medium text-muted">{label}</p><div className="mt-1 text-[27px] font-bold leading-tight tracking-[-.7px]">{value}</div><p className="mt-1 text-sm text-muted">{note}</p></div></article>
}
export function Empty({ title, text, action, icon = 'file' }: { title?: string; text: string; action?: ReactNode; icon?: IconName }) {
  return <div className="grid justify-items-center gap-3 p-8 text-center text-muted"><span className="grid size-12 place-items-center rounded-xl bg-[#edf2ff] text-brand"><Icon name={icon} /></span>{title && <p className="text-base font-bold text-ink">{title}</p>}<p className="max-w-sm">{text}</p>{action}</div>
}
export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-[#dde4f0] ${className}`} />
}
export function PageSkeleton() {
  return <div role="status" aria-label="Đang tải nội dung" className="grid gap-6">
    <div className="grid gap-3"><Skeleton className="h-9 w-72 max-w-full" /><Skeleton className="h-4 w-96 max-w-full" /></div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}</div>
    <div className={`${panel} grid gap-3 p-5`}>{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-10" />)}</div>
  </div>
}
export function Chart({ values, labels, mode = 'bar', max, name, tone = 'brand', unit = '' }: { values: number[]; labels: string[]; mode?: 'bar' | 'line'; max?: number; name: string; tone?: 'brand' | 'danger'; unit?: string }) {
  const limit = max ?? Math.max(4, Math.ceil(Math.max(...values, 1) / 4) * 4)
  const peak = Math.max(...values)
  const step = labels.length > 10 ? Math.ceil(labels.length / 6) : 1
  const solid = tone === 'danger' ? 'bg-[#b42329]' : 'bg-brand'; const soft = tone === 'danger' ? 'bg-[#e8a0a4]' : 'bg-[#9eb8ff]'
  return <div role="img" aria-label={`${name}: ${labels.map((l, i) => `${l}: ${values[i]}${unit}`).join(', ')}`} className="flex gap-2">
    <div aria-hidden="true" className="relative h-[156px] w-9 shrink-0 text-right text-xs text-muted">{[4, 3, 2, 1, 0].map((n) => <span key={n} className="absolute right-0 -translate-y-1/2" style={{ top: `${(4 - n) * 25}%` }}>{Math.round((limit * n) / 4)}</span>)}</div>
    <div aria-hidden="true" className="min-w-0 flex-1">
      <div className="relative h-[156px] border-b border-line">
        {[0, 25, 50, 75].map((n) => <div key={n} className="absolute inset-x-0 border-t border-dashed border-line" style={{ top: `${n}%` }} />)}
        {mode === 'bar' ? <div className="absolute inset-0 flex items-end">{values.map((v, i) => <div key={i} className="flex h-full flex-1 flex-col items-center justify-end"><span className="mb-1 text-xs font-semibold text-muted">{v > 0 ? `${v}${unit}` : ''}</span><div title={`${labels[i]}: ${v}${unit}`} className={`w-[58%] max-w-[54px] rounded-t-md ${v > 0 && v === peak ? solid : soft}`} style={{ height: `${(v / limit) * 100}%` }} /></div>)}</div>
          : <svg className="absolute inset-0 size-full overflow-visible" viewBox="0 0 600 156" preserveAspectRatio="none"><defs><linearGradient id="area" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#dbe6ff" /><stop offset="1" stopColor="#f6f9ff" /></linearGradient></defs><polygon points={`0,156 ${values.map((v, i) => `${((i + 0.5) * 600) / values.length},${156 - (v / limit) * 156}`).join(' ')} 600,156`} fill="url(#area)" /><polyline points={values.map((v, i) => `${((i + 0.5) * 600) / values.length},${156 - (v / limit) * 156}`).join(' ')} fill="none" stroke="#1e4fd8" strokeWidth="3" vectorEffect="non-scaling-stroke" /></svg>}
      </div>
      <div className="mt-3 flex text-center text-xs font-medium text-muted">{labels.map((l, i) => <span key={i} className="flex flex-1 justify-center whitespace-nowrap">{i % step === 0 ? l : ''}</span>)}</div>
    </div>
  </div>
}
export function Modal({ title, children, close, frame }: { title: string; children: ReactNode; close: () => void; frame?: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); return () => d?.close() }, [])
  return <dialog ref={ref} data-frame={frame} aria-labelledby="modal-title" onCancel={(e) => { e.preventDefault(); close() }} onClick={(e) => { if (e.target === e.currentTarget) close() }} className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl rounded-2xl bg-white p-0 text-ink shadow-2xl backdrop:bg-[#15233e]/50"><div className="p-5 sm:p-6"><div className="mb-4 flex items-center justify-between gap-3"><h2 id="modal-title" className="text-xl font-bold">{title}</h2><button className={iconButton} onClick={close} aria-label="Đóng hộp thoại"><Icon name="x" /></button></div>{children}</div></dialog>
}
export function Toggle({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return <label className={`flex min-h-11 items-center justify-between gap-4 font-medium ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}><span>{label}</span><input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" /><span className="relative h-6 w-11 shrink-0 rounded-full bg-[#6f7d94] after:absolute after:left-[3px] after:top-[3px] after:size-[18px] after:rounded-full after:bg-white peer-checked:bg-brand peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand" /></label>
}
export function Breadcrumb({ items }: { items: { label: string; onClick?: () => void }[] }) {
  return <nav aria-label="Breadcrumb"><ol className="flex flex-wrap items-center gap-1 text-sm text-muted">{items.map((it, i) => { const last = i === items.length - 1; return <li key={i} className="flex min-w-0 items-center gap-1">{i > 0 && <Icon name="right" size={14} />}{last || !it.onClick ? <span aria-current={last ? 'page' : undefined} className={`truncate ${last ? 'font-semibold text-ink' : ''}`}>{it.label}</span> : <button onClick={it.onClick} className="min-h-8 truncate rounded px-1 hover:text-brand hover:underline">{it.label}</button>}</li> })}</ol></nav>
}
export function Tabs<T extends string>({ items, value, onChange, label }: { items: { id: T; label: string; disabled?: boolean }[]; value: T; onChange: (v: T) => void; label: string }) {
  return <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto border-b border-line">{items.map((t) => <button key={t.id} role="tab" aria-selected={value === t.id} disabled={t.disabled} onClick={() => onChange(t.id)} className={`relative min-h-11 shrink-0 px-4 font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${value === t.id ? 'text-brand after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:bg-brand' : 'text-muted hover:text-ink'}`}>{t.label}</button>)}</div>
}
export function TableWrap({ label, children }: { label: string; children: ReactNode }) {
  return <div role="region" aria-label={label} tabIndex={0} className="overflow-x-auto">{children}</div>
}
