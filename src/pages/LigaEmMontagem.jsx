// Ligas em montagem (44 clubes cada): os elencos que já ficaram prontos no rascunho.
// Só o administrador vê (RPC ligas_em_montagem). Nada daqui está no jogo.
import { ChevronDown, ChevronLeft } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import Bandeira from '../components/Bandeira.jsx'
import { Carregando, Erro } from '../components/Estado.jsx'
import Idade from '../components/Idade.jsx'
import PosBadge from '../components/PosBadge.jsx'
import NotaBadge from '../components/ui/NotaBadge.jsx'
import SectionTitle from '../components/ui/SectionTitle.jsx'
import Tabs from '../components/ui/Tabs.jsx'
import { useEhAdmin } from '../hooks/useEhAdmin.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'

const buscar = () => supabase.rpc('ligas_em_montagem')

const LIGAS = [
  ['sul-americana', 'Sul-Americana'],
  ['transoceanica', 'Transoceânica'],
]

const PAISES = [
  ['br', 'Brasil'],
  ['ar', 'Argentina'],
  ['co', 'Colômbia'],
  ['cl', 'Chile'],
  ['py', 'Paraguai'],
  ['ec', 'Equador'],
  ['uy', 'Uruguai'],
  ['pe', 'Peru'],
  ['bo', 'Bolívia'],
  ['ve', 'Venezuela'],
  ['sa', 'Arábia Saudita'],
  ['mx', 'México'],
  ['us', 'Estados Unidos'],
  ['ca', 'Canadá'],
  ['za', 'África do Sul'],
  ['ae', 'Emirados Árabes'],
  ['kr', 'Coreia do Sul'],
  ['cn', 'China'],
  ['au', 'Austrália'],
]
const SETORES = [
  ['Goleiros', ['GK']],
  ['Defesa', ['CB', 'LB', 'RB', 'LWB', 'RWB']],
  ['Meio-campo', ['CDM', 'CM', 'CAM', 'LM', 'RM']],
  ['Ataque', ['LW', 'RW', 'ST', 'CF', 'SS']],
]

const umaCasa = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })

const SERIES = [
  [1, 'Série A'],
  [2, 'Série B'],
  [3, 'Série C'],
]

// Média dos 11 melhores (a lista vem da maior nota para a menor)
function mediaDosOnze(elenco) {
  const onze = elenco.slice(0, 11)
  return onze.length ? onze.reduce((s, j) => s + Number(j.nota), 0) / onze.length : 0
}

function Elenco({ elenco }) {
  return SETORES.map(([titulo, posicoes]) => {
    const lista = elenco.filter((j) => posicoes.includes(j.posicao))
    if (!lista.length) return null
    return (
      <div key={titulo} className="border-t border-slate-800 px-3 py-2">
        <p className="mb-1 text-xs font-semibold text-slate-500">{titulo}</p>
        <ul className="space-y-1.5">
          {lista.map((j) => (
            <li key={j.nome} className="flex items-center gap-2 text-sm">
              <NotaBadge nota={j.nota} className="size-8 text-base" />
              <PosBadge pos={j.posicao} />
              <span className="min-w-0 flex-1 truncate">
                <Bandeira codigo={j.cod} className="mr-1.5" />
                {j.nome}
              </span>
              <Idade idade={j.idade} posicao={j.posicao} />
            </li>
          ))}
        </ul>
      </div>
    )
  })
}

// posicao: lugar na série, só na visão por série
function Clube({ clube, posicao }) {
  const [aberto, setAberto] = useState(false)
  const total = clube.elenco.length
  if (!total)
    return (
      <li className="flex min-h-14 items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2">
        <span className="min-w-0 flex-1 truncate font-medium text-slate-300">{clube.nome}</span>
        <span className="shrink-0 text-right text-xs text-slate-500">
          {clube.forca && <span className="block text-slate-300">Força {clube.forca} no FC 27</span>}
          Sem elenco ainda
        </span>
      </li>
    )
  return (
    <li className="overflow-hidden rounded-xl border border-emerald-400/40 bg-slate-900">
      <button type="button" onClick={() => setAberto((a) => !a)} aria-expanded={aberto} className="flex min-h-14 w-full items-center gap-3 px-3 py-2 text-left">
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">
            {posicao && <span className="mr-1.5 text-slate-500 tabular-nums">{posicao}º</span>}
            {posicao && <Bandeira codigo={clube.pais} className="mr-1.5" />}
            {clube.nome}
          </span>
          <span className="block text-xs text-slate-400">
            {total} {total === 1 ? 'jogador' : 'jogadores'} · média dos 11 melhores {umaCasa.format(mediaDosOnze(clube.elenco))}
          </span>
        </span>
        <ChevronDown aria-hidden="true" className={`size-4 shrink-0 text-slate-400 transition-transform ${aberto ? 'rotate-180' : ''}`} />
      </button>
      {aberto && <Elenco elenco={clube.elenco} />}
    </li>
  )
}

