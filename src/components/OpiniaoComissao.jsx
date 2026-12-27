import { useCallback } from 'react'
import { fase, buscarOpinioes, opinioes } from '../lib/opiniao.js'
import { useConsulta } from '../lib/useConsulta.js'
import ScoutJogador from './ScoutJogador.jsx'
import SectionTitle from './ui/SectionTitle.jsx'

// Etiqueta da fase: Voando, Vai bem, Regular, Vai mal, Jogou pouco
export function SeloFase({ opiniao, className = '' }) {
  const [rotulo, cor] = fase(opiniao) ?? []
  if (!rotulo) return null
  return <span className={`inline-flex shrink-0 items-center rounded px-1.5 py-0.5 text-xs leading-none font-semibold whitespace-nowrap ${cor} ${className}`}>{rotulo}</span>
}

// O que a comissão do meu clube acha do jogador. De outro clube, só o scout opina.
export default function OpiniaoComissao({ jogadorId, energia, className = '' }) {
  const buscar = useCallback(async () => ({ data: await buscarOpinioes() }), [])
  const { dados } = useConsulta(buscar)
  const lista = opinioes(dados, jogadorId, energia)
  if (lista.length === 0) return <ScoutJogador jogadorId={jogadorId} className={className} />
  return (
    <section className={className}>
      <SectionTitle className="mb-2" direita={<SeloFase opiniao={dados.jogadores[jogadorId]} />}>
        Opinião da comissão
      </SectionTitle>
      <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900 px-3">
        {lista.map(([cargo, nome, texto]) => (
          <li key={cargo} className="py-2 text-sm">
            <p className="text-xs">
              <b className="text-emerald-400">{cargo}</b>
              {nome && <span className="text-slate-500"> · {nome}</span>}
            </p>
            <p>{texto}</p>
          </li>
        ))}
        <li className="py-2 empty:hidden">
          <ScoutJogador jogadorId={jogadorId} naLista />
        </li>
      </ul>
    </section>
  )
}
