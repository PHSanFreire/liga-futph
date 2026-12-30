import { useCallback, useState } from 'react'
import { useLiga } from '../contexts/liga.js'
import { useToast } from '../contexts/toast.js'
import { comCache, limparCache } from '../lib/cache.js'
import { exigir } from '../lib/dados.js'
import { traduzirErro } from '../lib/erros.js'
import { data, moeda, nomeMes, rotuloLancamento } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import ComparaMeses from './ComparaMeses.jsx'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import { SalariosDoElenco, SalariosDoMes } from './SalariosDoElenco.jsx'
import SectionTitle from '../components/ui/SectionTitle.jsx'

// O banco devolve no máximo 200 lançamentos
const LIMITES = [50, 100, 200]

const prefixo = (clubeId) => `financas-${clubeId}-`

function buscarFinancas(clubeId, limite) {
  return comCache(`${prefixo(clubeId)}${limite}`, async () =>
    exigir(await supabase.rpc('financas_clube', { p_clube: clubeId, p_limite: limite })),
  )
}

function Valor({ valor }) {
  const n = Number(valor)
  const cor = n > 0 ? 'text-success-400' : n < 0 ? 'text-red-400' : 'text-slate-400'
  return (
    <span className={`shrink-0 text-sm font-semibold tabular-nums ${cor}`}>
      {n > 0 && '+'}
      {moeda(valor)}
    </span>
  )
}

const lista = 'divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900'

function Quadro({ rotulo, valor }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900 p-3">
      <span className="text-xs text-slate-400">{rotulo}</span>
      <Valor valor={valor} />
    </div>
  )
}

// porMes: [{ mes: 'AAAA-MM', tipo, total }] no calendário da liga
function MesDaLiga({ porMes, clubeId }) {
  const [escolhido, setEscolhido] = useState(null)
  const meses = [...new Set(porMes.map((l) => l.mes))].sort().reverse()
  if (meses.length === 0) return null

  const mes = meses.includes(escolhido) ? escolhido : meses[0]
  const linhas = porMes.filter((l) => l.mes === mes).sort((a, b) => Math.abs(b.total) - Math.abs(a.total))
  // Soma em centavos para não acumular erro de decimal
  const somar = (filtro) => linhas.reduce((soma, l) => (filtro(Number(l.total)) ? soma + Math.round(Number(l.total) * 100) : soma), 0) / 100

  return (
    <>
      <SectionTitle>Mês da liga</SectionTitle>
      <select
        value={mes}
        onChange={(e) => setEscolhido(e.target.value)}
        aria-label="Mês da liga"
        className="mb-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base"
      >
        {meses.map((m) => (
          <option key={m} value={m}>{nomeMes(m)}</option>
        ))}
      </select>

      <div className="space-y-2">
        <Quadro rotulo="Receitas" valor={somar((v) => v > 0)} />
        <Quadro rotulo="Despesas" valor={somar((v) => v < 0)} />
        <Quadro rotulo="Resultado do mês" valor={somar(() => true)} />
      </div>

      <ul className={`mt-2 ${lista}`}>
        {linhas.map((l) => (
          <li key={l.tipo} className="flex items-center justify-between gap-3 p-3">
            <span className="min-w-0 text-sm break-words">{rotuloLancamento(l.tipo)}</span>
            <Valor valor={l.total} />
          </li>
        ))}
      </ul>
      <SalariosDoMes key={mes} clubeId={clubeId} mes={mes} />
    </>
  )
}

export default function FinancasClube({ clubeId }) {
  const avisar = useToast()
  const { hoje } = useLiga()
  // Abrir a aba sempre descarta o que estava guardado
  const buscar = useCallback(async () => {
    limparCache(prefixo(clubeId))
    return { data: await buscarFinancas(clubeId, LIMITES[0]) }
  }, [clubeId])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar)

  // Resultado do "Ver mais": troca o anterior sem apagar a tela enquanto carrega
  const [ampliado, setAmpliado] = useState(null) // { limite, dados }
  const [buscandoMais, setBuscandoMais] = useState(false)

  if (carregando) return <Carregando />
  if (erro) {
    if (erro.message === 'sem permissao') return <Vazio>Você não tem permissão para ver as finanças deste clube.</Vazio>
    return <Erro erro={erro} aoTentar={recarregar} />
  }

  const { saldo, por_tipo: porTipo, por_mes: porMes, extrato } = ampliado?.dados ?? dados
  const limite = ampliado?.limite ?? LIMITES[0]
  const proximo = LIMITES.find((l) => l > limite)

  async function verMais() {
    setBuscandoMais(true)
    try {
      setAmpliado({ limite: proximo, dados: await buscarFinancas(clubeId, proximo) })
    } catch (e) {
      avisar(traduzirErro(e), 'erro')
    } finally {
      setBuscandoMais(false)
    }
  }

  return (
    <>
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 text-center">
        <p className="text-sm text-slate-400">Saldo atual</p>
        <p className={`mt-1 text-3xl font-bold break-words ${Number(saldo) < 0 ? 'text-red-400' : 'text-success-400'}`}>{moeda(saldo)}</p>
      </div>

      <MesDaLiga porMes={porMes ?? []} clubeId={clubeId} />
      <ComparaMeses porMes={porMes ?? []} hoje={hoje} />
      <SalariosDoElenco clubeId={clubeId} />

      <SectionTitle>Resumo por fonte (desde o início)</SectionTitle>
      {porTipo.length === 0 ? (
        <Vazio>Nenhum lançamento ainda.</Vazio>
      ) : (
        <ul className={lista}>
          {porTipo.map((t) => (
            <li key={t.tipo} className="flex items-center justify-between gap-3 p-3">
              <span className="min-w-0">
                <span className="block text-sm font-medium break-words">{rotuloLancamento(t.tipo)}</span>
                <span className="text-xs text-slate-500">
                  {t.qtd} {Number(t.qtd) === 1 ? 'lançamento' : 'lançamentos'}
                </span>
              </span>
              <Valor valor={t.total} />
            </li>
          ))}
        </ul>
      )}

      {extrato.length > 0 && (
        <>
          <SectionTitle>Extrato</SectionTitle>
          <ul className={lista}>
            {extrato.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-3 p-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium break-words">{rotuloLancamento(l.tipo)}</p>
                  {l.descricao && <p className="text-xs break-words text-slate-400">{l.descricao}</p>}
                  <p className="text-xs text-slate-500">{data(l.data_liga)}</p>
                </div>
                <Valor valor={l.valor} />
              </li>
            ))}
          </ul>
          {/* Menos linhas que o pedido = não há mais nada para buscar */}
          {proximo && extrato.length >= limite && (
            <button type="button" disabled={buscandoMais} onClick={verMais} className="mt-3 w-full rounded-lg border border-slate-700 py-2.5 text-sm font-medium disabled:opacity-50">
              {buscandoMais ? 'Carregando…' : 'Ver mais'}
            </button>
          )}
          {!proximo && extrato.length >= limite && (
            <p className="mt-2 text-center text-xs text-slate-500">Mostrando os {limite} lançamentos mais recentes.</p>
          )}
        </>
      )}
    </>
  )
}
