import { Handshake, Inbox, Lightbulb, Lock, LockOpen, Search, UserRoundCheck, Users } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Abas from '../components/Abas.jsx'
import { BandeiraClube } from '../components/Bandeira.jsx'
import { Carregando, Erro, Vazio } from '../components/Estado.jsx'
import FichaJogador from '../components/FichaJogador.jsx'
import JogadorCard from '../components/JogadorCard.jsx'
import MercadoTreinadores from '../components/MercadoTreinadores.jsx'
import Negociacoes from '../components/Negociacoes.jsx'
import PropostasClube from '../components/PropostasClube.jsx'
import SemClube from '../components/SemClube.jsx'
import AvisoMercado from '../components/AvisoMercado.jsx'
import Roda from '../components/Roda.jsx'
import { SemBarra } from '../components/SetasDeTela.jsx'
import SugestoesScout from '../components/SugestoesScout.jsx'
import { useAuth } from '../contexts/auth.js'
import { usePendencias } from '../contexts/pendencias.js'
import { useJanela } from '../hooks/useJanela.js'
import { padraoNome } from '../lib/busca.js'
import { buscarClubes, buscarParametros, exigir } from '../lib/dados.js'
import { dataCurta, moeda, moedaCurta } from '../lib/formato.js'
import { corDaLiga } from '../lib/roda.js'
import { buscarSuperligas, nomeCurto, nomeDaSerie, textoSuperligaSerie } from '../lib/superligas.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'

const POR_PAGINA = 50

const ordemPosicoes = ['GK', 'RB', 'CB', 'LB', 'CDM', 'CM', 'CAM', 'RM', 'LM', 'RW', 'LW', 'ST']

// chave: [rótulo, coluna, crescente]
const ordenacoes = {
  nota: ['Maior nota', 'nota', false],
  valorMaior: ['Maior valor', 'valor', false],
  valorMenor: ['Menor valor', 'valor', true],
  idade: ['Mais jovens', 'idade', true],
  nome: ['Nome (A–Z)', 'nome', true],
}

// Campos de texto: só valem depois de 300ms sem digitar
const textoVazio = { nome: '', notaMin: '', notaMax: '' }
const filtrosVazios = { ...textoVazio, posicao: '', superliga: '', divisao: '', clube: '', aVenda: false, ordem: 'nota', pagina: 1 }

const campo = 'rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400'
const botaoPagina = 'rounded-lg border border-slate-700 px-4 py-2 text-sm disabled:opacity-30'

// Uma página de jogadores, com filtros e ordenação aplicados no banco
async function buscarPagina({ aba, filtros, meuClubeId, clubesDaLiga }) {
  const elencos = aba === 'elencos'
  // Quem os donos puseram à venda: jogador_id -> preço mínimo (se falhar, só não mostra a etiqueta)
  // Se falhar, só não mostra as etiquetas
  const [vendas, emprestimos] = elencos
    ? (await Promise.all([supabase.from('jogadores_a_venda').select('jogador_id, minimo'), supabase.from('jogadores_para_emprestar').select('jogador_id, taxa')])).map((r) => r.data ?? [])
    : [[], []]
  let consulta = supabase.from(elencos ? 'elenco_atual' : 'agentes_livres').select('*', { count: 'exact' })

  if (filtros.posicao) consulta = consulta.eq('posicao', filtros.posicao)
  if (filtros.notaMin !== '') consulta = consulta.gte('nota', Number(filtros.notaMin))
  if (filtros.notaMax !== '') consulta = consulta.lte('nota', Number(filtros.notaMax))
  if (filtros.nome.trim()) consulta = consulta.filter('nome', 'imatch', padraoNome(filtros.nome))

  if (elencos) {
    if (meuClubeId) consulta = consulta.neq('clube_id', meuClubeId) // todos os clubes, menos o meu
    if (filtros.clube) consulta = consulta.eq('clube_id', Number(filtros.clube))
    else if (clubesDaLiga) consulta = consulta.in('clube_id', clubesDaLiga)
    if (filtros.aVenda) consulta = consulta.in('id', vendas.map((v) => v.jogador_id))
  }

  const [, coluna, crescente] = ordenacoes[filtros.ordem]
  consulta = consulta.order(coluna, { ascending: crescente, nullsFirst: false })
  if (coluna !== 'nome') consulta = consulta.order('nome')

  const inicio = (filtros.pagina - 1) * POR_PAGINA
  // O id no fim garante que ninguém se repita ou suma entre uma página e outra
  const { data, count, error } = await consulta.order('id').range(inicio, inicio + POR_PAGINA - 1)

  // PGRST103: a página pedida deixou de existir (ex.: o último jogador dela foi contratado)
  if (error?.code === 'PGRST103') return { data: { linhas: [], total: 0, alemDoFim: true } }
  if (error) return { error }
  return { data: { aVenda: new Map(vendas.map((v) => [v.jogador_id, v.minimo])), emprestar: new Map(emprestimos.map((v) => [v.jogador_id, v.taxa])), linhas: data, total: count ?? 0, alemDoFim: data.length === 0 && filtros.pagina > 1 } }
}

