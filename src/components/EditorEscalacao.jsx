import { ArrowLeftRight, Check, ChevronDown, FileText, Gauge, History, Move, Pencil, RotateCcw, Sparkles, Wand2 } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useToast } from '../contexts/toast.js'
import { useAcao } from '../hooks/useAcao.js'
import { erroDoDesenho, nomeDoDesenho, posicaoNoLugar, posicionarLivre } from '../lib/campoLivre.js'
import { distribuir, modeloDe, perdaNoLugar } from '../lib/escalacao.js'
import { posicionarTitulares } from '../lib/formacoes.js'
import { nomeCurto } from '../lib/nomes.js'
import { nomeDaPosicao } from '../lib/posicao.js'
import { BandeiraJogador } from './Bandeira.jsx'
import { BarraEnergia } from './Energia.jsx'
import EscolherFormacao from './EscolherFormacao.jsx'
import FolhaInferior from './FolhaInferior.jsx'
import Gramado from './Gramado.jsx'
import MediasDoTime from './MediasDoTime.jsx'
import MenuDoJogador from './MenuDoJogador.jsx'
import PosBadge from './PosBadge.jsx'
import ResumoJogador from './ResumoJogador.jsx'
import SectionTitle from './ui/SectionTitle.jsx'
import Tabs from './ui/Tabs.jsx'

const FORA = 100 // indisponível só entra se não houver mais ninguém
const MOTIVOS = { suspensao: 'suspenso', lesao: 'machucado' }

// Ações sobre o time inteiro, logo abaixo do campo
function AcoesDoTime({ poupar, temAnterior, auto, ocupado, aoMelhores, aoAutomatica, aoAnterior, aoPoupar }) {
  const botao = 'flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg border px-1 text-xs font-semibold disabled:cursor-default'
  const comum = 'border-slate-800 bg-slate-900 text-slate-200 hover:border-emerald-400/50 disabled:opacity-40'
  return (
    <div className="mt-3 space-y-2">
      <div className="grid grid-cols-3 gap-2">
        <button type="button" onClick={aoMelhores} title="Pôr os melhores nesta formação" className={`${botao} ${comum}`}>
          <Sparkles aria-hidden="true" className="size-4 text-emerald-400" /> Os melhores
        </button>
        <button
          type="button"
          disabled={auto || ocupado}
          aria-pressed={auto}
          onClick={aoAutomatica}
          title={auto ? 'O sistema já escolhe o time antes de cada jogo' : 'Deixar o sistema escolher antes de cada jogo'}
          className={`${botao} ${auto ? 'border-emerald-400 bg-emerald-950 text-emerald-400' : comum}`}
        >
          <Wand2 aria-hidden="true" className="size-4 text-emerald-400" /> {auto ? 'Automático ligado' : 'Automático'}
        </button>
        <button type="button" disabled={!temAnterior || ocupado} onClick={aoAnterior} title="Voltar à escalação anterior" className={`${botao} ${comum}`}>
          <RotateCcw aria-hidden="true" className="size-4 text-emerald-400" /> Time anterior
        </button>
      </div>
      <label className={`flex min-h-11 items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-900 px-3 text-sm ${auto ? 'opacity-60' : 'cursor-pointer'}`}>
        Poupar quem estiver cansado
        <input type="checkbox" role="switch" checked={poupar || auto} disabled={auto} onChange={(e) => aoPoupar(e.target.checked)} className="peer sr-only" />
        <span
          aria-hidden="true"
          className="relative h-6 w-11 shrink-0 rounded-full bg-slate-600 transition-colors peer-checked:bg-emerald-500 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-emerald-400 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5"
        />
      </label>
    </div>
  )
}

