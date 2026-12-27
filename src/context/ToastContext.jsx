import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Check, Info, X, XCircle } from 'lucide-react'
import { ToastContext } from './toastContext.js'

const TOAST_DURATION = 3500

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const nextId = useRef(0)
  const timers = useRef(new Map())

  const dismiss = useCallback((id) => {
    const timer = timers.current.get(id)
    if (timer) clearTimeout(timer)
    timers.current.delete(id)
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const showToast = useCallback((variant, message) => {
    const id = nextId.current + 1
    nextId.current = id
    setToasts((current) => [...current, { id, variant, message }])
    timers.current.set(id, setTimeout(() => dismiss(id), TOAST_DURATION))
  }, [dismiss])

  const success = useCallback((message) => showToast('success', message), [showToast])
  const error = useCallback((message) => showToast('error', message), [showToast])
  const info = useCallback((message) => showToast('info', message), [showToast])

  useEffect(() => () => {
    timers.current.forEach((timer) => clearTimeout(timer))
    timers.current.clear()
  }, [])

  const value = useMemo(() => ({ success, error, info }), [success, error, info])
  const icons = { success: Check, error: XCircle, info: Info }

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div aria-live="polite" className="toast-region" role="status">
        {toasts.map((toast) => {
          const Icon = icons[toast.variant]
          return (
            <div className={`toast toast-${toast.variant}`} key={toast.id}>
              <Icon aria-hidden="true" size={17} />
              <p>{toast.message}</p>
              <button aria-label="Dismiss notification" onClick={() => dismiss(toast.id)} type="button"><X size={15} /></button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}
