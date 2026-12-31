import { useCallback, useState } from 'react'
import { qtdRake } from '../lib/formato.js'
import { PESSOAS, simular } from '../lib/simulacaoCasa.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { Carregando, Erro } from './Estado.jsx'
import SectionTitle from './ui/SectionTitle.jsx'
import Stat from './ui/Stat.jsx'
import Tabs from './ui/Tabs.jsx'

const RODADAS = [10, 100, 1000]
const pct = (n) => `${Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`
const comSinal = (n) => `${Number(n) > 0 ? '+' : ''}${qtdRake(n)}`

function Linha({ rotulo, dados }) {
  return (
    <li className="flex items-center justify-between gap-3 p-3 text-sm">
      <span>
        {rotulo} <span className="text-slate-400">· {dados.n} {dados.n === 1 ? 'aposta' : 'apostas'}, {qtdRake(dados.apostado)} rake</span>
      </span>
      <b className={`shrink-0 tabular-nums ${dados.resultado >= 0 ? 'text-success-400' : 'text-red-400'}`}>{comSinal(dados.resultado)}</b>
    </li>
  )
}

// Quantas pessoas ainda estariam no lucro depois de 10, 100 e 1.000 apostas
function Simulacao({ jogos, margem }) {
  const [tipo, setTipo] = useState('1')
  const [linhas, setLinhas] = useState(null)
  const rodar = (t) => setLinhas(RODADAS.map((n) => simular(jogos, margem, n, Number(t))))
  return (
    <>
      <SectionTitle>Dá para ganhar da casa?</SectionTitle>
      <p className="mb-3 text-sm text-slate-400">
        {PESSOAS.toLocaleString('pt-BR')} apostadores sorteados, só simulação.
      </p>
      <Tabs
        opcoes={[['1', 'Simples'], ['3', 'Múltipla de 3']]}
        ativa={tipo}
        aoMudar={(t) => {
          setTipo(t)
          if (linhas) rodar(t)
        }}
      />
      <button type="button" onClick={() => rodar(tipo)} className="min-h-12 w-full rounded-lg bg-emerald-500 font-semibold text-slate-950 sm:w-auto sm:px-8">
        {linhas ? 'Simular de novo' : 'Simular'}
      </button>
      {linhas && (
        <ul aria-live="polite" className="mt-3 space-y-2 lg:grid lg:grid-cols-3 lg:gap-3 lg:space-y-0">
          {linhas.map((l) => (
            <li key={l.apostas} className="rounded-xl border border-slate-800 bg-slate-900 p-3">
              <p className="text-sm font-semibold">Depois de {l.apostas.toLocaleString('pt-BR')} apostas cada um</p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums">{pct(l.noLucro)} <span className="font-sans text-sm font-normal text-slate-400">no lucro</span></p>
              <div aria-hidden="true" className="mt-1.5 h-2 overflow-hidden rounded-full bg-red-400/70">
                <div className="h-full bg-emerald-500" style={{ width: `${l.noLucro}%` }} />
              </div>
              <p className="mt-2 text-xs text-slate-400">
                {l.casa >= 0 ? `A casa ficou com ${pct(l.casa)} de tudo que foi apostado.` : `A casa perdeu ${pct(-l.casa)}: com poucas apostas, a sorte ainda manda.`}
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

// Jogos > A casa: o caixa das apostas fictícias, aberto a todos (RPC caixa_da_casa)
export default function CaixaDaCasa({ jogos }) {
  const buscar = useCallback(() => supabase.rpc('caixa_da_casa'), [])
  const { dados: c, erro, carregando, recarregar } = useConsulta(buscar)
  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />
  const resultado = Number(c.apostado) - Number(c.pago)
  return (
    <>
      <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-800 bg-slate-900 p-3 lg:grid-cols-4">
        <Stat rotulo="Caixa da casa (rake)" valor={comSinal(resultado)} destaque={resultado >= 0} />
        <Stat rotulo="Margem nas odds" valor={pct(c.margem)} />
        <Stat rotulo="Entrou em apostas" valor={qtdRake(c.apostado)} />
        <Stat rotulo="Saiu em prêmios" valor={qtdRake(c.pago)} />
      </div>
      <p className="mt-2 text-sm text-slate-400">
        {c.apostas === 0
          ? 'Nenhuma aposta encerrada nesta temporada.'
          : `${c.no_lucro} de ${c.jogadores} ${c.jogadores === 1 ? 'apostador' : 'apostadores'} no lucro.`}
        {Number(c.aberto) > 0 && ` Em jogo agora: ${qtdRake(c.aberto)} rake. Se todos acertarem, a casa paga ${qtdRake(c.risco)}.`}
      </p>
      {c.premio_max != null && (
        <p className="mt-1 text-sm text-slate-400">
          Prêmio máximo por aposta agora: <b className="text-slate-200">{qtdRake(c.premio_max)} rake</b> ({qtdRake(c.premio_base)} mais o lucro da casa, até {qtdRake(c.premio_teto)}).
        </p>
      )}
      {c.apostas > 0 && (
        <>
          <SectionTitle>De onde vem</SectionTitle>
          <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
            <Linha rotulo="Simples" dados={c.simples} />
            <Linha rotulo="Múltiplas" dados={c.multiplas} />
          </ul>
        </>
      )}
      <SectionTitle>Como a casa ganha</SectionTitle>
      <p className="text-sm text-slate-300">
        Num cara ou coroa, a odd justa é 2,00; com {pct(c.margem)} de margem, a casa paga {(2 / (1 + Number(c.margem) / 100)).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}. Na múltipla, isso se repete a cada jogo.
      </p>
      {jogos.length > 0 && <Simulacao jogos={jogos} margem={c.margem} />}
    </>
  )
}
