import { corPosicao, nomeDaPosicao } from '../lib/posicao.js'

// Etiqueta de posição colorida por setor. Cores em lib/posicao.js (`corPosicao`).
export default function PosBadge({ pos, className = '' }) {
  const texto = String(pos ?? '').trim()
  if (!texto) return null
  const cor = corPosicao(texto)
  return (
    <span
      title={nomeDaPosicao(texto)}
      className={`inline-flex min-w-[34px] shrink-0 items-center justify-center rounded border px-1 py-px align-middle text-[11px] leading-4 font-bold whitespace-nowrap ${className}`}
      style={{ backgroundColor: cor.fundo, borderColor: cor.borda, color: cor.texto }}
    >
      {texto.toUpperCase()}
    </span>
  )
}
