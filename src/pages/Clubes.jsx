import { Link } from 'react-router-dom'
import { Carregando, Erro, Vazio } from '../components/Estado.jsx'
import UltimosResultados from '../components/UltimosResultados.jsx'
import { exigir } from '../lib/dados.js'
import { moeda } from '../lib/formato.js'
import { buscarResultados, ultimosResultados } from '../lib/partidas.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'

async function buscarClubes() {
  const [clubes, partidas] = await Promise.all([
    supabase.from('clubes').select('id, nome, tipo, saldo, rating').order('rating', { ascending: false }).order('nome').then(exigir),
    buscarResultados(),
  ])
  return { data: clubes.map((c) => ({ ...c, resultados: ultimosResultados(partidas, c.id) })) }
}

export default function Clubes() {
  const { dados, erro, carregando, recarregar } = useConsulta(buscarClubes)

  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />
  if (!dados.length) return <Vazio>Nenhum clube cadastrado.</Vazio>

  return (
    <section>
      <h2 className="mb-3 text-xl font-semibold">Clubes</h2>
      <ul className="space-y-2">
        {dados.map((clube) => (
          <li key={clube.id}>
            <Link to={`/clubes/${clube.id}`} className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4 active:bg-slate-800">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{clube.nome}</span>
                <span className="text-xs text-slate-500">{clube.tipo === 'maquina' ? 'Máquina' : 'Humano'}</span>
                <span className="block text-sm text-emerald-400">{moeda(clube.saldo)}</span>
                <span className="mt-1 block">
                  <UltimosResultados resultados={clube.resultados} />
                </span>
              </span>
              <span className="text-center">
                <span className="block text-2xl font-bold">{clube.rating}</span>
                <span className="text-xs text-slate-500">rating</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