// Clube na superliga e na série escolhidas (filtro vazio vale para todas)
const noFiltro = (c, filtros) =>
  (!filtros.superliga || c.superliga_id === Number(filtros.superliga)) && (!filtros.divisao || c.nivel === Number(filtros.divisao))

function Lista({ aba, filtros, base, mudarPagina, aoAtualizarBase }) {
  const [selecionado, setSelecionado] = useState(null)
  const fechar = useCallback(() => setSelecionado(null), [])
  const { porId, meuClube, parametros, mercadoAberto, emprestados, clubes } = base
  const meuClubeId = meuClube?.id

  // Texto (e não lista) para a consulta não ser refeita à toa quando a base recarrega
  const porLiga = Boolean(filtros.superliga || filtros.divisao)
  const idsDoFiltro = porLiga ? clubes.filter((c) => noFiltro(c, filtros)).map((c) => c.id).join(',') : ''

  const buscar = useCallback(
    () =>
      buscarPagina({
        aba,
        filtros,
        meuClubeId,
        clubesDaLiga: porLiga ? idsDoFiltro.split(',').filter(Boolean).map(Number) : null,
      }),
    [aba, filtros, meuClubeId, porLiga, idsDoFiltro],
  )
  const { dados, erro, carregando, atualizando, recarregar } = useConsulta(buscar)

  const alemDoFim = Boolean(dados?.alemDoFim)
  useEffect(() => {
    if (alemDoFim) mudarPagina(1)
  }, [alemDoFim, mudarPagina])

  if (carregando || alemDoFim) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />

  const { linhas, total, aVenda, emprestar } = dados
  const paginas = Math.max(Math.ceil(total / POR_PAGINA), 1)
  // Procura pelo id para a ficha mostrar sempre os dados mais recentes
  const jogador = atualizando ? null : linhas.find((j) => j.id === selecionado)
  const filtrado = Boolean(
    filtros.nome.trim() || filtros.posicao || filtros.notaMin || filtros.notaMax || (aba === 'elencos' && (porLiga || filtros.clube || filtros.aVenda)),
  )

  function concluir() {
    fechar()
    recarregar()
    aoAtualizarBase()
  }

  function irPara(pagina) {
    fechar()
    mudarPagina(pagina)
    window.scrollTo({ top: 0 })
  }

  return (
    <>
      <p className="mb-2 text-xs text-slate-500">
        {total.toLocaleString('pt-BR')} {total === 1 ? 'resultado' : 'resultados'}
      </p>

      {linhas.length === 0 ? (
        <Vazio>{filtrado ? 'Nenhum jogador encontrado com esse filtro.' : 'Nenhum jogador disponível no momento.'}</Vazio>
      ) : (
        <ul className="space-y-2">
          {linhas.map((j) => (
            <JogadorCard
              key={j.id}
              jogador={j}
              aoAbrir={() => setSelecionado(j.id)}
              detalhes={[
                ...(j.clube_id ? [['Clube', porId.get(j.clube_id)?.nome ?? '—']] : []),
                ['Valor', moeda(j.valor)],
              ]}
              etiqueta={j.contrato_tipo === 'emprestimo' ? 'Emprestado' : [aVenda.has(j.id) && `À venda a partir de ${moeda(aVenda.get(j.id))}`, emprestar.has(j.id) && `Empréstimo a partir de ${moeda(emprestar.get(j.id))}`].filter(Boolean).join(' · ') || null}
            />
          ))}
        </ul>
      )}

      {total > 0 && (
        <div className="mt-3 flex items-center justify-between gap-3">
          <button type="button" disabled={filtros.pagina <= 1} onClick={() => irPara(filtros.pagina - 1)} className={botaoPagina}>
            Anterior
          </button>
          <span className="text-sm text-slate-400">
            Página {filtros.pagina} de {paginas}
          </span>
          <button type="button" disabled={filtros.pagina >= paginas} onClick={() => irPara(filtros.pagina + 1)} className={botaoPagina}>
            Próxima
          </button>
        </div>
      )}

      {jogador && (
        <FichaJogador
          key={jogador.id}
          jogador={jogador}
          clube={porId.get(jogador.clube_id)}
          meuClube={meuClube}
          mercadoAberto={mercadoAberto}
          parametros={parametros}
          emprestados={emprestados}
          aoFechar={fechar}
          aoConcluir={concluir}
        />
      )}
    </>
  )
}

