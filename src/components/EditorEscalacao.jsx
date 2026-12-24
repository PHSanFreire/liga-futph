import { useCallback, useMemo, useState } from 'react'
import { useToast } from '../contexts/toast.js'
import { useAcao } from '../hooks/useAcao.js'
import { buscarParaEditar, distribuir, modeloDe } from '../lib/escalacao.js'
import { posicionarTitulares } from '../lib/formacoes.js'
import { nomeCurto } from '../lib/nomes.js'
import { nomeDaPosicao } from '../lib/posicao.js'
import { useConsulta } from '../lib/useConsulta.js'
import { BandeiraJogador } from './Bandeira.jsx'
import { Carregando, Erro } from './Estado.jsx'
import Gramado from './Gramado.jsx'
import PosBadge from './PosBadge.jsx'
import Filtro from './ui/Filtro.jsx'
import SectionTitle from './ui/SectionTitle.jsx'

const FORA = 100 // indisponível só entra se não houver mais ninguém
const botao = 'min-h-11 rounded-lg border border-slate-700 px-3 text-sm font-medium disabled:opacity-40'

function Formulario({ base, clubeId, elenco, titulares, numeros, fora, energias, aoFechar }) {
  const { modelos, perdas } = base
  const avisar = useToast()
  const { ocupado, executar } = useAcao()
  const porId = useMemo(() => new Map(elenco.map((j) => [j.id, j])), [elenco])

  const perda = useCallback((j, lugar) => perdas.get(`${lugar}|${j.posicao}`) ?? 0, [perdas])
  const notaEm = (j, lugar) => j.nota - perda(j, lugar)
  // Para escolher sozinho, conta também o cansaço (mesma conta do simulador) e quem está fora
  const valorEm = (j, lugar) => {
    const energia = energias?.get(j.id)?.energia ?? 100
    const cansaco = 0.08 * Math.min(Math.max((92 - energia) / 42, 0), 1)
    return j.nota * (1 - cansaco) - perda(j, lugar) - (fora?.has(j.id) ? FORA : 0)
  }

  const [inicial] = useState(() => {
    // A escolha salva vem primeiro; quem saiu do clube desde então é trocado pelo melhor que sobrou
    const partida = base.plano.length === 11 ? base.plano : titulares
    const modelo = modeloDe(modelos, partida.map((t) => t.posicao_slot))
    const livres = [...partida]
    const time = modelo.slots.map((lugar) => {
      const i = livres.findIndex((t) => t.posicao_slot === lugar && porId.has(t.jogador_id))
      return i < 0 ? null : livres.splice(i, 1)[0].jogador_id
    })
    if (time.includes(null)) return { modeloId: modelo.id, time: distribuir(elenco, modelo.slots, valorEm) }
    return { modeloId: modelo.id, time }
  })
  const [modeloId, setModeloId] = useState(inicial.modeloId)
  const [time, setTime] = useState(inicial.time)
  const [poupar, setPoupar] = useState(base.poupar)
  const [marcado, setMarcado] = useState(null) // { lugar: índice } ou { reserva: id }

  const modelo = modelos.find((m) => m.id === modeloId)
  const escalados = time.map((id, i) => {
    const jogador = porId.get(id)
    return { slot: i + 1, jogador_id: id, posicao_slot: modelo.slots[i], jogador, perda: perda(jogador, modelo.slots[i]) }
  })
  const media = escalados.reduce((s, t) => s + t.jogador.nota - t.perda, 0) / 11
  const lugarMarcado = marcado?.lugar != null ? modelo.slots[marcado.lugar] : null
  const reservas = elenco
    .filter((j) => !time.includes(j.id))
    .sort((a, b) => (lugarMarcado ? valorEm(b, lugarMarcado) - valorEm(a, lugarMarcado) : b.nota - a.nota))

  function aplicar(novo) {
    if (porId.get(novo[0]).posicao !== 'GK') return avisar('No gol só pode jogar goleiro.', 'erro')
    if (novo.slice(1).some((id) => porId.get(id).posicao === 'GK')) return avisar('Goleiro não joga na linha.', 'erro')
    setTime(novo)
    setMarcado(null)
  }

  function tocarNoCampo({ slot }) {
    const i = slot - 1
    if (!marcado) return setMarcado({ lugar: i })
    if (marcado.lugar === i) return setMarcado(null)
    const novo = [...time]
    if (marcado.lugar != null) [novo[i], novo[marcado.lugar]] = [novo[marcado.lugar], novo[i]]
    else novo[i] = marcado.reserva
    aplicar(novo)
  }

  function tocarNaReserva(id) {
    if (marcado?.lugar != null) return aplicar(time.map((atual, i) => (i === marcado.lugar ? id : atual)))
    setMarcado(marcado?.reserva === id ? null : { reserva: id })
  }

  function mudarFormacao(id) {
    const novo = modelos.find((m) => m.id === Number(id))
    // Os mesmos 11, redistribuídos onde rendem mais. O goleiro é sempre o primeiro lugar
    setTime([time[0], ...distribuir(time.slice(1).map((j) => porId.get(j)), novo.slots.slice(1), notaEm)])
    setModeloId(novo.id)
    setMarcado(null)
  }

  const salvar = () =>
    executar('salvar_escalacao', { p_clube: clubeId, p_modelo: modeloId, p_jogadores: time, p_poupar: poupar }, 'Escalação salva!', () => aoFechar(true))
  const automatica = () => executar('escalacao_automatica', { p_clube: clubeId }, 'Escalação automática ligada.', () => aoFechar(true))

  const jogadorMarcado = marcado ? porId.get(marcado.reserva ?? time[marcado.lugar]) : null

  return (
    <div>
      <SectionTitle as="h3" className="mb-2" direita={<span className="text-sm font-bold text-emerald-400">média {media.toFixed(1).replace('.', ',')}</span>}>
        Mudar escalação
      </SectionTitle>
      <div className="mb-2 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <Filtro rotulo="Formação" valor={modeloId} opcoes={modelos.map((m) => [m.id, m.rotulo ?? m.formacao])} aoMudar={mudarFormacao} />
        <button type="button" onClick={() => { setTime(distribuir(elenco, modelo.slots, valorEm)); setMarcado(null) }} className={botao}>
          Pôr os melhores
        </button>
      </div>
      <p aria-live="polite" className="mb-2 min-h-8 text-center text-xs text-slate-400">
        {!marcado && 'Toque em um jogador do campo ou da reserva para começar.'}
        {marcado?.lugar != null && (
          <>
            <b className="text-slate-100">{nomeCurto(jogadorMarcado.nome)}</b> ({nomeDaPosicao(lugarMarcado).toLowerCase()}): toque em outro do campo para trocar de lugar, ou em um reserva para substituir.
          </>
        )}
        {marcado?.reserva != null && (
          <>
            <b className="text-slate-100">{nomeCurto(jogadorMarcado.nome)}</b> vai entrar: toque em quem sai.
          </>
        )}
      </p>

      <Gramado
        noCampo={posicionarTitulares(modelo.formacao, escalados)}
        numeros={numeros}
        fora={fora}
        energias={energias}
        selecionado={marcado?.lugar != null ? marcado.lugar + 1 : null}
        aoTocar={tocarNoCampo}
      />

      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 mt-3 grid grid-cols-2 gap-2 rounded-xl bg-slate-950 py-2 lg:bottom-0">
        <button type="button" disabled={ocupado} onClick={() => aoFechar(false)} className={botao}>
          Cancelar
        </button>
        <button type="button" disabled={ocupado} onClick={salvar} className="min-h-11 rounded-lg bg-emerald-500 px-3 text-sm font-semibold text-slate-950 disabled:opacity-50">
          {ocupado ? 'Salvando…' : 'Salvar'}
        </button>
      </div>

      <p className="mt-2 mb-2 text-sm font-bold text-slate-300">
        Reservas ({reservas.length}){lugarMarcado && <span className="font-normal text-slate-500"> · nota como {nomeDaPosicao(lugarMarcado).toLowerCase()}</span>}
      </p>
      <ul className="grid grid-cols-2 gap-2">
        {reservas.map((j) => {
          const desconto = lugarMarcado ? perda(j, lugarMarcado) : 0
          const energia = energias?.get(j.id)?.energia
          return (
            <li key={j.id}>
              <button
                type="button"
                aria-pressed={marcado?.reserva === j.id}
                onClick={() => tocarNaReserva(j.id)}
                className={`flex min-h-11 w-full items-center gap-1.5 rounded-lg border bg-slate-900 px-2 py-1.5 text-left ${marcado?.reserva === j.id ? 'border-emerald-400 ring-1 ring-emerald-400' : 'border-slate-800'}`}
              >
                <PosBadge pos={j.posicao} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1 text-xs">
                    <BandeiraJogador id={j.id} />
                    <span className="min-w-0 truncate">{nomeCurto(j.nome)}</span>
                  </span>
                  {fora?.has(j.id) ? (
                    <span className="block text-[10px] font-semibold text-red-300">{fora.get?.(j.id)?.motivo === 'suspensao' ? 'suspenso' : 'machucado'}</span>
                  ) : (
                    energia != null && energia < 85 && <span className="block text-[10px] text-amber-300">energia {energia}%</span>
                  )}
                </span>
                <span className={`shrink-0 text-sm font-bold tabular-nums ${desconto > 0 ? 'text-amber-300' : 'text-slate-200'}`}>
                  {j.nota - desconto}
                  {desconto > 0 && '▼'}
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      <label className="mt-3 flex min-h-11 items-start gap-2 text-sm text-slate-300">
        <input type="checkbox" checked={poupar} onChange={(e) => setPoupar(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-emerald-500" />
        <span>
          Poupar quem estiver cansado
          <span className="block text-xs text-slate-500">Com energia abaixo de 70, entra um reserva se ele render mais naquele jogo.</span>
        </span>
      </label>
      {!base.auto && (
        <button type="button" disabled={ocupado} onClick={automatica} className="mt-1 min-h-11 text-sm text-slate-400 underline">
          Voltar para a escalação automática
        </button>
      )}
    </div>
  )
}

// Editor do dono: formação, substituições e trocas de lugar, tudo por toque. Grava com salvar_escalacao.
// aoFechar(mudou): mudou = true depois de gravar.
export default function EditorEscalacao({ clubeId, ...resto }) {
  const buscar = useCallback(async () => ({ data: await buscarParaEditar(clubeId) }), [clubeId])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar, { manter: true })
  if (carregando && !dados) return <Carregando />
  if (erro && !dados) return <Erro erro={erro} aoTentar={recarregar} />
  return <Formulario base={dados} clubeId={clubeId} {...resto} />
}
