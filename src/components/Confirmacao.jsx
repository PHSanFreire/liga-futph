import { CircleHelp, TriangleAlert } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { registrarConfirmacao } from '../lib/confirmar.js'
import Card from './ui/Card.jsx'

// Janela única de confirmação do app (ver lib/confirmar.js). <dialog> modal: prende o foco,
// fica acima de tudo e fecha com Esc.
export default function Confirmacao() {
  const [pedido, setPedido] = useState(null)
  const janela = useRef(null)
  const botaoVoltar = useRef(null)
  const botaoOk = useRef(null)

  useEffect(
    () =>
      registrarConfirmacao((novo) =>
        setPedido((anterior) => {
          anterior?.responder(false)
          return novo
        }),
      ),
    [],
  )

  useEffect(() => {
    if (!pedido) return
    if (!janela.current.open) janela.current.showModal()
    ;(pedido.perigo ? botaoVoltar : botaoOk).current.focus()
  }, [pedido])

  if (!pedido) return null

  function responder(resposta) {
    pedido.responder(resposta)
    janela.current?.close()
    setPedido(null)
  }

  const Icone = pedido.perigo ? TriangleAlert : CircleHelp

  return (
    <dialog
      ref={janela}
      aria-labelledby="confirmacao-titulo"
      aria-describedby={pedido.detalhe ? 'confirmacao-detalhe' : undefined}
      onCancel={(e) => {
        e.preventDefault()
        responder(false)
      }}
      // Esc fecha só esta janela, não a folha que estiver aberta por baixo
      onKeyDown={(e) => e.stopPropagation()}
      // Toque fora do cartão = voltar
      onClick={(e) => e.target === e.currentTarget && responder(false)}
      className="confirmacao m-auto w-[calc(100%-2rem)] max-w-sm bg-transparent p-0 text-slate-100 backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      <Card className="p-5 text-center">
        <span
          className={`mx-auto flex size-12 items-center justify-center rounded-full border ${
            pedido.perigo ? 'border-red-800 bg-red-950 text-red-300' : 'border-emerald-400/40 bg-emerald-400/10 text-emerald-400'
          }`}
        >
          <Icone aria-hidden="true" className="size-6" />
        </span>
        <h2 id="confirmacao-titulo" className="mt-3 text-xl leading-snug font-bold break-words">
          {pedido.titulo}
        </h2>
        {pedido.detalhe && (
          <p id="confirmacao-detalhe" className="mt-2 max-h-[40dvh] overflow-y-auto text-sm break-words whitespace-pre-line text-slate-400">
            {pedido.detalhe}
          </p>
        )}
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button
            ref={botaoVoltar}
            type="button"
            onClick={() => responder(false)}
            className="font-display min-h-12 rounded-lg border border-slate-700 text-base font-bold tracking-wide text-slate-300 uppercase"
          >
            Voltar
          </button>
          <button
            ref={botaoOk}
            type="button"
            onClick={() => responder(true)}
            className={`font-display min-h-12 rounded-lg px-2 text-base font-bold tracking-wide uppercase ${
              pedido.perigo ? 'bg-red-600 text-white' : 'bg-emerald-400 text-slate-950 shadow-glow'
            }`}
          >
            {pedido.ok}
          </button>
        </div>
      </Card>
    </dialog>
  )
}
