import { useCallback, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import CupomAposta from '../components/CupomAposta.jsx'
import { buscarClubes, exigir } from '../lib/dados.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { useAuth } from './auth.js'
import { PalpitesContext } from './palpites.js'
import { useToast } from './toast.js'

// Cupom da tela Bets. Fica aqui para as escolhas não se perderem ao passear pelo app; a barra só aparece em Bets
export function PalpitesProvider({ children }) {
  const usuarioId = useAuth().usuario?.id
  const avisar = useToast()
  const naTela = useLocation().pathname === '/jogos'
  const [cupom, setCupom] = useState({})
  const [feitas, setFeitas] = useState(0)

  const buscarMeu = useCallback(
    async () => ({ data: usuarioId ? exigir(await supabase.from('clubes').select('id').eq('dono_id', usuarioId).limit(1))[0] : null }),
    [usuarioId],
  )
  const meuClubeId = useConsulta(buscarMeu, { manter: true }).dados?.id ?? null

  // Saldo, limites, nomes e odds mais novas: só depois da primeira escolha
  const ids = Object.keys(cupom).join(',')
  const buscar = useCallback(async () => {
    if (!ids) return { data: null }
    const [clubes, regras, odds] = await Promise.all([
      buscarClubes(usuarioId),
      supabase.rpc('minhas_apostas', { p_limite: 1 }).then(exigir),
      supabase.rpc('odds_mercados', { p_ids: ids.split(',').map(Number) }).then(exigir),
    ])
    return { data: { nomes: clubes.porId, regras, odds: new Map(odds.map((o) => [o.id, o])) } }
  }, [ids, usuarioId])
  const { dados, erro, recarregar } = useConsulta(buscar, { manter: true })

  const escolhas = useMemo(
    () =>
      Object.values(cupom)
        .filter((e) => dados?.odds.get(e.jogo.id)?.aberta !== false)
        .map((e) => ({ ...e, odd: Number(dados?.odds.get(e.jogo.id)?.odds?.[e.palpite] ?? e.odd) })),
    [cupom, dados],
  )
  const tirar = useCallback((id) => setCupom((c) => Object.fromEntries(Object.entries(c).filter(([chave]) => chave !== String(id)))), [])
  const maximo = Number(dados?.regras.jogos_max ?? Infinity)
  const quantas = escolhas.length

  const escolher = useCallback(
    (jogo, palpite, odd) => {
      const atual = cupom[jogo.id]
      if (atual?.palpite === palpite) return tirar(jogo.id)
      if (!atual && quantas >= maximo) return avisar(`No máximo ${maximo} jogos por aposta.`, 'erro')
      return setCupom((c) => ({ ...c, [jogo.id]: { jogo, palpite, odd: Number(odd) } }))
    },
    [cupom, tirar, quantas, maximo, avisar],
  )

  const apostou = useCallback(() => setFeitas((n) => n + 1), [])
  const valor = useMemo(() => ({ meuClubeId, escolhas, cupom, feitas, escolher, apostou }), [meuClubeId, escolhas, cupom, feitas, escolher, apostou])
  return (
    <PalpitesContext.Provider value={valor}>
      {children}
      {naTela && dados && (
        <CupomAposta
          escolhas={escolhas}
          regras={dados.regras}
          nomes={dados.nomes}
          aoTirar={tirar}
          aoLimpar={() => setCupom({})}
          aoAbrir={recarregar}
          aoApostar={() => {
            setCupom({})
            apostou()
          }}
        />
      )}
      {naTela && !dados && erro && quantas > 0 && (
        <button type="button" onClick={recarregar} className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-20 min-h-12 rounded-xl bg-red-500 text-sm font-semibold text-white lg:bottom-3 lg:left-64">
          Não deu para abrir a aposta. Tentar de novo
        </button>
      )}
    </PalpitesContext.Provider>
  )
}
