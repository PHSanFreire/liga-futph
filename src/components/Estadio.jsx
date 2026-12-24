import { useCallback, useState } from 'react'
import { useAcao } from '../hooks/useAcao.js'
import { confirmar } from '../lib/confirmar.js'
import { exigir } from '../lib/dados.js'
import { data, moeda } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import SectionTitle from './ui/SectionTitle.jsx'

const PRECOS = [60, 80, 100, 120, 140, 160]
const OBRAS = [1000, 2500, 5000, 10000]
const inteiro = (n) => Number(n).toLocaleString('pt-BR')
const opcao = (ativa) => `min-h-11 rounded-lg border text-xs font-semibold disabled:opacity-40 ${ativa ? 'border-emerald-400 bg-emerald-950 text-emerald-400' : 'border-slate-800 text-slate-200 hover:border-emerald-400/50'}`

// Estádio do meu clube: preço do ingresso, público e ampliação. RPC estadio_clube (nula com o motor desligado)
export default function Estadio({ porId, aoMudar }) {
  const { ocupado, executar } = useAcao()
  const [lugares, setLugares] = useState(null)
  const buscar = useCallback(async () => ({ data: exigir(await supabase.rpc('estadio_clube')) }), [])
  const { dados: d, erro, recarregar } = useConsulta(buscar, { manter: true })

  if (erro) return <p className="mt-4 rounded-xl border border-amber-800 bg-amber-950/50 p-3 text-xs text-amber-300">Não foi possível carregar o estádio.</p>
  if (!d) return null

  const previsao = d.proximo?.previsao?.[d.preco_pct]
  const ingresso = (pct) => moeda(Math.round((d.ingresso * pct) / 10) / 10)
  const custo = lugares ? Math.round((lugares * d.custo_lugar) / 1000) * 1000 : 0

  async function ampliar() {
    if (!(await confirmar(`Ampliar o estádio em ${inteiro(lugares)} lugares por ${moeda(custo)}? Fica pronto em ${d.dias} dias da liga e não dá para desfazer.`))) return
    executar('ampliar_estadio', { p_lugares: lugares }, 'Obra começou!', () => {
      setLugares(null)
      recarregar()
      aoMudar?.()
    })
  }

  return (
    <section>
      <SectionTitle>Estádio</SectionTitle>
      <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-3 lg:grid lg:grid-cols-2 lg:gap-6 lg:space-y-0">
        <div>
          <p className="text-sm font-semibold">Preço do ingresso: {ingresso(d.preco_pct)}</p>
          <div className="mt-1.5 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {PRECOS.map((p) => (
              <button
                key={p}
                type="button"
                disabled={ocupado}
                aria-pressed={p === d.preco_pct}
                onClick={() => p !== d.preco_pct && executar('definir_ingresso', { p_pct: p }, 'Preço salvo! Vale a partir do próximo jogo em casa.', recarregar)}
                className={opcao(p === d.preco_pct)}
              >
                {ingresso(p)}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-slate-400">Barato enche o estádio e ajuda o time em casa. Caro pode render mais, mas esvazia.</p>
          {previsao != null && (
            <p className="mt-2 text-sm">
              Próximo em casa, {data(d.proximo.data)}, contra {porId.get(d.proximo.adversario_id)?.nome ?? '—'}: cerca de <b>{inteiro(previsao)}</b> pessoas ({Math.round((previsao / d.capacidade) * 100)}% do estádio).
            </p>
          )}
        </div>
        <div>
          <p className="text-sm font-semibold">Capacidade: {inteiro(d.capacidade)} lugares</p>
          {d.obra ? (
            <p className="mt-1.5 text-sm text-amber-300">Em obra: mais {inteiro(d.obra.lugares)} lugares em {data(d.obra.fim)}.</p>
          ) : d.maximo < OBRAS[0] ? (
            <p className="mt-1.5 text-xs text-slate-400">O estádio já está no tamanho máximo.</p>
          ) : (
            <>
              <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                {OBRAS.map((n) => (
                  <button key={n} type="button" disabled={ocupado || n > d.maximo} aria-pressed={n === lugares} onClick={() => setLugares(n === lugares ? null : n)} className={opcao(n === lugares)}>
                    +{inteiro(n)}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-slate-400">Só vale a pena ampliar se o estádio estiver enchendo.</p>
              {lugares && (
                <button type="button" disabled={ocupado || custo > d.saldo} onClick={ampliar} className="mt-2 min-h-11 w-full rounded-lg bg-emerald-500 text-sm font-semibold text-slate-950 disabled:opacity-40">
                  {custo > d.saldo ? 'Saldo insuficiente' : 'Ampliar'} · {moeda(custo)}
                </button>
              )}
            </>
          )}
          {d.jogos?.length > 0 && (
            <ul className="mt-3 space-y-1 text-xs text-slate-400">
              {d.jogos.map((j) => (
                <li key={j.data_jogo} className="flex justify-between gap-2">
                  <span className="truncate">{data(j.data_jogo)} · {porId.get(j.visitante_id)?.nome ?? '—'}</span>
                  <b className="shrink-0 text-slate-200 tabular-nums">{inteiro(j.publico)}</b>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}
