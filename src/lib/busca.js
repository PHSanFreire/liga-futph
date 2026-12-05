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

// Letras que o normalize não separa em letra + acento
const semDecomposicao = { ø: 'o', ł: 'l', đ: 'd', ð: 'd', ı: 'i' }

// Para comparar no próprio aparelho: sem acentos, minúsculas, sem espaços sobrando
export function normalizar(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[øłđðı]/g, (c) => semDecomposicao[c])
    .replace(/\s+/g, ' ')
    .trim()
}

export function padraoNome(texto) {
  const semAcento = texto.trim().normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
  return [...semAcento]
    .map((c) => classes.get(c) ?? c.replace(/[.*+?^${}()|[\]\\]/, '\\$&'))
    .join('')
}
