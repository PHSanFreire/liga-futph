import { comCache } from './cache.js'
import { exigir } from './dados.js'
import { supabase } from './supabase.js'

// As superligas do jogo: [{ id, nome }]
export function buscarSuperligas() {
  return comCache('superligas', async () => exigir(await supabase.from('superligas').select('id, nome').order('id')))
}

// Vagas continentais da Série A de cada superliga: Map superliga_id -> { champions, previa, continental }
export function buscarVagas() {
  return comCache('superliga_vagas', async () => new Map(exigir(await supabase.from('superliga_vagas').select('superliga_id, champions, previa, continental')).map((v) => [v.superliga_id, v])))
}

// "Liga Britânica" -> "Britânica"
export const nomeCurto = (superliga) => superliga?.nome.replace(/^Liga /, '') ?? ''

// "Liga Britânica" -> "BRI", para caber ao lado do nome do clube
export const siglaDa = (superliga) => nomeCurto(superliga).slice(0, 3).toUpperCase()

export const nomeDaSerie = (nivel) => (nivel ? `Série ${'ABC'[nivel - 1] ?? nivel}` : '')

// Competição de um jogo das notícias: "Série A" ganha a superliga ("Britânica · Série A"); copas já vêm com o nome completo
export const nomeDaCompeticao = (competicao, superliga) =>
  superliga && /^Série [ABC]$/.test(competicao ?? '') ? `${nomeCurto(superliga)} · ${competicao}` : competicao

// "Britânica · Série A" (o que faltar fica de fora)
export const textoSuperligaSerie = (superliga, nivel) => [nomeCurto(superliga), nomeDaSerie(nivel)].filter(Boolean).join(' · ')
