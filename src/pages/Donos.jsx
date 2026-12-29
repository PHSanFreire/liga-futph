import { useCallback, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BandeiraJogador } from '../components/Bandeira.jsx'
import CampoEscalacao from '../components/CampoEscalacao.jsx'
import Escudo from '../components/Escudo.jsx'
import { Carregando, Erro, Vazio } from '../components/Estado.jsx'
import FolhaInferior from '../components/FolhaInferior.jsx'
import LinhaElenco from '../components/LinhaElenco.jsx'
import MovimentosDosDonos from '../components/MovimentosDosDonos.jsx'
import ResumoJogador from '../components/ResumoJogador.jsx'
import Tabs from '../components/ui/Tabs.jsx'
import { useLiga } from '../contexts/liga.js'
import { useOrigens } from '../contexts/origens.js'
import { useEnergiaElenco } from '../hooks/useEnergiaElenco.js'
import { numeroCamisa } from '../lib/camisa.js'
import { buscarDisponibilidade, textoFora } from '../lib/disponibilidade.js'
import { exigir } from '../lib/dados.js'
import { moeda } from '../lib/formato.js'
import { mostrarNaBarra } from '../lib/rolagem.js'
import { supabase } from '../lib/supabase.js'
import { textoSuperligaSerie } from '../lib/superligas.js'
import { useConsulta } from '../lib/useConsulta.js'

// Clubes com dono (RPC donos_da_liga) e o nome de todos os clubes, para as movimentações
async function buscarDonos() {
  const [donos, clubes] = await Promise.all([supabase.rpc('donos_da_liga').then(exigir), supabase.from('clubes').select('id, nome').then(exigir)])
  return { data: { donos, nomes: new Map(clubes.map((c) => [c.id, c.nome])) } }
}

const cores = { V: 'bg-success-950 text-success-300', E: 'bg-slate-800 text-slate-300', D: 'bg-red-950 text-red-300' }
const nota = (v) => (v == null ? '—' : Number(v).toFixed(1).replace('.', ','))

function Forma({ ultimos }) {
  if (!ultimos?.length) return null
  return (
    <span className="mt-1 flex gap-0.5" aria-label={`Últimos jogos: ${ultimos.join(', ')}`}>
      {ultimos.map((r, i) => (
        <span key={i} aria-hidden="true" className={`flex size-5 items-center justify-center rounded text-[10px] font-bold ${cores[r]}`}>{r}</span>
      ))}
    </span>
  )
}

function Numero({ rotulo, children }) {
  return (
    <span className="min-w-0 text-center">
      <span className="font-display block truncate text-base leading-tight font-bold tabular-nums">{children}</span>
      <span className="block text-[11px] text-slate-500">{rotulo}</span>
    </span>
  )
}

const ORDENS = [
  ['media', 'Mais forte'],
  ['valor', 'Mais caro'],
  ['rating', 'Rating'],
]

