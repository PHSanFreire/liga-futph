import { useIntervalo } from '../hooks/useIntervalo.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { LeiloesContext } from './leiloes.js'

const buscarLeiloesAbertos = () =>
  supabase
    .from('leiloes_clube')
    .select('id, clube_id, lider_id, valor_atual, expira_em, clubes(nome), perfis!lider_id(apelido), lances_clube(perfil_id)')
    .eq('status', 'aberto')
    .order('expira_em')

// Uma única consulta a cada 15s, usada pela faixa, por "Escolher clube" e pelas notícias
export function LeiloesProvider({ children }) {
  const { dados, erro, carregando, atualizando, recarregar } = useConsulta(buscarLeiloesAbertos)
  useIntervalo(recarregar, 15000)

  const valor = { leiloes: dados ?? [], erro, carregando, atualizando, recarregar }
  return <LeiloesContext.Provider value={valor}>{children}</LeiloesContext.Provider>
}
