import { useCallback, useRef, useState } from 'react'
import { useLiga } from '../contexts/liga.js'
import { useToast } from '../contexts/toast.js'
import { limparCache } from '../lib/cache.js'
import { exigir } from '../lib/dados.js'
import { traduzirErro } from '../lib/erros.js'
import { moeda, TEMPORADAS_PADRAO } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { lerValor } from '../lib/valores.js'
import CampoValor from './CampoValor.jsx'
import { Carregando, Erro } from './Estado.jsx'
import SeletorTemporadas from './SeletorTemporadas.jsx'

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
  const { hoje } = useLiga()
  const [condicoes, setCondicoes] = useState(iniciais)
  const [salario, setSalario] = useState(String(iniciais.salario_min))
  const [luvas, setLuvas] = useState(String(iniciais.luvas_min))
  const [temporadas, setTemporadas] = useState(TEMPORADAS_PADRAO)
  const [resposta, setResposta] = useState(null) // 'contra' | 'recusa'
  const [ocupado, setOcupado] = useState(false)
  const emAndamento = useRef(false) // impede toque duplo

  const valorSalario = lerValor(salario)
  const valorLuvas = lerValor(luvas)
  const saldo = Number(meuClube.saldo)
  const semCaixa = valorLuvas !== null && valorLuvas > saldo
  const podeEnviar = !ocupado && valorSalario !== null && valorLuvas !== null && Boolean(hoje) && !semCaixa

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
          p_temporadas: Number(temporadas),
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

      <SeletorTemporadas valor={temporadas} aoMudar={setTemporadas} />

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
