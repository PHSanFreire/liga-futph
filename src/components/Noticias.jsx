import { useAgora, useIntervalo } from '../hooks/useIntervalo.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { tempoRelativo } from '../lib/valores.js'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import LeiloesAbertos from './LeiloesAbertos.jsx'
import SectionTitle from '../components/ui/SectionTitle.jsx'

const icones = {
  proposta: '📝',
  lance: '🔨',
  compra_clube: '🏟️',
  leilao_cancelado: '🚫',
  clube_atribuido: '🤝',
  clube_liberado: '🔓',
}

const buscarNoticias = () =>
  supabase
    .from('noticias')
    .select('id, tipo, texto, criado_em')
    .order('criado_em', { ascending: false })
    .order('id', { ascending: false })
    .limit(50)

function Feed() {
  const { dados, erro, carregando, recarregar } = useConsulta(buscarNoticias)
  const agora = useAgora(30000)
  useIntervalo(recarregar, 30000)

  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />
  if (dados.length === 0) return <Vazio>Nenhuma notícia por enquanto.</Vazio>

  return (
    <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
      {dados.map((n) => (
        <li key={n.id} className="flex gap-3 p-3">
          <span aria-hidden="true" className="text-xl">{icones[n.tipo] ?? '📰'}</span>
          <div className="min-w-0">
            <p className="text-sm break-words">{n.texto}</p>
            <p className="text-xs text-slate-500">{tempoRelativo(n.criado_em, agora)}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}

export default function Noticias() {
  return (
    <>
      <LeiloesAbertos />
      <SectionTitle className="mb-2">Últimas notícias</SectionTitle>
      <Feed />
    </>
  )
}
