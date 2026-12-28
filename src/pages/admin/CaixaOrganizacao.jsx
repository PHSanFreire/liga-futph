import { useCallback } from 'react'
import { Carregando, Erro } from '../../components/Estado.jsx'
import Card from '../../components/ui/Card.jsx'
import SectionTitle from '../../components/ui/SectionTitle.jsx'
import Stat from '../../components/ui/Stat.jsx'
import { qtdRake } from '../../lib/formato.js'
import { supabase } from '../../lib/supabase.js'
import { useConsulta } from '../../lib/useConsulta.js'

const comSinal = (n) => `${Number(n) > 0 ? '+' : ''}${qtdRake(n)}`
const cor = (n) => (Number(n) > 0 ? 'text-success-400' : Number(n) < 0 ? 'text-red-400' : 'text-slate-300')
const nomeDoMes = (mes) => new Date(`${mes}-15T12:00:00Z`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' })

function Linha({ rotulo, detalhe, children, className = 'text-slate-200' }) {
  return (
    <li className="flex items-center justify-between gap-3 p-3 text-sm">
      <span className="min-w-0">
        {rotulo}
        {detalhe && <span className="block text-xs text-slate-400">{detalhe}</span>}
      </span>
      <b className={`shrink-0 tabular-nums ${className}`}>{children}</b>
    </li>
  )
}

// O que ficou com a organização (taxas e apostas) e onde está o resto do rake entregue.
// versao: muda quando o painel do rake se recarrega
export default function CaixaOrganizacao({ versao }) {
  const buscar = useCallback(async () => ({ ...(await supabase.rpc('admin_caixa_organizacao')), versao }), [versao])
  const { dados: c, erro, recarregar } = useConsulta(buscar, { manter: true })
  const apostas = c ? Number(c.apostado) - Number(c.pago) : 0

  return (
    <>
      <SectionTitle>Caixa da organização</SectionTitle>
      {!c ? (
        erro ? <Erro erro={erro} aoTentar={recarregar} /> : <Carregando />
      ) : (
        <div className="space-y-3 lg:grid lg:grid-cols-2 lg:items-start lg:gap-3 lg:space-y-0">
          <Card className="p-3">
            <Stat rotulo="Rake da organização" valor={qtdRake(c.total)} destaque={Number(c.total) >= 0} />
            <ul className="mt-2 divide-y divide-slate-800 border-t border-slate-800 [&>li]:px-0">
              <Linha rotulo="Taxa na compra de Eurofic" detalhe={`${qtdRake(c.pct_compra)}% de cada compra`} className={cor(c.taxa_compra)}>{comSinal(c.taxa_compra)}</Linha>
              <Linha rotulo="Imposto na conversão em rake" detalhe={`${qtdRake(c.pct_saida)}% de cada conversão`} className={cor(c.taxa_saida)}>{comSinal(c.taxa_saida)}</Linha>
              <Linha rotulo="Apostas" detalhe={`Entraram ${qtdRake(c.apostado)}, saíram ${qtdRake(c.pago)} em prêmios`} className={cor(apostas)}>{comSinal(Math.round(apostas * 10000) / 10000)}</Linha>
            </ul>
            {Number(c.aberto) > 0 && <p className="text-xs text-amber-300">Em jogo agora: {qtdRake(c.aberto)} rake. Se todos acertarem, a casa paga {qtdRake(c.risco)}.</p>}
          </Card>
          <Card className="p-3">
            <Stat rotulo="Rake entregue até hoje" valor={qtdRake(c.entregue)} />
            <ul className="mt-2 divide-y divide-slate-800 border-t border-slate-800 [&>li]:px-0">
              <Linha rotulo="Na carteira dos jogadores">{qtdRake(c.carteiras)}</Linha>
              <Linha rotulo="Trocado por Eurofic" detalhe="Não é ganho: pode voltar a ser rake">{qtdRake(c.convertido)}</Linha>
              {Number(c.aberto) > 0 && <Linha rotulo="Em apostas abertas">{qtdRake(c.aberto)}</Linha>}
              <Linha rotulo="Da organização">{qtdRake(c.total)}</Linha>
              {Math.abs(Number(c.diferenca)) >= 0.01 && <Linha rotulo="Diferença sem explicação" detalhe="A soma deveria fechar" className="text-red-400">{comSinal(c.diferenca)}</Linha>}
            </ul>
          </Card>
          {c.meses.length > 0 && (
            <Card className="p-3 lg:col-span-2">
              <p className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">Por mês</p>
              <ul className="divide-y divide-slate-800 [&>li]:px-0">
                {c.meses.map((m) => {
                  const soma = Math.round((Number(m.taxas) + Number(m.apostas)) * 10000) / 10000
                  return <Linha key={m.mes} rotulo={nomeDoMes(m.mes)} detalhe={`Taxas ${comSinal(m.taxas)} · Apostas ${comSinal(m.apostas)}`} className={cor(soma)}>{comSinal(soma)}</Linha>
                })}
              </ul>
            </Card>
          )}
        </div>
      )}
      <p className="mt-2 text-xs text-slate-500">O rake é fictício e não vale dinheiro.</p>
    </>
  )
}
