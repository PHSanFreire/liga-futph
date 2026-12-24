import { useEffect, useState } from 'react'
import { buscarPerdas, LUGARES, perdaNoLugar } from '../lib/escalacao.js'
import PosBadge from './PosBadge.jsx'

const DE_LINHA = LUGARES.filter((l) => l !== 'GK')

// Nota do jogador em cada posição do campo, da maior para a menor, com destaque nas posições naturais.
// jogador: precisa de nota e posicao; perdas e posicoes vêm do banco (sem perdas, usa a média da posição).
// titulo: opcional, no lugar do título simples. Goleiro não mostra nada.
export default function OndeRende({ jogador, titulo, className = '' }) {
  const [medias, setMedias] = useState(null)
  const precisaDaMedia = !jogador.perdas
  useEffect(() => {
    if (!precisaDaMedia) return undefined
    let ativo = true
    buscarPerdas().then((m) => ativo && setMedias(m))
    return () => {
      ativo = false
    }
  }, [precisaDaMedia])

  if (jogador.posicao === 'GK' || (precisaDaMedia && !medias?.size)) return null
  const naturais = [jogador.posicao, ...(jogador.posicoes ?? [])]
  const notas = DE_LINHA.map((lugar) => ({ lugar, nota: jogador.nota - perdaNoLugar(medias, jogador, lugar), natural: naturais.includes(lugar) })).sort(
    (a, b) => b.nota - a.nota || b.natural - a.natural,
  )

  return (
    <section>
      {titulo ?? <p className="mb-2 text-xs font-semibold text-slate-300">Quanto rende em cada posição</p>}
      <div className={className}>
        <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
          {notas.map(({ lugar, nota, natural }) => (
            <li key={lugar} className={`flex items-center justify-between gap-1.5 rounded-lg border px-2 py-1.5 ${natural ? 'border-emerald-500' : 'border-slate-800'}`}>
              <PosBadge pos={lugar} />
              <span className={`text-sm font-bold tabular-nums ${natural ? 'text-emerald-400' : 'text-slate-400'}`}>
                {nota}
                {natural && <span className="sr-only"> (posição natural)</span>}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-slate-500">Em verde, as posições em que ele joga naturalmente.</p>
      </div>
    </section>
  )
}
