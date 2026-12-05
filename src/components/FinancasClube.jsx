import { useCallback, useState } from 'react'
import { useToast } from '../contexts/toast.js'
import { comCache, limparCache } from '../lib/cache.js'
import { exigir } from '../lib/dados.js'
import { traduzirErro } from '../lib/erros.js'
import { dataHora, moeda, rotuloLancamento } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { Carregando, Erro, Vazio } from './Estado.jsx'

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
  const cor = n > 0 ? 'text-emerald-400' : n < 0 ? 'text-red-400' : 'text-slate-400'
  return (
    <span className={`shrink-0 text-sm font-semibold tabular-nums ${cor}`}>
      {n > 0 && '+'}
      {moeda(valor)}
    </span>
  )
}

const lista = 'divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900'

export default function FinancasClube({ clubeId }) {
  const avisar = useToast()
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

  const { saldo, por_tipo: porTipo, extrato } = ampliado?.dados ?? dados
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
        <p className={`mt-1 text-3xl font-bold break-words ${Number(saldo) < 0 ? 'text-red-400' : 'text-emerald-400'}`}>{moeda(saldo)}</p>
      </div>

      <h3 className="mt-5 mb-2 font-semibold">Resumo por fonte</h3>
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
          <h3 className="mt-5 mb-2 font-semibold">Extrato</h3>
          <ul className={lista}>
            {extrato.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-3 p-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium break-words">{rotuloLancamento(l.tipo)}</p>
                  {l.descricao && <p className="text-xs break-words text-slate-400">{l.descricao}</p>}
                  <p className="text-xs text-slate-500">{dataHora(l.criado_em)}</p>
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
