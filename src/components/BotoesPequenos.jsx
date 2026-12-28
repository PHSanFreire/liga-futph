import { Link } from 'react-router-dom'

// Ações em botões pequenos, quatro por linha.
// itens: [{ chave, rotulo, Icone, dica?, para? | aoTocar?, ligado?, desligado?, soComputador? }]; ligado: botão de liga e desliga
export default function BotoesPequenos({ itens, rotulo, className = '' }) {
  const botao = 'flex min-h-9 w-full min-w-0 items-center justify-center gap-1 rounded-lg border px-1 text-[11px] font-semibold whitespace-nowrap disabled:cursor-default'
  const comum = 'border-slate-800 bg-slate-900 text-slate-300 hover:border-emerald-400/50 disabled:opacity-40'
  return (
    <ul aria-label={rotulo} className={`grid grid-cols-4 gap-1.5 ${className}`}>
      {itens.map(({ chave, rotulo: texto, Icone, dica, para, aoTocar, ligado, desligado, soComputador }) => {
        const conteudo = (
          <>
            <Icone aria-hidden="true" className="size-3.5 shrink-0 text-emerald-400" />
            {texto}
          </>
        )
        return (
          <li key={chave} className={`min-w-0 ${soComputador ? 'max-lg:hidden' : ''}`}>
            {para ? (
              <Link to={para} title={dica} aria-label={dica} className={`${botao} ${comum}`}>{conteudo}</Link>
            ) : (
              <button type="button" title={dica} aria-label={dica} aria-pressed={ligado} disabled={desligado} onClick={aoTocar} className={`${botao} ${ligado ? 'border-emerald-400 bg-emerald-950 text-emerald-400' : comum}`}>
                {conteudo}
              </button>
            )}
          </li>
        )
      })}
    </ul>
  )
}
