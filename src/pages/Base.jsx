import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BandeiraClube } from '../components/Bandeira.jsx'
import { Carregando, Erro, Vazio } from '../components/Estado.jsx'
import JogadorCard from '../components/JogadorCard.jsx'
import { useSuperligas } from '../hooks/useSuperligas.js'
import { normalizar } from '../lib/busca.js'
import { buscarEmBlocos } from '../lib/partidas.js'
import { setorDaPosicao } from '../lib/posicao.js'
import { nomeCurto, nomeDaSerie } from '../lib/superligas.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'

const POR_VEZ = 60
const CHAVES = ['q', 'liga', 'serie', 'setor', 'idade', 'tipo', 'ordem']
const ETIQUETAS = { lenda: '★ Lenda', retorno: 'Voltou da aposentadoria' }
const SETORES = [['gk', 'Goleiros'], ['defesa', 'Defesa'], ['meio', 'Meio'], ['ataque', 'Ataque']]
const TIPOS = [['lenda', 'Só lendas'], ['retorno', 'Voltaram da aposentadoria'], ['jovem', 'Outros jovens']]
const IDADES = [13, 14, 15, 16, 17, 18]
const ORDENS = {
  nota: ['Maior nota', (a, b) => b.nota - a.nota || a.idade - b.idade],
  novos: ['Mais novos', (a, b) => a.idade - b.idade || b.nota - a.nota],
  velhos: ['Mais velhos', (a, b) => b.idade - a.idade || b.nota - a.nota],
  nome: ['Nome (A-Z)', () => 0],
  recentes: ['Chegaram por último', (a, b) => b.entrou_em.localeCompare(a.entrou_em) || b.nota - a.nota],
}

const buscarBase = async () => ({ data: await buscarEmBlocos(() => supabase.rpc('base_liga').order('id')) })

function Filtro({ rotulo, todos, valor, opcoes, aoMudar }) {
  return (
    <select
      value={valor}
      onChange={(e) => aoMudar(e.target.value)}
      aria-label={rotulo}
      className={`w-full min-w-0 rounded-lg border bg-slate-900 px-3 py-2.5 text-base ${todos && valor ? 'border-emerald-400' : 'border-slate-700'}`}
    >
      {todos && <option value="">{todos}</option>}
      {opcoes.map(([chave, nome]) => (
        <option key={chave} value={chave}>{nome}</option>
      ))}
    </select>
  )
}

