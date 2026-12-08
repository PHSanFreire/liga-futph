import { BandeiraClube } from './Bandeira.jsx'
import { Link } from 'react-router-dom'
import CartaoPartida from './CartaoPartida.jsx'
import { Vazio } from './Estado.jsx'
import Resultado from './Resultado.jsx'
import SectionTitle from '../components/ui/SectionTitle.jsx'

const zerado = { jogos: 0, vitorias: 0, empates: 0, derrotas: 0, gols_pro: 0, gols_contra: 0, saldo_gols: 0, pontos: 0 }

const colunas = [
  ['J', 'jogos'],
  ['V', 'vitorias'],
  ['E', 'empates'],
  ['D', 'derrotas'],
  ['GP', 'gols_pro'],
  ['GC', 'gols_contra'],
  ['SG', 'saldo_gols'],
]

const zonas = {
  sobe: { cor: 'bg-success-500', rotulo: 'Sobe direto' },
  playoff: { cor: 'bg-sky-500', rotulo: 'Vaga no playoff' },
  cai: { cor: 'bg-red-500', rotulo: 'Rebaixamento' },
}

// Todos os clubes do grupo, mesmo sem jogo. O último desempate (id do clube) é o mesmo
// que o banco usa para definir quem vai ao playoff.
// Em temporada encerrada, a posição oficial (pos) manda na ordem.
function montarTabela(inscritos, linhas, nomes) {
  const porClube = new Map(linhas.map((l) => [l.clube_id, l]))
  return inscritos
    .map(({ clube_id, pos, resultado }) => ({
      ...zerado,
      ...porClube.get(clube_id),
      clube_id,
      pos,
      resultado,
      nome: nomes.get(clube_id)?.nome ?? '—',
    }))
    .sort(
      (a, b) =>
        (a.pos ?? 0) - (b.pos ?? 0) || b.pontos - a.pontos || b.saldo_gols - a.saldo_gols || b.gols_pro - a.gols_pro || a.clube_id - b.clube_id,
    )
}

function zonaDa(pos, total, divisao) {
  if (pos <= divisao.sobe_direto) return 'sobe'
  if (divisao.sobe_playoff > 0 && (pos === 2 || pos === 3)) return 'playoff'
  if (pos > total - divisao.cai) return 'cai'
  return null
}

export default function Classificacao({ encerrada, divisao, inscritos, linhas, partidas, nomes, meuClubeId }) {
  const tabela = montarTabela(inscritos, linhas, nomes)
  const playoff = partidas.filter((p) => p.fase === 'playoff')
  const legenda = [
    divisao.sobe_direto > 0 && zonas.sobe,
    divisao.sobe_playoff > 0 && zonas.playoff,
    divisao.cai > 0 && zonas.cai,
  ].filter(Boolean)

  if (tabela.length === 0) return <Vazio>Nenhum clube neste grupo.</Vazio>

  return (
    <>
      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900 lg:overflow-visible">
        <table className="w-full text-[11px] tabular-nums lg:text-sm">
          <thead className="text-slate-500 [&_th]:bg-slate-900 lg:[&_th]:sticky lg:[&_th]:top-[var(--topo)] lg:[&_th]:z-[1]">
            <tr>
              <th className="py-2 pr-1 pl-2 text-center font-medium">Pos</th>
              <th className="px-1 py-2 text-left font-medium">Clube</th>
              {colunas.map(([titulo]) => (
                <th key={titulo} className="px-1 py-2 text-center font-medium">{titulo}</th>
              ))}
              <th className="py-2 pr-2 pl-1 text-center font-medium">Pts</th>
            </tr>
          </thead>
          <tbody>
            {tabela.map((l, i) => {
              const zona = zonaDa(i + 1, tabela.length, divisao)
              return (
                <tr key={l.clube_id} className={`border-t border-slate-800 transition-colors hover:bg-emerald-400/5 ${l.clube_id === meuClubeId ? 'bg-sky-950/70 font-semibold' : ''}`}>
                  <td className="relative py-2.5 pr-1 pl-2 text-center text-slate-400">
                    {zona && (
                      <span className={`absolute inset-y-0 left-0 w-1 ${zonas[zona].cor}`}>
                        <span className="sr-only">{zonas[zona].rotulo}</span>
                      </span>
                    )}
                    {i + 1}
                  </td>
                  <td className="max-w-28 px-1 py-2.5">
                    <span className="flex items-center gap-1">
                      {encerrada && l.pos === 1 && (
                        <span role="img" aria-label="Campeão" className="shrink-0">👑</span>
                      )}
                      <BandeiraClube id={l.clube_id} />
                      <Link to={`/clubes/${l.clube_id}`} className="truncate">{l.nome}</Link>
                      {encerrada && <Resultado resultado={l.resultado} />}
                    </span>
                  </td>
                  {colunas.map(([titulo, campo]) => (
                    <td key={titulo} className="px-1 py-2.5 text-center text-slate-300">{l[campo]}</td>
                  ))}
                  <td className="py-2.5 pr-2 pl-1 text-center font-bold text-emerald-400">{l.pontos}</td>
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

      {playoff.length > 0 && (
        <>
          <SectionTitle>Playoff</SectionTitle>
          <ul className="space-y-2">
            {playoff.map((p) => (
              <CartaoPartida key={p.id} partida={p} nomes={nomes} meuClubeId={meuClubeId} />
            ))}
          </ul>
        </>
      )}
    </>
  )
}
