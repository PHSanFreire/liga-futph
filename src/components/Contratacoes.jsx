import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { normalizar } from '../lib/busca.js'
import { BandeiraClube, BandeiraJogador } from './Bandeira.jsx'
import { dataCurta, moeda, textoFimContrato } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import SectionTitle from '../components/ui/SectionTitle.jsx'
import PosBadge from './PosBadge.jsx'

const LIMITE_LIGA = 1000 // aba da Liga: carrega tudo e filtra no aparelho
const LIMITE_CLUBE = 5 // retrato do clube
// Texto menor em telas estreitas e reticências, para o rótulo não ser cortado no meio
const seletor =
  'min-w-0 overflow-hidden rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2.5 text-sm text-ellipsis whitespace-nowrap min-[400px]:px-3 min-[400px]:text-base'

const rotuloTipo = { agente_livre: 'Agente livre', transferencia: 'Transferência' }
const estiloPor = {
  máquina: 'bg-violet-950 text-violet-300',
  leilão: 'bg-amber-950 text-amber-300',
  proposta: 'bg-sky-950 text-sky-300',
}

// [chave, rótulo, campo numérico]; "recentes" ordena por data e id
const ORDENS = [
  ['recentes', 'Mais recentes', null],
  ['valor', 'Maior valor pago', 'valor'],
  ['salario', 'Maior salário', 'salario_mensal'],
  ['luvas', 'Maiores luvas', 'luvas'],
  ['nota', 'Maior nota', 'nota'],
]

const numero = (v) => Number(v ?? 0)
// "2026-12-31" -> "31/12/26"

const maisRecente = (a, b) => (b.data_liga ?? '').localeCompare(a.data_liga ?? '') || numero(b.transferencia_id) - numero(a.transferencia_id)

// Desempate fixo, mesmo com a ordem invertida: maior valor pago e depois a mais recente
const desempate = (a, b) => numero(b.valor) - numero(a.valor) || maisRecente(a, b)

function ordenar(lista, ordem, crescente) {
  const campo = ORDENS.find(([k]) => k === ordem)[2]
  const sinal = crescente ? -1 : 1 // o padrão de todas é maior/mais recente primeiro
  return [...lista].sort((a, b) => {
    if (!campo) return sinal * maisRecente(a, b)
    return sinal * (numero(b[campo]) - numero(a[campo])) || desempate(a, b)
  })
}

function Selo({ children, classe }) {
  return <span className={`rounded px-2 py-0.5 text-xs font-semibold ${classe}`}>{children}</span>
}

const linkClube = 'underline decoration-slate-700 underline-offset-2'

function Linha({ c, meuClubeId }) {
  const livre = c.tipo === 'agente_livre' || !c.clube_origem
  return (
    <li className={`p-3 ${c.clube_destino_id === meuClubeId ? 'bg-sky-950/60' : ''}`}>
      <p className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 truncate">
          <BandeiraJogador id={c.jogador_id} className="mr-1.5" />
          <Link to={`/jogadores?jogador=${c.jogador_id}`} className="text-sm font-medium">
            {c.jogador}
          </Link>
        </span>
        <span className="shrink-0 text-xs text-slate-500">{dataCurta(c.data_liga)}</span>
      </p>
      <p className="text-xs text-slate-400">
        <PosBadge pos={c.posicao} className="mr-1.5" />{c.nota} ·{' '}
        {livre ? (
          'Livre'
        ) : (
          <>
            <BandeiraClube id={c.clube_origem_id} className="mr-1" />
            <Link to={`/clubes/${c.clube_origem_id}`} className={linkClube}>{c.clube_origem}</Link>
          </>
        )}{' '}
        →{' '}
        <BandeiraClube id={c.clube_destino_id} className="mr-1" />
        <Link to={`/clubes/${c.clube_destino_id}`} className={linkClube}>{c.clube_destino}</Link>
      </p>
      {c.liga_destino && <p className="text-[11px] text-slate-500">{c.liga_destino}</p>}
      <p className="mt-1 flex flex-wrap gap-1.5">
        <Selo classe="bg-slate-800 text-slate-300">{rotuloTipo[c.tipo] ?? c.tipo}</Selo>
        <Selo classe={estiloPor[c.por] ?? 'bg-slate-800 text-slate-300'}>{c.por}</Selo>
      </p>
      <p className="mt-1 text-xs text-slate-500">
        Valor {moeda(c.valor)} · Salário {moeda(c.salario_mensal)}/mês · Luvas {moeda(c.luvas)}{c.fim_contrato ? ` · ${textoFimContrato(c.fim_contrato)}` : ''}
      </p>
    </li>
  )
}

function Lista({ lista, meuClubeId }) {
  return (
    <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
      {lista.map((c) => (
        <Linha key={c.transferencia_id} c={c} meuClubeId={meuClubeId} />
      ))}
    </ul>
  )
}

function useContratacoes(limite, clubeId, versao) {
  const buscar = useCallback(
    async () => ({
      ...(await supabase.rpc('contratacoes_liga', { p_limite: limite, p_clube: clubeId })),
      versao,
    }),
    [limite, clubeId, versao],
  )
  return useConsulta(buscar, { manter: true })
}

const SEM_FILTROS = { busca: '', liga: '', divisao: '', tipo: '', por: '' }

