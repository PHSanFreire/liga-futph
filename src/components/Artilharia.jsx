import { Link } from 'react-router-dom'
import Abas from './Abas.jsx'
import { Vazio } from './Estado.jsx'

const subAbas = [
  ['gols', 'Artilheiros'],
  ['assistencias', 'Assistências'],
]

// Empatados no número principal dividem a posição (1, 1, 3)
function comPosicao(linhas, campo) {
  let posicao = 0
  return linhas.map((l, i) => {
    if (i === 0 || l[campo] !== linhas[i - 1][campo]) posicao = i + 1
    return { ...l, pos: posicao }
  })
}

export default function Artilharia({ listas, ordem, aoMudarOrdem, meuClubeId }) {
  const colunas = ordem === 'gols' ? [['G', 'gols'], ['A', 'assistencias']] : [['A', 'assistencias'], ['G', 'gols']]
  const linhas = comPosicao(listas[ordem], ordem)

  return (
    <>
      <Abas opcoes={subAbas} ativa={ordem} aoMudar={aoMudarOrdem} />
      {linhas.length === 0 ? (
        <Vazio>{ordem === 'gols' ? 'Ainda sem gols nesta competição.' : 'Ainda sem assistências nesta competição.'}</Vazio>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
          <table className="w-full table-fixed text-xs tabular-nums">
            <thead className="text-slate-500">
              <tr>
                <th className="w-8 py-2 text-center font-medium">#</th>
                <th className="px-1 py-2 text-left font-medium">Jogador</th>
                <th className="w-2/6 px-1 py-2 text-left font-medium">Clube</th>
                {colunas.map(([titulo]) => (
                  <th key={titulo} className="w-8 py-2 text-center font-medium">{titulo}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {linhas.map((l) => (
                <tr key={l.jogador_id} className={`border-t border-slate-800 ${l.clube_id === meuClubeId ? 'bg-sky-950/70 font-semibold' : ''}`}>
                  <td className="py-2 text-center text-slate-400">{l.pos}</td>
                  <td className="px-1 py-2">
                    <span className="block truncate">{l.jogador}</span>
                    <span className="block text-[10px] text-slate-500">{l.posicao}</span>
                  </td>
                  <td className="px-1 py-2">
                    <Link to={`/clubes/${l.clube_id}`} className="block truncate text-slate-300 underline decoration-slate-700 underline-offset-2">
                      {l.clube}
                    </Link>
                  </td>
                  {colunas.map(([titulo, campo], i) => (
                    <td key={titulo} className={`py-2 text-center ${i === 0 ? 'font-bold text-emerald-400' : 'text-slate-300'}`}>{l[campo]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-2 text-xs text-slate-500">Top 20. Conta só a fase de grupos.</p>
    </>
  )
}
