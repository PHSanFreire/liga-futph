import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Bandeira from '../../components/Bandeira.jsx'
import { Vazio } from '../../components/Estado.jsx'
import PosBadge from '../../components/PosBadge.jsx'
import Filtro from '../../components/ui/Filtro.jsx'
import { normalizar } from '../../lib/busca.js'
import { exigir } from '../../lib/dados.js'
import { buscarEmBlocos } from '../../lib/partidas.js'
import { posicoesDoSetor } from '../../lib/posicao.js'
import { supabase } from '../../lib/supabase.js'
import { Secao } from './comum.jsx'

const POR_VEZ = 80
const SITUACOES = { fila: 'Ainda vão surgir', base: 'Na base agora', subiu: 'Já subiram' }
const TIPOS = {
  lenda: 'Lenda',
  antigo: 'Ex-jogador (FIFA antigos)',
  reserva: 'Atual, fora dos clubes da liga',
  retorno: 'Aposentado que pode voltar',
}
const SETORES = [['gk', 'Goleiros'], ['defesa', 'Defesa'], ['meio', 'Meio'], ['ataque', 'Ataque']]
const ORDENS = {
  nota: ['Maior nota', (a, b) => b.referencia - a.referencia],
  chance: ['Maior chance de surgir', (a, b) => (b.chance ?? -1) - (a.chance ?? -1) || b.referencia - a.referencia],
  nome: ['Nome (A-Z)', () => 0],
}

// RPC admin_base_jogadores (só administradores): quem está na base, quem subiu e quem ainda pode surgir.
// melhor: nota do jogador na vida real; potencial: onde pode chegar aqui (sorteado só quando ele surge).
const buscar = async () => {
  const [linhas, nacoes] = await Promise.all([
    buscarEmBlocos(() => supabase.rpc('admin_base_jogadores').order('chave'), (l) => l.chave),
    supabase.from('nacoes').select('pt, cod').then(exigir),
  ])
  const paises = new Map(nacoes.map((n) => [n.cod, n.pt]))
  return { data: linhas.map((l) => ({ ...l, nomePais: paises.get(l.pais) ?? '', referencia: l.melhor ?? l.potencial ?? 0 })) }
}

const porcento = (v) => `${Number(v).toLocaleString('pt-BR')}%`

function Linha({ j }) {
  return (
    <li className="flex items-center gap-2 p-2.5">
      <PosBadge pos={j.posicao} />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-sm font-medium">
          <Bandeira codigo={j.pais} pais={j.nomePais} />
          <span className="min-w-0 truncate">{j.nome}</span>
        </p>
        <p className="text-xs text-slate-500">
          {j.situacao === 'fila' ? (
            <>
              {TIPOS[j.tipo]}
              {j.chance != null && ` · ${porcento(j.chance)} de chance por temporada`}
            </>
          ) : (
            <>
              {j.idade} anos ·{' '}
              {j.clube_id ? (
                <Link to={`/clubes/${j.clube_id}`} className="text-emerald-400">
                  {j.clube}
                </Link>
              ) : (
                'Sem clube'
              )}
              {j.tipo === 'lenda' && ' · Lenda'}
            </>
          )}
        </p>
      </div>
      <p className="shrink-0 text-right text-xs text-slate-400 tabular-nums">
        {j.situacao === 'fila' ? (
          <b className="block text-base text-slate-100">{j.melhor}</b>
        ) : (
          <>
            <b className="block text-base text-slate-100">{j.nota}</b>
            {j.potencial != null && `até ${j.potencial}`}
          </>
        )}
      </p>
    </li>
  )
}

function Lista({ jogadores }) {
  const [filtros, setFiltros] = useState({ busca: '', situacao: 'fila', tipo: '', setor: '', ordem: 'nota' })
  const [quantos, setQuantos] = useState(POR_VEZ)
  const { busca, situacao, tipo, setor, ordem } = filtros
  const mudar = (chave) => (valor) => {
    setQuantos(POR_VEZ)
    setFiltros((f) => ({ ...f, [chave]: valor }))
  }
  const contagem = (s) => jogadores.filter((j) => j.situacao === s).length

  const lista = useMemo(() => {
    const termo = normalizar(busca)
    const posicoes = setor ? posicoesDoSetor(setor) : null
    return jogadores
      .filter(
        (j) =>
          (!situacao || j.situacao === situacao) &&
          (!tipo || j.tipo === tipo) &&
          (!posicoes || posicoes.includes(j.posicao)) &&
          (!termo || [j.nome, j.nomePais, j.clube ?? ''].some((t) => normalizar(t).includes(termo))),
      )
      .sort((a, b) => ORDENS[ordem][1](a, b) || a.nome.localeCompare(b.nome))
  }, [jogadores, busca, situacao, tipo, setor, ordem])

  return (
    <div>
      <p className="mb-3 rounded-xl border border-slate-800 bg-slate-900 p-3 text-xs text-slate-400">
        Só você vê esta lista. Não há data marcada: os jovens surgem ao longo da temporada, um ou dois por dia no mundo todo, por sorteio. Por isso aparece a chance e não o dia. Em quem ainda vai surgir, a nota é a da
        vida real; aqui ele começa baixo e o potencial só é sorteado quando surge.
      </p>
      <input
        type="search"
        value={busca}
        onChange={(e) => mudar('busca')(e.target.value)}
        placeholder="Buscar jogador, país ou clube..."
        aria-label="Buscar jogador, país ou clube"
        className="mb-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400"
      />
      <div className="mb-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Filtro rotulo="Situação" todos="Todas as situações" valor={situacao} opcoes={Object.entries(SITUACOES).map(([k, n]) => [k, `${n} (${contagem(k)})`])} aoMudar={mudar('situacao')} />
        <Filtro rotulo="Tipo" todos="Todos os tipos" valor={tipo} opcoes={Object.entries(TIPOS)} aoMudar={mudar('tipo')} />
        <Filtro rotulo="Posição" todos="Posições" valor={setor} opcoes={SETORES} aoMudar={mudar('setor')} />
        <Filtro rotulo="Ordenar por" valor={ordem} opcoes={Object.entries(ORDENS).map(([k, [n]]) => [k, n])} aoMudar={mudar('ordem')} />
      </div>
      <p aria-live="polite" className="mb-2 text-xs text-slate-400">
        {lista.length} jogadores
      </p>
      {lista.length === 0 ? (
        <Vazio>Nenhum jogador com esses filtros.</Vazio>
      ) : (
        <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
          {lista.slice(0, quantos).map((j) => (
            <Linha key={j.chave} j={j} />
          ))}
        </ul>
      )}
      {lista.length > quantos && (
        <button type="button" onClick={() => setQuantos((n) => n + POR_VEZ)} className="mt-3 min-h-11 w-full rounded-lg border border-slate-700 text-sm font-medium">
          Mostrar mais ({lista.length - quantos})
        </button>
      )}
    </div>
  )
}

export default function BaseFutura() {
  return <Secao consulta={buscar}>{(jogadores) => <Lista jogadores={jogadores} />}</Secao>
}
