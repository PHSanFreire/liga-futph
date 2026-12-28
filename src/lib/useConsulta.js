import { useCallback, useEffect, useRef, useState } from 'react'
import { useLiga } from '../contexts/liga.js'
import { lerUltimo, prepararGuarda } from './cache.js'

// Executa uma consulta do Supabase e controla carregando/erro.
// A função "consulta" precisa ser estável (definida fora do componente ou com useCallback)
// e devolver { data, error } ou { data } (lançando o erro).
// Ao recarregar, mantém os dados antigos na tela até chegarem os novos.
//
// manter: para telas que se atualizam sozinhas. Os dados antigos também ficam quando a
// própria consulta muda ou quando a atualização falha ("erro" vem junto com eles).
// Só vale se a consulta nova for sobre o mesmo assunto (mesmo clube, por exemplo).
//
// guardar: chave (lib/telas.js) para lembrar os últimos dados entre uma tela e outra. Ao voltar, a tela abre na hora
// com eles e busca os novos por trás ("atualizando" fica ligado até chegarem).
export function useConsulta(consulta, { manter = false, guardar } = {}) {
  const [tentativa, setTentativa] = useState(0)

  // Novo dia da liga: busca de novo (não na montagem, só quando a versão muda)
  const { versao: versaoDoDia } = useLiga()
  const ultimoDia = useRef(versaoDoDia)
  useEffect(() => {
    if (ultimoDia.current === versaoDoDia) return
    ultimoDia.current = versaoDoDia
    setTentativa((t) => t + 1)
  }, [versaoDoDia])
  const [resultado, setResultado] = useState({ consulta: null, tentativa: 0, dados: null, erro: null })

  useEffect(() => {
    let ativo = true
    async function buscar() {
      const lembrar = prepararGuarda(guardar)
      let dados = null
      let erro = null
      try {
        const resposta = await consulta()
        dados = resposta.data
        erro = resposta.error
      } catch (e) {
        erro = e
      }
      if (!erro) lembrar(dados)
      if (!ativo) return
      setResultado((anterior) => ({
        consulta,
        tentativa,
        dados: manter && erro ? (anterior.dados ?? lerUltimo(guardar) ?? null) : dados,
        erro,
      }))
    }
    buscar()
    return () => {
      ativo = false
    }
  }, [consulta, tentativa, manter, guardar])

  const recarregar = useCallback(() => setTentativa((t) => t + 1), [])
  const guardados = resultado.consulta !== consulta ? lerUltimo(guardar) : undefined
  if (guardados !== undefined) {
    return { carregando: false, atualizando: true, versao: tentativa, dados: guardados, erro: null, recarregar }
  }

  const desatualizado = resultado.consulta !== consulta || resultado.tentativa !== tentativa
  const temAntigos = manter && resultado.dados != null
  const carregando =
    !temAntigos && (resultado.consulta !== consulta || (Boolean(resultado.erro) && resultado.tentativa !== tentativa))

  return {
    carregando,
    atualizando: manter ? desatualizado : resultado.tentativa !== tentativa,
    versao: resultado.tentativa,
    dados: carregando ? null : resultado.dados,
    erro: carregando ? null : resultado.erro,
    recarregar,
  }
}
