import { useCallback } from 'react'
import { buscarCarreira } from '../lib/gols.js'
import { useConsulta } from '../lib/useConsulta.js'

export default function CarreiraJogador({ jogadorId }) {
  const buscar = useCallback(async () => ({ data: await buscarCarreira(jogadorId) }), [jogadorId])
  const { dados, erro, carregando } = useConsulta(buscar)

  let texto = `⚽ ${dados?.gols ?? 0} gols · 🅰 ${dados?.assistencias ?? 0} assistências`
  if (carregando) texto = 'Carregando…'
  else if (erro) texto = 'Indisponível'

  return (
    <div className="flex justify-between gap-3 text-sm">
      <span className="text-slate-400">Carreira na liga</span>
      <span className="text-right font-medium">{texto}</span>
    </div>
  )
}
