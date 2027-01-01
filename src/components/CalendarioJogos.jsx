import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../contexts/auth.js'
import { useLiga } from '../contexts/liga.js'
import { useOrigens } from '../contexts/origens.js'
import { useSuperligas } from '../hooks/useSuperligas.js'
import { comRotuloDeCopa } from '../lib/copas.js'
import { buscarClubes, exigir } from '../lib/dados.js'
import { somarDias } from '../lib/formato.js'
import { colunasDoCartao, dataHoraJogo, jogada, textoPenaltis } from '../lib/partidas.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import Escudo from './Escudo.jsx'
import { Carregando, Erro } from './Estado.jsx'
import HoraReal from './HoraReal.jsx'
import Tabs from './ui/Tabs.jsx'

const DIAS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom']
const DIAS_INTEIROS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo']
const POR_HORA = 4 // em "Todos", quantos jogos de cada horário aparecem antes de "Ver mais"

// 0 = segunda: o sábado e o domingo ficam na mesma semana
const diaDaSemana = (iso) => (new Date(`${iso}T12:00:00Z`).getUTCDay() + 6) % 7
const segundaDe = (iso) => somarDias(iso, -diaDaSemana(iso))
const diaMes = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`
const horaDo = (p) => (p.agendada_para ? dataHoraJogo(p.agendada_para).split(' · ')[1] : 'A definir')
const jogos = (n) => `${n} ${n === 1 ? 'jogo' : 'jogos'}`

function Time({ id, nome, dono, direita = false }) {
  return (
    <span className={`flex min-w-0 items-center gap-1.5 ${direita ? 'flex-row-reverse text-right' : ''}`}>
      <Escudo id={id} className="size-6 sm:size-7" />
      <span className="min-w-0">
        <span className="line-clamp-2 text-[13px] leading-tight font-semibold wrap-anywhere sm:text-sm">{nome}</span>
        {dono && <span className="block truncate text-[11px] font-semibold text-ouro">{dono}</span>}
      </span>
    </span>
  )
}

function Jogo({ p, nome, donos, rotulo, meu }) {
  return (
    <li>
      <Link to={`/jogo/${p.id}`} className={`block rounded-xl border px-3 py-2.5 hover:border-emerald-400/60 ${meu ? 'border-sky-700 bg-sky-950/60' : 'border-slate-800 bg-slate-900'}`}>
        <span className="mb-1.5 block truncate text-center text-[11px] font-medium text-slate-400">{rotulo}</span>
        <span className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
          <Time id={p.mandante_id} nome={nome(p.mandante_id)} dono={donos.get(p.mandante_id)} direita />
          <span className="font-display text-lg font-bold whitespace-nowrap tabular-nums">{jogada(p) ? `${p.gols_mandante ?? '–'} x ${p.gols_visitante ?? '–'}` : 'x'}</span>
          <Time id={p.visitante_id} nome={nome(p.visitante_id)} dono={donos.get(p.visitante_id)} />
        </span>
        {jogada(p) && p.vencedor_penaltis_id && (
          <span className="mt-1 block text-center text-xs text-success-400">{nome(p.vencedor_penaltis_id)} venceu {p.penaltis_vencedor == null ? '' : 'por '}{textoPenaltis(p)}</span>
        )}
      </Link>
    </li>
  )
}

function Horario({ hora, lista, cortar, linha }) {
  const [tudo, setTudo] = useState(false)
  const visiveis = cortar && !tudo ? lista.slice(0, POR_HORA) : lista
  const marcado = lista.find((p) => p.status === 'agendada')
  return (
    <section>
      <h4 className="mb-2 flex flex-wrap items-baseline gap-x-3 border-b border-slate-800 pb-1.5">
        <span className="font-display text-2xl leading-none font-bold text-emerald-400 tabular-nums">{hora}</span>
        {marcado ? <HoraReal dia={marcado.data_jogo} hora={marcado.agendada_para} /> : <span className="text-[11px] text-slate-500">Encerrado</span>}
        <span className="ml-auto text-xs text-slate-400">{jogos(lista.length)}</span>
      </h4>
      <ul className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-2 lg:space-y-0">{visiveis.map(linha)}</ul>
      {visiveis.length < lista.length && (
        <button type="button" onClick={() => setTudo(true)} className="mt-2 min-h-11 w-full rounded-lg border border-slate-700 text-sm font-semibold text-emerald-400">
          Ver mais {lista.length - visiveis.length} das {hora}
        </button>
      )}
    </section>
  )
}

// O primeiro dia com jogo a partir de hoje: é nele que o calendário abre
function usePrimeiroDia(hoje) {
  const buscar = useCallback(async () => {
    if (!hoje) return { data: null }
    const linhas = exigir(await supabase.from('partidas').select('data_jogo').gte('data_jogo', hoje).in('status', ['agendada', 'simulada', 'wo']).order('data_jogo').limit(1))
    return { data: linhas[0]?.data_jogo ?? hoje }
  }, [hoje])
  return useConsulta(buscar, { manter: true, guardar: hoje ? `calendario-abre-${hoje}` : undefined })
}

// Notícias > Calendário: semana fixa no alto e, embaixo, os jogos do dia escolhido por horário.
// Na URL: dia (escolhido no toque) ou sem (semana escolhida nas setas) e so (turma | meu)
export default function CalendarioJogos() {
  const { usuario } = useAuth()
  const { hoje, falhou } = useLiga()
  const { donos } = useOrigens()
  const { textoDoClube } = useSuperligas()
  const [params, setParams] = useSearchParams()
  const primeiro = usePrimeiroDia(hoje)
  const pedido = params.get('dia')
  const so = params.get('so') ?? 'todos'
  const segunda = params.get('sem') ?? ((pedido ?? primeiro.dados) ? segundaDe(pedido ?? primeiro.dados) : null)

  const usuarioId = usuario.id
  const buscar = useCallback(async () => {
    if (!segunda) return { data: null }
    const [partidas, clubes] = await Promise.all([
      supabase
        .from('partidas')
        .select(`${colunasDoCartao}, nivel, superliga_id`)
        .gte('data_jogo', segunda)
        .lte('data_jogo', somarDias(segunda, 6))
        .in('status', ['agendada', 'simulada', 'wo'])
        .order('agendada_para')
        .order('id')
        .then(exigir)
        .then(comRotuloDeCopa),
      buscarClubes(usuarioId),
    ])
    return { data: { partidas, nomes: clubes.porId, meuClubeId: clubes.meuClube?.id ?? null } }
  }, [segunda, usuarioId])
  const { dados, erro, recarregar } = useConsulta(buscar, { guardar: segunda ? `calendario-${segunda}` : undefined })

  const mudar = (novos) =>
    setParams(
      (atual) => {
        const novo = new URLSearchParams(atual)
        for (const [k, v] of Object.entries(novos)) {
          if (v) novo.set(k, v)
          else novo.delete(k)
        }
        return novo
      },
      { replace: true },
    )

  if (!segunda) return primeiro.erro || falhou ? <Erro erro={primeiro.erro} aoTentar={primeiro.recarregar} /> : <Carregando />

  const meuClubeId = dados?.meuClubeId
  const ehMeu = (p) => Boolean(meuClubeId) && (p.mandante_id === meuClubeId || p.visitante_id === meuClubeId)
  const quantosDonos = (p) => Number(donos.has(p.mandante_id)) + Number(donos.has(p.visitante_id))
  const passa = { todos: () => true, turma: (p) => quantosDonos(p) > 0, meu: ehMeu }[so] ?? (() => true)
  const filtradas = (dados?.partidas ?? []).filter(passa)
  const semana = DIAS.map((nome, i) => {
    const iso = somarDias(segunda, i)
    const doDia = filtradas.filter((p) => p.data_jogo === iso)
    return { iso, nome, quantos: doDia.length, meu: doDia.some(ehMeu) }
  })
  const dia = pedido ?? (params.get('sem') ? (semana.find((d) => d.quantos)?.iso ?? segunda) : primeiro.dados)
  const doDia = filtradas.filter((p) => p.data_jogo === dia)
  const seguinte = semana.find((d) => d.iso > dia && d.quantos)

  // Meu jogo primeiro, depois os da turma (duelo antes), as copas e as séries de cima
  const peso = (p) => (ehMeu(p) ? 0 : 10 - 2 * quantosDonos(p)) + (p.copa_id ? 0 : (p.nivel ?? 3) / 10)
  const horas = [...doDia.reduce((m, p) => m.set(horaDo(p), [...(m.get(horaDo(p)) ?? []), p]), new Map())]
  const rotulo = (p) => p.rotulo ?? `${textoDoClube(p)} · ${p.fase === 'playoff' ? `Playoff · ${p.perna === 1 ? 'Ida' : 'Volta'}` : `Rodada ${p.rodada}`}`
  const nome = (id) => dados.nomes.get(id)?.nome ?? '—'
  const linha = (p) => <Jogo key={p.id} p={p} nome={nome} donos={donos} rotulo={rotulo(p)} meu={ehMeu(p)} />
  const seta = 'flex size-11 shrink-0 items-center justify-center rounded-lg border border-slate-700'

  return (
    <>
      <Tabs opcoes={[['todos', 'Todos'], ['turma', 'Da turma'], ...(meuClubeId || so === 'meu' ? [['meu', 'Meu clube']] : [])]} ativa={so} aoMudar={(v) => mudar({ so: v === 'todos' ? '' : v })} className="mb-3" />

      <div className="mb-4 rounded-xl border border-slate-800 bg-slate-900 p-2.5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <button type="button" aria-label="Semana anterior" onClick={() => mudar({ sem: somarDias(segunda, -7), dia: '' })} className={seta}><ChevronLeft aria-hidden="true" className="size-5" /></button>
          <div className="text-center">
            <p className="font-display text-base leading-tight font-bold">{diaMes(segunda)} a {diaMes(somarDias(segunda, 6))}</p>
            <button type="button" onClick={() => mudar({ sem: '', dia: '' })} className="min-h-8 px-2 text-xs font-semibold text-emerald-400">Próximos jogos</button>
          </div>
          <button type="button" aria-label="Próxima semana" onClick={() => mudar({ sem: somarDias(segunda, 7), dia: '' })} className={seta}><ChevronRight aria-hidden="true" className="size-5" /></button>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {semana.map((d) => {
            const ativo = d.iso === dia
            return (
              <button
                key={d.iso}
                type="button"
                onClick={() => mudar({ dia: d.iso, sem: '' })}
                aria-pressed={ativo}
                aria-label={`${d.iso === hoje ? 'Hoje, ' : ''}${d.nome} ${diaMes(d.iso)}${dados ? `, ${d.quantos ? jogos(d.quantos) : 'sem jogos'}` : ''}${d.meu ? ', joga o seu clube' : ''}`}
                className={`relative flex min-h-16 min-w-0 flex-col items-center justify-center rounded-lg border ${
                  ativo ? 'border-emerald-400 bg-emerald-400 text-slate-950' : d.iso === hoje ? 'border-emerald-400/70' : 'border-transparent'
                } ${!ativo && dados && !d.quantos ? 'text-slate-500' : ''}`}
              >
                <span className="text-[11px] leading-tight">{d.iso === hoje ? 'hoje' : d.nome}</span>
                <span className="font-display text-xl leading-tight font-bold tabular-nums">{d.iso.slice(8, 10)}</span>
                <span className="text-[11px] leading-tight tabular-nums">{!dados ? '\u00a0' : d.quantos ? <>{d.quantos}<span className="hidden sm:inline"> {d.quantos === 1 ? 'jogo' : 'jogos'}</span></> : '–'}</span>
                {d.meu && <span aria-hidden="true" className="absolute -top-1 -right-0.5 size-3 rounded-full border-2 border-slate-900 bg-sky-400" />}
              </button>
            )
          })}
        </div>
        <p className="mt-2 flex flex-wrap items-center justify-center gap-x-3 text-[11px] text-slate-400">
          <span className="sm:hidden">Embaixo do dia: quantos jogos</span>
          {semana.some((d) => d.meu) && <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="size-2 rounded-full bg-sky-400" />Joga o seu clube</span>}
        </p>
      </div>

      {erro ? (
        <Erro erro={erro} aoTentar={recarregar} />
      ) : !dados || !dia ? (
        <Carregando />
      ) : (
        <>
          <h3 className="font-display text-lg leading-tight font-bold">{dia === hoje ? 'Hoje, ' : ''}{dia === hoje ? DIAS_INTEIROS[diaDaSemana(dia)].toLowerCase() : DIAS_INTEIROS[diaDaSemana(dia)]}, {diaMes(dia)}</h3>
          {doDia.length === 0 ? (
            <>
              <p className="mt-1 mb-3 text-sm text-slate-400">{so === 'meu' ? 'Seu clube não joga neste dia.' : so === 'turma' ? 'Ninguém da turma joga neste dia.' : 'Sem jogos neste dia.'}</p>
              <button type="button" onClick={() => mudar(seguinte ? { dia: seguinte.iso, sem: '' } : { sem: somarDias(segunda, 7), dia: '' })} className="min-h-11 w-full rounded-lg border border-slate-700 text-sm font-semibold text-emerald-400">
                {seguinte ? `Ir para ${seguinte.nome} ${diaMes(seguinte.iso)}` : 'Ver a próxima semana'}
              </button>
            </>
          ) : (
            <>
              <p className="mt-1 mb-4 text-sm text-slate-400">
                {jogos(doDia.length)}. {horas.length === 1 ? `Às ${horas[0][0]}.` : `O primeiro às ${horas[0][0]}, o último às ${horas.at(-1)[0]}.`}
              </p>
              <div className="space-y-5">
                {horas.map(([hora, lista]) => (
                  <Horario key={`${dia}-${so}-${hora}`} hora={hora} lista={[...lista].sort((a, b) => peso(a) - peso(b))} cortar={so === 'todos' && lista.length > POR_HORA + 1} linha={linha} />
                ))}
              </div>
            </>
          )}
        </>
      )}
    </>
  )
}
