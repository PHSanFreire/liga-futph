import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { LigaContext } from './liga.js'

const CINCO_MINUTOS = 5 * 60 * 1000

export function LigaProvider({ children }) {
  const [estado, setEstado] = useState({ hoje: null, falhou: false })

  useEffect(() => {
    let ativo = true
    async function buscar() {
      const { data, error } = await supabase.rpc('data_liga')
      if (!ativo) return
      // Se uma atualização falhar, mantém a última data conhecida
      setEstado((atual) => (error || !data ? { ...atual, falhou: true } : { hoje: data, falhou: false }))
    }
    buscar()
    const timer = setInterval(buscar, CINCO_MINUTOS)
    return () => {
      ativo = false
      clearInterval(timer)
    }
  }, [])

  return <LigaContext.Provider value={estado}>{children}</LigaContext.Provider>
}
