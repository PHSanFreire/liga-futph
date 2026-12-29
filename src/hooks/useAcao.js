import { useRef, useState } from 'react'
import { usePendencias } from '../contexts/pendencias.js'
import { useToast } from '../contexts/toast.js'
import { traduzirErro } from '../lib/erros.js'
import { limparCache } from '../lib/cache.js'
import { supabase } from '../lib/supabase.js'

// Única forma de o app alterar dados: chamando funções do banco (rpc).
export function useAcao() {
  const avisar = useToast()
  const { atualizar } = usePendencias()
  const [ocupado, setOcupado] = useState(false)
  const emAndamento = useRef(false) // impede toque duplo antes de o botão desabilitar

  // mensagemSucesso pode ser uma função que recebe a resposta do banco.
  // parametros pode ser uma função assíncrona (quando precisa buscar um id antes)
  async function executar(funcao, parametros, mensagemSucesso, aoConcluir) {
    if (emAndamento.current) return
    emAndamento.current = true
    setOcupado(true)
    try {
      const args = typeof parametros === 'function' ? await parametros() : parametros
      const { data, error } = await supabase.rpc(funcao, args)
      if (error) throw error
      limparCache()
      avisar(typeof mensagemSucesso === 'function' ? mensagemSucesso(data) : mensagemSucesso)
      aoConcluir?.()
      atualizar() // os avisos do clube podem ter mudado (ex.: elenco cheio)
    } catch (e) {
      avisar(traduzirErro(e), 'erro')
    } finally {
      emAndamento.current = false
      setOcupado(false)
    }
  }

  return { ocupado, executar }
}
