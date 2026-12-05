import { useRef, useState } from 'react'
import { useToast } from '../../contexts/toast.js'
import { exigir } from '../../lib/dados.js'
import { traduzirErro } from '../../lib/erros.js'
import { limparCacheClubes } from '../../lib/listaClubes.js'
import { supabase } from '../../lib/supabase.js'
import { botao, Secao } from './comum.jsx'

const fases = { grupos: 'Fase de grupos', playoffs: 'Playoffs', encerrada: 'Encerrada' }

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

// Fora do componente: continua valendo se o admin sair da tela e voltar no meio da simulação
let simulando = false

function Painel({ temporada, agendadas, recarregar, atualizando }) {
  const avisar = useToast()
  const [progresso, setProgresso] = useState(null)
  const [resultado, setResultado] = useState(null)
  const emAndamento = useRef(false)

  async function simular(rodadas) {
    if (emAndamento.current) return
    if (simulando) {
      avisar('Já existe uma simulação em andamento.', 'erro')
      return
    }
    const pergunta = rodadas === 1 ? 'Simular a próxima rodada agora?' : `Simular ${rodadas} rodadas agora?`
    if (!window.confirm(`${pergunta} Vale para todas as divisões e não dá para desfazer.`)) return

    emAndamento.current = true
    simulando = true
    setResultado(null)
    let total = 0
    try {
      // Uma rodada por chamada: o banco corta chamadas com mais de 8s, e várias rodadas
      // juntas passariam disso (e nada seria salvo)
      for (let i = 1; i <= rodadas; i++) {
        setProgresso(rodadas === 1 ? 'Simulando…' : `Simulando rodada ${i} de ${rodadas}…`)
        total += Number(exigir(await supabase.rpc('admin_adiantar_rodada', { p_rodadas: 1 })))
      }
      const mensagem = `${total} jogos simulados.`
      setResultado({ mensagem })
      avisar(mensagem)
    } catch (e) {
      const mensagem = `${traduzirErro(e)} (${total} jogos simulados antes do erro)`
      setResultado({ mensagem, falhou: true })
      avisar(mensagem, 'erro')
    } finally {
      emAndamento.current = false
      simulando = false
      setProgresso(null)
      limparCacheClubes()
      // Também depois de erro: parte das rodadas pode ter sido salva
      recarregar()
    }
  }

  const bloqueado = progresso !== null || atualizando || !temporada

  return (
    <>
      <p className="mt-1 text-xs text-slate-400">
        {temporada
          ? `${temporada.nome} · ${fases[temporada.fase] ?? temporada.fase} · ${agendadas} partidas agendadas`
          : 'Não há temporada ativa.'}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" disabled={bloqueado} onClick={() => simular(1)} className={botao}>Simular próxima rodada</button>
        <button type="button" disabled={bloqueado} onClick={() => simular(5)} className={botao}>Simular 5 rodadas</button>
      </div>
      <div aria-live="polite">
        {progresso && <p className="mt-2 text-xs text-amber-300">{progresso}</p>}
        {resultado && (
          <p className={`mt-2 text-xs break-words ${resultado.falhou ? 'text-red-300' : 'text-emerald-400'}`}>{resultado.mensagem}</p>
        )}
      </div>
    </>
  )
}

// A tela Liga busca os dados de novo sempre que é aberta, então já mostra os resultados novos
export default function AdiantarJogos() {
  return (
    <div className="mb-3 rounded-xl border border-slate-800 bg-slate-900 p-3">
      <h3 className="font-semibold">Adiantar jogos</h3>
      <Secao consulta={buscarSituacao}>
        {(dados, recarregar, atualizando) => <Painel {...dados} recarregar={recarregar} atualizando={atualizando} />}
      </Secao>
    </div>
  )
}
