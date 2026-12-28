// Tela PROVISÓRIA: quais clubes e elencos já foram adicionados em cada superliga. Só visualização.
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Bandeira, { BandeiraClube } from '../components/Bandeira.jsx'
import { Carregando, Erro, Vazio } from '../components/Estado.jsx'
import FolhaInferior from '../components/FolhaInferior.jsx'
import SectionTitle from '../components/ui/SectionTitle.jsx'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import PosBadge from '../components/PosBadge.jsx'

const buscarEstrutura = () => supabase.rpc('estrutura_superligas')

// [campo, sigla]
const HABILIDADES = [
  ['ritmo', 'RIT'],
  ['finalizacao', 'FIN'],
  ['passe', 'PAS'],
  ['drible', 'DRI'],
  ['defesa', 'DEF'],
  ['fisico', 'FIS'],
]

const formatoForca = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })
const textoForca = (forca) => (forca === null || forca === undefined ? '—' : formatoForca.format(Number(forca)))

const somar = (lista, campo) => lista.reduce((total, item) => total + Number(item[campo] ?? 0), 0)

function CartaoSuperliga({ superliga, aoAbrir }) {
  const preenchidas = somar(superliga.series ?? [], 'preenchidas')
  const vagas = somar(superliga.series ?? [], 'vagas')
  const pct = vagas ? Math.min(100, (preenchidas / vagas) * 100) : 0

  return (
    <button
      type="button"
      onClick={aoAbrir}
      className="block w-full rounded-xl border border-slate-800 bg-slate-900 p-4 text-left active:bg-slate-800"
    >
      <span className="flex items-center gap-3">
        <span className="min-w-0 flex-1 truncate font-medium">{superliga.nome}</span>
        <span className="shrink-0 text-sm text-slate-400 tabular-nums">
          {preenchidas}/{vagas} clubes
        </span>
        <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-slate-500" />
      </span>
      <span aria-hidden="true" className="mt-3 block h-1 overflow-hidden rounded-full bg-slate-800">
        <span className="block h-full rounded-full bg-emerald-400" style={{ width: `${pct}%` }} />
      </span>
    </button>
  )
}

function LinhaClube({ clube, aoAbrir }) {
  const ficticio = clube.nome_ficticio !== clube.nome ? clube.nome_ficticio : null

  return (
    <button type="button" onClick={() => aoAbrir(clube)} className="flex w-full items-center gap-3 px-3 py-2.5 text-left active:bg-slate-800">
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">
          <BandeiraClube id={clube.id} className="mr-1.5" />
          {clube.nome}
        </span>
        {ficticio && <span className="block truncate text-xs text-slate-500">{ficticio}</span>}
        <span className="block truncate text-xs text-slate-400">
          {[clube.pais, `${clube.elenco ?? 0} jogadores`].filter(Boolean).join(' · ')}
        </span>
        {clube.dono && (
          <span className="mt-1 inline-block rounded bg-emerald-400/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-400">
            dono: {clube.dono}
          </span>
        )}
      </span>
      <span className="shrink-0 text-center">
        <span className="font-display block text-xl font-bold tabular-nums">{textoForca(clube.forca)}</span>
        <span className="text-[10px] text-slate-500">força</span>
      </span>
    </button>
  )
}

