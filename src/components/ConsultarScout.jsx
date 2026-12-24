import { Search } from 'lucide-react'
import { useCallback, useState } from 'react'
import { moeda } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'

const estimativas = {
  cresce: (s) => `Pode chegar a ${s.min} a ${s.max} de nota.`,
  auge: () => 'Está no auge: deve manter a nota por enquanto.',
  cai: () => 'Já passou do auge: a nota tende a cair.',
}

// Conselho de venda: quem a comissão já indicou vale pelo mínimo dela; os outros, pela fase e pelo preço
function conselhoDeVenda({ scout, indicado, nota, valor, mercado }) {
  if (indicado) {
    return valor >= Number(indicado.minimo)
      ? ['Pode vender', `A comissão já indicava vender a partir de ${moeda(indicado.minimo)}.`, 'text-success-400']
      : ['Peça mais', `A comissão indica vender, mas a partir de ${moeda(indicado.minimo)}.`, 'text-amber-300']
  }
  const vaiCrescer = scout.fase === 'cresce' && (Number(scout.min) + Number(scout.max)) / 2 >= nota + 2
  const alvo = mercado * (vaiCrescer ? 1.3 : scout.fase === 'cai' ? 0.85 : 1.1)
  if (valor >= alvo) return ['Pode vender', vaiCrescer ? 'Ele ainda cresce, mas a oferta paga bem por isso.' : 'O preço é bom para o momento dele.', 'text-success-400']
  return [
    vaiCrescer ? 'Eu seguraria' : 'Peça mais',
    `${vaiCrescer ? 'Ele ainda deve crescer, e a comissão não o indicou para venda.' : 'A oferta está baixa para o que ele rende.'} Só venderia a partir de ${moeda(Math.round(alvo / 10000) * 10000)}.`,
    'text-amber-300',
  ]
}

function Resposta({ jogador, valor }) {
  const buscar = useCallback(async () => {
    const [scout, comissao] = await Promise.all([
      supabase.rpc('scout_jogador', { p_jogador: jogador.id }),
      valor == null ? {} : supabase.rpc('comissao_negociar'), // se falhar, só não usa a indicação
    ])
    return { data: { scout: scout.data, indicado: comissao.data?.lista?.find((j) => j.id === jogador.id) }, error: scout.error }
  }, [jogador.id, valor])
  const { dados, erro } = useConsulta(buscar)

  if (erro) return <p className="text-sm text-amber-300">O scout não respondeu. Tente de novo.</p>
  if (!dados) return <p className="text-sm text-slate-400">Consultando…</p>
  const { scout, indicado } = dados
  if (!scout?.ativo || scout.sem) return <p className="text-sm text-amber-300">Seu clube está sem scout. Contrate um na Comissão técnica.</p>
  const [titulo, motivo, cor] = valor == null ? [] : conselhoDeVenda({ scout, indicado, nota: Number(jogador.nota), valor: Number(valor), mercado: Number(jogador.valor) })
  return (
    <>
      {titulo && <p className={`text-base font-bold ${cor}`}>{titulo}</p>}
      {motivo && <p className="text-sm text-slate-200">{motivo}</p>}
      <p className="text-sm text-slate-300">{estimativas[scout.fase]?.(scout)}</p>
      {scout.scout && <p className="text-xs text-slate-500">Opinião de {scout.scout}. O scout pode errar.</p>}
    </>
  )
}

// Botão na proposta. valor: oferta de compra pelo meu jogador; sem valor (empréstimo), só a estimativa
export default function ConsultarScout({ jogador, valor }) {
  const [aberto, setAberto] = useState(false)
  if (!aberto) {
    return (
      <button type="button" onClick={() => setAberto(true)} className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-sky-700 bg-sky-950 text-sm font-semibold text-sky-300">
        <Search aria-hidden="true" className="size-4" />
        Consultar scout
      </button>
    )
  }
  return (
    <div aria-live="polite" className="mt-3 space-y-1 rounded-lg border border-sky-700 bg-sky-950 p-3">
      <Resposta jogador={jogador} valor={valor} />
    </div>
  )
}
