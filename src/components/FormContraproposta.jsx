import { useState } from 'react'
import { moeda } from '../lib/formato.js'
import { RODADAS } from '../lib/negociacao.js'
import { lerValor } from '../lib/valores.js'

// Passo da barra conforme o tamanho da oferta: 39 milhões anda de 500 em 500 mil; 3 milhões, de 50 em 50 mil
const passoDe = (valor) => Math.max(10 ** (Math.floor(Math.log10(Math.max(valor, 1000))) - 1) / 2, 50)
const acimaDe = (valor, base) => Math.round((valor / base - 1) * 100)

// O vendedor pede mais pelo jogador: barra, botões de porcentagem ou valor digitado ("45M", "45.000.000").
// valor: oferta atual; mercado: valor de mercado, opcional; maquina: comprador é clube da máquina; tentativa: 1 a 5; teto: o último valor que eu já pedi.
export default function FormContraproposta({ valor, mercado, maquina, teto, tentativa, ocupado, aoEnviar, aoFechar }) {
  const oferta = Number(valor)
  const passo = passoDe(oferta)
  const arredondar = (v) => Math.round(v / passo) * passo
  const minimo = Math.floor(oferta / passo) * passo + passo
  const maximo = teto ? Number(teto) : Math.max(arredondar(Math.max(oferta, Number(mercado ?? 0)) * 1.8), minimo + passo)
  const limitar = (v) => Math.min(Math.max(v, minimo), teto ? Number(teto) : Infinity)
  const [texto, setTexto] = useState(() => String(limitar(arredondar(teto ? (oferta + Number(teto)) / 2 : oferta * 1.1))))
  const pedido = lerValor(texto)
  const valido = pedido != null && pedido > oferta && (!teto || pedido <= Number(teto))

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (valido) aoEnviar(pedido)
      }}
      className="mt-3 space-y-3 rounded-lg border border-emerald-400/50 bg-slate-950 p-3"
    >
      <div className="text-center">
        <p className="text-xs text-slate-400">Você pede</p>
        <p className="font-display text-2xl font-bold text-emerald-400 tabular-nums">{pedido == null ? '—' : moeda(pedido)}</p>
        <p aria-live="polite" className="text-xs text-slate-400">
          {pedido == null
            ? 'Valor não reconhecido'
            : !valido
              ? pedido > oferta
                ? `Você já tinha pedido ${moeda(teto)}: peça esse valor ou menos`
                : `Precisa ser maior que a oferta de ${moeda(oferta)}`
              : `${acimaDe(pedido, oferta)}% acima da oferta${mercado ? ` · ${Math.abs(acimaDe(pedido, mercado))}% ${acimaDe(pedido, mercado) < 0 ? 'abaixo' : 'acima'} do valor de mercado` : ''}`}
        </p>
      </div>
      <input
        type="range"
        min={minimo}
        max={maximo}
        step={passo}
        value={Math.min(Math.max(pedido ?? minimo, minimo), maximo)}
        onChange={(e) => setTexto(e.target.value)}
        aria-label="Valor pedido"
        aria-valuetext={moeda(pedido)}
        className="h-11 w-full accent-emerald-500"
      />
      <div className="grid grid-cols-4 gap-2">
        {[5, 10, 20, 30].map((p) => (
          <button key={p} type="button" onClick={() => setTexto(String(limitar(arredondar(oferta * (1 + p / 100)))))} className="min-h-10 rounded-lg border border-slate-700 text-sm font-medium">
            +{p}%
          </button>
        ))}
      </div>
      <label className="block text-sm text-slate-300">
        Ou digite o valor
        <input
          type="text"
          inputMode="text"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Ex.: 45M"
          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400"
        />
      </label>
      <p className="text-xs text-slate-500">
        {maquina
          ? `Rodada ${tentativa} de no máximo ${RODADAS}. O clube responde na hora e pode parar antes. Se aceitar, só falta o jogador querer ir; senão, pode melhorar a oferta ou manter. Quanto mais você exagera ou insiste, maior o risco de ele desistir, até na primeira.`
          : `Rodada ${tentativa} de ${RODADAS}${tentativa >= RODADAS ? ', a última' : ''}. O dono do clube comprador recebe o pedido e pode aceitar ou oferecer outro valor. A oferta atual continua valendo.`}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" disabled={ocupado} onClick={aoFechar} className="min-h-11 rounded-lg border border-slate-700 text-sm font-medium disabled:opacity-50">
          Voltar
        </button>
        <button type="submit" disabled={ocupado || !valido} className="min-h-11 rounded-lg bg-emerald-500 text-sm font-semibold text-slate-950 disabled:opacity-50">
          {ocupado ? 'Enviando…' : 'Enviar pedido'}
        </button>
      </div>
    </form>
  )
}
