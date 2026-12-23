import { useCallback } from 'react'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { BandeiraJogador } from './Bandeira.jsx'
import { Carregando, Erro } from './Estado.jsx'
import FichaJogador from './FichaJogador.jsx'
import FolhaInferior from './FolhaInferior.jsx'

// Abre a mesma ficha de proposta do Mercado para um jogador em disputa.
// Busca o jogador no elenco (tem clube) ou nos agentes livres.
export default function FichaDaDisputa({ jogadorId, nome, porId, meuClube, mercadoAberto, parametros, emprestados, aoFechar, aoConcluir }) {
  const buscar = useCallback(async () => {
    const noElenco = await supabase.from('elenco_atual').select('*').eq('id', jogadorId).maybeSingle()
    if (noElenco.error) return { error: noElenco.error }
    if (noElenco.data) return { data: noElenco.data }
    const livre = await supabase.from('agentes_livres').select('*').eq('id', jogadorId).maybeSingle()
    return livre.error ? { error: livre.error } : { data: livre.data }
  }, [jogadorId])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar)

  if (carregando || erro || !dados) {
    return (
      <FolhaInferior titulo={nome ?? 'Jogador'} icone={<BandeiraJogador id={jogadorId} className="mr-2" />} aoFechar={aoFechar}>
        {carregando ? <Carregando /> : <Erro erro={erro ?? new Error('Jogador não encontrado')} aoTentar={recarregar} />}
      </FolhaInferior>
    )
  }

  return (
    <FichaJogador
      jogador={dados}
      clube={porId?.get(dados.clube_id)}
      meuClube={meuClube}
      mercadoAberto={mercadoAberto}
      parametros={parametros}
      emprestados={emprestados}
      aoFechar={aoFechar}
      aoConcluir={aoConcluir}
    />
  )
}
