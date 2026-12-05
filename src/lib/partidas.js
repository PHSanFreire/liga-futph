import { exigir } from './dados.js'
import { supabase } from './supabase.js'

export const jogada = (p) => p.status === 'simulada' || p.status === 'wo'

const formatoHorario = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Bahia',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

// "05/12 14:00" no horário da Bahia
export function horarioBahia(instante) {
  return instante ? formatoHorario.format(new Date(instante)).replace(',', '') : 'A definir'
}

// Partidas já disputadas, da mais recente para a mais antiga
export async function buscarResultados(clubeId) {
  let consulta = supabase
    .from('partidas')
    .select('id, mandante_id, visitante_id, gols_mandante, gols_visitante, status, wo_clube_id, agendada_para')
    .in('status', ['simulada', 'wo'])
    .order('agendada_para', { ascending: false, nullsFirst: false })
    .order('id', { ascending: false })
  if (clubeId) consulta = consulta.or(`mandante_id.eq.${clubeId},visitante_id.eq.${clubeId}`).limit(5)
  return exigir(await consulta)
}

// Os 5 últimos resultados vistos pelo clube (gols dele primeiro)
export function ultimosResultados(partidas, clubeId) {
  return partidas
    .filter((p) => p.mandante_id === clubeId || p.visitante_id === clubeId)
    .slice(0, 5)
    .map((p) => {
      const emCasa = p.mandante_id === clubeId
      const pro = emCasa ? p.gols_mandante : p.gols_visitante
      const contra = emCasa ? p.gols_visitante : p.gols_mandante
      return {
        id: p.id,
        letra: pro > contra ? 'V' : pro < contra ? 'D' : 'E',
        placar: `${pro ?? '–'}x${contra ?? '–'}`,
        adversarioId: emCasa ? p.visitante_id : p.mandante_id,
        wo: p.status === 'wo',
      }
    })
}
