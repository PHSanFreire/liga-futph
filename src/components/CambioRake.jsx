import { useCallback, useState } from 'react'
import { useRpc } from '../hooks/useRpc.js'
import { useToast } from '../contexts/toast.js'
import { confirmar } from '../lib/confirmar.js'
import { exigir } from '../lib/dados.js'
import { dataLocal, dataHoraLocal, moeda, qtdRake } from '../lib/formato.js'
import { EVENTO_CARTEIRA, lerRake, previaCompra, previaVenda } from '../lib/rake.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { lerValor } from '../lib/valores.js'
import { Carregando, Erro } from './Estado.jsx'
import Card from './ui/Card.jsx'
import EmptyState from './ui/EmptyState.jsx'
import SectionTitle from './ui/SectionTitle.jsx'
import Stat from './ui/Stat.jsx'
import Tabs from './ui/Tabs.jsx'

const campo = 'mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400'
const botaoPrincipal = 'w-full rounded-lg bg-emerald-500 py-3 font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40'

function MsgErro({ texto }) {
  return texto ? <p role="alert" className="mt-2 rounded-lg border border-red-900 bg-red-950/50 p-2 text-sm break-words text-red-300">{texto}</p> : null
}

function Comprar({ conta, aoConcluir }) {
  const avisar = useToast()
  const { ocupado, erro, chamar } = useRpc()
  const [texto, setTexto] = useState('')
  const rake = lerRake(texto)
  const saldo = Number(conta.rake_saldo)
  const invalido = rake === null || rake <= 0 || rake > saldo
  const previa = rake !== null && rake > 0 ? previaCompra(rake, conta) : null

  async function aoEnviar(e) {
    e.preventDefault()
    if (invalido) return
    if (!(await confirmar(`Gastar ${qtdRake(rake)} rake para comprar Eurofic? Prévia: ${moeda(previa.eurofic)} (a cotação pode mudar até a confirmação).`))) return
    const r = await chamar('rake_comprar_eurofic', { p_rake: rake })
    if (!r) return
    window.dispatchEvent(new Event(EVENTO_CARTEIRA))
    avisar(`Comprou ${moeda(r.data?.creditado_cr)} gastando ${qtdRake(r.data?.rake)} rake (taxa ${qtdRake(r.data?.taxa_rake)}).`)
    setTexto('')
    aoConcluir()
  }

  return (
    <form onSubmit={aoEnviar} className="space-y-2">
      <label className="block text-sm">
        Rake a gastar (você tem {qtdRake(saldo)})
        <input type="text" inputMode="decimal" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ex.: 10 ou 2,5" className={campo} />
      </label>
      {texto !== '' && rake === null && <p className="text-xs text-amber-300">Valor não reconhecido (até 4 casas decimais).</p>}
      {rake !== null && rake > saldo && <p className="text-xs text-amber-300">Saldo de rake insuficiente.</p>}
      {previa && (
        <p className="text-sm text-slate-300">
          Você recebe cerca de <span className="font-semibold text-success-400">{moeda(previa.eurofic)}</span> Eurofic
          <span className="block text-xs text-slate-500">Taxa de {qtdRake(conta.taxa_compra_pct)}% = {qtdRake(previa.taxaRake)} rake · cotação média {moeda(previa.media)}. A compra baixa a cotação para {moeda(previa.depois)}. Prévia: o valor real vem do banco.</span>
        </p>
      )}
      <button type="submit" disabled={ocupado || invalido} className={botaoPrincipal}>{ocupado ? 'Aguarde…' : 'Comprar Eurofic'}</button>
      <MsgErro texto={erro} />
    </form>
  )
}

function Converter({ conta, aoConcluir }) {
  const avisar = useToast()
  const { ocupado, erro, chamar } = useRpc()
  const [texto, setTexto] = useState('')
  const max = Math.floor(Number(conta.max_saida_cr))
  const lido = lerValor(texto)
  const cr = lido === null ? null : Math.floor(lido)
  const invalido = cr === null || cr <= 0 || cr > max
  const previa = cr !== null && cr > 0 ? previaVenda(cr, conta) : null

  async function aoEnviar(e) {
    e.preventDefault()
    if (invalido) return
    if (!(await confirmar(`Converter ${moeda(cr)} Eurofic em rake? Prévia: ${qtdRake(previa.rake)} rake líquido (a cotação pode mudar até a confirmação).`))) return
    const r = await chamar('rake_vender_eurofic', { p_cr: cr })
    if (!r) return
    window.dispatchEvent(new Event(EVENTO_CARTEIRA))
    avisar(`Converteu ${moeda(r.data?.debitado_cr)} e recebeu ${qtdRake(r.data?.rake_recebido)} rake (imposto ${qtdRake(r.data?.imposto_rake)}).`)
    setTexto('')
    aoConcluir()
  }

  return (
    <form onSubmit={aoEnviar} className="space-y-2">
      <label className="block text-sm">
        Eurofic a converter (máximo agora: {moeda(max)})
        <div className="flex gap-2">
          <input type="text" inputMode="numeric" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ex.: 500M ou 250000000" className={campo} />
          <button type="button" onClick={() => setTexto(String(max))} disabled={max <= 0} className="mt-1 shrink-0 rounded-lg border border-slate-700 px-3 text-sm disabled:opacity-40">Máx.</button>
        </div>
      </label>
      {texto !== '' && lido === null && <p className="text-xs text-amber-300">Valor não reconhecido.</p>}
      {cr !== null && cr > max && <p className="text-xs text-amber-300">Acima do máximo que dá para converter agora.</p>}
      {previa && (
        <p className="text-sm text-slate-300">
          Você recebe cerca de <span className="font-semibold text-success-400">{qtdRake(previa.rake)} rake</span>
          <span className="block text-xs text-slate-500">Imposto de {qtdRake(conta.taxa_saida_pct)}% = {qtdRake(previa.imposto)} rake · cotação média {moeda(previa.media)}. A conversão sobe a cotação para {moeda(previa.depois)}. Prévia: o valor real vem do banco.</span>
        </p>
      )}
      <button type="submit" disabled={ocupado || invalido} className={botaoPrincipal}>{ocupado ? 'Aguarde…' : 'Converter em rake'}</button>
      <MsgErro texto={erro} />
    </form>
  )
}

