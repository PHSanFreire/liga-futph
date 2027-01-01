import { useState } from 'react'
import { moeda } from '../lib/formato.js'
import { RODADAS } from '../lib/negociacao.js'
import { lerValor } from '../lib/valores.js'

const PORCENTAGENS = [0, 30, 50, 70, 100]

// Contraproposta de empréstimo: taxa e parte do salário. O que decide é a soma dos dois no período.
// item: a proposta, com `salario` (mensal do jogador); pegando: o jogador viria para mim (quero pagar menos).
// subindo: aumento o meu próprio pedido, ainda sem resposta.
// limite: { taxa, pct } que o dono pede; aí respondo com algo entre a minha oferta e isso.
export default function FormContraEmprestimo({ item, pegando, limite, subindo, maquina, tentativa, ocupado, aoEnviar, aoFechar }) {
  const atualTaxa = Number(item.taxa)
  const atualPct = Number(item.pct_salario_destino)
  const [texto, setTexto] = useState(() => String(Math.round((limite ? (atualTaxa + limite.taxa) / 2 : atualTaxa * (pegando ? 0.9 : 1.1)) / 1000) * 1000))
  const [pct, setPct] = useState(limite?.pct ?? atualPct)
  const taxa = lerValor(texto)
  const total = (t, p) => t + (p / 100) * Number(item.salario ?? 0) * (item.dias / 30)
  const atual = total(atualTaxa, atualPct)
  const novo = taxa == null ? null : total(taxa, pct)
  const pedem = limite ? total(limite.taxa, limite.pct) : null
  const valido = novo != null && taxa >= 0 && (limite ? novo > atual && novo < pedem : pegando ? novo < atual : novo > atual)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (valido) aoEnviar(taxa, pct)
      }}
      className="mt-3 space-y-3 rounded-lg border border-emerald-400/50 bg-slate-950 p-3"
    >
      <label className="block text-sm text-slate-300">
        Taxa
        <input
          type="text"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Ex.: 800 mil"
          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400"
        />
        <span className="text-xs text-slate-500">{taxa == null ? 'Valor não reconhecido' : moeda(taxa)} · oferta atual: {moeda(atualTaxa)}</span>
      </label>
      <div>
        <p className="text-sm text-slate-300">{pegando || limite || subindo ? 'Parte do salário que você paga' : 'Parte do salário que eles pagam'}</p>
        <div className="mt-1 grid grid-cols-5 gap-1.5">
          {[...new Set([...PORCENTAGENS, atualPct, limite?.pct ?? atualPct])].sort((a, b) => a - b).slice(0, 7).map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={p === pct}
              onClick={() => setPct(p)}
              className={`min-h-10 rounded-lg border text-sm font-medium ${p === pct ? 'border-emerald-400 bg-emerald-950 text-emerald-400' : 'border-slate-700'}`}
            >
              {p}%
            </button>
          ))}
        </div>
      </div>
      <p aria-live="polite" className="text-sm">
        {pegando || limite || subindo ? 'Você gastaria' : 'Você ganharia'} <b className="tabular-nums">{novo == null ? '—' : moeda(Math.round(novo))}</b> somando tudo
        <span className={`block text-xs ${valido || novo == null ? 'text-slate-500' : 'text-red-400'}`}>
          {limite ? (
            <>{valido || novo == null ? 'Entre' : 'Fique entre'} a sua oferta, {moeda(Math.round(atual))}, e o que eles pedem, {moeda(Math.round(pedem))}</>
          ) : (
            <>{valido || novo == null ? 'Na' : pegando ? 'Precisa ser menos do que na' : 'Precisa ser mais do que na'} oferta atual: {moeda(Math.round(atual))}</>
          )}
        </span>
      </p>
      <p className="text-xs text-slate-500">
        {subindo
          ? 'O outro clube vê a oferta nova. Não gasta rodada.'
          : maquina
          ? `Rodada ${tentativa} de no máximo ${RODADAS}. O clube responde na hora: aceita, muda o valor ou encerra. Quanto mais você exagera ou insiste, maior o risco de ele desistir, até na primeira.`
          : `Rodada ${tentativa} de ${RODADAS}${tentativa >= RODADAS ? ', a última' : ''}. O dono do outro clube vai receber e responder. A oferta atual continua valendo.`}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" disabled={ocupado} onClick={aoFechar} className="min-h-11 rounded-lg border border-slate-700 text-sm font-medium disabled:opacity-50">
          Voltar
        </button>
        <button type="submit" disabled={ocupado || !valido} className="min-h-11 rounded-lg bg-emerald-500 text-sm font-semibold text-slate-950 disabled:opacity-50">
          {ocupado ? 'Enviando…' : 'Enviar'}
        </button>
      </div>
    </form>
  )
}
