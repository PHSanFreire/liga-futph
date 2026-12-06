import { data } from '../lib/formato.js'

const L = 600
const A = 220
const margem = { e: 52, d: 12, c: 12, b: 26 }

const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })

// Gráfico de linhas em SVG, sem biblioteca. Escala uniforme: no celular fica mais baixo sozinho.
// pontos: [{ dia, cotacao, alvo?, origem? }] em ordem; "alvo" some se nenhum ponto tiver.
// Pontos com origem 'manual' ganham um anel dourado.
export default function GraficoLinha({ pontos, descricao = 'Cotação do reiki' }) {
  if (!pontos || pontos.length === 0) return null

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

  const larguraUtil = L - margem.e - margem.d
  const alturaUtil = A - margem.c - margem.b
  const x = (i) => margem.e + (pontos.length === 1 ? larguraUtil / 2 : (i / (pontos.length - 1)) * larguraUtil)
  const y = (v) => margem.c + (1 - (Number(v) - min) / (max - min)) * alturaUtil
  const linha = (campo) =>
    pontos
      .map((p, i) => (p[campo] == null ? null : `${x(i).toFixed(1)},${y(p[campo]).toFixed(1)}`))
      .filter(Boolean)
      .join(' ')

  return (
    <figure>
      <svg viewBox={`0 0 ${L} ${A}`} role="img" aria-label={descricao} className="w-full">
        {[max - folga, min + folga].map((v) => (
          <g key={v}>
            <line x1={margem.e} x2={L - margem.d} y1={y(v)} y2={y(v)} className="stroke-slate-700" strokeDasharray="3 4" />
            <text x={margem.e - 6} y={y(v) + 5} textAnchor="end" className="fill-slate-400" fontSize="15">
              {numero.format(v)}
            </text>
          </g>
        ))}
        <text x={margem.e} y={A - 6} textAnchor="start" className="fill-slate-400" fontSize="15">{data(pontos[0].dia)}</text>
        <text x={L - margem.d} y={A - 6} textAnchor="end" className="fill-slate-400" fontSize="15">{data(pontos.at(-1).dia)}</text>

        {comAlvo && <polyline points={linha('alvo')} fill="none" strokeWidth="2" strokeDasharray="6 5" className="stroke-cyan-400" />}
        <polyline points={linha('cotacao')} fill="none" strokeWidth="3" strokeLinejoin="round" className="stroke-emerald-400" />

        {pontos.map((p, i) =>
          p.origem === 'manual' ? (
            <circle key={p.dia} cx={x(i)} cy={y(p.cotacao)} r="6" fill="#05060f" strokeWidth="3" className="stroke-ouro">
              <title>{`${data(p.dia)} · manual · ${numero.format(Number(p.cotacao))} ₵`}</title>
            </circle>
          ) : null,
        )}
        {/* Último ponto: onde a cotação está hoje */}
        <circle cx={x(pontos.length - 1)} cy={y(pontos.at(-1).cotacao)} r="4.5" className="fill-emerald-400" />
      </svg>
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
