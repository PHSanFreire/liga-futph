import { exigir } from './dados.js'
import { supabase } from './supabase.js'

export const jogada = (p) => p.status === 'simulada' || p.status === 'wo'

const formatoJogo = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Bahia',
  weekday: 'short',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

function partesDoJogo(instante) {
  const p = Object.fromEntries(formatoJogo.formatToParts(new Date(instante)).map((x) => [x.type, x.value]))
  return { dia: `${p.weekday.replace('.', '')} ${p.day}/${p.month}`, hora: `${p.hour}:${p.minute}` }
}

// "sáb 15/08 · 18:00" no horário da Bahia
export function dataHoraJogo(instante) {
  if (!instante) return 'Data a definir'
  const { dia, hora } = partesDoJogo(instante)
  return `${dia} · ${hora}`
}

// Para uma lista já em ordem de data: [["sáb 15/08", partidas], ...]
export function agruparPorDia(partidas) {
  const dias = new Map()
  for (const p of partidas) {
    const dia = p.agendada_para ? partesDoJogo(p.agendada_para).dia : 'Data a definir'
    if (!dias.has(dia)) dias.set(dia, [])
    dias.get(dia).push(p)
  }
  return [...dias]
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

// Jogos de copa têm nivel nulo (por isso não entram na liga); grupo, neles, é o grupo da copa
export const colunasDoCartao =
  'id, rodada, fase, copa_id, etapa, perna, grupo, mandante_id, visitante_id, gols_mandante, gols_visitante, vencedor_penaltis_id, penaltis_vencedor, penaltis_perdedor, status, data_jogo, agendada_para, publico'

// "4 x 2 nos pênaltis"; jogo sem placar guardado: só "nos pênaltis"
export const textoPenaltis = (p) => (p?.penaltis_vencedor == null ? 'nos pênaltis' : `${p.penaltis_vencedor} x ${p.penaltis_perdedor} nos pênaltis`)

// Todos os jogos agendados de um clube a partir da data da liga (liga e copas: menos de 100)
export async function buscarProximos(clubeId, hoje) {
  return exigir(
    await supabase
      .from('partidas')
      .select(colunasDoCartao)
      .eq('status', 'agendada')
      .gte('data_jogo', hoje)
      .or(`mandante_id.eq.${clubeId},visitante_id.eq.${clubeId}`)
      .order('agendada_para')
      .order('id'),
  )
}

// Calendário de uma série (superliga + nível) numa temporada, incluindo o playoff dela
export function buscarCalendario(temporadaId, superligaId, nivel) {
  return buscarEmBlocos(() =>
    supabase
      .from('partidas')
      .select(colunasDoCartao)
      .eq('temporada_id', temporadaId)
      .eq('superliga_id', superligaId)
      .eq('nivel', nivel)
      .order('agendada_para')
      .order('id'),
  )
}

// Períodos sem jogos (Data FIFA, férias): [{ inicio, fim, nome, tipo: 'fifa' | 'ferias' }]
export async function buscarPausas(temporadaId) {
  if (!temporadaId) return []
  return exigir(await supabase.rpc('calendario_pausas_temporada', { p_temp: temporadaId }))
}

// As 5 últimas partidas disputadas por um clube, da mais recente para a mais antiga.
// Sempre com clube e limite: o histórico inteiro tem dezenas de milhares de linhas.
export async function buscarResultados(clubeId) {
  return exigir(
    await supabase
      .from('partidas')
      .select('id, mandante_id, visitante_id, gols_mandante, gols_visitante, status, wo_clube_id, agendada_para, copa_id, etapa, perna, rodada')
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
        quando: p.agendada_para,
        rotulo: p.rotulo,
        wo: p.status === 'wo',
      }
    })
}
