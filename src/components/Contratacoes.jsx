import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { moeda } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { Carregando, Erro, Vazio } from './Estado.jsx'

const LIMITE_INICIAL = 200
const seletor = 'min-w-0 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base'

const rotuloTipo = { agente_livre: 'Agente livre', transferencia: 'Transferência' }
const estiloPor = {
  máquina: 'bg-violet-950 text-violet-300',
  leilão: 'bg-amber-950 text-amber-300',
  proposta: 'bg-sky-950 text-sky-300',
}

// "2026-12-31" -> "31/12"
const diaMes = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : '—')

function Selo({ children, classe }) {
  return <span className={`rounded px-2 py-0.5 text-xs font-semibold ${classe}`}>{children}</span>
}

function Linha({ c, meuClubeId }) {
  const livre = c.tipo === 'agente_livre' || !c.clube_origem
  return (
    <li>
      <Link to={`/clubes/${c.clube_destino_id}`} className={`block p-3 ${c.clube_destino_id === meuClubeId ? 'bg-sky-950/60' : ''}`}>
        <span className="flex items-baseline justify-between gap-3">
          <span className="min-w-0 truncate text-sm font-medium">{c.jogador}</span>
          <span className="shrink-0 text-xs text-slate-500">{diaMes(c.data_liga)}</span>
        </span>
        <span className="block truncate text-xs text-slate-400">
          {c.posicao} · {c.nota} · {livre ? 'Livre' : c.clube_origem} → {c.clube_destino}
        </span>
        <span className="mt-1 flex flex-wrap gap-1.5">
          <Selo classe="bg-slate-800 text-slate-300">{rotuloTipo[c.tipo] ?? c.tipo}</Selo>
          <Selo classe={estiloPor[c.por] ?? 'bg-slate-800 text-slate-300'}>{c.por}</Selo>
        </span>
        <span className="mt-1 block truncate text-xs text-slate-500">
          Salário {moeda(c.salario_mensal)}/mês · Luvas {moeda(c.luvas)}
        </span>
      </Link>
    </li>
  )
}

function Lista({ lista, meuClubeId }) {
  return (
    <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
      {lista.map((c) => (
        <Linha key={c.transferencia_id} c={c} meuClubeId={meuClubeId} />
      ))}
    </ul>
  )
}

function useContratacoes(limite, clubeId, versao) {
  const buscar = useCallback(
    async () => ({
      ...(await supabase.rpc('contratacoes_liga', { p_limite: limite, p_clube: clubeId })),
      versao,
    }),
    [limite, clubeId, versao],
  )
  return useConsulta(buscar, { manter: true })
}

// clubes: Map id -> { id, nome }; versao: muda quando a Liga se atualiza
export default function Contratacoes({ clubes, versao, meuClubeId }) {
  const [limite, setLimite] = useState(LIMITE_INICIAL)
  const [clube, setClube] = useState('')
  const [tipo, setTipo] = useState('')
  const [soMaquina, setSoMaquina] = useState(false)
  const { dados, erro, carregando, recarregar } = useContratacoes(limite, clube ? Number(clube) : null, versao)

  if (carregando) return <Carregando />
  if (!dados) return <Erro erro={erro} aoTentar={recarregar} />

  const opcoesDeClube = [...clubes.values()].sort((a, b) => a.nome.localeCompare(b.nome))
  const lista = dados.filter((c) => (!tipo || c.tipo === tipo) && (!soMaquina || c.por === 'máquina'))

  return (
    <>
      <div className="mb-3 grid grid-cols-2 gap-2">
        <select
          value={clube}
          onChange={(e) => {
            setClube(e.target.value)
            setLimite(LIMITE_INICIAL)
          }}
          aria-label="Filtrar por clube"
          className={seletor}
        >
          <option value="">Todos os clubes</option>
          {opcoesDeClube.map((c) => (
            <option key={c.id} value={c.id}>{c.nome}</option>
          ))}
        </select>
        <select value={tipo} onChange={(e) => setTipo(e.target.value)} aria-label="Filtrar por tipo" className={seletor}>
          <option value="">Todos os tipos</option>
          <option value="agente_livre">Agente livre</option>
          <option value="transferencia">Transferência</option>
        </select>
        <label className="col-span-2 flex items-center gap-2 text-sm text-slate-300">
          <input type="checkbox" checked={soMaquina} onChange={(e) => setSoMaquina(e.target.checked)} className="size-4" />
          Só contratações da máquina
        </label>
      </div>

      {erro && <p className="mb-2 text-xs text-amber-300">Não foi possível atualizar; mostrando os dados anteriores.</p>}

      {lista.length === 0 ? (
        <Vazio>Nenhuma contratação ainda.</Vazio>
      ) : (
        <Lista lista={lista} meuClubeId={meuClubeId} />
      )}

      {dados.length >= limite && (
        <button
          type="button"
          onClick={() => setLimite((l) => l + LIMITE_INICIAL)}
          className="mt-3 w-full rounded-lg border border-slate-700 py-2.5 text-sm"
        >
          Carregar mais
        </button>
      )}
    </>
  )
}

// Seção do retrato do clube: as 5 contratações mais recentes
export function ContratacoesClube({ clubeId }) {
  const { dados, erro, carregando, recarregar } = useContratacoes(5, clubeId, 0)

  return (
    <>
      <h3 className="mt-5 mb-2 font-semibold">Contratações recentes</h3>
      {carregando ? (
        <Carregando />
      ) : !dados ? (
        <Erro erro={erro} aoTentar={recarregar} />
      ) : dados.length === 0 ? (
        <Vazio>Nenhuma contratação ainda.</Vazio>
      ) : (
        <Lista lista={dados} />
      )}
    </>
  )
}
