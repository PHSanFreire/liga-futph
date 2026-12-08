import { useCallback, useEffect, useState } from 'react'
import { ToastContext } from './toast.js'

export function ToastProvider({ children }) {
  const [aviso, setAviso] = useState(null)

  const avisar = useCallback((mensagem, tipo = 'sucesso') => {
    setAviso({ mensagem, tipo, id: Date.now() })
  }, [])

  useEffect(() => {
    if (!aviso) return undefined
    const timer = setTimeout(() => setAviso(null), aviso.tipo === 'erro' ? 6000 : 3000)
    return () => clearTimeout(timer)
  }, [aviso])

  return (
    <ToastContext.Provider value={avisar}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-3 z-50 flex justify-center px-4">
        {aviso && (
          <button
            type="button"
            onClick={() => setAviso(null)}
            className={`pointer-events-auto max-w-md rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
              aviso.tipo === 'erro'
                ? 'border-red-800 bg-red-950 text-red-200'
                : 'border-success-800 bg-success-950 text-success-200'
            }`}
          >
            {aviso.mensagem}
          </button>
        )}
      </div>
    </ToastContext.Provider>
  )
}
