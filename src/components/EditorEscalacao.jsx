import { ArrowLeftRight, Check, ChevronDown, FileText, Gauge, History, Move, RotateCcw, Sparkles, Wand2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useToast } from '../contexts/toast.js'
import { useAcao } from '../hooks/useAcao.js'
import { distribuir, modeloDe, perdaNoLugar } from '../lib/escalacao.js'
import { posicionarTitulares } from '../lib/formacoes.js'
import { nomeCurto } from '../lib/nomes.js'
import { nomeDaPosicao } from '../lib/posicao.js'
import { BandeiraJogador } from './Bandeira.jsx'
import FolhaInferior from './FolhaInferior.jsx'
import Gramado from './Gramado.jsx'
import MenuDoJogador from './MenuDoJogador.jsx'
import PosBadge from './PosBadge.jsx'
import ResumoJogador from './ResumoJogador.jsx'
import SectionTitle from './ui/SectionTitle.jsx'

const FORA = 100 // indisponível só entra se não houver mais ninguém
const MOTIVOS = { suspensao: 'suspenso', lesao: 'machucado' }

// Menu da formação, no canto de cima do campo
function MenuFormacao({ modelos, modeloId, rotulo, poupar, temAnterior, auto, ocupado, aoEscolher, aoMelhores, aoAutomatica, aoAnterior, aoPoupar }) {
  const [aberto, setAberto] = useState(false)
  const caixa = useRef(null)

  useEffect(() => {
    if (!aberto) return undefined
    const fora = (e) => !caixa.current?.contains(e.target) && setAberto(false)
    const tecla = (e) => e.key === 'Escape' && setAberto(false)
    document.addEventListener('pointerdown', fora)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('pointerdown', fora)
      document.removeEventListener('keydown', tecla)
    }
  }, [aberto])

  const item = 'flex min-h-11 w-full items-center gap-2.5 px-3 text-left text-sm disabled:opacity-40 hover:bg-slate-800'
  const escolher = (acao) => () => {
    setAberto(false)
    acao()
  }

  return (
    <span ref={caixa} className="relative font-sans tracking-normal normal-case">
      <button
        type="button"
        onClick={() => setAberto((a) => !a)}
        aria-expanded={aberto}
        aria-haspopup="menu"
        aria-label={`Formação ${rotulo}. Mudar`}
        className="flex min-h-10 items-center gap-1 rounded-lg border border-emerald-400/50 bg-slate-900 px-3 text-sm font-bold text-emerald-400"
      >
        {rotulo}
        <ChevronDown aria-hidden="true" className={`size-4 transition-transform ${aberto ? 'rotate-180' : ''}`} />
      </button>
      {aberto && (
        <span role="menu" className="absolute top-full right-0 z-30 mt-1 block max-h-[min(60dvh,28rem)] w-72 overflow-y-auto overscroll-contain rounded-xl border border-slate-700 bg-slate-950 py-1 font-medium text-slate-100 shadow-2xl">
          <button type="button" role="menuitem" onClick={escolher(aoMelhores)} className={item}>
            <Sparkles aria-hidden="true" className="size-4 shrink-0 text-emerald-400" /> Pôr os melhores nesta formação
          </button>
          <button type="button" role="menuitem" disabled={auto || ocupado} onClick={escolher(aoAutomatica)} className={item}>
            <Wand2 aria-hidden="true" className="size-4 shrink-0 text-emerald-400" />
            {auto ? 'Automática (ligada)' : 'Deixar no automático'}
          </button>
          <button type="button" role="menuitem" disabled={!temAnterior || ocupado} onClick={escolher(aoAnterior)} className={item}>
            <RotateCcw aria-hidden="true" className="size-4 shrink-0 text-emerald-400" /> Voltar à escalação anterior
          </button>
          <label className={`${item} cursor-pointer`}>
            <input type="checkbox" checked={poupar || auto} disabled={auto} onChange={(e) => aoPoupar(e.target.checked)} className="size-4 shrink-0 accent-emerald-500" />
            Poupar quem estiver cansado
          </label>
          <span className="mt-1 block border-t border-slate-800 px-3 pt-2 pb-1 text-xs text-slate-500">Formação</span>
          {modelos.map((m) => (
            <button key={m.id} type="button" role="menuitemradio" aria-checked={m.id === modeloId} onClick={escolher(() => aoEscolher(m.id))} className={item}>
              <Check aria-hidden="true" className={`size-4 shrink-0 text-emerald-400 ${m.id === modeloId ? '' : 'invisible'}`} />
              {m.rotulo ?? m.formacao}
            </button>
          ))}
        </span>
      )}
    </span>
  )
}

