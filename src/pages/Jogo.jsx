import { ArrowDownUp, ChevronLeft, Star, Users } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { BandeiraClube, BandeiraJogador } from '../components/Bandeira.jsx'
import CampoDoJogo from '../components/CampoDoJogo.jsx'
import Escudo from '../components/Escudo.jsx'
import { Carregando, Erro, Vazio } from '../components/Estado.jsx'
import HoraReal from '../components/HoraReal.jsx'
import NotaDoJogo from '../components/NotaDoJogo.jsx'
import PosBadge from '../components/PosBadge.jsx'
import SeloDuelo from '../components/SeloDuelo.jsx'
import Card from '../components/ui/Card.jsx'
import SectionTitle from '../components/ui/SectionTitle.jsx'
import Tabs from '../components/ui/Tabs.jsx'
import { useOrigens } from '../contexts/origens.js'
import { comRotuloDeCopa } from '../lib/copas.js'
import { dataHoraJogo, jogada, textoPenaltis } from '../lib/partidas.js'
import { lancesDoJogo, melhorEmCampo, textoDoJogo } from '../lib/resumoDoJogo.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'

const vermelhos = { segundo_amarelo: 'segundo amarelo', impediu_gol: 'impediu um gol', falta_violenta: 'falta violenta', agressao: 'agressão' }
const Ficha = ({ id, nome }) => (
  <Link to={`/jogadores?jogador=${id}`} className="min-w-0">
    <BandeiraJogador id={id} className="mr-1" />
    {nome}
  </Link>
)

function Placar({ jogo }) {
  const time = (id, nome) => (
    <Link to={`/clubes/${id}`} className="flex min-w-0 flex-col items-center gap-1.5 text-center">
      <Escudo id={id} className="size-14" />
      <span className="line-clamp-2 text-sm leading-tight font-semibold">{nome}</span>
    </Link>
  )
  const ocupacao = jogo.capacidade && jogo.publico != null ? Math.min(Math.round((jogo.publico / jogo.capacidade) * 100), 100) : null
  return (
    <Card className="p-4">
      <p className="text-center text-xs font-semibold text-ouro">{jogo.rotulo}</p>
      <SeloDuelo a={jogo.mandante_id} b={jogo.visitante_id} className="mt-2" />
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
        {time(jogo.mandante_id, jogo.mandante)}
        <p className="font-display text-4xl font-bold whitespace-nowrap tabular-nums">{jogada(jogo) ? `${jogo.gols_mandante} x ${jogo.gols_visitante}` : 'x'}</p>
        {time(jogo.visitante_id, jogo.visitante)}
      </div>
      {jogo.vencedor_penaltis_id && (
        <p className="mt-2 text-center text-xs font-medium text-success-400">
          {jogo.vencedor_penaltis_id === jogo.mandante_id ? jogo.mandante : jogo.visitante} venceu {jogo.penaltis_vencedor == null ? '' : 'por '}
          {textoPenaltis(jogo)}
        </p>
      )}
      <p className="mt-3 text-center text-xs text-slate-400">{dataHoraJogo(jogo.hora)}</p>
      {jogo.status === 'agendada' && <HoraReal dia={jogo.dia} hora={jogo.hora} className="mt-0.5 block text-center" />}
      {jogo.publico != null && (
        <p className="mt-1 flex items-center justify-center gap-1.5 text-xs text-slate-400">
          <Users aria-hidden="true" className="size-4 shrink-0" />
          {Number(jogo.publico).toLocaleString('pt-BR')} pessoas{ocupacao != null && ` (${ocupacao === 100 ? 'estádio lotado' : `${ocupacao}% do estádio`})`}
        </p>
      )}
    </Card>
  )
}

