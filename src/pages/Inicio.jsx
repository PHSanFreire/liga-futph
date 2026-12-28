import { Briefcase, ChevronRight, Coins, Dices, Lightbulb, Newspaper, Search, Shield, Sprout, Star, Trophy, UserPlus, Users } from 'lucide-react'
import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import AlertasDoClube from '../components/AlertasDoClube.jsx'
import AvisoMercado from '../components/AvisoMercado.jsx'
import AvisoVendaClube from '../components/AvisoVendaClube.jsx'
import { BandeiraJogador } from '../components/Bandeira.jsx'
import DestaquesNoticias from '../components/DestaquesNoticias.jsx'
import Escudo from '../components/Escudo.jsx'
import { Carregando, Erro } from '../components/Estado.jsx'
import JogosDoClube from '../components/JogosDoClube.jsx'
import RodaInicio from '../components/RodaInicio.jsx'
import SemClube from '../components/SemClube.jsx'
import UltimosResultados from '../components/UltimosResultados.jsx'
import SectionTitle from '../components/ui/SectionTitle.jsx'
import { useAuth } from '../contexts/auth.js'
import { usePendencias } from '../contexts/pendencias.js'
import { moeda, moedaCurta } from '../lib/formato.js'
import { buscarInicio, recorteDaTabela } from '../lib/inicio.js'
import { corDaLiga } from '../lib/roda.js'
import { useConsulta } from '../lib/useConsulta.js'

// Doze acessos em volta da roda, do topo no sentido do relógio. Os nomes compridos ficam em cima e embaixo
const acessos = (temClube, recebidas) =>
  [
    ['/liga', 'Competições', Trophy],
    ['/mercado', 'Mercado', Briefcase, recebidas],
    ['/jogos', 'Bets', Dices],
    ['/jogadores', 'Jogadores', Search],
    ['/noticias', 'Notícias', Newspaper],
    ['/clubes', 'Clubes', Shield],
    ['/mercado?aba=treinadores', 'Comissão', Users],
    ['/base', 'Base', Sprout],
    ['/carteira', 'Carteira', Coins],
    ['/dicas', 'Dicas', Lightbulb],
    temClube ? ['/mercado?aba=sugestoes', 'Contratar', UserPlus] : ['/escolher-clube', 'Escolher', UserPlus],
    ['/meu-clube', 'Meu Clube', Star],
  ].map(([para, rotulo, Icone, selo]) => ({ para, rotulo, Icone, selo }))

// Centro da roda: nome em cima, escudo grande e saldo embaixo.
// A oval estreita nas pontas: as margens deixam o nome e o saldo onde ela ainda é larga
const MeuClubeNoCentro = ({ clube }) => (
  <Link to="/meu-clube" className="flex h-full w-full flex-col items-center pt-[7%] pb-[16%]">
    <span className={`line-clamp-2 max-w-[82%] font-display leading-[1.1] font-bold ${clube.nome.length > 11 ? 'text-base' : 'text-xl'}`}>{clube.nome}</span>
    <Escudo id={clube.id} className="my-1.5 min-h-0 w-full flex-1" />
    <span className="text-[11px] leading-tight text-slate-400">
      Saldo
      <b title={moeda(clube.saldo)} className="block text-xl leading-tight text-slate-100 tabular-nums">{moedaCurta(clube.saldo)}</b>
    </span>
  </Link>
)

const SemClubeNoCentro = () => (
  <Link to="/escolher-clube" className="flex flex-col items-center gap-2 text-sm font-semibold text-emerald-400">
    <Shield aria-hidden="true" className="size-14" />
    Escolha seu clube
  </Link>
)

const verMais = 'inline-flex min-h-8 items-center text-xs font-semibold tracking-normal text-emerald-400 normal-case'

