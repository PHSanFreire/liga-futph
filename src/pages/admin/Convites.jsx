import { useState } from 'react'
import EmptyState from '../../components/ui/EmptyState.jsx'
import SectionTitle from '../../components/ui/SectionTitle.jsx'
import { useToast } from '../../contexts/toast.js'
import { confirmar } from '../../lib/confirmar.js'
import { formatarWhatsapp, linkDoConvite, linkWhatsapp, mascararWhatsapp, mensagemDaFuncao, whatsappValido } from '../../lib/convites.js'
import { limparCache } from '../../lib/cache.js'
import { exigir } from '../../lib/dados.js'
import { traduzirErro } from '../../lib/erros.js'
import { dataHoraLocal, moeda } from '../../lib/formato.js'
import { supabase } from '../../lib/supabase.js'
import { botao, botaoPrincipal, campo, Secao } from './comum.jsx'

async function buscar() {
  const [pendentes, convites] = await Promise.all([
    supabase.rpc('admin_jogadores_pendentes').then(exigir),
    supabase.rpc('admin_listar_convites').then(exigir),
  ])
  // Histórico: só os aceitos (os pendentes já aparecem na lista de jogadores)
  return { data: { pendentes: pendentes ?? [], aceitos: (convites ?? []).filter((c) => c.status === 'aceito') } }
}

function Erro({ texto }) {
  return texto ? <p role="alert" className="mt-2 rounded-lg border border-red-900 bg-red-950/50 p-2 text-sm break-words text-red-300">{texto}</p> : null
}

function Formulario({ aoCadastrar }) {
  const avisar = useToast()
  const [nome, setNome] = useState('')
  const [apelido, setApelido] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const [feito, setFeito] = useState('')
  const invalido = !nome.trim() || !apelido.trim() || !whatsappValido(whatsapp)

  async function aoEnviar(e) {
    e.preventDefault()
    if (invalido || ocupado) return
    setOcupado(true)
    setErro('')
    setFeito('')
    try {
      const { data, error } = await supabase.functions.invoke('criar-jogador', {
        body: { nome: nome.trim(), apelido: apelido.trim(), whatsapp },
      })
      if (error || data?.erro) throw new Error(await mensagemDaFuncao(error, data))
      limparCache()
      avisar('Jogador cadastrado!')
      setFeito(`Jogador cadastrado: ${apelido.trim()}. Gere o convite na lista abaixo.`)
      setNome('')
      setApelido('')
      setWhatsapp('')
      aoCadastrar()
    } catch (e2) {
      setErro(e2.message)
    } finally {
      setOcupado(false)
    }
  }

  return (
    <form onSubmit={aoEnviar} className="space-y-2 rounded-xl border border-slate-800 bg-slate-900 p-3">
      <h4 className="font-display text-base font-bold tracking-wide uppercase">Novo jogador</h4>
      <label className="block text-sm">
        Nome completo
        <input className={campo} value={nome} onChange={(e) => setNome(e.target.value)} maxLength={80} autoComplete="off" />
      </label>
      <label className="block text-sm">
        Apelido
        <input className={campo} value={apelido} onChange={(e) => setApelido(e.target.value)} maxLength={30} autoComplete="off" />
      </label>
      <label className="block text-sm">
        WhatsApp
        <input
          className={campo}
          type="tel"
          inputMode="tel"
          placeholder="(74) 99999-9999"
          value={whatsapp}
          onChange={(e) => setWhatsapp(mascararWhatsapp(e.target.value))}
          autoComplete="off"
        />
      </label>
      <button type="submit" disabled={ocupado || invalido} className={botaoPrincipal}>
        {ocupado ? 'Aguarde…' : 'Cadastrar jogador'}
      </button>
      <Erro texto={erro} />
      {feito && <p role="status" className="text-sm text-emerald-400">{feito}</p>}
    </form>
  )
}

const estiloStatus = {
  sem_convite: ['Sem convite', 'bg-slate-800 text-slate-300'],
  pendente: ['Convite pendente', 'bg-amber-950 text-amber-300'],
  expirado: ['Convite expirado', 'bg-slate-800 text-slate-400'],
  cancelado: ['Convite cancelado', 'bg-slate-800 text-slate-400'],
}

