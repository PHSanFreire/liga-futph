import { useCallback, useState } from 'react'
import FolhaInferior from '../../components/FolhaInferior.jsx'
import Stat from '../../components/ui/Stat.jsx'
import { useLiga } from '../../contexts/liga.js'
import { useRpc } from '../../hooks/useRpc.js'
import { dataCurta } from '../../lib/formato.js'
import { botao, campo } from './comum.jsx'

// O banco só aceita exatamente este texto em p_confirmar
const PALAVRA = 'REINICIAR'

const botaoPerigo = 'w-full rounded-lg bg-red-600 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40'

// resultado: { ok, jogos_disputados, jogadores, temporada, relogio, congelado }
function Resumo({ resultado, aoFechar }) {
  return (
    <>
      <p role="status" className="rounded-xl border border-success-500/40 bg-success-500/10 p-3 text-sm font-medium text-success-400">
        Temporada reiniciada.
      </p>
      <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-800 bg-slate-900 p-3">
        <Stat rotulo="Data da liga" valor={dataCurta(resultado.relogio)} destaque />
        <Stat rotulo="Relógio" valor={resultado.congelado ? 'Congelado' : 'Rodando'} />
        <Stat rotulo="Temporada (id)" valor={resultado.temporada ?? '—'} />
        <Stat rotulo="Jogos disputados" valor={resultado.jogos_disputados ?? '—'} />
        <Stat rotulo="Jogadores" valor={resultado.jogadores?.toLocaleString('pt-BR') ?? '—'} />
      </div>
      <button type="button" onClick={aoFechar} className={`${botao} w-full py-3 text-sm`}>
        Concluir
      </button>
    </>
  )
}

function Confirmacao({ aoFechar }) {
  const { recarregarTudo } = useLiga()
  const { ocupado, erro, chamar } = useRpc()
  const [texto, setTexto] = useState('')
  const [resultado, setResultado] = useState(null)
  const liberado = texto === PALAVRA && !ocupado

  // Com a chamada em andamento a folha não fecha: o resultado se perderia
  const fechar = useCallback(() => {
    if (!ocupado) aoFechar()
  }, [ocupado, aoFechar])

  async function confirmar(e) {
    e.preventDefault()
    if (!liberado) return
    const resposta = await chamar('admin_reiniciar_temporada', { p_confirmar: texto })
    if (!resposta) return // o erro aparece no formulário
    setResultado(resposta.data)
    await recarregarTudo()
  }

  return (
    <FolhaInferior titulo="Reiniciar temporada" aoFechar={fechar}>
      {resultado ? (
        <Resumo resultado={resultado} aoFechar={aoFechar} />
      ) : (
        <form onSubmit={confirmar} className="space-y-4">
          <p className="rounded-xl border border-red-800 bg-red-950/50 p-3 text-sm text-red-200">
            Isso apaga o progresso da temporada (jogos, contratos, saldos, ratings) e volta ao estado de 01/01/2027, com o relógio
            congelado. Contas, donos de clubes e carteiras não são afetados.
          </p>
          <label className="block text-sm font-medium">
            Digite {PALAVRA} para confirmar
            <input
              type="text"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              disabled={ocupado}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              className={campo}
            />
          </label>
          {erro && (
            <p role="alert" className="rounded-xl border border-red-900 bg-red-950/50 p-3 text-sm break-words text-red-300">
              {erro}
            </p>
          )}
          <button type="submit" disabled={!liberado} className={botaoPerigo}>
            {ocupado ? 'Reiniciando…' : 'Reiniciar temporada'}
          </button>
          {ocupado && (
            <p role="status" className="text-center text-xs text-slate-400">
              Aguarde, não feche o app.
            </p>
          )}
        </form>
      )}
      {/* No celular a barra inferior fica por cima da folha: este espaço libera o botão */}
      <div aria-hidden="true" className="h-14 lg:hidden" />
    </FolhaInferior>
  )
}

// Botão perigoso do Admin > Tempo. A tela Admin já só abre para administradores,
// e o banco recusa quem não for.
export default function ReiniciarTemporada() {
  const [aberto, setAberto] = useState(false)
  const fechar = useCallback(() => setAberto(false), [])

  return (
    <div className="rounded-xl border border-red-900 bg-slate-900 p-3">
      <p className="mb-3 text-sm text-slate-400">Volta a liga ao começo da temporada. Não dá para desfazer.</p>
      <button type="button" onClick={() => setAberto(true)} className={botaoPerigo}>
        Reiniciar temporada
      </button>
      {aberto && <Confirmacao aoFechar={fechar} />}
    </div>
  )
}
