import { useCallback, useEffect, useState } from 'react'

// Executa uma consulta do Supabase e controla carregando/erro.
// A função "consulta" precisa ser estável (definida fora do componente ou com useCallback).
export function useConsulta(consulta) {
  const [tentativa, setTentativa] = useState(0)
  const [resultado, setResultado] = useState({ consulta: null, tentativa: 0, dados: null, erro: null })

  useEffect(() => {
    let ativo = true
    async function buscar() {
      let dados = null
      let erro = null
      try {
        const resposta = await consulta()
        dados = resposta.data
        erro = resposta.error
      } catch (e) {
        erro = e
      }
      if (ativo) setResultado({ consulta, tentativa, dados, erro })
    }
    buscar()
    return () => {
      ativo = false
    }
  }, [consulta, tentativa])

  const recarregar = useCallback(() => setTentativa((t) => t + 1), [])
  const carregando = resultado.consulta !== consulta || resultado.tentativa !== tentativa

  return {
    carregando,
    dados: carregando ? null : resultado.dados,
    erro: carregando ? null : resultado.erro,
    recarregar,
  }
}
