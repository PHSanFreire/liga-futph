import { Link } from 'react-router-dom'
import { useNomesLigas } from '../hooks/useNomesLigas.js'
import { buscarArtilheirosDasCopas, buscarCopasDecididas } from '../lib/copas.js'
import { exigir } from '../lib/dados.js'
import { buscarArtilheirosD1 } from '../lib/gols.js'
import { supabase } from '../lib/supabase.js'
import { buscarTitulos, buscarVices } from '../lib/titulos.js'
import { useConsulta } from '../lib/useConsulta.js'
import { Carregando, Erro, Vazio } from './Estado.jsx'

async function buscarCampeoes() {
  const [titulos, vices, copas, temporadas] = await Promise.all([
    buscarTitulos(),
    buscarVices(),
    buscarCopasDecididas(),
    supabase.from('temporadas').select('id, nome').order('id', { ascending: false }).then(exigir),
  ])
  const artilheiros = await buscarArtilheirosD1([...new Set(titulos.map((t) => t.temporada_id))])
  const artilheirosCopas = await buscarArtilheirosDasCopas(copas.map((c) => c.id)).catch(() => new Map())
  return { data: { titulos, vices, copas, temporadas, artilheiros, artilheirosCopas } }
}

export default function Campeoes({ nomes, meuClubeId }) {
  const { nomeLiga } = useNomesLigas()
  const { dados, erro, carregando, recarregar } = useConsulta(buscarCampeoes)

  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />

  // Entra a temporada que já tem liga encerrada ou alguma copa decidida
  const temporadas = dados.temporadas
    .map((t) => ({
      ...t,
      titulos: dados.titulos.filter((x) => x.temporada_id === t.id),
      copas: dados.copas.filter((x) => x.temporada_id === t.id),
    }))
    .filter((t) => t.titulos.length > 0 || t.copas.length > 0)

  if (temporadas.length === 0) return <Vazio>Nenhum campeão ainda.</Vazio>

  const vicePorTemporada = new Map(dados.vices.map((v) => [v.temporada_id, v.clube_id]))
  const clube = (id) =>
    id ? (
      <Link to={`/clubes/${id}`} className={`break-words ${id === meuClubeId ? 'font-semibold text-sky-300' : ''}`}>
        {nomes.get(id)?.nome ?? '—'}
      </Link>
    ) : (
      '—'
    )

  return (
    <ul className="space-y-2">
      {temporadas.map((t) => {
        const principal = t.titulos.find((x) => x.nivel === 1)
        const outros = t.titulos.filter((x) => x.nivel !== 1)
        const artilheiros = dados.artilheiros.get(t.id)

        return (
          <li key={t.id} className="rounded-xl border border-slate-800 bg-slate-900 p-3 text-sm">
            <h3 className="text-xs font-semibold text-slate-500">{t.nome}</h3>
            {principal && (
              <>
                <p className="mt-2 text-xs text-slate-500">{nomeLiga(1, principal.grupo)}</p>
                <p>🏆 {clube(principal.clube_id)}</p>
                <p className="text-xs text-slate-400">Vice: {clube(vicePorTemporada.get(t.id))}</p>
              </>
            )}
            {artilheiros && (
              <p className="text-xs break-words text-slate-400">
                ⚽ Artilheiro: {artilheiros.map((a) => a.jogador).join(', ')} ({artilheiros[0].gols} gols)
              </p>
            )}
            {t.copas.map((c) => (
              <div key={c.id} className="mt-2">
                <p className="text-xs text-slate-500">{c.nome}</p>
                <p>🏆 {clube(c.campeao_id)}</p>
                <p className="text-xs text-slate-400">Vice: {clube(c.vice_id)}</p>
                {dados.artilheirosCopas.get(c.id) && (
                  <p className="text-xs break-words text-slate-400">
                    ⚽ Artilheiro:{' '}
                    <Link to={`/jogadores?jogador=${dados.artilheirosCopas.get(c.id).jogador_id}`}>{dados.artilheirosCopas.get(c.id).jogador}</Link>{' '}
                    ({clube(dados.artilheirosCopas.get(c.id).clube_id)}) · {dados.artilheirosCopas.get(c.id).gols} gols
                  </p>
                )}
              </div>
            ))}
            {outros.length > 0 && (
              <details className="mt-2">
                <summary className="cursor-pointer text-xs text-emerald-400">Campeões das outras ligas</summary>
                <ul className="mt-2 space-y-1.5 text-xs">
                  {outros.map((x) => (
                    <li key={`${x.nivel}-${x.grupo}`} className="flex justify-between gap-3">
                      <span className="shrink-0 text-slate-500">{nomeLiga(x.nivel, x.grupo)}</span>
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
