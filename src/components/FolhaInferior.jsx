import { useEffect } from 'react'

// Janela sobre a tela: no celular sobe de baixo; no computador fica no centro.
// centro: centralizada também no celular. larga: mais espaço, para conteúdo em duas colunas.
export default function FolhaInferior({ titulo, icone, aoFechar, centro = false, larga = false, children }) {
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
    <div className={`fixed inset-0 z-40 flex justify-center sm:items-center sm:p-6 ${centro ? 'items-center p-3' : 'items-end'}`}>
      <button type="button" aria-label="Fechar" onClick={aoFechar} className="absolute inset-0 bg-black/70" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        className={`relative max-h-[88dvh] w-full overflow-y-auto overscroll-contain border-slate-700 bg-slate-950 sm:rounded-2xl sm:border ${larga ? 'max-w-3xl' : 'max-w-lg'} ${centro ? 'rounded-2xl border' : 'rounded-t-2xl border-t'}`}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-800 bg-slate-950 px-4 py-3">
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
