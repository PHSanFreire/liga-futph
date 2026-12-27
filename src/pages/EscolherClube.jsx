import { BandeiraClube } from '../components/Bandeira.jsx'
import { useCallback, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Carregando, Erro } from '../components/Estado.jsx'
import OfertaClube from '../components/OfertaClube.jsx'
import SeletorSuperliga from '../components/SeletorSuperliga.jsx'
import SiglaSuperliga from '../components/SiglaSuperliga.jsx'
import Card from '../components/ui/Card.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import Skeleton from '../components/ui/Skeleton.jsx'
import Stat from '../components/ui/Stat.jsx'
import { useAuth } from '../contexts/auth.js'
import { useToast } from '../contexts/toast.js'
import { useAcao } from '../hooks/useAcao.js'
import { useSuperligas } from '../hooks/useSuperligas.js'
import { normalizar } from '../lib/busca.js'
import { confirmar } from '../lib/confirmar.js'
import { buscarClubes, exigir } from '../lib/dados.js'
import { moeda } from '../lib/formato.js'
import { nomeDaSerie } from '../lib/superligas.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'

const campo = 'min-w-0 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400'

// [rótulo, função que compara dois clubes]
const ordens = {
  preco: ['Maior preço', (a, b) => Number(b.preco) - Number(a.preco)],
  rating: ['Maior rating', (a, b) => Number(b.rating) - Number(a.rating)],
  nome: ['Nome (A-Z)', (a, b) => a.nome.localeCompare(b.nome)],
}

// clube.dono: já é de outro jogador, então só dá para fazer oferta
function Cartao({ clube, saldo, ocupado, aoComprar }) {
  const falta = Number(clube.dono ? clube.preco_minimo : clube.preco) - saldo
  const semSaldo = falta > 0
  let rotulo = !clube.dono ? 'Comprar' : clube.oferta_minha ? 'Mudar minha oferta' : 'Fazer oferta ao dono'
  if (!clube.pode_comprar) rotulo = semSaldo ? `Faltam ${moeda(falta)}` : 'Indisponível'

  return (
    <li>
      <Card className="p-3">
        <div className="flex items-start gap-3">
          {clube.escudo_url && <img src={clube.escudo_url} alt="" loading="lazy" className="size-12 shrink-0 object-contain" />}
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-lg leading-tight font-semibold">
              <BandeiraClube id={clube.id} />
              <span className="truncate">{clube.nome}</span>
              <SiglaSuperliga id={clube.id} />
            </p>
            <p className="truncate text-xs text-slate-400">
              {clube.liga ?? '—'}
              {clube.nivel != null && ` · ${nomeDaSerie(clube.nivel)}`}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="font-display text-2xl leading-none font-bold">{clube.rating}</p>
            <p className="text-[11px] text-slate-500">rating</p>
          </div>
        </div>

        {clube.dono && (
          <p className="mt-2 rounded-lg bg-sky-950 px-2.5 py-1.5 text-xs text-sky-300">
            Já tem dono: <b>{clube.dono}</b>
            {clube.oferta_minha && ` · você ofereceu ${moeda(clube.oferta_minha)}`}
          </p>
        )}
        <div className="mt-3 grid grid-cols-3 gap-2">
          <Stat rotulo="Valor do elenco" valor={moeda(clube.valor_elenco)} className="min-w-0 [&_p:last-child]:text-base [&_p:last-child]:break-words" />
          <Stat rotulo="Caixa" valor={moeda(clube.caixa)} className="min-w-0 [&_p:last-child]:text-base [&_p:last-child]:break-words" />
          <Stat rotulo={clube.dono ? 'Mínimo' : 'Preço'} valor={moeda(clube.dono ? clube.preco_minimo : clube.preco)} destaque className="min-w-0 [&_p:last-child]:text-base [&_p:last-child]:break-words" />
        </div>

        <button
          type="button"
          disabled={!clube.pode_comprar || ocupado}
          onClick={() => aoComprar(clube)}
          className="mt-3 min-h-11 w-full rounded-lg bg-emerald-400 py-2.5 text-sm font-semibold text-slate-950 transition-shadow enabled:hover:shadow-glow disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-400"
        >
          {rotulo}
        </button>
      </Card>
    </li>
  )
}

function Esqueleto() {
  return (
    <ul role="status" aria-label="Carregando clubes" className="space-y-2">
      {Array.from({ length: 4 }, (_, i) => (
        <li key={i} className="space-y-2 rounded-xl border border-slate-800 bg-slate-900 p-3">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="h-10 w-full" />
        </li>
      ))}
    </ul>
  )
}

