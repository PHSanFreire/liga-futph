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

function Linha({ p, rotulo, meuClubeId, valor, unidade = 'pontos' }) {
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
        <span className="block text-[10px] text-slate-500">{valor != null ? unidade : 'média'}</span>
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

// Corrida de prêmios de uma competição só (RPC premios_competicao).
// alcance: { p_superliga, p_nivel } ou { p_copa }
function DaCompeticao({ temporadaId, alcance, nome, meuClubeId, versao }) {
  const { p_superliga, p_nivel, p_copa } = alcance
  const buscar = useCallback(
    async () => ({ ...(await supabase.rpc('premios_competicao', { p_temporada: temporadaId, p_superliga, p_nivel, p_copa })), versao }),
    [temporadaId, p_superliga, p_nivel, p_copa, versao],
  )
  const { dados, erro, carregando, recarregar } = useConsulta(buscar, { manter: true })
  if (carregando) return <Carregando />
  if (!dados) return <Erro erro={erro} aoTentar={recarregar} />
  if (dados.premios.length === 0) return <Vazio>{dados.encerrada ? 'Sem dados guardados desta competição.' : 'A corrida começa depois dos primeiros jogos.'}</Vazio>

  const de = (tipo) => dados.premios.filter((p) => p.tipo === tipo)
  const [melhor] = de('melhor')
  const [artilheiro] = de('artilheiro')
  const lista = (titulo, tipo, valor) =>
    de(tipo).length > 0 && (
      <>
        <SectionTitle>{titulo}</SectionTitle>
        <Lista>{de(tipo).map((p) => <Linha key={p.pos} p={p} rotulo={tipo === 'selecao' ? null : p.pos} valor={valor?.(p)} unidade="gols" meuClubeId={meuClubeId} />)}</Lista>
      </>
    )
  return (
    <>
      <p className="mb-3 text-xs text-slate-400">
        {dados.encerrada ? `Quem foi melhor: ${nome}.` : `Se acabasse hoje: ${nome}.`} Conta só os jogos daqui; quem jogou pouco não concorre.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Vencedor p={melhor} titulo="Melhor jogador" detalhe={melhor && `Média ${textoDaNota(melhor.media)} · ${jogosEGols(melhor)}`} />
        <Vencedor p={artilheiro} titulo="Artilheiro" detalhe={artilheiro && jogosEGols(artilheiro)} />
      </div>
      <div className="xl:grid xl:grid-cols-2 xl:items-start xl:gap-x-5">
        <div>
          {lista('Melhor jogador: os 10 primeiros', 'melhor')}
          {lista('Artilheiros', 'artilheiro', (p) => p.gols)}
        </div>
        <div>
          {lista('Melhor goleiro', 'goleiro')}
          {lista('Melhor jovem, até 21 anos', 'jovem')}
          {lista('Seleção da competição', 'selecao')}
        </div>
      </div>
    </>
  )
}

// Prêmios no painel da roda: a corrida da competição aberta ou a geral, com todas as ligas
export function PremiosDoPainel({ alcance, nome, ...geral }) {
  const [visao, setVisao] = useState('daqui')
  return (
    <>
      <div role="group" aria-label="Prêmios de onde" className="mb-3 grid grid-cols-2 rounded-xl border border-slate-700 bg-slate-900 p-1">
        {[['daqui', 'Esta competição'], ['tudo', 'Todas as ligas']].map(([chave, rotulo]) => (
          <button
            key={chave}
            type="button"
            aria-pressed={visao === chave}
            onClick={() => setVisao(chave)}
            className={`min-h-10 rounded-lg text-sm font-semibold ${visao === chave ? 'bg-emerald-400 text-slate-950' : 'text-slate-400 hover:text-slate-100'}`}
          >
            {rotulo}
          </button>
        ))}
      </div>
      {visao === 'tudo' ? (
        <Premios {...geral} />
      ) : (
        <DaCompeticao temporadaId={geral.temporadaId} alcance={alcance} nome={nome} meuClubeId={geral.meuClubeId} versao={geral.versao} />
      )}
    </>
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
