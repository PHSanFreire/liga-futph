import Stat from '../../components/ui/Stat.jsx'
import { useAcao } from '../../hooks/useAcao.js'
import { confirmar } from '../../lib/confirmar.js'
import { formatarWhatsapp } from '../../lib/convites.js'
import { dataHoraLocal, qtdRake } from '../../lib/formato.js'
import { supabase } from '../../lib/supabase.js'
import { botao, Secao } from './comum.jsx'

const SITUACAO = { aceito: 'Entrou', pendente: 'Esperando', vencido: 'Vencido', cancelado: 'Cancelado', banido: 'Banido' }

// Convites feitos pelos donos (RPC admin_convites_amigos): quem é de verdade ganha a verificação; conta falsa é banida
function Lista({ itens, recarregar }) {
  const { ocupado, executar } = useAcao()
  const quantos = (situacao) => itens.filter((c) => c.status === situacao).length
  // Um grupo por quem convidou, de quem mandou mais para quem mandou menos
  const grupos = [...new Set(itens.map((c) => c.de))].map((de) => [de, itens.filter((c) => c.de === de)]).sort((a, b) => b[1].length - a[1].length)

  async function verificar(c) {
    if (!(await confirmar(`Confirmar que ${c.nome} é uma pessoa de verdade? ${c.de} ganha 1 rake.`))) return
    executar('admin_convite_verificar', { p_convite: c.id }, 'Conta verificada.', recarregar)
  }
  async function banir(c) {
    if (!(await confirmar(`Banir ${c.nome}? Ele não entra mais, perde o clube e o saldo, e ${c.de} devolve o rake que ganhou com este convite. Não dá para desfazer.`, { perigo: true }))) return
    executar('admin_convite_banir', { p_convite: c.id }, (r) => `${r.apelido} foi banido. ${qtdRake(r.rake_retirado)} rake retirados de ${c.de}.`, recarregar)
  }

  return (
    <>
      <div className="mb-3 grid grid-cols-3 gap-3 rounded-xl border border-slate-800 bg-slate-900 p-3">
        <Stat rotulo="Enviados" valor={itens.length} />
        <Stat rotulo="Entraram" valor={quantos('aceito') + quantos('banido')} destaque />
        <Stat rotulo="Esperando" valor={quantos('pendente')} />
      </div>
      {itens.length === 0 && <p className="text-sm text-slate-400">Nenhum convite de amigo ainda.</p>}
      {grupos.map(([de, convites]) => (
      <section key={de} className="mb-4">
      <h4 className="mb-2 text-sm font-semibold">{de} <span className="font-normal text-slate-400">· {convites.length} {convites.length === 1 ? 'convite' : 'convites'} · ganhou {qtdRake(convites.reduce((t, c) => t + Number(c.rake), 0))} rake</span></h4>
      <ul className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">
        {convites.map((c) => (
          <li key={c.id} className="rounded-xl border border-slate-800 bg-slate-900 p-3">
            <div className="flex items-start justify-between gap-2">
              <p className="min-w-0 font-semibold break-words">{c.nome}</p>
              <span className={`shrink-0 text-xs font-semibold ${c.status === 'banido' ? 'text-red-300' : c.verificado ? 'text-success-400' : 'text-slate-400'}`}>{c.verificado && c.status !== 'banido' ? 'Verificado' : SITUACAO[c.status]}</span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">{formatarWhatsapp(c.whatsapp)} · {dataHoraLocal(c.em)}</p>
            {c.status === 'aceito' && (
              <>
                <p className="mt-1 text-xs text-slate-400">{c.clube ?? 'Sem clube'} · jogou {c.dias} {c.dias === 1 ? 'dia' : 'dias'} · rendeu {qtdRake(c.rake)} rake</p>
                {c.mesmo_aparelho && <p className="mt-1 text-xs font-semibold text-amber-300">Mesmo aparelho de quem convidou</p>}
                {!c.presente && <p className="mt-1 text-xs font-semibold text-amber-300">Entrou sem o presente: a reserva não tinha saldo</p>}
                <div className="mt-2 flex flex-wrap gap-2">
                  {!c.verificado && <button type="button" disabled={ocupado} onClick={() => verificar(c)} className={`${botao} min-h-11 border-emerald-500 text-emerald-400`}>É pessoa de verdade</button>}
                  <button type="button" disabled={ocupado} onClick={() => banir(c)} className={`${botao} min-h-11 text-red-300`}>Banir conta falsa</button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
      </section>
      ))}
    </>
  )
}

const buscar = () => supabase.rpc('admin_convites_amigos')

// Admin > Atividade > Convites enviados
export default function ConvitesDeAmigos() {
  return <Secao consulta={buscar}>{(itens, recarregar) => <Lista itens={itens} recarregar={recarregar} />}</Secao>
}
