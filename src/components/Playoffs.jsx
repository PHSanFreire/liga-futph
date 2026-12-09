import { useCallback } from 'react'
import { useNomesLigas } from '../hooks/useNomesLigas.js'
import { exigir } from '../lib/dados.js'
import { porClassificacao, ultimaDoPlayoff } from '../lib/divisoes.js'
import { buscarPlayoffs } from '../lib/partidas.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import CartaoPartida from './CartaoPartida.jsx'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import SectionTitle from './ui/SectionTitle.jsx'

// Quem está na zona de playoff hoje (2º a 5º), por grupo, a partir da classificação
async function buscarZonas(temporadaId, divisoes) {
  const niveis = divisoes.filter((d) => d.sobe_playoff > 0).map((d) => d.nivel)
  if (niveis.length === 0) return []
  return exigir(
    await supabase
      .from('classificacao')
      .select('clube_id, nivel, grupo, pontos, saldo_gols, gols_pro')
      .eq('temporada_id', temporadaId)
      .in('nivel', niveis),
  )
}

function Confrontos({ partidas, nomes, meuClubeId, nomeLiga }) {
  const grupos = new Map()
  for (const p of partidas) {
    const chave = `${p.nivel}-${p.grupo}`
    if (!grupos.has(chave)) grupos.set(chave, { nivel: p.nivel, grupo: p.grupo, jogos: [] })
    grupos.get(chave).jogos.push(p)
  }
  return [...grupos.values()].map((g) => (
    <section key={`${g.nivel}-${g.grupo}`}>
      <SectionTitle>{nomeLiga(g.nivel, g.grupo)}</SectionTitle>
      <p className="mb-2 text-xs text-slate-500">Jogo único. Quem vence sobe; no empate, a decisão é nos pênaltis.</p>
      <ul className="space-y-2">
        {g.jogos.map((p) => (
          <CartaoPartida key={p.id} partida={p} nomes={nomes} meuClubeId={meuClubeId} />
        ))}
      </ul>
    </section>
  ))
}

function ZonaHoje({ zonas, divisoes, nomes, meuClubeId, nomeLiga }) {
  const blocos = divisoes
    .filter((d) => d.sobe_playoff > 0)
    .flatMap((d) =>
      Array.from({ length: d.grupos }, (_, i) => i + 1).map((grupo) => ({
        nivel: d.nivel,
        grupo,
        // Posição 2 até a última do playoff: o 1º sobe direto
        clubes: zonas
          .filter((z) => z.nivel === d.nivel && z.grupo === grupo)
          .sort(porClassificacao)
          .slice(1, ultimaDoPlayoff(d)),
      })),
    )
    .filter((b) => b.clubes.length > 0)

  if (blocos.length === 0) return null
  return (
    <>
      <p className="mb-2 text-xs font-semibold text-slate-400">Na zona de playoff hoje (2º a 5º)</p>
      <div className="space-y-3">
        {blocos.map((b) => (
          <section key={`${b.nivel}-${b.grupo}`} className="rounded-xl border border-slate-800 bg-slate-900 p-3">
            <h4 className="mb-1.5 text-xs font-semibold text-sky-300">{nomeLiga(b.nivel, b.grupo)}</h4>
            <ol className="space-y-1 text-sm">
              {b.clubes.map((c, i) => (
                <li key={c.clube_id} className={c.clube_id === meuClubeId ? 'font-semibold text-sky-300' : ''}>
                  <span className="mr-2 inline-block w-5 text-right text-slate-500">{i + 2}º</span>
                  {nomes.get(c.clube_id)?.nome ?? '—'}
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </>
  )
}

// Bloco "Playoffs" da Liga: os confrontos quando existem; antes disso, quem está na zona hoje.
// versao: muda quando a Liga se atualiza.
export default function Playoffs({ temporada, divisoes, nomes, meuClubeId, versao }) {
  const { nomeLiga } = useNomesLigas()
  const temporadaId = temporada.id
  const buscar = useCallback(
    async () => {
      const partidas = await buscarPlayoffs(temporadaId)
      // A zona de hoje só interessa enquanto os confrontos não existem
      const zonas = partidas.length === 0 && temporada.fase !== 'encerrada' ? await buscarZonas(temporadaId, divisoes) : []
      return { data: { partidas, zonas }, versao }
    },
    [temporadaId, temporada.fase, divisoes, versao],
  )
  const { dados, erro, carregando, recarregar } = useConsulta(buscar, { manter: true })

  if (carregando) return <Carregando />
  if (!dados) return <Erro erro={erro} aoTentar={recarregar} />

  if (dados.partidas.length > 0) {
    return <Confrontos partidas={dados.partidas} nomes={nomes} meuClubeId={meuClubeId} nomeLiga={nomeLiga} />
  }

  if (temporada.fase === 'encerrada') return <Vazio>Esta temporada não teve playoffs.</Vazio>

  return (
    <>
      <p className="mb-3 rounded-xl border border-slate-800 bg-slate-900 p-3 text-sm text-slate-300">
        Os playoffs começam quando a liga terminar.
        {temporada.fase === 'playoffs' && ' Os confrontos aparecem aqui assim que forem definidos.'}
      </p>
      <ZonaHoje zonas={dados.zonas} divisoes={divisoes} nomes={nomes} meuClubeId={meuClubeId} nomeLiga={nomeLiga} />
    </>
  )
}
