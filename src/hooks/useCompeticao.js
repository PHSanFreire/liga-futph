import { useSearchParams } from 'react-router-dom'

// Competição escolhida, guardada no endereço: liga (?div=3&grupo=2) ou copa (?copa=topo).
// Sem liga escolhida (ou com valor inválido), usa onde o clube do usuário está na temporada
// (minha = { nivel, grupo } de temporada_clubes); se não houver, nível 1, grupo 1.
// copas: as da temporada escolhida, ou lista vazia onde só cabe liga.
export function useCompeticao(divisoes, minha, copas = []) {
  const [busca, setBusca] = useSearchParams()

  const acharDivisao = (nivel) => divisoes?.find((d) => d.nivel === Number(nivel))
  const divisao = acharDivisao(busca.get('div')) ?? acharDivisao(minha?.nivel) ?? acharDivisao(1) ?? divisoes?.[0]

  const grupoValido = (valor) => {
    const g = Number(valor)
    return Number.isInteger(g) && g >= 1 && g <= (divisao?.grupos ?? 0) ? g : null
  }
  const meuGrupo = divisao && minha?.nivel === divisao.nivel ? minha.grupo : null
  const grupo = grupoValido(busca.get('grupo')) ?? grupoValido(meuGrupo) ?? 1
  const copa = copas.find((c) => c.codigo === busca.get('copa')) ?? null

  function gravar(mudar) {
    setBusca(
      (atual) => {
        const novo = new URLSearchParams(atual)
        mudar(novo)
        return novo
      },
      { replace: true },
    )
  }

  return {
    divisao,
    nivel: divisao?.nivel ?? null,
    grupo,
    copa,
    escolherLiga: (nivel, g) =>
      gravar((p) => {
        p.delete('copa')
        p.set('div', nivel)
        p.set('grupo', g)
      }),
    escolherCopa: (codigo) => gravar((p) => p.set('copa', codigo)),
  }
}
