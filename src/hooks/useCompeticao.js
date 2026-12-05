import { useSearchParams } from 'react-router-dom'

// Divisão e grupo escolhidos, guardados no endereço (?div=3&grupo=2).
// Sem escolha (ou com valor inválido), usa a competição do clube do usuário; sem clube, D1 grupo 1.
export function useCompeticao(divisoes, meuClube) {
  const [busca, setBusca] = useSearchParams()

  const acharDivisao = (nivel) => divisoes?.find((d) => d.nivel === Number(nivel))
  const divisao = acharDivisao(busca.get('div')) ?? acharDivisao(meuClube?.nivel) ?? acharDivisao(1) ?? divisoes?.[0]

  const grupoValido = (valor) => {
    const g = Number(valor)
    return Number.isInteger(g) && g >= 1 && g <= (divisao?.grupos ?? 0) ? g : null
  }
  const meuGrupo = divisao && meuClube?.nivel === divisao.nivel ? meuClube.grupo : null
  const grupo = grupoValido(busca.get('grupo')) ?? grupoValido(meuGrupo) ?? 1

  function gravar(nivel, novoGrupo) {
    setBusca(
      (atual) => {
        const novo = new URLSearchParams(atual)
        novo.set('div', nivel)
        novo.set('grupo', novoGrupo)
        return novo
      },
      { replace: true },
    )
  }

  return {
    divisao,
    nivel: divisao?.nivel ?? null,
    grupo,
    escolherDivisao: (nivel) => gravar(nivel, meuClube?.nivel === nivel ? (meuClube.grupo ?? 1) : 1),
    escolherGrupo: (g) => gravar(divisao.nivel, g),
  }
}
