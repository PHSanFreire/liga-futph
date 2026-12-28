import { estilosDoScout, regioesDoScout } from '../lib/staff.js'

const etiqueta = 'rounded bg-slate-800 px-1.5 py-0.5 font-medium text-slate-300'

// Região que o scout conhece melhor e o tipo de jogador que ele procura
export default function PerfilScout({ regiao, estilo, className = '' }) {
  if (!regioesDoScout[regiao] || !estilosDoScout[estilo]) return null
  return (
    <span className={`flex flex-wrap items-center gap-1.5 text-[11px] ${className}`}>
      <span className={etiqueta}>{regioesDoScout[regiao]}</span>
      <span className={etiqueta}>{estilosDoScout[estilo]}</span>
    </span>
  )
}
