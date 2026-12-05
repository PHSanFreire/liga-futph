import { useCallback } from 'react'
import { useLiga } from '../contexts/liga.js'
import { comRotuloDeCopa } from '../lib/copas.js'
import { buscarProximos } from '../lib/partidas.js'
import { useConsulta } from '../lib/useConsulta.js'
import { Carregando, Erro } from './Estado.jsx'
import PartidasPorDia from './PartidasPorDia.jsx'

const caixa = 'rounded-xl border border-slate-800 bg-slate-900 p-3 text-sm text-slate-500'

// nomes: Map clube_id -> nome
export default function ProximosJogos({ clubeId, nomes }) {
  const { hoje, falhou } = useLiga()
  const buscar = useCallback(async () => ({ data: hoje ? await comRotuloDeCopa(await buscarProximos(clubeId, hoje)) : null }), [clubeId, hoje])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar)

  let conteudo
  if (!hoje && falhou) conteudo = <p className={caixa}>Data da liga indisponível.</p>
  else if (erro) conteudo = <Erro erro={erro} aoTentar={recarregar} />
  else if (carregando || !dados) conteudo = <Carregando />
  else if (dados.length === 0) conteudo = <p className={caixa}>Nenhum jogo agendado.</p>
  else {
    const porId = new Map([...nomes].map(([id, nome]) => [id, { nome }]))
    conteudo = <PartidasPorDia partidas={dados} nomes={porId} />
  }

  return (
    <>
      <h3 className="mt-5 mb-2 font-semibold">Próximos jogos</h3>
      {conteudo}
    </>
  )
}