// Todos os jogadores da categoria de base da liga (RPC base_liga), com filtros guardados na URL.
// Subir e dispensar continuam em Meu Clube (BaseClube).
export default function Base() {
  const { dados, erro, carregando, recarregar } = useConsulta(buscarBase, { manter: true })
  const { superligas } = useSuperligas()
  const [quantos, setQuantos] = useState(POR_VEZ)

  // A tela manda e a URL acompanha: assim os filtros voltam com o botão voltar e a digitação rápida não se perde
  const [params, setParams] = useSearchParams()
  const [filtros, setFiltros] = useState(() => Object.fromEntries(CHAVES.map((c) => [c, params.get(c) ?? ''])))
  const { q: busca, liga, serie, setor, idade, tipo } = filtros
  const ordem = ORDENS[filtros.ordem] ? filtros.ordem : 'nota'
  const temFiltro = Boolean(busca || liga || serie || setor || idade || tipo)

  useEffect(() => {
    setParams(Object.fromEntries(Object.entries(filtros).filter(([, v]) => v)), { replace: true })
    // setParams muda a cada navegação; só interessa quando os filtros mudam
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtros])

  const mudar = (chave, valor) => {
    setQuantos(POR_VEZ)
    setFiltros((atual) => ({ ...atual, [chave]: valor }))
  }
  const limpar = () => {
    setQuantos(POR_VEZ)
    setFiltros((atual) => ({ ...Object.fromEntries(CHAVES.map((c) => [c, ''])), ordem: atual.ordem }))
  }

  const lista = useMemo(() => {
    const termo = normalizar(busca)
    return (dados ?? [])
      .filter(
        (j) =>
          (!liga || j.superliga_id === Number(liga)) &&
          (!serie || j.nivel === Number(serie)) &&
          (!setor || setorDaPosicao(j.posicao) === setor) &&
          (!idade || j.idade === Number(idade)) &&
          (!tipo || (tipo === 'jovem' ? !ETIQUETAS[j.origem] : j.origem === tipo)) &&
          (!termo || normalizar(j.nome).includes(termo) || normalizar(j.clube).includes(termo)),
      )
      .sort((a, b) => ORDENS[ordem][1](a, b) || a.nome.localeCompare(b.nome))
  }, [dados, busca, liga, serie, setor, idade, tipo, ordem])

  let conteudo
  if (carregando && !dados) conteudo = <Carregando />
  else if (erro && !dados) conteudo = <Erro erro={erro} aoTentar={recarregar} />
  else if (!dados.length) conteudo = <Vazio>Nenhum jogador na base no momento.</Vazio>
  else if (!lista.length) conteudo = <Vazio>Nenhum jogador da base com esses filtros.</Vazio>
  else {
    conteudo = (
      <>
        <ul className="space-y-2 lg:grid lg:grid-cols-2 lg:items-start lg:gap-3 lg:space-y-0 xl:grid-cols-3">
          {lista.slice(0, quantos).map((j) => (
            <JogadorCard
              key={j.id}
              jogador={j}
              etiqueta={ETIQUETAS[j.origem]}
              detalhes={j.pode_subir ? [['', 'Já pode subir']] : []}
              rodape={
                <Link to={`/clubes/${j.clube_id}`} className="-m-3 flex min-h-11 items-center gap-2 px-3 text-sm">
                  <BandeiraClube id={j.clube_id} />
                  <span className="min-w-0 flex-1 truncate">{j.clube}</span>
                  <span className="shrink-0 text-xs text-slate-500">{nomeDaSerie(j.nivel)} ›</span>
                </Link>
              }
            />
          ))}
        </ul>
        {lista.length > quantos && (
          <button type="button" onClick={() => setQuantos((n) => n + POR_VEZ)} className="mt-3 min-h-11 w-full rounded-lg border border-slate-700 text-sm font-medium">
            Mostrar mais ({lista.length - quantos})
          </button>
        )}
      </>
    )
  }

  return (
    <section>
      <h2 className="text-xl font-semibold">Base</h2>
      <p className="mb-3 text-xs text-slate-500">Todos os garotos de 13 a 18 anos da liga. Eles podem subir ao profissional a partir dos 16.</p>
      <input
        type="search"
        value={busca}
        onChange={(e) => mudar('q', e.target.value)}
        placeholder="Buscar jogador ou clube..."
        aria-label="Buscar jogador ou clube"
        className="mb-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400"
      />
      <div className="mb-3 grid grid-cols-2 gap-2 lg:grid-cols-3">
        <Filtro rotulo="Superliga" todos="Superligas" valor={liga} opcoes={superligas.map((s) => [s.id, nomeCurto(s)])} aoMudar={(v) => mudar('liga', v)} />
        <Filtro rotulo="Série" todos="Séries" valor={serie} opcoes={[1, 2, 3].map((n) => [n, nomeDaSerie(n)])} aoMudar={(v) => mudar('serie', v)} />
        <Filtro rotulo="Posição" todos="Posições" valor={setor} opcoes={SETORES} aoMudar={(v) => mudar('setor', v)} />
        <Filtro rotulo="Idade" todos="Idades" valor={idade} opcoes={IDADES.map((n) => [n, `${n} anos`])} aoMudar={(v) => mudar('idade', v)} />
        <Filtro rotulo="Tipo" todos="Todos os tipos" valor={tipo} opcoes={TIPOS} aoMudar={(v) => mudar('tipo', v)} />
        <Filtro rotulo="Ordenar por" valor={ordem} opcoes={Object.entries(ORDENS).map(([k, [nome]]) => [k, nome])} aoMudar={(v) => mudar('ordem', v === 'nota' ? '' : v)} />
      </div>
      {dados && (
        <div className="mb-2 flex min-h-8 items-center justify-between text-xs text-slate-400">
          <span aria-live="polite">{temFiltro ? `${lista.length} de ${dados.length} jogadores` : `${dados.length} jogadores na base`}</span>
          {temFiltro && (
            <button type="button" onClick={limpar} className="min-h-8 text-emerald-400">
              Limpar filtros
            </button>
          )}
        </div>
      )}
      {conteudo}
    </section>
  )
}
