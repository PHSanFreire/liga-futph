import { useMemo } from 'react'
import { buscarNomesLigas, mapaDeLigas } from '../lib/nomes.js'
import { useConsulta } from '../lib/useConsulta.js'

const buscar = async () => ({ data: await buscarNomesLigas() })

// ligas: lista em ordem; nomeLiga(nivel, grupo): texto ('' enquanto não carregou)
export function useNomesLigas() {
  const { dados } = useConsulta(buscar)
  return useMemo(() => ({ ligas: dados ?? [], nomeLiga: mapaDeLigas(dados ?? []) }), [dados])
}
