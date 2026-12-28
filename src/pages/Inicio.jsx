import { Briefcase, CalendarDays, ChevronRight, Coins, Lightbulb, Newspaper, Search, Shield, Sprout, Star, Trophy, UserPlus, Users } from 'lucide-react'
import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import AlertasDoClube from '../components/AlertasDoClube.jsx'
import AvisoMercado from '../components/AvisoMercado.jsx'
import AvisoVendaClube from '../components/AvisoVendaClube.jsx'
import { BandeiraClube, BandeiraJogador } from '../components/Bandeira.jsx'
import DestaquesNoticias from '../components/DestaquesNoticias.jsx'
import Escudo from '../components/Escudo.jsx'
import { Carregando, Erro } from '../components/Estado.jsx'
import JogosDoClube from '../components/JogosDoClube.jsx'
import Odds from '../components/Odds.jsx'
import SemClube from '../components/SemClube.jsx'
import UltimosResultados from '../components/UltimosResultados.jsx'
import Card from '../components/ui/Card.jsx'
import SectionTitle from '../components/ui/SectionTitle.jsx'
import { useAuth } from '../contexts/auth.js'
import { useLiga } from '../contexts/liga.js'
import { usePendencias } from '../contexts/pendencias.js'
import { useSuperligas } from '../hooks/useSuperligas.js'
import { moeda } from '../lib/formato.js'
import { buscarInicio, recorteDaTabela } from '../lib/inicio.js'
import { dataHoraJogo } from '../lib/partidas.js'
import { useConsulta } from '../lib/useConsulta.js'

// Doze quadros: fecham a grade com 3, 4 ou 6 por linha
const quadros = (temClube) => [
  ['/meu-clube', 'Meu Clube', Star],
  ['/liga', 'Competições', Trophy],
  ['/mercado', 'Mercado', Briefcase, true],
  ['/jogos', 'Jogos', CalendarDays],
  temClube ? ['/mercado?aba=sugestoes', 'Contratar', UserPlus] : ['/escolher-clube', 'Escolher clube', UserPlus],
  ['/clubes', 'Clubes', Shield],
  ['/jogadores', 'Jogadores', Search],
  ['/noticias', 'Notícias', Newspaper],
  ['/mercado?aba=treinadores', 'Comissão', Users],
  ['/base', 'Base', Sprout],
  ['/carteira', 'Carteira', Coins],
  ['/dicas', 'Dicas', Lightbulb],
]

