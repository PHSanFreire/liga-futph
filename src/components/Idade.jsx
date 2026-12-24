import { useLiga } from '../contexts/liga.js'

const anosEntre = (nascimento, hoje) => {
  const [a, m, d] = String(nascimento).split('-').map(Number)
  const [ah, mh, dh] = String(hoje).split('-').map(Number)
  return ah - a - (mh < m || (mh === m && dh < d) ? 1 : 0)
}

const FAIXAS = {
  jovem: ['▲', 'Jovem', 'bg-success-950 text-success-300'],
  meio: [null, null, 'bg-slate-800 text-slate-200'],
  veterano: ['▼', 'Veterano', 'bg-amber-950 text-amber-300'],
}

// Goleiro dura mais: só vira veterano 3 anos depois
const faixa = (anos, posicao) => (anos <= 23 ? 'jovem' : anos >= (posicao === 'GK' ? 34 : 31) ? 'veterano' : 'meio')

// Selo da idade: verde com ▲ para jovem (até 23), amarelo com ▼ para veterano (31 ou mais).
// Passe idade ou nascimento (AAAA-MM-DD, contado na data da liga)
export default function Idade({ idade, nascimento, posicao, className = '' }) {
  const { hoje } = useLiga()
  const anos = idade ?? (nascimento && hoje ? anosEntre(nascimento, hoje) : null)
  if (anos == null) return null
  const [seta, nome, cor] = FAIXAS[faixa(Number(anos), posicao)]
  return (
    <span title={nome ?? undefined} className={`inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-xs leading-none font-semibold whitespace-nowrap tabular-nums ${cor} ${className}`}>
      {anos} anos
      {seta && <span aria-hidden="true" className="text-[9px]">{seta}</span>}
      {nome && <span className="sr-only">({nome})</span>}
    </span>
  )
}
