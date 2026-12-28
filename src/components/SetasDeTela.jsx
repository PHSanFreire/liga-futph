import { useLayoutEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { itensDeNavegacao, telasComRoda } from '../lib/navegacao.js'

let quantas = 0

// Enquanto estiver na tela, esconde a barra de baixo do celular (data-roda no <html>, regra em index.css).
// Use também no "carregando" das telas com roda, para a barra não piscar
export function SemBarra() {
  useLayoutEffect(() => {
    quantas += 1
    document.documentElement.dataset.roda = ''
    return () => {
      quantas -= 1
      if (quantas === 0) delete document.documentElement.dataset.roda
    }
  }, [])
  return null
}

const telas = telasComRoda.map((para) => itensDeNavegacao.find((i) => i.para === para))

// Setas nos cantos de baixo da roda: trocam entre Início, Meu Clube, Competições e Mercado, em círculo. Só no celular
export default function SetasDeTela() {
  const { pathname } = useLocation()
  const atual = Math.max(telas.findIndex((t) => t.para === pathname), 0)
  return (
    <>
      <SemBarra />
      {[-1, 1].map((lado) => {
        const tela = telas[(atual + lado + telas.length) % telas.length]
        return (
          <Link
            key={lado}
            to={tela.para}
            aria-label={`Ir para ${tela.rotulo}`}
            className={`group absolute bottom-0 z-[1] flex min-h-14 min-w-12 flex-col justify-end gap-0.5 lg:hidden ${lado < 0 ? '-left-2 items-start' : '-right-2 items-end'}`}
          >
            <span className="flex size-10 items-center justify-center rounded-full border border-emerald-400/50 bg-slate-900 text-emerald-400 shadow group-active:bg-slate-700">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5">
                <path d={lado < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="font-display text-xs leading-none font-bold whitespace-nowrap text-slate-300">{tela.rotulo}</span>
          </Link>
        )
      })}
    </>
  )
}