function Jogador({ j, aoMudar }) {
  const avisar = useToast()
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const [aberto, setAberto] = useState(null) // link do WhatsApp gerado agora (se o navegador bloqueou)
  const pendente = j.convite_status === 'pendente' && j.token
  const [rotulo, classe] = estiloStatus[j.convite_status] ?? [j.convite_status, 'bg-slate-800 text-slate-300']

  async function gerar() {
    if (pendente && !(await confirmar(`Gerar um novo convite para ${j.apelido}? O link atual deixa de valer.`))) return
    if (ocupado) return
    setOcupado(true)
    setErro('')
    try {
      const { data, error } = await supabase.rpc('admin_gerar_convite_jogador', { p_perfil: j.perfil_id })
      if (error) throw error
      const link = linkWhatsapp(data.whatsapp, data.apelido ?? j.apelido, data.token)
      setAberto(link)
      limparCache()
      avisar('Convite gerado!')
      window.open(link, '_blank', 'noopener')
      aoMudar()
    } catch (e) {
      setErro(traduzirErro(e))
    } finally {
      setOcupado(false)
    }
  }

  async function cancelar() {
    if (!(await confirmar(`Cancelar o convite de ${j.apelido}?`))) return
    setOcupado(true)
    setErro('')
    try {
      const { error } = await supabase.rpc('admin_cancelar_convite', { p_id: j.convite_id })
      if (error) throw error
      limparCache()
      avisar('Convite cancelado.')
      setAberto(null)
      aoMudar()
    } catch (e) {
      setErro(traduzirErro(e))
    } finally {
      setOcupado(false)
    }
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(linkDoConvite(j.token))
      avisar('Link copiado!')
    } catch {
      avisar('Não foi possível copiar. Use o botão de WhatsApp.', 'erro')
    }
  }

  return (
    <li className="rounded-xl border border-slate-800 bg-slate-900 p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold break-words">{j.apelido}</p>
          <p className="text-xs break-words text-slate-400">{j.nome_completo}</p>
          <p className="text-xs text-slate-500">{formatarWhatsapp(j.whatsapp)} · carteira {moeda(j.saldo_carteira)}</p>
        </div>
        <span className={`shrink-0 rounded px-1.5 py-0.5 text-xs font-semibold ${classe}`}>{rotulo}</span>
      </div>
      <p className="mt-1 text-xs text-slate-500">
        Cadastrado em {dataHoraLocal(j.criado_em)}
        {pendente && j.convite_expira_em && ` · convite expira em ${dataHoraLocal(j.convite_expira_em)}`}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {pendente ? (
          <>
            <a href={linkWhatsapp(j.whatsapp, j.apelido, j.token)} target="_blank" rel="noopener noreferrer" className={botao}>Reenviar pelo WhatsApp</a>
            <button type="button" onClick={copiar} className={botao}>Copiar link</button>
            <button type="button" disabled={ocupado} onClick={gerar} className={botao}>Novo convite</button>
            <button type="button" disabled={ocupado} onClick={cancelar} className={`${botao} text-red-300`}>Cancelar convite</button>
          </>
        ) : (
          <button type="button" disabled={ocupado} onClick={gerar} className={`${botao} border-emerald-500 text-emerald-400`}>
            {ocupado ? 'Aguarde…' : 'Gerar convite'}
          </button>
        )}
      </div>
      {aberto && (
        <a href={aberto} target="_blank" rel="noopener noreferrer" className="mt-2 block rounded-lg border border-emerald-500 py-2.5 text-center text-sm font-semibold text-emerald-400">
          Abrir WhatsApp
        </a>
      )}
      <Erro texto={erro} />
    </li>
  )
}

export default function Convites() {
  return (
    <Secao consulta={buscar}>
      {({ pendentes, aceitos }, recarregar) => (
        <>
          <Formulario aoCadastrar={recarregar} />
          <SectionTitle>Jogadores cadastrados (aguardando ativação)</SectionTitle>
          {pendentes.length === 0 ? (
            <EmptyState>Nenhum jogador aguardando ativação</EmptyState>
          ) : (
            <ul className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">
              {pendentes.map((j) => (
                <Jogador key={j.perfil_id} j={j} aoMudar={recarregar} />
              ))}
            </ul>
          )}
          {aceitos.length > 0 && (
            <details className="mt-4 rounded-xl border border-slate-800 bg-slate-900 p-3 text-sm">
              <summary className="cursor-pointer font-medium text-slate-300">Convites aceitos ({aceitos.length})</summary>
              <ul className="mt-2 space-y-1 text-xs text-slate-400">
                {aceitos.map((c) => (
                  <li key={c.id}>
                    {c.apelido} · {formatarWhatsapp(c.whatsapp)} · {c.usado_em ? dataHoraLocal(c.usado_em) : '—'}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </Secao>
  )
}
