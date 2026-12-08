import { useEffect, useMemo, useState } from 'react'
import { buscarEmBlocos } from '../lib/partidas.js'
import { supabase } from '../lib/supabase.js'
import { OrigensContext } from './origens.js'

const VAZIO = { clubes: new Map(), jogadores: new Map() }

// Carrega uma vez, depois do login, de onde vem cada clube e cada jogador (bandeiras).
// Fica em memória enquanto o app estiver aberto; o cruzamento com as listas é feito pelo id.
export function OrigensProvider({ children }) {
  const [origens, setOrigens] = useState(VAZIO)

  useEffect(() => {
    let ativo = true
    async function carregar() {
      try {
        // As RPCs passam do limite de linhas por resposta (os jogadores são milhares): lê em blocos
        const [clubes, jogadores] = await Promise.all([
          buscarEmBlocos(() => supabase.rpc('mapa_origem_clubes').order('clube_id'), (l) => l.clube_id),
          buscarEmBlocos(() => supabase.rpc('mapa_nacionalidades').order('jogador_id'), (l) => l.jogador_id),
        ])
        if (!ativo) return
        setOrigens({
          clubes: new Map(clubes.map((l) => [l.clube_id, l])),
          jogadores: new Map(jogadores.map((l) => [l.jogador_id, l])),
        })
      } catch {
        // Sem o mapa, as bandeiras só não aparecem
      }
    }
    carregar()
    return () => {
      ativo = false
    }
  }, [])

  const valor = useMemo(() => origens, [origens])
  return <OrigensContext.Provider value={valor}>{children}</OrigensContext.Provider>
}
