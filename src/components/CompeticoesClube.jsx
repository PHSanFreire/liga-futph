import { Link } from 'react-router-dom'
import { Carregando, Erro } from './Estado.jsx'
import SectionTitle from '../components/ui/SectionTitle.jsx'

const caixa = 'rounded-xl border border-slate-800 bg-slate-900'

// consulta: useConsulta com buscarCopasDoClube; liga: nome da liga do clube
export default function CompeticoesClube({ consulta, liga, destinoLiga }) {
  const { dados, erro, carregando, recarregar } = consulta

  let conteudo
  if (carregando) conteudo = <Carregando />
  else if (erro) conteudo = <Erro erro={erro} aoTentar={recarregar} />
  else
    conteudo = (
      <ul className={`${caixa} divide-y divide-slate-800`}>
        {liga && (
          <li>
            <Link to={destinoLiga} className="block p-3 text-sm font-medium active:bg-slate-800">{liga}</Link>
          </li>
        )}
        {dados.atuais.map((c) => (
          <li key={c.id}>
            <Link to={`/liga?aba=copas&copa=${c.codigo}${c.superliga_id ? `&liga=${c.superliga_id}` : ''}`} className="block p-3 active:bg-slate-800">
              <span className="block text-sm font-medium">{c.nome}</span>
              <span className="block text-xs text-emerald-400">{c.situacao}</span>
              {c.jogos > 0 && (
                <span className="block text-xs text-slate-500">
                  {c.jogos}J · {c.vitorias}V {c.empates}E {c.derrotas}D
                </span>
              )}
            </Link>
          </li>
        ))}
        {!liga && dados.atuais.length === 0 && <li className="p-3 text-sm text-slate-500">Nenhuma competição nesta temporada.</li>}
      </ul>
    )

  return (
    <>
      <SectionTitle>Competições</SectionTitle>
      {conteudo}
    </>
  )
}
