import { useCallback, useState } from 'react'
import FolhaInferior from '../../components/FolhaInferior.jsx'
import Card from '../../components/ui/Card.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import SectionTitle from '../../components/ui/SectionTitle.jsx'
import Stat from '../../components/ui/Stat.jsx'
import { dataHoraLocal, moeda, qtdRake } from '../../lib/formato.js'
import { supabase } from '../../lib/supabase.js'
import { Secao } from './comum.jsx'
import { DarEurofic, ReforcarReserva } from './entregas.jsx'

const buscar = () => supabase.rpc('admin_carteira')
const A_VISTA = 15
const rotulos = { reforco: 'Reforço da reserva', entrega: 'Eurofic entregue', devolucao: 'Eurofic devolvido', deposito: 'Rake entregue', saque: 'Rake retirado', entrada: 'Rake já convertido', correcao: 'Correção de rake' }

function Movimento({ m }) {
  const eurofic = m.moeda === 'eurofic'
  // Do lado do jogador: o que ele recebeu soma, o que devolveu tira
  const valor = eurofic && m.tipo !== 'reforco' ? -Number(m.valor) : Number(m.valor)
  return (
    <li className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
      <span className="min-w-0">
        <span className="block truncate font-medium">{m.tipo === 'reforco' ? 'Reserva' : (m.apelido ?? 'Conta apagada')}</span>
        <span className="block text-xs break-words text-slate-400">
          {rotulos[m.tipo] ?? m.tipo} · {dataHoraLocal(m.criado_em)}
          {m.motivo && ` · ${m.motivo}`}
        </span>
      </span>
      <b className={`shrink-0 tabular-nums ${valor < 0 ? 'text-red-400' : 'text-success-400'}`}>
        {valor > 0 && '+'}
        {eurofic ? moeda(valor) : `${qtdRake(valor)} rake`}
      </b>
    </li>
  )
}

function Painel({ dados: d, recarregar }) {
  const [aberto, setAberto] = useState(null) // 'dar' | 'reforcar'
  const [tudo, setTudo] = useState(false)
  const fechar = useCallback(() => setAberto(null), [])
  const concluir = () => {
    fechar()
    recarregar()
  }
  const entregue = Number(d.colocado) - Number(d.reserva)
  const jogadores = d.jogadores.filter((j) => !j.admin)
  const soma = (lista) => lista.reduce((s, j) => s + Number(j.rake_entregue), 0)
  const recebidos = d.jogadores.filter((j) => Number(j.rake_entregue) !== 0 || Number(j.eurofic_entregue) !== 0)
  const movimentos = tudo ? d.movimentos : d.movimentos.slice(0, A_VISTA)

  return (
    <>
      <div className="grid gap-3 lg:grid-cols-2">
        <Card className="p-4">
          <Stat rotulo="Reserva de Eurofic" valor={moeda(d.reserva)} destaque />
          <div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800">
            <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Number(d.colocado) ? (Number(d.reserva) / Number(d.colocado)) * 100 : 0}%` }} />
          </div>
          <p className="mt-1.5 text-xs text-slate-400">Entregue até hoje: <b className="text-slate-200">{moeda(entregue)}</b> de {moeda(d.colocado)}</p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => setAberto('dar')} className="min-h-11 flex-1 rounded-lg bg-emerald-500 px-3 text-sm font-semibold text-slate-950">Distribuir</button>
            <button type="button" onClick={() => setAberto('reforcar')} className="min-h-11 rounded-lg border border-slate-700 px-3 text-sm font-semibold">Reforçar</button>
          </div>
        </Card>
        <Card className="p-4">
          <Stat rotulo="Rake passado aos jogadores" valor={qtdRake(soma(jogadores))} />
          <ul className="mt-2 space-y-1 text-xs text-slate-400">
            <li className="flex justify-between gap-3">Para a sua própria conta <b className="text-slate-200 tabular-nums">{qtdRake(soma(d.jogadores.filter((j) => j.admin)))}</b></li>
            <li className="flex justify-between gap-3">Retirado de volta (já descontado) <b className="text-slate-200 tabular-nums">{qtdRake(d.rake_retirado)}</b></li>
            <li className="flex justify-between gap-3">Total entregue <b className="text-slate-200 tabular-nums">{qtdRake(Number(d.rake_entregue) - Number(d.rake_retirado))}</b></li>
          </ul>
          <p className="mt-3 text-xs text-slate-500">Para dar ou retirar rake, toque no jogador em Usuários.</p>
        </Card>
      </div>

      <SectionTitle>Quanto cada um já recebeu</SectionTitle>
      {recebidos.length === 0 ? (
        <EmptyState>Ninguém recebeu nada ainda</EmptyState>
      ) : (
        <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
          {recebidos.map((j) => (
            <li key={j.perfil_id} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
              <span className="min-w-0 truncate font-medium">{j.apelido}{j.admin && <span className="text-xs font-normal text-slate-400"> (você)</span>}</span>
              <span className="shrink-0 text-right tabular-nums">
                <b className="block">{qtdRake(j.rake_entregue)} rake</b>
                <span className="block text-xs text-slate-400">{moeda(j.eurofic_entregue)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}

      <SectionTitle>Histórico</SectionTitle>
      <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
        {movimentos.map((m) => <Movimento key={m.chave} m={m} />)}
      </ul>
      {d.movimentos.length > A_VISTA && (
        <button type="button" onClick={() => setTudo((v) => !v)} aria-expanded={tudo} className="mt-1 min-h-11 w-full text-sm font-semibold text-emerald-400">
          {tudo ? 'Ver menos' : `Ver mais ${d.movimentos.length - A_VISTA}`}
        </button>
      )}
      <p className="mt-2 text-xs text-slate-500">Rake e Eurofic são fictícios e não valem dinheiro.</p>

      {aberto && (
        <FolhaInferior titulo={aberto === 'dar' ? 'Distribuir Eurofic' : 'Reforçar a reserva'} aoFechar={fechar} centro>
          {aberto === 'dar' ? <DarEurofic jogadores={jogadores} reserva={d.reserva} aoConcluir={concluir} /> : <ReforcarReserva reserva={d.reserva} aoConcluir={concluir} />}
        </FolhaInferior>
      )}
    </>
  )
}

// Carteira do admin: reserva de Eurofic para distribuir e controle do que já foi entregue (RPC admin_carteira)
export default function CarteiraAdmin() {
  return <Secao consulta={buscar}>{(dados, recarregar) => <Painel dados={dados} recarregar={recarregar} />}</Secao>
}
