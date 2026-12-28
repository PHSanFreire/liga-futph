import { useState } from 'react'
import Atributos from './Atributos.jsx'
import { BandeiraJogador } from './Bandeira.jsx'
import BotaoNegociar from './BotaoNegociar.jsx'
import Energia from './Energia.jsx'
import OndeRende from './OndeRende.jsx'
import NotaBadge from './ui/NotaBadge.jsx'
import PosBadge from './PosBadge.jsx'
import ScoutJogador from './ScoutJogador.jsx'
import Idade from './Idade.jsx'

// detalhes: lista de [rótulo, valor] abaixo do nome
// aoAbrir: se informado, o toque abre a ficha em vez de expandir os atributos
// etiqueta: texto de destaque; rodape: conteúdo sempre visível no fim do cartão
// numero: camisa (gerada por convenção), mostrada antes do nome
// negociar: mostra o botão Negociar ao abrir o cartão (jogador de outro clube, fora da base)
// energia: 0 a 100, mostrada como barrinha ao lado da idade
// situacao: linha extra sob os detalhes; fora: destaca o cartão de quem não pode jogar
export default function JogadorCard({ jogador, detalhes = [], etiqueta, rodape, aoAbrir, situacao, fora = false, numero, energia, negociar = false }) {
  const [aberto, setAberto] = useState(false)

  return (
    <li className={`overflow-hidden rounded-xl border bg-slate-900 transition-[border-color,box-shadow] duration-200 ${fora ? 'border-red-800' : 'border-slate-800 hover:border-emerald-400/50 hover:shadow-glow-suave'}`}>
      <button
        type="button"
        onClick={aoAbrir ?? (() => setAberto((a) => !a))}
        aria-expanded={aoAbrir ? undefined : aberto}
        className="flex w-full items-center gap-3 p-3 text-left"
      >
        <NotaBadge nota={jogador.nota} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">
            {numero != null && <span className="mr-1.5 text-xs font-bold text-slate-500 tabular-nums">#{numero}</span>}
            <BandeiraJogador id={jogador.jogador_id ?? jogador.id} className="mr-1.5" />
            {jogador.nome}
          </span>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-400">
            <PosBadge pos={jogador.posicao} />
            {jogador.posicoes?.length > 0 && <span className="font-semibold">também {jogador.posicoes.join(', ')}</span>}
            <Idade idade={jogador.idade} posicao={jogador.posicao} />
            <Energia valor={energia} />
            {detalhes.map(([rotulo, valor]) => (
              <span key={rotulo || valor}>
                {rotulo ? `${rotulo}: ${valor}` : valor}
              </span>
            ))}
          </span>
          {situacao && <span className="mt-1 block">{situacao}</span>}
          {etiqueta && (
            <span className="mt-1 inline-block rounded bg-sky-950 px-2 py-0.5 text-xs font-medium text-sky-300">{etiqueta}</span>
          )}
        </span>
        <span aria-hidden="true" className="text-slate-500">{aoAbrir ? '›' : aberto ? '▲' : '▼'}</span>
      </button>

      {aberto && (
        <div className="space-y-4 border-t border-slate-800 p-3">
          {negociar && <BotaoNegociar jogadorId={jogador.id} nome={jogador.nome} clubeId={jogador.clube_id} className="w-full" />}
          <ScoutJogador jogadorId={jogador.jogador_id ?? jogador.id} />
          {jogador.perdas && <OndeRende jogador={jogador} />}
          <Atributos jogador={jogador} />
        </div>
      )}
      {rodape && <div className="border-t border-slate-800 p-3">{rodape}</div>}
    </li>
  )
}
