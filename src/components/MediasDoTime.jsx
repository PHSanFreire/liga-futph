const umaCasa = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const media = (notas) => (notas.length ? umaCasa.format(notas.reduce((s, n) => s + n, 0) / notas.length) : '—')

// Média do time titular, dos reservas e do elenco inteiro, em cima do campo.
// titulares: [{ jogador, perda }], com a nota no lugar em que joga; reservas: jogadores que sobraram.
export default function MediasDoTime({ titulares, reservas }) {
  const deReservas = reservas.map((j) => Number(j.nota))
  const itens = [
    ['Titulares', media(titulares.map((t) => t.jogador.nota - (t.perda ?? 0))), 'text-emerald-400'],
    ['Reservas', media(deReservas), 'text-slate-200'],
    ['Elenco', media([...titulares.map((t) => Number(t.jogador.nota)), ...deReservas]), 'text-slate-200'],
  ]
  return (
    <dl aria-label="Média das notas" className="mx-auto mb-2 grid w-full max-w-md grid-cols-3 divide-x divide-slate-800 rounded-lg border border-slate-800 bg-slate-900 py-1.5">
      {itens.map(([rotulo, valor, cor]) => (
        <div key={rotulo} className="text-center">
          <dt className="text-[11px] text-slate-400">{rotulo}</dt>
          <dd className={`font-display text-lg leading-tight font-bold tabular-nums ${cor}`}>{valor}</dd>
        </div>
      ))}
    </dl>
  )
}