function Times({ donos, liga, aoAbrir }) {
  const [ordem, setOrdem] = useState('media')
  const lista = [...donos].sort((a, b) => Number(b[ordem] ?? 0) - Number(a[ordem] ?? 0))
  return (
    <>
      <label className="mb-3 flex items-center gap-2 text-xs text-slate-400">
        Ordenar por
        <select value={ordem} onChange={(e) => setOrdem(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base text-slate-100 sm:flex-none">
          {ORDENS.map(([chave, rotulo]) => (
            <option key={chave} value={chave}>{rotulo}</option>
          ))}
        </select>
      </label>
      <ol className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0 xl:grid-cols-3">
        {lista.map((d, i) => (
          <li key={d.id}>
            <button type="button" onClick={() => aoAbrir(d.id)} className={`w-full rounded-xl border p-3 text-left hover:border-emerald-400/50 ${d.meu ? 'border-sky-700 bg-sky-950/60' : 'border-slate-800 bg-slate-900'}`}>
              <span className="flex items-center gap-3">
                <span className="font-display w-5 shrink-0 text-center text-lg font-bold text-slate-500 tabular-nums">{i + 1}</span>
                <Escudo id={d.id} className="size-10" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{d.dono}{d.meu && <span className="font-normal text-sky-300"> (você)</span>}</span>
                  <span className="block truncate text-xs text-slate-400">{d.nome}</span>
                  <span className="block truncate text-xs text-slate-500">{d.pos ? `${d.pos}º · ` : ''}{liga(d)}</span>
                  <Forma ultimos={d.ultimos} />
                </span>
              </span>
              <span className="mt-2.5 grid grid-cols-4 gap-1 border-t border-slate-800 pt-2">
                <Numero rotulo="Titulares">{nota(d.media)}</Numero>
                <Numero rotulo="Formação">{d.formacao ?? '—'}</Numero>
                <Numero rotulo="Elenco">{d.elenco}</Numero>
                <Numero rotulo="Valor">{`${Math.round(Number(d.valor ?? 0) / 1e6)}M`}</Numero>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </>
  )
}

// Escalação e elenco de um clube: os mesmos dados da página do clube, sem o resto
function Time({ dono, aba }) {
  const { hoje } = useLiga()
  const id = dono.id
  const buscar = useCallback(async () => {
    const elenco = exigir(await supabase.from('elenco_atual').select('*').eq('clube_id', id).order('nota', { ascending: false }).order('nome'))
    // Sem lesões e suspensões, o elenco aparece do mesmo jeito
    const disponibilidade = await buscarDisponibilidade(elenco.map((j) => j.id)).catch(() => null)
    return { data: { elenco, fora: disponibilidade?.fora } }
  }, [id])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar)
  const energias = useEnergiaElenco(id)
  const [vendo, setVendo] = useState(null)
  const fechar = useCallback(() => setVendo(null), [])

  if (aba === 'escalacao') return <CampoEscalacao clubeId={id} fora={dados?.fora} energias={energias} />
  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />
  if (dados.elenco.length === 0) return <Vazio>Este clube não tem jogadores.</Vazio>
  const camisas = numeroCamisa(dados.elenco)
  const aberto = dados.elenco.find((j) => j.id === vendo)
  return (
    <>
      <p className="mb-2 text-xs text-slate-400">
        {dados.elenco.length} jogadores · média de {nota(dono.idade)} anos · {moeda(dono.valor)}
      </p>
      <ul className="grid gap-1.5 md:grid-cols-2 xl:grid-cols-3">
        {dados.elenco.map((j) => (
          <LinhaElenco key={j.id} jogador={j} numero={camisas.get(j.id)} energia={energias.get(j.id)?.energia} fora={dados.fora?.has(j.id)} avisos={dados.fora?.has(j.id) ? [textoFora(dados.fora.get(j.id), hoje)] : []} aoAbrir={() => setVendo(j.id)} />
        ))}
      </ul>
      {aberto && (
        <FolhaInferior titulo={`${camisas.get(aberto.id)} · ${aberto.nome}`} icone={<BandeiraJogador id={aberto.id} className="mr-2" />} aoFechar={fechar} centro larga>
          <ResumoJogador key={aberto.id} jogador={aberto} />
        </FolhaInferior>
      )}
    </>
  )
}

// Só os clubes com dono, para todo mundo ver: comparação, escalação, elenco e quem cada um contratou e vendeu.
// ?clube=6 abre um clube; ?ver=elenco|movimentos escolhe a aba
export default function Donos() {
  const { dados, erro, carregando, recarregar } = useConsulta(buscarDonos)
  const { superligas } = useOrigens()
  const [params, setParams] = useSearchParams()
  const ir = (mudancas, substituir = true) => setParams(mudancas, { replace: substituir })

  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />

  const { donos, nomes } = dados
  const liga = (d) => textoSuperligaSerie(superligas.get(d.id), d.nivel)
  const dono = donos.find((d) => d.id === Number(params.get('clube')))
  const ver = params.get('ver')

  if (donos.length === 0) return <Vazio>Nenhum clube com dono ainda.</Vazio>

  if (!dono) {
    const aba = ver === 'movimentos' ? 'movimentos' : 'times'
    return (
      <section>
        <h2 className="mb-3 text-xl font-semibold">Donos <span className="text-sm font-normal text-slate-500">({donos.length} clubes)</span></h2>
        <Tabs opcoes={[['times', 'Times'], ['movimentos', 'Movimentações']]} ativa={aba} aoMudar={(v) => ir(v === 'times' ? {} : { ver: v })} />
        {aba === 'times' ? <Times donos={donos} liga={liga} aoAbrir={(id) => ir({ clube: id }, false)} /> : <MovimentosDosDonos nomes={nomes} donos={new Map(donos.map((d) => [d.id, d.dono]))} />}
      </section>
    )
  }

  const aba = ['elenco', 'movimentos'].includes(ver) ? ver : 'escalacao'
  const abrir = (id, novaAba = aba) => ir({ clube: id, ...(novaAba !== 'escalacao' && { ver: novaAba }) })
  return (
    <section>
      <button type="button" onClick={() => ir({}, false)} className="mb-2 min-h-10 text-sm text-slate-400">← Todos os donos</button>
      {/* Os escudos dos outros: um toque troca de time e mantém a aba */}
      <nav aria-label="Clubes com dono" className="relative -mx-4 mb-3 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:px-0">
        {donos.map((d) => (
          <button key={d.id} type="button" onClick={() => abrir(d.id)} aria-pressed={d.id === dono.id} ref={d.id === dono.id ? mostrarNaBarra : null} className={`flex w-[4.75rem] shrink-0 flex-col items-center gap-1 rounded-xl border p-2 ${d.id === dono.id ? 'border-emerald-400 bg-slate-900' : 'border-slate-800'}`}>
            <Escudo id={d.id} className="size-8" />
            <span className="w-full truncate text-center text-[11px]">{d.dono}</span>
          </button>
        ))}
      </nav>
      <div className="mb-3 flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 p-3">
        <Escudo id={dono.id} className="size-12" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg leading-tight font-bold">{dono.nome}</h2>
          <p className="truncate text-xs text-slate-400">{dono.dono} · rating {dono.rating}</p>
          <p className="truncate text-xs text-slate-500">{dono.pos ? `${dono.pos}º com ${dono.pontos} pts · ` : ''}{liga(dono)}</p>
          <Forma ultimos={dono.ultimos} />
        </div>
      </div>
      <Tabs opcoes={[['escalacao', 'Escalação'], ['elenco', 'Elenco'], ['movimentos', 'Movimentações']]} ativa={aba} aoMudar={(v) => abrir(dono.id, v)} />
      {aba === 'movimentos' ? <MovimentosDosDonos key={dono.id} clubeId={dono.id} nomes={nomes} /> : <Time key={dono.id} dono={dono} aba={aba} />}
      <Link to={`/clubes/${dono.id}`} className="mt-4 flex min-h-11 items-center justify-center rounded-lg border border-slate-700 text-sm font-semibold text-emerald-400">Ver a página completa do clube</Link>
    </section>
  )
}
