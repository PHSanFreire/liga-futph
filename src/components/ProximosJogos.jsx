import { useCallback, useState } from 'react'
import { useLiga } from '../contexts/liga.js'
import { comRotuloDeCopa } from '../lib/copas.js'
import { buscarProximos } from '../lib/partidas.js'
import { useConsulta } from '../lib/useConsulta.js'
import { Carregando, Erro } from './Estado.jsx'
import PartidasPorDia from './PartidasPorDia.jsx'
import SectionTitle from '../components/ui/SectionTitle.jsx'
import Tabs from './ui/Tabs.jsx'

const caixa = 'rounded-xl border border-slate-800 bg-slate-900 p-3 text-sm text-slate-500'
const QUANTOS = 5

// Próximos jogos de um clube, com um filtro por competição dele.
// nomes: Map clube_id -> nome; liga: nome da liga do clube; copas: [{ id, nome }] em que ele está
export default function ProximosJogos({ clubeId, nomes, liga, copas = [] }) {
  const { hoje, falhou } = useLiga()
  const [filtro, setFiltro] = useState('todas')
  const buscar = useCallback(async () => ({ data: hoje ? await comRotuloDeCopa(await buscarProximos(clubeId, hoje)) : null }), [clubeId, hoje])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar)

  const competicoes = [...(liga ? [['liga', liga]] : []), ...copas.map((c) => [String(c.id), c.nome])]
  const doFiltro = (p) => filtro === 'todas' || (filtro === 'liga' ? !p.copa_id : String(p.copa_id) === filtro)
  // Jogo de liga também ganha rótulo, para a lista dizer de qual competição é cada um
  const rotulado = (p) => {
    if (p.copa_id) return p
    if (p.fase === 'playoff') return { ...p, rotulo: `Playoff de acesso · ${p.perna === 1 ? 'Ida' : 'Volta'}` }
    return { ...p, rotulo: liga }
  }

  let conteudo
  if (!hoje && falhou) conteudo = <p className={caixa}>Data da liga indisponível.</p>
  else if (erro) conteudo = <Erro erro={erro} aoTentar={recarregar} />
  else if (carregando || !dados) conteudo = <Carregando />
  else {
    const jogos = dados.filter(doFiltro).slice(0, QUANTOS).map(rotulado)
    const porId = new Map([...nomes].map(([id, nome]) => [id, { nome }]))
    conteudo = jogos.length === 0 ? <p className={caixa}>Nenhum jogo agendado.</p> : <PartidasPorDia partidas={jogos} nomes={porId} />
  }

  return (
    <>
      <SectionTitle>Próximos jogos</SectionTitle>
      {competicoes.length > 1 && <Tabs opcoes={[['todas', 'Todas'], ...competicoes]} ativa={filtro} aoMudar={setFiltro} className="mb-2" />}
      {conteudo}
    </>
  )
}