// versao: muda quando a Liga se atualiza
export default function Contratacoes({ versao, meuClubeId }) {
  const { dados, erro, carregando, recarregar } = useContratacoes(LIMITE_LIGA, null, versao)
  const [filtros, setFiltros] = useState(SEM_FILTROS)
  const [ordem, setOrdem] = useState('recentes')
  const [crescente, setCrescente] = useState(false)
  const mudar = (campo) => (e) => setFiltros((f) => ({ ...f, [campo]: e.target.value }))

  const ligas = useMemo(
    () => [...new Set((dados ?? []).flatMap((c) => [c.liga_origem, c.liga_destino]).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [dados],
  )
  const divisoes = useMemo(
    () => [...new Set((dados ?? []).map((c) => c.nivel_destino).filter((n) => n != null))].sort((a, b) => a - b),
    [dados],
  )

  const lista = useMemo(() => {
    const termo = normalizar(filtros.busca)
    const filtradas = (dados ?? []).filter(
      (c) =>
        (!termo || [c.jogador, c.clube_origem, c.clube_destino].some((t) => normalizar(t).includes(termo))) &&
        (!filtros.liga || c.liga_origem === filtros.liga || c.liga_destino === filtros.liga) &&
        (!filtros.divisao || c.nivel_destino === Number(filtros.divisao)) &&
        (!filtros.tipo || c.tipo === filtros.tipo) &&
        (!filtros.por || c.por === filtros.por),
    )
    return ordenar(filtradas, ordem, crescente)
  }, [dados, filtros, ordem, crescente])

  if (carregando) return <Carregando />
  if (!dados) return <Erro erro={erro} aoTentar={recarregar} />

  const filtrando = Object.values(filtros).some(Boolean) || ordem !== 'recentes' || crescente
  const limpar = () => {
    setFiltros(SEM_FILTROS)
    setOrdem('recentes')
    setCrescente(false)
  }

  return (
    <>
      <input
        type="search"
        value={filtros.busca}
        onChange={mudar('busca')}
        placeholder="Buscar jogador ou clube"
        aria-label="Buscar jogador ou clube"
        autoComplete="off"
        className="mb-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400"
      />

      <div className="mb-2 flex items-center gap-2">
        <select
          value={ordem}
          onChange={(e) => {
            setOrdem(e.target.value)
            setCrescente(false)
          }}
          aria-label="Ordenar por"
          className={`${seletor} flex-1`}
        >
          {ORDENS.map(([chave, rotulo]) => (
            <option key={chave} value={chave}>Ordenar por: {rotulo}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setCrescente((c) => !c)}
          aria-label={crescente ? 'Ordem crescente; tocar para inverter' : 'Ordem decrescente; tocar para inverter'}
          className="size-11 shrink-0 rounded-lg border border-slate-700 text-lg"
        >
          {crescente ? '↑' : '↓'}
        </button>
      </div>

      <div className="mb-2 grid grid-cols-2 gap-2">
        <select value={filtros.liga} onChange={mudar('liga')} aria-label="Filtrar por país" className={seletor}>
          <option value="">Países</option>
          {ligas.map((l) => (
            <option key={l} value={l}>{l}</option>
          ))}
        </select>
        <select value={filtros.divisao} onChange={mudar('divisao')} aria-label="Filtrar por divisão do destino" className={seletor}>
          <option value="">Divisões</option>
          {divisoes.map((n) => (
            <option key={n} value={n}>Divisão {n}</option>
          ))}
        </select>
        <select value={filtros.tipo} onChange={mudar('tipo')} aria-label="Filtrar por tipo" className={seletor}>
          <option value="">Tipos</option>
          <option value="agente_livre">Agente livre</option>
          <option value="transferencia">Transferência</option>
        </select>
        <select value={filtros.por} onChange={mudar('por')} aria-label="Filtrar por origem" className={seletor}>
          <option value="">Origens</option>
          <option value="máquina">Máquina</option>
          <option value="leilão">Leilão</option>
          <option value="proposta">Proposta</option>
        </select>
      </div>

      <div className="mb-2 flex items-center justify-between gap-3 text-xs text-slate-400">
        <span aria-live="polite" className="tabular-nums">
          {lista.length} {lista.length === 1 ? 'contratação' : 'contratações'}
        </span>
        {filtrando && (
          <button type="button" onClick={limpar} className="min-h-9 px-2 text-emerald-400">
            Limpar filtros
          </button>
        )}
      </div>

      {erro && <p className="mb-2 text-xs text-amber-300">Não foi possível atualizar; mostrando os dados anteriores.</p>}

      {lista.length === 0 ? <Vazio>Nenhuma contratação com esses filtros</Vazio> : <Lista lista={lista} meuClubeId={meuClubeId} />}

      {dados.length >= LIMITE_LIGA && <p className="mt-2 text-xs text-slate-500">Mostrando as {LIMITE_LIGA} mais recentes.</p>}
    </>
  )
}

// Seção do retrato do clube: as 5 contratações mais recentes
export function ContratacoesClube({ clubeId }) {
  const { dados, erro, carregando, recarregar } = useContratacoes(LIMITE_CLUBE, clubeId, 0)

  return (
    <>
      <SectionTitle>Contratações recentes</SectionTitle>
      {carregando ? (
        <Carregando />
      ) : !dados ? (
        <Erro erro={erro} aoTentar={recarregar} />
      ) : dados.length === 0 ? (
        <Vazio>Nenhuma contratação ainda.</Vazio>
      ) : (
        <Lista lista={dados} />
      )}
    </>
  )
}
