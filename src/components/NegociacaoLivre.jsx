import { useCallback, useRef, useState } from 'react'
import { useToast } from '../contexts/toast.js'
import { limparCache } from '../lib/cache.js'
import { exigir } from '../lib/dados.js'
import { traduzirErro } from '../lib/erros.js'
import { formatarPrazo, moeda } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { lerValor } from '../lib/valores.js'
import CampoValor from './CampoValor.jsx'
import { Carregando, Erro } from './Estado.jsx'

const MIN_DIAS = 30
const MAX_DIAS = 1825

const pedido = (c) => `salário ${moeda(c.salario_min)} /mês e luvas ${moeda(c.luvas_min)}`

function Aviso({ cor, children }) {
  const cores = {
    vermelho: 'border-red-800 bg-red-950/50 text-red-300',
    ambar: 'border-amber-800 bg-amber-950/50 text-amber-300',
  }
  return <p className={`rounded-lg border px-3 py-2 text-sm break-words ${cores[cor]}`}>{children}</p>
}

function Formulario({ jogador, meuClube, iniciais, aoConcluir }) {
  const avisar = useToast()
  const [condicoes, setCondicoes] = useState(iniciais)
  const [salario, setSalario] = useState(String(iniciais.salario_min))
  const [luvas, setLuvas] = useState(String(iniciais.luvas_min))
  const [dias, setDias] = useState('672')
  const [resposta, setResposta] = useState(null) // 'contra' | 'recusa'
  const [ocupado, setOcupado] = useState(false)
  const emAndamento = useRef(false) // impede toque duplo

  const valorSalario = lerValor(salario)
  const valorLuvas = lerValor(luvas)
  const numeroDias = Number(dias)
  const diasValidos = Number.isInteger(numeroDias) && numeroDias >= MIN_DIAS && numeroDias <= MAX_DIAS
  const saldo = Number(meuClube.saldo)
  const semCaixa = valorLuvas !== null && valorLuvas > saldo
  const podeEnviar = !ocupado && valorSalario !== null && valorLuvas !== null && diasValidos && !semCaixa

  async function enviar(e) {
    e.preventDefault()
    if (!podeEnviar || emAndamento.current) return
    emAndamento.current = true
    setOcupado(true)
    setResposta(null)
    try {
      const r = exigir(
        await supabase.rpc('contratar_agente_livre', {
          p_jogador: jogador.id,
          p_clube: meuClube.id,
          p_salario: valorSalario,
          p_luvas: valorLuvas,
          p_dias: numeroDias,
        }),
      )
      if (r.condicoes) setCondicoes(r.condicoes)
      if (r.resultado === 'contra' || r.resultado === 'recusa') {
        setResposta(r.resultado)
      } else {
        // Proposta fica pendente na janela; aoConcluir fecha a ficha e recarrega o Mercado (e as Negociações)
        limparCache()
        avisar('Proposta enviada. O jogador responde em até 30 dias da liga.')
        aoConcluir()
      }
    } catch (erro) {
      avisar(traduzirErro(erro), 'erro')
    } finally {
      emAndamento.current = false
      setOcupado(false)
    }
  }

  function usarPedido() {
    setSalario(String(condicoes.salario_min))
    setLuvas(String(condicoes.luvas_min))
    setResposta(null)
  }

  return (
    <form onSubmit={enviar} className="space-y-3">
      <p className="rounded-lg bg-slate-900 p-3 text-sm break-words">O jogador pede {pedido(condicoes)}.</p>
      <p className="text-sm text-slate-400">
        Saldo do clube: <span className="font-semibold text-success-400">{moeda(saldo)}</span>
      </p>
      {Number(condicoes.luvas_min) > saldo && <Aviso cor="vermelho">Seu caixa não cobre as luvas que ele pede.</Aviso>}

      <CampoValor rotulo="Salário oferecido /mês" valor={salario} aoMudar={setSalario} />
      <CampoValor rotulo="Luvas (pagas uma vez, na assinatura)" valor={luvas} aoMudar={setLuvas} />
      {semCaixa && <Aviso cor="vermelho">As luvas oferecidas passam do caixa do clube.</Aviso>}

      <label className="block text-sm text-slate-300">
        Duração (dias da liga)
        <input
          type="number"
          inputMode="numeric"
          min={MIN_DIAS}
          max={MAX_DIAS}
          step={1}
          required
          value={dias}
          onChange={(e) => setDias(e.target.value)}
          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400"
        />
        <span className="mt-1 block text-xs text-slate-500">
          {diasValidos ? `= ${formatarPrazo(numeroDias)} · ` : ''}de {MIN_DIAS} a {MAX_DIAS} dias
        </span>
      </label>

      <div aria-live="polite" className="space-y-2">
        {resposta === 'contra' && (
          <>
            <Aviso cor="ambar">Quero mais: {pedido(condicoes)}.</Aviso>
            <button type="button" onClick={usarPedido} className="w-full rounded-lg border border-slate-700 py-2.5 text-sm font-semibold">
              Usar esses valores
            </button>
          </>
        )}
        {resposta === 'recusa' && <Aviso cor="vermelho">Recusei. Não quero jogar neste clube.</Aviso>}
      </div>

      <button type="submit" disabled={!podeEnviar} className="min-h-12 w-full rounded-lg bg-emerald-500 py-3 font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40">
        {ocupado ? 'Aguarde…' : 'Fazer oferta'}
      </button>
      <p className="text-xs text-slate-500">
        Seu clube vai disputar com outros. O jogador responde em até 30 dias da liga. As luvas só são cobradas se você for o escolhido. Salário e luvas acima do mínimo aumentam suas chances.
      </p>
    </form>
  )
}

export default function NegociacaoLivre({ jogador, meuClube, aoConcluir }) {
  const buscar = useCallback(
    () => supabase.rpc('condicoes_agente_livre', { p_jogador: jogador.id, p_clube: meuClube.id }),
    [jogador.id, meuClube.id],
  )
  const { dados, erro, carregando, recarregar } = useConsulta(buscar)

  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />
  if (dados.recusa) return <Aviso cor="vermelho">O jogador não quer jogar neste clube.</Aviso>

  return <Formulario jogador={jogador} meuClube={meuClube} iniciais={dados} aoConcluir={aoConcluir} />
}
