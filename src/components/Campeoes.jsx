import { Link } from 'react-router-dom'
import { nomeGrupo } from '../lib/formato.js'
import { buscarArtilheirosD1 } from '../lib/gols.js'
import { buscarTitulos, buscarVices } from '../lib/titulos.js'
import { useConsulta } from '../lib/useConsulta.js'
import { Carregando, Erro, Vazio } from './Estado.jsx'

async function buscarCampeoes() {
  const [titulos, vices] = await Promise.all([buscarTitulos(), buscarVices()])
  const artilheiros = await buscarArtilheirosD1([...new Set(titulos.map((t) => t.temporada_id))])
  return { data: { titulos, vices, artilheiros } }
}

// Os títulos já chegam ordenados: temporada (mais nova primeiro), divisão, grupo
function porTemporada(titulos) {
  const temporadas = new Map()
  for (const t of titulos) {
    if (!temporadas.has(t.temporada_id)) temporadas.set(t.temporada_id, { id: t.temporada_id, nome: t.temporada, titulos: [] })
    temporadas.get(t.temporada_id).titulos.push(t)
  }
  return [...temporadas.values()]
}

export default function Campeoes({ nomes, meuClubeId }) {
  const { dados, erro, carregando, recarregar } = useConsulta(buscarCampeoes)

  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />
  if (dados.titulos.length === 0) return <Vazio>Nenhuma temporada encerrada ainda.</Vazio>

  const vicePorTemporada = new Map(dados.vices.map((v) => [v.temporada_id, v.clube_id]))
  const clube = (id) => (
    <Link to={`/clubes/${id}`} className={`break-words ${id === meuClubeId ? 'font-semibold text-sky-300' : ''}`}>
      {nomes.get(id)?.nome ?? '—'}
    </Link>
  )

  return (
    <ul className="space-y-2">
      {porTemporada(dados.titulos).map((t) => {
        const campeao = t.titulos.find((x) => x.nivel === 1)
        const outros = t.titulos.filter((x) => x.nivel !== 1)
        const vice = vicePorTemporada.get(t.id)
        const artilheiros = dados.artilheiros.get(t.id)

        return (
          <li key={t.id} className="rounded-xl border border-slate-800 bg-slate-900 p-3 text-sm">
            <h3 className="text-xs font-semibold text-slate-500">{t.nome}</h3>
            <p className="mt-1">🏆 {campeao ? clube(campeao.clube_id) : '—'}</p>
            <p className="text-xs text-slate-400">Vice: {vice ? clube(vice) : '—'}</p>
            {artilheiros && (
              <p className="text-xs break-words text-slate-400">
                ⚽ Artilheiro D1: {artilheiros.map((a) => a.jogador).join(', ')} ({artilheiros[0].gols} gols)
              </p>
            )}
            {outros.length > 0 && (
              <details className="mt-2">
                <summary className="cursor-pointer text-xs text-emerald-400">Campeões das outras divisões</summary>
                <ul className="mt-2 space-y-1.5 text-xs">
                  {outros.map((x) => (
                    <li key={`${x.nivel}-${x.grupo}`} className="flex justify-between gap-3">
                      <span className="shrink-0 text-slate-500">
                        D{x.nivel}
                        {x.grupos_divisao > 1 && ` · ${nomeGrupo(x.grupo)}`}
                      </span>
                      <span className="min-w-0 text-right">{clube(x.clube_id)}</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </li>
        )
      })}
    </ul>
  )
}
