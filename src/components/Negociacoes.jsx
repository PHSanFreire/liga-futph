import { ChevronDown, Search } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useLiga } from '../contexts/liga.js'
import { normalizar } from '../lib/busca.js'
import { data, moeda, textoAgenteLivre } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { BandeiraClube, BandeiraJogador } from './Bandeira.jsx'
import Contratacoes from './Contratacoes.jsx'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import FichaDaDisputa from './FichaDaDisputa.jsx'
import NotaBadge from './ui/NotaBadge.jsx'
import PosBadge from './PosBadge.jsx'

const LIMITE_RPC = 1000
const POR_PAGINA = 300 // quantas linhas aparecem de início; "Carregar mais" soma 300 até 1000
const campo = 'min-w-0 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400'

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
// "Molde FK quer comprar"; o clube atual do jogador aparece ao lado do nome
function verbo(status, livre) {
  if (status === 'aceita') return livre ? 'contratou' : 'comprou'
  if (status === 'pendente') return livre ? 'quer contratar' : 'quer comprar'
  return livre ? 'tentou contratar' : 'tentou comprar'
}

// Uma linha por negociação; valor, salário, prazo e botões só aparecem ao tocar
function Linha({ n, meuClubeId, agora, aoEntrar, comValor }) {
  const { hoje } = useLiga()
  const [aberta, setAberta] = useState(false)
  const livre = n.clube_origem_id == null
  // Em disputa: a decisão tem data escondida; no lugar do prazo mostra há quantos dias está aberta
  const disputa = livre || (n.status === 'pendente' && Boolean(n.em_disputa))
  const podeEntrar = aoEntrar && n.status === 'pendente' && n.em_disputa && meuClubeId && n.clube_destino_id !== meuClubeId
  const meu = meuClubeId && (n.clube_origem_id === meuClubeId || n.clube_destino_id === meuClubeId)
  return (
    <li className={`rounded-xl border bg-slate-900 ${meu ? 'border-sky-400/60' : 'border-slate-800'}`}>
      <button type="button" onClick={() => setAberta((v) => !v)} aria-expanded={aberta} className="flex min-h-14 w-full items-center gap-3 px-3 py-2 text-left">
        <NotaBadge nota={n.nota} className="size-9 text-base" />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate font-medium">
              <BandeiraJogador id={n.jogador_id} className="mr-1.5" />
              {n.jogador}
            </span>
            <PosBadge pos={n.posicao} className="shrink-0" />
            <span className="hidden min-w-0 truncate text-sm text-slate-400 sm:block">
              {!livre && <BandeiraClube id={n.clube_origem_id} className="mr-1" />}
              {livre ? 'Agente livre' : n.clube_origem}
            </span>
          </span>
          <span className="block truncate text-sm text-slate-400">
            <BandeiraClube id={n.clube_destino_id} className="mr-1" />
            <b className="font-semibold text-slate-200">{n.clube_destino}</b> {verbo(n.status, livre)}
          </span>
          {/* No celular o clube atual desce, para não cortar o nome do jogador */}
          <span className="block truncate text-xs text-slate-500 sm:hidden">{livre ? 'Agente livre' : `Clube atual: ${n.clube_origem}`}</span>
        </span>
        {comValor && <span className="shrink-0 text-sm font-semibold tabular-nums">{moeda(n.valor)}</span>}
        <ChevronDown aria-hidden="true" className={`size-5 shrink-0 text-slate-500 transition-transform ${aberta ? 'rotate-180' : ''}`} />
      </button>

      {aberta && (
        <div className="border-t border-slate-800 p-3 text-sm">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
            {[
              ...(livre ? [] : [['Oferta', moeda(n.valor)]]),
              ['Salário', `${moeda(n.salario_mensal)}/mês`],
              ...(Number(n.luvas) > 0 ? [['Luvas', moeda(n.luvas)]] : []),
              ...(n.fim_contrato ? [['Contrato até', data(n.fim_contrato)]] : []),
              ['Data da proposta', data(n.data_liga)],
              ['Situação', n.status === 'pendente' && disputa ? 'Em disputa' : (rotuloStatus[n.status] ?? n.status)],
            ].map(([rotulo, valor]) => (
              <div key={rotulo}>
                <dt className="text-xs text-slate-500">{rotulo}</dt>
                <dd className="font-medium">{valor}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-xs text-slate-500">
            {disputa ? textoAgenteLivre(n.status, n.data_liga, hoje) : n.status === 'pendente' && n.expira_em ? textoExpira(n.expira_em, agora) : explicacaoStatus[n.status]}
          </p>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-emerald-400">
            <Link to={`/jogadores?jogador=${n.jogador_id}`} className={linkClube}>Ver jogador</Link>
            <Link to={`/clubes/${n.clube_destino_id}`} className={linkClube}>{n.clube_destino}</Link>
            {!livre && <Link to={`/clubes/${n.clube_origem_id}`} className={linkClube}>{n.clube_origem}</Link>}
          </p>
          {podeEntrar && (
            <button type="button" onClick={() => aoEntrar(n)} className="mt-3 min-h-11 w-full rounded-lg border border-emerald-400/60 text-sm font-semibold text-emerald-400">
              Entrar na disputa
            </button>
          )}
        </div>
      )}
    </li>
  )
}

// Agente livre: sem clube de origem, ou disputa por jogador de clube-máquina.
// Jogador de clube: o resto (origem preenchida). As duas partes somam o total.
const ehAgenteLivre = (n, porId) => n.clube_origem_id == null || (Boolean(n.em_disputa) && porId?.get(n.clube_origem_id)?.tipo === 'maquina')

// Em curso e Recusadas: lista com busca, filtro "meu clube / liga toda" e ordenação
function ListaDeNegociacoes({ grupo, linhas, meuClube, parametros, agora, vazio, ficha, porId }) {
  const [params, setParams] = useSearchParams()
  const [emDisputa, setEmDisputa] = useState(null) // negociação aberta em "Entrar na disputa"
  const [texto, setTexto] = useState(params.get('q') ?? '')
  const [limite, setLimite] = useState(POR_PAGINA)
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
  return (
    <>
      <div className="mb-3 grid gap-2 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="relative">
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
        <div className={`grid grid-cols-2 gap-2 ${grupo === 'em_curso' ? 'lg:grid-cols-3' : ''}`}>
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
          {grupo === 'em_curso' && (
            <select value={origem} onChange={(e) => mudar({ tipo: e.target.value })} aria-label="Tipo de jogador" className={`${campo} col-span-2 lg:col-span-1`}>
              <option value="">Todos os jogadores ({contagem.todas})</option>
              <option value="livres">Agentes livres ({contagem.livres})</option>
              <option value="clubes">Jogadores de clubes ({contagem.clubes})</option>
            </select>
          )}
        </div>
      </div>

      {grupo === 'em_curso' && <p className="mb-2 text-xs text-slate-500">Nem tudo está aqui: algumas negociações correm em sigilo e só aparecem quando terminam.</p>}
      <p className="mb-2 text-xs text-slate-400" aria-live="polite">
        {lista.length} {lista.length === 1 ? 'negociação' : 'negociações'}
      </p>

      {linhas.length === 0 ? (
        <Vazio>{vazio}</Vazio>
      ) : lista.length === 0 ? (
        <Vazio>Nenhum resultado para esses filtros</Vazio>
      ) : (
        <ul className="space-y-2 xl:grid xl:grid-cols-2 xl:items-start xl:gap-3 xl:space-y-0">
          {visiveis.map((n) => (
            <Linha key={n.transferencia_id} n={n} meuClubeId={meuId} agora={agora} aoEntrar={ficha ? setEmDisputa : null} comValor={ordem === 'valor'} />
          ))}
        </ul>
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

const GRUPOS = { em_curso: 'Em andamento', concluidas: 'Fechadas', recusadas: 'Não deram certo' }

// Mercado > Negociações: o que está acontecendo no mercado inteiro. As do meu clube são respondidas em Minhas propostas.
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
    const chaves = Object.keys(GRUPOS)
    const respostas = await Promise.all(chaves.map((g) => supabase.rpc('negociacoes_liga', { p_grupo: g, p_clube: null, p_limite: LIMITE_RPC })))
    const falha = respostas.find((r) => r.error)
    if (falha) return { error: falha.error }
    return { data: Object.fromEntries(chaves.map((g, i) => [g, respostas[i].data ?? []])), versao }
  }, [versao])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar, { manter: true })

  const sub = GRUPOS[params.get('sub')] ? params.get('sub') : 'em_curso'
  const irPara = (nova) =>
    setParams(
      (atual) => {
        const novo = new URLSearchParams(atual)
        novo.set('sub', nova)
        for (const k of ['q', 'quem', 'ord', 'tipo']) novo.delete(k) // filtros valem para uma situação só
        return novo
      },
      { replace: true },
    )

  if (carregando) return <Carregando />
  if (!dados) return <Erro erro={erro} aoTentar={recarregar} />

  const contar = (g) => (dados[g].length >= LIMITE_RPC ? `${LIMITE_RPC}+` : dados[g].length)

  return (
    <>
      <select value={sub} onChange={(e) => irPara(e.target.value)} aria-label="Situação" className={`${campo} mb-2 w-full font-semibold`}>
        {Object.entries(GRUPOS).map(([g, nome]) => (
          <option key={g} value={g}>
            {nome} ({contar(g)})
          </option>
        ))}
      </select>
      {erro && <p className="mb-2 text-xs text-amber-300">Não foi possível atualizar; mostrando os dados anteriores.</p>}

      {sub === 'concluidas' ? (
        <Contratacoes versao={versao} meuClubeId={meuClube?.id} />
      ) : (
        <ListaDeNegociacoes
          key={sub}
          grupo={sub}
          linhas={dados[sub]}
          meuClube={meuClube}
          parametros={parametros}
          agora={agora}
          ficha={{ porId, mercadoAberto, emprestados, aoAtualizarBase }}
          porId={porId}
          vazio={sub === 'em_curso' ? 'Nenhuma negociação em andamento' : 'Nenhuma proposta recusada ainda'}
        />
      )}
    </>
  )
}
