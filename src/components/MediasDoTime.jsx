const umaCasa = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const media = (valores) => (valores.length ? umaCasa.format(valores.reduce((s, n) => s + n, 0) / valores.length) : '—')
// Quem não tem idade cadastrada não entra na conta
const idades = (jogadores) => jogadores.filter((j) => j.idade != null).map((j) => Number(j.idade))

// Média de nota e de idade do time titular, dos reservas e do elenco inteiro, em cima do campo.
// titulares: [{ jogador, perda }], com a nota no lugar em que joga; reservas: jogadores que sobraram.
export default function MediasDoTime({ titulares, reservas }) {
  const emCampo = titulares.map((t) => t.jogador)
  const todos = [...emCampo, ...reservas]
  const notas = (jogadores) => jogadores.map((j) => Number(j.nota))
  const itens = [
    ['Titulares', titulares.map((t) => t.jogador.nota - (t.perda ?? 0)), emCampo, 'text-emerald-400'],
    ['Reservas', notas(reservas), reservas, 'text-slate-200'],
    ['Elenco', notas(todos), todos, 'text-slate-200'],
  ]
  return (
    <dl aria-label="Média de nota e de idade" className="mx-auto mb-2 grid w-full max-w-md grid-cols-3 divide-x divide-slate-800 rounded-lg border border-slate-800 bg-slate-900 py-1.5">
      {itens.map(([rotulo, valores, jogadores, cor]) => (
        <div key={rotulo} className="text-center">
          <dt className="text-[11px] text-slate-400">{rotulo}</dt>
          <dd className={`font-display text-lg leading-tight font-bold tabular-nums ${cor}`}>
            <span className="sr-only">Nota </span>
            {media(valores)}
          </dd>
          <dd className="text-xs text-slate-400 tabular-nums">{media(idades(jogadores))} anos</dd>
        </div>
      ))}
    </dl>
  )
}
