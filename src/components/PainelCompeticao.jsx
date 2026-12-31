import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiga } from '../contexts/liga.js'
import { ehContinental, ehPreChampions } from '../lib/copas.js'
import { exigir } from '../lib/dados.js'
import { buscarArtilharia } from '../lib/gols.js'
import { supabase } from '../lib/supabase.js'
import { buscarSerieDoPainel, chaves } from '../lib/telas.js'
import { useConsulta } from '../lib/useConsulta.js'
import { VISTAS } from '../lib/vistas.js'
import Artilharia from './Artilharia.jsx'
import Campeoes from './Campeoes.jsx'
import ChaveamentoCopa from './ChaveamentoCopa.jsx'
import Classificacao from './Classificacao.jsx'
import { ArtilhariaCopa } from './Copa.jsx'
import Desfalques from './Desfalques.jsx'
import Emblema from './Emblema.jsx'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import FaseDeLiga from './FaseDeLiga.jsx'
import JogosRodadas from './JogosRodadas.jsx'
import { ConfrontoDoPlayoff } from './Playoffs.jsx'
import { PremiosDoPainel } from './Premios.jsx'
import Regulamento from './Regulamento.jsx'
import Tabs from './ui/Tabs.jsx'
import VagasContinentais from './VagasContinentais.jsx'

function Serie({ vista, temporada, superligaId, divisao, nomes, meuClubeId, versao }) {
  const nivel = divisao.nivel
  const [rodada, setRodada] = useState(null)
  const buscar = useCallback(async () => ({ data: await buscarSerieDoPainel(temporada.id, superligaId, nivel), versao }), [temporada.id, superligaId, nivel, versao])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar, { manter: true, guardar: chaves.serie(temporada.id, superligaId, nivel) })
  if (carregando) return <Carregando />
  if (!dados) return <Erro erro={erro} aoTentar={recarregar} />

  const comum = { nomes, meuClubeId }
  if (vista === 'jogos') return <JogosRodadas partidas={dados.partidas} pausas={dados.pausas} {...comum} escolhida={rodada} aoEscolher={setRodada} />
  return (
    <>
      <Classificacao encerrada={temporada.fase === 'encerrada'} divisao={divisao} superligaId={superligaId} inscritos={dados.inscritos} linhas={dados.linhas} {...comum} />
      <ConfrontoDoPlayoff className="mt-4" partidas={dados.partidas} {...comum} />
    </>
  )
}

function ArtilhariaDaSerie({ temporadaId, superligaId, nivel, meuClubeId, versao }) {
  const [ordem, setOrdem] = useState('gols')
  const buscar = useCallback(async () => {
    const inscritos = exigir(await supabase.from('temporada_clubes').select('clube_id').eq('temporada_id', temporadaId).eq('superliga_id', superligaId).eq('nivel', nivel))
    return { data: await buscarArtilharia(temporadaId, nivel, inscritos.map((i) => i.clube_id)), versao }
  }, [temporadaId, superligaId, nivel, versao])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar, { manter: true })
  if (carregando) return <Carregando />
  if (!dados) return <Erro erro={erro} aoTentar={recarregar} />
  return <Artilharia listas={dados} ordem={ordem} aoMudarOrdem={setOrdem} meuClubeId={meuClubeId} />
}

function DesfalquesDaCopa({ copaId, ...resto }) {
  const buscar = useCallback(async () => {
    const [a, b] = await Promise.all(['copa_clubes', 'copa_vagas'].map((t) => supabase.from(t).select('clube_id').eq('copa_id', copaId).then(exigir)))
    return { data: new Set([...a, ...b].map((l) => l.clube_id)) }
  }, [copaId])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar)
  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />
  return <Desfalques {...resto} soClubes={dados} />
}

// A competição escolhida na roda, na vista escolhida.
// alvo: { titulo, para, emblema, divisao? } ou { ..., copa }
export default function PainelCompeticao({ alvo, vista, aoMudarVista, temporada, superligas, superligaId, nomes, meuClubeId, versao }) {
  const { hoje } = useLiga()
  const [fase, setFase] = useState(null)
  const { copa, divisao } = alvo
  const comum = { nomes, meuClubeId, versao }

  function conteudo() {
    if (vista === 'regulamento') return <Regulamento />
    if (vista === 'historico') return <Campeoes superligas={superligas} superligaId={superligaId} nomes={nomes} meuClubeId={meuClubeId} />
    if (vista === 'desfalques') {
      if (copa) return <DesfalquesDaCopa copaId={copa.id} clubes={nomes} versao={versao} meuClubeId={meuClubeId} />
      const daSerie = new Set([...nomes.values()].filter((c) => c.superliga_id === superligaId && c.nivel === divisao.nivel).map((c) => c.id))
      return <Desfalques clubes={nomes} soClubes={daSerie} versao={versao} meuClubeId={meuClubeId} />
    }
    if (!temporada) return <Vazio>A temporada ainda não começou.</Vazio>
    if (vista === 'premios') return <PremiosDoPainel alcance={copa ? { p_copa: copa.id } : { p_superliga: superligaId, p_nivel: divisao.nivel }} nome={alvo.titulo} temporadaId={temporada.id} superligas={superligas} meuClubeId={meuClubeId} versao={versao} />
    if (vista === 'artilharia') {
      return (
        <>
          {copa ? (
            <ArtilhariaCopa copaId={copa.id} meuClubeId={meuClubeId} />
          ) : (
            <ArtilhariaDaSerie temporadaId={temporada.id} superligaId={superligaId} nivel={divisao.nivel} meuClubeId={meuClubeId} versao={versao} />
          )}
          <Link to="/liga?aba=chuteira" className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-emerald-400">Artilharia geral e Chuteira de Ouro →</Link>
        </>
      )
    }
    if (!copa) return <Serie vista={vista} temporada={temporada} superligaId={superligaId} divisao={divisao} {...comum} />
    if (ehPreChampions(copa.codigo) && vista === 'tabela') return <VagasContinentais copaId={copa.id} superligas={superligas} nomes={nomes} meuClubeId={meuClubeId} />
    if (ehContinental(copa.codigo) && (vista === 'jogos' || copa.etapa_atual === 'grupos')) {
      return <FaseDeLiga parte={vista} copa={copa} temporadaId={temporada.id} hoje={hoje} {...comum} />
    }
    // Com o mata-mata em andamento, a classificação final da fase de liga continua à mão
    const faseDeLiga = ehContinental(copa.codigo) ? <FaseDeLiga parte="tabela" copa={copa} temporadaId={temporada.id} hoje={hoje} {...comum} /> : null
    return <ChaveamentoCopa copa={copa} fase={fase} aoEscolherFase={setFase} faseDeLiga={faseDeLiga} {...comum} />
  }

  return (
    <section aria-label={alvo.titulo} className="min-w-0">
      <div className="mb-2 flex items-center gap-2">
        <Emblema {...alvo.emblema} className="size-9" />
        <h3 className="font-display min-w-0 flex-1 truncate text-lg font-bold tracking-wide">{alvo.titulo}</h3>
        <Link to={alvo.para} className="flex min-h-11 shrink-0 items-center text-sm font-medium text-emerald-400">Abrir →</Link>
      </div>
      <Tabs opcoes={VISTAS} ativa={vista} aoMudar={aoMudarVista} />
      <div key={`${alvo.chave}-${temporada?.id}-${vista}`}>{conteudo()}</div>
    </section>
  )
}
