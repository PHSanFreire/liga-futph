import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useLiga } from '../contexts/liga.js'
import { irmasContinentais, irmasDaSuperliga } from '../lib/competicoes.js'
import { buscarCopa, buscarCopas, ehContinental, ehPreChampions } from '../lib/copas.js'
import { useConsulta } from '../lib/useConsulta.js'
import { ArtilhariaCopa, Grupos } from './Copa.jsx'
import Chaveamento from './Chaveamento.jsx'
import ChaveamentoCopa from './ChaveamentoCopa.jsx'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import FaseDeLiga from './FaseDeLiga.jsx'
import SeletorCompeticao from './SeletorCompeticao.jsx'
import SeletorTemporada from './SeletorTemporada.jsx'
import Tabs from './ui/Tabs.jsx'
import VagasContinentais from './VagasContinentais.jsx'

function GruposDaCopa({ temporadaId, copa, nomes, meuClubeId }) {
  const buscar = useCallback(async () => ({ data: await buscarCopa(temporadaId, copa.id) }), [temporadaId, copa.id])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar, { manter: true })
  if (carregando) return <Carregando />
  if (!dados) return <Erro erro={erro} aoTentar={recarregar} />
  return <Grupos copa={copa} linhas={dados.linhas} partidas={dados.partidas} nomes={nomes} meuClubeId={meuClubeId} />
}

// Página de uma copa: nome, temporada e sub-abas. Tudo fica na URL: ?aba=copas&temp=24&copa=nacional&liga=1&sub=mata&fase=r32
// Há uma Copa Nacional por superliga (?liga=id); as continentais são únicas.
export default function AbaCopas({ temporadas, temporada, aoEscolherTemporada, superligas, divisoes, superligaId, nomes, meuClubeId, versao }) {
  const [busca, setBusca] = useSearchParams()
  const { hoje } = useLiga()
  const mudarParams = useCallback(
    (mudancas) =>
      setBusca(
        (atual) => {
          const novo = new URLSearchParams(atual)
          for (const [k, v] of Object.entries(mudancas)) {
            if (v === null || v === undefined || v === '') novo.delete(k)
            else novo.set(k, v)
          }
          return novo
        },
        { replace: true },
      ),
    [setBusca],
  )

  const temporadaId = temporada.id
  const buscarLista = useCallback(async () => ({ data: await buscarCopas(temporadaId), versao }), [temporadaId, versao])
  const { dados: todas, erro, carregando, recarregar } = useConsulta(buscarLista, { manter: true })

  if (carregando) return <Carregando />
  if (!todas) return <Erro erro={erro} aoTentar={recarregar} />

  // Das Copas Nacionais, só a da superliga escolhida (copa antiga, sem superliga, vale para todas)
  const copas = todas.filter((c) => c.codigo !== 'nacional' || !c.superliga_id || c.superliga_id === superligaId)
  // Copa da URL; sem ela, a primeira em andamento (ou a primeira da lista)
  const copa = copas.find((c) => c.codigo === busca.get('copa')) ?? copas.find((c) => !c.finalizada) ?? copas[0]
  // Só as copas antigas com fase de grupos mostram a aba Grupos (a Copa Nacional é mata-mata puro)
  const temGrupos = Boolean(copa?.etapas?.includes('grupos'))
  const nacional = copa?.codigo === 'nacional'
  // Continentais: fase de liga (etapa_atual 'grupos') e depois mata-mata; usam o mesmo chaveamento da Nacional
  const continental = ehContinental(copa?.codigo)
  const preChampions = ehPreChampions(copa?.codigo)
  const subPadrao = temGrupos && copa.etapa_atual === 'grupos' ? 'grupos' : continental && copa.etapa_atual === 'grupos' ? 'liga' : preChampions ? 'vagas' : 'mata'
  const pedida = busca.get('sub')
  const sub =
    pedida === 'artilharia' || pedida === 'mata' || (pedida === 'grupos' && temGrupos) || (pedida === 'vagas' && preChampions) || ((pedida === 'liga' || pedida === 'jogos') && continental) ? pedida : subPadrao

  const temp = busca.get('temp')
  const superliga = superligas.find((s) => s.id === superligaId)
  const irmas = continental || preChampions
    ? irmasContinentais({ copas: todas, ativa: copa.codigo, temp })
    : superliga
      ? irmasDaSuperliga({ superliga, divisoes, copas: todas, ativa: 'copa', temp })
      : []

  return (
    <>
      <SeletorCompeticao titulo={copa?.nome ?? 'Copas'} emblema={copa && { tipo: copa.codigo, superliga: copa.superliga_id }} irmas={irmas} temp={temp} />
      <SeletorTemporada temporadas={temporadas} temporada={temporada} aoEscolher={aoEscolherTemporada} />
      {!copa ? (
        <Vazio>Nenhuma copa nesta temporada.</Vazio>
      ) : (
        <>
          <Tabs
            opcoes={[
              ...(temGrupos ? [['grupos', 'Grupos']] : []),
              ...(continental ? [['liga', 'Tabela'], ['jogos', 'Jogos']] : []),
              ...(preChampions ? [['vagas', 'Vagas']] : []),
              ['mata', nacional || preChampions ? 'Confrontos' : 'Mata-mata'],
              ['artilharia', 'Artilharia'],
            ]}
            ativa={sub}
            aoMudar={(nova) => mudarParams({ sub: nova })}
          />
          {sub === 'grupos' && <GruposDaCopa key={copa.id} temporadaId={temporadaId} copa={copa} nomes={nomes} meuClubeId={meuClubeId} />}
          {(sub === 'liga' || sub === 'jogos') && <FaseDeLiga key={copa.id} parte={sub === 'jogos' ? 'jogos' : 'tabela'} copa={copa} temporadaId={temporadaId} nomes={nomes} meuClubeId={meuClubeId} hoje={hoje} versao={versao} />}
          {sub === 'vagas' && <VagasContinentais key={copa.id} copaId={copa.id} superligas={superligas} nomes={nomes} meuClubeId={meuClubeId} />}
          {sub === 'mata' && continental && !copa.finalizada && copa.etapa_atual === 'grupos' && (
            <Vazio>Começa após a fase de liga.</Vazio>
          )}
          {sub === 'mata' && (nacional || (continental && (copa.finalizada || copa.etapa_atual !== 'grupos'))) && (
            <ChaveamentoCopa
              key={copa.id}
              copa={copa}
              nomes={nomes}
              meuClubeId={meuClubeId}
              fase={busca.get('fase')}
              aoEscolherFase={(fase) => mudarParams({ fase })}
              versao={versao}
            />
          )}
          {sub === 'mata' && !nacional && !continental && (
            <Chaveamento
              key={copa.id}
              copaId={copa.id}
              meuClubeId={meuClubeId}
              params={{ fase: busca.get('fase'), q: busca.get('q') }}
              aoMudarParams={mudarParams}
              versao={versao}
            />
          )}
          {sub === 'artilharia' && <ArtilhariaCopa key={copa.id} copaId={copa.id} meuClubeId={meuClubeId} />}
        </>
      )}
    </>
  )
}
