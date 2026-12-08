import { useEffect } from 'react'

// Modal em formato de "bottom sheet"
export default function FolhaInferior({ titulo, icone, aoFechar, children }) {
  useEffect(() => {
    const aoTeclar = (e) => e.key === 'Escape' && aoFechar()
    document.addEventListener('keydown', aoTeclar)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', aoTeclar)
      document.body.style.overflow = ''
    }
  }, [aoFechar])

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center">
      <button type="button" aria-label="Fechar" onClick={aoFechar} className="absolute inset-0 bg-black/70" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        className="relative max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl border-t border-slate-700 bg-slate-950"
      >
        <div className="sticky top-0 flex items-center justify-between gap-3 border-b border-slate-800 bg-slate-950 px-4 py-3">
          <h2 className="truncate text-lg font-semibold">
            {icone}
            {titulo}
          </h2>
          <button type="button" onClick={aoFechar} className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm">
            Fechar
          </button>
        </div>
        <div className="space-y-4 p-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">{children}</div>
      </div>
    </div>
  )
}
