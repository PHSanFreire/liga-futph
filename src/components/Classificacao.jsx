import { useCallback } from 'react'
import { BandeiraClube } from './Bandeira.jsx'
import { Link } from 'react-router-dom'
import { Vazio } from './Estado.jsx'
import Resultado from './Resultado.jsx'
import { montarTabela, zonaDa } from '../lib/divisoes.js'
import { buscarVagas } from '../lib/superligas.js'
import { useConsulta } from '../lib/useConsulta.js'

// Os pontos vêm logo depois do clube. true: só cabe em tela mais larga (some no celular em pé)
const colunas = [
  ['J', 'jogos'],
  ['V', 'vitorias'],
  ['E', 'empates'],
  ['D', 'derrotas'],
  ['SG', 'saldo_gols'],
  ['GP', 'gols_pro', true],
  ['GC', 'gols_contra', true],
]

const zonas = {
  champions: { cor: 'bg-blue-600', fundo: 'bg-blue-500/10', rotulo: 'Liga dos Campeões' },
  previa: { cor: 'bg-cyan-400', fundo: 'bg-cyan-400/10', rotulo: 'Pré-Champions' },
  continental: { cor: 'bg-orange-500', fundo: 'bg-orange-500/10', rotulo: 'Liga Continental' },
  sobe: { cor: 'bg-success-500', fundo: 'bg-success-500/10', rotulo: 'Sobe direto' },
  playoff: { cor: 'bg-amber-500', fundo: 'bg-amber-500/10', rotulo: 'Playoff de acesso (ida e volta)' },
  cai: { cor: 'bg-red-500', fundo: 'bg-red-500/10', rotulo: 'Rebaixado' },
}

export default function Classificacao({ encerrada, divisao, superligaId, inscritos, linhas, nomes, meuClubeId }) {
  const tabela = montarTabela(inscritos, linhas, nomes)
  // Só a Série A dá vaga continental. Se a leitura falhar, a tabela só fica sem essas cores
  const buscar = useCallback(async () => ({ data: await buscarVagas() }), [])
  const { dados: vagasPorLiga } = useConsulta(buscar)
  const vagas = divisao.nivel === 1 ? vagasPorLiga?.get(superligaId) : null
  const legenda = [
    vagas?.champions > 0 && zonas.champions,
    vagas?.previa > 0 && zonas.previa,
    vagas?.continental > 0 && zonas.continental,
    divisao.sobe_direto > 0 && zonas.sobe,
    divisao.sobe_playoff > 0 && zonas.playoff,
    divisao.cai > 0 && zonas.cai,
  ].filter(Boolean)

  if (tabela.length === 0) return <Vazio>Nenhum clube nesta série.</Vazio>

  return (
    <>
      <div className="relative overflow-x-auto rounded-xl border border-slate-800 bg-slate-900 lg:overflow-visible">
        <table className="w-full text-[11px] tabular-nums lg:text-sm">
          <thead className="text-slate-500 [&_th]:bg-slate-900 lg:[&_th]:sticky lg:[&_th]:top-[var(--topo)] lg:[&_th]:z-[1]">
            <tr>
              <th className="py-2 pr-1 pl-2 text-center font-medium">Pos</th>
              <th className="px-1 py-2 text-left font-medium">Clube</th>
              <th className="px-1 py-2 text-center font-bold text-slate-300">Pts</th>
              {colunas.map(([titulo, , larga]) => (
                <th key={titulo} className={`px-1 py-2 text-center font-medium ${larga ? 'hidden sm:table-cell' : ''}`}>{titulo}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tabela.map((l, i) => {
              const zona = zonaDa(i + 1, tabela.length, divisao, vagas)
              return (
                <tr key={l.clube_id} className={`border-t border-slate-800 transition-colors hover:bg-emerald-400/5 ${l.clube_id === meuClubeId ? 'bg-sky-900/60 font-semibold text-sky-200' : zona ? zonas[zona].fundo : ''}`}>
                  <td className="relative py-2.5 pr-1 pl-2 text-center text-slate-400">
                    {zona && (
                      <span className={`absolute inset-y-0 left-0 w-1.5 ${zonas[zona].cor}`}>
                        <span className="sr-only">{zonas[zona].rotulo}</span>
                      </span>
                    )}
                    {i + 1}
                  </td>
                  <td className="w-full max-w-0 px-1 py-2.5 sm:w-[30%]">
                    <span className="flex items-center gap-1">
                      {encerrada && l.pos === 1 && (
                        <span role="img" aria-label="Campeão" className="shrink-0">👑</span>
                      )}
                      <BandeiraClube id={l.clube_id} />
                      <Link to={`/clubes/${l.clube_id}`} className="truncate">{l.nome}</Link>
                      {encerrada && <Resultado resultado={l.resultado} />}
                    </span>
                  </td>
                  <td className="px-1 py-2.5 text-center text-sm font-bold text-emerald-400">{l.pontos}</td>
                  {colunas.map(([titulo, campo, larga]) => (
                    <td key={titulo} className={`px-1 py-2.5 text-center text-slate-300 ${larga ? 'hidden sm:table-cell' : ''}`}>{l[campo]}</td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {legenda.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
          {legenda.map((z) => (
            <li key={z.rotulo} className="flex items-center gap-1.5">
              <span aria-hidden="true" className={`size-2.5 rounded-sm ${z.cor}`} />
              {z.rotulo}
            </li>
          ))}
        </ul>
      )}

      {encerrada && <p className="mt-1 text-xs text-slate-500">👑 Campeão · ▲ Promovido · ▼ Rebaixado</p>}
    </>
  )
}
