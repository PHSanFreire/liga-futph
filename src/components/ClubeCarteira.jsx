import { useCallback, useEffect, useState } from 'react'
import { useRpc } from '../hooks/useRpc.js'
import { useToast } from '../contexts/toast.js'
import { confirmar } from '../lib/confirmar.js'
import { buscarClubes, exigir } from '../lib/dados.js'
import { moeda } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { lerValor } from '../lib/valores.js'
import CampoValor from './CampoValor.jsx'
import Card from './ui/Card.jsx'
import SectionTitle from './ui/SectionTitle.jsx'

const botaoPrincipal = 'w-full rounded-lg bg-emerald-500 py-3 font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40'
const botaoPerigo = 'w-full rounded-lg border border-red-800 py-3 font-semibold text-red-300 disabled:cursor-not-allowed disabled:opacity-40'

function MsgErro({ texto }) {
  return texto ? <p role="alert" className="mt-2 rounded-lg border border-red-900 bg-red-950/50 p-2 text-sm break-words text-red-300">{texto}</p> : null
}

// O banco diz por quantos dias o clube fica sem poder ser vendido depois da compra ou de um aporte (0 = sem trava)
const textoTrava = (dias) => (dias > 0 ? `O clube só poderá ser vendido ${dias} ${dias === 1 ? 'dia' : 'dias'} depois do aporte.` : '')

function Aporte({ clube, travaDias, aoMudar }) {
  const avisar = useToast()
  const { ocupado, erro, chamar } = useRpc()
  const [texto, setTexto] = useState('')
  const valor = lerValor(texto)
  const invalido = valor === null || valor <= 0

  async function aoEnviar(e) {
    e.preventDefault()
    if (invalido) return
    if (!(await confirmar(`Aportar ${moeda(valor)} (Eurofic) da carteira no caixa do ${clube.nome}? ${textoTrava(travaDias)}`.trim()))) return
    const r = await chamar('aporte_clube', { p_valor: valor })
    if (!r) return
    avisar(`Aporte de ${moeda(valor)} feito no caixa do clube.`)
    setTexto('')
    aoMudar()
  }

  return (
    <form onSubmit={aoEnviar} className="space-y-2">
      <h4 className="font-display text-base font-bold tracking-wide uppercase">Aportar no caixa do clube</h4>
      {travaDias > 0 && <p className="text-xs text-amber-300">{textoTrava(travaDias)}</p>}
      <CampoValor rotulo="Eurofic a aportar" valor={texto} aoMudar={setTexto} dica="Sai da sua carteira e vai para o caixa do clube." />
      <button type="submit" disabled={ocupado || invalido} className={botaoPrincipal}>{ocupado ? 'Aguarde…' : 'Aportar no caixa do clube'}</button>
      <MsgErro texto={erro} />
    </form>
  )
}

const dataHoraCompleta = (instante) =>
  new Date(instante).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })

function VendaMaquina({ clube, est, erroEstimativa, aoMudar }) {
  const avisar = useToast()
  const { ocupado, erro, chamar } = useRpc()
  const bloqueado = est ? est.liberado === false : true

  async function vender() {
    if (!est) return
    const resumo = [
      `Vender o ${est.clube ?? clube.nome} para a máquina?`,
      '',
      `Preço que a máquina paga: ${moeda(est.preco)}`,
      `Valor do elenco: ${moeda(est.valor_elenco)}`,
      `Caixa atual do clube: ${moeda(est.caixa)}`,
      `Caixa do clube depois da venda: ${moeda(est.caixa_padrao_apos_venda)}`,
      '',
      'O preço entra na sua carteira em Eurofic e você fica SEM CLUBE. Não dá para desfazer.',
    ].join('\n')
    if (!(await confirmar(resumo, { perigo: true }))) return
    const r = await chamar('vender_clube_maquina')
    if (!r) return
    avisar(`${r.data?.clube ?? clube.nome} vendido por ${moeda(r.data?.preco)}.`)
    aoMudar()
  }

  return (
    <div className="space-y-2">
      <h4 className="font-display text-base font-bold tracking-wide uppercase">Vender para a máquina</h4>
      {!est && !erroEstimativa && <p className="text-xs text-slate-500">Calculando o preço…</p>}
      {erroEstimativa && !est && <MsgErro texto="Não foi possível calcular o preço da venda. Tente de novo mais tarde." />}
      {est && (
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3 text-sm">
          <p>Preço da máquina: <span className="font-semibold text-success-400">{moeda(est.preco)}</span></p>
          <p className="text-xs text-slate-400">Valor do elenco: {moeda(est.valor_elenco)}</p>
          <p className="text-xs text-slate-400">Caixa atual: {moeda(est.caixa)} · caixa depois da venda: {moeda(est.caixa_padrao_apos_venda)}</p>
        </div>
      )}
      {est && est.liberado === false && (
        <p className="text-xs text-amber-300">Disponível para venda em {est.liberado_em ? dataHoraCompleta(est.liberado_em) : 'data indefinida'}</p>
      )}
      <p className="text-xs text-slate-400">Você fica sem clube e o preço entra na carteira em Eurofic.</p>
      <button type="button" disabled={ocupado || bloqueado} onClick={vender} className={botaoPerigo}>{ocupado ? 'Aguarde…' : 'Vender clube para a máquina'}</button>
      <MsgErro texto={erro} />
    </div>
  )
}

