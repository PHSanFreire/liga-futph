import { moeda } from '../lib/formato.js'

// "23h 41min" até o fim do leilão
function tempoAteFechar(expiraEm, agora) {
  const minutos = Math.ceil((new Date(expiraEm).getTime() - agora) / 60000)
  const horas = Math.floor(minutos / 60)
  return horas > 0 ? `${horas}h ${String(minutos % 60).padStart(2, '0')}min` : `${minutos}min`
}

// Uma linha por leilão em que o usuário deu lance
export default function FaixaLeiloes({ leiloes, usuarioId, agora, podeCobrir, aoCobrir }) {
  const liderando = leiloes.some((l) => l.lider_id === usuarioId)

  return leiloes.map((l) => {
    const lidero = l.lider_id === usuarioId
    const encerrando = new Date(l.expira_em).getTime() <= agora
    const nome = l.clubes?.nome ?? 'clube'

    return (
      <div
        key={l.id}
        className={`flex items-center gap-3 border-b px-4 py-2 text-xs font-medium ${
          lidero ? 'border-emerald-800 bg-emerald-950 text-emerald-200' : 'border-red-800 bg-red-950 text-red-200'
        }`}
      >
        <p className="min-w-0 flex-1">
          {lidero
            ? `Você lidera o leilão do ${nome}: ${moeda(l.valor_atual)}`
            : `Você foi superado no ${nome}: lance atual ${moeda(l.valor_atual)} por ${l.perfis?.apelido ?? '—'}`}
          {' — '}
          {encerrando ? 'encerrando' : `fecha em ${tempoAteFechar(l.expira_em, agora)}`}
          {!lidero && liderando && <span className="block">Para cobrir, você não pode estar liderando outro leilão.</span>}
        </p>
        {!lidero && podeCobrir && (
          <button
            type="button"
            disabled={encerrando || liderando}
            onClick={() => aoCobrir(l)}
            className="shrink-0 rounded-lg bg-red-200 px-3 py-1.5 font-semibold text-red-950 disabled:opacity-40"
          >
            Cobrir
          </button>
        )}
      </div>
    )
  })
}
