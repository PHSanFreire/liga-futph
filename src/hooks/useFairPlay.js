import { buscarFairPlay, situacaoFairPlay } from '../lib/fairPlay.js'
import { useConsulta } from '../lib/useConsulta.js'

// Para os formulários de contratação. impede: clube proibido de contratar agora, ou já multado e, com a janela fechada,
// o reforço (proposta a outro clube) só chegaria com ele proibido. Quem barra de verdade é o banco (trg_fair_play)
export function useFairPlay(aMais, proposta = false) {
  const { dados: fp } = useConsulta(buscarFairPlay, { manter: true })
  const impede = Boolean(fp?.impedido_ate) || Boolean(proposta && fp?.risco_chegada && situacaoFairPlay(fp, aMais)?.nivel === 'passou')
  return { fp, impede }
}
