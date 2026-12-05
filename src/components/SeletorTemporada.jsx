export default function SeletorTemporada({ temporadas, temporada, aoEscolher }) {
  return (
    <div className="mb-2 flex items-center gap-2">
      <select
        value={temporada.id}
        onChange={(e) => aoEscolher(Number(e.target.value))}
        aria-label="Temporada"
        className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-base"
      >
        {temporadas.map((t) => (
          <option key={t.id} value={t.id}>
            {t.nome}
            {t.ativa ? ' (atual)' : ''}
          </option>
        ))}
      </select>
      {temporada.fase === 'encerrada' && (
        <span className="shrink-0 rounded-full border border-amber-800 bg-amber-950/60 px-2.5 py-1 text-xs font-semibold text-amber-300">Encerrada</span>
      )}
    </div>
  )
}
