import { Check, ChevronDown } from 'lucide-react'
import { useCallback, useState } from 'react'
import { escreverPosicoes, lerPosicoes, nomeDaPosicao, ORDEM_POSICOES, posicoesDoSetor } from '../lib/posicao.js'
import FolhaInferior from './FolhaInferior.jsx'
import PosBadge from './PosBadge.jsx'

const ATALHOS = [['defesa', 'Defesa'], ['meio', 'Meio'], ['ataque', 'Ataque']]
const opcao = (ativa) => `min-h-11 rounded-lg border px-2 text-sm font-semibold ${ativa ? 'border-emerald-400 bg-emerald-500/15 text-emerald-400' : 'border-slate-700 text-slate-300'}`

function Escolha({ valor, aoAplicar, aoFechar }) {
  const inicial = lerPosicoes(valor)
  const [lista, setLista] = useState(inicial.lista)
  const [todas, setTodas] = useState(inicial.todas)
  const marcar = (p) => setLista((atual) => (atual.includes(p) ? atual.filter((x) => x !== p) : ORDEM_POSICOES.filter((x) => x === p || atual.includes(x))))
  const marcarSetor = (setor) => {
    const doSetor = posicoesDoSetor(setor)
    setLista(ORDEM_POSICOES.filter((p) => doSetor.includes(p)))
    setTodas(false)
  }
  return (
    <FolhaInferior titulo="Posições" aoFechar={aoFechar}>
      <div className="grid grid-cols-3 gap-2">
        {ATALHOS.map(([setor, nome]) => (
          <button key={setor} type="button" onClick={() => marcarSetor(setor)} className={opcao(false)}>{nome}</button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {ORDEM_POSICOES.map((p) => {
          const marcada = lista.includes(p)
          return (
            <label key={p} className={`flex min-h-12 min-w-0 cursor-pointer items-center gap-1.5 rounded-lg border px-2 text-sm has-focus-visible:outline-2 has-focus-visible:outline-emerald-400 ${marcada ? 'border-emerald-400 bg-emerald-500/15' : 'border-slate-700'}`}>
              <input type="checkbox" checked={marcada} onChange={() => marcar(p)} className="sr-only" />
              <span aria-hidden="true" className={`flex size-5 shrink-0 items-center justify-center rounded border ${marcada ? 'border-emerald-500 bg-emerald-500 text-slate-950' : 'border-slate-500'}`}>
                {marcada && <Check className="size-4" strokeWidth={3} />}
              </span>
              <PosBadge pos={p} />
              <span className="min-w-0 text-[11px] leading-tight">{nomeDaPosicao(p)}</span>
            </label>
          )
        })}
      </div>
      {lista.length > 1 && (
        <div>
          <p className="mb-2 text-sm text-slate-300">O jogador precisa fazer:</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" aria-pressed={todas} onClick={() => setTodas(true)} className={opcao(todas)}>{lista.length === 2 ? 'As duas' : 'Todas elas'}</button>
            <button type="button" aria-pressed={!todas} onClick={() => setTodas(false)} className={opcao(!todas)}>Qualquer uma</button>
          </div>
        </div>
      )}
      <p className="text-xs text-slate-400">Conta a posição principal e as outras que ele também faz.</p>
      <div className="sticky bottom-0 grid grid-cols-2 gap-2 bg-slate-950 py-2">
        <button type="button" onClick={() => aoAplicar('')} className="min-h-11 rounded-lg border border-slate-700 text-sm font-medium">Limpar</button>
        <button type="button" onClick={() => aoAplicar(escreverPosicoes(lista, todas))} className="min-h-11 rounded-lg bg-emerald-500 text-sm font-semibold text-slate-950">Ver jogadores</button>
      </div>
    </FolhaInferior>
  )
}

// Filtro de posição com várias marcações. valor: texto de lib/posicao.js ("RB,CB" = faz todas; "RB|CB" = qualquer uma).
// Só avisa a tela ao tocar em Ver jogadores ou Limpar: marcar não faz consulta.
export default function FiltroPosicoes({ valor, aoMudar, className = '' }) {
  const [aberto, setAberto] = useState(false)
  const fechar = useCallback(() => setAberto(false), [])
  const { lista, todas } = lerPosicoes(valor)
  const resumo = lista.length > 3 ? `${lista.length} posições` : lista.join(todas ? ' + ' : ' ou ')
  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        aria-haspopup="dialog"
        aria-label={lista.length ? `Posição: ${resumo}` : 'Posição'}
        className={`flex min-w-0 items-center justify-between gap-2 rounded-lg border bg-slate-900 px-3 py-2.5 text-left text-base ${lista.length ? 'border-emerald-400' : 'border-slate-700'} ${className}`}
      >
        <span className="truncate">{resumo || 'Posição'}</span>
        <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-slate-400" />
      </button>
      {aberto && (
        <Escolha
          valor={valor}
          aoFechar={fechar}
          aoAplicar={(novo) => {
            fechar()
            if (novo !== valor) aoMudar(novo)
          }}
        />
      )}
    </>
  )
}
