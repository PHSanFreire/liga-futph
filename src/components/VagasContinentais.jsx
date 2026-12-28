import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { exigir } from '../lib/dados.js'
import { supabase } from '../lib/supabase.js'
import { nomeCurto } from '../lib/superligas.js'
import { useConsulta } from '../lib/useConsulta.js'
import { BandeiraClube } from './Bandeira.jsx'
import { Carregando, Erro, Vazio } from './Estado.jsx'

const COLUNAS = [
  ['champions', 'Direto na Liga dos Campeões', 'text-blue-400'],
  ['previa', 'Joga a Pré-Champions', 'text-cyan-400'],
  ['continental', 'Direto na Liga Continental', 'text-orange-400'],
]

// Quem já tem vaga nas continentais e quem disputa a prévia, por superliga.
// A lista fica em copa_vagas da Pré-Champions, com a etapa dizendo o destino.
export default function VagasContinentais({ copaId, superligas, nomes, meuClubeId }) {
  const buscar = useCallback(async () => ({ data: exigir(await supabase.from('copa_vagas').select('etapa, clube_id').eq('copa_id', copaId)) }), [copaId])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar)
  if (carregando) return <Carregando />
  if (!dados) return <Erro erro={erro} aoTentar={recarregar} />
  if (dados.length === 0) return <Vazio>As vagas ainda não saíram.</Vazio>

  return (
    <>
      <p className="mb-3 text-xs text-slate-400">
        A Liga dos Campeões e a Liga Continental começam depois da prévia, com 36 e 24 clubes. Quem vence a prévia vai à Liga dos Campeões. Quem perde vai à Liga Continental.
      </p>
      <ul className="grid gap-2.5 lg:grid-cols-2">
        {superligas.map((s) => (
          <li key={s.id} className="rounded-xl border border-slate-800 bg-slate-900 p-3">
            <h4 className="font-display text-base font-bold tracking-wide">{nomeCurto(s)}</h4>
            {COLUNAS.map(([etapa, titulo, cor]) => {
              const clubes = dados.filter((v) => v.etapa === etapa && nomes.get(v.clube_id)?.superliga_id === s.id)
              if (clubes.length === 0) return null
              return (
                <div key={etapa} className="mt-2">
                  <p className={`text-xs font-semibold ${cor}`}>{titulo}</p>
                  <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1.5 text-sm">
                    {clubes.map((v) => (
                      <li key={v.clube_id} className="flex items-center gap-1">
                        <BandeiraClube id={v.clube_id} />
                        <Link to={`/clubes/${v.clube_id}`} className={v.clube_id === meuClubeId ? 'font-semibold text-sky-300' : ''}>
                          {nomes.get(v.clube_id).nome}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </li>
        ))}
      </ul>
    </>
  )
}
