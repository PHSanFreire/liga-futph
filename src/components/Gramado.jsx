import { useRef, useState } from 'react'
import { funcaoNoCampo, LIMITES, posicaoNoLugar } from '../lib/campoLivre.js'
import { nomeCurto } from '../lib/nomes.js'
import { corPosicao, nomeDaPosicao } from '../lib/posicao.js'
import { BandeiraJogador } from './Bandeira.jsx'
import { BarraEnergia } from './Energia.jsx'

// Linhas brancas discretas; o contêiner mantém a proporção 100x130, então o desenho não distorce
export function LinhasDoCampo() {
  const linha = { stroke: 'rgba(255,255,255,0.28)', strokeWidth: 0.5, fill: 'none', vectorEffect: 'non-scaling-stroke' }
  return (
    <svg viewBox="0 0 100 130" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden="true">
      <rect x="3" y="3" width="94" height="124" {...linha} />
      <line x1="3" y1="65" x2="97" y2="65" {...linha} />
      <circle cx="50" cy="65" r="11" {...linha} />
      <circle cx="50" cy="65" r="0.8" fill="rgba(255,255,255,0.4)" />
      <rect x="24" y="3" width="52" height="19" {...linha} />
      <rect x="38" y="3" width="24" height="7" {...linha} />
      <rect x="24" y="108" width="52" height="19" {...linha} />
      <rect x="38" y="120" width="24" height="7" {...linha} />
    </svg>
  )
}

function Marcador({ titular, numero, indisponivel, selecionado, destacado, apagado, energia, aoTocar, arrastar, comDedo, arrastando, grande }) {
  const jogador = titular.jogador
  const funcao = funcaoNoCampo(titular.posicao_slot, titular.y)
  const cor = corPosicao(funcao)
  return (
    <button
      type="button"
      onClick={() => aoTocar(titular)}
      {...arrastar}
      aria-pressed={selecionado}
      aria-label={`${jogador?.nome ?? 'Jogador'}, ${nomeDaPosicao(funcao)}, camisa ${numero ?? '—'}, nota ${jogador?.nota ?? '—'}${energia != null ? `, energia ${energia} de 100` : ''}`}
      className={`absolute flex w-[22%] -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center transition-opacity select-none ${apagado ? (destacado === false ? 'opacity-35' : 'opacity-60') : ''} ${arrastar ? 'cursor-grab' : ''} ${arrastar && comDedo ? 'touch-none' : ''} ${arrastando ? 'z-10 cursor-grabbing' : ''}`}
      style={{ left: `${titular.x}%`, top: `${titular.y}%` }}
    >
      <span
        className={`flex size-9 items-center justify-center rounded-full border-2 text-sm font-bold tabular-nums shadow-md ${grande ? 'xl:size-12 xl:text-lg' : ''} ${selecionado || destacado ? 'scale-110 ring-4 ring-white' : indisponivel ? `ring-2 ${indisponivel.sacrificio ? 'ring-amber-400' : 'ring-red-500'}` : ''}`}
        style={{ backgroundColor: cor.fundo, borderColor: cor.borda, color: cor.texto }}
      >
        {numero ?? '—'}
      </span>
      {/* Função dele neste lugar, presa ao círculo */}
      <span
        className={`relative -mt-2 min-w-7 rounded px-1 text-[9px] leading-3 font-extrabold tracking-wide shadow ${grande ? 'xl:-mt-2 xl:min-w-9 xl:text-[11px] xl:leading-4' : ''}`}
        style={{ backgroundColor: cor.texto, color: cor.fundo }}
      >
        {funcao}
      </span>
      {arrastando && (
        <span className="absolute bottom-full mb-1 rounded-md bg-white px-2 py-1 text-xs font-bold whitespace-nowrap text-[#064e36] shadow-lg">{nomeDaPosicao(funcao)}</span>
      )}
      <span className={`w-full truncate text-[11px] leading-[13px] font-semibold text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.9)] ${grande ? 'xl:mt-0.5 xl:text-sm xl:leading-tight' : ''}`}>
        {nomeCurto(jogador?.nome)}
      </span>
      <span className={`flex items-center gap-1 text-[10px] leading-none font-bold text-emerald-300 [text-shadow:0_1px_2px_rgba(0,0,0,0.9)] ${grande ? 'xl:text-xs xl:leading-none' : ''}`}>
        <BandeiraJogador id={titular.jogador_id} />
        {titular.perda > 0 ? (
          <span className="text-amber-300">
            {jogador.nota - titular.perda} <span aria-label="rende menos nesse lugar">▼</span>
          </span>
        ) : (
          (jogador?.nota ?? '—')
        )}
      </span>
      <BarraEnergia valor={energia} className={`mt-0.5 h-[3px] w-8 ${grande ? 'xl:mt-1 xl:h-[5px] xl:w-12' : ''}`} />
    </button>
  )
}

