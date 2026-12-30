import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useOrigens } from '../contexts/origens.js'
import { useSuperligas } from '../hooks/useSuperligas.js'
import { data, moeda } from '../lib/formato.js'
import { posicoesDoSetor } from '../lib/posicao.js'
import AvisoAposentadoria from './AvisoAposentadoria.jsx'
import AvisoFora from './AvisoFora.jsx'
import { tempoDaLesao } from '../lib/disponibilidade.js'
import { nomeCurto, nomeDaSerie } from '../lib/superligas.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import Atributos from './Atributos.jsx'
import { BandeiraClube, BandeiraJogador } from './Bandeira.jsx'
import BotaoNegociar from './BotaoNegociar.jsx'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import Filtro from './ui/Filtro.jsx'
import NotaBadge from './ui/NotaBadge.jsx'
import SectionTitle from './ui/SectionTitle.jsx'
import OndeRende from './OndeRende.jsx'
import ParticipacaoJogador from './ParticipacaoJogador.jsx'
import PosBadge from './PosBadge.jsx'
import ScoutJogador from './ScoutJogador.jsx'
import Idade from './Idade.jsx'

const MINIMO_LETRAS = 2
const ATRASO_MS = 300
const POR_VEZ = 60
const MAXIMO = 600 // limite da RPC listar_jogadores

const CHAVES = ['q', 'liga', 'serie', 'pos', 'idade', 'valor', 'pais', 'ordem']
const POSICOES = [
  ['gk', 'Goleiros'], ['defesa', 'Defesa'], ['meio', 'Meio'], ['ataque', 'Ataque'],
  ...['CB', 'LB', 'RB', 'CDM', 'CM', 'CAM', 'LM', 'RM', 'LW', 'RW', 'ST'].map((p) => [p, `Só ${p}`]),
]
// chave: [rótulo, mínimo, máximo]
const IDADES = { 20: ['Até 20 anos', null, 20], 24: ['21 a 24 anos', 21, 24], 29: ['25 a 29 anos', 25, 29], 30: ['30 anos ou mais', 30, null] }
const VALORES = [1, 5, 10, 25, 50, 100].map((m) => [m, `Até ${m} mi`])
const ORDENS = [['nota', 'Maior nota'], ['valor', 'Mais caros'], ['barato', 'Mais baratos'], ['novos', 'Mais novos'], ['velhos', 'Mais velhos'], ['nome', 'Nome (A-Z)']]

const estiloPor = {
  máquina: 'bg-violet-950 text-violet-300',
  leilão: 'bg-amber-950 text-amber-300',
  proposta: 'bg-sky-950 text-sky-300',
}

function Linha({ rotulo, children }) {
  return (
    <div className="flex justify-between gap-3 text-sm">
      <span className="text-slate-400">{rotulo}</span>
      <span className="text-right font-medium">{children}</span>
    </div>
  )
}

function Clube({ id, nome }) {
  if (id == null) return nome
  return <Link to={`/clubes/${id}`} className="text-emerald-400">{nome}</Link>
}

function Lesao({ l }) {
  return (
    <>
      {data(l.data)} · previsão inicial de {tempoDaLesao(l.jogos)}
      {l.clube && (
        <>
          {' · '}
          <Clube id={l.clube_id} nome={l.clube} />
        </>
      )}
    </>
  )
}

