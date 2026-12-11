import { useCallback, useEffect, useRef, useState } from 'react'
import Bandeira from '../../components/Bandeira.jsx'
import { Carregando } from '../../components/Estado.jsx'
import NotaBadge from '../../components/ui/NotaBadge.jsx'
import SectionTitle from '../../components/ui/SectionTitle.jsx'
import { useToast } from '../../contexts/toast.js'
import { exigir } from '../../lib/dados.js'
import { traduzirErro } from '../../lib/erros.js'
import { supabase } from '../../lib/supabase.js'
import PosBadge from '../../components/PosBadge.jsx'

const LIMITE = 50
const ESPERA = 300

// Lista de países: carregada uma vez e guardada em memória (não muda durante a sessão)
let promessaNacoes = null
function carregarNacoes() {
  if (!promessaNacoes) {
    promessaNacoes = supabase
      .from('nacoes')
      .select('en, pt, cod')
      .order('pt')
      .then(exigir)
      .then((linhas) => [...new Map(linhas.map((n) => [n.cod, n])).values()])
      .catch((e) => {
        promessaNacoes = null // erro não fica guardado: a próxima tentativa busca de novo
        throw e
      })
  }
  return promessaNacoes
}

function Aviso({ texto }) {
  return texto ? (
    <p role="alert" className="mb-3 rounded-lg border border-red-900 bg-red-950/50 p-2 text-sm break-words text-red-300">{texto}</p>
  ) : null
}

function Linha({ jogador, nacoes, aoDefinir }) {
  const [escolhido, setEscolhido] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState(null)
  const pais = nacoes.find((n) => n.cod === escolhido)

  async function escolher(cod) {
    if (!cod || ocupado) return
    setEscolhido(cod)
    setOcupado(true)
    setErro(null)
    try {
      await aoDefinir(jogador, cod)
    } catch (e) {
      setErro(traduzirErro(e))
      setEscolhido('')
      setOcupado(false)
    }
  }

  return (
    <li className="p-3">
      <div className="flex items-center gap-3">
        <NotaBadge nota={jogador.nota} className="size-10 text-lg" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{jogador.nome}</p>
          <p><PosBadge pos={jogador.posicao} /></p>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <span className="flex w-6 shrink-0 justify-center">{pais && <Bandeira codigo={pais.cod} pais={pais.pt} />}</span>
        <select
          value={escolhido}
          disabled={ocupado}
          onChange={(e) => escolher(e.target.value)}
          aria-label={`País de ${jogador.nome}`}
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400 disabled:opacity-50"
        >
          <option value="">Escolher país…</option>
          {nacoes.map((n) => (
            <option key={n.cod} value={n.cod}>{n.pt}</option>
          ))}
        </select>
      </div>
      {erro && <p role="alert" className="mt-1 text-xs break-words text-red-300">{erro}</p>}
    </li>
  )
}

// Admin: define a nacionalidade dos jogadores que ainda não têm (do maior para o menor por nota)
export default function Nacionalidades() {
  const avisar = useToast()
  const [nacoes, setNacoes] = useState(null)
  const [texto, setTexto] = useState('')
  const [termo, setTermo] = useState('')
  const [lista, setLista] = useState(null)
  const [total, setTotal] = useState(null)
  const [erro, setErro] = useState(null)
  const [tentativa, setTentativa] = useState(0)
  const pedido = useRef(0) // descarta respostas de buscas antigas

  useEffect(() => {
    const espera = setTimeout(() => setTermo(texto.trim()), ESPERA)
    return () => clearTimeout(espera)
  }, [texto])

  useEffect(() => {
    let ativo = true
    carregarNacoes()
      .then((n) => ativo && setNacoes(n))
      .catch((e) => ativo && setErro(traduzirErro(e)))
    return () => {
      ativo = false
    }
  }, [tentativa])

  useEffect(() => {
    const meu = ++pedido.current
    async function buscar() {
      try {
        const linhas = exigir(await supabase.rpc('admin_jogadores_sem_pais', { p_busca: termo || null, p_limite: LIMITE }))
        if (meu !== pedido.current) return
        setLista(linhas)
        setErro(null)
      } catch (e) {
        if (meu !== pedido.current) return
        setErro(traduzirErro(e))
        setLista((atual) => atual ?? [])
      }
    }
    buscar()
  }, [termo, tentativa])

  // Total de jogadores sem país (independe da busca)
  useEffect(() => {
    let ativo = true
    supabase
      .from('jogadores')
      .select('id', { count: 'exact', head: true })
      .is('nacionalidade_cod', null)
      .then(({ count, error }) => ativo && !error && setTotal(count))
    return () => {
      ativo = false
    }
  }, [tentativa])

  const definir = useCallback(
    async (jogador, cod) => {
      exigir(await supabase.rpc('admin_definir_nacionalidade', { p_jogador: jogador.jogador_id, p_codigo: cod }))
      setLista((atual) => (atual ?? []).filter((j) => j.jogador_id !== jogador.jogador_id))
      setTotal((t) => (t == null ? t : Math.max(t - 1, 0)))
      avisar(`${jogador.nome}: país definido.`)
    },
    [avisar],
  )

  const contador = total ?? lista?.length ?? 0
  const falhou = erro && (!nacoes || !lista)

  return (
    <div>
      <SectionTitle className="mb-2">Nacionalidade dos jogadores</SectionTitle>
      <p className="mb-2 text-sm text-slate-400" aria-live="polite">
        {total == null && lista == null ? '…' : `${contador.toLocaleString('pt-BR')} ${contador === 1 ? 'jogador sem país' : 'jogadores sem país'}`}
      </p>

      <input
        type="search"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="Buscar jogador pelo nome"
        aria-label="Buscar jogador pelo nome"
        autoComplete="off"
        className="mb-3 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400"
      />

      <Aviso texto={erro} />
      {falhou && (
        <button type="button" onClick={() => setTentativa((t) => t + 1)} className="mb-3 rounded-lg border border-slate-700 px-3 py-2 text-sm">
          Tentar de novo
        </button>
      )}

      {!nacoes || !lista ? (
        !falhou && <Carregando />
      ) : lista.length === 0 ? (
        <p className="rounded-xl border border-slate-800 bg-slate-900 p-3 text-sm text-slate-500">
          {termo ? 'Nenhum jogador sem país com esse nome.' : 'Todos os jogadores têm país.'}
        </p>
      ) : (
        <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
          {lista.map((j) => (
            <Linha key={j.jogador_id} jogador={j} nacoes={nacoes} aoDefinir={definir} />
          ))}
        </ul>
      )}
      {lista && lista.length >= LIMITE && <p className="mt-2 text-xs text-slate-500">Mostrando os {LIMITE} de maior nota. Busque pelo nome para achar outros.</p>}
    </div>
  )
}