export default function LigaEmMontagem() {
  const { admin, carregando: vendoAdmin } = useEhAdmin()
  const { dados, erro, carregando, recarregar } = useConsulta(buscar)
  const [params, setParams] = useSearchParams() // ?liga=transoceanica
  const [escolhida, setEscolhida] = useState('serie')
  if (vendoAdmin) return <Carregando />
  if (!admin) return <Navigate to="/clubes" replace />

  const [chave, nomeDaLiga] = LIGAS.find(([k]) => k === params.get('liga')) ?? LIGAS[0]
  const clubes = (dados ?? []).filter((c) => c.liga === `Liga ${nomeDaLiga}`)
  // Enquanto a divisão não estiver gravada no banco, só a visão por país
  const temSerie = clubes.some((c) => c.serie)
  const visao = temSerie ? escolhida : 'pais'
  const prontos = clubes.filter((c) => c.elenco.length).length
  return (
    <section>
      <Link to="/clubes" className="mb-1 inline-flex min-h-10 items-center gap-1 text-sm text-slate-400">
        <ChevronLeft aria-hidden="true" className="size-4" />
        Clubes
      </Link>
      <Tabs className="mb-2" opcoes={LIGAS} ativa={chave} aoMudar={(k) => setParams({ liga: k }, { replace: true })} />
      <h2 className="text-xl font-semibold">Liga {nomeDaLiga}</h2>
      {carregando ? (
        <Carregando />
      ) : erro ? (
        <Erro erro={erro} aoTentar={recarregar} />
      ) : (
        <>
          <p className="mt-1 text-sm text-slate-400">
            Em montagem: {prontos} de {clubes.length} clubes com elenco. Ainda não entrou no jogo, e só você vê esta tela.
          </p>
          <div aria-hidden="true" className="mt-3 h-1 overflow-hidden rounded-full bg-slate-800">
            <div className="h-full rounded-full bg-emerald-400" style={{ width: `${clubes.length ? (prontos / clubes.length) * 100 : 0}%` }} />
          </div>
          {temSerie && <Tabs className="mt-4" opcoes={[['serie', 'Por série'], ['pais', 'Por país']]} ativa={visao} aoMudar={setEscolhida} />}
          {visao === 'serie' &&
            SERIES.map(([n, serie]) => {
              const lista = clubes.filter((c) => c.serie === n).sort((a, b) => mediaDosOnze(b.elenco) - mediaDosOnze(a.elenco) || a.nome.localeCompare(b.nome))
              if (!lista.length) return null
              return (
                <div key={n}>
                  <SectionTitle className="mt-5 mb-2">
                    {serie} ({lista.length})
                  </SectionTitle>
                  <ul className="space-y-2 lg:grid lg:grid-cols-2 lg:items-start lg:gap-3 lg:space-y-0">
                    {lista.map((c, i) => (
                      <Clube key={c.nome} clube={c} posicao={i + 1} />
                    ))}
                  </ul>
                </div>
              )
            })}
          {visao === 'pais' && PAISES.map(([cod, pais]) => {
            const lista = clubes.filter((c) => c.pais === cod).sort((a, b) => (b.elenco.length > 0) - (a.elenco.length > 0) || a.nome.localeCompare(b.nome))
            if (!lista.length) return null
            return (
              <div key={cod}>
                <SectionTitle className="mt-5 mb-2">
                  <Bandeira codigo={cod} className="mr-2" />
                  {pais} ({lista.length})
                </SectionTitle>
                <ul className="space-y-2 lg:grid lg:grid-cols-2 lg:items-start lg:gap-3 lg:space-y-0">
                  {lista.map((c) => (
                    <Clube key={c.nome} clube={c} />
                  ))}
                </ul>
              </div>
            )
          })}
        </>
      )}
    </section>
  )
}
