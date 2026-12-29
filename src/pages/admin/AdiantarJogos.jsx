import { useRef, useState } from 'react'
import { useLiga } from '../../contexts/liga.js'
import { useToast } from '../../contexts/toast.js'
import { limparCache } from '../../lib/cache.js'
import { confirmar } from '../../lib/confirmar.js'
import { exigir } from '../../lib/dados.js'
import { traduzirErro } from '../../lib/erros.js'
import { data } from '../../lib/formato.js'
import { supabase } from '../../lib/supabase.js'
import { botao, campo, Secao } from './comum.jsx'

const fases = { grupos: 'Fase de grupos', playoffs: 'Playoffs', encerrada: 'Encerrada' }
const ATALHOS = [1, 7, 10, 30]
const MAXIMO = 120

async function buscarSituacao() {
  const temporada = exigir(
    await supabase.from('temporadas').select('id, nome, fase').eq('ativa', true).order('id', { ascending: false }).limit(1).maybeSingle(),
  )
  if (!temporada) return { data: { temporada: null, agendadas: 0 } }

  // head: só conta, sem trazer as linhas (não esbarra no limite de 1000)
  const { count, error } = await supabase
    .from('partidas')
    .select('id', { count: 'exact', head: true })
    .eq('temporada_id', temporada.id)
    .eq('status', 'agendada')
  if (error) throw error
  return { data: { temporada, agendadas: count } }
}

// Fora do componente: continua valendo se o admin sair da tela e voltar no meio do avanço
let avancando = false

// A resposta pode se perder com o banco ainda trabalhando. Antes de dar erro, confere por até 90 s se o dia virou
async function diaVirou(anterior) {
  for (let i = 0; anterior && i < 18; i += 1) {
    await new Promise((pronto) => setTimeout(pronto, 5000))
    const { data: tempo } = await supabase.rpc('liga_tempo')
    const agora = tempo?.data_liga?.slice(0, 10)
    if (agora && agora > anterior) return agora
  }
  return null
}

const textoDias = (n) => `${n} ${n === 1 ? 'dia' : 'dias'}`

function Painel({ temporada, agendadas, recarregar, atualizando }) {
  const avisar = useToast()
  const { hoje, atualizar: atualizarData } = useLiga()
  const [texto, setTexto] = useState('')
  const [progresso, setProgresso] = useState(null)
  const [resultado, setResultado] = useState(null)
  const emAndamento = useRef(false)

  const digitado = Number(texto)
  const valido = Number.isInteger(digitado) && digitado >= 1 && digitado <= MAXIMO

  async function avancar(dias) {
    if (emAndamento.current) return
    if (avancando) {
      avisar('Já existe um avanço em andamento.', 'erro')
      return
    }
    if (!(await confirmar(`Avançar ${textoDias(dias)} no calendário da liga? Não dá para desfazer.`))) return

    emAndamento.current = true
    avancando = true
    setResultado(null)
    let feitos = 0
    let partidas = 0
    let dataAtual = hoje
    try {
      // Um dia por chamada: o banco corta chamadas com mais de 8s, e vários dias de
      // jogos juntos passariam disso (e nada seria salvo)
      while (feitos < dias) {
        setProgresso(`Avançando… dia ${feitos + 1} de ${dias}`)
        const { data: resposta, error } = await supabase.rpc('admin_avancar_dias', { p_dias: 1 })
        if (error) {
          // Erro de regra (sem permissão, por exemplo) não adianta esperar
          if (!/lock timeout|statement timeout|sendo processado|fetch|network|load failed|upstream|gateway/i.test(error.message ?? '')) throw error
          setProgresso(`O banco está terminando o dia ${feitos + 1} de ${dias}…`)
          const virou = await diaVirou(dataAtual)
          if (!virou) throw error
          dataAtual = virou
        } else {
          partidas += Number(resposta.partidas_simuladas)
          dataAtual = resposta.data_liga.slice(0, 10)
        }
        feitos++
      }
      const mensagem = `${partidas} partidas simuladas, data agora ${data(dataAtual)}.`
      setResultado({ mensagem })
      avisar(mensagem)
    } catch (e) {
      const salvo = feitos ? ` Antes do erro: ${textoDias(feitos)}, ${partidas} partidas simuladas, data ${data(dataAtual)}.` : ''
      const mensagem = `${traduzirErro(e)}${salvo}`
      setResultado({ mensagem, falhou: true })
      avisar(mensagem, 'erro')
    } finally {
      // Também depois de erro: parte dos dias pode ter sido salva
      limparCache()
      await atualizarData()
      emAndamento.current = false
      avancando = false
      setProgresso(null)
      recarregar()
    }
  }

  const bloqueado = progresso !== null || atualizando

  function enviar(e) {
    e.preventDefault()
    if (valido && !bloqueado) avancar(digitado)
  }

  return (
    <>
      <p className="mt-1 text-xs text-slate-400">
        {temporada
          ? `${temporada.nome} · ${fases[temporada.fase] ?? temporada.fase} · ${agendadas} partidas agendadas`
          : 'Não há temporada ativa.'}
      </p>

      <div className="mt-3 grid grid-cols-4 gap-2">
        {ATALHOS.map((n) => (
          <button key={n} type="button" disabled={bloqueado} onClick={() => avancar(n)} className={botao}>
            {textoDias(n)}
          </button>
        ))}
      </div>

      <form onSubmit={enviar} className="mt-2 flex items-end gap-2">
        <label className="min-w-0 flex-1 text-xs text-slate-400">
          Quantos dias (1 a {MAXIMO})
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={MAXIMO}
            step={1}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            className={campo}
          />
        </label>
        <button type="submit" disabled={bloqueado || !valido} className={`${botao} py-3`}>Avançar</button>
      </form>

      <div aria-live="polite">
        {progresso && <p className="mt-2 text-xs text-amber-300">{progresso} (não feche o app)</p>}
        {resultado && (
          <p className={`mt-2 text-xs break-words ${resultado.falhou ? 'text-red-300' : 'text-success-400'}`}>{resultado.mensagem}</p>
        )}
      </div>
    </>
  )
}

export default function AdiantarJogos() {
  const { hoje, falhou } = useLiga()

  return (
    <div className="mb-3 rounded-xl border border-slate-800 bg-slate-900 p-3">
      <h3 className="font-semibold">Avançar dias</h3>
      <p className="mt-2 text-xs text-slate-400">Data atual da liga</p>
      <p className="text-3xl font-bold text-emerald-400 tabular-nums">{hoje ? data(hoje) : falhou ? 'indisponível' : '…'}</p>
      <Secao consulta={buscarSituacao}>
        {(dados, recarregar, atualizando) => <Painel {...dados} recarregar={recarregar} atualizando={atualizando} />}
      </Secao>
    </div>
  )
}
