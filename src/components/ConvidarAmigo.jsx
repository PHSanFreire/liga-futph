import { Check, UserPlus } from 'lucide-react'
import { useCallback, useState } from 'react'
import { useAcao } from '../hooks/useAcao.js'
import { confirmar } from '../lib/confirmar.js'
import { formatarWhatsapp, mascararWhatsapp, mensagemDeAmigo, whatsappValido } from '../lib/convites.js'
import { exigir } from '../lib/dados.js'
import { dataHoraLocal, moeda, qtdRake } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import EnviarLink from './EnviarLink.jsx'
import FolhaInferior from './FolhaInferior.jsx'

const buscar = () => supabase.rpc('meus_convites').then((r) => ({ data: exigir(r) }))
const campo = 'mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400'

// O que o amigo faz e rende 1 rake cada (chaves de convite_premios no banco)
const PASSOS = [
  ['clube', 'Criou a conta e escolheu um clube'],
  ['avisos', 'Ligou as notificações'],
  ['instalou', 'Instalou o app'],
  ['verificada', 'Conta verificada pela organização'],
]

function Convite({ c, rakeMax, ocupado, aoCancelar }) {
  const dias = c.feito.filter((f) => f === 'dia').length
  return (
    <li className="rounded-xl border border-slate-800 bg-slate-900 p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold break-words">{c.nome}</p>
          <p className="text-xs text-slate-400">{c.banido ? 'Conta anulada pela organização' : c.aceito ? (c.clube ?? 'Entrou, falta escolher o clube') : `${formatarWhatsapp(c.whatsapp)} · vale até ${dataHoraLocal(c.expira_em)}`}</p>
        </div>
        {c.aceito && !c.banido && <p className="shrink-0 text-sm font-bold text-success-400 tabular-nums">{qtdRake(c.ganhou)} de {rakeMax} rake</p>}
      </div>
      {c.aceito && !c.banido && (
        <ul className="mt-2 space-y-1 text-xs">
          {PASSOS.map(([chave, texto]) => {
            const fez = c.feito.includes(chave)
            return (
              <li key={chave} className={`flex items-center gap-1.5 ${fez ? 'text-slate-200' : 'text-slate-500'}`}>
                <Check aria-hidden="true" className={`size-4 shrink-0 ${fez ? 'text-success-400' : 'opacity-30'}`} />
                {texto}<span className="sr-only">{fez ? ': feito' : ': falta'}</span>
              </li>
            )
          })}
          <li className="pl-5.5 text-slate-400">Dias jogando: {dias} de {rakeMax - PASSOS.length}</li>
        </ul>
      )}
      {!c.aceito && (
        <>
          <EnviarLink titulo="Mandar o convite" token={c.token} whatsapp={c.whatsapp} assunto="Convite para a Liga FutPH" mensagem={mensagemDeAmigo(c.nome, c.token)} />
          <button type="button" disabled={ocupado} onClick={() => aoCancelar(c)} className="mt-2 min-h-11 px-1 text-xs font-semibold text-red-300 underline">Cancelar convite</button>
        </>
      )}
    </li>
  )
}

function Janela({ dados, recarregar, aoFechar }) {
  const { ocupado, executar } = useAcao()
  const [nome, setNome] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const vagas = Math.max(0, dados.max - dados.usados)

  function aoEnviar(e) {
    e.preventDefault()
    executar('convidar_amigo', { p_nome: nome, p_whatsapp: whatsapp }, 'Convite criado! Agora mande pelo WhatsApp.', () => {
      setNome('')
      setWhatsapp('')
      recarregar()
    })
  }
  async function cancelar(c) {
    if (!(await confirmar(`Cancelar o convite de ${c.nome}? O link deixa de valer e a vaga volta para você.`))) return
    executar('cancelar_convite_amigo', { p_id: c.id }, 'Convite cancelado.', recarregar)
  }

  return (
    <FolhaInferior titulo="Convidar amigo" aoFechar={aoFechar}>
      <p className="text-sm text-slate-300">
        Seu amigo começa com <b>{moeda(dados.presente)}</b> e <b>{qtdRake(dados.presente_rake)} rake</b>. Você ganha até <b>{qtdRake(dados.rake_max)} rake</b> por amigo: 1 quando ele escolhe o clube, 1 pelas notificações, 1 pelo app instalado, 1 pela conta verificada e 1 por dia em que ele joga.
      </p>
      {vagas > 0 ? (
        <form onSubmit={aoEnviar} className="space-y-3 rounded-xl border border-slate-800 p-3">
          <label className="block text-sm">
            Nome do amigo
            <input className={campo} value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} autoComplete="off" />
          </label>
          <label className="block text-sm">
            WhatsApp dele
            <input className={campo} type="tel" inputMode="tel" placeholder="(74) 99999-9999" value={whatsapp} onChange={(e) => setWhatsapp(mascararWhatsapp(e.target.value))} autoComplete="off" />
          </label>
          <button type="submit" disabled={ocupado || nome.trim().length < 2 || !whatsappValido(whatsapp)} className="min-h-11 w-full rounded-lg bg-emerald-500 font-semibold text-slate-950 disabled:opacity-40">
            Criar convite
          </button>
          <p className="text-xs text-slate-500">{vagas === 1 ? 'Resta 1 convite' : `Restam ${vagas} convites`} de {dados.max}.</p>
        </form>
      ) : (
        <p className="rounded-xl border border-slate-800 p-3 text-sm text-slate-400">Você já usou seus {dados.max} convites.</p>
      )}
      {dados.convites.length > 0 && (
        <ul className="space-y-2">
          {dados.convites.map((c) => <Convite key={c.id} c={c} rakeMax={Number(dados.rake_max)} ocupado={ocupado} aoCancelar={cancelar} />)}
        </ul>
      )}
      <p className="text-xs text-slate-500">
        Você e quem você convidou não podem negociar jogadores nem clubes entre si nesta temporada e na próxima. Conta falsa é banida, e o rake ganho com ela sai da sua carteira.
      </p>
    </FolhaInferior>
  )
}

// Botão do Início e da Carteira. Some para quem não tem clube ou com os convites desligados (motor_convites)
export default function ConvidarAmigo({ className = '' }) {
  const { dados, recarregar } = useConsulta(buscar)
  const [aberta, setAberta] = useState(false)
  const fechar = useCallback(() => setAberta(false), [])
  if (!dados?.ativo) return null
  return (
    <>
      <button type="button" onClick={() => setAberta(true)} className={`flex min-h-12 w-full items-center gap-2.5 rounded-xl border border-emerald-400/40 bg-slate-900 px-3 text-left text-sm ${className}`}>
        <UserPlus aria-hidden="true" className="size-5 shrink-0 text-emerald-400" />
        <span className="min-w-0 flex-1 font-semibold">Convidar amigo</span>
        <span className="shrink-0 text-xs text-slate-400">ganhe até {qtdRake(dados.rake_max)} rake</span>
      </button>
      {aberta && <Janela dados={dados} recarregar={recarregar} aoFechar={fechar} />}
    </>
  )
}
