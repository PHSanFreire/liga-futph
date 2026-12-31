import { useCallback, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MinhasApostas, RankingApostas } from '../components/ApostasFeitas.jsx'
import CampeaoBets from '../components/CampeaoBets.jsx'
import CaixaDaCasa from '../components/CaixaDaCasa.jsx'
import Emblema from '../components/Emblema.jsx'
import Escudo from '../components/Escudo.jsx'
import HoraReal from '../components/HoraReal.jsx'
import SeloDuelo from '../components/SeloDuelo.jsx'
import { Carregando, Erro, Vazio } from '../components/Estado.jsx'
import SectionTitle from '../components/ui/SectionTitle.jsx'
import Tabs from '../components/ui/Tabs.jsx'
import { useAuth } from '../contexts/auth.js'
import { usePalpites } from '../contexts/palpites.js'
import { useSuperligas } from '../hooks/useSuperligas.js'
import { daVitoria, MERCADOS, numeroOdd, PALPITES, rotuloDoMercado } from '../lib/apostas.js'
import { rotuloEtapaDaCopa } from '../lib/copas.js'
import { buscarClubes, exigir } from '../lib/dados.js'
import { data } from '../lib/formato.js'
import { agruparPorDia, dataHoraJogo } from '../lib/partidas.js'
import { nomeCurto, nomeDaSerie } from '../lib/superligas.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'

const DIAS = 5
const MAX_DESTAQUES = 12

// Competição do jogo: nome, emblema e ordem na lista (continentais, copas nacionais, séries)
function competicaoDe(j, superligas) {
  if (j.copa_id) {
    const etapa = j.etapa === 'grupos' ? `Rodada ${j.rodada}` : `${rotuloEtapaDaCopa(j.codigo, j.etapa)}${j.perna ? ` · ${j.perna === 1 ? 'Ida' : 'Volta'}` : ''}`
    const ordem = { champions: 0, continental: 1 }[j.codigo] ?? 10 + (j.superliga_id ?? 0)
    return { chave: `c${j.copa_id}-${j.etapa}-${j.perna}`, nome: j.copa, detalhe: etapa, ordem, emblema: { tipo: j.codigo, superliga: j.superliga_id } }
  }
  return {
    chave: `s${j.superliga_id}-${j.nivel}-${j.fase}`,
    nome: `${nomeCurto(superligas.get(j.superliga_id))} · ${nomeDaSerie(j.nivel)}`,
    detalhe: j.fase === 'playoff' ? 'Playoff de acesso' : `Rodada ${j.rodada}`,
    ordem: 100 * j.nivel + j.superliga_id,
    emblema: { tipo: 'liga', superliga: j.superliga_id, nivel: j.nivel },
  }
}

function porCompeticao(jogos, superligas) {
  const grupos = new Map()
  for (const j of jogos) {
    const c = competicaoDe(j, superligas)
    if (!grupos.has(c.chave)) grupos.set(c.chave, { ...c, jogos: [] })
    grupos.get(c.chave).jogos.push(j)
  }
  return [...grupos.values()].sort((a, b) => a.ordem - b.ordem)
}

// "Mais opções" de um jogo: só busca as odds quando a pessoa abre
function MaisOpcoes({ jogo, nomes, liberado, escolhido, aoEscolher }) {
  const buscar = useCallback(async () => ({ data: exigir(await supabase.rpc('odds_mercados', { p_ids: [jogo.id] }))[0] ?? null }), [jogo.id])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar)
  if (carregando) return <Carregando />
  if (!dados?.odds) return erro ? <Erro erro={erro} aoTentar={recarregar} /> : <p className="py-2 text-center text-xs text-slate-500">Apostas encerradas</p>
  return MERCADOS.map((m) => (
    <div key={m.titulo} className="mt-3">
      <p className="mb-1.5 text-xs font-semibold text-slate-300">{m.titulo}{m.dica && <span className="font-normal text-slate-500"> · {m.dica}</span>}</p>
      <div className={`grid gap-1.5 ${m.coluna ? '' : 'grid-cols-2'}`}>
        {m.linhas.flat().map((p) => (
          <button key={p} type="button" disabled={!liberado(p)} aria-pressed={escolhido === p} onClick={() => aoEscolher(jogo, p, dados.odds[p])} className={`flex min-h-11 min-w-0 items-center justify-between gap-2 rounded-lg border px-2.5 text-sm disabled:opacity-60 ${escolhido === p ? 'border-emerald-500 bg-emerald-500 text-slate-950' : 'border-slate-700'}`}>
            <span className="truncate text-xs">{rotuloDoMercado(jogo, p, nomes)}</span>
            <b className="shrink-0 tabular-nums">{numeroOdd(dados.odds[p])}</b>
          </button>
        ))}
      </div>
    </div>
  ))
}

