import { useSearchParams } from 'react-router-dom'

// Temporada escolhida (?temp=ID). Sem escolha ou com ID inválido, vale a ativa.
export function useTemporada(temporadas) {
  const [busca, setBusca] = useSearchParams()
  const ativa = temporadas?.find((t) => t.ativa)
  const temporada = temporadas?.find((t) => t.id === Number(busca.get('temp'))) ?? ativa ?? temporadas?.[0]

  function escolher(id) {
    setBusca(
      (atual) => {
        const novo = new URLSearchParams(atual)
        if (id === ativa?.id) novo.delete('temp')
        else novo.set('temp', id)
        // O clube pode ter estado em outra divisão: volta ao padrão da temporada escolhida
        novo.delete('div')
        novo.delete('grupo')
        return novo
      },
      { replace: true },
    )
  }

  return { temporada, escolher }
}
