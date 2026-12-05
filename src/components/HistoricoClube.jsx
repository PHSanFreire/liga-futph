import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { exigir } from '../lib/dados.js'
import { nomeGrupo } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import Resultado from './Resultado.jsx'

const caixa = 'rounded-xl border border-slate-800 bg-slate-900 p-3'

function Titulos({ titulos }) {
  if (titulos.length === 0) return <p className={`${caixa} text-sm text-slate-500`}>Nenhum título ainda.</p>

  const porDivisao = new Map()
  for (const t of [...titulos].sort((a, b) => a.nivel - b.nivel)) porDivisao.set(t.nivel, (porDivisao.get(t.nivel) ?? 0) + 1)

  return (
    <div className={caixa}>
      <p className="text-sm font-medium">🏆 {[...porDivisao].map(([nivel, n]) => `D${nivel} ×${n}`).join(' • ')}</p>
      <details className="mt-2">
        <summary className="cursor-pointer text-xs text-emerald-400">Ver todos</summary>
        <ul className="mt-2 space-y-1 text-xs text-slate-400">
          {titulos.map((t) => (
            <li key={`${t.temporada_id}-${t.nivel}`}>
              {t.temporada} · {t.divisao}
              {t.grupos_divisao > 1 && ` · ${nomeGrupo(t.grupo)}`}
            </li>
          ))}
        </ul>
      </details>
    </div>
  )
}

function Historico({ linhas, temporadas }) {
  if (linhas.length === 0) return <Vazio>Este clube ainda não disputou temporadas.</Vazio>
  const porId = new Map(temporadas.map((t) => [t.id, t]))

  return (
    <ul className="max-h-80 divide-y divide-slate-800 overflow-y-auto rounded-xl border border-slate-800 bg-slate-900">
      {linhas.map((l) => {
        const temporada = porId.get(l.temporada_id)
        const destino = new URLSearchParams({ div: l.nivel, grupo: l.grupo })
        // A temporada ativa fica sem ?temp, para a Liga continuar acompanhando a atual
        if (!temporada?.ativa) destino.set('temp', l.temporada_id)

        return (
          <li key={l.temporada_id}>
            <Link to={`/liga?${destino}`} className="flex items-center gap-3 p-3 text-sm active:bg-slate-800">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{temporada?.nome ?? '—'}</span>
                <span className="text-xs text-slate-500">
                  D{l.nivel} · {nomeGrupo(l.grupo)}
                </span>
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

export default function HistoricoClube({ clubeId }) {
  const buscar = useCallback(async () => {
    const [titulos, linhas, temporadas] = await Promise.all([
      supabase
        .from('titulos_clubes')
        .select('temporada_id, temporada, nivel, grupo, divisao, grupos_divisao')
        .eq('clube_id', clubeId)
        .order('temporada_id', { ascending: false })
        .then(exigir),
      supabase
        .from('temporada_clubes')
        .select('temporada_id, nivel, grupo, pos, resultado')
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

  return (
    <>
      <h3 className="mt-5 mb-2 font-semibold">Títulos ({dados.titulos.length})</h3>
      <Titulos titulos={dados.titulos} />
      <h3 className="mt-5 mb-2 font-semibold">Histórico por temporada</h3>
      <Historico linhas={dados.linhas} temporadas={dados.temporadas} />
    </>
  )
}
