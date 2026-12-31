import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiga } from '../contexts/liga.js'
import { useAcao } from '../hooks/useAcao.js'
import { confirmar } from '../lib/confirmar.js'
import { moeda, textoContrato } from '../lib/formato.js'
import { cargos, momentos } from '../lib/staff.js'
import Bandeira from './Bandeira.jsx'
import Olheiros from './Olheiros.jsx'
import PerfilScout from './PerfilScout.jsx'
import RenovarStaff from './RenovarStaff.jsx'
import NotaBadge from './ui/NotaBadge.jsx'
import SectionTitle from './ui/SectionTitle.jsx'

const botao = 'flex min-h-11 flex-1 items-center justify-center rounded-lg border border-slate-700 px-3 text-sm font-semibold disabled:opacity-50'

// Todos os cargos do clube fora o treinador (staff_clube.deptos).
// lista: [{ funcao, x, pessoa }], x de -1 a +1. olheiros: até 5 pessoas no mesmo cargo. podeGerir: tocar abre trocar, renovar e demitir.
export default function Departamentos({ lista, olheiros, olheirosMax, podeGerir, aoMudar }) {
  const { hoje } = useLiga()
  const { ocupado, executar } = useAcao()
  const [aberto, setAberto] = useState(null)
  const [renovando, setRenovando] = useState(null)
  const fechar = useCallback(() => setRenovando(null), [])

  async function demitir(p, cargo) {
    if (!(await confirmar(`Demitir ${p.nome}? A rescisão custa ${moeda(p.rescisao)}. ${cargo === cargos.olheiro && olheiros?.length > 1 ? 'Os outros olheiros continuam.' : 'Com o cargo vago, o clube perde rendimento nessa área.'}`, { perigo: true }))) return
    executar('demitir_staff', { p_staff: p.id }, `${cargo.nome} demitido.`, aoMudar)
  }

  return (
    <>
      <SectionTitle>Departamentos</SectionTitle>
      <ul className="space-y-2">
        {lista.map(({ funcao, x, pessoa: p }) => {
          const cargo = cargos[funcao]
          if (funcao === 'olheiro' && olheiros) {
            return (
              <li key={funcao} className="rounded-xl border border-slate-800 bg-slate-900">
                <Olheiros lista={olheiros} maximo={Number(olheirosMax ?? 5)} x={x} hoje={hoje} podeGerir={podeGerir} ocupado={ocupado} aoRenovar={setRenovando} aoDemitir={(o) => demitir(o, cargo)} />
              </li>
            )
          }
          const n = Number(x)
          const [momento, cor] = momentos[p?.momento] ?? momentos.normal
          const conteudo = (
            <>
              <NotaBadge nota={p?.qualidade} />
              <span className="min-w-0 flex-1 text-xs text-slate-400">
                <span className="block font-semibold text-slate-300">{cargo.nome}</span>
                {p ? (
                  <span className="flex items-center gap-1.5 text-sm font-medium text-slate-100">
                    <Bandeira codigo={p.cod} />
                    <span className="min-w-0 truncate">{p.nome}</span>
                  </span>
                ) : (
                  <span className="block text-sm text-amber-300">Cargo vago</span>
                )}
                <span className={`block ${n > 0.1 ? 'text-success-400' : n < -0.1 ? 'text-red-400' : ''}`}>{cargo.efeito(n)}</span>
                {p && <PerfilScout regiao={p.regiao} estilo={p.estilo} className="my-1" />}
                {p && (
                  <span className="flex flex-wrap gap-x-3">
                    <span>{moeda(p.salario)}/mês</span>
                    {p.momento !== 'normal' && <span className={`font-semibold ${cor}`}>{momento}</span>}
                    <span>Contrato {textoContrato(p.contrato_fim, hoje)}</span>
                    {podeGerir && p.multa_meses && <span>Multa {moeda(p.multa)}</span>}
                  </span>
                )}
              </span>
              {podeGerir && <span aria-hidden="true" className="text-slate-500">{aberto === funcao ? '▲' : '▼'}</span>}
            </>
          )
          return (
            <li key={funcao} className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
              {podeGerir ? (
                <button type="button" onClick={() => setAberto((a) => (a === funcao ? null : funcao))} aria-expanded={aberto === funcao} className="flex w-full items-center gap-3 p-3 text-left">
                  {conteudo}
                </button>
              ) : (
                <div className="flex items-center gap-3 p-3">{conteudo}</div>
              )}
              {podeGerir && aberto === funcao && (
                <div className="border-t border-slate-800 p-3">
                  <p className="mb-2 text-xs text-slate-500">{cargo.resumo}</p>
                  <div className="flex flex-wrap gap-2">
                    <Link to={`/mercado?aba=treinadores&cargo=${funcao}`} className={`${botao} text-emerald-400`}>{p ? 'Trocar' : 'Contratar'}</Link>
                    {p && (
                      <>
                        <button type="button" disabled={ocupado || !hoje} onClick={() => setRenovando(p)} className={botao}>Renovar</button>
                        <button type="button" disabled={ocupado} onClick={() => demitir(p, cargo)} className={`${botao} text-red-400`}>Demitir</button>
                      </>
                    )}
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {renovando && (
        <RenovarStaff
          pessoa={renovando}
          hoje={hoje}
          aoFechar={fechar}
          aoConcluir={() => {
            fechar()
            aoMudar()
          }}
        />
      )}
    </>
  )
}
