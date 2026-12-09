import { useState } from 'react'
import { limparCache } from '../lib/cache.js'
import { traduzirErro } from '../lib/erros.js'
import { supabase } from '../lib/supabase.js'

// Chama uma função do banco e guarda o erro dela para mostrar no próprio formulário.
// chamar() devolve { data } se deu certo ou null se deu erro.
export function useRpc() {
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')

  async function chamar(funcao, args) {
    if (ocupado) return null
    setOcupado(true)
    setErro('')
    try {
      const { data, error } = await supabase.rpc(funcao, args)
      if (error) throw error
      limparCache()
      return { data }
    } catch (e) {
      setErro(traduzirErro(e))
      return null
    } finally {
      setOcupado(false)
    }
  }

  return { ocupado, erro, chamar, limparErro: () => setErro('') }
}
