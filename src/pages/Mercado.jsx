import { useCallback, useState } from 'react'
import { Carregando, Erro, Vazio } from '../components/Estado.jsx'
import JogadorCard from '../components/JogadorCard.jsx'
import { useAuth } from '../contexts/auth.js'
import { moeda } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'

const ordemPosicoes = ['GK', 'RB', 'CB', 'LB', 'CDM', 'CM', 'CAM', 'RM', 'LM', 'RW', 'LW', 'ST']

const buscarLivres = () =>
  supabase.from('agentes_livres').select('*').order('nota', { ascending: false }).order('nome')

// Ignora acentos e maiúsculas: "joao" encontra "João"
const normalizar = (texto) => texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

const campo = 'rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400'

function BotaoProposta() {
  return (
    <button type="button" disabled className="mt-2 w-full cursor-not-allowed rounded-lg bg-slate-800 py-2.5 text-sm font-medium text-slate-500">
      Fazer proposta (em breve)
    </button>
  )
}

function Lista({ consulta, busca, posicao }) {
  const { dados, erro, carregando, recarregar } = useConsulta(consulta)

  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />

  const termo = normalizar(busca.trim())
  const jogadores = dados.filter(
    (j) => (!posicao || j.posicao === posicao) && (!termo || normalizar(j.nome).includes(termo)),
  )

  if (!jogadores.length) {
    return <Vazio>{dados.length ? 'Nenhum jogador encontrado com esse filtro.' : 'Nenhum jogador disponível no momento.'}</Vazio>
  }

  return (
    <ul className="space-y-2">
      {jogadores.map((j) => (
        <JogadorCard
          key={j.id}
          jogador={j}
          detalhes={[
            ...(j.clube ? [['Clube', j.clube]] : []),
            ['Idade', j.idade ?? '—'],
            ['Valor', moeda(j.valor)],
          ]}
          acao={<BotaoProposta />}
        />
      ))}
    </ul>
  )
}

export default function Mercado() {
  const { usuario } = useAuth()
  const [aba, setAba] = useState('livres')
  const [busca, setBusca] = useState('')
  const [posicao, setPosicao] = useState('')

  // Jogadores contratados por clubes que não são do usuário logado
  const buscarElencos = useCallback(async () => {
    const [clubes, elenco] = await Promise.all([
      supabase.from('clubes').select('id, nome, dono_id'),
      supabase.from('elenco_atual').select('*').order('nota', { ascending: false }).order('nome'),
    ])
    const error = clubes.error ?? elenco.error
    if (error) return { data: null, error }

    const outros = new Map(clubes.data.filter((c) => c.dono_id !== usuario.id).map((c) => [c.id, c.nome]))
    const data = elenco.data.filter((j) => outros.has(j.clube_id)).map((j) => ({ ...j, clube: outros.get(j.clube_id) }))
    return { data, error: null }
  }, [usuario.id])

  return (
    <section>
      <h2 className="mb-3 text-xl font-semibold">Mercado</h2>

      <div className="mb-3 grid grid-cols-2 gap-1 rounded-xl bg-slate-900 p-1">
        {[
          ['livres', 'Agentes livres'],
          ['elencos', 'Elencos'],
        ].map(([chave, rotulo]) => (
          <button
            key={chave}
            type="button"
            onClick={() => setAba(chave)}
            aria-pressed={aba === chave}
            className={`rounded-lg py-2 text-sm font-medium ${aba === chave ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'}`}
          >
            {rotulo}
          </button>
        ))}
      </div>

      <div className="mb-3 flex gap-2">
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por nome"
          aria-label="Buscar por nome"
          className={`${campo} min-w-0 flex-1`}
        />
        <select value={posicao} onChange={(e) => setPosicao(e.target.value)} aria-label="Filtrar por posição" className={campo}>
          <option value="">Todas</option>
          {ordemPosicoes.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      </div>

      <Lista key={aba} consulta={aba === 'livres' ? buscarLivres : buscarElencos} busca={busca} posicao={posicao} />
    </section>
  )
}
