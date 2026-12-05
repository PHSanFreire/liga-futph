import { Vazio } from '../../components/Estado.jsx'
import { useAcao } from '../../hooks/useAcao.js'
import { useAgora } from '../../hooks/useIntervalo.js'
import { moeda } from '../../lib/formato.js'
import { supabase } from '../../lib/supabase.js'
import { contagemRegressiva } from '../../lib/valores.js'
import { botao, Secao } from './comum.jsx'

const buscarLeiloes = () =>
  supabase
    .from('leiloes_clube')
    .select('id, valor_atual, expira_em, clubes(nome), perfis!lider_id(apelido)')
    .eq('status', 'aberto')
    .order('expira_em')

function Lista({ leiloes, recarregar, atualizando }) {
  const { ocupado, executar } = useAcao()
  const agora = useAgora(1000)

  function cancelar(l) {
    if (!window.confirm(`Cancelar o leilão do ${l.clubes?.nome}?`)) return
    executar('admin_cancelar_leilao', { p_leilao: l.id }, 'Leilão cancelado.', recarregar)
  }

  if (leiloes.length === 0) return <Vazio>Nenhum leilão aberto.</Vazio>

  return (
    <ul className="space-y-2">
      {leiloes.map((l) => (
        <li key={l.id} className="rounded-xl border border-slate-800 bg-slate-900 p-3">
          <p className="font-medium">{l.clubes?.nome ?? '—'}</p>
          <p className="text-sm text-slate-400">
            Líder: {l.perfis?.apelido ?? '—'} · {moeda(l.valor_atual)}
          </p>
          <p className="text-xs text-amber-300 tabular-nums">Termina em {contagemRegressiva(l.expira_em, agora)}</p>
          <button type="button" disabled={ocupado || atualizando} onClick={() => cancelar(l)} className={`${botao} mt-2 border-red-900 text-red-300`}>
            Cancelar
          </button>
        </li>
      ))}
    </ul>
  )
}

export default function Leiloes() {
  return (
    <Secao consulta={buscarLeiloes}>
      {(leiloes, recarregar, atualizando) => <Lista leiloes={leiloes} recarregar={recarregar} atualizando={atualizando} />}
    </Secao>
  )
}