// selo: por que o jogo está nos destaques (Final, Clássico, Jogo grande)
function Jogo({ jogo: j, nomes, meuClubeId, legenda, selo, hoje, escolhido, aoEscolher }) {
  const [mais, setMais] = useState(false)
  const meu = j.mandante_id === meuClubeId || j.visitante_id === meuClubeId
  const menor = Math.min(...j.odds)
  const fechado = j.data_jogo <= hoje
  // No jogo do próprio clube, só dá para apostar na vitória dele
  const liberado = (p) => !fechado && (!meu || daVitoria(p, j.mandante_id === meuClubeId))
  const time = (id, direita) => (
    <Link to={`/clubes/${id}`} className={`flex min-w-0 items-center gap-1.5 text-sm font-medium ${direita ? 'flex-row-reverse text-right' : ''}`}>
      <Escudo id={id} className="size-5" />
      <span className="truncate">{nomes.get(id)?.nome ?? '—'}</span>
    </Link>
  )
  return (
    <li className={`rounded-xl border p-3 ${meu ? 'border-sky-700 bg-sky-950/60' : 'border-slate-800 bg-slate-900'}`}>
      <SeloDuelo a={j.mandante_id} b={j.visitante_id} className="mb-1.5" />
      {selo && selo !== 'Duelo' && (
        <p className="mb-1 text-center">
          <span className="rounded-full bg-emerald-950 px-2.5 py-0.5 text-[11px] font-bold text-emerald-400">{selo}</span>
        </p>
      )}
      {legenda && <p className="mb-1.5 text-center text-[11px] font-semibold text-amber-300">{legenda}</p>}
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
        {time(j.mandante_id)}
        <span className="text-xs text-slate-500">x</span>
        {time(j.visitante_id, true)}
      </div>
      <p className="mt-1 text-center text-xs text-slate-500">{dataHoraJogo(j.agendada_para)}</p>
      <p className="text-center leading-4"><HoraReal dia={j.data_jogo} hora={j.agendada_para} /></p>
      <div className="mt-2 grid grid-cols-3 gap-1.5">
        {PALPITES.map((rotulo, i) => (
          <button
            key={rotulo}
            type="button"
            disabled={!liberado(rotulo)}
            onClick={() => aoEscolher(j, rotulo, j.odds[i])}
            aria-pressed={escolhido === rotulo}
            className={`flex min-h-11 items-center justify-center rounded-lg border px-2.5 disabled:opacity-60 ${
              escolhido === rotulo ? 'border-emerald-500 bg-emerald-500 text-slate-950' : j.odds[i] === menor ? 'border-emerald-400/60 bg-emerald-950 text-emerald-400' : i === 1 ? 'border-slate-700 bg-slate-800' : 'border-slate-700'
            }`}
          >
            <span className="sr-only">{['Vitória do mandante', 'Empate', 'Vitória do visitante'][i]} </span>
            <span className="text-sm font-bold tabular-nums">{numeroOdd(j.odds[i])}</span>
          </button>
        ))}
      </div>
      {!fechado && (
        <button type="button" onClick={() => setMais((m) => !m)} aria-expanded={mais} className="mt-1.5 min-h-10 w-full text-xs font-semibold text-emerald-400">
          {mais ? 'Menos opções ▲' : 'Dupla chance, gols e mais ▼'}
        </button>
      )}
      {mais && !fechado && <MaisOpcoes jogo={j} nomes={nomes} liberado={liberado} escolhido={escolhido} aoEscolher={aoEscolher} />}
      {fechado && <p className="mt-1.5 text-center text-xs text-slate-500">Apostas encerradas</p>}
    </li>
  )
}

