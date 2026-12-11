import { useSearchParams } from 'react-router-dom'

// Superliga e série escolhidas, guardadas no endereço (?liga=1&div=2).
// Sem escolha (ou com valor inválido), vale onde o clube do usuário está
// (minha = { superliga_id, nivel }); sem clube, a primeira superliga e a Série A.
export function useCompeticao(superligas, divisoes, minha) {
  const [busca, setBusca] = useSearchParams()

  const acharSuperliga = (id) => superligas?.find((s) => s.id === Number(id))
  const superliga = acharSuperliga(busca.get('liga')) ?? acharSuperliga(minha?.superliga_id) ?? superligas?.[0]
  const acharDivisao = (nivel) => divisoes?.find((d) => d.nivel === Number(nivel))
  const divisao = acharDivisao(busca.get('div')) ?? acharDivisao(minha?.nivel) ?? acharDivisao(1) ?? divisoes?.[0]

  // Grava as duas: trocar de superliga não pode mudar a série que está na tela
  function escolher(superligaId, nivel) {
    setBusca(
      (atual) => {
        const novo = new URLSearchParams(atual)
        novo.set('liga', superligaId)
        novo.set('div', nivel)
        return novo
      },
      { replace: true },
    )
  }

  return {
    superliga,
    superligaId: superliga?.id ?? null,
    divisao,
    nivel: divisao?.nivel ?? null,
    escolherSuperliga: (id) => escolher(id, divisao?.nivel ?? 1),
    escolherSerie: (nivel) => escolher(superliga.id, nivel),
  }
}
