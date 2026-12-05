import { useCallback } from 'react'
import { useAuth } from '../contexts/auth.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'

// Só controla o que aparece na tela: quem barra de verdade são as funções do banco
export function useEhAdmin() {
  const { usuario } = useAuth()
  const buscar = useCallback(() => supabase.from('perfis').select('admin').eq('id', usuario.id).maybeSingle(), [usuario.id])
  const { dados, carregando } = useConsulta(buscar)
  return { admin: dados?.admin === true, carregando }
}
