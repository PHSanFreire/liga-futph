import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import Emblema from '../components/Emblema.jsx'
import Escudo from '../components/Escudo.jsx'
import { Carregando, Erro, Vazio } from '../components/Estado.jsx'
import SectionTitle from '../components/ui/SectionTitle.jsx'
import Tabs from '../components/ui/Tabs.jsx'
import { useAuth } from '../contexts/auth.js'
import { useSuperligas } from '../hooks/useSuperligas.js'
import { rotuloEtapaDaCopa } from '../lib/copas.js'
import { buscarClubes, exigir } from '../lib/dados.js'
import { data } from '../lib/formato.js'
import { agruparPorDia, dataHoraJogo } from '../lib/partidas.js'
import { nomeCurto, nomeDaSerie } from '../lib/superligas.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'

const DIAS = 5
const MAX_DESTAQUES = 12
const odd = (n) => Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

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

// selo: por que o jogo está nos destaques (Final, Clássico, Jogo grande)
function Jogo({ jogo: j, nomes, meuClubeId, legenda, selo }) {
  const meu = j.mandante_id === meuClubeId || j.visitante_id === meuClubeId
  const menor = Math.min(...j.odds)
  const time = (id, direita) => (
    <Link to={`/clubes/${id}`} className={`flex min-w-0 items-center gap-1.5 text-sm font-medium ${direita ? 'flex-row-reverse text-right' : ''}`}>
      <Escudo id={id} className="size-5" />
      <span className="truncate">{nomes.get(id)?.nome ?? '—'}</span>
    </Link>
  )
  return (
    <li className={`rounded-xl border p-3 ${meu ? 'border-sky-700 bg-sky-950/60' : 'border-slate-800 bg-slate-900'}`}>
      {selo && (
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
      <dl className="mt-2 grid grid-cols-3 gap-1.5">
        {['1', 'X', '2'].map((rotulo, i) => (
          <div key={rotulo} className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 ${j.odds[i] === menor ? 'border-emerald-400/60 bg-emerald-950 text-emerald-400' : 'border-slate-700'}`}>
            <dt className="text-xs text-slate-500">
              <span aria-hidden="true">{rotulo}</span>
              <span className="sr-only">{['Vitória do mandante', 'Empate', 'Vitória do visitante'][i]}</span>
            </dt>
            <dd className="text-sm font-bold tabular-nums">{odd(j.odds[i])}</dd>
          </div>
        ))}
      </dl>
    </li>
  )
}

// Todos os jogos dos próximos dias, com as odds de mentira calculadas no banco (jogos_dos_dias)
export default function Jogos() {
  const { usuario } = useAuth()
  const { superligas, porId } = useSuperligas()
  const [filtro, setFiltro] = useState('destaques')
  const usuarioId = usuario.id
  const buscar = useCallback(async () => {
    const [clubes, agenda] = await Promise.all([buscarClubes(usuarioId), supabase.rpc('jogos_dos_dias', { p_dias: DIAS }).then(exigir)])
    return { data: { nomes: clubes.porId, meuClubeId: clubes.meuClube?.id, ...agenda } }
  }, [usuarioId])
  const { dados, erro, recarregar } = useConsulta(buscar, { manter: true })

  let conteudo
  if (!dados) conteudo = erro ? <Erro erro={erro} aoTentar={recarregar} /> : <Carregando />
  else {
    const { jogos, nomes, meuClubeId } = dados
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
                  return <Jogo key={j.id} jogo={j} nomes={nomes} meuClubeId={meuClubeId} legenda={`${c.nome} · ${c.detalhe}`} />
                })}
              </ul>
            </>
          )}
          <Tabs opcoes={opcoes} ativa={ativa} aoMudar={setFiltro} className="mt-5 mb-1" />
          {ativa === 'destaques' && (
            <ul className={`mt-4 ${grade}`}>
              {destaques.map((j) => {
                const c = competicaoDe(j, porId)
                return <Jogo key={j.id} jogo={j} nomes={nomes} meuClubeId={meuClubeId} selo={j.motivo} legenda={`${c.nome} · ${c.detalhe}`} />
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
                      <Jogo key={j.id} jogo={j} nomes={nomes} meuClubeId={meuClubeId} />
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
      <h2 className="text-xl font-semibold">Próximos jogos</h2>
      <p className="mt-1 text-sm text-slate-400">
        {dados && `Até ${data(dados.ate)}. `}As odds mostram o favorito: quanto menor, mais chance. 1 é o time da casa, X é empate e 2 é o visitante. É só para acompanhar, não há aposta.
      </p>
      {conteudo}
    </section>
  )
}