// Campo com os 11 já posicionados (posicionarTitulares).
// selecionado: slot marcado; energias: Map jogador_id -> { energia }, barrinha de cansaço embaixo de cada um.
// destaque: Set de slots que ficam em evidência, com os outros apagados (quem o reserva escolhido pode substituir).
// children: o que fica por cima do campo (MenuDoJogador).
// aoSoltar(slot, x, y): liga o arrastar (menos no goleiro); perdaEm(titular, posicao): nota ao vivo enquanto arrasta.
// comDedo: libera arrastar por toque; desligado, o dedo só rola a página (o mouse arrasta sempre).
// grande: no computador ocupa o que couber da altura da tela, com marcadores maiores.
export default function Gramado({ noCampo, numeros, fora, energias, selecionado = null, destaque = null, aoTocar, aoSoltar, comDedo = false, perdaEm, grande = false, children }) {
  const campo = useRef(null)
  const toque = useRef(null) // { slot, x0, y0, dx, dy, moveu }
  const engolirClique = useRef(false) // o clique que o navegador dispara ao soltar não abre o menu
  const [arrasto, setArrasto] = useState(null) // { slot, x, y }

  const preso = (v, [min, max]) => Math.min(Math.max(v, min), max)
  const lugarDoToque = (e, t) => {
    const { left, top, width, height } = campo.current.getBoundingClientRect()
    return {
      x: preso(((e.clientX - left) / width) * 100 + t.dx, LIMITES.x),
      y: preso(((e.clientY - top) / height) * 100 + t.dy, LIMITES.y),
    }
  }
  const eventos = (titular) => ({
    onPointerDown: (e) => {
      if (e.button !== 0 || toque.current || (e.pointerType === 'touch' && !comDedo)) return
      const { left, top, width, height } = campo.current.getBoundingClientRect()
      engolirClique.current = false
      toque.current = {
        slot: titular.slot,
        dedo: e.pointerId,
        x0: e.clientX,
        y0: e.clientY,
        dx: titular.x - ((e.clientX - left) / width) * 100,
        dy: titular.y - ((e.clientY - top) / height) * 100,
        moveu: false,
      }
      e.currentTarget.setPointerCapture(e.pointerId)
    },
    onPointerMove: (e) => {
      const t = toque.current
      if (!t || t.dedo !== e.pointerId) return
      if (!t.moveu && Math.hypot(e.clientX - t.x0, e.clientY - t.y0) < 8) return
      t.moveu = true
      setArrasto({ slot: t.slot, ...lugarDoToque(e, t) })
    },
    onPointerUp: (e) => {
      const t = toque.current
      if (!t || t.dedo !== e.pointerId) return
      toque.current = null
      setArrasto(null)
      if (!t.moveu) return
      engolirClique.current = true
      const { x, y } = lugarDoToque(e, t)
      aoSoltar(t.slot, x, y)
    },
    onPointerCancel: () => {
      toque.current = null
      setArrasto(null)
    },
  })
  const tocar = (t) => {
    if (engolirClique.current) {
      engolirClique.current = false
      return
    }
    aoTocar(t)
  }
  const aoVivo = (t) => {
    if (arrasto?.slot !== t.slot) return t
    const posicao = posicaoNoLugar(arrasto.x, arrasto.y)
    return { ...t, x: arrasto.x, y: arrasto.y, posicao_slot: posicao, perda: perdaEm(t, posicao) }
  }

  return (
    <div
      ref={campo}
      className={`gramado relative mx-auto aspect-[100/124] w-full max-w-md overflow-hidden rounded-xl border border-emerald-900/60 ${grande ? 'sm:max-w-lg lg:aspect-[100/105] lg:max-w-[clamp(34rem,calc((100dvh-15rem)*0.95),48rem)]' : 'sm:aspect-[100/130]'}`}
      style={{ background: 'repeating-linear-gradient(to bottom, #0b3d26 0 12.5%, #0d4a2d 12.5% 25%)' }}
    >
      <LinhasDoCampo />
      {noCampo.map((t) => (
        <Marcador
          key={t.slot}
          titular={aoVivo(t)}
          arrastar={aoSoltar && t.posicao_slot !== 'GK' ? eventos(t) : undefined}
          comDedo={comDedo}
          arrastando={arrasto?.slot === t.slot}
          numero={numeros.get(t.jogador_id)}
          indisponivel={fora?.get(t.jogador_id)}
          energia={energias?.get(t.jogador_id)?.energia}
          selecionado={selecionado === t.slot}
          destacado={destaque ? destaque.has(t.slot) : undefined}
          apagado={destaque ? !destaque.has(t.slot) : selecionado != null && selecionado !== t.slot}
          aoTocar={tocar}
          grande={grande}
        />
      ))}
      {children}
    </div>
  )
}
