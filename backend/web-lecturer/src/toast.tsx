import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { Icon, iconButton, panel } from './ui'

type Kind = 'success' | 'error' | 'info'
type Toast = { id: number; text: string; kind: Kind }
const Ctx = createContext<(text: string, kind?: Kind) => void>(() => {})

/** Thông báo nổi góc phải dưới (theo thiết kế Make), tự ẩn sau vài giây. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([])
  const notify = useCallback((text: string, kind: Kind = 'success') => {
    setItems((xs) => [...xs.slice(-2), { id: Date.now() + Math.random(), text, kind }])
  }, [])
  const remove = useCallback((id: number) => setItems((xs) => xs.filter((x) => x.id !== id)), [])
  return <Ctx.Provider value={notify}>
    {children}
    <div className="fixed bottom-5 right-4 z-[60] grid max-w-[calc(100%-2rem)] gap-2 sm:right-6" aria-live="polite">
      {items.map((t) => <ToastItem key={t.id} toast={t} onClose={remove} />)}
    </div>
  </Ctx.Provider>
}

function ToastItem({ toast, onClose }: { toast: Toast; onClose: (id: number) => void }) {
  useEffect(() => { const id = window.setTimeout(() => onClose(toast.id), toast.kind === 'error' ? 7000 : 4000); return () => window.clearTimeout(id) }, [toast, onClose])
  const close = () => onClose(toast.id)
  const icon = toast.kind === 'error' ? <span className="text-[#b42329]"><Icon name="alert" /></span> : toast.kind === 'info' ? <span className="text-brand"><Icon name="info" /></span> : <span className="text-emerald-700"><Icon name="checkCircle" /></span>
  return <div role={toast.kind === 'error' ? 'alert' : 'status'} className={`${panel} flex items-center gap-3 py-1.5 pl-4 pr-1 font-semibold shadow-lg ${toast.kind === 'error' ? 'border-[#e7b3b6]' : ''}`}>{icon}<span className="max-w-md">{toast.text}</span><button onClick={close} aria-label="Đóng thông báo" className={iconButton}><Icon name="x" size={17} /></button></div>
}

export const useToast = () => useContext(Ctx)
