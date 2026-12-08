import { useEffect, useRef, useState } from 'react'
import { data, moeda } from '../lib/formato.js'

const A = 200 // altura fixa, em px
const FONTE = 12 // px, igual no celular e no desktop
const LARGURA_CARACTERE = 7 // largura média de um caractere a 12px, para reservar a margem esquerda
const margem = { d: 12, c: 12, b: 28 }

const compacto = (digitos) => new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: digitos })

// Rótulo curto do eixo ("10 mi", "9,7 mi"); se dois rótulos saírem iguais, usa mais uma casa
function rotulos(valores) {
  for (const digitos of [1, 2]) {
    const textos = valores.map((v) => compacto(digitos).format(v))
    if (new Set(textos).size === textos.length || digitos === 2) return textos
  }
  return []
}

// Largura real do elemento, para desenhar o SVG em pixels (o texto não cresce nem encolhe com a tela)
function useLargura() {
  const ref = useRef(null)
  const [largura, setLargura] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const medir = () => setLargura(Math.round(el.clientWidth))
    medir()
    const observador = new ResizeObserver(medir)
    observador.observe(el)
    return () => observador.disconnect()
  }, [])
  return [ref, largura]
}

// Gráfico de linhas em SVG, sem biblioteca. O SVG usa a largura real da tela; o texto fica em 12px.
// pontos: [{ dia, cotacao, alvo?, origem? }] em ordem; "alvo" some se nenhum ponto tiver.
// Pontos com origem 'manual' ganham um anel dourado. Tocar/passar o mouse num ponto mostra o valor completo.
export default function GraficoLinha({ pontos, descricao = 'Cotação do rake' }) {
  const [ref, medida] = useLargura()
  if (!pontos || pontos.length === 0) return null

  const L = medida || 320
  const comAlvo = pontos.some((p) => p.alvo !== null && p.alvo !== undefined)
  const valores = pontos.flatMap((p) => [Number(p.cotacao), ...(comAlvo && p.alvo != null ? [Number(p.alvo)] : [])]).filter(Number.isFinite)
  let min = Math.min(...valores)
  let max = Math.max(...valores)
  if (min === max) {
    min -= 1
    max += 1
  }
  const folga = (max - min) * 0.08
  min -= folga
  max += folga

  const marcas = [max - folga, min + folga]
  const textos = rotulos(marcas)
  // Margem esquerda sob medida para o maior rótulo
  const esquerda = Math.max(...textos.map((t) => t.length)) * LARGURA_CARACTERE + 14

  const larguraUtil = Math.max(L - esquerda - margem.d, 1)
  const alturaUtil = A - margem.c - margem.b
  const x = (i) => esquerda + (pontos.length === 1 ? larguraUtil / 2 : (i / (pontos.length - 1)) * larguraUtil)
  const y = (v) => margem.c + (1 - (Number(v) - min) / (max - min)) * alturaUtil
  const linha = (campo) =>
    pontos
      .map((p, i) => (p[campo] == null ? null : `${x(i).toFixed(1)},${y(p[campo]).toFixed(1)}`))
      .filter(Boolean)
      .join(' ')

  return (
    <figure>
      <div ref={ref} className="w-full">
        <svg width={L} height={A} viewBox={`0 0 ${L} ${A}`} role="img" aria-label={descricao} className="block max-w-full overflow-visible">
          {marcas.map((v, i) => (
            <g key={v}>
              <line x1={esquerda} x2={L - margem.d} y1={y(v)} y2={y(v)} className="stroke-slate-700" strokeDasharray="3 4" />
              <text x={esquerda - 6} y={y(v) + 4} textAnchor="end" className="fill-slate-400" fontSize={FONTE}>
                {textos[i]}
              </text>
            </g>
          ))}
          <text x={esquerda} y={A - 8} textAnchor="start" className="fill-slate-400" fontSize={FONTE}>{data(pontos[0].dia)}</text>
          <text x={L - margem.d} y={A - 8} textAnchor="end" className="fill-slate-400" fontSize={FONTE}>{data(pontos.at(-1).dia)}</text>

          {comAlvo && <polyline points={linha('alvo')} fill="none" strokeWidth="2" strokeDasharray="6 5" className="stroke-cyan-400" />}
          <polyline points={linha('cotacao')} fill="none" strokeWidth="2.5" strokeLinejoin="round" className="stroke-emerald-400" />

          {pontos.map((p, i) =>
            p.origem === 'manual' ? (
              <circle key={`m-${p.dia}`} cx={x(i)} cy={y(p.cotacao)} r="5" fill="#0a1220" strokeWidth="2.5" className="stroke-ouro" />
            ) : null,
          )}
          {/* Último ponto: onde a cotação está hoje */}
          <circle cx={x(pontos.length - 1)} cy={y(pontos.at(-1).cotacao)} r="4" className="fill-emerald-400" />

          {/* Áreas de toque invisíveis: o valor completo em ₵ aparece no tooltip */}
          {pontos.map((p, i) => (
            <circle key={`t-${p.dia}`} cx={x(i)} cy={y(p.cotacao)} r="9" fill="transparent">
              <title>{`${data(p.dia)}${p.origem === 'manual' ? ' · manual' : ''} · ${moeda(p.cotacao)}`}</title>
            </circle>
          ))}
        </svg>
      </div>
      <figcaption className="mt-1 flex flex-wrap gap-x-4 text-[11px] text-slate-400">
        <span className="flex items-center gap-1.5"><span aria-hidden="true" className="h-0.5 w-4 bg-emerald-400" />Cotação</span>
        {comAlvo && <span className="flex items-center gap-1.5"><span aria-hidden="true" className="h-0.5 w-4 bg-cyan-400" />Alvo</span>}
        {pontos.some((p) => p.origem === 'manual') && (
          <span className="flex items-center gap-1.5"><span aria-hidden="true" className="size-2.5 rounded-full border-2 border-ouro" />Definida à mão</span>
        )}
      </figcaption>
    </figure>
  )
}
