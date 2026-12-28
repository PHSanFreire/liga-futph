import { useId, useRef } from 'react'
import { Link } from 'react-router-dom'
import { nomeCurto } from '../lib/superligas.js'
import Emblema from './Emblema.jsx'

// Oval em pé: tudo é calculado em volta deste centro
const CX = 170
const CY = 225
const FORA = [146, 201]
const DENTRO = [102, 154]
const TEXTO = [124, 177.5]
// Fatias em graus a partir do topo, no sentido do relógio. volta: texto no sentido contrário, para não ficar de cabeça para baixo
const LUGARES = {
  1: { de: -36, ate: 36 },
  champions: { de: 36, ate: 90 },
  continental: { de: 90, ate: 144 },
  copa: { de: 144, ate: 216, volta: true },
  3: { de: 216, ate: 270, volta: true },
  2: { de: 270, ate: 324 },
}

// Uma cor só por superliga, a do emblema dela. A fatia aberta é cheia; as outras, um tom bem claro da mesma cor
const CORES = { 1: '#c2243d', 2: '#0a7a9e', 4: '#8f1220', 5: '#2b62c9', 6: '#c2470c', 7: '#6d35c9', 8: '#0d7f42', 9: '#155e75' }
// Misturado com o fundo e o texto do tema: serve no claro e no escuro
const suave = (cor) => `color-mix(in oklab, ${cor} 24%, var(--color-slate-900))`
const letra = (cor) => `color-mix(in oklab, ${cor} 45%, var(--color-slate-100))`

const ponto = ([rx, ry], graus) => {
  const t = (graus * Math.PI) / 180
  return `${(CX + rx * Math.sin(t)).toFixed(2)} ${(CY - ry * Math.cos(t)).toFixed(2)}`
}
const arco = ([rx, ry], de, ate) => `A${rx} ${ry} 0 0 ${ate > de ? 1 : 0} ${ponto([rx, ry], ate)}`

function Fatia({ lugar, rotulo, nome, para, cor, minha, aberta, aoAbrir }) {
  const id = `roda${useId().replace(/\W/g, '')}`
  const { de, ate, volta } = lugar
  const [a, b] = [de + 1.6, ate - 1.6]
  const forma = `M${ponto(FORA, a)}${arco(FORA, a, b)}L${ponto(DENTRO, b)}${arco(DENTRO, b, a)}Z`
  // Texto de volta corre por dentro da curva: o raio desce um pouco para ficar no meio da faixa
  const raio = TEXTO.map((r) => r + (volta ? 6 : -6))
  const linha = volta ? `M${ponto(raio, b)}${arco(raio, b, a)}` : `M${ponto(raio, a)}${arco(raio, a, b)}`
  return (
    <Link
      to={para}
      // Toque simples mostra no painel; Ctrl ou botão do meio abre a página
      onClick={(e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return
        e.preventDefault()
        aoAbrir()
      }}
      aria-current={aberta ? 'true' : undefined}
      aria-label={minha ? `${nome} (seu clube)` : nome}
      className="group cursor-pointer outline-none"
    >
      <path d={forma} strokeWidth="6" strokeLinejoin="round" style={{ fill: aberta ? cor : suave(cor), stroke: aberta ? cor : suave(cor) }} className="transition group-hover:brightness-110 group-active:brightness-90" />
      <path d={forma} fill="none" strokeWidth="2.5" strokeLinejoin="round" style={{ stroke: aberta ? '#fff' : letra(cor) }} className={minha ? '' : 'opacity-0 group-focus-visible:opacity-100'} />
      <path id={id} d={linha} fill="none" />
      <text className="font-display pointer-events-none" style={{ fill: aberta ? '#fff' : letra(cor) }} fontSize={rotulo.length > 12 ? 16.5 : 20} fontWeight="700" letterSpacing=".3">
        <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">{rotulo}</textPath>
      </text>
    </Link>
  )
}

