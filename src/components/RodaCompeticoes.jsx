import { useId, useRef } from 'react'
import { Link } from 'react-router-dom'
import { arco, corDaLiga, CX, CY, dividir, fatia as desenho, letra, ponto, suave } from '../lib/roda.js'
import { nomeCurto } from '../lib/superligas.js'
import Emblema from './Emblema.jsx'
import SetasDeTela from './SetasDeTela.jsx'

// Oval em pé: tudo é calculado em volta deste centro
const FORA = [146, 201]
const DENTRO = [102, 154]
const TEXTO = [124, 177.5]
// Fatias do topo no sentido do relógio: [lugar, comprimento, volta]. O comprimento segue o tamanho do nome.
// volta: texto no sentido contrário, para não ficar de cabeça para baixo
const ORDEM = [
  [1, 125],
  ['champions', 152],
  ['continental', 142],
  ['meu-clube', 98, true],
  ['copa', 76, true],
  ['inicio', 98, true],
  [3, 142, true],
  [2, 152],
]
const angulos = dividir(TEXTO, ORDEM.map(([, comprimento]) => comprimento))
const LUGARES = Object.fromEntries(ORDEM.map(([lugar, , volta], i) => [lugar, { de: angulos[i][0], ate: angulos[i][1], volta }]))
// Saídas da tela, em cinza para não parecerem competição
const SAIDAS = [
  { lugar: 'inicio', rotulo: 'Início', nome: 'Voltar ao Início', para: '/' },
  { lugar: 'meu-clube', rotulo: 'Meu Clube', nome: 'Ir para Meu Clube', para: '/meu-clube' },
]

function Fatia({ lugar, rotulo, nome, para, cor, minha, aberta, aoAbrir }) {
  const id = `roda${useId().replace(/\W/g, '')}`
  const { de, ate, volta } = lugar
  const [a, b] = [de + 1.6, ate - 1.6]
  const forma = desenho(FORA, DENTRO, a, b)
  // Texto de volta corre por dentro da curva: o raio desce um pouco para ficar no meio da faixa
  const raio = TEXTO.map((r) => r + (volta ? 6 : -6))
  const linha = volta ? `M${ponto(raio, b)}${arco(raio, b, a)}` : `M${ponto(raio, a)}${arco(raio, a, b)}`
  return (
    <Link
      to={para}
      // Toque simples mostra no painel; Ctrl ou botão do meio abre a página
      onClick={(e) => {
        if (!aoAbrir || e.ctrlKey || e.metaKey || e.shiftKey) return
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
      <text className="font-display pointer-events-none" style={{ fill: aberta ? '#fff' : letra(cor) }} fontSize={rotulo.length > 12 ? 16.5 : aoAbrir ? 20 : 17} fontWeight="700" letterSpacing=".3">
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

// Roda de navegação: séries, copa, as duas continentais e as saídas (Início e Meu Clube) em volta; a superliga no centro.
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
          15rem = cabeçalho, nome, selos e a faixa de notícias; 0,7556 = proporção da roda */}
      <div
        className="relative mx-auto touch-pan-y max-lg:max-w-[max(16.5rem,calc((100dvh-15rem-env(safe-area-inset-bottom))*0.7556))]"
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
            <Fatia key={f.lugar} {...f} lugar={LUGARES[f.lugar]} cor={corDaLiga(superliga.id)} aberta={f.lugar === aberta} aoAbrir={() => aoAbrir(f.lugar)} />
          ))}
          {SAIDAS.map((s) => (
            <Fatia key={s.lugar} {...s} lugar={LUGARES[s.lugar]} cor="#64748b" />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-x-0 top-[28.5%] flex flex-col items-center">
          <Emblema tipo="liga" superliga={superliga.id} className="aspect-square w-[52%]" />
        </div>
        <div className="absolute inset-x-0 top-[19.5%] flex justify-center">{ano}</div>
        <div className="absolute inset-x-0 top-[70.5%] flex justify-center">{vista}</div>
        <Seta lado={-1} aoTocar={() => andar(-1)} rotulo={`Liga anterior: ${nomeCurto(vizinha(-1))}`} />
        <Seta lado={1} aoTocar={() => andar(1)} rotulo={`Próxima liga: ${nomeCurto(vizinha(1))}`} />
        <SetasDeTela />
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
