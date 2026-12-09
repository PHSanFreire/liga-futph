import { useCallback, useState } from 'react'
import { Carregando, Erro, Vazio } from '../components/Estado.jsx'
import CambioRake from '../components/CambioRake.jsx'
import ClubeCarteira from '../components/ClubeCarteira.jsx'
import VendasClube from '../components/VendasClube.jsx'
import SemClube from '../components/SemClube.jsx'
import { useAuth } from '../contexts/auth.js'
import { useToast } from '../contexts/toast.js'
import { buscarClubes, exigir } from '../lib/dados.js'
import { AVISO_SALARIO, data, moeda, rotuloLancamento, somarMes, diasEntre } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import SectionTitle from '../components/ui/SectionTitle.jsx'

const POR_PAGINA = 30

// Mesma conta da cobrança no banco: o que o clube paga do próprio elenco
// (emprestados recebidos só no percentual combinado) mais a parte que sobra
// para ele nos jogadores que emprestou.
async function proximaFolha(clubeId) {
  const [relogio, hoje, contratos] = await Promise.all([
    supabase.from('liga_relogio').select('ultima_cobranca').eq('id', 1).single().then(exigir),
    supabase.rpc('data_liga').then(exigir),
    supabase
      .from('contratos')
      .select('clube_id, clube_dono_id, tipo, salario_mensal, pct_salario_destino')
      .eq('status', 'ativo')
      .or(`clube_id.eq.${clubeId},clube_dono_id.eq.${clubeId}`)
      .then(exigir),
  ])

  let total = 0
  for (const c of contratos) {
    const salario = Number(c.salario_mensal)
    const emprestimo = c.tipo === 'emprestimo'
    const parteDestino = Number(c.pct_salario_destino) / 100
    if (c.clube_id === clubeId) total += emprestimo ? salario * parteDestino : salario
    if (emprestimo && c.clube_dono_id === clubeId) total += salario * (1 - parteDestino)
  }

  // A folha é cobrada um mês depois da última, no calendário da liga
  const dataFolha = somarMes(relogio.ultima_cobranca)

  return { data: dataFolha, total: Math.round(total * 100) / 100, faltam: diasEntre(hoje, dataFolha) }
}

async function buscarPagina(clubeId, inicio) {
  return exigir(
    await supabase
      .from('lancamentos')
      .select('id, tipo, valor, descricao, data_liga')
      .eq('clube_id', clubeId)
      .order('data_liga', { ascending: false })
      .order('id', { ascending: false })
      .range(inicio, inicio + POR_PAGINA - 1),
  )
}

function Extrato({ clubeId, primeiraPagina }) {
  const avisar = useToast()
  const [itens, setItens] = useState(primeiraPagina)
  const [temMais, setTemMais] = useState(primeiraPagina.length === POR_PAGINA)
  const [ocupado, setOcupado] = useState(false)

  async function carregarMais() {
    setOcupado(true)
    try {
      const novos = await buscarPagina(clubeId, itens.length)
      const ids = new Set(itens.map((l) => l.id))
      setItens([...itens, ...novos.filter((l) => !ids.has(l.id))])
      setTemMais(novos.length === POR_PAGINA)
    } catch (e) {
      avisar(e.message, 'erro')
    } finally {
      setOcupado(false)
    }
  }

  if (itens.length === 0) return <Vazio>Nenhum lançamento ainda.</Vazio>

  return (
    <>
      <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
        {itens.map((l) => {
          const entrada = Number(l.valor) > 0
          const rotulo = rotuloLancamento(l.tipo)
          return (
            <li key={l.id} className="flex items-center justify-between gap-3 p-3">
              <div className="min-w-0">
                <p className="text-sm font-medium break-words">{l.descricao || rotulo}</p>
                <p className="text-xs text-slate-500">
                  {rotulo} · {data(l.data_liga)}
                </p>
              </div>
              <p className={`shrink-0 text-sm font-semibold tabular-nums ${entrada ? 'text-success-400' : 'text-red-400'}`}>
                {entrada && '+'}
                {moeda(l.valor)}
              </p>
            </li>
          )
        })}
      </ul>
      {temMais && (
        <button type="button" disabled={ocupado} onClick={carregarMais} className="mt-3 w-full rounded-lg border border-slate-700 py-2.5 text-sm font-medium disabled:opacity-50">
          {ocupado ? 'Carregando…' : 'Carregar mais'}
        </button>
      )}
    </>
  )
}

export default function Carteira() {
  const { usuario } = useAuth()
  // Sobe quando aporte, câmbio ou venda mexem na carteira: as partes da tela se recarregam
  const [mexeu, setMexeu] = useState(0)

  const buscar = useCallback(async () => {
    const { meuClube } = await buscarClubes(usuario.id)
    if (!meuClube) return { data: { meuClube } }
    const [primeiraPagina, folha] = await Promise.all([
      buscarPagina(meuClube.id, 0),
      proximaFolha(meuClube.id),
    ])
    return { data: { meuClube, primeiraPagina, folha } }
  }, [usuario.id])

  const { dados, erro, carregando, atualizando, versao, recarregar } = useConsulta(buscar)

  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />

  const { meuClube, primeiraPagina, folha } = dados
  function aoMudar() {
    setMexeu((n) => n + 1)
    recarregar()
  }

  if (!meuClube) {
    return (
      <section>
        <CambioRake versao={mexeu} aoMudar={aoMudar} />
        <VendasClube versao={mexeu} aoMudar={aoMudar} />
        <SemClube />
      </section>
    )
  }

  return (
    <section>
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 text-center">
        <p className="text-sm text-slate-400">Saldo · {meuClube.nome}</p>
        <p className="mt-1 text-3xl font-bold break-words text-success-400">{moeda(meuClube.saldo)}</p>
        <button type="button" disabled={atualizando} onClick={recarregar} className="mt-3 rounded-lg border border-slate-700 px-3 py-1.5 text-sm disabled:opacity-50">
          {atualizando ? 'Atualizando…' : 'Atualizar'}
        </button>
      </div>

      <CambioRake versao={mexeu} aoMudar={aoMudar} />
      <ClubeCarteira clube={meuClube} usuarioId={usuario.id} versao={mexeu} aoMudar={aoMudar} />
      <VendasClube versao={mexeu} aoMudar={aoMudar} />

      <SectionTitle>Próxima folha salarial</SectionTitle>
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
        <p className="text-sm">
          <span className="font-semibold">{data(folha.data)}</span>
          <span className="text-slate-400">
            {' '}
            (data da liga){folha.faltam > 0 && ` · faltam ${folha.faltam} ${folha.faltam === 1 ? 'dia' : 'dias'} da liga`}
          </span>
        </p>
        <p className="mt-1 font-semibold break-words text-red-400">{moeda(folha.total)}</p>
        <p className="mt-1 text-xs text-slate-500">Valor estimado com os contratos ativos hoje.</p>
        <p className="text-xs text-slate-500">{AVISO_SALARIO}.</p>
      </div>

      <SectionTitle>Extrato</SectionTitle>
      <Extrato key={versao} clubeId={meuClube.id} primeiraPagina={primeiraPagina} />
    </section>
  )
}