// Ícone de cada aba na roda; rotulo: nome mais curto, quando o da aba não cabe
const naRoda = {
  propostas: [Inbox, 'Propostas'],
  sugestoes: [Lightbulb],
  elencos: [Users],
  liga: [Handshake, 'Negócios'],
  livres: [UserRoundCheck, 'Livres'],
  treinadores: [Search, 'Comissão'],
}

// Centro da roda: a janela aberta ou fechada, até quando, e o saldo do meu clube
function JanelaNoCentro({ clube }) {
  const janela = useJanela()
  const Icone = janela?.aberta ? LockOpen : Lock
  return (
    <>
      {janela?.muda_em && (
        <span className={`flex flex-col items-center ${janela.aberta ? 'text-success-400' : 'text-amber-300'}`}>
          <Icone aria-hidden="true" className="size-14" strokeWidth={1.75} />
          <b className="mt-2 font-display text-xl leading-tight">Mercado {janela.aberta ? 'aberto' : 'fechado'}</b>
          <span className="text-xs text-slate-400">
            {janela.aberta ? 'até' : 'abre em'} {dataCurta(janela.muda_em)}
          </span>
          <span className="text-xs text-slate-400">{janela.faltam > 0 ? (janela.faltam === 1 ? 'falta 1 dia' : `faltam ${janela.faltam} dias`) : 'último dia'}</span>
        </span>
      )}
      {clube && (
        <span className="mt-3 text-[11px] leading-tight text-slate-400">
          Saldo
          <b title={moeda(clube.saldo)} className="block text-xl leading-tight text-slate-100 tabular-nums">{moedaCurta(clube.saldo)}</b>
        </span>
      )}
    </>
  )
}

