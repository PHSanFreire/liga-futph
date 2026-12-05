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

const BLOCO = 1000 // limite de linhas por consulta no Supabase

// Carrega todas as linhas, em blocos até acabar. montarConsulta devolve uma consulta nova,
// já ordenada de forma única; chave identifica cada linha.
export async function buscarEmBlocos(montarConsulta, chave = (linha) => linha.id) {
  // Map por chave: se a lista mudar entre dois blocos, as linhas deslizam e uma pode repetir
  const porId = new Map()
  let inicio = 0
  for (;;) {
    const linhas = exigir(await montarConsulta().range(inicio, inicio + BLOCO - 1))
    // Só para num bloco vazio, para não depender do limite configurado no servidor
    if (linhas.length === 0) return [...porId.values()]
    for (const linha of linhas) porId.set(chave(linha), linha)
    inicio += linhas.length
  }
}

// Calendário de um grupo (divisão + grupo) numa temporada, incluindo o playoff dele
export function buscarCalendario(temporadaId, nivel, grupo) {
  return buscarEmBlocos(() =>
    supabase
      .from('partidas')
      .select('id, rodada, fase, mandante_id, visitante_id, gols_mandante, gols_visitante, vencedor_penaltis_id, status, agendada_para')
      .eq('temporada_id', temporadaId)
      .eq('nivel', nivel)
      .eq('grupo', grupo)
      .order('agendada_para')
      .order('id'),
  )
}

// As 5 últimas partidas disputadas por um clube, da mais recente para a mais antiga.
// Sempre com clube e limite: o histórico inteiro tem dezenas de milhares de linhas.
export async function buscarResultados(clubeId) {
  return exigir(
    await supabase
      .from('partidas')
      .select('id, mandante_id, visitante_id, gols_mandante, gols_visitante, status, wo_clube_id, agendada_para')
      .in('status', ['simulada', 'wo'])
      .or(`mandante_id.eq.${clubeId},visitante_id.eq.${clubeId}`)
      .order('agendada_para', { ascending: false, nullsFirst: false })
      .order('id', { ascending: false })
      .limit(5),
  )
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
