import { BandeiraJogador } from './Bandeira.jsx'
import { Carregando, Erro } from './Estado.jsx'
import SectionTitle from '../components/ui/SectionTitle.jsx'
import PosBadge from './PosBadge.jsx'

// consulta: resultado do useConsulta com a artilharia do clube (a mesma usada no elenco)
export default function ArtilheirosClube({ consulta }) {
  const { dados, erro, carregando, recarregar } = consulta
  const top = (dados ?? []).filter((l) => l.gols > 0).slice(0, 5)

  let conteudo
  if (carregando) conteudo = <Carregando />
  else if (erro) conteudo = <Erro erro={erro} aoTentar={recarregar} />
  else if (top.length === 0) conteudo = <p className="rounded-xl border border-slate-800 bg-slate-900 p-3 text-sm text-slate-500">Ainda sem gols nesta temporada.</p>
  else
    conteudo = (
      <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
        {top.map((l) => (
          <li key={l.jogador_id} className="flex items-center gap-3 p-3 text-sm">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">
                <BandeiraJogador id={l.jogador_id} className="mr-1.5" />
                {l.jogador}
              </span>
              <PosBadge pos={l.posicao} />
            </span>
            <span className="shrink-0 tabular-nums">
              <span className="font-bold text-emerald-400">{l.gols} G</span>
              <span className="text-slate-400"> · {l.assistencias} A</span>
            </span>
          </li>
        ))}
      </ul>
    )

  return (
    <>
      <SectionTitle>Artilheiros do clube na temporada</SectionTitle>
      {conteudo}
      <p className="mt-1 text-xs text-slate-500">Conta só a fase de grupos.</p>
    </>
  )
}
