import { Search } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useLiga } from '../contexts/liga.js'
import { useAcoesProposta } from '../hooks/useAcoesProposta.js'
import { normalizar } from '../lib/busca.js'
import { data, moeda, textoAgenteLivre, textoFimContrato } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { BandeiraClube, BandeiraJogador } from './Bandeira.jsx'
import CartaoProposta from './CartaoProposta.jsx'
import Contratacoes from './Contratacoes.jsx'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import FichaDaDisputa from './FichaDaDisputa.jsx'
import PropostasClube from './PropostasClube.jsx'
import NotaBadge from './ui/NotaBadge.jsx'
import Tabs from './ui/Tabs.jsx'
import PosBadge from './PosBadge.jsx'

const LIMITE_RPC = 1000
const POR_PAGINA = 300 // quantas linhas aparecem de início; "Carregar mais" soma 300 até 1000
const campo = 'min-w-0 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400'

const estiloStatus = {
  pendente: 'bg-amber-950 text-amber-300',
  aceita: 'bg-success-950 text-success-300',
  recusada: 'bg-red-950 text-red-300',
  cancelada: 'bg-slate-800 text-slate-300',
  expirada: 'bg-orange-950 text-orange-300',
}
const rotuloStatus = { pendente: 'Pendente', aceita: 'Aceita', recusada: 'Recusada', cancelada: 'Cancelada', expirada: 'Expirada' }

const explicacaoStatus = {
  recusada: 'A outra parte disse não.',
  cancelada: 'A proposta foi encerrada: desistência, contrato vencido, jogador assinou com outro ou prazo.',
}

// "expira em 3d", "expira em 5h" ou "prazo encerrado"
function textoExpira(expiraEm, agora) {
  const minutos = Math.floor((new Date(expiraEm).getTime() - agora) / 60000)
  if (!(minutos > 0)) return 'prazo encerrado'
  const dias = Math.floor(minutos / 1440)
  if (dias > 0) return `expira em ${dias}d`
  const horas = Math.floor(minutos / 60)
  return horas > 0 ? `expira em ${horas}h` : `expira em ${minutos}min`
}

const maisRecente = (a, b) => String(b.criado_em ?? '').localeCompare(String(a.criado_em ?? '')) || Number(b.transferencia_id) - Number(a.transferencia_id)

const linkClube = 'underline decoration-slate-700 underline-offset-2'
const NomeClube = ({ id, nome }) =>
  id ? (
    <>
      <BandeiraClube id={id} className="mr-1" />
      <Link to={`/clubes/${id}`} className={linkClube}>{nome}</Link>
    </>
  ) : (
    <span>Agente livre</span>
  )

