import { useCallback, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { continentaisDe, destinoDaCopa, destinoDaSerie, nacionalDe, tituloDaSerie } from '../lib/competicoes.js'
import { ehContinental, ehPreChampions } from '../lib/copas.js'
import { exigir } from '../lib/dados.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import CaixaAno from './CaixaAno.jsx'
import CaixaVista from './CaixaVista.jsx'
import Emblema from './Emblema.jsx'
import FaixaNoticias from './FaixaNoticias.jsx'
import PainelCompeticao from './PainelCompeticao.jsx'
import RodaCompeticoes from './RodaCompeticoes.jsx'

const NOMES = { champions: 'Liga dos Campeões', continental: 'Liga Continental' }

// O que estava aberto, para não perder o lugar ao voltar de uma competição. Vale para o clube atual
const guardado = { clube: null }

// Código da continental em que o clube está (nulo se não está em nenhuma).
// Antes de a prévia acabar, a vaga dele fica guardada na Pré-Champions
async function continentalDoClube(copas, clubeId) {
  if (!clubeId) return null
  const criadas = copas.filter((c) => ehContinental(c.codigo))
  if (criadas.length > 0) {
    const linhas = exigir(await supabase.from('copa_clubes').select('copa_id').eq('clube_id', clubeId).in('copa_id', criadas.map((c) => c.id)))
    const dele = criadas.filter((c) => linhas.some((l) => l.copa_id === c.id))
    // Nas duas: caiu no playoff da Champions e foi para a Continental
    return (dele.find((c) => c.codigo === 'continental') ?? dele[0])?.codigo ?? null
  }
  const previa = copas.find((c) => ehPreChampions(c.codigo))
  if (!previa) return null
  const vagas = exigir(await supabase.from('copa_vagas').select('etapa').eq('copa_id', previa.id).eq('clube_id', clubeId))
  return { champions: 'champions', continental: 'continental', previa: 'pre_champions' }[vagas[0]?.etapa] ?? null
}

// Porta de entrada das competições: a roda da superliga, as notícias passando e o painel da competição escolhida
// (ao lado no computador, embaixo no celular).
// ondeEstou: { superliga_id, nivel } do clube do usuário (nulo sem clube)
export default function ListaCompeticoes({ superligas, divisoes, copas, ondeEstou, meuClubeId, temp, temporadas, temporada, aoEscolherTemporada, nomes, versao }) {
  // liga: superliga no centro; lugar: fatia aberta no painel; vista: tabela, jogos...
  const [escolha, setEscolha] = useState(() => (guardado.clube === meuClubeId ? guardado : { clube: meuClubeId }))
  const painel = useRef(null)
  const previa = copas.find((c) => ehPreChampions(c.codigo))
  const criadas = copas.some((c) => ehContinental(c.codigo))

  const buscar = useCallback(async () => ({ data: await continentalDoClube(copas, meuClubeId) }), [copas, meuClubeId])
  const { dados: minhaContinental } = useConsulta(buscar, { manter: true })

  // Champions e Continental só são criadas quando a Pré-Champions acaba. Até lá, levam às vagas dela
  const continentais = [
    ...(previa && !criadas ? ['champions', 'continental'].map((tipo) => ({ tipo, copa: previa, para: `${destinoDaCopa(previa, temp)}&sub=vagas` })) : []),
    ...continentaisDe(copas).map((c) => ({ tipo: c.codigo, copa: c, para: destinoDaCopa(c, temp) })),
  ]

  const superliga = superligas.find((s) => s.id === escolha.liga) ?? superligas.find((s) => s.id === ondeEstou?.superliga_id) ?? superligas[0]
  if (!superliga) return null
  const mudar = (mudancas) => {
    const nova = { ...escolha, ...mudancas }
    for (const chave of Object.keys(guardado)) delete guardado[chave]
    Object.assign(guardado, nova)
    setEscolha(nova)
  }

  const copa = nacionalDe(copas, superliga.id)
  const fatias = [
    ...divisoes.map((d) => ({
      lugar: d.nivel,
      divisao: d,
      rotulo: d.nome,
      nome: tituloDaSerie(superliga, d.nivel),
      para: destinoDaSerie(superliga.id, d.nivel, temp),
      minha: Boolean(meuClubeId) && ondeEstou?.superliga_id === superliga.id && ondeEstou.nivel === d.nivel,
    })),
    ...(copa ? [{ lugar: 'copa', copa, rotulo: 'Copa', nome: copa.nome, para: destinoDaCopa(copa, temp) }] : []),
    ...continentais.filter((c) => c.tipo !== 'pre_champions').map((c) => ({ lugar: c.tipo, copa: c.copa, rotulo: NOMES[c.tipo], nome: NOMES[c.tipo], para: c.para, minha: c.tipo === minhaContinental })),
  ]
  const minhaSerie = fatias.find((f) => f.minha && typeof f.lugar === 'number')

  const vista = escolha.vista ?? 'tabela'
  // Sem escolha, abre a série do clube
  const fatia =
    fatias.find((f) => f.lugar === (escolha.lugar ?? ondeEstou?.nivel ?? 1)) ?? fatias[0]
  if (!fatia) return null
  const alvo = {
    ...fatia,
    chave: `${superliga.id}-${fatia.lugar}`,
    titulo: fatia.nome,
    emblema: fatia.divisao ? { tipo: 'liga', superliga: superliga.id, nivel: fatia.lugar } : fatia.lugar === 'copa' ? { tipo: 'nacional', superliga: superliga.id } : { tipo: fatia.lugar },
  }
  const abrir = (lugar) => {
    mudar({ lugar })
    // No celular o painel fica embaixo da roda: rola até ele
    if (!window.matchMedia('(min-width: 64rem)').matches) painel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="grid gap-3 lg:grid-cols-[21rem_minmax(0,1fr)] lg:items-start lg:gap-x-6 xl:grid-cols-[24rem_minmax(0,1fr)]">
      {/* No celular: roda, notícias, legenda e painel. No computador, a roda e a legenda ficam numa coluna fixa */}
      {(!temporada || temporada.ativa) && (
        <FaixaNoticias superligaId={superliga.id} nivel={fatia.divisao?.nivel} copaId={fatia.copa?.id} nomes={nomes} className="-mx-4 px-4 max-lg:order-2 lg:col-start-2 lg:mx-0 lg:px-0" />
      )}
      <div className="max-lg:contents lg:sticky lg:top-[calc(var(--topo)+0.5rem)] lg:col-start-1 lg:row-span-2 lg:row-start-1">
        <RodaCompeticoes
          superligas={superligas}
          superliga={superliga}
          fatias={fatias}
          aoEscolher={(liga) => mudar({ liga })}
          aberta={fatia.lugar}
          aoAbrir={abrir}
          ano={temporada && <CaixaAno temporadas={temporadas} temporada={temporada} aoEscolher={aoEscolherTemporada} />}
          vista={<CaixaVista vista={vista} aoMudar={(nova) => mudar({ vista: nova })} />}
        />
        <div className="max-lg:order-3">
        <p className="text-center text-xs text-slate-400 lg:mt-1">
          {temporada?.fase === 'encerrada' && `${temporada.nome} encerrada. `}
          Cor cheia: o que está aberto.{minhaSerie && ' Com contorno: onde seu clube joga.'}
        </p>
        {previa && (
          <Link to={destinoDaCopa(previa, temp)} className="mx-auto mt-2 flex min-h-12 max-w-[21rem] items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 px-3 text-sm font-semibold hover:border-emerald-400/60 active:bg-slate-800 xl:max-w-[24rem]">
            <Emblema tipo="pre_champions" className="size-8" />
            <span className="flex-1">
              Pré-Champions
              {minhaContinental === 'pre_champions' && <span className="block text-xs font-normal text-cyan-400">Seu clube joga aqui</span>}
            </span>
            <span aria-hidden="true" className="text-emerald-400">→</span>
          </Link>
        )}
        </div>
      </div>
      <div ref={painel} className="min-w-0 max-lg:order-4 scroll-mt-[calc(var(--topo)+0.5rem)] lg:col-start-2">
        <PainelCompeticao
          alvo={alvo}
          vista={vista}
          aoMudarVista={(nova) => mudar({ vista: nova })}
          temporada={temporada}
          superligas={superligas}
          superligaId={superliga.id}
          nomes={nomes}
          meuClubeId={meuClubeId}
          versao={versao}
        />
      </div>
    </div>
  )
}
