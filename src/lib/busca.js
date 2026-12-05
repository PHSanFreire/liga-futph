// Busca por nome feita no banco, ignorando acentos: "odegaard" encontra "Ødegaard".
// Gera uma expressão regular em que cada letra aceita as variações acentuadas dela.
const variantes = [
  'aàáâãäåăą',
  'cçćč',
  'dðđď',
  'eèéêëěęėē',
  'gğ',
  'iìíîïıİī',
  'lłľ',
  'nñńň',
  'oòóôõöøōő',
  'rřŕ',
  'sśšş',
  'tțťţ',
  'uùúûüūůű',
  'yýÿ',
  'zžźż',
]

const classes = new Map(variantes.flatMap((grupo) => [...grupo].map((letra) => [letra, `[${grupo}]`])))

export function padraoNome(texto) {
  const semAcento = texto.trim().normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
  return [...semAcento]
    .map((c) => classes.get(c) ?? c.replace(/[.*+?^${}()|[\]\\]/, '\\$&'))
    .join('')
}