function Linha({ n, meuClubeId, agora, aoEntrar }) {
  const { hoje } = useLiga()
  const livre = n.clube_origem_id == null
  // Em disputa: a decisão tem data escondida; no lugar do prazo mostra há quantos dias está aberta
  const disputa = livre || (n.status === 'pendente' && Boolean(n.em_disputa))
  const podeEntrar = aoEntrar && n.status === 'pendente' && n.em_disputa && meuClubeId && n.clube_destino_id !== meuClubeId
  const meu = meuClubeId && (n.clube_origem_id === meuClubeId || n.clube_destino_id === meuClubeId)
  return (
    <li className={`rounded-xl border bg-slate-900 p-3 ${meu ? 'border-sky-400/60' : 'border-slate-800'}`}>
      <div className="flex items-start gap-3">
        <NotaBadge nota={n.nota} className="size-10 text-lg" />
        <div className="min-w-0 flex-1">
          <p className="flex items-start justify-between gap-2">
            <span className="min-w-0 truncate">
              <BandeiraJogador id={n.jogador_id} className="mr-1.5" />
              <Link to={`/jogadores?jogador=${n.jogador_id}`} className="font-medium">{n.jogador}</Link>
            </span>
            <span className={`shrink-0 rounded px-2 py-0.5 text-xs font-semibold ${n.status === 'pendente' && disputa ? 'bg-sky-950 text-sky-300' : (estiloStatus[n.status] ?? 'bg-slate-800 text-slate-300')}`}>
              {n.status === 'pendente' && disputa ? 'Em disputa' : (rotuloStatus[n.status] ?? n.status)}
            </span>
          </p>
          <p className="text-xs text-slate-400">
            <PosBadge pos={n.posicao} className="mr-1.5" /><NomeClube id={n.clube_origem_id} nome={n.clube_origem} /> → <NomeClube id={n.clube_destino_id} nome={n.clube_destino} />
          </p>
          {n.liga_destino && <p className="text-[11px] text-slate-500">{n.liga_destino}</p>}
        </div>
      </div>
      <p className="mt-2 text-xs text-slate-300">
        Oferta {moeda(n.valor)} · Salário {moeda(n.salario_mensal)}/mês · Luvas {moeda(n.luvas)}{n.fim_contrato ? ` · ${textoFimContrato(n.fim_contrato)}` : ''}
      </p>
      <p className="mt-0.5 text-xs text-slate-500">
        {data(n.data_liga)}
        {disputa
          ? ` · ${textoAgenteLivre(n.status, n.data_liga, hoje)}`
          : n.status === 'pendente' && n.expira_em && ` · ${textoExpira(n.expira_em, agora)}`}
      </p>
      {explicacaoStatus[n.status] && <p className="mt-1 text-xs text-slate-400">{explicacaoStatus[n.status]}</p>}
      {podeEntrar && (
        <button type="button" onClick={() => aoEntrar(n)} className="mt-2 w-full rounded-lg border border-emerald-400/60 py-2 text-sm font-semibold text-emerald-400">
          Entrar na disputa
        </button>
      )}
    </li>
  )
}

// Agente livre: sem clube de origem, ou disputa por jogador de clube-máquina.
// Jogador de clube: o resto (origem preenchida). As duas partes somam o total.
const ehAgenteLivre = (n, porId) => n.clube_origem_id == null || (Boolean(n.em_disputa) && porId?.get(n.clube_origem_id)?.tipo === 'maquina')

