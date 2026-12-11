import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useSuperligas } from '../hooks/useSuperligas.js'
import { exigir } from '../lib/dados.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import Resultado from './Resultado.jsx'
import SectionTitle from '../components/ui/SectionTitle.jsx'

const caixa = 'rounded-xl border border-slate-800 bg-slate-900 p-3'

// titulos: ligas; copas: copas decididas em que o clube foi campeão ou vice
// nomeDaLiga(nivel): "Britânica · Série A"
function Titulos({ clubeId, titulos, copas, nomeDaLiga }) {
  const conquistas = [
    ...titulos.map((t) => ({ chave: `l-${t.temporada_id}-${t.nivel}`, temporadaId: t.temporada_id, temporada: t.temporada, nome: nomeDaLiga(t.nivel), campeao: true })),
    ...copas.map((c) => ({ chave: `c-${c.id}`, temporadaId: c.temporada_id, temporada: c.temporada, nome: c.nome, campeao: c.campeao_id === clubeId })),
  ].sort((a, b) => b.temporadaId - a.temporadaId)

  if (conquistas.length === 0) return <p className={`${caixa} text-sm text-slate-500`}>Nenhum título ainda.</p>

  const porNome = new Map()
  for (const c of conquistas) if (c.campeao) porNome.set(c.nome, (porNome.get(c.nome) ?? 0) + 1)

  return (
    <div className={caixa}>
      <p className="text-sm font-medium break-words">
        {porNome.size > 0 ? `🏆 ${[...porNome].map(([nome, n]) => `${nome} ×${n}`).join(' • ')}` : 'Nenhum título ainda.'}
      </p>
      <details className="mt-2">
        <summary className="cursor-pointer text-xs text-emerald-400">Ver todos</summary>
        <ul className="mt-2 space-y-1 text-xs text-slate-400">
          {conquistas.map((c) => (
            <li key={c.chave}>
              {c.campeao ? '🏆' : '🥈 Vice ·'} {c.temporada} · {c.nome}
            </li>
          ))}
        </ul>
      </details>
    </div>
  )
}

function Historico({ linhas, temporadas, textoDoClube }) {
  if (linhas.length === 0) return <Vazio>Este clube ainda não disputou temporadas.</Vazio>
  const porId = new Map(temporadas.map((t) => [t.id, t]))

  return (
    <ul className="max-h-80 divide-y divide-slate-800 overflow-y-auto rounded-xl border border-slate-800 bg-slate-900">
      {linhas.map((l) => {
        const temporada = porId.get(l.temporada_id)
        const destino = new URLSearchParams({ div: l.nivel })
        if (l.superliga_id) destino.set('liga', l.superliga_id)
        // A temporada ativa fica sem ?temp, para a Liga continuar acompanhando a atual
        if (!temporada?.ativa) destino.set('temp', l.temporada_id)

        return (
          <li key={l.temporada_id}>
            <Link to={`/liga?${destino}`} className="flex items-center gap-3 p-3 text-sm active:bg-slate-800">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{temporada?.nome ?? '—'}</span>
                <span className="text-xs text-slate-500">{textoDoClube(l)}</span>
              </span>
              <span className="shrink-0 text-right">{l.pos ? `${l.pos === 1 ? '👑 ' : ''}${l.pos}º` : <span className="text-xs text-slate-500">Em andamento</span>}</span>
              <span className="w-3 shrink-0 text-center">
                <Resultado resultado={l.resultado} />
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

// copas: histórico vindo de buscarCopasDoClube (campeão e vice); superligaId: a do clube
export default function HistoricoClube({ clubeId, superligaId, copas }) {
  const { textoDoClube } = useSuperligas()
  const buscar = useCallback(async () => {
    const [titulos, linhas, temporadas] = await Promise.all([
      supabase
        .from('titulos_clubes')
        .select('temporada_id, temporada, nivel')
        .eq('clube_id', clubeId)
        .order('temporada_id', { ascending: false })
        .then(exigir),
      supabase
        .from('temporada_clubes')
        .select('temporada_id, superliga_id, nivel, pos, resultado')
        .eq('clube_id', clubeId)
        .order('temporada_id', { ascending: false })
        .then(exigir),
      supabase.from('temporadas').select('id, nome, ativa').order('id', { ascending: false }).then(exigir),
    ])
    return { data: { titulos, linhas, temporadas } }
  }, [clubeId])

  const { dados, erro, carregando, recarregar } = useConsulta(buscar)

  if (carregando) return <Carregando />
  if (erro) return <div className="mt-5"><Erro erro={erro} aoTentar={recarregar} /></div>

  const total = dados.titulos.length + copas.filter((c) => c.campeao_id === clubeId).length

  return (
    <>
      <SectionTitle>Títulos ({total})</SectionTitle>
      <Titulos clubeId={clubeId} titulos={dados.titulos} copas={copas} nomeDaLiga={(nivel) => textoDoClube({ superliga_id: superligaId, nivel })} />
      <SectionTitle>Histórico por temporada</SectionTitle>
      <Historico linhas={dados.linhas} temporadas={dados.temporadas} textoDoClube={textoDoClube} />
    </>
  )
}
