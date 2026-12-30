import { ArrowLeftRight, BatteryLow, Check, ChevronDown, FileText, Gauge, HeartPulse, History, Move, Pencil, RotateCcw, Shirt, Sparkles, Wand2 } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useLiga } from '../contexts/liga.js'
import { useToast } from '../contexts/toast.js'
import { useAcao } from '../hooks/useAcao.js'
import { erroDoDesenho, funcaoNoCampo, funcoesPerto, nomeDoDesenho, posicaoNoLugar, posicionarLivre } from '../lib/campoLivre.js'
import { emDuvida } from '../lib/disponibilidade.js'
import { distribuir, modeloDe, perdaNoLugar } from '../lib/escalacao.js'
import { posicionarTitulares } from '../lib/formacoes.js'
import { nomeCurto } from '../lib/nomes.js'
import { nomeDaPosicao } from '../lib/posicao.js'
import AvisosDoClube from './AvisosDoClube.jsx'
import { BandeiraJogador } from './Bandeira.jsx'
import BotoesPequenos from './BotoesPequenos.jsx'
import { BarraEnergia } from './Energia.jsx'
import CaraZangada from './CaraZangada.jsx'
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

const motivoFora = (i, hoje) => (emDuvida(i, hoje) ? (i.sacrificio ? 'no sacrifício' : 'não está 100%') : (MOTIVOS[i.motivo] ?? 'indisponível'))

// Joga naquele lugar: é a posição dele ou uma das outras que ele também faz
const fazAFuncao = (j, lugar) => j.posicao === lugar || Boolean(j.posicoes?.includes(lugar))

// Lista de quem pode entrar num lugar: primeiro quem faz a função, em destaque; os outros embaixo, apagados.
// itens: [{ jogador, no(tom) }], já na ordem certa
function PorFuncao({ itens, lugar }) {
  const daFuncao = itens.filter((i) => fazAFuncao(i.jogador, lugar))
  const outros = itens.filter((i) => !fazAFuncao(i.jogador, lugar))
  const nome = nomeDaPosicao(lugar)
  const grupo = (lista, tom) => (
    <ul className="grid gap-2 sm:grid-cols-2">
      {lista.map((i) => <li key={i.jogador.id} className="min-w-0">{i.no(tom)}</li>)}
    </ul>
  )
  return (
    <>
      {daFuncao.length > 0 ? (
        <>
          <h4 className="text-sm font-bold text-emerald-400">Fazem a função: {nome} ({daFuncao.length})</h4>
          {grupo(daFuncao, 'destaque')}
        </>
      ) : (
        <p className="text-sm text-amber-300">Ninguém aqui faz a função de {nome.toLowerCase()}.</p>
      )}
      {outros.length > 0 && (
        <>
          <h4 className="pt-1 text-xs font-semibold text-slate-400">Improvisados ({outros.length})</h4>
          {grupo(outros, daFuncao.length > 0 ? 'apagado' : undefined)}
        </>
      )}
    </>
  )
}

const TONS = { destaque: 'border-emerald-400 bg-emerald-950', apagado: 'border-slate-800 bg-slate-900 opacity-50 hover:opacity-100 focus-visible:opacity-100' }