function Grade({ temClube, recebidas }) {
  return (
    <nav aria-label="Acesso rápido">
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6 lg:gap-3">
        {quadros(temClube).map(([para, rotulo, Icone, comSelo]) => (
          <li key={para}>
            <Link
              to={para}
              className="relative flex min-h-22 flex-col items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-1 text-center text-xs font-semibold text-slate-200 transition-colors hover:border-emerald-400/60 lg:min-h-24 lg:text-sm"
            >
              <span className="flex size-10 items-center justify-center rounded-lg bg-emerald-400/10 text-emerald-400">
                <Icone aria-hidden="true" className="size-6" />
              </span>
              {rotulo}
              {comSelo && recebidas > 0 && (
                <span
                  aria-label={`${recebidas} esperando resposta`}
                  className="absolute top-2 right-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-400 px-1.5 text-[11px] leading-none font-bold text-slate-950 tabular-nums"
                >
                  {recebidas > 99 ? '99+' : recebidas}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

// Meu clube em um cartão: posição, saldo, próximo jogo e últimos resultados
function ResumoDoClube({ clube, posicao, proximo, resultados, porId }) {
  const { textoDoClube } = useSuperligas()
  const emCasa = proximo?.mandante_id === clube.id
  const adversarioId = emCasa ? proximo?.visitante_id : proximo?.mandante_id
  return (
    <Card className="p-3 lg:p-4">
      <div className="lg:grid lg:grid-cols-2 lg:gap-6">
        <Link to="/meu-clube" className="flex items-center gap-3">
          <Escudo id={clube.id} className="size-12" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-lg font-bold">
              <BandeiraClube id={clube.id} className="mr-2" />
              {clube.nome}
            </span>
            <span className="block truncate text-xs text-slate-400">
              {posicao && <b className="text-slate-200">{posicao}º lugar</b>}
              {posicao && ' · '}
              {textoDoClube(clube)}
            </span>
            <span className="block text-xs text-slate-400">
              Saldo <b className="text-slate-200 tabular-nums">{moeda(clube.saldo)}</b>
            </span>
          </span>
          <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-slate-500 lg:hidden" />
        </Link>
        <div className="mt-3 border-t border-slate-800 pt-3 lg:mt-0 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
          {proximo ? (
            <p className="text-sm">
              <span className="block text-xs text-slate-400">
                Próximo jogo · {dataHoraJogo(proximo.agendada_para)} · {proximo.rotulo ?? (proximo.fase === 'playoff' ? 'Playoff de acesso' : 'Liga')}
              </span>
              <Link to={`/clubes/${adversarioId}`} className="mt-0.5 flex min-h-8 items-center gap-1.5 font-semibold">
                <span className="shrink-0 font-normal text-slate-400">{emCasa ? 'Em casa contra' : 'Fora contra'}</span>
                <Escudo id={adversarioId} />
                <span className="truncate">{porId.get(adversarioId)?.nome ?? '—'}</span>
              </Link>
            </p>
          ) : (
            <p className="text-sm text-slate-400">Nenhum jogo marcado.</p>
          )}
          <Odds id={proximo?.id} className="mt-1.5" />
          <div className="mt-1.5">
            <UltimosResultados resultados={resultados} />
          </div>
        </div>
      </div>
    </Card>
  )
}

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

// Tela inicial (/): meu clube, grade de acesso e o que está acontecendo na liga
export default function Inicio() {
  const { usuario } = useAuth()
  const { hoje } = useLiga()
  const { recebidas } = usePendencias()
  const usuarioId = usuario.id
  const buscar = useCallback(async () => ({ data: await buscarInicio(usuarioId, hoje) }), [usuarioId, hoje])
  const { dados, erro, recarregar } = useConsulta(buscar, { manter: true })

  if (!dados) {
    // A grade aparece na hora, sem esperar o banco
    return (
      <section className="space-y-4">
        <h2 className="sr-only">Início</h2>
        {erro ? <Erro erro={erro} aoTentar={recarregar} /> : <Carregando />}
        <Grade temClube recebidas={recebidas} />
      </section>
    )
  }

  const { temporadaId, meuClube, porId, destaques, proximo, resultados, tabela, artilheiros } = dados
  const posicao = tabela.find((l) => l.clube_id === meuClube?.id && l.jogos > 0)?.posicao
  const colunas = destaques.length > 0 ? 'lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr] lg:gap-6' : ''
  return (
    <section className={`space-y-5 lg:space-y-0 ${colunas}`}>
      <h2 className="sr-only">Início</h2>
      <div className="space-y-4">
        {meuClube ? <ResumoDoClube clube={meuClube} posicao={posicao} proximo={proximo} resultados={resultados} porId={porId} /> : <SemClube />}
        <AvisoVendaClube />
        {recebidas > 0 && (
          <Link to="/mercado?aba=propostas" className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-emerald-400/60 bg-emerald-950 px-3 text-sm font-semibold text-emerald-400">
            {recebidas === 1 ? '1 proposta espera sua resposta' : `${recebidas} propostas esperam sua resposta`}
            <ChevronRight aria-hidden="true" className="size-5 shrink-0" />
          </Link>
        )}
        <AlertasDoClube />
        <AvisoMercado />
        <Grade temClube={Boolean(meuClube)} recebidas={recebidas} />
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
