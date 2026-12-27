import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from './auth.js'
import { useLiga } from './liga.js'
import { supabase } from '../lib/supabase.js'
import { PendenciasContext } from './pendencias.js'

const UM_MINUTO = 60 * 1000

// Conta o que espera resposta minha: propostas recebidas (transferências + empréstimos) e pedidos de valor maior nas enviadas
export function PendenciasProvider({ children }) {
  const { usuario } = useAuth()
  const [recebidas, setRecebidas] = useState(0)
  const [alertas, setAlertas] = useState(null) // contratos acabando, cargos vagos e posições curtas (RPC alertas_do_clube)
  const [vendas, setVendas] = useState([]) // compra e venda de clube esperando a minha resposta
  const usuarioId = usuario?.id
  const { versao: versaoDoDia } = useLiga()

  const atualizar = useCallback(async () => {
    if (!usuarioId) return
    // Vale também para quem está sem clube
    supabase.rpc('minhas_vendas_clube').then(({ data, error: falhou }) => !falhou && setVendas((data ?? []).filter((v) => v.minha_vez)))
    try {
      const { data: clube, error } = await supabase.from('clubes').select('id').eq('dono_id', usuarioId).maybeSingle()
      if (error) throw error
      if (!clube) {
        setAlertas(null)
        return setRecebidas(0)
      }
      supabase.rpc('alertas_do_clube').then(({ data, error: falhou }) => !falhou && setAlertas(data))

      const agora = new Date().toISOString()
      const contar = (tabela, coluna) =>
        supabase
          .from(tabela)
          .select('id', { count: 'exact', head: true })
          .eq(coluna, clube.id)
          .eq('status', 'pendente')
          .gt('expira_em', agora)
      const [t, e, c, p, o, ce] = await Promise.all([
        contar('transferencias', 'clube_origem_id').is('contra_valor', null).is('jogador_em', null), // já pedi mais ou já aceitei: a vez é de outro
        contar('emprestimos_propostas', 'clube_dono_id').neq('origem_proposta', 'oferta').is('jogador_em', null).is('contra_taxa', null),
        contar('transferencias', 'clube_destino_id').not('contra_valor', 'is', null),
        contar('transferencias', 'clube_destino_id').not('pedido_jogador', 'is', null), // jogador pediu salário maior
        contar('emprestimos_propostas', 'clube_destino_id').eq('origem_proposta', 'oferta').is('jogador_em', null), // me ofereceram um empréstimo
        contar('emprestimos_propostas', 'clube_destino_id').not('contra_taxa', 'is', null), // contraproposta ao empréstimo que pedi
      ])
      const falha = [t, e, c, p, o, ce].find((r) => r.error)
      if (falha) throw falha.error
      setRecebidas([t, e, c, p, o, ce].reduce((soma, r) => soma + (r.count ?? 0), 0))
    } catch {
      // Falha na contagem só esconde o selo; mantém o último valor
    }
  }, [usuarioId])

  useEffect(() => {
    const primeira = setTimeout(atualizar, 0)
    const timer = setInterval(atualizar, UM_MINUTO)
    return () => {
      clearTimeout(primeira)
      clearInterval(timer)
    }
  }, [atualizar])

  // Novo dia da liga: prazos podem ter vencido. Não roda na montagem.
  const ultimoDia = useRef(versaoDoDia)
  useEffect(() => {
    if (ultimoDia.current === versaoDoDia) return
    ultimoDia.current = versaoDoDia
    atualizar()
  }, [versaoDoDia, atualizar])

  const valor = useMemo(() => ({ recebidas, alertas, vendas, atualizar }), [recebidas, alertas, vendas, atualizar])
  return <PendenciasContext.Provider value={valor}>{children}</PendenciasContext.Provider>
}