function MiniTabela({ clube, tabela }) {
  return (
    <section>
      <SectionTitle className="mb-2" direita={<Link to={`/liga?aba=tabela&liga=${clube.superliga_id}&div=${clube.nivel}`} className={verMais}>Ver tabela</Link>}>
        Minha série
      </SectionTitle>
      <ol className="divide-y divide-slate-800 overflow-hidden rounded-xl border border-slate-800 bg-slate-900 text-sm">
        {recorteDaTabela(tabela, clube.id).map((l) => (
          <li key={l.clube_id} className={l.clube_id === clube.id ? 'bg-sky-950/70 font-semibold' : ''}>
            <Link to={`/clubes/${l.clube_id}`} className="flex min-h-11 items-center gap-2 px-3">
              <span className="w-6 shrink-0 text-slate-400 tabular-nums">{l.posicao}</span>
              <Escudo id={l.clube_id} />
              <span className="min-w-0 flex-1 truncate">{l.nome}</span>
              <span className="shrink-0 text-xs text-slate-400 tabular-nums">{l.jogos} {l.jogos === 1 ? 'jogo' : 'jogos'}</span>
              <b className="w-12 shrink-0 text-right tabular-nums">{l.pontos} pts</b>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}

function Artilheiros({ linhas, meuClubeId }) {
  return (
    <section>
      <SectionTitle className="mb-2" direita={<Link to="/liga?aba=chuteira" className={verMais}>Ver todos</Link>}>
        Artilheiros
      </SectionTitle>
      <ol className="divide-y divide-slate-800 overflow-hidden rounded-xl border border-slate-800 bg-slate-900 text-sm">
        {linhas.map((l) => (
          <li key={l.jogador_id} className={l.clube_id === meuClubeId ? 'bg-sky-950/70 font-semibold' : ''}>
            <Link to={`/jogadores?jogador=${l.jogador_id}`} className="flex min-h-11 items-center gap-2 px-3">
              <span className="w-6 shrink-0 text-slate-400 tabular-nums">{l.pos}</span>
              <BandeiraJogador id={l.jogador_id} />
              <span className="min-w-0 flex-1 truncate">
                {l.jogador} <span className="text-xs font-normal text-slate-400">{l.clube}</span>
              </span>
              <b className="shrink-0 tabular-nums">{l.gols} {l.gols === 1 ? 'gol' : 'gols'}</b>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}

// Tela inicial (/): roda de acesso com o meu clube no centro e o que está acontecendo na liga
export default function Inicio() {
  const { usuario } = useAuth()
  const { recebidas } = usePendencias()
  const usuarioId = usuario.id
  const buscar = useCallback(async () => ({ data: await buscarInicio(usuarioId) }), [usuarioId])
  const { dados, erro, recarregar } = useConsulta(buscar, { manter: true })

  if (!dados) {
    // A roda aparece na hora, sem esperar o banco
    return (
      <section className="space-y-4">
        <h2 className="sr-only">Início</h2>
        {erro && <Erro erro={erro} aoTentar={recarregar} />}
        <RodaInicio itens={acessos(true, recebidas)} cor={corDaLiga()}>{!erro && <Carregando />}</RodaInicio>
      </section>
    )
  }

  const { temporadaId, meuClube, porId, destaques, resultados, tabela, artilheiros } = dados
  const colunas = destaques.length > 0 ? 'lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr] lg:gap-6' : ''
  return (
    <section className={`space-y-5 lg:space-y-0 ${colunas}`}>
      <h2 className="sr-only">Início</h2>
      <div className="space-y-4 lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start lg:gap-6 lg:space-y-0">
        <div className="space-y-2">
          <RodaInicio itens={acessos(Boolean(meuClube), recebidas)} cor={corDaLiga(meuClube?.superliga_id)}>
            {meuClube ? <MeuClubeNoCentro clube={meuClube} /> : <SemClubeNoCentro />}
          </RodaInicio>
          {resultados.length > 0 && (
            <div className="flex justify-center">
              <UltimosResultados resultados={resultados} />
            </div>
          )}
        </div>
        <div className="min-w-0 space-y-4">
        {!meuClube && <SemClube />}
        <AvisoVendaClube />
        {recebidas > 0 && (
          <Link to="/mercado?aba=propostas" className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-emerald-400/60 bg-emerald-950 px-3 text-sm font-semibold text-emerald-400">
            {recebidas === 1 ? '1 proposta espera sua resposta' : `${recebidas} propostas esperam sua resposta`}
            <ChevronRight aria-hidden="true" className="size-5 shrink-0" />
          </Link>
        )}
        <AlertasDoClube />
        <AvisoMercado />
        </div>
      </div>
      {destaques.length > 0 && (
        <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <DestaquesNoticias itens={destaques} nomes={porId} direita={<Link to="/noticias" className={verMais}>Ver todas</Link>} />
        </div>
      )}
      <div className={`min-w-0 space-y-5 lg:col-start-1 lg:space-y-6 ${destaques.length > 0 ? '' : 'lg:mt-6'}`}>
      <div className={`min-w-0 space-y-5 lg:grid lg:items-start lg:gap-6 lg:space-y-0 ${tabela.length > 0 && artilheiros.length > 0 ? 'lg:grid-cols-2' : ''}`}>
        {tabela.length > 0 && <MiniTabela clube={meuClube} tabela={tabela} />}
        {artilheiros.length > 0 && <Artilheiros linhas={artilheiros} meuClubeId={meuClube?.id} />}
      </div>
        {meuClube && temporadaId && <JogosDoClube key={`${meuClube.id}-${temporadaId}`} clubeId={meuClube.id} temporadaId={temporadaId} nomes={porId} />}
      </div>
    </section>
  )
}
