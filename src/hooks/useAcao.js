import { useRef, useState } from 'react'
import { useToast } from '../contexts/toast.js'
import { traduzirErro } from '../lib/erros.js'
import { limparCacheClubes } from '../lib/listaClubes.js'
import { supabase } from '../lib/supabase.js'

// Única forma de o app alterar dados: chamando funções do banco (rpc).
export function useAcao() {
  const avisar = useToast()
  const [ocupado, setOcupado] = useState(false)
  const emAndamento = useRef(false) // impede toque duplo antes de o botão desabilitar

  // parametros pode ser uma função assíncrona (quando precisa buscar um id antes)
  async function executar(funcao, parametros, mensagemSucesso, aoConcluir) {
    if (emAndamento.current) return
    emAndamento.current = true
    setOcupado(true)
    try {
      const args = typeof parametros === 'function' ? await parametros() : parametros
      const { error } = await supabase.rpc(funcao, args)
      if (error) throw error
      limparCacheClubes()
      avisar(mensagemSucesso)
      aoConcluir?.()
    } catch (e) {
      avisar(traduzirErro(e), 'erro')
    } finally {
      emAndamento.current = false
      setOcupado(false)
    }
  }

  return { ocupado, executar }
}