// Jogos dos próximos dias com odds calculadas no banco (jogos_dos_dias), apostas fictícias em rake e ranking (?aba=)
export default function Jogos() {
  const { usuario } = useAuth()
  const { superligas, porId } = useSuperligas()
  const [params, setParams] = useSearchParams()
  const aba = ['campeao', 'apostas', 'ranking', 'casa'].includes(params.get('aba')) ? params.get('aba') : 'jogos'
  const { cupom, escolher, feitas } = usePalpites()
  const [filtro, setFiltro] = useState('destaques')
  const usuarioId = usuario.id
  const buscar = useCallback(async () => {
    const [clubes, agenda, regras] = await Promise.all([buscarClubes(usuarioId), supabase.rpc('jogos_dos_dias', { p_dias: DIAS }).then(exigir), supabase.rpc('minhas_apostas').then(exigir)])
    return { data: { nomes: clubes.porId, meuClubeId: clubes.meuClube?.id, regras, feitas, ...agenda } }
  }, [usuarioId, feitas]) // feitas: aposta nova atualiza a lista e o saldo
  const { dados, erro, recarregar } = useConsulta(buscar, { manter: true })

  let conteudo
  if (!dados) conteudo = erro ? <Erro erro={erro} aoTentar={recarregar} /> : <Carregando />
  else if (aba === 'apostas') conteudo = <MinhasApostas regras={dados.regras} nomes={dados.nomes} />
  else if (aba === 'campeao') conteudo = <CampeaoBets nomes={dados.nomes} meuClubeId={dados.meuClubeId} regras={dados.regras} />
  else if (aba === 'ranking') conteudo = <RankingApostas />
  else if (aba === 'casa') conteudo = <CaixaDaCasa jogos={dados.jogos} />
  else {
    const { jogos, nomes, meuClubeId, hoje } = dados
    const cartao = (j) => ({ jogo: j, nomes, meuClubeId, hoje, escolhido: cupom[j.id]?.palpite, aoEscolher: escolher })
    const doMeu = jogos.filter((j) => j.mandante_id === meuClubeId || j.visitante_id === meuClubeId)
    // Decisões, clássicos e times grandes (motivo e peso vêm do banco). O jogo do meu time já aparece em cima
    const destaques = jogos
      .filter((j) => j.motivo && !doMeu.includes(j))
      .sort((a, b) => b.peso - a.peso)
      .slice(0, MAX_DESTAQUES)
    const opcoes = [
      ...(destaques.length > 0 ? [['destaques', 'Destaques']] : []),
      ['todos', `Todos (${jogos.length})`],
      ...(jogos.some((j) => j.copa_id && !j.superliga_id) ? [['continental', 'Continentais']] : []),
      ...superligas.filter((s) => jogos.some((j) => j.superliga_id === s.id)).map((s) => [String(s.id), nomeCurto(s)]),
    ]
    const ativa = opcoes.some(([chave]) => chave === filtro) ? filtro : opcoes[0][0]
    const lista = jogos.filter((j) => ativa === 'todos' || (ativa === 'continental' ? j.copa_id && !j.superliga_id : j.superliga_id === Number(ativa)))
    const grade = 'space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0 xl:grid-cols-3'
    conteudo =
      jogos.length === 0 ? (
        <Vazio>Nenhum jogo marcado.</Vazio>
      ) : (
        <>
          {doMeu.length > 0 && (
            <>
              <SectionTitle className="mt-2 mb-2">Do meu time</SectionTitle>
              <ul className={grade}>
                {doMeu.map((j) => {
                  const c = competicaoDe(j, porId)
                  return <Jogo key={j.id} {...cartao(j)} legenda={`${c.nome} · ${c.detalhe}`} />
                })}
              </ul>
            </>
          )}
          <Tabs opcoes={opcoes} ativa={ativa} aoMudar={setFiltro} className="mt-5 mb-1" />
          {ativa === 'destaques' && (
            <ul className={`mt-4 ${grade}`}>
              {destaques.map((j) => {
                const c = competicaoDe(j, porId)
                return <Jogo key={j.id} {...cartao(j)} selo={j.motivo} legenda={`${c.nome} · ${c.detalhe}`} />
              })}
            </ul>
          )}
          {ativa !== 'destaques' && agruparPorDia(lista).map(([dia, doDia]) => (
            <div key={dia}>
              <SectionTitle className="mt-4 mb-2">{dia}</SectionTitle>
              {porCompeticao(doDia, porId).map((c) => (
                <section key={c.chave} className="mb-4">
                  <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold">
                    <Emblema {...c.emblema} className="size-7" />
                    <span>
                      {c.nome} <span className="font-normal text-slate-400">· {c.detalhe}</span>
                    </span>
                  </h4>
                  <ul className={grade}>
                    {c.jogos.map((j) => (
                      <Jogo key={j.id} {...cartao(j)} />
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          ))}
        </>
      )
  }

  return (
    <section>
      <h2 className="text-xl font-semibold">Bets</h2>
      <Tabs opcoes={[['jogos', 'Jogos'], ['campeao', 'Campeão'], ['apostas', 'Minhas apostas'], ['ranking', 'Ranking'], ['casa', 'A casa']]} ativa={aba} aoMudar={(a) => setParams(a === 'jogos' ? {} : { aba: a }, { replace: true })} className="mt-3 mb-2" />
      {aba === 'jogos' && (
        <p className="mb-3 text-sm text-slate-400">
          {dados && `Até ${data(dados.ate)}. `}Toque numa odd para apostar. Rake é fictício e não vale dinheiro.
        </p>
      )}
      {conteudo}
    </section>
  )
}