function Serie({ serie, aberta, aoAlternar, aoAbrirClube }) {
  const clubes = serie.clubes ?? []
  const livres = Math.max(0, serie.vagas - clubes.length)

  return (
    <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
      <button type="button" onClick={aoAlternar} aria-expanded={aberta} className="flex min-h-12 w-full items-center gap-3 px-3 text-left">
        <span className="font-display min-w-0 flex-1 text-base font-bold tracking-wide uppercase">
          {serie.nome} — {serie.preenchidas}/{serie.vagas}
        </span>
        <ChevronDown aria-hidden="true" className={`size-4 shrink-0 text-slate-400 transition-transform ${aberta ? 'rotate-180' : ''}`} />
      </button>
      {aberta && (
        <ul className="divide-y divide-slate-800 border-t border-slate-800">
          {clubes.map((clube) => (
            <li key={clube.id}>
              <LinhaClube clube={clube} aoAbrir={aoAbrirClube} />
            </li>
          ))}
          {Array.from({ length: livres }, (_, i) => (
            <li key={`livre-${i}`} className="px-3 py-2.5 text-sm text-slate-600 italic">
              vaga livre
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function TabelaElenco({ jogadores }) {
  const temGoleiro = jogadores.some((j) => j.posicao === 'GK')

  return (
    <>
      <p className="text-xs text-slate-400">
        {jogadores.length} {jogadores.length === 1 ? 'jogador' : 'jogadores'}
      </p>
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[29rem] text-sm">
          <thead>
            <tr className="text-[10px] text-slate-500 uppercase">
              <th className="py-1 pr-2 text-left font-medium">Pos</th>
              <th className="py-1 pr-2 text-left font-medium">Jogador</th>
              <th className="px-1 py-1 text-right font-medium">Idade</th>
              <th className="px-1 py-1 text-right font-medium">Nota</th>
              {HABILIDADES.map(([campo, sigla]) => (
                <th key={campo} className="px-1 py-1 text-right font-medium">
                  {sigla}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {jogadores.map((j) => (
              <tr key={j.jogador_id}>
                <td className="py-1.5 pr-2"><PosBadge pos={j.posicao} /></td>
                <td className="py-1.5 pr-2 whitespace-nowrap">
                  <Bandeira codigo={j.nacionalidade_cod} pais={j.nacionalidade} className="mr-1.5" />
                  {j.nome}
                </td>
                <td className="px-1 py-1.5 text-right text-xs text-slate-400 tabular-nums">{j.idade ?? '—'}</td>
                <td className="px-1 py-1.5 text-right font-bold tabular-nums">{j.nota ?? '—'}</td>
                {HABILIDADES.map(([campo]) => (
                  <td key={campo} className="px-1 py-1.5 text-right text-xs text-slate-400 tabular-nums">
                    {j[campo] ?? '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {temGoleiro && (
        <p className="text-[11px] text-slate-500">
          Goleiros (GK): as colunas valem Mergulho, Manejo, Chute, Reflexos, Velocidade e Posicionamento.
        </p>
      )}
    </>
  )
}

function Elenco({ clube, aoFechar }) {
  const buscar = useCallback(() => supabase.rpc('estrutura_elenco', { p_clube: clube.id }), [clube.id])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar)

  let conteudo
  if (carregando) conteudo = <Carregando />
  else if (erro) conteudo = <Erro erro={erro} aoTentar={recarregar} />
  else if (!dados?.length) conteudo = <Vazio>Este clube ainda não tem jogadores.</Vazio>
  else conteudo = <TabelaElenco jogadores={dados} />

  return (
    <FolhaInferior titulo={clube.nome} aoFechar={aoFechar}>
      {conteudo}
      {/* No celular a barra inferior fica por cima da folha: este espaço libera as últimas linhas */}
      <div aria-hidden="true" className="h-14 lg:hidden" />
    </FolhaInferior>
  )
}

export default function ClubesInseridos() {
  const { dados, erro, carregando, recarregar } = useConsulta(buscarEstrutura)
  // A superliga aberta fica na URL (?liga=id): o botão voltar do celular funciona
  const [params, setParams] = useSearchParams()
  const [abertas, setAbertas] = useState({}) // "idDaLiga-serie" -> true
  const [clube, setClube] = useState(null)
  const fechar = useCallback(() => setClube(null), [])

  const superligas = dados?.superligas ?? []
  const semLiga = dados?.sem_liga ?? []
  const superliga = superligas.find((s) => String(s.id) === params.get('liga'))

  function abrirSuperliga(id) {
    setParams({ liga: String(id) })
    window.scrollTo(0, 0)
  }

  let conteudo
  if (carregando) conteudo = <Carregando />
  else if (erro) conteudo = <Erro erro={erro} aoTentar={recarregar} />
  else if (superliga) {
    conteudo = (
      <>
        <SectionTitle className="mt-2 mb-3">{superliga.nome}</SectionTitle>
        <div className="space-y-2">
          {(superliga.series ?? []).map((serie) => {
            const chave = `${superliga.id}-${serie.serie}`
            return (
              <Serie
                key={chave}
                serie={serie}
                aberta={Boolean(abertas[chave])}
                aoAlternar={() => setAbertas((a) => ({ ...a, [chave]: !a[chave] }))}
                aoAbrirClube={setClube}
              />
            )
          })}
        </div>
      </>
    )
  } else {
    conteudo = (
      <>
        {superligas.length ? (
          <ul className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">
            {superligas.map((s) => (
              <li key={s.id}>
                <CartaoSuperliga superliga={s} aoAbrir={() => abrirSuperliga(s.id)} />
              </li>
            ))}
          </ul>
        ) : (
          <Vazio>Nenhuma superliga cadastrada.</Vazio>
        )}

        <SectionTitle className="mt-6 mb-2">Clubes sem liga ({semLiga.length})</SectionTitle>
        <p className="mb-2 text-xs text-slate-500">Estão no jogo, mas não constam no cadastro das 352.</p>
        {semLiga.length ? (
          <ul className="divide-y divide-slate-800 overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
            {semLiga.map((c) => (
              <li key={c.id}>
                <LinhaClube clube={c} aoAbrir={setClube} />
              </li>
            ))}
          </ul>
        ) : (
          <Vazio>Nenhum clube sem liga.</Vazio>
        )}
      </>
    )
  }

  return (
    <section>
      <Link
        to={superliga ? '/clubes/inseridos' : '/clubes'}
        className="mb-1 inline-flex min-h-10 items-center gap-1 text-sm text-slate-400"
      >
        <ChevronLeft aria-hidden="true" className="size-4" />
        {superliga ? 'Superligas' : 'Clubes'}
      </Link>
      <h2 className="mb-3 text-xl font-semibold">Clubes inseridos</h2>
      {conteudo}
      {clube && <Elenco clube={clube} aoFechar={fechar} />}
    </section>
  )
}
