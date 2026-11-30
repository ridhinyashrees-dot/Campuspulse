import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { Bell, CircleCheck, Info, TriangleAlert, X } from 'lucide-react'

const ToastContext = createContext(null)
export const useToast = () => useContext(ToastContext)

const STYLES = {
  success: { Icon: CircleCheck, color: 'text-emerald-600' },
  error: { Icon: TriangleAlert, color: 'text-rose-600' },
  live: { Icon: Bell, color: 'text-indigo-600' },
  info: { Icon: Info, color: 'text-slate-600' },
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const nextId = useRef(0)
  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), [])

  const push = useCallback((type, title, message = '') => {
    const id = ++nextId.current
    setToasts((list) => [...list.slice(-3), { id, type, title, message }])
    setTimeout(() => dismiss(id), 6000)
  }, [dismiss])

  const value = useMemo(() => ({
    success: (title, message) => push('success', title, message),
    error: (title, message) => push('error', title, message),
    info: (title, message) => push('info', title, message),
    live: (title, message) => push('live', title, message),
  }), [push])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div aria-live="polite" className="fixed right-4 bottom-4 left-4 z-50 flex flex-col gap-3 sm:left-auto sm:w-96">
        {toasts.map((toast) => {
          const { Icon, color } = STYLES[toast.type]
          return (
            <div key={toast.id} className="card animate-in flex items-start gap-3 p-4 shadow-lg">
              <Icon className={`mt-0.5 size-5 shrink-0 ${color}`} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{toast.title}</p>
                {toast.message && <p className="mt-0.5 text-sm text-slate-600">{toast.message}</p>}
              </div>
              <button type="button" onClick={() => dismiss(toast.id)} aria-label="Dismiss notification" className="text-slate-400 hover:text-slate-700">
                <X className="size-4" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}