// Em curso e Recusadas: lista com busca, filtro "meu clube / liga toda" e ordenação
function ListaDeNegociacoes({ grupo, linhas, meuClube, parametros, agora, aoAtualizar, vazio, ficha, porId }) {
  const [params, setParams] = useSearchParams()
  const [emDisputa, setEmDisputa] = useState(null) // negociação aberta em "Entrar na disputa"
  const [texto, setTexto] = useState(params.get('q') ?? '')
  const [limite, setLimite] = useState(POR_PAGINA)
  const { ocupado, responder, cancelar } = useAcoesProposta(aoAtualizar)
  const meuId = meuClube?.id

  const mudar = (mudancas) =>
    setParams(
      (atual) => {
        const novo = new URLSearchParams(atual)
        for (const [k, v] of Object.entries(mudancas)) {
          if (v === null || v === '') novo.delete(k)
          else novo.set(k, v)
        }
        return novo
      },
      { replace: true },
    )

  const quem = meuId && params.get('quem') === 'meu' ? 'meu' : 'liga'
  const ordem = params.get('ord') === 'valor' ? 'valor' : 'recentes'
  const termo = normalizar(params.get('q') ?? '')
  const origem = grupo === 'em_curso' && ['livres', 'clubes'].includes(params.get('tipo')) ? params.get('tipo') : ''
  const contagem = useMemo(() => {
    const livres = linhas.filter((n) => ehAgenteLivre(n, porId)).length
    return { todas: linhas.length, livres, clubes: linhas.length - livres }
  }, [linhas, porId])

  const lista = useMemo(() => {
    const filtradas = linhas.filter(
      (n) =>
        (quem !== 'meu' || n.clube_origem_id === meuId || n.clube_destino_id === meuId) &&
        (!origem || ehAgenteLivre(n, porId) === (origem === 'livres')) &&
        (!termo || [n.jogador, n.clube_origem, n.clube_destino].some((t) => normalizar(t).includes(termo))),
    )
    return filtradas.sort((a, b) => (ordem === 'valor' ? Number(b.valor ?? 0) - Number(a.valor ?? 0) || maisRecente(a, b) : maisRecente(a, b)))
  }, [linhas, quem, meuId, termo, ordem, origem, porId])

  const visiveis = lista.slice(0, limite)
  const nomeParaConfirmar = (n) => n.jogador ?? 'o jogador'

  function linha(n) {
    // Proposta pendente que envolve o meu clube: com os botões de sempre
    const minha = grupo === 'em_curso' && n.status === 'pendente' && meuId && (n.clube_origem_id === meuId || n.clube_destino_id === meuId)
    if (!minha) return <Linha key={n.transferencia_id} n={n} meuClubeId={meuId} agora={agora} aoEntrar={ficha ? setEmDisputa : null} />
    const enviada = n.clube_destino_id === meuId
    const item = { ...n, id: n.transferencia_id, tipo: 'transferencia' }
    return (
      <CartaoProposta
        key={n.transferencia_id}
        item={item}
        nome={<Link to={`/jogadores?jogador=${n.jogador_id}`}>{n.jogador}</Link>}
        outraParte={enviada ? (n.clube_origem ?? 'Agente livre') : n.clube_destino}
        avisoMaquina={false}
        enviada={enviada}
        agora={agora}
        ocupado={ocupado}
        aoResponder={(aceitar) => responder(item, aceitar, nomeParaConfirmar(n), parametros?.taxa_transferencia_pct)}
        aoCancelar={() => cancelar(item)}
      />
    )
  }

  return (
    <>
      <div className="relative mb-2">
        <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-500" />
        <input
          type="search"
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value)
            setLimite(POR_PAGINA)
            mudar({ q: e.target.value.trim() })
          }}
          placeholder="Buscar jogador ou clube"
          aria-label="Buscar jogador ou clube"
          autoComplete="off"
          className={`${campo} w-full pl-9`}
        />
      </div>
      <div className="mb-3 grid grid-cols-2 gap-2">
        {meuId ? (
          <select value={quem} onChange={(e) => mudar({ quem: e.target.value === 'meu' ? 'meu' : null })} aria-label="Quais negociações" className={campo}>
            <option value="liga">Liga toda</option>
            <option value="meu">Meu clube</option>
          </select>
        ) : (
          <span />
        )}
        <select value={ordem} onChange={(e) => mudar({ ord: e.target.value === 'valor' ? 'valor' : null })} aria-label="Ordenar por" className={campo}>
          <option value="recentes">Mais recentes</option>
          <option value="valor">Maior valor</option>
        </select>
      </div>

      {grupo === 'em_curso' && (
        <Tabs
          className="mb-2"
          opcoes={[
            ['', `Todas · ${contagem.todas}`],
            ['livres', `Agentes livres · ${contagem.livres}`],
            ['clubes', `Jogadores de clubes · ${contagem.clubes}`],
          ]}
          ativa={origem}
          aoMudar={(nova) => mudar({ tipo: nova })}
        />
      )}

      <p className="mb-2 text-xs text-slate-400" aria-live="polite">
        {lista.length} {lista.length === 1 ? 'negociação' : 'negociações'}
      </p>

      {linhas.length === 0 ? (
        <Vazio>{vazio}</Vazio>
      ) : lista.length === 0 ? (
        <Vazio>Nenhum resultado para esses filtros</Vazio>
      ) : (
        <ul className="space-y-2">{visiveis.map(linha)}</ul>
      )}

      {lista.length > visiveis.length && (
        <button type="button" onClick={() => setLimite((l) => Math.min(l + POR_PAGINA, LIMITE_RPC))} className="mt-3 w-full rounded-lg border border-slate-700 py-2.5 text-sm text-emerald-400">
          Carregar mais ({lista.length - visiveis.length})
        </button>
      )}

      {emDisputa && (
        <FichaDaDisputa
          key={emDisputa.jogador_id}
          jogadorId={emDisputa.jogador_id}
          nome={emDisputa.jogador}
          porId={ficha.porId}
          meuClube={meuClube}
          mercadoAberto={ficha.mercadoAberto}
          parametros={parametros}
          emprestados={ficha.emprestados}
          aoFechar={() => setEmDisputa(null)}
          aoConcluir={() => {
            setEmDisputa(null)
            ficha.aoAtualizarBase()
          }}
        />
      )}
    </>
  )
}