export default function EscolherClube() {
  const { usuario } = useAuth()
  const navegar = useNavigate()
  const { ocupado, executar } = useAcao()
  const avisar = useToast()
  const [ofertando, setOfertando] = useState(null) // clube com dono que vai receber a oferta
  const fecharOferta = useCallback(() => setOfertando(null), [])
  const [texto, setTexto] = useState('')
  const [pais, setPais] = useState('')
  const [superliga, setSuperliga] = useState(null) // null = todas
  const [serie, setSerie] = useState('')
  const [soPosso, setSoPosso] = useState(false)
  const [ordem, setOrdem] = useState('preco')
  const { superligas } = useSuperligas()

  const buscar = useCallback(async () => {
    const [{ meuClube, porId }, carteira] = await Promise.all([
      buscarClubes(usuario.id),
      supabase.from('carteiras').select('saldo').eq('perfil_id', usuario.id).maybeSingle().then(exigir),
    ])
    // Quem já tem clube não vê a lista: nem busca os clubes à venda
    // A RPC não devolve a superliga: ela vem do cadastro do clube
    const saldo = Number(carteira?.saldo ?? 0)
    if (meuClube) return { data: { meuClube, saldo, clubes: [] } }
    const [daMaquina, comDono] = await Promise.all([
      supabase.rpc('clubes_a_venda').then(exigir),
      supabase.rpc('clubes_com_dono').then(exigir).catch(() => []), // se falhar, só não aparece quem já tem dono
    ])
    const clubes = [...daMaquina, ...comDono.map((c) => ({ ...c, pode_comprar: saldo >= Number(c.preco_minimo) }))].map((c) => ({ ...c, superliga_id: porId.get(c.id)?.superliga_id }))
    return { data: { meuClube, saldo, clubes } }
  }, [usuario.id])
  const { dados, erro, carregando, atualizando, recarregar } = useConsulta(buscar)

  const clubes = dados?.clubes
  // O campo "liga" da RPC é o país de origem do clube
  const paises = useMemo(() => [...new Set((clubes ?? []).map((c) => c.liga).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [clubes])

  const lista = useMemo(() => {
    const termo = normalizar(texto)
    return (clubes ?? [])
      .filter(
        (c) =>
          (!termo || normalizar(c.nome).includes(termo)) &&
          (!pais || c.liga === pais) &&
          (!superliga || c.superliga_id === superliga) &&
          (!serie || c.nivel === Number(serie)) &&
          (!soPosso || c.pode_comprar),
      )
      .sort(ordens[ordem][1])
  }, [clubes, texto, pais, superliga, serie, soPosso, ordem])

  if (carregando) return <Carregando />
  if (erro && !dados) return <Erro erro={erro} aoTentar={recarregar} />

  const { meuClube, saldo } = dados
  if (meuClube) {
    return (
      <div className="py-10 text-center">
        <p>
          Você já tem um clube: <span className="font-semibold">{meuClube.nome}</span>
        </p>
        <Link to="/meu-clube" className="mt-3 inline-block rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-slate-950">
          Ir para Meu Clube
        </Link>
      </div>
    )
  }

  async function comprar(clube) {
    const sobra = saldo - Number(clube.preco)
    const pergunta = `Comprar ${clube.nome} por ${moeda(clube.preco)}? O que sobrar na carteira (${moeda(sobra)}) vira caixa do clube.`
    if (!(await confirmar(pergunta))) return
    // O erro do banco (saldo insuficiente, já tem clube, clube indisponível) aparece num toast
    executar('comprar_clube', { p_clube: clube.id }, `${clube.nome} é seu!`, () => navegar('/meu-clube'))
  }

  const filtrando = Boolean(texto || pais || superliga || serie || soPosso)

  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Escolher clube</h2>
        <button type="button" disabled={atualizando} onClick={recarregar} className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm disabled:opacity-50">
          {atualizando ? 'Atualizando…' : 'Atualizar'}
        </button>
      </div>

      <Card className="mb-3 p-4 text-center">
        <p className="text-sm text-slate-400">Sua carteira</p>
        <p className="font-display text-3xl font-bold break-words text-success-400">{moeda(saldo)}</p>
      </Card>

      <div className="mb-3 space-y-2">
        <input
          type="search"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Buscar clube pelo nome"
          aria-label="Buscar clube pelo nome"
          autoComplete="off"
          className={`${campo} w-full`}
        />
        <SeletorSuperliga superligas={superligas} ativa={superliga} aoEscolher={setSuperliga} comTodas />
        <div className="grid grid-cols-3 gap-2">
          <select value={serie} onChange={(e) => setSerie(e.target.value)} aria-label="Filtrar por série" className={`${campo} text-sm text-ellipsis min-[400px]:text-base`}>
            <option value="">Séries</option>
            {[1, 2, 3].map((n) => (
              <option key={n} value={n}>{nomeDaSerie(n)}</option>
            ))}
          </select>
          <select value={pais} onChange={(e) => setPais(e.target.value)} aria-label="Filtrar por país" className={`${campo} text-sm text-ellipsis min-[400px]:text-base`}>
            <option value="">Países</option>
            {paises.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <select value={ordem} onChange={(e) => setOrdem(e.target.value)} aria-label="Ordenar por" className={`${campo} text-sm text-ellipsis min-[400px]:text-base`}>
            {Object.entries(ordens).map(([chave, [rotulo]]) => (
              <option key={chave} value={chave}>{rotulo}</option>
            ))}
          </select>
        </div>
        <label className="flex min-h-9 items-center gap-2 text-sm text-slate-300">
          <input type="checkbox" checked={soPosso} onChange={(e) => setSoPosso(e.target.checked)} className="size-4" />
          Só os que posso comprar
        </label>
      </div>

      {erro && <p className="mb-2 text-xs text-amber-300">Não foi possível atualizar; mostrando os dados anteriores.</p>}

      <p className="mb-2 text-xs text-slate-400" aria-live="polite">
        {lista.length} {lista.length === 1 ? 'clube' : 'clubes'}
      </p>

      {atualizando && !clubes.length ? (
        <Esqueleto />
      ) : lista.length === 0 ? (
        <EmptyState>{filtrando ? 'Nenhum clube com esses filtros' : 'Nenhum clube à venda no momento'}</EmptyState>
      ) : (
        <ul className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">
          {lista.map((c) => (
            <Cartao key={c.id} clube={c} saldo={saldo} ocupado={ocupado || atualizando} aoComprar={c.dono ? setOfertando : comprar} />
          ))}
        </ul>
      )}
      {ofertando && (
        <OfertaClube
          key={ofertando.id}
          clube={ofertando}
          saldo={saldo}
          aoFechar={fecharOferta}
          aoEnviar={(texto) => {
            avisar(texto)
            fecharOferta()
            recarregar()
          }}
        />
      )}
    </section>
  )
}
