import { useState } from 'react'
import { moeda } from '../lib/formato.js'
import { lerValor } from '../lib/valores.js'

// O comprador aumenta a oferta. pedem: o que o vendedor pediu (o valor fica entre a oferta e isso);
// sem pedem, ainda não houve resposta e dá para subir livremente.
export default function FormMelhorarOferta({ valor, pedem, maquina, ultima, ocupado, aoEnviar, aoFechar }) {
  const oferta = Number(valor)
  const respondendo = pedem != null
  // Sem pedido do outro lado, a barra vai até 50% acima da oferta e dá para digitar mais
  const pedido = respondendo ? Number(pedem) : oferta * 1.5
  const no = (parte) => Math.round((oferta + (pedido - oferta) * parte) / 1000) * 1000
  const [texto, setTexto] = useState(() => String(no(respondendo ? 0.5 : 0.2)))
  const novo = lerValor(texto)
  const valido = novo != null && novo > oferta && (!respondendo || novo < pedido)
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (valido) aoEnviar(novo)
      }}
      className="mt-3 space-y-3 rounded-lg border border-emerald-400/50 bg-slate-950 p-3"
    >
      <div className="text-center">
        <p className="text-xs text-slate-400">Você oferece</p>
        <p className="font-display text-2xl font-bold text-emerald-400 tabular-nums">{novo == null ? '—' : moeda(novo)}</p>
        <p aria-live="polite" className={`text-xs ${valido ? 'text-slate-400' : 'text-amber-300'}`}>
          {novo == null ? 'Valor não reconhecido' : !respondendo
              ? valido ? `${Math.round((novo / oferta - 1) * 100)}% a mais que a oferta atual` : `Precisa ser maior que ${moeda(oferta)}`
              : valido ? `Faltam ${moeda(pedido - novo)} para o que eles pedem` : `Fique entre ${moeda(oferta)} e ${moeda(pedido)}`}
        </p>
      </div>
      <input
        type="range"
        min={oferta}
        max={pedido}
        step={Math.max(Math.round((pedido - oferta) / 100 / 1000) * 1000, 1)}
        value={Math.min(Math.max(novo ?? oferta, oferta), pedido)}
        onChange={(e) => setTexto(e.target.value)}
        aria-label="Valor da oferta"
        aria-valuetext={moeda(novo)}
        className="h-11 w-full accent-emerald-500"
      />
      <div className="grid grid-cols-3 gap-2">
        {(respondendo ? [['Um pouco mais', 0.25], ['Meio-termo', 0.5], ['Quase lá', 0.75]] : [['+5%', 0.1], ['+10%', 0.2], ['+20%', 0.4]]).map(([rotulo, parte]) => (
          <button key={parte} type="button" onClick={() => setTexto(String(no(parte)))} className="min-h-10 rounded-lg border border-slate-700 px-1 text-xs font-medium">
            {rotulo}
          </button>
        ))}
      </div>
      <label className="block text-sm text-slate-300">
        Ou digite o valor
        <input
          type="text"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Ex.: 62M"
          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400"
        />
      </label>
      <p className={`text-xs ${ultima ? 'text-amber-300' : 'text-slate-500'}`}>
        {!respondendo
          ? maquina
            ? 'Com 5% ou mais, o clube responde em até 2 dias da liga. Não gasta rodada.'
            : 'O dono do outro clube vê a oferta nova. Não gasta rodada.'
          : ultima
          ? 'Última rodada: depois desta oferta, eles só podem aceitar ou recusar.'
          : maquina
            ? 'O clube responde na hora: aceita, pede menos ou encerra.'
            : 'O dono do outro clube recebe a oferta e pode aceitar, recusar ou pedir de novo.'}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" disabled={ocupado} onClick={aoFechar} className="min-h-11 rounded-lg border border-slate-700 text-sm font-medium disabled:opacity-50">
          Voltar
        </button>
        <button type="submit" disabled={ocupado || !valido} className="min-h-11 rounded-lg bg-emerald-500 text-sm font-semibold text-slate-950 disabled:opacity-50">
          {ocupado ? 'Enviando…' : 'Enviar oferta'}
        </button>
      </div>
    </form>
  )
}