// Linha de um reserva: a nota já é a do lugar pedido (lugar nulo = a de origem)
function Reserva({ j, nota, desconto, fora, energia, aoTocar }) {
  return (
    <button type="button" onClick={aoTocar} className="flex min-h-11 w-full items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 text-left hover:border-emerald-400/50">
      <PosBadge pos={j.posicao} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1 text-xs">
          <BandeiraJogador id={j.id} />
          <span className="min-w-0 truncate">{nomeCurto(j.nome)}</span>
        </span>
        {fora ? (
          <span className="block text-[10px] font-semibold text-red-300">{MOTIVOS[fora.motivo] ?? 'indisponível'}</span>
        ) : (
          energia != null && energia < 85 && <span className="block text-[10px] text-amber-300">energia {energia}%</span>
        )}
      </span>
      <span className={`shrink-0 text-sm font-bold tabular-nums ${desconto > 0 ? 'text-amber-300' : 'text-slate-200'}`}>
        {nota}
        {desconto > 0 && '▼'}
      </span>
    </button>
  )
}

// Campo do dono: a formação muda no menu de cima; tocar num jogador abre as opções em volta dele.
// Nada vale até "Salvar" (salvar_escalacao); "Desfazer" volta ao que está gravado.
// base: { modelos, perdas, plano, auto, poupar, temAnterior }; aoGravar: recarrega depois de salvar.
export default function EditorEscalacao({ clubeId, base, elenco, titulares, numeros, fora, energias, aoGravar, aoRenovar }) {
  const { modelos, perdas } = base
  const avisar = useToast()
  const { ocupado, executar } = useAcao()
  const porId = useMemo(() => new Map([...titulares.map((t) => [t.jogador_id, t.jogador]), ...elenco.map((j) => [j.id, j])]), [elenco, titulares])

  const perda = (j, lugar) => perdaNoLugar(perdas, j, lugar)
  const notaEm = (j, lugar) => j.nota - perda(j, lugar)
  // Para escolher sozinho, conta também o cansaço (mesma conta do simulador) e quem está fora
  const valorEm = (j, lugar) => {
    const energia = energias?.get(j.id)?.energia ?? 100
    const cansaco = 0.08 * Math.min(Math.max((92 - energia) / 42, 0), 1)
    return j.nota * (1 - cansaco) - perda(j, lugar) - (fora?.has(j.id) ? FORA : 0)
  }

  const [gravado] = useState(() => {
    // Com escalação própria, mostra a escolha do dono; quem saiu do clube desde então é trocado pelo melhor que sobrou
    const noElenco = new Set(elenco.map((j) => j.id))
    const partida = base.plano.length === 11 ? base.plano : titulares
    const modelo = modeloDe(modelos, partida.map((t) => t.posicao_slot))
    const livres = [...partida]
    const time = modelo.slots.map((lugar) => {
      const i = livres.findIndex((t) => t.posicao_slot === lugar && noElenco.has(t.jogador_id))
      return i < 0 ? null : livres.splice(i, 1)[0].jogador_id
    })
    return { modeloId: modelo.id, poupar: base.poupar, time: time.includes(null) ? distribuir(elenco, modelo.slots, valorEm) : time }
  })
  const [modeloId, setModeloId] = useState(gravado.modeloId)
  const [time, setTime] = useState(gravado.time)
  const [poupar, setPoupar] = useState(gravado.poupar)
  const [menu, setMenu] = useState(null) // índice do lugar com as opções abertas
  const [escolha, setEscolha] = useState(null) // { tipo: 'mover', lugar } | { tipo: 'entrar', id }
  const [trocando, setTrocando] = useState(null) // índice do lugar com a lista de reservas aberta
  const [ficha, setFicha] = useState(null) // { id, aba }
  const [verReservas, setVerReservas] = useState(false)
  const fecharFicha = useCallback(() => setFicha(null), [])
  const fecharTroca = useCallback(() => setTrocando(null), [])
  const fecharMenu = useCallback(() => setMenu(null), [])

  const modelo = modelos.find((m) => m.id === modeloId)
  const mudou = modeloId !== gravado.modeloId || poupar !== gravado.poupar || time.some((id, i) => id !== gravado.time[i])
  const escalados = time.map((id, i) => {
    const jogador = porId.get(id)
    return { slot: i + 1, jogador_id: id, posicao_slot: modelo.slots[i], jogador, perda: perda(jogador, modelo.slots[i]) }
  })
  const noCampo = posicionarTitulares(modelo.formacao, escalados)
  const media = escalados.reduce((s, t) => s + t.jogador.nota - t.perda, 0) / 11
  const reservas = elenco.filter((j) => !time.includes(j.id)).sort((a, b) => b.nota - a.nota)
  const lugarTrocando = trocando != null ? modelo.slots[trocando] : null

  // Titular da escalação do dono que não pode jogar agora: quem entra no lugar dele
  const cobertos = mudou || base.auto ? [] : base.plano.filter((p) => !titulares.some((t) => t.slot === p.slot && t.jogador_id === p.jogador_id))

  function aplicar(novo) {
    setMenu(null)
    if (porId.get(novo[0]).posicao !== 'GK') return avisar('No gol só pode jogar goleiro.', 'erro')
    if (novo.slice(1).some((id) => porId.get(id).posicao === 'GK')) return avisar('Goleiro não joga na linha.', 'erro')
    setTime(novo)
    setEscolha(null)
    setTrocando(null)
  }

  const porNoLugar = (lugar, id) => aplicar(time.map((atual, i) => (i === lugar ? id : atual)))

  function tocarNoCampo({ slot }) {
    const i = slot - 1
    if (!escolha) return setMenu(i)
    if (escolha.tipo === 'entrar') return porNoLugar(i, escolha.id)
    if (escolha.lugar === i) return setEscolha(null)
    const novo = [...time]
    ;[novo[i], novo[escolha.lugar]] = [novo[escolha.lugar], novo[i]]
    aplicar(novo)
  }

  function mudarFormacao(id) {
    const novo = modelos.find((m) => m.id === id)
    // Os mesmos 11, redistribuídos onde rendem mais. O goleiro é sempre o primeiro lugar
    setTime([time[0], ...distribuir(time.slice(1).map((j) => porId.get(j)), novo.slots.slice(1), notaEm)])
    setModeloId(id)
    setEscolha(null)
  }

  function desfazer() {
    setModeloId(gravado.modeloId)
    setTime(gravado.time)
    setPoupar(gravado.poupar)
    setEscolha(null)
  }

  const salvar = () =>
    executar('salvar_escalacao', { p_clube: clubeId, p_modelo: modeloId, p_jogadores: time, p_poupar: poupar }, 'Escalação salva!', aoGravar)

  const verFicha = (aba) => () => {
    setFicha({ id: time[menu], aba })
    setMenu(null)
  }
  const jogadorDaFicha = ficha ? porId.get(ficha.id) : null
  const lugarDaFicha = ficha ? time.indexOf(ficha.id) : -1
  const jogadorEscolhido = escolha ? porId.get(escolha.id ?? time[escolha.lugar]) : null

  return (
    <div>
      <SectionTitle
        as="h3"
        className="mb-2"
        direita={
          <MenuFormacao
            modelos={modelos}
            modeloId={modeloId}
            rotulo={modelo.formacao}
            poupar={poupar}
            temAnterior={base.temAnterior}
            auto={base.auto && !mudou}
            ocupado={ocupado}
            aoEscolher={mudarFormacao}
            aoMelhores={() => {
              setTime(distribuir(elenco, modelo.slots, valorEm))
              setEscolha(null)
            }}
            aoAutomatica={() => (base.auto ? desfazer() : executar('escalacao_automatica', { p_clube: clubeId }, 'Escalação automática ligada.', aoGravar))}
            aoAnterior={() => executar('escalacao_anterior', { p_clube: clubeId }, 'Voltou à escalação anterior.', aoGravar)}
            aoPoupar={setPoupar}
          />
        }
      >
        Escalação
      </SectionTitle>

      {escolha && (
        <p role="status" className="mb-2 flex items-center justify-between gap-2 rounded-lg border border-emerald-400/50 bg-slate-900 px-3 py-1 text-xs">
          <span>
            {escolha.tipo === 'mover' ? 'Toque em quem troca de lugar com ' : 'Toque em quem sai para entrar '}
            <b>{nomeCurto(jogadorEscolhido.nome)}</b>.
          </span>
          <button type="button" onClick={() => setEscolha(null)} className="min-h-9 shrink-0 px-2 font-semibold text-emerald-400">
            Cancelar
          </button>
        </p>
      )}

      <Gramado noCampo={noCampo} numeros={numeros} fora={fora} energias={energias} selecionado={escolha?.tipo === 'mover' ? escolha.lugar + 1 : null} aoTocar={tocarNoCampo}>
        {menu != null && (
          <MenuDoJogador
            titular={noCampo.find((t) => t.slot === menu + 1)}
            aoFechar={fecharMenu}
            opcoes={[
              { chave: 'substituir', rotulo: 'Substituir', Icone: ArrowLeftRight, aoEscolher: () => { setTrocando(menu); setMenu(null) } },
              ...(menu === 0 ? [] : [{ chave: 'mover', rotulo: 'Mover', Icone: Move, aoEscolher: () => { setEscolha({ tipo: 'mover', lugar: menu }); setMenu(null) } }]),
              { chave: 'caracteristicas', rotulo: 'Qualidades', Icone: Gauge, aoEscolher: verFicha('caracteristicas') },
              { chave: 'contrato', rotulo: 'Contrato', Icone: FileText, aoEscolher: verFicha('contrato') },
              { chave: 'historico', rotulo: 'Histórico', Icone: History, aoEscolher: verFicha('historico') },
            ]}
          />
        )}
      </Gramado>

      {mudou ? (
        <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 mt-3 rounded-xl border border-emerald-400/50 bg-slate-950 p-2 lg:bottom-2">
          <p className="mb-2 text-center text-xs text-slate-400">
            Você mudou o time (média {media.toFixed(1).replace('.', ',')}). Só vale depois de salvar.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={ocupado} onClick={desfazer} className="min-h-11 rounded-lg border border-slate-700 px-3 text-sm font-medium disabled:opacity-40">
              Desfazer
            </button>
            <button type="button" disabled={ocupado} onClick={salvar} className="min-h-11 rounded-lg bg-emerald-500 px-3 text-sm font-semibold text-slate-950 disabled:opacity-50">
              {ocupado ? 'Salvando…' : 'Salvar'}
            </button>
          </div>
        </div>
      ) : (
        <p className="mt-2 text-center text-xs text-slate-500">
          {base.auto ? 'Automática: o sistema escolhe antes de cada jogo.' : 'Escalação sua.'} Média {media.toFixed(1).replace('.', ',')}. Toque em um jogador para ver as opções.
        </p>
      )}

      {cobertos.map((p) => {
        const entra = titulares.find((t) => t.slot === p.slot)?.jogador
        return (
          <p key={p.slot} className="mt-2 rounded-lg border border-amber-800 bg-amber-950/50 px-3 py-2 text-xs text-amber-300">
            {porId.get(p.jogador_id)?.nome ?? 'Um titular'} não joga a próxima
            {entra && `; entra ${entra.nome}`}. Volta sozinho quando puder.
          </p>
        )
      })}

      <button
        type="button"
        onClick={() => setVerReservas((v) => !v)}
        aria-expanded={verReservas}
        className="mt-2 flex min-h-11 w-full items-center justify-between rounded-lg border border-slate-800 bg-slate-900 px-3 text-sm font-bold text-slate-300"
      >
        Reservas ({reservas.length})
        <span aria-hidden="true" className="text-slate-500">{verReservas ? '▲' : '▼'}</span>
      </button>
      {verReservas && (
        <ul className="mt-2 grid grid-cols-2 gap-2">
          {reservas.map((j) => (
            <li key={j.id}>
              <Reserva j={j} nota={j.nota} desconto={0} fora={fora?.get(j.id)} energia={energias?.get(j.id)?.energia} aoTocar={() => setFicha({ id: j.id, aba: 'geral' })} />
            </li>
          ))}
        </ul>
      )}

      {trocando != null && (
        <FolhaInferior titulo={`Quem entra no lugar de ${nomeCurto(porId.get(time[trocando]).nome)}?`} aoFechar={fecharTroca} centro>
          <p className="text-xs text-slate-400">
            Nota de cada um como {nomeDaPosicao(lugarTrocando).toLowerCase()}. Hoje ali: {notaEm(porId.get(time[trocando]), lugarTrocando)}.
          </p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {reservas
              .filter((j) => (j.posicao === 'GK') === (lugarTrocando === 'GK'))
              .sort((a, b) => valorEm(b, lugarTrocando) - valorEm(a, lugarTrocando))
              .map((j) => (
                <li key={j.id}>
                  <Reserva
                    j={j}
                    nota={notaEm(j, lugarTrocando)}
                    desconto={perda(j, lugarTrocando)}
                    fora={fora?.get(j.id)}
                    energia={energias?.get(j.id)?.energia}
                    aoTocar={() => porNoLugar(trocando, j.id)}
                  />
                </li>
              ))}
          </ul>
        </FolhaInferior>
      )}

      {jogadorDaFicha && (
        <FolhaInferior titulo={`${numeros.get(jogadorDaFicha.id)} · ${jogadorDaFicha.nome}`} icone={<BandeiraJogador id={jogadorDaFicha.id} className="mr-2" />} aoFechar={fecharFicha} centro larga>
          <ResumoJogador
            key={jogadorDaFicha.id}
            jogador={jogadorDaFicha}
            abaInicial={ficha.aba}
            posicaoNoTime={lugarDaFicha >= 0 ? modelo.slots[lugarDaFicha] : undefined}
            perda={lugarDaFicha >= 0 ? escalados[lugarDaFicha].perda : 0}
            aoRenovar={
              aoRenovar &&
              (() => {
                aoRenovar(jogadorDaFicha.id)
                setFicha(null)
              })
            }
            acoes={
              lugarDaFicha < 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setEscolha({ tipo: 'entrar', id: jogadorDaFicha.id })
                    setFicha(null)
                  }}
                  className="min-h-11 rounded-lg bg-emerald-500 px-4 text-sm font-semibold text-slate-950"
                >
                  Pôr no time
                </button>
              )
            }
          />
        </FolhaInferior>
      )}
    </div>
  )
}