// Linha de um jogador: a nota já é a do lugar pedido (lugar nulo = a de origem). detalhe: linha extra; tom: chave de TONS
function Reserva({ j, nota, desconto, fora, energia, humor, detalhe, tom, aoTocar }) {
  const { hoje } = useLiga()
  return (
    <button type="button" onClick={aoTocar} className={`flex min-h-11 w-full items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left hover:border-emerald-400/50 ${TONS[tom] ?? 'border-slate-800 bg-slate-900'}`}>
      <PosBadge pos={j.posicao} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1 text-xs">
          <BandeiraJogador id={j.id} />
          <span className="min-w-0 truncate">{nomeCurto(j.nome)}</span>
          <CaraZangada humor={humor} className="size-3.5" />
        </span>
        {fora && <span className={`block text-[10px] font-semibold ${emDuvida(fora, hoje) ? 'text-amber-300' : 'text-red-300'}`}>{motivoFora(fora, hoje)}</span>}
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
// urgentes: avisos da tela para a barrinha (AvisosDoClube). humores: Map jogador -> linha de humor_elenco.
export default function EditorEscalacao({ clubeId, base, elenco, titulares, numeros, fora, energias, aoGravar, aoRenovar, urgentes, humores }) {
  const { modelos, perdas } = base
  const avisar = useToast()
  const { hoje } = useLiga()
  const { ocupado, executar } = useAcao()
  const porId = useMemo(() => new Map([...titulares.map((t) => [t.jogador_id, t.jogador]), ...elenco.map((j) => [j.id, j])]), [elenco, titulares])

  const perda = (j, lugar) => perdaNoLugar(perdas, j, lugar)
  const notaEm = (j, lugar) => j.nota - perda(j, lugar)
  // Para escolher sozinho, conta também o cansaço (mesma conta do simulador) e quem está fora
  const valorEm = (j, lugar) => {
    const energia = energias?.get(j.id)?.energia ?? 100
    const cansaco = 0.08 * Math.min(Math.max((92 - energia) / 42, 0), 1)
    return j.nota * (1 - cansaco) - perda(j, lugar) - (!fora?.has(j.id) ? 0 : fora.get(j.id).sacrificio ? j.nota * 0.08 : FORA)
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
  const [funcaoDe, setFuncaoDe] = useState(null) // índice do lugar com a lista de funções aberta
  const fecharFuncao = useCallback(() => setFuncaoDe(null), [])
  const [ficha, setFicha] = useState(null) // { id, aba }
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

  // Quem não está 100% e entrou agora no time: ao salvar, joga no sacrifício (_sacrificio_ao_salvar no banco)
  const noSacrificio = time.filter((id) => emDuvida(fora?.get(id), hoje) && (fora.get(id).sacrificio || !gravado.time.includes(id))).map((id) => nomeCurto(porId.get(id).nome))
  const doMenu = menu != null ? fora?.get(time[menu]) : null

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

  // Muda só a função: ninguém sai do lugar. O desenho vira campo livre com os pontos de agora
  const pontosDeAgora = () => [...noCampo].sort((a, b) => a.slot - b.slot).map((t) => [t.x, t.y].map((v) => Math.round(v * 10) / 10))
  function opcoesDeFuncao(i) {
    const pontos = pontosDeAgora()
    const [x, y] = pontos[i]
    const jogador = porId.get(time[i])
    return [...new Set([slots[i], ...funcoesPerto(x, y)])]
      .map((posicao) => {
        const novos = slots.map((p, k) => (k === i ? posicao : p))
        const erro = posicao === slots[i] ? null : erroDoDesenho(novos, pontos)
        return { posicao, funcao: funcaoNoCampo(posicao, y), nota: notaEm(jogador, posicao), desconto: perda(jogador, posicao), impede: erro?.split('. ')[0], novos, pontos }
      })
      .sort((a, b) => b.nota - a.nota)
  }
  function mudarFuncao({ posicao, novos, pontos }) {
    if (posicao !== slots[funcaoDe]) {
      setSlots(novos)
      setCampo(pontos)
      setModeloId(null)
    }
    setFuncaoDe(null)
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
  // Reserva escolhido para entrar: em evidência no campo, os lugares onde ele faz a função (vazio = nenhum, e ninguém se apaga)
  const lugaresDele = escolha?.tipo === 'entrar' ? new Set(escalados.filter((t) => fazAFuncao(porId.get(escolha.id), t.posicao_slot)).map((t) => t.slot)) : null
  const jogadorEscolhido = escolha ? porId.get(escolha.id ?? time[escolha.lugar]) : null

  return (
    <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_22rem] xl:gap-x-6">
      <div className="min-w-0">
      <AvisosDoClube
        className="-mx-4 mb-3 px-4 lg:mx-0 lg:px-0"
        urgentes={urgentes}
        trocas={cobertos.map((p) => {
          const entra = titulares.find((t) => t.slot === p.slot)?.jogador
          return { chave: `t-${p.slot}`, texto: `${nomeCurto(porId.get(p.jogador_id)?.nome ?? 'Um titular')} ${emDuvida(fora?.get(p.jogador_id), hoje) ? 'não está 100%' : 'não joga a próxima'}${entra ? `, entra ${nomeCurto(entra.nome)}` : ''}` }
        })}
      />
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
            {lugaresDele && (lugaresDele.size > 0 ? ' Em destaque, quem joga na função dele.' : ' Nenhum titular joga na função dele.')}
          </span>
          <button type="button" onClick={() => setEscolha(null)} className="min-h-9 shrink-0 px-2 font-semibold text-emerald-400">
            Cancelar
          </button>
        </p>
      )}

      <Gramado grande noCampo={noCampo} numeros={numeros} fora={fora} energias={energias} selecionado={escolha?.tipo === 'mover' ? escolha.lugar + 1 : null} destaque={lugaresDele?.size ? lugaresDele : null} aoTocar={tocarNoCampo} aoSoltar={soltar} comDedo={editando} perdaEm={(t, posicao) => perda(t.jogador, posicao)}>
        {menu != null && (
          <MenuDoJogador
            titular={noCampo.find((t) => t.slot === menu + 1)}
            aoFechar={fecharMenu}
            opcoes={[
              { chave: 'substituir', rotulo: 'Substituir', Icone: ArrowLeftRight, aoEscolher: () => { setTrocaCom('reservas'); setTrocando(menu); setMenu(null) } },
              ...(menu === 0 ? [] : [{ chave: 'mover', rotulo: 'Mover', Icone: Move, aoEscolher: () => { setEscolha({ tipo: 'mover', lugar: menu }); setMenu(null) } }]),
              ...(menu === 0 ? [] : [{ chave: 'funcao', rotulo: 'Função', Icone: Shirt, aoEscolher: () => { setFuncaoDe(menu); setMenu(null) } }]),
              { chave: 'caracteristicas', rotulo: 'Qualidades', Icone: Gauge, aoEscolher: verFicha('caracteristicas') },
              // Titular que não está 100%: o lugar do Contrato vira a decisão de ele jogar (só cabem cinco opções no celular)
              !mudou && emDuvida(doMenu, hoje)
                ? {
                    chave: 'sacrificio',
                    rotulo: doMenu.sacrificio ? 'Deixar fora' : 'Pôr p/ jogar',
                    Icone: HeartPulse,
                    destaque: true,
                    aoEscolher: () => {
                      const nome = nomeCurto(porId.get(time[menu]).nome)
                      const sim = !doMenu.sacrificio
                      setMenu(null)
                      executar('jogar_no_sacrificio', { p_jogador: time[menu], p_sim: sim }, sim ? `${nome} joga no sacrifício.` : `${nome} fica fora até se recuperar.`, aoGravar)
                    },
                  }
                : { chave: 'contrato', rotulo: 'Contrato', Icone: FileText, aoEscolher: verFicha('contrato') },
              // Com seis opções o arco não cabe no celular: na linha, o histórico fica só na aba da janela de Qualidades
              ...(menu === 0 ? [{ chave: 'historico', rotulo: 'Histórico', Icone: History, aoEscolher: verFicha('historico') }] : []),
            ]}
          />
        )}
      </Gramado>
      </div>

      {/* No computador, coluna ao lado do campo. Em tela menor a caixa some (contents) para a barra de salvar continuar grudada embaixo */}
      <div className="max-xl:contents xl:min-w-0 xl:pt-1">
      {mudou ? (
        <div className="sticky bottom-[calc(0.5rem+env(safe-area-inset-bottom))] z-10 mt-3 rounded-xl border border-emerald-400/50 bg-slate-950 p-2 lg:bottom-2 xl:static xl:mt-0">
          <p className="mb-2 text-center text-xs text-slate-400">
            Você mudou o time (média {media.toFixed(1).replace('.', ',')}). Só vale depois de salvar.
          </p>
          {noSacrificio.length > 0 && (
            <p className="mb-2 text-center text-xs text-amber-300">
              No sacrifício: {noSacrificio.join(', ')}. Pode render menos e tem risco de recaída.
            </p>
          )}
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
          {base.auto ? 'Automática: o sistema escolhe antes de cada jogo.' : 'Escalação sua.'}
          {editando && <span className="hidden any-pointer-coarse:inline"> Arraste para mudar de lugar.</span>}
        </p>
      )}

      <BotoesPequenos
        className="mt-2"
        rotulo="Ações do time"
        itens={[
          {
            chave: 'melhores',
            rotulo: 'Melhores',
            Icone: Sparkles,
            dica: 'Pôr os melhores nesta formação',
            aoTocar: () => {
              setTime(distribuir(elenco, slots, valorEm))
              setEscolha(null)
            },
          },
          {
            chave: 'auto',
            rotulo: 'Auto',
            Icone: Wand2,
            dica: base.auto && !mudou ? 'Automático ligado: o sistema escolhe o time antes de cada jogo' : 'Deixar o sistema escolher o time antes de cada jogo',
            ligado: base.auto && !mudou,
            desligado: (base.auto && !mudou) || ocupado,
            aoTocar: () => (base.auto ? desfazer() : executar('escalacao_automatica', { p_clube: clubeId }, 'Escalação automática ligada.', aoGravar)),
          },
          {
            chave: 'anterior',
            rotulo: 'Anterior',
            Icone: RotateCcw,
            dica: 'Voltar à escalação anterior',
            desligado: !base.temAnterior || ocupado,
            aoTocar: () => executar('escalacao_anterior', { p_clube: clubeId }, 'Voltou à escalação anterior.', aoGravar),
          },
          {
            chave: 'poupar',
            rotulo: 'Poupar',
            Icone: BatteryLow,
            dica: 'Poupar quem estiver cansado',
            ligado: poupar || (base.auto && !mudou),
            desligado: base.auto && !mudou,
            aoTocar: () => setPoupar((v) => !v),
          },
        ]}
      />

      <h4 className="mt-3 text-sm font-bold text-slate-300">Reservas ({reservas.length})</h4>
      <ul className="mt-1.5 grid grid-cols-2 gap-1.5 xl:gap-2">
        {reservas.map((j) => (
          <li key={j.id}>
            <Reserva j={j} nota={j.nota} desconto={0} fora={fora?.get(j.id)} energia={energias?.get(j.id)?.energia} humor={humores?.get(j.id)} aoTocar={() => setFicha({ id: j.id, aba: 'geral' })} />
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

      {funcaoDe != null && (
        <FolhaInferior titulo={`Função de ${nomeCurto(porId.get(time[funcaoDe]).nome)}`} aoFechar={fecharFuncao} centro>
          <p className="text-xs text-slate-400">Ele fica no mesmo lugar. A nota é a de cada função.</p>
          <ul className="space-y-2">
            {opcoesDeFuncao(funcaoDe).map((o) => {
              const atual = o.posicao === slots[funcaoDe]
              return (
                <li key={o.posicao}>
                  <button
                    type="button"
                    disabled={Boolean(o.impede)}
                    aria-pressed={atual}
                    onClick={() => mudarFuncao(o)}
                    className={`flex min-h-12 w-full items-center gap-2 rounded-lg border bg-slate-900 px-3 py-1.5 text-left disabled:opacity-50 ${atual ? 'border-emerald-400' : 'border-slate-800'}`}
                  >
                    <PosBadge pos={o.funcao} />
                    <span className="min-w-0 flex-1 text-sm">
                      {nomeDaPosicao(o.funcao)}
                      {atual && <span className="text-xs text-emerald-400"> · agora</span>}
                      {o.impede && <span className="block text-xs text-slate-400">{o.impede}</span>}
                    </span>
                    <span className={`text-sm font-bold tabular-nums ${o.desconto > 0 ? 'text-amber-300' : 'text-slate-200'}`}>
                      {o.nota}
                      {o.desconto > 0 && '▼'}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </FolhaInferior>
      )}

      {trocando != null && (
        <FolhaInferior titulo={trocaCom === 'titulares' ? `Trocar ${nomeCurto(porId.get(time[trocando]).nome)} de lugar` : `Quem entra no lugar de ${nomeCurto(porId.get(time[trocando]).nome)}?`} aoFechar={fecharTroca} centro>
          {/* O goleiro só troca com outro goleiro, então não tem titular para inverter */}
          {trocando !== 0 && <Tabs className="" opcoes={[['reservas', 'Reservas'], ['titulares', 'Titulares']]} ativa={trocaCom} aoMudar={setTrocaCom} />}
          <p className="text-xs text-slate-400">
            Nota de cada um como {nomeDaPosicao(lugarTrocando).toLowerCase()}. Hoje ali: {notaEm(porId.get(time[trocando]), lugarTrocando)}.
          </p>
          <PorFuncao
            lugar={lugarTrocando}
            itens={trocaCom === 'titulares'
              ? escalados
                .filter((t) => t.slot !== 1 && t.slot !== trocando + 1)
                .sort((a, b) => notaEm(b.jogador, lugarTrocando) - notaEm(a.jogador, lugarTrocando))
                .map((t) => ({
                  jogador: t.jogador,
                  no: (tom) => (
                    <Reserva
                      tom={tom}
                      j={t.jogador}
                      nota={notaEm(t.jogador, lugarTrocando)}
                      desconto={perda(t.jogador, lugarTrocando)}
                      fora={fora?.get(t.jogador_id)}
                      energia={energias?.get(t.jogador_id)?.energia}
                      humor={humores?.get(t.jogador_id)}
                      detalhe={`${nomeCurto(porId.get(time[trocando]).nome)} vai para ${t.posicao_slot}: ${notaEm(porId.get(time[trocando]), t.posicao_slot)}`}
                      aoTocar={() => inverter(trocando, t.slot - 1)}
                    />
                  ),
                }))
              : reservas
              .filter((j) => (j.posicao === 'GK') === (lugarTrocando === 'GK'))
              .sort((a, b) => valorEm(b, lugarTrocando) - valorEm(a, lugarTrocando))
              .map((j) => ({
                jogador: j,
                no: (tom) => (
                  <Reserva
                    tom={tom}
                    j={j}
                    nota={notaEm(j, lugarTrocando)}
                    desconto={perda(j, lugarTrocando)}
                    fora={fora?.get(j.id)}
                    energia={energias?.get(j.id)?.energia}
                    humor={humores?.get(j.id)}
                    aoTocar={() => porNoLugar(trocando, j.id)}
                  />
                ),
              }))}
          />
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
                    // o banco fica abaixo do campo: volta para ele depois que a janela fecha
                    setTimeout(() => document.getElementById('escalacao')?.scrollIntoView({ behavior: 'smooth' }), 100)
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
