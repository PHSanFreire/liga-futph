import { useCallback, useState } from 'react'
import { Carregando, Erro, Vazio } from '../components/Estado.jsx'
import SemClube from '../components/SemClube.jsx'
import { useAuth } from '../contexts/auth.js'
import { useToast } from '../contexts/toast.js'
import { buscarClubes, exigir } from '../lib/dados.js'
import { AVISO_SALARIO, data, dataLocal, DIAS_LIGA_POR_DIA_REAL, moeda, somarDias, diasEntre } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'

const POR_PAGINA = 30

const rotulosTipo = {
  compra_jogador: 'Compra',
  venda_jogador: 'Venda',
  imposto_transferencia: 'Imposto',
  taxa_emprestimo: 'Empréstimo',
  salario: 'Folha salarial',
  saldo_inicial: 'Crédito inicial',
  ajuste_admin: 'Ajuste',
  patrocinio: 'Patrocínio',
  bilheteria: 'Bilheteria',
  direitos_tv: 'Direitos de TV',
  premio_final: 'Premiação final',
  premio: 'Prêmio',
  taxa_inscricao: 'Inscrição',
  manutencao: 'Manutenção',
  leilao_clube: 'Leilão de clube',
}

const DIAS_ENTRE_FOLHAS = 28

// Mesma conta da cobrança no banco: o que o clube paga do próprio elenco
// (emprestados recebidos só no percentual combinado) mais a parte que sobra
// para ele nos jogadores que emprestou.
async function proximaFolha(clubeId) {
  const [relogio, contratos] = await Promise.all([
    supabase.from('liga_relogio').select('epoch_real, epoch_liga, ultima_cobranca').eq('id', 1).single().then(exigir),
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

  const dataFolha = somarDias(relogio.ultima_cobranca, DIAS_ENTRE_FOLHAS)
  // Instante real em que a liga chega nessa data
  const instante =
    Date.parse(relogio.epoch_real) + (diasEntre(relogio.epoch_liga, dataFolha) / DIAS_LIGA_POR_DIA_REAL) * 86400000

  return { data: dataFolha, total: Math.round(total * 100) / 100, faltaMs: instante - Date.now() }
}

function tempoAteFolha(ms) {
  if (ms <= 0) return 'a qualquer momento'
  const horas = ms / 3600000
  if (horas < 1) return 'em menos de 1 hora'
  if (horas < 48) return `em ≈ ${Math.round(horas)} h`
  return `em ≈ ${Math.round(horas / 24)} dias reais`
}

async function buscarPagina(clubeId, inicio) {
  return exigir(
    await supabase
      .from('lancamentos')
      .select('id, tipo, valor, descricao, criado_em')
      .eq('clube_id', clubeId)
      .order('criado_em', { ascending: false })
      .order('id', { ascending: false })
      .range(inicio, inicio + POR_PAGINA - 1),
  )
}

// Soma o mês atual inteiro (em blocos, porque o Supabase limita as linhas por consulta)
async function resumoDoMes(clubeId) {
  const agora = new Date()
  const inicioDoMes = new Date(agora.getFullYear(), agora.getMonth(), 1).toISOString()
  let entradas = 0
  let saidas = 0
  for (let inicio = 0; ; inicio += 1000) {
    const linhas = exigir(
      await supabase
        .from('lancamentos')
        .select('valor')
        .eq('clube_id', clubeId)
        .gte('criado_em', inicioDoMes)
        .order('id')
        .range(inicio, inicio + 999),
    )
    for (const { valor } of linhas) {
      if (Number(valor) > 0) entradas += Number(valor)
      else saidas -= Number(valor)
    }
    if (linhas.length < 1000) return { entradas, saidas }
  }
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
          const rotulo = rotulosTipo[l.tipo] ?? l.tipo
          return (
            <li key={l.id} className="flex items-center justify-between gap-3 p-3">
              <div className="min-w-0">
                <p className="text-sm font-medium break-words">{l.descricao || rotulo}</p>
                <p className="text-xs text-slate-500">
                  {rotulo} · {dataLocal(l.criado_em)}
                </p>
              </div>
              <p className={`shrink-0 text-sm font-semibold tabular-nums ${entrada ? 'text-emerald-400' : 'text-red-400'}`}>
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

  const buscar = useCallback(async () => {
    const { meuClube } = await buscarClubes(usuario.id)
    if (!meuClube) return { data: { meuClube } }
    const [primeiraPagina, resumo, folha] = await Promise.all([
      buscarPagina(meuClube.id, 0),
      resumoDoMes(meuClube.id),
      proximaFolha(meuClube.id),
    ])
    return { data: { meuClube, primeiraPagina, resumo, folha } }
  }, [usuario.id])

  const { dados, erro, carregando, atualizando, versao, recarregar } = useConsulta(buscar)

  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />

  const { meuClube, primeiraPagina, resumo, folha } = dados
  if (!meuClube) return <SemClube />

  return (
    <section>
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 text-center">
        <p className="text-sm text-slate-400">Saldo · {meuClube.nome}</p>
        <p className="mt-1 text-3xl font-bold break-words text-emerald-400">{moeda(meuClube.saldo)}</p>
        <button type="button" disabled={atualizando} onClick={recarregar} className="mt-3 rounded-lg border border-slate-700 px-3 py-1.5 text-sm disabled:opacity-50">
          {atualizando ? 'Atualizando…' : 'Atualizar'}
        </button>
      </div>

      <h3 className="mt-5 mb-2 font-semibold">Próxima folha salarial</h3>
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
        <p className="text-sm">
          <span className="font-semibold">{data(folha.data)}</span>
          <span className="text-slate-400"> (data da liga) · {tempoAteFolha(folha.faltaMs)}</span>
        </p>
        <p className="mt-1 font-semibold break-words text-red-400">{moeda(folha.total)}</p>
        <p className="mt-1 text-xs text-slate-500">Valor estimado com os contratos ativos hoje.</p>
        <p className="text-xs text-slate-500">{AVISO_SALARIO}.</p>
      </div>

      <h3 className="mt-5 mb-2 font-semibold">Este mês (calendário real)</h3>
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
          <p className="text-xs text-slate-400">Entradas</p>
          <p className="font-semibold break-words text-emerald-400">{moeda(resumo.entradas)}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
          <p className="text-xs text-slate-400">Saídas</p>
          <p className="font-semibold break-words text-red-400">{moeda(resumo.saidas)}</p>
        </div>
      </div>

      <h3 className="mt-5 mb-2 font-semibold">Extrato</h3>
      <Extrato key={versao} clubeId={meuClube.id} primeiraPagina={primeiraPagina} />
    </section>
  )
}