function Historico({ jogadorId, aoVoltar }) {
  const buscar = useCallback(() => supabase.rpc('historico_jogador', { p_jogador: jogadorId }), [jogadorId])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar)

  const voltar = (
    <button type="button" onClick={aoVoltar} className="mb-3 min-h-11 text-sm text-slate-400">
      ← Voltar à busca
    </button>
  )

  if (carregando) return <>{voltar}<Carregando /></>
  if (!dados) return <>{voltar}<Erro erro={erro} aoTentar={recarregar} /></>

  const { jogador, atual, base, movimentos = [], lesoes = [], gols = 0 } = dados
  if (!jogador) return <>{voltar}<Vazio>Jogador não encontrado.</Vazio></>
  const emprestado = atual?.tipo === 'emprestimo'

  return (
    <>
      {voltar}
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
        <h2 className="text-xl font-semibold">
          <BandeiraJogador id={jogador.id ?? jogador.jogador_id} className="mr-2" />
          {jogador.nome}
        </h2>
        <p className="text-sm text-slate-400">
          <PosBadge pos={jogador.posicao} className="mr-1.5" />Nota {jogador.nota} · Valor {moeda(jogador.valor)}
        </p>
        {jogador.idade != null && (
          <p className="mt-1 text-sm text-slate-400">
            {jogador.idade} anos{jogador.data_nascimento && ` · nascido em ${data(jogador.data_nascimento)}`}
          </p>
        )}

        <AvisoFora jogadorId={jogadorId} className="mt-3" />
        <AvisoAposentadoria jogadorId={jogadorId} className="mt-3" />
        {!base && <BotaoNegociar jogadorId={Number(jogadorId)} nome={jogador.nome} clubeId={atual?.clube_id ?? null} className="mt-3 w-full" />}
        <div className="mt-3 space-y-1.5 border-t border-slate-800 pt-3">
          {base ? (
            <Linha rotulo="Categoria de base">
              <Link to={`/clubes/${base.clube_id}`} className="text-emerald-400">{base.clube}</Link>
            </Linha>
          ) : atual ? (
            <>
              <Linha rotulo={emprestado ? 'Emprestado a' : 'Clube'}>
                <Link to={`/clubes/${atual.clube_id}`} className="text-emerald-400">{atual.clube}</Link>
              </Linha>
              {emprestado && atual.clube_dono && <Linha rotulo="Clube dono">{atual.clube_dono}</Linha>}
              <Linha rotulo="Salário">{moeda(atual.salario_mensal)}/mês</Linha>
              <Linha rotulo="Contrato até">{data(atual.fim)}</Linha>
              {atual.protegido_ate && <Linha rotulo="Protegido até">{data(atual.protegido_ate)}</Linha>}
              {atual.multa_rescisoria != null && <Linha rotulo="Multa rescisória">{moeda(atual.multa_rescisoria)}</Linha>}
            </>
          ) : (
            <Linha rotulo="Situação">Agente livre</Linha>
          )}
          <Linha rotulo="Gols">⚽ {gols}</Linha>
        </div>

        <div className="mt-3 space-y-4 border-t border-slate-800 pt-3">
          <ScoutJogador jogadorId={jogadorId} />
          <OndeRende jogador={jogador} />
          <Atributos jogador={jogador} />
        </div>
      </div>

      <ParticipacaoJogador jogadorId={jogadorId} />

      <SectionTitle>Movimentações</SectionTitle>
      {movimentos.length === 0 ? (
        <Vazio>Sem transferências nesta temporada</Vazio>
      ) : (
        <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
          {movimentos.map((m, i) => (
            <li key={`${m.data_liga}-${i}`} className="p-3">
              <p className="flex items-baseline justify-between gap-3 text-sm font-medium">
                <span className="min-w-0 truncate">
                  {m.tipo === 'agente_livre' || !m.de ? 'Agente livre' : <Clube id={m.de_id} nome={m.de} />} →{' '}
                  {m.para ? <Clube id={m.para_id} nome={m.para} /> : '—'}
                </span>
                <span className="shrink-0 text-xs font-normal text-slate-500">{data(m.data_liga)}</span>
              </p>
              <p className="mt-1 flex flex-wrap items-center gap-1.5">
                <span className="rounded bg-slate-800 px-2 py-0.5 text-xs font-semibold text-slate-300">
                  {m.tipo === 'agente_livre' ? 'Agente livre' : 'Transferência'}
                </span>
                <span className={`rounded px-2 py-0.5 text-xs font-semibold ${estiloPor[m.por] ?? 'bg-slate-800 text-slate-300'}`}>{m.por}</span>
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Valor {moeda(m.valor)} · Luvas {moeda(m.luvas)} · Salário {moeda(m.salario_mensal)}/mês
              </p>
            </li>
          ))}
        </ul>
      )}

      {lesoes.length > 0 && (
        <>
          <SectionTitle>Lesões</SectionTitle>
          <ul className="space-y-1 rounded-xl border border-slate-800 bg-slate-900 p-3 text-sm text-slate-300">
            {lesoes.map((l, i) => (
              <li key={i}><Lesao l={l} /></li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}

function ondeEsta(j) {
  if (j.situacao === 'agente livre' || !j.clube) return 'Agente livre'
  if (j.situacao === 'fora do jogo') return 'Fora do jogo no momento'
  if (j.situacao === 'base') return `Base: ${j.clube}`
  return j.situacao === 'emprestado' ? `${j.clube} (emprestado)` : j.clube
}

function LinhaJogador({ j, aoAbrir }) {
  return (
    <li>
      <button
        type="button"
        onClick={aoAbrir}
        className="flex w-full items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 p-3 text-left transition-[border-color,box-shadow] duration-200 hover:border-emerald-400/50 hover:shadow-glow-suave"
      >
        <NotaBadge nota={j.nota} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">
            <BandeiraJogador id={j.jogador_id} className="mr-1.5" />
            {j.nome}
          </span>
          <span className="flex items-center gap-2 text-xs text-slate-400">
            <PosBadge pos={j.posicao} />
            <Idade idade={j.idade} posicao={j.posicao} />
          </span>
          <span className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-slate-300">
            {j.superliga_id && <BandeiraClube id={j.clube_id} />}
            <span className="truncate">{ondeEsta(j)}</span>
          </span>
        </span>
        <span className="shrink-0 text-right text-xs">
          <span className="block font-semibold text-slate-200">{moeda(j.valor)}</span>
          {Number(j.salario_mensal) > 0 && <span className="block text-slate-500">{moeda(j.salario_mensal)}/mês</span>}
        </span>
      </button>
    </li>
  )
}

// Lista de jogadores da liga (RPC listar_jogadores): abre nos de maior nota, com filtros.
// Com nome digitado, acha também quem está na base ou fora do jogo.
export default function BuscaJogador() {
  // O jogador aberto fica no endereço (?jogador=ID): o botão voltar do navegador fecha o histórico
  const [params, setParams] = useSearchParams()
  const escolhido = Number(params.get('jogador')) || null
  const abrir = (id) =>
    setParams((atual) => {
      const novo = new URLSearchParams(atual)
      novo.set('jogador', id)
      return novo
    })
  const fechar = () =>
    setParams(
      (atual) => {
        const novo = new URLSearchParams(atual)
        novo.delete('jogador')
        return novo
      },
      { replace: true },
    )

  // A tela manda e a URL acompanha: os filtros voltam com o botão voltar e a digitação rápida não se perde
  const [filtros, setFiltros] = useState(() => Object.fromEntries(CHAVES.map((c) => [c, params.get(c) ?? ''])))
  const [termo, setTermo] = useState(filtros.q.trim())
  const [quantos, setQuantos] = useState(POR_VEZ)
  const { q: texto, liga, serie, pos, idade, valor, pais } = filtros
  const ordem = ORDENS.some(([c]) => c === filtros.ordem) ? filtros.ordem : 'nota'
  const temFiltro = Boolean(texto || liga || serie || pos || idade || valor || pais)

  useEffect(() => {
    setParams(
      (atual) => {
        const novo = new URLSearchParams(atual)
        for (const [c, v] of Object.entries(filtros)) {
          if (v) novo.set(c, v)
          else novo.delete(c)
        }
        return novo
      },
      { replace: true },
    )
    // setParams muda a cada navegação; só interessa quando os filtros mudam
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtros])

  const mudar = (chave, novo) => {
    setQuantos(POR_VEZ)
    setFiltros((atual) => ({ ...atual, [chave]: novo }))
  }
  const limpar = () => {
    setQuantos(POR_VEZ)
    setFiltros((atual) => ({ ...Object.fromEntries(CHAVES.map((c) => [c, ''])), ordem: atual.ordem }))
  }

  // Debounce: só pesquisa 300 ms depois da última tecla
  useEffect(() => {
    const t = setTimeout(() => setTermo(texto.trim()), ATRASO_MS)
    return () => clearTimeout(t)
  }, [texto])

  const buscar = useCallback(() => {
    const [, idadeMin, idadeMax] = IDADES[idade] ?? []
    const doSetor = posicoesDoSetor(pos)
    return supabase.rpc('listar_jogadores', {
      p_q: termo.length >= MINIMO_LETRAS ? termo : null,
      p_superliga: Number(liga) || null,
      p_nivel: Number(serie) || null,
      p_posicoes: pos ? (doSetor.length ? doSetor : [pos]) : null,
      p_pais: pais || null,
      p_idade_min: idadeMin ?? null,
      p_idade_max: idadeMax ?? null,
      p_valor_max: valor ? Number(valor) * 1_000_000 : null,
      p_ordem: ordem,
      p_limite: quantos,
    })
  }, [termo, liga, serie, pos, idade, valor, pais, ordem, quantos])
  const { dados, erro, carregando, atualizando, recarregar } = useConsulta(buscar, { manter: true })

  const { superligas } = useSuperligas()
  const { jogadores: nacionalidades } = useOrigens()
  const paises = useMemo(
    () => [...new Map([...nacionalidades.values()].map((n) => [n.codigo, n.pais]))].sort((a, b) => a[1].localeCompare(b[1])),
    [nacionalidades],
  )

  if (escolhido) return <Historico jogadorId={escolhido} aoVoltar={fechar} />

  const total = Number(dados?.[0]?.total ?? 0)

  let conteudo
  if (carregando && !dados) conteudo = <Carregando />
  else if (erro) conteudo = <Erro erro={erro} aoTentar={recarregar} />
  else if (!dados.length) conteudo = <Vazio>Nenhum jogador encontrado com esses filtros.</Vazio>
  else {
    conteudo = (
      <div className={atualizando ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
        <ul className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0 xl:grid-cols-3">
          {dados.map((j) => (
            <LinhaJogador key={j.jogador_id} j={j} aoAbrir={() => abrir(j.jogador_id)} />
          ))}
        </ul>
        {total > dados.length &&
          (quantos < MAXIMO ? (
            <button type="button" disabled={atualizando} onClick={() => setQuantos((n) => Math.min(n + POR_VEZ, MAXIMO))} className="mt-3 min-h-11 w-full rounded-lg border border-slate-700 text-sm font-medium disabled:opacity-50">
              {atualizando ? 'Carregando…' : 'Mostrar mais'}
            </button>
          ) : (
            <p className="mt-3 text-center text-xs text-slate-500">Mostrando os primeiros {MAXIMO}. Use os filtros para achar os outros.</p>
          ))}
      </div>
    )
  }

  return (
    <>
      <input
        type="search"
        value={texto}
        onChange={(e) => mudar('q', e.target.value)}
        placeholder="Buscar jogador pelo nome"
        aria-label="Buscar jogador"
        autoComplete="off"
        className="mb-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400"
      />
      <div className="mb-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Filtro rotulo="Posição" todos="Posições" valor={pos} opcoes={POSICOES} aoMudar={(v) => mudar('pos', v)} />
        <Filtro rotulo="Idade" todos="Idades" valor={idade} opcoes={Object.entries(IDADES).map(([c, [nome]]) => [c, nome])} aoMudar={(v) => mudar('idade', v)} />
        <Filtro rotulo="Valor" todos="Qualquer valor" valor={valor} opcoes={VALORES} aoMudar={(v) => mudar('valor', v)} />
        <Filtro rotulo="País" todos="Países" valor={pais} opcoes={paises} aoMudar={(v) => mudar('pais', v)} />
        <Filtro rotulo="Superliga" todos="Superligas" valor={liga} opcoes={superligas.map((s) => [s.id, nomeCurto(s)])} aoMudar={(v) => mudar('liga', v)} />
        <Filtro rotulo="Série" todos="Séries" valor={serie} opcoes={[1, 2, 3].map((n) => [n, nomeDaSerie(n)])} aoMudar={(v) => mudar('serie', v)} />
        <div className="col-span-2">
          <Filtro rotulo="Ordenar por" valor={ordem} opcoes={ORDENS} aoMudar={(v) => mudar('ordem', v === 'nota' ? '' : v)} />
        </div>
      </div>
      <div className="mb-2 flex min-h-8 items-center justify-between text-xs text-slate-400">
        <span aria-live="polite">{dados ? `${total.toLocaleString('pt-BR')} ${total === 1 ? 'jogador' : 'jogadores'}` : ''}</span>
        {temFiltro && (
          <button type="button" onClick={limpar} className="min-h-8 text-emerald-400">Limpar filtros</button>
        )}
      </div>
      {conteudo}
    </>
  )
}
