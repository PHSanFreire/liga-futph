import { ehContinental, ehPreChampions } from './copas.js'
import { nomeCurto, nomeDaSerie } from './superligas.js'

// Endereço de cada competição. Tudo mora em /liga; a temporada escolhida (?temp) vai junto.
const montar = (params, temp) => {
  const busca = new URLSearchParams(params)
  if (temp) busca.set('temp', temp)
  return `/liga?${busca}`
}

export const destinoDaLista = (temp) => montar({ aba: 'competicoes' }, temp)
export const destinoDaSerie = (superligaId, nivel, temp, aba = 'tabela') => montar({ aba, liga: superligaId, div: nivel }, temp)
export const destinoDaCopa = (copa, temp) =>
  montar({ aba: 'copas', copa: copa.codigo, ...(copa.superliga_id ? { liga: copa.superliga_id } : {}) }, temp)

export const continentaisDe = (copas) => copas.filter((c) => ehContinental(c.codigo) || ehPreChampions(c.codigo))
export const nacionalDe = (copas, superligaId) => copas.find((c) => c.codigo === 'nacional' && c.superliga_id === superligaId)

// "Britânica · Série A"
export const tituloDaSerie = (superliga, nivel) => `${nomeCurto(superliga)} · ${nomeDaSerie(nivel)}`

// As competições de uma superliga, para trocar sem voltar à lista: séries A/B/C + Copa Nacional.
// ativa: nível da série ou 'copa'; aba: a aba da série que está aberta (Jogos continua em Jogos)
export function irmasDaSuperliga({ superliga, divisoes, copas, ativa, temp, aba }) {
  const copa = nacionalDe(copas, superliga.id)
  return [
    ...divisoes.map((d) => ({ chave: d.nivel, rotulo: d.nome, para: destinoDaSerie(superliga.id, d.nivel, temp, aba), ativa: ativa === d.nivel })),
    ...(copa ? [{ chave: 'copa', rotulo: 'Copa', para: destinoDaCopa(copa, temp), ativa: ativa === 'copa' }] : []),
  ]
}

export const irmasContinentais = ({ copas, ativa, temp }) =>
  continentaisDe(copas).map((c) => ({
    chave: c.codigo,
    rotulo: { champions: 'Campeões', continental: 'Continental' }[c.codigo] ?? 'Prévia',
    para: destinoDaCopa(c, temp),
    ativa: ativa === c.codigo,
  }))
