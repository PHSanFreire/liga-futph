import { useAuth } from '../contexts/auth.js'
import { useLeiloes } from '../contexts/leiloes.js'
import { useAgora } from '../hooks/useIntervalo.js'
import { Carregando, Erro } from './Estado.jsx'
import ResumoLeilao from './ResumoLeilao.jsx'
import SectionTitle from '../components/ui/SectionTitle.jsx'

export default function LeiloesAbertos() {
  const { usuario } = useAuth()
  const { leiloes, erro, carregando, recarregar } = useLeiloes()
  const agora = useAgora(1000)

  let conteudo
  if (carregando) conteudo = <Carregando />
  else if (erro) conteudo = <Erro erro={erro} aoTentar={recarregar} />
  else if (leiloes.length === 0) conteudo = <p className="text-sm text-slate-500">Nenhum leilão aberto agora.</p>
  else {
    conteudo = (
      <ul className="space-y-2">
        {leiloes.map((l) => (
          <li key={l.id} className="rounded-xl border border-amber-900 bg-slate-900 p-3">
            <p className="font-medium">🔨 {l.clubes?.nome ?? '—'}</p>
            <ResumoLeilao leilao={l} usuarioId={usuario.id} agora={agora} />
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div className="mb-5">
      <SectionTitle className="mb-2">Leilões abertos</SectionTitle>
      {conteudo}
    </div>
  )
}
