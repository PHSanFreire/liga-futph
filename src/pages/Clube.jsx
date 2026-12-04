import { useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Carregando, Erro, Vazio } from '../components/Estado.jsx'
import JogadorCard from '../components/JogadorCard.jsx'
import { data, moeda } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'

export default function Clube() {
  const { id } = useParams()

  const buscar = useCallback(async () => {
    const [clube, elenco] = await Promise.all([
      supabase.from('clubes').select('id, nome, saldo, rating').eq('id', id).maybeSingle(),
      supabase.from('elenco_atual').select('*').eq('clube_id', id).order('nota', { ascending: false }).order('nome'),
    ])
    return {
      data: { clube: clube.data, elenco: elenco.data },
      error: clube.error ?? elenco.error,
    }
  }, [id])

  const { dados, erro, carregando, recarregar } = useConsulta(buscar)

  let conteudo
  if (carregando) conteudo = <Carregando />
  else if (erro) conteudo = <Erro erro={erro} aoTentar={recarregar} />
  else if (!dados.clube) conteudo = <Vazio>Clube não encontrado.</Vazio>
  else {
    const { clube, elenco } = dados
    conteudo = (
      <>
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <h2 className="text-xl font-semibold">{clube.nome}</h2>
          <p className="mt-1 text-sm text-slate-400">
            Saldo <span className="font-semibold text-emerald-400">{moeda(clube.saldo)}</span> · Rating{' '}
            <span className="font-semibold text-slate-100">{clube.rating}</span>
          </p>
        </div>

        <h3 className="mt-5 mb-2 font-semibold">Elenco ({elenco.length})</h3>
        {elenco.length === 0 ? (
          <Vazio>Este clube não tem jogadores.</Vazio>
        ) : (
          <ul className="space-y-2">
            {elenco.map((jogador) => (
              <JogadorCard
                key={jogador.id}
                jogador={jogador}
                detalhes={[
                  ['Contrato até', data(jogador.contrato_fim)],
                  ['Salário mensal', moeda(jogador.salario_mensal)],
                ]}
              />
            ))}
          </ul>
        )}
      </>
    )
  }

  return (
    <section>
      <Link to="/clubes" className="mb-3 inline-block text-sm text-slate-400">← Clubes</Link>
      {conteudo}
    </section>
  )
}
