import { qtdRake } from '../lib/formato.js'

// No cupom, enquanto a pessoa digita: avisa que a odd passa do prêmio máximo e oferece o valor que basta para chegar nele.
// valor pode ser nulo (campo vazio ou errado). aoUsar(texto): troca o valor digitado
export default function TetoDoPremio({ valor, odd, regras, aoUsar }) {
  const teto = Number(regras.premio_max)
  if (!valor || valor * odd <= Math.max(teto, valor) + 0.001) return <p className="text-xs text-slate-500">Prêmio máximo por aposta: {qtdRake(teto)} rake.</p>
  const basta = Math.max(Math.ceil((teto / odd) * 100) / 100, Number(regras.min))
  return (
    <div role="alert" className="rounded-lg border border-amber-800 bg-amber-950/50 p-3 text-sm text-amber-300">
      <p>
        <b>O teto é {qtdRake(teto)} rake.</b> Pela odd daria {qtdRake(Math.round(valor * odd * 100) / 100)}, mas a casa só paga {qtdRake(teto)}.
      </p>
      {basta < valor && (
        <button type="button" onClick={() => aoUsar(String(basta).replace('.', ','))} className="mt-2 min-h-11 w-full rounded-lg border border-amber-300/60 px-3 font-semibold">
          Apostar só {qtdRake(basta)}: o prêmio é o mesmo
        </button>
      )}
    </div>
  )
}
