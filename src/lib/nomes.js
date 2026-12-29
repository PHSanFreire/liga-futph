const SUFIXOS = ['jr', 'jr.', 'junior', 'júnior', 'filho', 'neto', 'sobrinho']

// Sobrenome para o marcador ("Vinícius Júnior" -> "Vinícius"; "Rodri" -> "Rodri")
export function nomeCurto(nome) {
  // Entre parênteses vem o nome de quem tem apelido repetido ("Vitão (Vitor Fernandes)"): no marcador fica o apelido
  const partes = String(nome ?? '').trim().replace(/ \(.+\)$| II$/, '').split(/\s+/).filter(Boolean)
  if (partes.length === 0) return '—'
  let i = partes.length - 1
  if (i > 0 && SUFIXOS.includes(partes[i].toLowerCase())) i -= 1
  return partes[i]
}
