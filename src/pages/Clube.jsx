import { useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import ArtilheirosClube from '../components/ArtilheirosClube.jsx'
import { Carregando, Erro, Vazio } from '../components/Estado.jsx'
import HistoricoClube from '../components/HistoricoClube.jsx'
import JogadorCard from '../components/JogadorCard.jsx'
import UltimosResultados from '../components/UltimosResultados.jsx'
import { useLiga } from '../contexts/liga.js'
import { AVISO_SALARIO, moeda, textoContrato, textoRetorno } from '../lib/formato.js'
import { buscarArtilhariaDoClube } from '../lib/gols.js'
import { buscarResultados, ultimosResultados } from '../lib/partidas.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'

export default function Clube() {
  const { id } = useParams()
  const { hoje } = useLiga()

  const buscar = useCallback(async () => {
    const [clube, elenco, partidas, nomes] = await Promise.all([
      supabase.from('clubes').select('id, nome, saldo, rating').eq('id', id).maybeSingle(),
      supabase.from('elenco_atual').select('*').eq('clube_id', id).order('nota', { ascending: false }).order('nome'),
      buscarResultados(Number(id) || -1),
      supabase.from('clubes').select('id, nome'),
    ])
    return {
      data: {
        clube: clube.data,
        elenco: elenco.data,
        resultados: ultimosResultados(partidas, Number(id)),
        nomes: new Map((nomes.data ?? []).map((c) => [c.id, c.nome])),
      },
      error: clube.error ?? elenco.error ?? nomes.error,
    }
  }, [id])

  const { dados, erro, carregando, recarregar } = useConsulta(buscar)

  // Uma busca só: alimenta o top 5 e o G/A de cada jogador do elenco
  const buscarNumeros = useCallback(async () => ({ data: await buscarArtilhariaDoClube(Number(id) || -1) }), [id])
  const artilharia = useConsulta(buscarNumeros)
  const porJogador = new Map((artilharia.dados ?? []).map((l) => [l.jogador_id, l]))
  // Enquanto não carregou (ou se falhou), não mostra zeros que podem ser falsos
  const numeros = (jogadorId) =>
    artilharia.dados ? [['G/A', `${porJogador.get(jogadorId)?.gols ?? 0}/${porJogador.get(jogadorId)?.assistencias ?? 0}`]] : []

  let conteudo
  if (carregando) conteudo = <Carregando />
  else if (erro) conteudo = <Erro erro={erro} aoTentar={recarregar} />
  else if (!dados.clube) conteudo = <Vazio>Clube não encontrado.</Vazio>
  else {
    const { clube, elenco, resultados, nomes } = dados
    conteudo = (
      <>
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <h2 className="text-xl font-semibold">{clube.nome}</h2>
          <p className="mt-1 text-sm text-slate-400">
            Saldo <span className="font-semibold text-emerald-400">{moeda(clube.saldo)}</span> · Rating{' '}
            <span className="font-semibold text-slate-100">{clube.rating}</span>
          </p>
        </div>

        <h3 className="mt-5 mb-2 font-semibold">Últimos 5 resultados</h3>
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
          <UltimosResultados resultados={resultados} />
          {resultados.length > 0 && (
            <p className="mt-2 text-xs text-slate-500">
              Do mais recente ao mais antigo, contra: {resultados.map((r) => nomes.get(r.adversarioId) ?? '—').join(', ')}
            </p>
          )}
        </div>

        <ArtilheirosClube consulta={artilharia} />

        <HistoricoClube clubeId={clube.id} />

        <h3 className="mt-5 mb-2 font-semibold">Elenco ({elenco.length})</h3>
        <p className="mb-2 text-xs text-slate-500">{AVISO_SALARIO}.</p>
        {elenco.length === 0 ? (
          <Vazio>Este clube não tem jogadores.</Vazio>
        ) : (
          <ul className="space-y-2">
            {elenco.map((jogador) => (
              <JogadorCard
                key={jogador.id}
                jogador={jogador}
                detalhes={[
                  ...numeros(jogador.id),
                  jogador.contrato_tipo === 'emprestimo'
                    ? ['Empréstimo', `retorna ${textoRetorno(jogador.contrato_fim, hoje)}`]
                    : ['Contrato', textoContrato(jogador.contrato_fim, hoje)],
                  ['Salário', `${moeda(jogador.salario_mensal)}/mês`],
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
