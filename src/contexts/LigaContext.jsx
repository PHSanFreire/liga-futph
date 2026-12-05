import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { LigaContext } from './liga.js'

const CINCO_MINUTOS = 5 * 60 * 1000

export function LigaProvider({ children }) {
  const [estado, setEstado] = useState({ hoje: null, falhou: false })

  // A data da liga vem só do banco: ela anda quando o admin avança o calendário
  const atualizar = useCallback(async () => {
    const { data, error } = await supabase.rpc('data_liga')
    // Se uma atualização falhar, mantém a última data conhecida
    setEstado((atual) => (error || !data ? { ...atual, falhou: true } : { hoje: data, falhou: false }))
  }, [])

  useEffect(() => {
    const primeira = setTimeout(atualizar, 0)
    // Para quem está com o app aberto enquanto o admin avança os dias
    const timer = setInterval(atualizar, CINCO_MINUTOS)
    return () => {
      clearTimeout(primeira)
      clearInterval(timer)
    }
  }, [atualizar])

  return <LigaContext.Provider value={{ ...estado, atualizar }}>{children}</LigaContext.Provider>
}
