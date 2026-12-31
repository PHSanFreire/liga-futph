import { useCallback } from 'react'
import { numeroOdd, textoPalpite } from '../lib/apostas.js'
import { data, qtdRake } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import Stat from './ui/Stat.jsx'

const situacoes = {
  aberta: ['Em jogo', 'bg-sky-950 text-sky-300'],
  ganha: ['Ganhou', 'bg-success-950 text-success-300'],
  perdida: ['Perdeu', 'bg-red-950 text-red-300'],
  devolvida: ['Devolvida', 'bg-slate-800 text-slate-300'],
}
const marcas = { certo: ['✓', 'Acertou', 'text-success-400'], errado: ['✗', 'Errou', 'text-red-400'], anulado: ['–', 'Anulado', 'text-slate-500'] }

// Jogos > Minhas apostas. regras: resposta de minhas_apostas
export function MinhasApostas({ regras, nomes }) {
  const { apostas } = regras
  return (
    <>
      <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-800 bg-slate-900 p-3">
        <Stat rotulo="Seu rake" valor={qtdRake(regras.saldo)} destaque />
        <Stat rotulo="Apostado em 7 dias" valor={`${qtdRake(regras.usado)} de ${qtdRake(regras.semana)}`} />
      </div>
      {apostas.length === 0 ? (
        <div className="mt-3"><Vazio>Você ainda não apostou. Toque numa odd na aba Jogos.</Vazio></div>
      ) : (
        <ul className="mt-3 space-y-2 lg:grid lg:grid-cols-2 lg:items-start lg:gap-3 lg:space-y-0">
          {apostas.map((a) => {
            const [rotulo, cor] = situacoes[a.status]
            return (
              <li key={a.id} className="rounded-xl border border-slate-800 bg-slate-900 p-3">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-semibold">{a.titulo ? 'Campeão' : a.jogos.length === 1 ? 'Simples' : `Múltipla de ${a.jogos.length}`} · odd {numeroOdd(a.odd)}</span>
                  <span className={`rounded px-2 py-0.5 text-xs font-semibold ${cor}`}>{rotulo}</span>
                </div>
                <ul className="mt-2 space-y-1.5">
                  {a.titulo && (
                    <li className="flex items-start gap-2 text-sm">
                      <div className="min-w-0 flex-1">
                        <p>{nomes.get(a.titulo.clube_id)?.nome ?? '—'} campeão</p>
                        <p className="text-xs text-slate-400">{a.titulo.nome}</p>
                      </div>
                      {marcas[a.titulo.resultado] && <b className={marcas[a.titulo.resultado][2]}><span aria-hidden="true">{marcas[a.titulo.resultado][0]}</span><span className="sr-only">{marcas[a.titulo.resultado][1]}</span></b>}
                    </li>
                  )}
                  {a.jogos.map((j) => {
                    const marca = marcas[j.resultado]
                    return (
                      <li key={j.partida_id} className="flex items-start gap-2 text-sm">
                        <div className="min-w-0 flex-1">
                          <p>{textoPalpite(j, j.palpite, nomes)} <span className="text-slate-500">({numeroOdd(j.odd)})</span></p>
                          <p className="text-xs text-slate-400">
                            {nomes.get(j.mandante_id)?.nome} {j.resultado ? `${j.gm ?? ''} x ${j.gv ?? ''}` : 'x'} {nomes.get(j.visitante_id)?.nome}
                            {!j.resultado && j.data_jogo && ` · ${data(j.data_jogo)}`}
                          </p>
                        </div>
                        {marca && <b className={marca[2]}><span aria-hidden="true">{marca[0]}</span><span className="sr-only">{marca[1]}</span></b>}
                      </li>
                    )
                  })}
                </ul>
                <p className="mt-2 border-t border-slate-800 pt-2 text-sm text-slate-300">
                  Apostou {qtdRake(a.valor)} rake · {a.status === 'aberta' ? <>pode receber <b>{qtdRake(a.premio)}</b></> : a.status === 'perdida' ? 'não recebeu nada' : <>recebeu <b className="text-success-400">{qtdRake(a.pago)}</b></>}
                </p>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}

export function RankingApostas() {
  const buscar = useCallback(() => supabase.rpc('ranking_apostas'), [])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar)
  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />
  if (dados.length === 0) return <Vazio>Ninguém tem aposta encerrada nesta temporada.</Vazio>
  return (
    <>
      <ol className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
        {dados.map((l, i) => (
          <li key={l.apelido} className={`flex items-center gap-3 p-3 text-sm ${l.eu ? 'bg-sky-950/60' : ''}`}>
            <b className="w-6 shrink-0 text-center tabular-nums">{i + 1}</b>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{l.apelido}</p>
              <p className="text-xs text-slate-400">Acertou {l.acertos} de {l.apostas} · maior prêmio {qtdRake(l.maior)}</p>
            </div>
            <b className={`shrink-0 tabular-nums ${l.lucro >= 0 ? 'text-success-400' : 'text-red-400'}`}>{l.lucro > 0 ? '+' : ''}{qtdRake(l.lucro)} rake</b>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-xs text-slate-500">Lucro na temporada, só apostas encerradas.</p>
    </>
  )
}
