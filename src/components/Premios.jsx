import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { nomesDosPremios, textoDaNota } from '../lib/premios.js'
import { supabase } from '../lib/supabase.js'
import { nomeCurto, nomeDaSerie } from '../lib/superligas.js'
import { useConsulta } from '../lib/useConsulta.js'
import { BandeiraJogador } from './Bandeira.jsx'
import Escudo from './Escudo.jsx'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import PosBadge from './PosBadge.jsx'
import Card from './ui/Card.jsx'
import SectionTitle from './ui/SectionTitle.jsx'
import Tabs from './ui/Tabs.jsx'

const pontos = (n) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 1 })
const jogosEGols = (p) => [`${p.jogos} jogos`, p.gols > 0 && `${p.gols} ${p.gols === 1 ? 'gol' : 'gols'}`, p.assistencias > 0 && `${p.assistencias} assist.`].filter(Boolean).join(' · ')

function Linha({ p, rotulo, meuClubeId, valor }) {
  return (
    <li className={`flex items-center gap-3 px-3 py-2.5 ${p.clube_id === meuClubeId ? 'bg-sky-950/70' : ''}`}>
      {rotulo != null && <span className="font-display w-6 shrink-0 text-center text-lg font-bold text-slate-500 tabular-nums">{rotulo}</span>}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-sm font-medium">
            <BandeiraJogador id={p.jogador_id} className="mr-1.5" />
            <Link to={`/jogadores?jogador=${p.jogador_id}`}>{p.jogador}</Link>
          </span>
          <PosBadge pos={p.posicao} className="shrink-0" />
        </span>
        <span className="block truncate text-xs text-slate-400">
          <Escudo id={p.clube_id} className="mr-1 size-[1.35em] align-middle" />
          <Link to={`/clubes/${p.clube_id}`}>{p.clube}</Link>
          <span className="text-slate-500"> · {jogosEGols(p)}</span>
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span className="font-display block text-lg leading-tight font-bold text-emerald-400 tabular-nums">{valor ?? textoDaNota(p.media)}</span>
        <span className="block text-[10px] text-slate-500">{valor != null ? 'pontos' : 'média'}</span>
      </span>
    </li>
  )
}

const Lista = ({ children }) => <ul className="divide-y divide-slate-800 overflow-hidden rounded-xl border border-slate-800 bg-slate-900">{children}</ul>

function Vencedor({ p, titulo, detalhe }) {
  if (!p) return null
  return (
    <Card className="p-4 text-center">
      <p className="text-xs tracking-widest text-amber-300 uppercase">{titulo}</p>
      <p className="font-display mt-1 text-2xl font-bold break-words">
        <BandeiraJogador id={p.jogador_id} className="mr-2" />
        <Link to={`/jogadores?jogador=${p.jogador_id}`}>{p.jogador}</Link>
      </p>
      <p className="text-sm text-slate-400">
        <Escudo id={p.clube_id} className="mr-1 size-[1.35em] align-middle" />
        {p.clube}
      </p>
      <p className="mt-1 text-xs text-slate-500">{detalhe}</p>
    </Card>
  )
}

const ABAS = [
  ['principais', 'Principais'],
  ['selecao', 'Seleção do Ano'],
  ['ligas', 'Ligas e copas'],
]

// Prêmios individuais da temporada (RPC premios_temporada). Com a temporada em andamento, é a corrida até agora.
export default function Premios({ temporadaId, superligas, meuClubeId, versao }) {
  const [aba, setAba] = useState('principais')
  const buscar = useCallback(async () => ({ ...(await supabase.rpc('premios_temporada', { p_temporada: temporadaId })), versao }), [temporadaId, versao])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar, { manter: true })

  if (carregando) return <Carregando />
  if (!dados) return <Erro erro={erro} aoTentar={recarregar} />
  if (dados.premios.length === 0) return <Vazio>Os prêmios aparecem depois dos primeiros jogos da temporada.</Vazio>

  const de = (tipo) => dados.premios.filter((p) => p.tipo === tipo)
  const bola = de('bola_ouro')
  const chuteira = de('chuteira_ouro')
  const comum = { meuClubeId }

  return (
    <>
      <p className="mb-3 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-400">
        {dados.encerrada
          ? 'Prêmios da temporada encerrada. Quem ganha passa a valer mais e a pedir salário maior.'
          : 'Se a temporada acabasse hoje, seria assim. Os prêmios só são entregues no fim, e títulos ainda contam pontos.'}
      </p>
      <Tabs opcoes={ABAS} ativa={aba} aoMudar={setAba} />

      {aba === 'principais' && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Vencedor p={bola[0]} titulo={nomesDosPremios.bola_ouro} detalhe={bola[0] && `Média ${textoDaNota(bola[0].media)} · ${jogosEGols(bola[0])}`} />
            <Vencedor p={chuteira[0]} titulo={nomesDosPremios.chuteira_ouro} detalhe={chuteira[0] && `${chuteira[0].gols} gols · ${pontos(chuteira[0].pontos)} pontos`} />
          </div>
          <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-5">
            <div>
              <SectionTitle>Bola de Ouro: os 10 primeiros</SectionTitle>
              <Lista>{bola.map((p) => <Linha key={p.pos} p={p} rotulo={p.pos} {...comum} />)}</Lista>
              <p className="mt-2 text-xs text-slate-500">Conta a média das notas, a força da liga, a série e os títulos. Por isso a maior média nem sempre vence.</p>
            </div>
            <div>
              <SectionTitle>Chuteira de Ouro</SectionTitle>
              <Lista>{chuteira.map((p) => <Linha key={p.pos} p={p} rotulo={p.pos} valor={pontos(p.pontos)} {...comum} />)}</Lista>
              <SectionTitle>Melhor goleiro</SectionTitle>
              <Lista>{de('goleiro').map((p) => <Linha key={p.pos} p={p} rotulo={p.pos} {...comum} />)}</Lista>
              <SectionTitle>Melhor jovem, até 21 anos</SectionTitle>
              <Lista>{de('jovem').map((p) => <Linha key={p.pos} p={p} rotulo={p.pos} {...comum} />)}</Lista>
            </div>
          </div>
        </>
      )}

      {aba === 'selecao' && <Lista>{de('selecao').map((p) => <Linha key={p.pos} p={p} {...comum} />)}</Lista>}

      {aba === 'ligas' && (
        <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-5">
          <div>
            <SectionTitle className="mb-2">Melhor de cada copa</SectionTitle>
            <Lista>
              {de('copa').sort((a, b) => (a.copa_codigo === 'nacional') - (b.copa_codigo === 'nacional')).map((p) => (
                <li key={p.copa_id}>
                  <p className="px-3 pt-2 text-xs font-semibold text-amber-300">{p.copa}</p>
                  <ul><Linha p={p} {...comum} /></ul>
                </li>
              ))}
            </Lista>
          </div>
          <div>
            {[1, 2, 3].map((nivel) => (
              <div key={nivel}>
                <SectionTitle className={nivel === 1 ? 'mt-5 mb-2 lg:mt-0' : undefined}>{nomeDaSerie(nivel)}</SectionTitle>
                <Lista>
                  {de('liga').filter((p) => p.nivel === nivel).map((p) => (
                    <li key={p.superliga_id}>
                      <p className="px-3 pt-2 text-xs font-semibold text-amber-300">{nomeCurto(superligas.find((s) => s.id === p.superliga_id))}</p>
                      <ul><Linha p={p} {...comum} /></ul>
                    </li>
                  ))}
                </Lista>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  )
}