// Gols e trocas em ordem de minuto: mandante à esquerda, visitante à direita, minuto no meio
function LinhaDoTempo({ jogo, lances }) {
  if (lances.length === 0) return <Vazio>Sem gols nem trocas.</Vazio>
  return (
    <ol className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
      {lances.map((l) => {
        const casa = l.clube_id === jogo.mandante_id
        const texto =
          l.tipo === 'gol' ? (
            <>
              <p className="text-sm font-semibold break-words">⚽ <Ficha id={l.jogador_id} nome={l.jogador} /></p>
              {l.assistente && <p className="text-xs break-words text-slate-400">passe de <Ficha id={l.assistente_id} nome={l.assistente} /></p>}
            </>
          ) : (
            <>
              <p className="text-xs break-words text-success-400"><span aria-label="Entra">▲</span> <Ficha id={l.entra.jogador_id} nome={l.entra.nome} /></p>
              <p className="text-xs break-words text-red-400"><span aria-label="Sai">▼</span> <Ficha id={l.sai.jogador_id} nome={l.sai.nome ?? '—'} /></p>
            </>
          )
        return (
          <li key={l.chave} className="grid grid-cols-[minmax(0,1fr)_3.5rem_minmax(0,1fr)] items-center gap-2 px-3 py-2.5">
            <div className="text-right">{casa && texto}</div>
            <div className="text-center">
              <p className="font-display text-sm font-bold text-slate-400 tabular-nums">{l.minuto}&#39;</p>
              {l.placar && <p className="font-display text-base leading-tight font-bold whitespace-nowrap text-emerald-400 tabular-nums">{l.placar}</p>}
            </div>
            <div>{!casa && texto}</div>
          </li>
        )
      })}
    </ol>
  )
}

