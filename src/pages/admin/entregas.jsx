import { useState } from 'react'
import CampoValor from '../../components/CampoValor.jsx'
import { useToast } from '../../contexts/toast.js'
import { useRpc } from '../../hooks/useRpc.js'
import { confirmar } from '../../lib/confirmar.js'
import { moeda, qtdRake } from '../../lib/formato.js'
import { EVENTO_CARTEIRA, lerRake } from '../../lib/rake.js'
import { lerValor } from '../../lib/valores.js'
import { botaoPrincipal, campo } from './comum.jsx'

const Alerta = ({ children }) => (children ? <p role="alert" className="rounded-lg border border-red-900 bg-red-950/50 p-2 text-sm break-words text-red-300">{children}</p> : null)

function Motivo({ valor, aoMudar }) {
  return (
    <label className="block text-sm text-slate-300">
      Motivo (opcional)
      <input type="text" maxLength={120} value={valor} onChange={(e) => aoMudar(e.target.value)} className={campo} />
    </label>
  )
}

const avisarCabecalho = () => window.dispatchEvent(new Event(EVENTO_CARTEIRA))

// Dá Eurofic da reserva para um ou vários jogadores, o mesmo valor para cada um.
// usuario: só ele; sem usuario, mostra a lista para marcar
export function DarEurofic({ usuario, jogadores = [], reserva, aoConcluir }) {
  const avisar = useToast()
  const { ocupado, erro, chamar } = useRpc()
  const [marcados, setMarcados] = useState(() => new Set(usuario ? [usuario.perfil_id] : []))
  const [texto, setTexto] = useState('')
  const [motivo, setMotivo] = useState('')
  const valor = lerValor(texto)
  const total = (valor ?? 0) * marcados.size
  const passou = total > Number(reserva)
  const invalido = !valor || marcados.size === 0 || passou
  const todos = jogadores.length > 0 && jogadores.every((j) => marcados.has(j.perfil_id))

  const marcar = (id) =>
    setMarcados((antes) => {
      const novo = new Set(antes)
      if (!novo.delete(id)) novo.add(id)
      return novo
    })

  async function enviar(e) {
    e.preventDefault()
    if (invalido) return
    const quem = usuario ? usuario.apelido : marcados.size === 1 ? jogadores.find((j) => marcados.has(j.perfil_id)).apelido : `cada um dos ${marcados.size} jogadores (total ${moeda(total)})`
    if (!(await confirmar(`Dar ${moeda(valor)} para ${quem}? Sai da reserva e entra na carteira.`))) return
    const r = await chamar('admin_eurofic_entregar', { p_perfis: [...marcados], p_valor: valor, p_motivo: motivo.trim() || null })
    if (!r) return
    avisar(`Entregue! A reserva ficou com ${moeda(r.data.reserva)}.`)
    avisarCabecalho()
    aoConcluir()
  }

  return (
    <form onSubmit={enviar} className="space-y-3">
      <p className="text-sm text-slate-400">
        Entra direto na carteira{usuario ? ` de ${usuario.apelido}` : ''}, sem passar pela cotação do rake: o mesmo valor compra a mesma coisa para todos. Só pode virar rake depois do prazo da trava. Na reserva: <b className="text-slate-200">{moeda(reserva)}</b>.
      </p>
      {!usuario && (
        <fieldset>
          <legend className="mb-1 flex w-full items-center justify-between text-sm text-slate-300">
            Quem recebe
            <button type="button" onClick={() => setMarcados(new Set(todos ? [] : jogadores.map((j) => j.perfil_id)))} className="min-h-9 text-xs font-semibold text-emerald-400">
              {todos ? 'Desmarcar todos' : 'Marcar todos'}
            </button>
          </legend>
          <ul className="max-h-56 divide-y divide-slate-800 overflow-y-auto rounded-xl border border-slate-800 bg-slate-900">
            {jogadores.map((j) => (
              <li key={j.perfil_id}>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 px-3 text-sm">
                  <input type="checkbox" checked={marcados.has(j.perfil_id)} onChange={() => marcar(j.perfil_id)} className="size-4 shrink-0 accent-emerald-500" />
                  <span className="min-w-0 flex-1 truncate">{j.apelido}</span>
                  <span className="shrink-0 text-xs text-slate-400">{j.clube_nome ?? 'sem clube'}</span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
      )}
      <CampoValor rotulo={usuario ? 'Eurofic' : 'Eurofic para cada um'} valor={texto} aoMudar={setTexto} />
      {marcados.size > 1 && valor > 0 && <p className="text-sm text-slate-300">Total: <b>{moeda(total)}</b> para {marcados.size} jogadores</p>}
      {passou && <p className="text-sm text-amber-300">A reserva não cobre esse total.</p>}
      <Motivo valor={motivo} aoMudar={setMotivo} />
      <button type="submit" disabled={ocupado || invalido} className={botaoPrincipal}>{ocupado ? 'Aguarde…' : 'Dar Eurofic'}</button>
      <Alerta>{erro}</Alerta>
    </form>
  )
}

// Tira Eurofic da carteira do jogador e devolve à reserva
export function RetirarEurofic({ usuario, aoConcluir }) {
  const avisar = useToast()
  const { ocupado, erro, chamar } = useRpc()
  const [texto, setTexto] = useState('')
  const [motivo, setMotivo] = useState('')
  const valor = lerValor(texto)
  const passou = valor > Number(usuario.saldo)

  async function enviar(e) {
    e.preventDefault()
    if (!valor || passou) return
    if (!(await confirmar(`Retirar ${moeda(valor)} da carteira de ${usuario.apelido}? Volta para a reserva.`, { perigo: true }))) return
    const r = await chamar('admin_eurofic_retirar', { p_perfil: usuario.perfil_id, p_valor: valor, p_motivo: motivo.trim() || null })
    if (!r) return
    avisar(`Retirado. A carteira dele ficou com ${moeda(r.data.saldo)}.`)
    avisarCabecalho()
    aoConcluir()
  }

  return (
    <form onSubmit={enviar} className="space-y-3">
      <p className="text-sm text-slate-400">
        Na carteira de {usuario.apelido}: <b className="text-slate-200">{moeda(usuario.saldo)}</b>. O que já foi gasto na compra do clube não volta por aqui.
      </p>
      <CampoValor rotulo="Eurofic a retirar" valor={texto} aoMudar={setTexto} />
      {passou && <p className="text-sm text-amber-300">Ele não tem tudo isso na carteira.</p>}
      <Motivo valor={motivo} aoMudar={setMotivo} />
      <button type="submit" disabled={ocupado || !valor || passou} className={botaoPrincipal}>{ocupado ? 'Aguarde…' : 'Retirar Eurofic'}</button>
      <Alerta>{erro}</Alerta>
    </form>
  )
}

export function ReforcarReserva({ reserva, aoConcluir }) {
  const avisar = useToast()
  const { ocupado, erro, chamar } = useRpc()
  const [texto, setTexto] = useState('')
  const valor = lerValor(texto)

  async function enviar(e) {
    e.preventDefault()
    if (!valor) return
    if (!(await confirmar(`Colocar mais ${moeda(valor)} na reserva?`))) return
    const r = await chamar('admin_reserva_reforcar', { p_valor: valor, p_motivo: null })
    if (!r) return
    avisar(`A reserva ficou com ${moeda(r.data.reserva)}.`)
    aoConcluir()
  }

  return (
    <form onSubmit={enviar} className="space-y-3">
      <p className="text-sm text-slate-400">Hoje a reserva tem <b className="text-slate-200">{moeda(reserva)}</b>. Quanto mais Eurofic circular, mais caros os clubes e jogadores tendem a ficar.</p>
      <CampoValor rotulo="Eurofic a colocar" valor={texto} aoMudar={setTexto} />
      <button type="submit" disabled={ocupado || !valor} className={botaoPrincipal}>{ocupado ? 'Aguarde…' : 'Colocar na reserva'}</button>
      <Alerta>{erro}</Alerta>
    </form>
  )
}

// tipo: 'deposito' | 'saque'
export function MexerRake({ tipo, usuario, aoConcluir }) {
  const avisar = useToast()
  const { ocupado, erro, chamar } = useRpc()
  const [texto, setTexto] = useState('')
  const [motivo, setMotivo] = useState('')
  const saque = tipo === 'saque'
  const rake = lerRake(texto)
  const invalido = rake === null || rake <= 0

  async function enviar(e) {
    e.preventDefault()
    if (invalido) return
    const pergunta = saque
      ? `Retirar ${qtdRake(rake)} rake de ${usuario.apelido}? Sai do saldo dele.`
      : `Dar ${qtdRake(rake)} rake para ${usuario.apelido}? Ele troca por Eurofic sozinho.`
    if (!(await confirmar(pergunta))) return
    const r = await chamar(saque ? 'admin_rake_saque' : 'admin_rake_deposito', { p_perfil: usuario.perfil_id, p_rake: rake, p_motivo: motivo.trim() || null })
    if (!r) return
    avisar(`${saque ? 'Retirado' : 'Entregue'}. Saldo dele em rake: ${qtdRake(r.data?.rake_saldo)}.`)
    avisarCabecalho()
    aoConcluir()
  }

  return (
    <form onSubmit={enviar} className="space-y-3">
      <p className="text-sm text-slate-400">
        {usuario.apelido} tem <b className="text-slate-200">{qtdRake(usuario.rake_saldo)} rake</b>.
        {!saque && ' Quem converte primeiro compra mais Eurofic. Para dar o mesmo poder de compra a todos, use Dar Eurofic.'}
      </p>
      <label className="block text-sm text-slate-300">
        Rake {saque ? 'a retirar' : 'a dar'}
        <input type="text" inputMode="decimal" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ex.: 10 ou 0,5" className={campo} />
        {texto !== '' && rake === null && <span className="mt-1 block text-xs text-amber-300">Valor não reconhecido (até 4 casas decimais).</span>}
      </label>
      <Motivo valor={motivo} aoMudar={setMotivo} />
      <button type="submit" disabled={ocupado || invalido} className={botaoPrincipal}>{ocupado ? 'Aguarde…' : saque ? 'Retirar rake' : 'Dar rake'}</button>
      <Alerta>{erro}</Alerta>
    </form>
  )
}