function Operacoes({ ops }) {
  if (ops.length === 0) return <EmptyState>Nenhuma operação ainda</EmptyState>
  return (
    <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
      {ops.map((o) => {
        const compra = o.tipo === 'compra'
        return (
          <li key={o.id} className="flex items-start justify-between gap-3 p-3">
            <div className="min-w-0">
              <p className="text-sm font-medium break-words">
                {compra
                  ? `Comprou Eurofic: gastou ${qtdRake(o.rake)} rake (taxa ${qtdRake(o.taxa_rake)} rake) → +${moeda(o.valor_cr)} a ${moeda(o.cotacao)}`
                  : `Converteu Eurofic: −${moeda(o.valor_cr)} → recebeu ${qtdRake(o.rake)} rake (imposto ${qtdRake(o.taxa_rake)} rake) a ${moeda(o.cotacao)}`}
              </p>
              <p className="text-xs text-slate-500">{dataHoraLocal(o.criado_em)}</p>
            </div>
            <p className={`shrink-0 text-sm font-semibold tabular-nums ${compra ? 'text-success-400' : 'text-red-400'}`}>
              {compra ? '+' : '−'}
              {moeda(o.valor_cr)}
            </p>
          </li>
        )
      })}
    </ul>
  )
}

// Conta do jogador: rake, Eurofic (₵), trava, cotação, câmbio e histórico.
// "versao" muda quando outra parte da tela mexeu na carteira (aporte, venda de clube).
export default function CambioRake({ versao = 0, aoMudar }) {
  const [aba, setAba] = useState('comprar')
  const [proprio, setProprio] = useState(0)
  const buscar = useCallback(async () => {
    const [conta, ops] = await Promise.all([
      supabase.rpc('rake_minha_conta').then(exigir),
      supabase.rpc('rake_minhas_operacoes', { p_limite: 50 }).then(exigir),
    ])
    return { data: { conta, ops: ops ?? [] } }
  }, [versao, proprio]) // eslint-disable-line react-hooks/exhaustive-deps
  const { dados, erro, carregando, recarregar } = useConsulta(buscar, { manter: true })

  if (carregando) return <Carregando />
  if (!dados) return <Erro erro={erro} aoTentar={recarregar} />

  const { conta, ops } = dados
  const presente = Number(conta.travado_presente_cr ?? 0)
  const travado = Number(conta.travado_cr) - presente

  function concluir() {
    setProprio((n) => n + 1)
    aoMudar?.()
  }

  return (
    <>
      <SectionTitle className="mb-2">Minha carteira · Rake e Eurofic</SectionTitle>
      <Card className="p-4">
        <div className="grid grid-cols-2 gap-3">
          <Stat rotulo="Saldo em rake" valor={qtdRake(conta.rake_saldo)} destaque />
          <Stat rotulo="Eurofic (₵) na carteira" valor={moeda(conta.saldo_cr)} />
          <Stat rotulo="Cotação (₵ por rake)" valor={moeda(conta.cotacao)} />
          <div>
            <p className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">Eurofic liberado</p>
            <p className="font-display text-2xl leading-tight font-bold tabular-nums">{moeda(conta.liberado_cr)}</p>
          </div>
        </div>
        {presente > 0 && (
          <p className="mt-3 rounded-lg border border-amber-900 bg-amber-950/40 p-2 text-xs text-amber-300">
            {moeda(presente)} você ganhou da organização: já serve para comprar clube e jogador, e pode virar rake a partir de {dataLocal(conta.presente_livre_em)}.
          </p>
        )}
        {travado > 0 && (
          <p className="mt-3 rounded-lg border border-amber-900 bg-amber-950/40 p-2 text-xs text-amber-300">
            {moeda(travado)} Eurofic travado: foi comprado com rake há menos de {conta.trava_dias} dias e ainda não pode voltar a rake.
          </p>
        )}
        <p className="mt-3 text-xs text-slate-500">{Number(conta.trava_dias) > 0 && `Travado até ${conta.trava_dias} dias após a compra. `}Máximo para converter agora: {moeda(conta.max_saida_cr)}. A cotação muda na hora: comprar Eurofic baixa, converter em rake sobe. Rake parado na carteira não mexe nela.</p>
      </Card>

      <SectionTitle>Câmbio</SectionTitle>
      <Card className="p-4">
        <Tabs opcoes={[['comprar', 'Comprar Eurofic'], ['converter', 'Converter em rake']]} ativa={aba} aoMudar={setAba} />
        {aba === 'comprar' ? <Comprar conta={conta} aoConcluir={concluir} /> : <Converter conta={conta} aoConcluir={concluir} />}
      </Card>

      <SectionTitle>Operações de câmbio</SectionTitle>
      <Operacoes ops={ops} />
    </>
  )
}