const GRUPOS = ['em_curso', 'recusadas', 'concluidas']

// meuClube/parametros vêm do Mercado; versao muda quando ele recarrega
export default function Negociacoes({ meuClube, porId, parametros, versao, mercadoAberto, emprestados, aoAtualizarBase }) {
  const [params, setParams] = useSearchParams()
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 30000)
    return () => clearInterval(t)
  }, [])

  // Os três grupos de uma vez: alimentam os contadores e as listas
  const buscar = useCallback(async () => {
    const respostas = await Promise.all(
      GRUPOS.map((g) => supabase.rpc('negociacoes_liga', { p_grupo: g, p_clube: null, p_limite: LIMITE_RPC })),
    )
    const falha = respostas.find((r) => r.error)
    if (falha) return { error: falha.error }
    return { data: Object.fromEntries(GRUPOS.map((g, i) => [g, respostas[i].data ?? []])), versao }
  }, [versao])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar, { manter: true })

  const ficha = { porId, mercadoAberto, emprestados, aoAtualizarBase }
  const pedida = params.get('sub')
  const sub = GRUPOS.includes(pedida) ? pedida : 'em_curso'
  const irPara = (nova) =>
    setParams(
      (atual) => {
        const novo = new URLSearchParams(atual)
        novo.set('sub', nova)
        for (const k of ['q', 'quem', 'ord', 'vis', 'tipo']) novo.delete(k) // filtros valem para uma sub-aba só
        return novo
      },
      { replace: true },
    )

  if (carregando) return <Carregando />
  if (!dados) return <Erro erro={erro} aoTentar={recarregar} />

  const contar = (g) => (dados[g].length >= LIMITE_RPC ? `${LIMITE_RPC}+` : dados[g].length)

  return (
    <>
      <Tabs
        opcoes={[
          ['em_curso', `Em curso · ${contar('em_curso')}`],
          ['recusadas', `Recusadas · ${contar('recusadas')}`],
          ['concluidas', `Concluídas · ${contar('concluidas')}`],
        ]}
        ativa={sub}
        aoMudar={irPara}
      />
      {erro && <p className="mb-2 text-xs text-amber-300">Não foi possível atualizar; mostrando os dados anteriores.</p>}

      {sub === 'concluidas' ? (
        <Contratacoes versao={versao} meuClubeId={meuClube?.id} />
      ) : sub === 'em_curso' && meuClube ? (
        <PropostasClube
          meuClube={meuClube}
          porId={porId}
          parametros={parametros}
          aoMudou={recarregar}
          ligaToda={
            <ListaDeNegociacoes
              key={sub}
              grupo={sub}
              linhas={dados[sub]}
              meuClube={meuClube}
              parametros={parametros}
              agora={agora}
              aoAtualizar={recarregar}
              ficha={ficha}
              porId={porId}
              vazio="Nenhuma negociação em curso"
            />
          }
        />
      ) : (
        <ListaDeNegociacoes
          key={sub}
          grupo={sub}
          linhas={dados[sub]}
          meuClube={meuClube}
          parametros={parametros}
          agora={agora}
          aoAtualizar={recarregar}
          ficha={ficha}
          porId={porId}
          vazio={sub === 'em_curso' ? 'Nenhuma negociação em curso' : 'Nenhuma proposta recusada ainda'}
        />
      )}
    </>
  )
}
