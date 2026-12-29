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
    // App em segundo plano não pergunta nada; ao voltar, confere
    if (!usuarioId || document.visibilityState !== 'visible') return
    // Vale também para quem está sem clube
    supabase.rpc('minhas_vendas_clube').then(({ data, error: falhou }) => !falhou && setVendas((data ?? []).filter((v) => v.minha_vez)))
    // Sem clube, vem nulo. Falha só mantém o último valor
    const { data, error } = await supabase.rpc('alertas_do_clube')
    if (error) return
    setAlertas(data)
    setRecebidas(data?.recebidas ?? 0)
  }, [usuarioId])

  useEffect(() => {
    const primeira = setTimeout(atualizar, 0)
    const timer = setInterval(atualizar, UM_MINUTO)
    document.addEventListener('visibilitychange', atualizar)
    return () => {
      clearTimeout(primeira)
      clearInterval(timer)
      document.removeEventListener('visibilitychange', atualizar)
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
