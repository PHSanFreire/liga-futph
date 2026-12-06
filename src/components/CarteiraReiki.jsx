import { useCallback } from 'react'
import { moeda, dataHoraLocal, qtdReiki } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { Cotacao } from './CotacaoReiki.jsx'
import { Carregando, Erro } from './Estado.jsx'
import GraficoLinha from './GraficoLinha.jsx'
import Card from './ui/Card.jsx'
import EmptyState from './ui/EmptyState.jsx'
import SectionTitle from './ui/SectionTitle.jsx'
import Stat from './ui/Stat.jsx'

const estiloTipo = { entrada: 'bg-emerald-950 text-emerald-300', correcao: 'bg-amber-950 text-amber-300' }
const rotuloTipo = { entrada: 'Entrada', correcao: 'Correção' }

// Carteira do usuário em ₵, o equivalente em reiki e a cotação (separada do caixa do clube)
export default function CarteiraReiki() {
  const buscar = useCallback(() => supabase.rpc('reiki_minha_carteira'), [])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar, { manter: true })

  if (carregando) return <Carregando />
  if (!dados) return <Erro erro={erro} aoTentar={recarregar} />

  const historico = [...(dados.historico ?? [])].sort((a, b) => String(a.dia).localeCompare(String(b.dia))).slice(-30)
  const movimentos = dados.movimentos ?? []

  return (
    <>
      <SectionTitle className="mb-2">Minha carteira · Reiki</SectionTitle>
      <Card className="p-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Stat rotulo="Saldo da carteira" valor={moeda(dados.saldo_cr)} destaque />
            <p className="text-xs text-slate-400">≈ {qtdReiki(dados.equivalente_reiki)} reiki</p>
          </div>
          <div>
            <p className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">Cotação (₵ / reiki)</p>
            <Cotacao valor={dados.cotacao} pct={dados.variacao_dia_pct} />
          </div>
        </div>
        {historico.length > 1 && (
          <div className="mt-3 border-t border-slate-800 pt-3">
            <p className="mb-1 text-[11px] tracking-wider text-slate-400 uppercase">Cotação · 30 dias</p>
            <GraficoLinha pontos={historico} descricao="Cotação do reiki nos últimos 30 dias" />
          </div>
        )}
        <p className="mt-3 text-xs text-slate-500">Reiki entra convertido em ₵ pela cotação do dia. O saldo da carteira continua em ₵.</p>
      </Card>

      <SectionTitle>Movimentos de reiki</SectionTitle>
      {movimentos.length === 0 ? (
        <EmptyState>Sem movimentos de reiki</EmptyState>
      ) : (
        <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
          {movimentos.map((m, i) => (
            <li key={`${m.criado_em}-${i}`} className="flex items-start justify-between gap-3 p-3">
              <div className="min-w-0">
                <p className="text-sm font-medium">
                  <span className={`mr-2 rounded px-1.5 py-0.5 text-xs font-semibold ${estiloTipo[m.tipo] ?? 'bg-slate-800 text-slate-300'}`}>{rotuloTipo[m.tipo] ?? m.tipo}</span>
                  {qtdReiki(m.reiki)} reiki
                </p>
                <p className="text-xs text-slate-500">
                  {dataHoraLocal(m.criado_em)} · cotação {moeda(m.cotacao)}
                </p>
                {m.motivo && <p className="text-xs break-words text-slate-400">{m.motivo}</p>}
              </div>
              <p className={`shrink-0 text-sm font-semibold tabular-nums ${m.tipo === 'correcao' ? 'text-red-400' : 'text-emerald-400'}`}>
                {m.tipo === 'correcao' ? '−' : '+'}
                {moeda(m.valor_cr)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
