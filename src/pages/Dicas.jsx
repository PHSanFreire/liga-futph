import { ChevronDown } from 'lucide-react'
import { Link } from 'react-router-dom'
import SectionTitle from '../components/ui/SectionTitle.jsx'
import { DICAS } from '../lib/dicas.js'

// Dicas de jogo, iguais para todos os usuários (com ou sem clube)
export default function Dicas() {
  return (
    <section>
      <h2 className="text-xl font-semibold">Dicas</h2>
      <p className="mt-1 text-sm text-slate-400">Como jogar bem: o que cada escolha muda no seu time. Toque em um assunto para ler.</p>
      {DICAS.map(({ titulo, itens }) => (
        <div key={titulo}>
          <SectionTitle>{titulo}</SectionTitle>
          <ul className="space-y-2 lg:grid lg:grid-cols-2 lg:items-start lg:gap-3 lg:space-y-0">
            {itens.map(([nome, texto, para, ir]) => (
              <li key={nome} className="rounded-xl border border-slate-800 bg-slate-900">
                <details className="group">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-3 text-sm font-semibold [&::-webkit-details-marker]:hidden">
                    {nome}
                    <ChevronDown aria-hidden="true" className="size-5 shrink-0 text-slate-500 transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="px-3 pb-3 text-sm text-slate-300">
                    <p>{texto}</p>
                    {para && (
                      <Link to={para} className="mt-2 inline-flex min-h-11 items-center font-semibold text-emerald-400 underline underline-offset-2">
                        {ir}
                      </Link>
                    )}
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}