function VendaJogador({ usuarioId, est, aoMudar }) {
  const avisar = useToast()
  const { ocupado, erro, chamar } = useRpc()
  const [candidatos, setCandidatos] = useState(null)
  const [comprador, setComprador] = useState('')
  const [texto, setTexto] = useState('')
  const preco = lerValor(texto)
  const minimo = Number(est?.preco_minimo ?? 0)
  const abaixo = preco !== null && preco > 0 && preco < minimo
  const invalido = !comprador || preco === null || preco <= 0 || abaixo

  useEffect(() => {
    let ativo = true
    async function carregar() {
      try {
        const [{ clubes }, perfis] = await Promise.all([
          buscarClubes(usuarioId),
          supabase.from('perfis').select('id, apelido').order('apelido').then(exigir),
        ])
        const comClube = new Set(clubes.map((c) => c.dono_id).filter(Boolean))
        if (ativo) setCandidatos(perfis.filter((p) => p.id !== usuarioId && !comClube.has(p.id)))
      } catch {
        if (ativo) setCandidatos([])
      }
    }
    carregar()
    return () => {
      ativo = false
    }
  }, [usuarioId])

  async function aoEnviar(e) {
    e.preventDefault()
    if (invalido) return
    const nome = candidatos.find((p) => p.id === comprador)?.apelido
    if (!(await confirmar(`Propor a venda do clube para ${nome} por ${moeda(preco)}? Ele precisa aceitar.`))) return
    const r = await chamar('propor_venda_clube', { p_comprador: comprador, p_preco: preco })
    if (!r) return
    avisar(`Proposta enviada para ${nome}.`)
    setTexto('')
    setComprador('')
    aoMudar()
  }

  return (
    <form onSubmit={aoEnviar} className="space-y-2">
      <h4 className="font-display text-base font-bold tracking-wide uppercase">Vender para outro jogador</h4>
      <label className="block text-sm">
        Comprador (jogadores sem clube)
        <select
          value={comprador}
          onChange={(e) => setComprador(e.target.value)}
          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400"
        >
          <option value="">{candidatos === null ? 'Carregando…' : 'Escolha…'}</option>
          {(candidatos ?? []).map((p) => (
            <option key={p.id} value={p.id}>{p.apelido}</option>
          ))}
        </select>
      </label>
      {candidatos?.length === 0 && <p className="text-xs text-slate-500">Nenhum jogador sem clube no momento.</p>}
      <CampoValor rotulo="Preço (Eurofic)" valor={texto} aoMudar={setTexto} dica="O comprador paga com a carteira dele. Não há preço máximo." />
      {minimo > 0 && (
        <p className={`text-xs ${abaixo ? 'text-amber-300' : 'text-slate-400'}`}>
          Preço mínimo: {moeda(minimo)} ({Number(est.min_pct)}% do que a máquina paga hoje).
        </p>
      )}
      <button type="submit" disabled={ocupado || invalido} className={botaoPrincipal}>{ocupado ? 'Aguarde…' : 'Propor venda'}</button>
      <MsgErro texto={erro} />
    </form>
  )
}

// Aporte e venda do clube (só para quem tem clube)
export default function ClubeCarteira({ clube, usuarioId, versao = 0, aoMudar }) {
  const buscar = useCallback(async () => ({ data: { est: await supabase.rpc('estimar_venda_clube').then(exigir) } }), [versao]) // eslint-disable-line react-hooks/exhaustive-deps
  const { dados, erro } = useConsulta(buscar, { manter: true })
  const est = dados?.est ?? null
  return (
    <>
      <SectionTitle>Caixa e venda do clube</SectionTitle>
      <Card className="space-y-6 p-4">
        <Aporte clube={clube} travaDias={Number(est?.trava_dias ?? 0)} aoMudar={aoMudar} />
        <div className="space-y-6 border-t border-slate-800 pt-4">
          <VendaMaquina clube={clube} est={est} erroEstimativa={erro} aoMudar={aoMudar} />
          <VendaJogador usuarioId={usuarioId} est={est} aoMudar={aoMudar} />
        </div>
      </Card>
    </>
  )
}
