import { Link } from 'react-router-dom'
import { CX, CY, dividir, fatia, letra, suave, xy } from '../lib/roda.js'
import SetasDeTela from './SetasDeTela.jsx'

const FORA = [156, 211]
const DENTRO = [102, 156]
const MEIO = [130, 184]

// Centro do rótulo: o meio da faixa na altura do nome, para ele não encostar nas bordas
function lugarDoRotulo(graus) {
  const [x, y] = xy(MEIO, graus)
  const dy = y + 13 - CY
  if (Math.abs(x - CX) < 20) return [x, y]
  // Perto do pé da oval a faixa fica deitada: basta recuar um pouco
  if (dy > 110) return [x - Math.sign(x - CX) * 5, y - 3]
  const largura = ([rx, ry]) => rx * Math.sqrt(Math.max(1 - (dy / ry) ** 2, 0))
  return [CX + (Math.sign(x - CX) * (largura(FORA) + largura(DENTRO))) / 2, y]
}

// item: para (link) ou aoTocar (botão); selo: número no canto; seloUrgente: selo vermelho; aberta: fatia cheia
function Fatia({ item, de, ate, cor, clara }) {
  const { para, aoTocar, rotulo, Icone, selo, seloUrgente, aberta } = item
  const forma = fatia(FORA, DENTRO, de + 1.2, ate - 1.2)
  const [x, y] = lugarDoRotulo((de + ate) / 2)
  const fundo = aberta ? cor : suave(cor, clara ? 16 : 26)
  const props = { 'aria-label': selo > 0 ? `${rotulo}, ${selo}` : rotulo, className: 'group cursor-pointer outline-none' }
  const desenho = (
    <>
      <path d={forma} strokeWidth="5" strokeLinejoin="round" style={{ fill: fundo, stroke: fundo }} className="transition group-hover:brightness-110 group-active:brightness-90" />
      <path d={forma} fill="none" strokeWidth="2.5" strokeLinejoin="round" style={{ stroke: aberta ? '#fff' : letra(cor) }} className="opacity-0 group-focus-visible:opacity-100" />
      <g className="pointer-events-none" style={{ color: aberta ? '#fff' : letra(cor) }}>
        <Icone aria-hidden="true" x={x - 11} y={y - 19} width="22" height="22" />
        <text x={x} y={y + 17} textAnchor="middle" className="font-display" fill="currentColor" fontSize="13" fontWeight="700" letterSpacing=".1">{rotulo}</text>
        {selo > 0 && (
          <>
            <circle cx={x + 15} cy={y - 18} r="9" className={seloUrgente ? 'fill-red-500' : 'fill-emerald-400'} />
            <text x={x + 15} y={y - 14} textAnchor="middle" className={seloUrgente ? 'fill-white' : 'fill-slate-950'} fontSize="11" fontWeight="700">{selo > 99 ? '99+' : selo}</text>
          </>
        )}
      </g>
    </>
  )
  if (para) return <Link to={para} {...props}>{desenho}</Link>
  const teclar = (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    aoTocar()
  }
  return <g role="button" tabIndex={0} aria-pressed={aberta} onClick={aoTocar} onKeyDown={teclar} {...props}>{desenho}</g>
}

// Roda do Início, Meu Clube e Mercado: as opções em volta e, no meio, o que vier em children.
// itens: [{ chave?, para | aoTocar, rotulo, Icone, selo?, seloUrgente?, aberta? }], o primeiro no topo e o resto no sentido do relógio.
// Nas laterais a faixa é estreita: nomes compridos ficam em cima ou embaixo
export default function Roda({ itens, cor, rotulo = 'Acesso rápido', className = '', children }) {
  const lugares = dividir(MEIO, itens.map(() => 1))
  return (
    // No celular a largura sai da altura da tela, para a roda inteira caber sem rolar.
    // 7,5rem = cabeçalho e margens; 0,7556 = proporção da roda
    <nav aria-label={rotulo} className={`relative mx-auto w-full max-w-[24rem] max-lg:max-w-[clamp(18rem,calc((100dvh-7.5rem-env(safe-area-inset-bottom))*0.7556),24rem)] ${className}`}>
      <svg viewBox="0 0 340 450" className="block w-full">
        <ellipse cx={CX} cy={CY} rx="167" ry="222" className="fill-slate-900 stroke-slate-700" strokeWidth="2" />
        <ellipse cx={CX} cy={CY} rx="94" ry="148" className="fill-slate-950 stroke-slate-800" strokeWidth="2" />
        {itens.map((item, i) => (
          <Fatia key={item.chave ?? item.para} item={item} de={lugares[i][0]} ate={lugares[i][1]} cor={cor} clara={i % 2 === 1} />
        ))}
      </svg>
      <div className="pointer-events-none absolute inset-x-[25%] inset-y-[20%] flex flex-col items-center justify-center text-center [&_a]:pointer-events-auto">{children}</div>
      <SetasDeTela />
    </nav>
  )
}
