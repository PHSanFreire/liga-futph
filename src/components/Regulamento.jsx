import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import SectionTitle from './ui/SectionTitle.jsx'

const buscar = () => supabase.from('regulamento').select('ordem, secao, titulo, texto').order('ordem')

export default function Regulamento() {
  const { dados, erro, carregando, recarregar } = useConsulta(buscar)

  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />
  if (!dados?.length) return <Vazio>O regulamento ainda não foi publicado.</Vazio>

  // Map mantém as seções na ordem em que aparecem (a consulta já vem por "ordem")
  const secoes = new Map()
  for (const item of dados) {
    if (!secoes.has(item.secao)) secoes.set(item.secao, [])
    secoes.get(item.secao).push(item)
  }

  return (
    <div className="space-y-5">
      {[...secoes].map(([secao, itens]) => (
        <section key={secao}>
          <SectionTitle className="mb-2">{secao}</SectionTitle>
          <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
            {itens.map((item) => (
              <li key={item.ordem} className="p-3">
                <h4 className="text-sm font-semibold">{item.titulo}</h4>
                <p className="mt-1 text-sm whitespace-pre-line text-slate-300">{item.texto}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
