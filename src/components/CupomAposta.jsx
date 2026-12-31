import { X } from 'lucide-react'
import { useState } from 'react'
import { useAcao } from '../hooks/useAcao.js'
import { numeroOdd, textoPalpite } from '../lib/apostas.js'
import { qtdRake } from '../lib/formato.js'
import { avisoDaAposta, EVENTO_CARTEIRA, lerRake } from '../lib/rake.js'
import FolhaInferior from './FolhaInferior.jsx'
import TetoDoPremio from './TetoDoPremio.jsx'

// Barra fixa com o que foi escolhido em qualquer tela; toque abre o cupom para dizer quanto apostar.
// escolhas: [{ jogo, palpite, odd }]. regras: resposta de minhas_apostas (saldo e limites). O banco confere tudo no envio.
export default function CupomAposta({ escolhas, regras, nomes, aoTirar, aoLimpar, aoApostar, aoAbrir }) {
  const [aberto, setAberto] = useState(false)
  const [texto, setTexto] = useState('1')
  // aoAbrir: confere as odds de novo antes de confirmar
  function abrir() {
    aoAbrir?.()
    setAberto(true)
  }
  const { ocupado, executar } = useAcao()
  if (escolhas.length === 0) return null

  const odd = Math.round(escolhas.reduce((t, e) => t * e.odd, 1) * 100) / 100
  const valor = lerRake(texto)
  const premio = valor ? Math.min(valor * odd, Math.max(Number(regras.premio_max), valor)) : 0
  const jogos = escolhas.length === 1 ? '1 jogo' : `${escolhas.length} jogos`
  const aviso = avisoDaAposta(regras, valor)

  function enviar(e) {
    e.preventDefault()
    if (aviso) return
    executar(
      'apostar',
      { p_jogos: escolhas.map((x) => ({ partida_id: x.jogo.id, palpite: x.palpite, odd: x.odd })), p_valor: valor },
      (r) => `Aposta feita! Se acertar, você recebe ${qtdRake(r.premio)} rake.`,
      () => {
        window.dispatchEvent(new Event(EVENTO_CARTEIRA))
        setAberto(false)
        aoApostar()
      },
    )
  }

  return (
    <>
      <div className="fixed inset-x-0 bottom-[env(safe-area-inset-bottom)] z-20 px-3 pb-2 lg:bottom-3">
        <div className="mx-auto flex max-w-2xl items-center gap-1 rounded-xl bg-emerald-500 pl-4 text-slate-950 shadow-glow">
          <button type="button" onClick={abrir} className="flex min-h-12 min-w-0 flex-1 items-center justify-between gap-3 text-sm font-semibold">
            <span>{jogos} · odd {numeroOdd(odd)}</span>
            <span className="font-bold">Apostar</span>
          </button>
          <button type="button" onClick={aoLimpar} aria-label="Limpar escolhas" className="flex size-12 shrink-0 items-center justify-center">
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>
      </div>

      {aberto && (
        <FolhaInferior titulo={escolhas.length === 1 ? 'Sua aposta' : `Múltipla de ${jogos}`} aoFechar={() => setAberto(false)}>
          <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
            {escolhas.map((e) => (
              <li key={e.jogo.id} className="flex items-center gap-2 py-1 pl-3">
                <div className="min-w-0 flex-1 py-1.5">
                  <p className="text-sm font-semibold">{textoPalpite(e.jogo, e.palpite, nomes)}</p>
                  <p className="truncate text-xs text-slate-400">{nomes.get(e.jogo.mandante_id)?.nome} x {nomes.get(e.jogo.visitante_id)?.nome}</p>
                </div>
                <b className="text-sm tabular-nums">{numeroOdd(e.odd)}</b>
                <button type="button" onClick={() => aoTirar(e.jogo.id)} aria-label="Tirar este jogo" className="flex size-11 shrink-0 items-center justify-center text-slate-400">
                  <X aria-hidden="true" className="size-4" />
                </button>
              </li>
            ))}
          </ul>
          {escolhas.length > 1 && <p className="text-sm text-slate-400">Múltipla: precisa acertar todos os jogos.</p>}
          <form onSubmit={enviar} className="space-y-3">
            <label className="block text-sm font-medium">
              Quanto apostar, em rake (você tem {qtdRake(regras.saldo)})
              <input type="text" inputMode="decimal" value={texto} onChange={(e) => setTexto(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400" />
            </label>
            <p aria-live="polite" className="text-sm">
              {aviso ? <span className="text-amber-300">{aviso}</span> : <>Se acertar, recebe <b className="text-success-400">{qtdRake(Math.round(premio * 100) / 100)} rake</b></>}
            </p>
            <TetoDoPremio valor={valor} odd={odd} regras={regras} aoUsar={setTexto} />
            <button type="submit" disabled={ocupado || Boolean(aviso)} className="min-h-12 w-full rounded-lg bg-emerald-500 font-semibold text-slate-950 disabled:opacity-40">
              {ocupado ? 'Aguarde…' : 'Confirmar aposta'}
            </button>
            <p className="text-xs text-slate-500">Vale o placar do jogo, sem pênaltis. Não dá para cancelar. Rake é fictício.</p>
          </form>
        </FolhaInferior>
      )}
    </>
  )
}
