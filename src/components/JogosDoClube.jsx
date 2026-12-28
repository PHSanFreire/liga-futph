import { useCallback, useState } from 'react'
import { comRotuloDeCopa } from '../lib/copas.js'
import { exigir } from '../lib/dados.js'
import { colunasDoCartao, jogada } from '../lib/partidas.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import CartaoPartida from './CartaoPartida.jsx'
import { Carregando, Erro } from './Estado.jsx'
import SectionTitle from './ui/SectionTitle.jsx'
import Tabs from './ui/Tabs.jsx'

const DE_INICIO = 5
const POR_VEZ = 10

function rotulo(p) {
  if (p.copa_id) return p
  if (p.fase === 'playoff') return { ...p, rotulo: `Playoff de acesso · ${p.perna === 1 ? 'Ida' : 'Volta'}` }
  return { ...p, rotulo: `Liga · Rodada ${p.rodada}` }
}

const saldoDe = (p, clubeId) => (p.mandante_id === clubeId ? 1 : -1) * (p.gols_mandante - p.gols_visitante)

// Todos os jogos do clube na temporada (umas 50 linhas, buscadas de uma vez): 5 à vista e o resto em "Ver mais"
export default function JogosDoClube({ clubeId, temporadaId, nomes, className = '' }) {
  const [aba, setAba] = useState('jogados')
  const [quantos, setQuantos] = useState(DE_INICIO)
  const buscar = useCallback(async () => {
    const partidas = exigir(
      await supabase
        .from('partidas')
        .select(colunasDoCartao)
        .eq('temporada_id', temporadaId)
        .or(`mandante_id.eq.${clubeId},visitante_id.eq.${clubeId}`)
        .order('agendada_para')
        .order('id'),
    )
    return { data: (await comRotuloDeCopa(partidas)).map(rotulo) }
  }, [clubeId, temporadaId])
  const { dados, erro, recarregar } = useConsulta(buscar, { manter: true, guardar: `jogos-${temporadaId}-${clubeId}` })

  const jogados = (dados ?? []).filter(jogada).reverse() // o mais recente primeiro
  const proximos = (dados ?? []).filter((p) => p.status === 'agendada')
  const lista = aba === 'jogados' ? jogados : proximos
  const contar = (teste) => jogados.filter((p) => teste(saldoDe(p, clubeId))).length

  function trocar(nova) {
    setAba(nova)
    setQuantos(DE_INICIO)
  }

  return (
    <section className={className}>
      <SectionTitle className="mb-2">Jogos do meu time</SectionTitle>
      {!dados ? (
        erro ? <Erro erro={erro} aoTentar={recarregar} /> : <Carregando />
      ) : (
        <>
          {jogados.length > 0 && (
            <p className="mb-2 text-sm text-slate-400">
              Na temporada: <b className="text-success-400">{contar((s) => s > 0)} {contar((s) => s > 0) === 1 ? 'vitória' : 'vitórias'}</b>, {contar((s) => s === 0)} {contar((s) => s === 0) === 1 ? 'empate' : 'empates'} e{' '}
              <b className="text-red-400">{contar((s) => s < 0)} {contar((s) => s < 0) === 1 ? 'derrota' : 'derrotas'}</b>
            </p>
          )}
          <Tabs opcoes={[['jogados', `Já jogados (${jogados.length})`], ['proximos', `Próximos (${proximos.length})`]]} ativa={aba} aoMudar={trocar} className="mb-2" />
          {lista.length === 0 ? (
            <p className="rounded-xl border border-slate-800 bg-slate-900 p-3 text-sm text-slate-400">{aba === 'jogados' ? 'Nenhum jogo disputado ainda.' : 'Nenhum jogo marcado.'}</p>
          ) : (
            <ul className="space-y-2 lg:grid lg:grid-cols-2 lg:items-start lg:gap-3 lg:space-y-0">
              {lista.slice(0, quantos).map((p) => (
                <CartaoPartida key={p.id} partida={p} nomes={nomes} resultadoDe={clubeId} />
              ))}
            </ul>
          )}
          {lista.length > quantos && (
            <button type="button" onClick={() => setQuantos((q) => q + POR_VEZ)} className="mt-3 min-h-11 w-full rounded-lg border border-slate-700 text-sm font-semibold text-emerald-400">
              Ver mais ({lista.length - quantos})
            </button>
          )}
        </>
      )}
    </section>
  )
}
