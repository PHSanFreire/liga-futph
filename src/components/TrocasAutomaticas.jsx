import { useCallback, useEffect, useState } from 'react'
import { exigir } from '../lib/dados.js'
import { data } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { BandeiraJogador } from './Bandeira.jsx'

const MAXIMO = 5
const motivos = { lesao: 'lesão', suspensao: 'suspensão', contrato: 'contrato encerrado', cansaco: 'cansado', poupado: 'poupado' }

const chaveVista = (clubeId) => `trocas-vistas-${clubeId}`

// localStorage pode estar bloqueado (aba anônima, por exemplo): nesse caso só não marca
function lerVista(clubeId) {
  try {
    return Number(localStorage.getItem(chaveVista(clubeId))) || 0
  } catch {
    return 0
  }
}

function gravarVista(clubeId, id) {
  try {
    localStorage.setItem(chaveVista(clubeId), String(id))
  } catch {
    // sem armazenamento: o aviso de "nova" volta na próxima visita
  }
}

async function buscarTrocas(clubeId) {
  const trocas = exigir(
    await supabase
      .from('escalacao_trocas')
      .select('id, saiu_id, entrou_id, motivo, data_liga')
      .eq('clube_id', clubeId)
      .order('id', { ascending: false })
      .limit(MAXIMO),
  )
  if (trocas.length === 0) return []

  const ids = [...new Set(trocas.flatMap((t) => [t.saiu_id, t.entrou_id]))]
  const jogadores = exigir(await supabase.from('jogadores').select('id, nome').in('id', ids))
  const nomes = new Map(jogadores.map((j) => [j.id, j.nome]))
  return trocas.map((t) => ({ ...t, saiu: nomes.get(t.saiu_id) ?? '—', entrou: nomes.get(t.entrou_id) ?? '—' }))
}

// versao: muda quando a tela recarrega a escalação, para buscar as trocas de novo
export default function TrocasAutomaticas({ clubeId, versao }) {
  // "versao" entra só para refazer a busca; a lista antiga fica até chegar a nova
  const buscar = useCallback(async () => ({ data: await buscarTrocas(clubeId), versao }), [clubeId, versao])
  const { dados } = useConsulta(buscar, { manter: true })
  // Lido só ao abrir a tela: o selo "Nova" continua durante toda esta visita
  const [vista] = useState(() => lerVista(clubeId))

  const maisRecente = dados?.[0]?.id
  useEffect(() => {
    if (maisRecente) gravarVista(clubeId, maisRecente)
  }, [clubeId, maisRecente])

  // Sem trocas (ou falha na leitura): não mostra nada
  if (!dados?.length) return null

  const novas = dados.filter((t) => t.id > vista).length

  return (
    <section aria-label="Substituições automáticas" className="mb-3 rounded-xl border border-slate-800 bg-slate-900">
      <h3 className="flex items-center gap-2 border-b border-slate-800 p-3 text-sm font-semibold">
        Substituições automáticas
        {novas > 0 && (
          <span className="flex items-center gap-1 text-xs font-medium text-sky-300">
            <span aria-hidden="true" className="size-2 rounded-full bg-sky-400" />
            {novas === 1 ? '1 nova' : `${novas} novas`}
          </span>
        )}
      </h3>
      <ul className="divide-y divide-slate-800">
        {dados.map((t) => (
          <li key={t.id} className={`p-3 text-xs break-words ${t.id > vista ? 'bg-sky-950/40' : ''}`}>
            <p>
              <BandeiraJogador id={t.saiu_id} className="mr-1" />
              <span className="font-medium">{t.saiu}</span> <span className="text-slate-400">saiu ({motivos[t.motivo] ?? t.motivo})</span> ·{' '}
              <BandeiraJogador id={t.entrou_id} className="mr-1" />
              <span className="font-medium text-success-400">{t.entrou}</span> <span className="text-slate-400">entrou</span>
            </p>
            {t.data_liga && <p className="mt-0.5 text-slate-500">{data(t.data_liga)}</p>}
          </li>
        ))}
      </ul>
    </section>
  )
}
