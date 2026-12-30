import SectionTitle from '../../components/ui/SectionTitle.jsx'
import { useAcao } from '../../hooks/useAcao.js'
import { confirmar } from '../../lib/confirmar.js'
import { formatarWhatsapp } from '../../lib/convites.js'
import { dataHoraLocal, qtdRake } from '../../lib/formato.js'
import { botao } from './comum.jsx'

const SITUACAO = { aceito: 'Entrou', pendente: 'Esperando', vencido: 'Vencido', cancelado: 'Cancelado', banido: 'Banido' }

// Convites feitos pelos donos (RPC admin_convites_amigos): quem é de verdade ganha a verificação; conta falsa é banida
export default function ConvitesDeAmigos({ itens, recarregar }) {
  const { ocupado, executar } = useAcao()
  if (itens.length === 0) return null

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
      <SectionTitle>Convites entre amigos</SectionTitle>
      <ul className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">
        {itens.map((c) => (
          <li key={c.id} className="rounded-xl border border-slate-800 bg-slate-900 p-3">
            <div className="flex items-start justify-between gap-2">
              <p className="min-w-0 font-semibold break-words">{c.nome} <span className="text-sm font-normal text-slate-400">· convite de {c.de}</span></p>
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
    </>
  )
}
