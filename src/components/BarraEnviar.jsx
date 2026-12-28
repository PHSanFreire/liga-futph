import { moeda } from '../lib/formato.js'

// Botão de enviar preso embaixo da janela enquanto o formulário está na tela, para ninguém ter de rolar até o fim.
// Coloque como último item do <form>. aviso: por que o botão está apagado (troca o lugar do total)
export default function BarraEnviar({ rotulo, total, aviso, desligado, children }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 flex items-center gap-3 border-t border-slate-800 bg-slate-950 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
      <p className="min-w-0 shrink text-xs text-slate-400">
        {aviso ? (
          <span className="font-semibold text-red-400">{aviso}</span>
        ) : (
          <>
            {rotulo}
            <b className="block text-sm whitespace-nowrap text-slate-100">{moeda(total)}</b>
          </>
        )}
      </p>
      <button
        type="submit"
        disabled={desligado}
        className="min-h-12 flex-1 rounded-lg bg-emerald-500 px-3 py-3 font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {children}
      </button>
    </div>
  )
}
