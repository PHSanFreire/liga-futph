const marcas = {
  promovido: ['▲', 'Promovido', 'text-emerald-400'],
  rebaixado: ['▼', 'Rebaixado', 'text-red-400'],
}

// ▲ ▼ a partir de temporada_clubes.resultado ('permaneceu' ou vazio não mostra nada)
export default function Resultado({ resultado }) {
  if (!marcas[resultado]) return null
  const [simbolo, rotulo, cor] = marcas[resultado]
  return (
    <span title={rotulo} className={`shrink-0 ${cor}`}>
      <span aria-hidden="true">{simbolo}</span>
      <span className="sr-only">{rotulo}</span>
    </span>
  )
}
