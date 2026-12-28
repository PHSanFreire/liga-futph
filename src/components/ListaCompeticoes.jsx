import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { continentaisDe, destinoDaCopa, destinoDaSerie, nacionalDe, tituloDaSerie } from '../lib/competicoes.js'
import { ehContinental, ehPreChampions } from '../lib/copas.js'
import { exigir } from '../lib/dados.js'
import { supabase } from '../lib/supabase.js'
import { nomeCurto } from '../lib/superligas.js'
import { useConsulta } from '../lib/useConsulta.js'
import Emblema from './Emblema.jsx'
import RodaCompeticoes from './RodaCompeticoes.jsx'
import SectionTitle from './ui/SectionTitle.jsx'

const NOMES = { champions: 'Liga dos Campeões', continental: 'Liga Continental', pre_champions: 'Pré-Champions' }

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

// Porta de entrada das competições: a roda da superliga e, embaixo, as continentais.
// ondeEstou: { superliga_id, nivel } do clube do usuário (nulo sem clube)
export default function ListaCompeticoes({ superligas, divisoes, copas, ondeEstou, meuClubeId, temp }) {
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
  // Clube fora das continentais (ou sem clube): a fatia mostra a Liga dos Campeões
  const daRoda = continentais.find((c) => c.tipo === minhaContinental) ?? continentais[0]
  const fatias = [
    ...divisoes.map((d) => ({
      lugar: d.nivel,
      rotulo: d.nome,
      nome: tituloDaSerie(superliga, d.nivel),
      para: destinoDaSerie(superliga.id, d.nivel, temp),
      minha: Boolean(meuClubeId) && ondeEstou?.superliga_id === superliga.id && ondeEstou.nivel === d.nivel,
    })),
    ...(copa ? [{ lugar: 'copa', rotulo: 'Copa', nome: copa.nome, para: destinoDaCopa(copa, temp) }] : []),
    ...(daRoda ? [{ lugar: 'continental', tipo: daRoda.tipo, rotulo: NOMES[daRoda.tipo], nome: NOMES[daRoda.tipo], para: daRoda.para, minha: daRoda.tipo === minhaContinental }] : []),
  ]
  const minhaSerie = fatias.find((f) => f.minha && f.lugar !== 'continental')

  return (
    <div className="mt-2">
      <RodaCompeticoes superligas={superligas} superliga={superliga} fatias={fatias} aoEscolher={escolher} />
      <p className="mt-2 min-h-5 text-center text-xs text-slate-400">
        {minhaSerie ? 'O contorno branco mostra onde seu clube joga.' : `Você está vendo a ${nomeCurto(superliga)}.`}
      </p>
      {continentais.length > 0 && (
        <>
          <SectionTitle className="mt-4 mb-2">Continentais</SectionTitle>
          <ul className="grid grid-cols-3 gap-2">
            {continentais.map((c) => (
              <li key={c.tipo}>
                <Link to={c.para} className="flex h-full min-h-20 flex-col items-center justify-center gap-1 rounded-xl border border-slate-800 bg-slate-900 p-2 text-center text-xs font-semibold hover:border-emerald-400/60 active:bg-slate-800">
                  <Emblema tipo={c.tipo} className="size-9" />
                  {NOMES[c.tipo]}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
