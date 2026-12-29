import { useCallback, useState } from 'react'
import { useOrigens } from '../contexts/origens.js'
import { usePendencias } from '../contexts/pendencias.js'
import { useAcao } from '../hooks/useAcao.js'
import { confirmar } from '../lib/confirmar.js'
import { data } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import Escudo from './Escudo.jsx'
import { Carregando, Erro } from './Estado.jsx'
import SectionTitle from './ui/SectionTitle.jsx'

const botao = 'min-h-11 rounded-lg border border-slate-700 px-3 text-sm font-semibold disabled:opacity-40'
const principal = 'min-h-11 rounded-lg bg-emerald-500 px-3 text-sm font-semibold text-slate-950 disabled:opacity-40'
const campo = 'mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400'
const cartao = 'rounded-xl border border-slate-800 bg-slate-900 p-3'

const semAcento = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const diaDaSemana = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('pt-BR', { weekday: 'short', timeZone: 'UTC' }).replace('.', '')

const buscarAmistosos = () => supabase.rpc('amistosos_do_clube')

// Convidar: clube, dia em que os dois podem jogar e mando
function Convidar({ clubeId, porId, donos, ocupado, executar, aoMudar }) {
  const [busca, setBusca] = useState('')
  const [alvo, setAlvo] = useState(null)
  const [dia, setDia] = useState('')
  const [emCasa, setEmCasa] = useState(true)
  const buscarDatas = useCallback(async () => (alvo ? supabase.rpc('datas_de_amistoso', { p_clube: alvo }) : { data: null }), [alvo])
  const { dados: datas, erro, carregando, recarregar } = useConsulta(buscarDatas)

  const escolher = (id) => {
    setAlvo(id)
    setDia('')
  }

  if (!alvo) {
    const texto = semAcento(busca.trim())
    // Sem busca, só os clubes dos amigos; os da máquina aparecem pelo nome
    const lista = [...porId.values()]
      .filter((c) => c.id !== clubeId && c.superliga_id && (texto ? semAcento(`${c.nome} ${donos.get(c.id) ?? ''}`).includes(texto) : donos.has(c.id)))
      .sort((a, b) => Number(donos.has(b.id)) - Number(donos.has(a.id)) || a.nome.localeCompare(b.nome))
      .slice(0, 12)
    return (
      <div className="space-y-2">
        <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar clube ou amigo" aria-label="Buscar clube ou amigo" className={campo} />
        {lista.length === 0 && <p className="text-sm text-slate-400">Nenhum clube encontrado.</p>}
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {lista.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => escolher(c.id)} className="flex min-h-11 w-full items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-left text-sm">
                <Escudo id={c.id} />
                <span className="min-w-0 flex-1 truncate">{c.nome}</span>
                {donos.has(c.id) && <span className="shrink-0 text-xs font-semibold text-ouro">{donos.get(c.id)}</span>}
              </button>
            </li>
          ))}
        </ul>
      </div>
    )
  }

  const nome = porId.get(alvo)?.nome
  return (
    <div className={`${cartao} space-y-3`}>
      <div className="flex items-center justify-between gap-2">
        <p className="flex min-w-0 items-center gap-2 font-semibold">
          <Escudo id={alvo} />
          <span className="truncate">{nome}</span>
        </p>
        <button type="button" onClick={() => escolher(null)} className="min-h-11 shrink-0 px-2 text-sm font-semibold text-emerald-400">
          Trocar
        </button>
      </div>
      {carregando ? (
        <Carregando />
      ) : erro ? (
        <Erro erro={erro} aoTentar={recarregar} />
      ) : !datas?.length ? (
        <p className="text-sm text-slate-400">Vocês não têm data livre em comum nos próximos 60 dias da liga.</p>
      ) : (
        <>
          <label className="block text-sm text-slate-300">
            Dia
            <select value={dia} onChange={(e) => setDia(e.target.value)} className={campo}>
              <option value="">Escolha…</option>
              {datas.map((d) => (
                <option key={d} value={d}>{`${diaDaSemana(d)}, ${data(d)}`}</option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            {[
              [true, 'Em casa'],
              [false, 'Fora'],
            ].map(([valor, rotulo]) => (
              <button key={rotulo} type="button" aria-pressed={emCasa === valor} onClick={() => setEmCasa(valor)} className={`min-h-11 rounded-lg border text-sm font-medium ${emCasa === valor ? 'border-emerald-400 text-emerald-400' : 'border-slate-700 text-slate-400'}`}>
                {rotulo}
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={ocupado || !dia}
            onClick={() =>
              executar('convidar_amistoso', { p_clube: alvo, p_dia: dia, p_em_casa: emCasa }, (r) => (r?.marcado ? 'Amistoso marcado!' : 'Convite enviado!'), () => {
                escolher(null)
                setBusca('')
                aoMudar()
              })
            }
            className={`${principal} w-full`}
          >
            {ocupado ? 'Aguarde…' : donos.has(alvo) ? 'Enviar convite' : 'Marcar amistoso'}
          </button>
        </>
      )}
    </div>
  )
}

function Aberto({ a, clubeId, porId, donos, ocupado, executar, aoMudar }) {
  const emCasa = a.mandante_id === clubeId
  const rival = emCasa ? a.visitante_id : a.mandante_id
  const nome = porId.get(rival)?.nome ?? 'Adversário'
  const convite = a.status === 'convite'

  async function desmarcar() {
    if (!(await confirmar(convite ? `Cancelar o convite para o ${nome}?` : `Desmarcar o amistoso contra o ${nome}?`))) return
    executar('desmarcar_amistoso', { p_id: a.id }, convite ? 'Convite cancelado.' : 'Amistoso desmarcado.', aoMudar)
  }
  const responder = (aceitar) => executar('responder_amistoso', { p_id: a.id, p_aceitar: aceitar }, aceitar ? 'Amistoso marcado!' : 'Convite recusado.', aoMudar)

  return (
    <li className={`${cartao} ${a.minha_vez ? 'border-ouro/60' : ''}`}>
      <div className="flex items-center gap-2">
        <Escudo id={rival} className="size-8 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">
            {nome}
            {donos.has(rival) && <span className="text-xs text-ouro"> · {donos.get(rival)}</span>}
          </p>
          <p className="text-xs text-slate-400">
            {diaDaSemana(a.dia)}, {data(a.dia)}, 17:00 · {emCasa ? 'em casa' : 'fora'}
            {a.origem === 'auto' && ' · automático'}
          </p>
        </div>
        {!a.minha_vez && a.dia > a.hoje && (
          <button type="button" disabled={ocupado} onClick={desmarcar} className="min-h-11 shrink-0 px-2 text-xs font-semibold text-red-300 disabled:opacity-40">
            {convite ? 'Cancelar' : 'Desmarcar'}
          </button>
        )}
      </div>
      {convite && <p className="mt-2 text-xs text-slate-400">{a.minha_vez ? 'Quer jogar com você.' : 'Esperando a resposta.'} Sem resposta até {data(a.responde_ate)}, o jogo fica marcado.</p>}
      {a.minha_vez && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button type="button" disabled={ocupado} onClick={() => responder(false)} className={botao}>Recusar</button>
          <button type="button" disabled={ocupado} onClick={() => responder(true)} className={principal}>Aceitar</button>
        </div>
      )}
    </li>
  )
}

function Jogado({ a, clubeId, porId }) {
  const [meus, dele] = a.mandante_id === clubeId ? [a.gols_mandante, a.gols_visitante] : [a.gols_visitante, a.gols_mandante]
  const cor = meus > dele ? 'text-success-400' : meus < dele ? 'text-red-400' : 'text-slate-300'
  const doLado = (id) => a.gols.filter((g) => g.clube_id === id).map((g) => `${g.nome} ${g.minuto}'`).join(', ')
  return (
    <li className={`${cartao} text-sm`}>
      <p className="text-xs text-slate-400">{data(a.dia)}</p>
      <div className="mt-1 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <span className="min-w-0 truncate text-right">{porId.get(a.mandante_id)?.nome}</span>
        <b className={`tabular-nums ${cor}`}>{a.gols_mandante} x {a.gols_visitante}</b>
        <span className="min-w-0 truncate">{porId.get(a.visitante_id)?.nome}</span>
      </div>
      {a.gols.length > 0 && (
        <div className="mt-1 grid grid-cols-2 gap-4 text-xs text-slate-400">
          <span className="text-right">{doLado(a.mandante_id)}</span>
          <span>{doLado(a.visitante_id)}</span>
        </div>
      )}
    </li>
  )
}

// Janela Amistosos do Meu Clube: convites, jogos marcados, convidar e resultados
export default function Amistosos({ clubeId, porId }) {
  const { donos } = useOrigens()
  const { atualizar } = usePendencias()
  const { ocupado, executar } = useAcao()
  const { dados, erro, carregando, recarregar } = useConsulta(buscarAmistosos, { manter: true })
  const aoMudar = useCallback(() => {
    recarregar()
    atualizar()
  }, [recarregar, atualizar])

  if (carregando) return <Carregando />
  if (erro && !dados) return <Erro erro={erro} aoTentar={recarregar} />
  if (!dados) return null
  const abertos = dados.abertos.map((a) => ({ ...a, hoje: dados.hoje })).sort((a, b) => Number(b.minha_vez) - Number(a.minha_vez))
  const comum = { clubeId, porId, donos, ocupado, executar, aoMudar }

  return (
    <div>
      <p className="text-xs text-slate-400">
        Não vale para tabela, artilharia nem apostas, e ninguém se machuca ou leva cartão. Rende um pouco de bilheteria, cansa menos e dá jogo aos reservas.
      </p>
      <SectionTitle as="h3" className="mt-4 mb-2">Marcados</SectionTitle>
      {abertos.length === 0 ? (
        <p className="text-sm text-slate-400">Nenhum por enquanto. Nas paradas do calendário, o jogo é marcado sozinho duas semanas antes.</p>
      ) : (
        <ul className="space-y-2">{abertos.map((a) => <Aberto key={a.id} a={a} {...comum} />)}</ul>
      )}
      <SectionTitle as="h3" className="mt-5 mb-2">Convidar</SectionTitle>
      <Convidar {...comum} />
      {dados.jogados.length > 0 && (
        <>
          <SectionTitle as="h3" className="mt-5 mb-2">Resultados</SectionTitle>
          <ul className="space-y-2">{dados.jogados.map((a) => <Jogado key={a.id} a={a} clubeId={clubeId} porId={porId} />)}</ul>
        </>
      )}
    </div>
  )
}