function Resumo({ dados, melhor }) {
  const { jogo, ocorrencias } = dados
  const clube = (id) => (id === jogo.mandante_id ? jogo.mandante : jogo.visitante)
  const outra = dados.outra_perna
  const titulo = (o) =>
    o.tipo === 'amarelo'
      ? '🟨 Cartão amarelo'
      : o.tipo === 'vermelho'
        ? `🟥 Expulso${vermelhos[o.detalhe] ? `: ${vermelhos[o.detalhe]}` : ''} (${o.jogos} ${o.jogos === 1 ? 'jogo' : 'jogos'} fora)`
        : `✚ Saiu machucado${{ leve: ' (lesão leve)', media: ' (lesão média)', grave: ' (lesão grave)' }[o.detalhe] ?? ''}`
  return (
    <>
      <p className="text-sm leading-relaxed text-slate-300">{textoDoJogo(dados)}</p>

      {melhor && (
        <Link to={`/jogadores?jogador=${melhor.jogador_id}`} className="mt-3 flex items-center gap-3 rounded-xl border border-ouro/50 bg-ouro/10 p-3">
          <Star aria-hidden="true" className="size-6 shrink-0 text-ouro" />
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-semibold text-ouro">Melhor em campo</span>
            <span className="flex items-center gap-1.5 font-semibold">
              <BandeiraJogador id={melhor.jogador_id} />
              <span className="truncate">{melhor.nome}</span>
              <PosBadge pos={melhor.posicao} />
            </span>
            <span className="block text-xs text-slate-400">{clube(melhor.clube_id)}</span>
          </span>
          <NotaDoJogo nota={melhor.nota} className="text-2xl" />
        </Link>
      )}

      <SectionTitle>Lance a lance</SectionTitle>
      <LinhaDoTempo jogo={jogo} lances={lancesDoJogo(dados)} />

      {ocorrencias.length > 0 && (
        <>
          <SectionTitle>Cartões e lesões</SectionTitle>
          <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
            {ocorrencias.map((o) => (
              <li key={`${o.tipo}-${o.jogador_id}`} className="flex items-center gap-2 px-3 py-2.5 text-sm">
                <BandeiraClube id={o.clube_id} />
                <span className="min-w-0">
                  <Ficha id={o.jogador_id} nome={o.jogador} />
                  <span className="block text-xs text-slate-400">{titulo(o)}</span>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      {outra && (
        <>
          <SectionTitle>{outra.perna === 1 ? 'Jogo de ida' : 'Jogo de volta'}</SectionTitle>
          <Link to={`/jogo/${outra.id}`} replace className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900 p-3 text-sm font-semibold">
            <Escudo id={outra.mandante_id} /> {clube(outra.mandante_id)}
            <span className="tabular-nums">{jogada(outra) ? `${outra.gols_mandante} x ${outra.gols_visitante}` : 'x'}</span>
            {clube(outra.visitante_id)} <Escudo id={outra.visitante_id} />
          </Link>
        </>
      )}
    </>
  )
}

function Times({ dados, melhor }) {
  const { jogo, atuacoes, ocorrencias } = dados
  const { donos } = useOrigens()
  // Abre no time que tem dono; nos duelos e nos outros jogos, no mandante
  const [lado, setLado] = useState(!donos.get(jogo.mandante_id) && donos.get(jogo.visitante_id) ? 'fora' : 'casa')
  const clubeId = lado === 'casa' ? jogo.mandante_id : jogo.visitante_id
  const doClube = atuacoes.filter((a) => a.clube_id === clubeId)
  const entraram = doClube.filter((a) => a.entrou > 0).sort((a, b) => a.entrou - b.entrou)
  const nomes = new Map(doClube.map((a) => [a.jogador_id, a]))
  if (atuacoes.length === 0) return <Vazio>As escalações deste jogo não foram guardadas.</Vazio>
  return (
    <>
      <div role="group" aria-label="Time" className="mb-3 grid grid-cols-2 gap-2">
        {[['casa', jogo.mandante_id, jogo.mandante], ['fora', jogo.visitante_id, jogo.visitante]].map(([chave, id, nome]) => (
          <button key={chave} type="button" aria-pressed={lado === chave} onClick={() => setLado(chave)} className={`flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-lg border px-2 text-sm font-semibold ${lado === chave ? 'border-emerald-400 text-emerald-400' : 'border-slate-700 text-slate-400'}`}>
            <Escudo id={id} />
            <span className="truncate">{nome}</span>
          </button>
        ))}
      </div>
      <CampoDoJogo key={clubeId} atuacoes={doClube} ocorrencias={ocorrencias} melhor={melhor?.jogador_id} />
      <p className="mt-2 text-center text-xs text-slate-500">O número é a nota no jogo. Em verde, quem entrou e em que minuto. Toque no nome para abrir a ficha.</p>

      <SectionTitle>Substituições ({entraram.length})</SectionTitle>
      {entraram.length === 0 ? (
        <Vazio>Nenhuma troca.</Vazio>
      ) : (
        <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
          {entraram.map((a) => {
            const saiu = nomes.get(a.substituiu)
            return (
              <li key={a.jogador_id} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                <span className="font-display flex w-10 shrink-0 flex-col items-center text-slate-400 tabular-nums">
                  <ArrowDownUp aria-hidden="true" className="size-4" />
                  <b>{a.entrou}&#39;</b>
                </span>
                <span className="min-w-0 flex-1 space-y-1">
                  {[[a, '▲', 'text-success-400'], [saiu, '▼', 'text-red-400']].filter(([j]) => j).map(([j, seta, cor]) => (
                    <span key={j.jogador_id} className="flex min-w-0 items-center gap-1.5">
                      <span className={cor}>{seta}</span>
                      <PosBadge pos={j.posicao} />
                      <span className="min-w-0 truncate"><Ficha id={j.jogador_id} nome={j.nome} /></span>
                      <NotaDoJogo nota={j.nota} className="ml-auto" />
                    </span>
                  ))}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}

function Tabela({ jogo, tabela }) {
  const destino = jogo.copa_id ? `/liga?aba=copas&copa=${jogo.codigo}${jogo.copa_superliga ? `&liga=${jogo.copa_superliga}` : ''}` : `/liga?aba=tabela&liga=${jogo.superliga_id}&div=${jogo.nivel}`
  return (
    <>
      {tabela && (
        <table className="w-full overflow-hidden rounded-xl border border-slate-800 bg-slate-900 text-sm tabular-nums">
          <thead className="text-xs text-slate-500">
            <tr>
              <th className="py-2 pl-2 font-medium">Pos</th>
              <th className="px-2 py-2 text-left font-medium">Clube</th>
              <th className="px-2 py-2 font-medium">Pts</th>
              <th className="px-2 py-2 font-medium">J</th>
              <th className="px-2 py-2 font-medium">SG</th>
            </tr>
          </thead>
          <tbody>
            {tabela.map((l) => (
              <tr key={l.clube_id} className={`border-t border-slate-800 text-center ${[jogo.mandante_id, jogo.visitante_id].includes(l.clube_id) ? 'bg-sky-900/60 font-semibold text-sky-200' : ''}`}>
                <td className="py-2 pl-2 text-slate-400">{l.pos}</td>
                <td className="w-full max-w-0 px-2 py-2 text-left">
                  <Link to={`/clubes/${l.clube_id}`} className="flex items-center gap-1.5">
                    <Escudo id={l.clube_id} />
                    <span className="truncate">{l.clube}</span>
                  </Link>
                </td>
                <td className="px-2 py-2 font-bold text-emerald-400">{l.pontos}</td>
                <td className="px-2 py-2">{l.jogos}</td>
                <td className="px-2 py-2">{l.saldo}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <Link to={destino} className="mt-3 flex min-h-11 items-center justify-center rounded-lg border border-emerald-500 text-sm font-semibold text-emerald-400">
        {jogo.copa_id ? 'Abrir a competição' : 'Abrir a tabela completa'}
      </Link>
    </>
  )
}

// Volta para a tela de onde a pessoa veio. Quem abriu o jogo direto (pelo aviso do celular) vai para o Início
function Voltar() {
  const navigate = useNavigate()
  const { key } = useLocation()
  return (
    <button type="button" onClick={() => (key === 'default' ? navigate('/', { replace: true }) : navigate(-1))} className="mb-2 inline-flex min-h-11 items-center gap-1 rounded-lg border border-slate-700 pr-4 pl-2.5 text-sm font-semibold">
      <ChevronLeft aria-hidden="true" className="size-5" />
      Voltar
    </button>
  )
}

// /jogo/:id — tudo sobre uma partida (RPC jogo_detalhe). O aviso de resultado no celular abre aqui
export default function Jogo() {
  const { id } = useParams()
  return (
    <div className="mx-auto max-w-2xl">
      <Voltar />
      <Detalhe id={id} />
    </div>
  )
}

function Detalhe({ id }) {
  const [aba, setAba] = useState('resumo')
  const buscar = useCallback(async () => {
    const { data, error } = await supabase.rpc('jogo_detalhe', { p_id: Number(id) || 0 })
    if (error || !data) return { data, error }
    const { jogo } = data
    const [comRotulo] = await comRotuloDeCopa([jogo])
    const serie = `Série ${'ABC'[jogo.nivel - 1] ?? ''}`
    const rotulo = jogo.copa_id ? comRotulo.rotulo : jogo.fase === 'playoff' ? `${serie} · Playoff de acesso · ${jogo.perna === 1 ? 'Ida' : 'Volta'}` : `${serie} · Rodada ${jogo.rodada}`
    return { data: { ...data, jogo: { ...jogo, rotulo } } }
  }, [id])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar, { manter: true })

  if (erro) return <Erro erro={erro} aoTentar={recarregar} />
  if (carregando) return <Carregando />
  if (!dados) return <Vazio>Este jogo não existe mais.</Vazio>
  const melhor = melhorEmCampo(dados.atuacoes)
  const jogou = dados.jogo.status === 'simulada'
  return (
    <>
      <Placar jogo={dados.jogo} />
      <Tabs
        opcoes={[...(jogou ? [['resumo', 'Resumo'], ['times', 'Campo']] : []), ['tabela', dados.jogo.copa_id ? 'Competição' : 'Tabela']]}
        ativa={jogou ? aba : 'tabela'}
        aoMudar={setAba}
        className="mt-4 mb-3"
      />
      {jogou && aba === 'resumo' ? <Resumo dados={dados} melhor={melhor} /> : jogou && aba === 'times' ? <Times key={id} dados={dados} melhor={melhor} /> : <Tabela jogo={dados.jogo} tabela={dados.tabela} />}
    </>
  )
}
