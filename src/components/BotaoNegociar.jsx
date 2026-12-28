import { Handshake } from 'lucide-react'
import { useNegociar } from '../hooks/useNegociar.jsx'

// "Negociar" na ficha de um jogador que não é meu. clubeId: clube dele; nulo = agente livre; indefinido = ainda não se sabe.
// Quem está na categoria de base não se negocia: não use lá
export default function BotaoNegociar({ jogadorId, nome, clubeId, className = '' }) {
  const { pode, abrir, folha } = useNegociar()
  if (!pode(clubeId)) return null
  return (
    <>
      <button type="button" onClick={() => abrir({ id: jogadorId, nome })} className={`flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 text-sm font-semibold text-slate-950 ${className}`}>
        <Handshake aria-hidden="true" className="size-4" />
        Negociar
      </button>
      {folha}
    </>
  )
}
