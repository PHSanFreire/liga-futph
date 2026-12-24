import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { continentaisDe, destinoDaCopa, destinoDaSerie, nacionalDe, tituloDaSerie } from '../lib/competicoes.js'
import { exigir } from '../lib/dados.js'
import { supabase } from '../lib/supabase.js'
import { nomeCurto } from '../lib/superligas.js'
import { useConsulta } from '../lib/useConsulta.js'
import Emblema from './Emblema.jsx'
import Card from './ui/Card.jsx'
import SectionTitle from './ui/SectionTitle.jsx'

// Grade de cartões grandes: emblema e nome da competição
function Grade({ itens }) {
  return (
    <ul className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
      {itens.map(({ para, rotulo, emblema }) => (
        <li key={para}>
          <Link to={para} className="block h-full">
            <Card interativo className="flex min-h-24 flex-col items-center justify-center gap-2 p-3 text-center">
              <Emblema {...emblema} className="size-16" />
              <span className="font-display text-base leading-tight font-bold tracking-wide">{rotulo}</span>
            </Card>
          </Link>
        </li>
      ))}
    </ul>
  )
}

// Porta de entrada: todas as competições da temporada em uma grade.
// ondeEstou: { superliga_id, nivel } do clube do usuário (nulo sem clube)
export default function ListaCompeticoes({ superligas, divisoes, copas, ondeEstou, meuClubeId, temp }) {
  // Em quais copas o clube do usuário está (as continentais dependem de vaga)
  const buscar = useCallback(async () => {
    if (!meuClubeId || copas.length === 0) return { data: [] }
    const linhas = exigir(await supabase.from('copa_clubes').select('copa_id').eq('clube_id', meuClubeId).in('copa_id', copas.map((c) => c.id)))
    return { data: linhas.map((l) => l.copa_id) }
  }, [meuClubeId, copas])
  const { dados: minhasCopas } = useConsulta(buscar, { manter: true })

  const daCopa = (c) => ({ rotulo: c.nome, para: destinoDaCopa(c, temp), emblema: { tipo: c.codigo, superliga: c.superliga_id } })
  const minhaSuperliga = meuClubeId ? superligas.find((s) => s.id === ondeEstou?.superliga_id) : null
  const minhas = [
    ...(minhaSuperliga && ondeEstou.nivel
      ? [{ rotulo: tituloDaSerie(minhaSuperliga, ondeEstou.nivel), para: destinoDaSerie(minhaSuperliga.id, ondeEstou.nivel, temp), emblema: { tipo: 'liga', superliga: minhaSuperliga.id, nivel: ondeEstou.nivel } }]
      : []),
    ...copas.filter((c) => minhasCopas?.includes(c.id)).map(daCopa),
  ]
  const continentais = continentaisDe(copas).map(daCopa)

  return (
    <>
      {minhas.length > 0 && (
        <>
          <SectionTitle className="mt-2 mb-2">Do seu clube</SectionTitle>
          <Grade itens={minhas} />
        </>
      )}
      {continentais.length > 0 && (
        <>
          <SectionTitle className="mt-4 mb-2">Continentais</SectionTitle>
          <Grade itens={continentais} />
        </>
      )}
      <SectionTitle className="mt-4 mb-2">Superligas</SectionTitle>
      <ul className="grid grid-cols-2 gap-2.5 lg:grid-cols-3">
        {superligas.map((s) => {
          const copa = nacionalDe(copas, s.id)
          const itens = [
            ...divisoes.map((d) => ({ rotulo: d.nome, para: destinoDaSerie(s.id, d.nivel, temp) })),
            ...(copa ? [{ rotulo: 'Copa', para: destinoDaCopa(copa, temp) }] : []),
          ]
          return (
            <li key={s.id}>
              <Card className="p-2.5">
                <h4 className="font-display mb-2 flex items-center gap-1.5 text-sm leading-tight sm:text-base font-bold tracking-wide">
                  <Emblema tipo="liga" superliga={s.id} className="size-9 sm:size-11" />
                  <span>{nomeCurto(s)}</span>
                </h4>
                <div className="grid grid-cols-2 gap-1.5">
                  {itens.map((i) => (
                    <Link
                      key={i.para}
                      to={i.para}
                      aria-label={`${nomeCurto(s)}: ${i.rotulo}`}
                      className="flex min-h-11 items-center justify-center rounded-lg border border-slate-700 bg-slate-950/40 text-sm font-medium whitespace-nowrap text-slate-200 hover:border-emerald-400/60 active:bg-slate-800"
                    >
                      {i.rotulo}
                    </Link>
                  ))}
                </div>
              </Card>
            </li>
          )
        })}
      </ul>
    </>
  )
}
