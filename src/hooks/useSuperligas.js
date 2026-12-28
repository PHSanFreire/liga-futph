import { useMemo } from 'react'
import { buscarSuperligas, textoSuperligaSerie } from '../lib/superligas.js'
import { chaves } from '../lib/telas.js'
import { useConsulta } from '../lib/useConsulta.js'

const buscar = async () => ({ data: await buscarSuperligas() })

// superligas: lista em ordem; textoDoClube({ superliga_id, nivel }): "Britânica · Série A"
// (listas vazias e texto parcial enquanto não carregou)
export function useSuperligas() {
  const { dados } = useConsulta(buscar, { guardar: chaves.superligas })
  return useMemo(() => {
    const superligas = dados ?? []
    const porId = new Map(superligas.map((s) => [s.id, s]))
    return { superligas, porId, textoDoClube: (c) => textoSuperligaSerie(porId.get(c?.superliga_id), c?.nivel) }
  }, [dados])
}
