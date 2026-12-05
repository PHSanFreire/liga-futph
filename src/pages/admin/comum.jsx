import { Carregando, Erro } from '../../components/Estado.jsx'
import { useConsulta } from '../../lib/useConsulta.js'

export const botao = 'rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium disabled:opacity-40'
export const botaoPrincipal = 'w-full rounded-lg bg-emerald-500 py-3 font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40'
export const campo = 'mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400'

// Cada seção carrega os próprios dados: se uma falhar, as outras continuam funcionando
export function Secao({ consulta, children }) {
  const { dados, erro, carregando, atualizando, recarregar } = useConsulta(consulta)
  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />
  return children(dados, recarregar, atualizando)
}
