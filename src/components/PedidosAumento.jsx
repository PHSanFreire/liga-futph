import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { usePendencias } from '../contexts/pendencias.js'
import { useAcao } from '../hooks/useAcao.js'
import { confirmar } from '../lib/confirmar.js'
import { data, moeda } from '../lib/formato.js'
import { BandeiraJogador } from './Bandeira.jsx'
import PosBadge from './PosBadge.jsx'

// Meu Clube: jogador que recebeu proposta séria de dois clubes ou mais e quer ganhar mais (alertas_do_clube().aumentos)
export default function PedidosAumento({ aoConcluir }) {
  const { alertas } = usePendencias()
  const { ocupado, executar } = useAcao()
  const lista = alertas?.aumentos ?? []
  const tem = lista.length > 0
  // Os avisos chegam depois da tela: quem veio pelo link #aumentos só pode ser levado até aqui agora
  const { hash, key: visita } = useLocation()
  useEffect(() => {
    if (!tem || hash !== '#aumentos') return
    // o elenco, acima, ainda cresce logo depois de abrir
    const t = setTimeout(() => document.getElementById('aumentos')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 800)
    return () => clearTimeout(t)
  }, [tem, hash, visita])
  if (!tem) return null

  async function responder(j, aceitar) {
    const subiu = Number(j.multa_nova) > Number(j.multa)
    const pergunta = aceitar
      ? `Pagar ${moeda(j.pede)} por mês a ${j.nome}? Hoje ele ganha ${moeda(j.atual)}.${subiu ? ` A multa dele sobe para ${moeda(j.multa_nova)}.` : ''}`
      : `Negar o aumento a ${j.nome}? Ele fica um pouco chateado.`
    if (!(await confirmar(pergunta, { perigo: !aceitar }))) return
    executar('responder_aumento', { p_jogador: j.id, p_aceitar: aceitar }, aceitar ? `${j.nome} ficou contente com o aumento.` : `Você negou o aumento de ${j.nome}.`, aoConcluir)
  }

  return (
    <section id="aumentos" className="mt-3 scroll-mt-24 rounded-xl border border-amber-400/40 bg-slate-900">
      <h2 className="p-3 pb-0 text-sm font-semibold">{lista.length === 1 ? 'Um jogador quer aumento' : `${lista.length} jogadores querem aumento`}</h2>
      <ul className="divide-y divide-slate-800">
        {lista.map((j) => (
          <li key={j.id} className="space-y-2 p-3 text-sm">
            <p className="flex items-center gap-1.5 font-medium">
              <BandeiraJogador id={j.id} />
              <span className="truncate">{j.nome}</span>
              <PosBadge pos={j.posicao} />
              <b>{j.nota}</b>
            </p>
            <p className="text-xs text-slate-400">
              {j.clubes} clubes foram atrás dele. Pede <b className="whitespace-nowrap text-slate-200">{moeda(j.pede)}/mês</b>; hoje ganha <span className="whitespace-nowrap">{moeda(j.atual)}</span>. Sem resposta até {data(j.ate)}, conta como não.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" disabled={ocupado} onClick={() => responder(j, true)} className="min-h-11 rounded-lg bg-emerald-500 text-sm font-semibold text-slate-950 disabled:opacity-50">
                Dar aumento
              </button>
              <button type="button" disabled={ocupado} onClick={() => responder(j, false)} className="min-h-11 rounded-lg border border-slate-700 text-sm font-medium disabled:opacity-50">
                Negar
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