// Linha de um jogador: a nota já é a do lugar pedido (lugar nulo = a de origem). detalhe: linha extra
function Reserva({ j, nota, desconto, fora, energia, detalhe, aoTocar }) {
  return (
    <button type="button" onClick={aoTocar} className="flex min-h-11 w-full items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 text-left hover:border-emerald-400/50">
      <PosBadge pos={j.posicao} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1 text-xs">
          <BandeiraJogador id={j.id} />
          <span className="min-w-0 truncate">{nomeCurto(j.nome)}</span>
        </span>
        {fora && <span className="block text-[10px] font-semibold text-red-300">{MOTIVOS[fora.motivo] ?? 'indisponível'}</span>}
        {detalhe && <span className="block text-[11px] text-slate-400">{detalhe}</span>}
        {energia != null && <span className="sr-only">Energia {energia} de 100</span>}
        <BarraEnergia valor={energia} className="mt-1 h-1 w-full max-w-20" />
      </span>
      <span className={`shrink-0 text-sm font-bold tabular-nums ${desconto > 0 ? 'text-amber-300' : 'text-slate-200'}`}>
        {nota}
        {desconto > 0 && '▼'}
      </span>
    </button>
  )
}

// Campo do dono: a formação muda no botão de cima (EscolherFormacao); tocar num jogador abre as opções em volta dele.
// Nada vale até "Salvar" (salvar_escalacao); "Desfazer" volta ao que está gravado.
// base: { modelos, perdas, plano, auto, poupar, temAnterior, campo }; aoGravar: recarrega depois de salvar.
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
    const campo = base.plano.length === 11 ? base.campo : null
    const modelo = campo ? null : modeloDe(modelos, partida.map((t) => t.posicao_slot))
    const slots = campo ? partida.map((t) => t.posicao_slot) : modelo.slots
    const livres = [...partida]
    const time = slots.map((lugar) => {
      const i = livres.findIndex((t) => t.posicao_slot === lugar && noElenco.has(t.jogador_id))
      return i < 0 ? null : livres.splice(i, 1)[0].jogador_id
    })
    return { modeloId: modelo?.id ?? null, slots, campo, poupar: base.poupar, time: time.includes(null) ? distribuir(elenco, slots, valorEm) : time }
  })
  const [modeloId, setModeloId] = useState(gravado.modeloId) // nulo no campo livre
  const [slots, setSlots] = useState(gravado.slots) // posição de cada lugar
  const [campo, setCampo] = useState(gravado.campo) // [[x, y]] do campo livre, ou nulo
  const [time, setTime] = useState(gravado.time)
  const [poupar, setPoupar] = useState(gravado.poupar)
  const [menu, setMenu] = useState(null) // índice do lugar com as opções abertas
  const [escolha, setEscolha] = useState(null) // { tipo: 'mover', lugar } | { tipo: 'entrar', id }
  const [trocando, setTrocando] = useState(null) // índice do lugar com a lista de reservas aberta
  const [ficha, setFicha] = useState(null) // { id, aba }
  const [verReservas, setVerReservas] = useState(false)
  const [editando, setEditando] = useState(false) // arrastar com o dedo; ao salvar, o editor recomeça desligado
  const [verFormacoes, setVerFormacoes] = useState(false)
  const fecharFormacoes = useCallback(() => setVerFormacoes(false), [])
  const fecharFicha = useCallback(() => setFicha(null), [])
  const [trocaCom, setTrocaCom] = useState('reservas') // 'reservas' | 'titulares'
  const fecharTroca = useCallback(() => setTrocando(null), [])
  const fecharMenu = useCallback(() => setMenu(null), [])

  const formacao = campo ? nomeDoDesenho(slots, campo) : modelos.find((m) => m.id === modeloId).formacao
  const mudou = modeloId !== gravado.modeloId || JSON.stringify([slots, campo]) !== JSON.stringify([gravado.slots, gravado.campo]) || poupar !== gravado.poupar || time.some((id, i) => id !== gravado.time[i])
  const escalados = time.map((id, i) => {
    const jogador = porId.get(id)
    return { slot: i + 1, jogador_id: id, posicao_slot: slots[i], jogador, perda: perda(jogador, slots[i]) }
  })
  const noCampo = campo ? posicionarLivre(campo, escalados) : posicionarTitulares(formacao, escalados)
  const media = escalados.reduce((s, t) => s + t.jogador.nota - t.perda, 0) / 11
  const reservas = elenco.filter((j) => !time.includes(j.id)).sort((a, b) => b.nota - a.nota)
  const lugarTrocando = trocando != null ? slots[trocando] : null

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

  // Dois titulares trocam de lugar entre si
  const inverter = (a, b) => aplicar(time.map((id, i) => (i === a ? time[b] : i === b ? time[a] : id)))
  const porNoLugar = (lugar, id) => aplicar(time.map((atual, i) => (i === lugar ? id : atual)))

  function tocarNoCampo({ slot }) {
    const i = slot - 1
    if (!escolha) return setMenu(i)
    if (escolha.tipo === 'entrar') return porNoLugar(i, escolha.id)
    if (escolha.lugar === i) return setEscolha(null)
    inverter(i, escolha.lugar)
  }

  // Soltou o jogador: em cima de outro, os dois trocam; em outro lugar, assume a função dali
  function soltar(slot, x, y) {
    const i = slot - 1
    setEscolha(null)
    const emCima = noCampo.find((t) => t.slot !== slot && t.posicao_slot !== 'GK' && Math.abs(t.x - x) < 8 && Math.abs(t.y - y) < 7)
    if (emCima) return inverter(i, emCima.slot - 1)
    const antes = noCampo.find((t) => t.slot === slot)
    // Ajuste pequeno só muda o desenho, não a função
    const posicao = Math.hypot(antes.x - x, antes.y - y) < 6 ? slots[i] : posicaoNoLugar(x, y)
    const novos = slots.map((p, k) => (k === i ? posicao : p))
    const porSlot = [...noCampo].sort((a, b) => a.slot - b.slot)
    const novoCampo = porSlot.map((t) => (t.slot === slot ? [x, y] : [t.x, t.y]).map((v) => Math.round(v * 10) / 10))
    const erro = erroDoDesenho(novos, novoCampo)
    if (erro) return avisar(erro, 'erro')
    setSlots(novos)
    setCampo(novoCampo)
    setModeloId(null)
  }

  function mudarFormacao(id) {
    const novo = modelos.find((m) => m.id === id)
    // Os mesmos 11, redistribuídos onde rendem mais. O goleiro é sempre o primeiro lugar
    setTime([time[0], ...distribuir(time.slice(1).map((j) => porId.get(j)), novo.slots.slice(1), notaEm)])
    setModeloId(id)
    setSlots(novo.slots)
    setCampo(null)
    setEscolha(null)
  }

  function desfazer() {
    setModeloId(gravado.modeloId)
    setSlots(gravado.slots)
    setCampo(gravado.campo)
    setTime(gravado.time)
    setPoupar(gravado.poupar)
    setEscolha(null)
  }

  const salvar = () =>
    campo
      ? executar('salvar_escalacao_livre', { p_clube: clubeId, p_jogadores: time, p_posicoes: slots, p_campo: campo, p_poupar: poupar }, 'Escalação salva!', aoGravar)
      : executar('salvar_escalacao', { p_clube: clubeId, p_modelo: modeloId, p_jogadores: time, p_poupar: poupar }, 'Escalação salva!', aoGravar)

  const verFicha = (aba) => () => {
    setFicha({ id: time[menu], aba })
    setMenu(null)
  }
  const jogadorDaFicha = ficha ? porId.get(ficha.id) : null
  const lugarDaFicha = ficha ? time.indexOf(ficha.id) : -1
  const jogadorEscolhido = escolha ? porId.get(escolha.id ?? time[escolha.lugar]) : null

  return (
    <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_26rem] xl:gap-x-6">
      <div className="min-w-0">
      <SectionTitle
        as="h3"
        className="mb-2"
        direita={
          <>
          {/* Só em tela de toque: com mouse, arrastar não atrapalha a rolagem */}
          <button
            type="button"
            onClick={() => setEditando((v) => !v)}
            aria-pressed={editando}
            className={`hidden min-h-11 items-center gap-1.5 rounded-lg border px-2.5 font-sans text-sm font-semibold tracking-normal normal-case any-pointer-coarse:flex ${editando ? 'border-emerald-400 bg-emerald-500 text-slate-950' : 'border-slate-700 bg-slate-900 text-slate-200'}`}
          >
            {editando ? <Check aria-hidden="true" className="size-4" /> : <Pencil aria-hidden="true" className="size-4" />}
            {editando ? 'Pronto' : 'Editar time'}
          </button>
          <button
            type="button"
            onClick={() => setVerFormacoes(true)}
            aria-haspopup="dialog"
            aria-label={`Formação ${formacao}${campo ? ' livre' : ''}. Mudar`}
            className="flex min-h-11 items-center gap-1 rounded-lg border border-emerald-400/50 bg-slate-900 px-3 font-sans text-sm font-bold tracking-normal text-emerald-400"
          >
            {formacao}
            {campo && <span className="text-xs font-medium">livre</span>}
            <ChevronDown aria-hidden="true" className="size-4" />
          </button>
          </>
        }
      >
        Escalação
      </SectionTitle>
      <MediasDoTime titulares={escalados} reservas={reservas} />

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

      <Gramado grande noCampo={noCampo} numeros={numeros} fora={fora} energias={energias} selecionado={escolha?.tipo === 'mover' ? escolha.lugar + 1 : null} aoTocar={tocarNoCampo} aoSoltar={soltar} comDedo={editando} perdaEm={(t, posicao) => perda(t.jogador, posicao)}>
        {menu != null && (
          <MenuDoJogador
            titular={noCampo.find((t) => t.slot === menu + 1)}
            aoFechar={fecharMenu}
            opcoes={[
              { chave: 'substituir', rotulo: 'Substituir', Icone: ArrowLeftRight, aoEscolher: () => { setTrocaCom('reservas'); setTrocando(menu); setMenu(null) } },
              ...(menu === 0 ? [] : [{ chave: 'mover', rotulo: 'Mover', Icone: Move, aoEscolher: () => { setEscolha({ tipo: 'mover', lugar: menu }); setMenu(null) } }]),
              { chave: 'caracteristicas', rotulo: 'Qualidades', Icone: Gauge, aoEscolher: verFicha('caracteristicas') },
              { chave: 'contrato', rotulo: 'Contrato', Icone: FileText, aoEscolher: verFicha('contrato') },
              { chave: 'historico', rotulo: 'Histórico', Icone: History, aoEscolher: verFicha('historico') },
            ]}
          />
        )}
      </Gramado>
      </div>

      {/* No computador, coluna ao lado do campo. Em tela menor a caixa some (contents) para a barra de salvar continuar grudada embaixo */}
      <div className="max-xl:contents xl:min-w-0 xl:pt-1">
      {mudou ? (
        <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 mt-3 rounded-xl border border-emerald-400/50 bg-slate-950 p-2 lg:bottom-2 xl:static xl:mt-0">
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
        <p className="mt-2 text-center text-xs text-slate-500 xl:text-left">
          {base.auto ? 'Automática: o sistema escolhe antes de cada jogo.' : 'Escalação sua.'} Toque no jogador para ver as opções.{' '}
          <span className="any-pointer-coarse:hidden">Arraste para mudar de lugar.</span>
          <span className="hidden any-pointer-coarse:inline">{editando ? 'Arraste para mudar de lugar.' : 'Para arrastar, ligue Editar time.'}</span>
        </p>
      )}

      <AcoesDoTime
        poupar={poupar}
        temAnterior={base.temAnterior}
        auto={base.auto && !mudou}
        ocupado={ocupado}
        aoMelhores={() => {
          setTime(distribuir(elenco, slots, valorEm))
          setEscolha(null)
        }}
        aoAutomatica={() => (base.auto ? desfazer() : executar('escalacao_automatica', { p_clube: clubeId }, 'Escalação automática ligada.', aoGravar))}
        aoAnterior={() => executar('escalacao_anterior', { p_clube: clubeId }, 'Voltou à escalação anterior.', aoGravar)}
        aoPoupar={setPoupar}
      />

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
        className="mt-2 flex min-h-11 w-full items-center justify-between rounded-lg border border-slate-800 bg-slate-900 px-3 text-sm font-bold text-slate-300 xl:hidden"
      >
        Reservas ({reservas.length})
        <span aria-hidden="true" className="text-slate-500">{verReservas ? '▲' : '▼'}</span>
      </button>
      <h4 className="mt-4 hidden text-sm font-bold text-slate-300 xl:block">Reservas ({reservas.length})</h4>
      <ul className={`mt-2 grid-cols-2 gap-2 xl:grid ${verReservas ? 'grid' : 'hidden'}`}>
        {reservas.map((j) => (
          <li key={j.id}>
            <Reserva j={j} nota={j.nota} desconto={0} fora={fora?.get(j.id)} energia={energias?.get(j.id)?.energia} aoTocar={() => setFicha({ id: j.id, aba: 'geral' })} />
          </li>
        ))}
      </ul>
      </div>

      {verFormacoes && (
        <EscolherFormacao
          modelos={modelos}
          modeloId={modeloId}
          aoFechar={fecharFormacoes}
          aoEscolher={(id) => {
            fecharFormacoes()
            if (id !== modeloId) mudarFormacao(id)
          }}
        />
      )}

      {trocando != null && (
        <FolhaInferior titulo={trocaCom === 'titulares' ? `Trocar ${nomeCurto(porId.get(time[trocando]).nome)} de lugar` : `Quem entra no lugar de ${nomeCurto(porId.get(time[trocando]).nome)}?`} aoFechar={fecharTroca} centro>
          {/* O goleiro só troca com outro goleiro, então não tem titular para inverter */}
          {trocando !== 0 && <Tabs className="" opcoes={[['reservas', 'Reservas'], ['titulares', 'Titulares']]} ativa={trocaCom} aoMudar={setTrocaCom} />}
          <p className="text-xs text-slate-400">
            Nota de cada um como {nomeDaPosicao(lugarTrocando).toLowerCase()}. Hoje ali: {notaEm(porId.get(time[trocando]), lugarTrocando)}.
          </p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {trocaCom === 'titulares' &&
              escalados
                .filter((t) => t.slot !== 1 && t.slot !== trocando + 1)
                .sort((a, b) => notaEm(b.jogador, lugarTrocando) - notaEm(a.jogador, lugarTrocando))
                .map((t) => (
                  <li key={t.jogador_id}>
                    <Reserva
                      j={t.jogador}
                      nota={notaEm(t.jogador, lugarTrocando)}
                      desconto={perda(t.jogador, lugarTrocando)}
                      fora={fora?.get(t.jogador_id)}
                      energia={energias?.get(t.jogador_id)?.energia}
                      detalhe={`${nomeCurto(porId.get(time[trocando]).nome)} vai para ${t.posicao_slot}: ${notaEm(porId.get(time[trocando]), t.posicao_slot)}`}
                      aoTocar={() => inverter(trocando, t.slot - 1)}
                    />
                  </li>
                ))}
            {trocaCom === 'reservas' && reservas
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
            posicaoNoTime={lugarDaFicha >= 0 ? slots[lugarDaFicha] : undefined}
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
