import { useCallback, useState } from 'react'
import Abas from '../components/Abas.jsx'
import { Carregando, Erro, Vazio } from '../components/Estado.jsx'
import FichaJogador from '../components/FichaJogador.jsx'
import JogadorCard from '../components/JogadorCard.jsx'
import SemClube from '../components/SemClube.jsx'
import { useAuth } from '../contexts/auth.js'
import { buscarClubes, buscarParametros, exigir } from '../lib/dados.js'
import { moeda } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'

const ordemPosicoes = ['GK', 'RB', 'CB', 'LB', 'CDM', 'CM', 'CAM', 'RM', 'LM', 'RW', 'LW', 'ST']

// Ignora acentos e maiúsculas: "joao" encontra "João"
const normalizar = (texto) => texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

const campo = 'rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400'

export default function Mercado() {
  const { usuario } = useAuth()
  const [aba, setAba] = useState('livres')
  const [busca, setBusca] = useState('')
  const [posicao, setPosicao] = useState('')
  const [liga, setLiga] = useState('') // '' = todas as ligas
  const [selecionado, setSelecionado] = useState(null)
  const fechar = useCallback(() => setSelecionado(null), [])

  const buscar = useCallback(async () => {
    const [{ porId, meuClube }, parametros, ligas, livres, elencos] = await Promise.all([
      buscarClubes(usuario.id),
      buscarParametros(),
      supabase.from('ligas_reais').select('id, nome, mercado_aberto').order('nome').then(exigir),
      supabase.from('agentes_livres').select('*').order('nota', { ascending: false }).order('nome').then(exigir),
      supabase.from('elenco_atual').select('*').order('nota', { ascending: false }).order('nome').then(exigir),
    ])

    return {
      data: {
        porId,
        meuClube,
        parametros,
        ligas,
        livres,
        // Todos os clubes, menos o meu
        elencos: elencos.filter((j) => j.clube_id !== meuClube?.id),
        emprestados: elencos.filter((j) => j.clube_id === meuClube?.id && j.contrato_tipo === 'emprestimo').length,
        mercadoAberto: Boolean(ligas.find((l) => l.id === meuClube?.liga_real_id)?.mercado_aberto),
      },
    }
  }, [usuario.id])

  const { dados, erro, carregando, atualizando, recarregar } = useConsulta(buscar)

  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />

  const { porId, meuClube, parametros, mercadoAberto, emprestados, ligas } = dados
  const lista = dados[aba]
  const termo = normalizar(busca.trim())
  // O filtro de liga só vale na aba Elencos: agente livre não tem clube
  const ligaFiltrada = aba === 'elencos' && liga ? Number(liga) : null
  const jogadores = lista.filter(
    (j) =>
      (!ligaFiltrada || porId.get(j.clube_id)?.liga_real_id === ligaFiltrada) &&
      (!posicao || j.posicao === posicao) &&
      (!termo || normalizar(j.nome).includes(termo)),
  )
  // Procura pelo id para a ficha mostrar sempre os dados mais recentes
  const jogador = atualizando ? null : lista.find((j) => j.id === selecionado)

  function concluir() {
    fechar()
    recarregar()
  }

  return (
    <section>
      <h2 className="mb-3 text-xl font-semibold">Mercado</h2>

      {!meuClube && <SemClube />}
      {meuClube && (
        <p className="mb-3 text-sm text-slate-400">
          Saldo <span className="font-semibold text-emerald-400">{moeda(meuClube.saldo)}</span>
          {!mercadoAberto && <span className="text-amber-300"> · Mercado fechado</span>}
        </p>
      )}

      <Abas
        opcoes={[
          ['livres', 'Agentes livres'],
          ['elencos', 'Elencos'],
        ]}
        ativa={aba}
        aoMudar={setAba}
      />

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

      {aba === 'elencos' && (
        <select value={liga} onChange={(e) => setLiga(e.target.value)} aria-label="Filtrar por liga" className={`${campo} mb-3 w-full`}>
          <option value="">Todas as ligas</option>
          {ligas.map((l) => (
            <option key={l.id} value={l.id}>{l.nome}</option>
          ))}
        </select>
      )}

      {jogadores.length === 0 ? (
        <Vazio>{lista.length ? 'Nenhum jogador encontrado com esse filtro.' : 'Nenhum jogador disponível no momento.'}</Vazio>
      ) : (
        <ul className="space-y-2">
          {jogadores.map((j) => (
            <JogadorCard
              key={j.id}
              jogador={j}
              aoAbrir={() => setSelecionado(j.id)}
              detalhes={[
                ...(j.clube_id ? [['Clube', porId.get(j.clube_id)?.nome ?? '—']] : []),
                ['Idade', j.idade ?? '—'],
                ['Valor', moeda(j.valor)],
              ]}
              etiqueta={j.contrato_tipo === 'emprestimo' ? 'Emprestado' : null}
            />
          ))}
        </ul>
      )}

      {jogador && (
        <FichaJogador
          key={jogador.id}
          jogador={jogador}
          clube={porId.get(jogador.clube_id)}
          meuClube={meuClube}
          mercadoAberto={mercadoAberto}
          parametros={parametros}
          emprestados={emprestados}
          aoFechar={fechar}
          aoConcluir={concluir}
        />
      )}
    </section>
  )
}
