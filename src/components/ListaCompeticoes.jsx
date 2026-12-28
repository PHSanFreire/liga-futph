import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { continentaisDe, destinoDaCopa, destinoDaSerie, nacionalDe, tituloDaSerie } from '../lib/competicoes.js'
import { ehContinental, ehPreChampions } from '../lib/copas.js'
import { exigir } from '../lib/dados.js'
import { supabase } from '../lib/supabase.js'
import { nomeCurto } from '../lib/superligas.js'
import { useConsulta } from '../lib/useConsulta.js'
import CaixaAno from './CaixaAno.jsx'
import Emblema from './Emblema.jsx'
import RodaCompeticoes from './RodaCompeticoes.jsx'

const NOMES = { champions: 'Liga dos Campeões', continental: 'Liga Continental' }

// Última superliga aberta na roda, para não perder o lugar ao voltar de uma competição. Vale para o clube atual
const ultima = { clube: null, liga: null }

// Código da continental em que o clube está (nulo se não está em nenhuma).
// Antes de a prévia acabar, a vaga dele fica guardada na Pré-Champions
async function continentalDoClube(copas, clubeId) {
  if (!clubeId) return null
  const criadas = copas.filter((c) => ehContinental(c.codigo))
  if (criadas.length > 0) {
    const linhas = exigir(await supabase.from('copa_clubes').select('copa_id').eq('clube_id', clubeId).in('copa_id', criadas.map((c) => c.id)))
    return criadas.find((c) => linhas.some((l) => l.copa_id === c.id))?.codigo ?? null
  }
  const previa = copas.find((c) => ehPreChampions(c.codigo))
  if (!previa) return null
  const vagas = exigir(await supabase.from('copa_vagas').select('etapa').eq('copa_id', previa.id).eq('clube_id', clubeId))
  return { champions: 'champions', continental: 'continental', previa: 'pre_champions' }[vagas[0]?.etapa] ?? null
}

// Porta de entrada das competições: a roda da superliga e, embaixo, a Pré-Champions.
// ondeEstou: { superliga_id, nivel } do clube do usuário (nulo sem clube)
export default function ListaCompeticoes({ superligas, divisoes, copas, ondeEstou, meuClubeId, temp, temporadas, temporada, aoEscolherTemporada }) {
  const [escolhida, setEscolhida] = useState(() => (ultima.clube === meuClubeId ? ultima.liga : null))
  const previa = copas.find((c) => ehPreChampions(c.codigo))
  const criadas = copas.some((c) => ehContinental(c.codigo))

  const buscar = useCallback(async () => ({ data: await continentalDoClube(copas, meuClubeId) }), [copas, meuClubeId])
  const { dados: minhaContinental } = useConsulta(buscar, { manter: true })

  // Champions e Continental só são criadas quando a Pré-Champions acaba. Até lá, levam às vagas dela
  const continentais = [
    ...(previa && !criadas ? ['champions', 'continental'].map((tipo) => ({ tipo, para: `${destinoDaCopa(previa, temp)}&sub=vagas` })) : []),
    ...continentaisDe(copas).map((c) => ({ tipo: c.codigo, para: destinoDaCopa(c, temp) })),
  ]

  const superliga = superligas.find((s) => s.id === escolhida) ?? superligas.find((s) => s.id === ondeEstou?.superliga_id) ?? superligas[0]
  if (!superliga) return null
  const escolher = (id) => {
    Object.assign(ultima, { clube: meuClubeId, liga: id })
    setEscolhida(id)
  }

  const copa = nacionalDe(copas, superliga.id)
  const fatias = [
    ...divisoes.map((d) => ({
      lugar: d.nivel,
      rotulo: d.nome,
      nome: tituloDaSerie(superliga, d.nivel),
      para: destinoDaSerie(superliga.id, d.nivel, temp),
      minha: Boolean(meuClubeId) && ondeEstou?.superliga_id === superliga.id && ondeEstou.nivel === d.nivel,
    })),
    ...(copa ? [{ lugar: 'copa', rotulo: 'Copa', nome: copa.nome, para: destinoDaCopa(copa, temp) }] : []),
    ...continentais.filter((c) => c.tipo !== 'pre_champions').map((c) => ({ lugar: c.tipo, rotulo: NOMES[c.tipo], nome: NOMES[c.tipo], para: c.para, minha: c.tipo === minhaContinental })),
  ]
  const minhaSerie = fatias.find((f) => f.minha && typeof f.lugar === 'number')

  return (
    <div className="mt-2">
      <RodaCompeticoes superligas={superligas} superliga={superliga} fatias={fatias} aoEscolher={escolher}>
        {temporada && <CaixaAno temporadas={temporadas} temporada={temporada} aoEscolher={aoEscolherTemporada} />}
      </RodaCompeticoes>
      <p className="mt-2 min-h-5 text-center text-xs text-slate-400">
        {temporada?.fase === 'encerrada' && `${temporada.nome} encerrada. `}
        {minhaSerie ? 'O contorno branco mostra onde seu clube joga.' : `Você está vendo a ${nomeCurto(superliga)}.`}
      </p>
      {previa && (
        <Link to={destinoDaCopa(previa, temp)} className="mx-auto mt-3 flex min-h-12 max-w-[21rem] items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 px-3 text-sm font-semibold hover:border-emerald-400/60 active:bg-slate-800 lg:max-w-[25rem]">
          <Emblema tipo="pre_champions" className="size-8" />
          <span className="flex-1">
            Pré-Champions
            {minhaContinental === 'pre_champions' && <span className="block text-xs font-normal text-cyan-400">Seu clube joga aqui</span>}
          </span>
          <span aria-hidden="true" className="text-emerald-400">→</span>
        </Link>
      )}
    </div>
  )
}