export default function Mercado() {
  const { usuario } = useAuth()
  const { recebidas } = usePendencias()
  // Aba na URL (?aba=propostas|sugestoes|elencos|livres|liga|treinadores); sem ela, Minhas propostas
  const [params, setParams] = useSearchParams()
  const abaPedida = params.get('aba')
  // Links antigos: ?aba=negociacoes era a liga, e com vis=recebidas|enviadas, as propostas do clube
  const abaCerta = abaPedida === 'negociacoes' && !['recebidas', 'enviadas'].includes(params.get('vis')) ? 'liga' : abaPedida
  const abaValida = ['livres', 'elencos', 'liga', 'treinadores', 'sugestoes'].includes(abaCerta) ? abaCerta : 'propostas'
  const conteudo = useRef(null)
  // No celular, quem chega por um link com aba (Contratar, Negociar, propostas) cai direto no conteúdo, abaixo da roda
  const [veioComAba] = useState(Boolean(abaPedida))
  const setAba = (nova) =>
    setParams(
      (atual) => {
        const novo = new URLSearchParams(atual)
        novo.set('aba', nova)
        // situação e filtros da Liga não valem nas outras abas
        for (const k of ['sub', 'q', 'quem', 'ord', 'vis', 'tipo', 'cargo', 'ver']) novo.delete(k)
        return novo
      },
      { replace: true },
    )
  const [texto, setTexto] = useState(textoVazio)
  const [filtros, setFiltros] = useState(filtrosVazios)

  // Dados que não dependem dos filtros
  const buscarBase = useCallback(async () => {
    const [{ clubes, porId, meuClube }, parametros, ligas, superligas] = await Promise.all([
      buscarClubes(usuario.id),
      buscarParametros(),
      supabase.from('ligas_reais').select('id, nome, mercado_aberto').order('nome').then(exigir),
      buscarSuperligas(), // em cache: não refaz a consulta
    ])

    let emprestados = 0
    if (meuClube) {
      const { count, error } = await supabase
        .from('elenco_atual')
        .select('id', { count: 'exact', head: true })
        .eq('clube_id', meuClube.id)
        .eq('contrato_tipo', 'emprestimo')
      if (error) throw error
      emprestados = count ?? 0
    }

    return {
      data: {
        clubes,
        porId,
        meuClube,
        parametros,
        ligas,
        superligas,
        emprestados,
        mercadoAberto: Boolean(ligas.find((l) => l.id === meuClube?.liga_real_id)?.mercado_aberto),
      },
    }
  }, [usuario.id])

  const { dados, erro, carregando, recarregar } = useConsulta(buscarBase)
  const pronto = !carregando && !erro
  useEffect(() => {
    if (pronto && veioComAba && !window.matchMedia('(min-width: 64rem)').matches) conteudo.current?.scrollIntoView()
  }, [pronto, veioComAba])

  useEffect(() => {
    const timer = setTimeout(() => {
      setFiltros((atuais) => {
        const mudou = Object.keys(textoVazio).some((chave) => atuais[chave] !== texto[chave])
        return mudou ? { ...atuais, ...texto, pagina: 1 } : atuais
      })
    }, 300)
    return () => clearTimeout(timer)
  }, [texto])

  const mudarPagina = useCallback((pagina) => setFiltros((atuais) => ({ ...atuais, pagina })), [])

  // Mudou qualquer filtro, volta para a página 1
  const filtrar = (mudancas) => setFiltros((atuais) => ({ ...atuais, ...mudancas, pagina: 1 }))
  const digitar = (chave) => (e) => setTexto((atual) => ({ ...atual, [chave]: e.target.value }))

  if (carregando)
    return (
      <>
        <SemBarra />
        <Carregando />
      </>
    )
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />

  const { clubes, meuClube, mercadoAberto, ligas, superligas } = dados
  // Origem (país) é só informação; o filtro é por superliga e série
  const nomeOrigem = new Map(ligas.map((l) => [l.id, l.nome]))
  const origemDe = (c) => nomeOrigem.get(c.liga_real_id)
  const superligaPorId = new Map(superligas.map((s) => [s.id, s]))
  const ligaDe = (c) => textoSuperligaSerie(superligaPorId.get(c.superliga_id), c.nivel)
  const clubesDoSeletor = clubes
    .filter((c) => c.id !== meuClube?.id && noFiltro(c, filtros))
    .sort((a, b) => (a.superliga_id ?? 99) - (b.superliga_id ?? 99) || (a.nivel ?? 99) - (b.nivel ?? 99) || a.nome.localeCompare(b.nome))
  const aba = ['propostas', 'sugestoes'].includes(abaValida) && !meuClube ? 'liga' : abaValida // sem clube não há propostas
  const clubeEscolhido = filtros.clube ? clubes.find((c) => c.id === Number(filtros.clube)) : null

  const deptos = Number(dados.parametros.motor_deptos) === 1
  const abas = [
    ...(meuClube ? [['propostas', 'Minhas propostas']] : []),
    ...(meuClube && deptos ? [['sugestoes', 'Sugestões']] : []),
    ['elencos', 'Elencos'],
    ['liga', 'Negociações'],
    ['livres', 'Agentes livres'],
    // Só com a comissão técnica ligada no banco
    ...(Number(dados.parametros.motor_staff) === 1 ? [['treinadores', deptos ? 'Comissão técnica' : 'Treinadores']] : []),
  ]
  const escolher = (nova) => {
    setAba(nova)
    filtrar({})
  }

  return (
    <section>
      <h2 className="mb-3 text-xl font-semibold max-lg:sr-only">Mercado</h2>

      {/* Celular: as abas em volta da roda; o conteúdo fica embaixo e o toque rola até ele */}
      <Roda
        rotulo="Mercado"
        cor={corDaLiga(meuClube?.superliga_id)}
        className="mb-4 lg:hidden"
        itens={abas.map(([chave, rotulo]) => {
          const [Icone, curto] = naRoda[chave]
          return {
            chave,
            rotulo: curto ?? rotulo,
            Icone,
            aberta: chave === aba,
            selo: chave === 'propostas' ? recebidas : 0,
            aoTocar: () => {
              escolher(chave)
              conteudo.current?.scrollIntoView({ behavior: 'smooth' })
            },
          }
        })}
      >
        <JanelaNoCentro clube={meuClube} />
      </Roda>

      {!meuClube && <SemClube />}
      {meuClube && !mercadoAberto && <p className="mb-3 text-center text-sm text-amber-300 lg:hidden">Seu clube não pode contratar</p>}
      <div className="max-lg:hidden">
        {meuClube && (
          <p className="mb-3 text-sm text-slate-400">
            Saldo <span className="font-semibold text-success-400">{moeda(meuClube.saldo)}</span>
            {!mercadoAberto && <span className="text-amber-300"> · Seu clube não pode contratar</span>}
          </p>
        )}
        <AvisoMercado className="mb-3" />
        <Abas opcoes={abas.map(([chave, rotulo]) => [chave, chave === 'propostas' && recebidas ? `${rotulo} · ${recebidas}` : rotulo])} ativa={aba} aoMudar={escolher} />
      </div>

      <div ref={conteudo} className="scroll-mt-[calc(var(--topo)+0.5rem)] max-lg:min-h-[calc(100dvh-var(--topo))]">
      <h3 className="mb-2 font-display text-lg font-bold tracking-wide uppercase lg:hidden">{abas.find(([chave]) => chave === aba)?.[1]}</h3>
      {aba === 'propostas' ? (
        <PropostasClube meuClube={meuClube} porId={dados.porId} parametros={dados.parametros} aoMudou={recarregar} />
      ) : aba === 'sugestoes' ? (
        <SugestoesScout
          meuClube={meuClube}
          porId={dados.porId}
          parametros={dados.parametros}
          mercadoAberto={mercadoAberto}
          emprestados={dados.emprestados}
          aoAtualizarBase={recarregar}
          aoContratarScout={() => {
            setParams((atual) => new URLSearchParams([...atual].filter(([k]) => !['aba', 'cargo'].includes(k)).concat([['aba', 'treinadores'], ['cargo', 'scout']])), { replace: true })
          }}
        />
      ) : aba === 'liga' ? (
        <Negociacoes
          meuClube={meuClube}
          porId={dados.porId}
          parametros={dados.parametros}
          versao={dados}
          mercadoAberto={mercadoAberto}
          emprestados={dados.emprestados}
          aoAtualizarBase={recarregar}
        />
      ) : aba === 'treinadores' ? (
        <MercadoTreinadores comDeptos={Number(dados.parametros.motor_deptos) === 1} meuClube={meuClube} aoAtualizarBase={recarregar} />
      ) : (
        <>
      <div className="mb-3 space-y-2">
        <div className="flex gap-2">
          <input type="search" value={texto.nome} onChange={digitar('nome')} placeholder="Buscar por nome" aria-label="Buscar por nome" className={`${campo} min-w-0 flex-1`} />
          <select value={filtros.posicao} onChange={(e) => filtrar({ posicao: e.target.value })} aria-label="Filtrar por posição" className={campo}>
            <option value="">Todas</option>
            {ordemPosicoes.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-[1fr_1fr_1.6fr] gap-2">
          <input type="number" inputMode="numeric" min={0} max={99} value={texto.notaMin} onChange={digitar('notaMin')} placeholder="Nota mín." aria-label="Nota mínima" className={`${campo} min-w-0`} />
          <input type="number" inputMode="numeric" min={0} max={99} value={texto.notaMax} onChange={digitar('notaMax')} placeholder="Nota máx." aria-label="Nota máxima" className={`${campo} min-w-0`} />
          <select value={filtros.ordem} onChange={(e) => filtrar({ ordem: e.target.value })} aria-label="Ordenar por" className={`${campo} min-w-0`}>
            {Object.entries(ordenacoes).map(([chave, [rotulo]]) => (
              <option key={chave} value={chave}>{rotulo}</option>
            ))}
          </select>
        </div>

        {aba === 'elencos' && (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <select value={filtros.superliga} onChange={(e) => filtrar({ superliga: e.target.value, clube: '' })} aria-label="Filtrar por superliga" className={`${campo} min-w-0`}>
                <option value="">Todas as superligas</option>
                {superligas.map((s) => (
                  <option key={s.id} value={s.id}>{nomeCurto(s)}</option>
                ))}
              </select>
              <select value={filtros.divisao} onChange={(e) => filtrar({ divisao: e.target.value, clube: '' })} aria-label="Filtrar por série" className={`${campo} min-w-0`}>
                <option value="">Todas as séries</option>
                {[1, 2, 3].map((n) => (
                  <option key={n} value={n}>{nomeDaSerie(n)}</option>
                ))}
              </select>
            </div>
            <select value={filtros.clube} onChange={(e) => filtrar({ clube: e.target.value })} aria-label="Filtrar por clube" className={`${campo} w-full min-w-0`}>
              <option value="">Todos os clubes</option>
              {clubesDoSeletor.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome} · {ligaDe(c)}
                  {origemDe(c) ? ` · ${origemDe(c)}` : ''}
                </option>
              ))}
            </select>
            <label className="flex min-h-11 items-center gap-2 text-sm text-slate-300">
              <input type="checkbox" checked={filtros.aVenda} onChange={(e) => filtrar({ aVenda: e.target.checked })} className="size-5 accent-emerald-500" />
              Só quem os donos puseram à venda
            </label>
            {clubeEscolhido && (
              <p className="text-sm">
                <span className="font-medium">
                  <BandeiraClube id={clubeEscolhido.id} className="mr-1.5" />
                  {clubeEscolhido.nome}
                </span>
                <span className="text-slate-400"> · {ligaDe(clubeEscolhido)}</span>
                {origemDe(clubeEscolhido) && <span className="block text-xs text-slate-500">{origemDe(clubeEscolhido)}</span>}
              </p>
            )}
          </div>
        )}
      </div>

      <Lista key={aba} aba={aba} filtros={filtros} base={dados} mudarPagina={mudarPagina} aoAtualizarBase={recarregar} />
        </>
      )}
      </div>
    </section>
  )
}
