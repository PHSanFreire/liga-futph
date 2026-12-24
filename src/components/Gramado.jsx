import { nomeCurto } from '../lib/nomes.js'
import { corPosicao } from '../lib/posicao.js'
import { BandeiraJogador } from './Bandeira.jsx'

// Linhas brancas discretas; o contêiner mantém a proporção 100x130, então o desenho não distorce
function LinhasDoCampo() {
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

function Marcador({ titular, numero, indisponivel, selecionado, apagado, energia, aoTocar }) {
  const jogador = titular.jogador
  const cor = corPosicao(titular.posicao_slot)
  return (
    <button
      type="button"
      onClick={() => aoTocar(titular)}
      aria-pressed={selecionado}
      aria-label={`${jogador?.nome ?? 'Jogador'}, camisa ${numero ?? '—'}, nota ${jogador?.nota ?? '—'}`}
      className={`absolute flex w-[22%] -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center transition-opacity ${apagado ? 'opacity-60' : ''}`}
      style={{ left: `${titular.x}%`, top: `${titular.y}%` }}
    >
      <span
        className={`flex size-9 items-center justify-center rounded-full border-2 text-sm font-bold tabular-nums shadow-md ${selecionado ? 'scale-110 ring-4 ring-white' : indisponivel ? 'ring-2 ring-red-500' : ''}`}
        style={{ backgroundColor: cor.fundo, borderColor: cor.borda, color: cor.texto }}
      >
        {numero ?? '—'}
      </span>
      <span className="mt-0.5 w-full truncate text-[11px] leading-tight font-semibold text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.9)]">
        {nomeCurto(jogador?.nome)}
      </span>
      <span className="flex items-center gap-1 text-[10px] leading-none font-bold text-emerald-300 [text-shadow:0_1px_2px_rgba(0,0,0,0.9)]">
        <BandeiraJogador id={titular.jogador_id} />
        {titular.perda > 0 ? (
          <span className="text-amber-300">
            {jogador.nota - titular.perda} <span aria-label="rende menos nesse lugar">▼</span>
          </span>
        ) : (
          (jogador?.nota ?? '—')
        )}
        {energia != null && energia < 85 && <span className={energia < 70 ? 'text-red-300' : 'text-amber-300'}>⚡{energia}</span>}
      </span>
    </button>
  )
}

// Campo com os 11 já posicionados (posicionarTitulares).
// selecionado: slot marcado; energias: Map jogador_id -> { energia }, mostra ⚡ só em quem está cansado.
// children: o que fica por cima do campo (MenuDoJogador).
export default function Gramado({ noCampo, numeros, fora, energias, selecionado = null, aoTocar, children }) {
  return (
    <div
      className="gramado relative mx-auto aspect-[100/118] w-full max-w-md overflow-hidden rounded-xl border border-emerald-900/60 sm:aspect-[100/130]"
      style={{ background: 'repeating-linear-gradient(to bottom, #0b3d26 0 12.5%, #0d4a2d 12.5% 25%)' }}
    >
      <LinhasDoCampo />
      {noCampo.map((t) => (
        <Marcador
          key={t.slot}
          titular={t}
          numero={numeros.get(t.jogador_id)}
          indisponivel={fora?.has(t.jogador_id)}
          energia={energias?.get(t.jogador_id)?.energia}
          selecionado={selecionado === t.slot}
          apagado={selecionado != null && selecionado !== t.slot}
          aoTocar={aoTocar}
        />
      ))}
      {children}
    </div>
  )
}