function Seta({ lado, aoTocar, rotulo }) {
  return (
    <button
      type="button"
      onClick={aoTocar}
      aria-label={rotulo}
      className={`absolute top-[62%] flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-slate-700 bg-slate-900 text-slate-200 shadow hover:border-emerald-400/60 active:bg-slate-700 ${lado < 0 ? 'left-[21%]' : 'right-[21%]'}`}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5">
        <path d={lado < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  )
}

// Roda de navegação: séries, copa e as duas continentais em volta; a superliga no centro.
// ano: caixa logo abaixo da Série A; vista: caixa logo acima da Copa; aberta: lugar da fatia mostrada no painel
// fatias: [{ lugar: 1|2|3|'copa'|'champions'|'continental', rotulo, nome, para, minha? }]
export default function RodaCompeticoes({ superligas, superliga, fatias, aoEscolher, aberta, aoAbrir, ano, vista }) {
  const inicio = useRef(null)
  const atual = superligas.findIndex((s) => s.id === superliga.id)
  const vizinha = (passo) => superligas[(atual + passo + superligas.length) % superligas.length]
  const andar = (passo) => aoEscolher(vizinha(passo).id)

  return (
    <div className="mx-auto w-full max-w-[21rem] xl:max-w-[24rem]">
      {/* No celular a largura sai da altura da tela, para a roda, o nome e os selos caberem sem rolar.
          20rem = cabeçalho, notícias, nome, selos e barra de baixo; 0,7556 = proporção da roda */}
      <div
        className="relative mx-auto touch-pan-y max-lg:max-w-[max(16.5rem,calc((100dvh-20rem-env(safe-area-inset-bottom))*0.7556))]"
        onTouchStart={(e) => (inicio.current = [e.touches[0].clientX, e.touches[0].clientY])}
        onTouchEnd={(e) => {
          if (!inicio.current) return
          const x = e.changedTouches[0].clientX - inicio.current[0]
          const y = e.changedTouches[0].clientY - inicio.current[1]
          inicio.current = null
          if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.5) andar(x < 0 ? 1 : -1)
        }}
      >
        <svg viewBox="0 0 340 450" className="block w-full" role="group" aria-label={`Competições: ${superliga.nome}`}>
          <ellipse cx={CX} cy={CY} rx="164" ry="219" className="fill-slate-900 stroke-slate-700" strokeWidth="2" />
          <ellipse cx={CX} cy={CY} rx="88" ry="140" className="fill-slate-950 stroke-slate-800" strokeWidth="2" />
          {fatias.map((f) => (
            <Fatia key={f.lugar} {...f} lugar={LUGARES[f.lugar]} cor={CORES[superliga.id] ?? '#0d7f42'} aberta={f.lugar === aberta} aoAbrir={() => aoAbrir(f.lugar)} />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-x-0 top-[28.5%] flex flex-col items-center">
          <Emblema tipo="liga" superliga={superliga.id} className="aspect-square w-[52%]" />
        </div>
        <div className="absolute inset-x-0 top-[19.5%] flex justify-center">{ano}</div>
        <div className="absolute inset-x-0 top-[70.5%] flex justify-center">{vista}</div>
        <Seta lado={-1} aoTocar={() => andar(-1)} rotulo={`Liga anterior: ${nomeCurto(vizinha(-1))}`} />
        <Seta lado={1} aoTocar={() => andar(1)} rotulo={`Próxima liga: ${nomeCurto(vizinha(1))}`} />
      </div>
      <p aria-live="polite" className="font-display mt-1 text-center text-xl font-bold tracking-wide">{nomeCurto(superliga)}</p>
      <ul className="mt-1 grid grid-cols-8">
        {superligas.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => aoEscolher(s.id)}
              aria-label={nomeCurto(s)}
              aria-pressed={s.id === superliga.id}
              className={`flex min-h-11 w-full items-center justify-center rounded-lg border ${s.id === superliga.id ? 'border-emerald-400/70 bg-slate-800' : 'border-transparent opacity-60 hover:opacity-100'}`}
            >
              <Emblema tipo="liga" superliga={s.id} className="size-8" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
