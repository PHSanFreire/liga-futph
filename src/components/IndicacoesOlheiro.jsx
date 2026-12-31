import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { usePendencias } from '../contexts/pendencias.js'
import { useAcao } from '../hooks/useAcao.js'
import { confirmar } from '../lib/confirmar.js'
import { data } from '../lib/formato.js'
import Bandeira, { BandeiraJogador } from './Bandeira.jsx'
import PosBadge from './PosBadge.jsx'

// Meu Clube: garotos que os olheiros acharam e o dono decide se chama (alertas_do_clube().indicacoes; RPC responder_indicacao)
export default function IndicacoesOlheiro({ aoConcluir }) {
  const { alertas } = usePendencias()
  const { ocupado, executar } = useAcao()
  const lista = alertas?.indicacoes ?? []
  const cota = alertas?.indicacao_cota ?? { usadas: 0, total: 0 }
  const tem = lista.length > 0
  // Os avisos chegam depois da tela: quem veio pelo link #indicacoes só pode ser levado até aqui agora
  const { hash, key: visita } = useLocation()
  useEffect(() => {
    if (!tem || hash !== '#indicacoes') return
    const t = setTimeout(() => document.getElementById('indicacoes')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 800)
    return () => clearTimeout(t)
  }, [tem, hash, visita])
  if (!tem) return null
  const restam = Math.max(0, cota.total - cota.usadas)

  async function responder(j, aceitar) {
    if (!aceitar && !(await confirmar(`Dispensar ${j.nome}? Ele segue para a base de outro clube. Não gasta vaga.`))) return
    executar('responder_indicacao', { p_id: j.id, p_aceitar: aceitar }, (r) => (aceitar ? `${j.nome} chegou à sua base!` : r.clube ? `${j.nome} foi para a base do ${r.clube}.` : `${j.nome} seguiu outro caminho.`), aoConcluir)
  }

  return (
    <section id="indicacoes" className="mt-3 scroll-mt-24 rounded-xl border border-emerald-400/40 bg-slate-900">
      <div className="p-3 pb-0">
        <h2 className="text-sm font-semibold">{lista.length === 1 ? 'Seu olheiro indica um garoto' : 'Seus olheiros indicam garotos'}</h2>
        <p className="text-xs text-slate-400">{restam === 1 ? 'Resta 1 vaga' : `Restam ${restam} vagas`} de {cota.total} nesta temporada. Dispensar não gasta vaga.</p>
      </div>
      <ul className="divide-y divide-slate-800">
        {lista.map((j) => (
          <li key={j.id} className="space-y-2 p-3 text-sm">
            <p className="flex items-center gap-1.5 font-medium">
              <BandeiraJogador id={j.jogador_id} />
              <span className="truncate">{j.nome}</span>
              <PosBadge pos={j.posicao} />
              <b>{j.nota}</b>
              <span className="shrink-0 text-xs font-normal text-slate-400">{j.idade} anos</span>
            </p>
            <p className="text-xs text-slate-400">
              <span className="inline-flex items-center gap-1"><Bandeira codigo={j.olheiro_cod} />{j.olheiro}</span> acha que ele pode chegar a <b className="whitespace-nowrap text-slate-200">{j.min} a {j.max}</b>. É um palpite, e ele pode errar. Responda até {data(j.ate)}.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" disabled={ocupado || restam === 0} onClick={() => responder(j, true)} className="min-h-11 rounded-lg bg-emerald-500 text-sm font-semibold text-slate-950 disabled:opacity-50">
                Chamar para a base
              </button>
              <button type="button" disabled={ocupado} onClick={() => responder(j, false)} className="min-h-11 rounded-lg border border-slate-700 text-sm font-medium disabled:opacity-50">
                Dispensar
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
